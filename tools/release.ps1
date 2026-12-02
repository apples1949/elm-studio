# Builds all three targets and publishes a GitHub Release with the artifacts.
#
# The release is created through the GitHub REST API using the credentials that
# the local git client already stores (git-credential-manager), so no personal
# token has to be copied around.
#
# Usage:
#   pwsh -File tools/release.ps1                 # build + tag + release
#   pwsh -File tools/release.ps1 -SkipBuild      # reuse build/ artifacts
#   pwsh -File tools/release.ps1 -Draft
param(
    [switch]$SkipBuild,
    [switch]$Draft,
    [string]$Notes = ''
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Version = (Get-Content (Join-Path $Root 'package.json') -Raw | ConvertFrom-Json).version
$Tag = "v$Version"

function Get-GitHubToken {
    $input = "protocol=https`nhost=github.com`n`n"
    $out = $input | & git credential fill 2>$null
    foreach ($line in $out) { if ($line -like 'password=*') { return $line.Substring(9) } }
    throw 'no GitHub credential found (run git push once to store one)'
}

function Get-RemoteRepo {
    $url = (& git -C $Root remote get-url origin).Trim()
    if ($url -match 'github\.com[:/](?<owner>[^/]+)/(?<repo>[^/.]+)') {
        return @{ Owner = $Matches.owner; Repo = $Matches.repo }
    }
    throw "cannot parse origin url: $url"
}

Push-Location $Root
try {
    if (-not $SkipBuild) {
        Write-Host '==> web bundle + tests'
        & npm run build
        if ($LASTEXITCODE -ne 0) { throw 'web build failed' }
        & npm test
        if ($LASTEXITCODE -ne 0) { throw 'tests failed' }

        Write-Host '==> windows desktop'
        & pwsh -NoProfile -File (Join-Path $PSScriptRoot 'build-desktop.ps1') -SkipWeb
        if ($LASTEXITCODE -ne 0) { throw 'desktop build failed' }

        Write-Host '==> android apk'
        & pwsh -NoProfile -File (Join-Path $PSScriptRoot 'build-android.ps1') -SkipWeb
        if ($LASTEXITCODE -ne 0) { throw 'android build failed' }
    }

    # Collect release assets
    $assets = @()
    $desktopZip = Get-ChildItem (Join-Path $Root "build\ELM-Studio-$Version-win-x64.zip") -ErrorAction SilentlyContinue
    if ($desktopZip) { $assets += $desktopZip.FullName }
    $apk = Get-ChildItem (Join-Path $Root "build\android\ELM-Studio-$Version.apk") -ErrorAction SilentlyContinue
    if ($apk) { $assets += $apk.FullName }

    $webZip = Join-Path $Root "build\elm-studio-web-$Version.zip"
    if (Test-Path $webZip) { Remove-Item -Force $webZip }
    Compress-Archive -Path (Join-Path $Root 'dist\*') -DestinationPath $webZip -CompressionLevel Optimal
    $assets += $webZip

    if ($assets.Count -lt 2) { throw 'expected at least the desktop zip and the apk; run without -SkipBuild' }

    $repo = Get-RemoteRepo
    $token = Get-GitHubToken
    $headers = @{
        Authorization          = "Bearer $token"
        Accept                 = 'application/vnd.github+json'
        'X-GitHub-Api-Version' = '2022-11-28'
        'User-Agent'           = 'elm-studio-release'
    }

    if (-not $Notes) {
        $changelog = Get-Content (Join-Path $Root 'CHANGELOG.md') -Raw
        $section = [regex]::Match($changelog, "(?s)## \[$([regex]::Escape($Version))\][^\n]*\n(.*?)(\n## |\z)")
        $Notes = if ($section.Success) { $section.Groups[1].Value.Trim() } else { "ELM Studio $Version" }
    }
    $body = @"
$Notes

| 平台 / Platform | 文件 / File |
| --- | --- |
| 🌐 Web | https://apples1949.github.io/elm-studio/ · 或部署 `elm-studio-web-$Version.zip` |
| 🖥️ Windows x64 | `ELM-Studio-$Version-win-x64.zip` (解压即用，需 WebView2 运行时) |
| 📱 Android 8+ | `ELM-Studio-$Version.apk` |

License: MIT · 关卡格式参考 blazingzephyr/level-editor，数据来自 ELM 表格。
"@

    # Tag (idempotent)
    $existingTag = & git tag --list $Tag
    if (-not $existingTag) {
        & git -c user.name="$(git config user.name)" -c user.email="$(git config user.email)" tag -a $Tag -m "ELM Studio $Version"
        if ($LASTEXITCODE -ne 0) { throw 'git tag failed' }
    }
    Write-Host "==> pushing tag $Tag"
    & git push origin $Tag 2>&1 | Out-Host

    $payload = @{
        tag_name         = $Tag
        target_commitish = 'main'
        name             = "ELM Studio $Version"
        body             = $body
        draft            = [bool]$Draft
        prerelease       = $false
    } | ConvertTo-Json

    Write-Host "==> creating release $Tag on $($repo.Owner)/$($repo.Repo)"
    $release = Invoke-RestMethod -Method Post `
        -Uri "https://api.github.com/repos/$($repo.Owner)/$($repo.Repo)/releases" `
        -Headers $headers -Body $payload -ContentType 'application/json'
    Write-Host "    $($release.html_url)"

    foreach ($file in $assets) {
        $name = Split-Path $file -Leaf
        $sizeMb = [math]::Round((Get-Item $file).Length / 1MB, 1)
        Write-Host "==> uploading $name ($sizeMb MB)"
        $uploadHeaders = $headers.Clone()
        $uploadHeaders['Content-Type'] = 'application/octet-stream'
        Invoke-RestMethod -Method Post `
            -Uri "https://uploads.github.com/repos/$($repo.Owner)/$($repo.Repo)/releases/$($release.id)/assets?name=$([uri]::EscapeDataString($name))" `
            -Headers $uploadHeaders -InFile $file | Out-Null
    }

    Write-Host ''
    Write-Host "release ready: $($release.html_url)"
}
finally {
    Pop-Location
}
