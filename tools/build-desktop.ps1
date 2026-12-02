# Builds the Windows desktop app: web bundle -> wwwroot -> single-file exe -> portable zip.
# Usage: pwsh -File tools/build-desktop.ps1 [-NoPublish] [-SkipWeb]
param(
    [switch]$NoPublish,
    [switch]$SkipWeb
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Dist = Join-Path $Root 'dist'
$Www = Join-Path $Root 'desktop\wwwroot'
$Out = Join-Path $Root 'build\desktop'
$Version = (Get-Content (Join-Path $Root 'package.json') -Raw | ConvertFrom-Json).version

Push-Location $Root
try {
    if (-not $SkipWeb) {
        Write-Host '==> building web bundle'
        & npm run build
        if ($LASTEXITCODE -ne 0) { throw 'web build failed' }
    }

    Write-Host '==> staging wwwroot'
    if (Test-Path $Www) { Remove-Item -Recurse -Force $Www }
    New-Item -ItemType Directory -Force -Path $Www | Out-Null
    Copy-Item -Recurse -Force (Join-Path $Dist '*') $Www

    if ($NoPublish) { Write-Host 'skipping publish'; return }

    Write-Host '==> publishing desktop (win-x64, self-contained, single file)'
    if (Test-Path $Out) { Remove-Item -Recurse -Force $Out }
    & dotnet publish (Join-Path $Root 'desktop\ElmStudio.csproj') `
        -c Release -r win-x64 --self-contained true `
        -p:PublishSingleFile=true -p:IncludeAllContentForSelfExtract=true `
        -o $Out
    if ($LASTEXITCODE -ne 0) { throw 'dotnet publish failed' }

    $exe = Join-Path $Out 'ElmStudio.exe'
    if (-not (Test-Path $exe)) { throw "expected exe not found: $exe" }

    Write-Host '==> packaging zip'
    $zip = Join-Path $Root "build\ELM-Studio-$Version-win-x64.zip"
    if (Test-Path $zip) { Remove-Item -Force $zip }
    Compress-Archive -Path (Join-Path $Out '*') -DestinationPath $zip -CompressionLevel Optimal

    $exeSize = [math]::Round((Get-Item $exe).Length / 1MB, 1)
    $zipSize = [math]::Round((Get-Item $zip).Length / 1MB, 1)
    Write-Host ''
    Write-Host "desktop exe : $exe  ($exeSize MB)"
    Write-Host "portable zip: $zip  ($zipSize MB)"
}
finally {
    Pop-Location
}
