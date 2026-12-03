# Deploys the built web app to the GitHub Pages repository (apples1949.github.io)
# and pushes the commit with the local git client.
#
# Usage:
#   pwsh -File tools/deploy-pages.ps1                  # build + deploy + push
#   pwsh -File tools/deploy-pages.ps1 -NoPush          # build + deploy, no push
#   pwsh -File tools/deploy-pages.ps1 -RepoPath D:\gh\apples1949.github.io
param(
    [string]$RepoPath = '',
    [string]$Remote = 'https://github.com/apples1949/apples1949.github.io.git',
    [string]$SubDir = 'elm-studio',
    [switch]$NoPush,
    [switch]$SkipBuild
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Version = (Get-Content (Join-Path $Root 'package.json') -Raw | ConvertFrom-Json).version

if (-not $RepoPath) { $RepoPath = Join-Path $Root 'build\pages' }

Push-Location $Root
try {
    if (-not $SkipBuild) {
        Write-Host '==> building web bundle'
        & npm run build
        if ($LASTEXITCODE -ne 0) { throw 'web build failed' }
    }

    if (-not (Test-Path (Join-Path $RepoPath '.git'))) {
        Write-Host "==> cloning pages repository into $RepoPath"
        New-Item -ItemType Directory -Force -Path (Split-Path $RepoPath -Parent) | Out-Null
        & git clone --depth 1 $Remote $RepoPath
        if ($LASTEXITCODE -ne 0) { throw 'git clone failed' }
    }

    $target = Join-Path $RepoPath $SubDir
    Write-Host "==> copying dist -> $target"
    if (Test-Path $target) { Remove-Item -Recurse -Force $target }
    New-Item -ItemType Directory -Force -Path $target | Out-Null
    Copy-Item -Recurse -Force (Join-Path $Root 'dist\*') $target

    # GitHub Pages must not run Jekyll over the Vite output.
    New-Item -ItemType File -Force -Path (Join-Path $RepoPath '.nojekyll') | Out-Null

    # First deploy replaces the placeholder landing page; later deploys leave it alone.
    $indexPath = Join-Path $RepoPath 'index.html'
    $replaceLanding = $true
    if (Test-Path $indexPath) {
        $current = Get-Content $indexPath -Raw
        if ($current -notmatch 'hello world' -and $current -match 'ELM Studio') { $replaceLanding = $false }
    }
    if ($replaceLanding) {
        Write-Host '==> writing landing page'
        $landing = @'
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>apples1949.github.io</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center;
    background: radial-gradient(1200px 600px at 50% -10%, #14213a, #080d16 60%);
    color: #e6edf7;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  }
  .wrap { width: min(760px, 92vw); padding: 40px 0; }
  h1 { font-size: 30px; margin: 0 0 6px; letter-spacing: -0.02em; }
  p.sub { color: #9aa9c2; margin: 0 0 28px; }
  a.card {
    display: block; text-decoration: none; color: inherit;
    background: #121b2c; border: 1px solid #1f2c44; border-radius: 14px;
    padding: 18px 20px; margin-bottom: 12px; transition: border-color .15s, transform .07s;
  }
  a.card:hover { border-color: #5bd35a; transform: translateY(-1px); }
  .card h2 { margin: 0 0 4px; font-size: 17px; display: flex; align-items: center; gap: 8px; }
  .card span { color: #9aa9c2; font-size: 13.5px; }
  .dot { width: 9px; height: 9px; border-radius: 50%; background: #5bd35a; box-shadow: 0 0 0 3px rgba(91,211,90,.16); }
  footer { color: #6b7c99; font-size: 12px; margin-top: 24px; }
  footer a { color: #58a6ff; }
</style>
</head>
<body>
<div class="wrap">
  <h1>apples1949</h1>
  <p class="sub">Static tools and experiments.</p>
  <a class="card" href="./elm-studio/">
    <h2><span class="dot"></span>ELM Studio · PvZ2 关卡工坊</h2>
    <span>植物大战僵尸 2 关卡编辑器 —— 波次编排、点数预算、ELM 兼容关卡代码导出</span>
  </a>
  <a class="card" href="./1.html">
    <h2>1.html</h2>
    <span>image viewer</span>
  </a>
  <footer>Also on <a href="https://github.com/apples1949/elm-studio">GitHub</a> · MIT License</footer>
</div>
</body>
</html>
'@
        Set-Content -Path $indexPath -Value $landing -Encoding utf8
    }

    Push-Location $RepoPath
    try {
        & git add -A
        $status = & git status --porcelain
        if (-not $status) {
            Write-Host 'nothing to deploy — repository already up to date'
            return
        }
        & git -c user.name="$(git config user.name)" -c user.email="$(git config user.email)" `
            commit -m "deploy(elm-studio): v$Version"
        if ($LASTEXITCODE -ne 0) { throw 'git commit failed' }
        if (-not $NoPush) {
            Write-Host '==> pushing to GitHub Pages'
            & git push origin HEAD
            if ($LASTEXITCODE -ne 0) {
                # The pages repo is shared with other automations (e.g. the L4D2
                # status updater), so integrate remote work and retry once.
                Write-Host '    push rejected — rebasing onto origin/main and retrying'
                & git fetch origin main
                if ($LASTEXITCODE -ne 0) { throw 'git fetch failed' }
                & git rebase origin/main
                if ($LASTEXITCODE -ne 0) { throw 'git rebase failed (resolve conflicts manually in build/pages)' }
                & git push origin HEAD:main
                if ($LASTEXITCODE -ne 0) { throw 'git push failed' }
            }
            Write-Host ''
            Write-Host "deployed: https://apples1949.github.io/$SubDir/"
        } else {
            Write-Host 'skipped push (-NoPush)'
        }
    }
    finally { Pop-Location }
}
finally {
    Pop-Location
}
