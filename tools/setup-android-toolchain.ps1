# Downloads and installs the portable Android build toolchain (JDK 17 + Android SDK
# build-tools/platform) into .toolchain/ so the APK can be built without Android Studio.
# Usage: pwsh -File tools/setup-android-toolchain.ps1
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Tc = Join-Path $Root '.toolchain'
$Jdk = Join-Path $Tc 'jdk17'
$Sdk = Join-Path $Tc 'android-sdk'
$Dl = Join-Path $Tc 'downloads'
New-Item -ItemType Directory -Force -Path $Tc, $Dl, $Sdk | Out-Null

function Get-File($Url, $Out) {
    if (Test-Path $Out) { Write-Host "  already have $(Split-Path $Out -Leaf)"; return }
    Write-Host "  downloading $(Split-Path $Out -Leaf) ..."
    curl.exe -L --fail --retry 3 -o $Out $Url
    if ($LASTEXITCODE -ne 0) { throw "download failed: $Url" }
}

# --- JDK 17 (Microsoft OpenJDK) -------------------------------------------------
if (-not (Test-Path (Join-Path $Jdk 'bin\java.exe'))) {
    $zip = Join-Path $Dl 'jdk17.zip'
    Get-File 'https://aka.ms/download-jdk/microsoft-jdk-17.0.13-windows-x64.zip' $zip
    Write-Host '  extracting JDK ...'
    $tmp = Join-Path $Dl 'jdk17x'
    if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
    Expand-Archive -Path $zip -DestinationPath $tmp
    $inner = Get-ChildItem $tmp -Directory | Select-Object -First 1
    if (Test-Path $Jdk) { Remove-Item -Recurse -Force $Jdk }
    Move-Item $inner.FullName $Jdk
    Remove-Item -Recurse -Force $tmp
}
$env:JAVA_HOME = $Jdk
& (Join-Path $Jdk 'bin\java.exe') -version

# --- Android command line tools ------------------------------------------------
$CmdTools = Join-Path $Sdk 'cmdline-tools\latest'
if (-not (Test-Path (Join-Path $CmdTools 'bin\sdkmanager.bat'))) {
    $zip = Join-Path $Dl 'cmdline-tools.zip'
    Get-File 'https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip' $zip
    Write-Host '  extracting cmdline-tools ...'
    $tmp = Join-Path $Dl 'cmdx'
    if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
    Expand-Archive -Path $zip -DestinationPath $tmp
    New-Item -ItemType Directory -Force -Path (Join-Path $Sdk 'cmdline-tools') | Out-Null
    if (Test-Path $CmdTools) { Remove-Item -Recurse -Force $CmdTools }
    Move-Item (Join-Path $tmp 'cmdline-tools') $CmdTools
    Remove-Item -Recurse -Force $tmp
}

Write-Host '  installing SDK packages ...'
$env:ANDROID_HOME = $Sdk
$env:ANDROID_SDK_ROOT = $Sdk
$sdkmanager = Join-Path $CmdTools 'bin\sdkmanager.bat'
$pkgs = @('platform-tools', 'platforms;android-34', 'build-tools;34.0.0')
$yes = ("y`n" * 100)
$yes | & $sdkmanager --sdk_root=$Sdk @pkgs | Out-Host
if ($LASTEXITCODE -ne 0) { throw 'sdkmanager failed' }

foreach ($p in @('build-tools\34.0.0\aapt2.exe', 'build-tools\34.0.0\apksigner.bat', 'build-tools\34.0.0\d8.bat', 'platforms\android-34\android.jar')) {
    $full = Join-Path $Sdk $p
    if (-not (Test-Path $full)) { throw "missing: $full" }
}
Write-Host ''
Write-Host "Toolchain ready:"
Write-Host "  JAVA_HOME  = $Jdk"
Write-Host "  ANDROID_SDK= $Sdk"
