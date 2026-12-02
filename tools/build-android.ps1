# Builds the Android APK without Gradle: aapt2 -> javac -> d8 -> zipalign -> apksigner.
# Requires the portable toolchain from tools/setup-android-toolchain.ps1.
# Usage: pwsh -File tools/build-android.ps1 [-SkipWeb]
param(
    [switch]$SkipWeb
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Tc = Join-Path $Root '.toolchain'

# Portable toolchain (tools/setup-android-toolchain.ps1) wins; otherwise fall back
# to a CI-provided JDK / SDK (JAVA_HOME, ANDROID_SDK_ROOT or ANDROID_HOME).
$Java = if ($env:ELM_JAVA_HOME) { $env:ELM_JAVA_HOME }
        elseif (Test-Path (Join-Path $Tc 'jdk17')) { Join-Path $Tc 'jdk17' }
        elseif ($env:JAVA_HOME) { $env:JAVA_HOME }
        else { throw 'no JDK found: run tools/setup-android-toolchain.ps1 or set JAVA_HOME' }

$Sdk = if ($env:ELM_ANDROID_SDK) { $env:ELM_ANDROID_SDK }
       elseif (Test-Path (Join-Path $Tc 'android-sdk')) { Join-Path $Tc 'android-sdk' }
       elseif ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT }
       elseif ($env:ANDROID_HOME) { $env:ANDROID_HOME }
       else { throw 'no Android SDK found: run tools/setup-android-toolchain.ps1 or set ANDROID_SDK_ROOT' }

$Bt = Join-Path $Sdk 'build-tools\34.0.0'
if (-not (Test-Path $Bt)) {
    $alt = Get-ChildItem (Join-Path $Sdk 'build-tools') -Directory -ErrorAction SilentlyContinue |
        Sort-Object Name -Descending | Select-Object -First 1
    if ($alt) { $Bt = $alt.FullName }
}
$AndroidJar = Join-Path $Sdk 'platforms\android-34\android.jar'
if (-not (Test-Path $AndroidJar)) {
    $plat = Get-ChildItem (Join-Path $Sdk 'platforms') -Directory -ErrorAction SilentlyContinue |
        Sort-Object Name -Descending | Select-Object -First 1
    if ($plat -and (Test-Path (Join-Path $plat.FullName 'android.jar'))) {
        $AndroidJar = Join-Path $plat.FullName 'android.jar'
    }
}
$Build = Join-Path $Root 'build\android'
$Assets = Join-Path $Root 'android\assets\www'
$Version = (Get-Content (Join-Path $Root 'package.json') -Raw | ConvertFrom-Json).version
# Semver -> integer versionCode (1.2.0 -> 10200) so updates are ordered.
$VersionParts = $Version.Split('.')
$VersionCode = [int]$VersionParts[0] * 10000 + [int]$VersionParts[1] * 100 + [int]$VersionParts[2]

foreach ($tool in @(
    (Join-Path $Java 'bin\javac.exe'),
    (Join-Path $Java 'bin\keytool.exe'),
    (Join-Path $Java 'bin\jar.exe'),
    (Join-Path $Bt 'aapt2.exe'),
    (Join-Path $Bt 'd8.bat'),
    (Join-Path $Bt 'zipalign.exe'),
    (Join-Path $Bt 'apksigner.bat'),
    $AndroidJar)) {
    if (-not (Test-Path $tool)) { throw "missing toolchain file: $tool`nRun tools/setup-android-toolchain.ps1 first." }
}

Push-Location $Root
try {
    # The Android build-tools .bat wrappers use JAVA_HOME/java from PATH, and the
    # system JDK may be older than the one d8 requires.
    $env:JAVA_HOME = $Java
    $env:PATH = (Join-Path $Java 'bin') + [System.IO.Path]::PathSeparator + $env:PATH

    if (-not $SkipWeb) {
        Write-Host '==> building web bundle'
        & npm run build
        if ($LASTEXITCODE -ne 0) { throw 'web build failed' }
    }

    Write-Host '==> staging assets/www'
    if (Test-Path $Assets) { Remove-Item -Recurse -Force $Assets }
    New-Item -ItemType Directory -Force -Path $Assets | Out-Null
    Copy-Item -Recurse -Force (Join-Path $Root 'dist\*') $Assets

    if (Test-Path $Build) { Remove-Item -Recurse -Force $Build }
    New-Item -ItemType Directory -Force -Path $Build, (Join-Path $Build 'gen'), (Join-Path $Build 'classes'), (Join-Path $Build 'dex') | Out-Null

    Write-Host '==> aapt2 compile'
    & (Join-Path $Bt 'aapt2.exe') compile --dir (Join-Path $Root 'android\res') -o (Join-Path $Build 'res.zip')
    if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile failed' }

    Write-Host '==> aapt2 link'
    & (Join-Path $Bt 'aapt2.exe') link `
        -o (Join-Path $Build 'base.apk') `
        -I $AndroidJar `
        --manifest (Join-Path $Root 'android\AndroidManifest.xml') `
        -R (Join-Path $Build 'res.zip') `
        -A (Join-Path $Root 'android\assets') `
        --java (Join-Path $Build 'gen') `
        --min-sdk-version 26 --target-sdk-version 34 `
        --version-code $VersionCode --version-name $Version `
        --auto-add-overlay
    if ($LASTEXITCODE -ne 0) { throw 'aapt2 link failed' }

    Write-Host '==> javac'
    $javaFiles = @(Get-ChildItem -Recurse -Filter *.java -Path (Join-Path $Root 'android\src'), (Join-Path $Build 'gen') |
        ForEach-Object { $_.FullName })
    & (Join-Path $Java 'bin\javac.exe') `
        -source 11 -target 11 `
        -classpath $AndroidJar `
        -encoding UTF-8 -nowarn `
        -d (Join-Path $Build 'classes') @javaFiles
    if ($LASTEXITCODE -ne 0) { throw 'javac failed' }

    Write-Host '==> d8 (dex)'
    & (Join-Path $Java 'bin\jar.exe') cf (Join-Path $Build 'classes.jar') -C (Join-Path $Build 'classes') .
    & (Join-Path $Bt 'd8.bat') --release --min-api 26 --lib $AndroidJar --output (Join-Path $Build 'dex') (Join-Path $Build 'classes.jar')
    if ($LASTEXITCODE -ne 0) { throw 'd8 failed' }

    $dex = Join-Path $Build 'dex\classes.dex'
    if (-not (Test-Path $dex)) { throw 'classes.dex was not produced' }

    Write-Host '==> packaging dex into apk'
    $unsigned = Join-Path $Build 'unsigned.apk'
    Copy-Item (Join-Path $Build 'base.apk') $unsigned
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [System.IO.Compression.ZipFile]::Open($unsigned, 'Update')
    try {
        $entry = $zip.GetEntry('classes.dex')
        if ($entry) { $entry.Delete() }
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $dex, 'classes.dex', 'Optimal') | Out-Null
    }
    finally { $zip.Dispose() }

    Write-Host '==> zipalign'
    $aligned = Join-Path $Build 'aligned.apk'
    & (Join-Path $Bt 'zipalign.exe') -p -f 4 $unsigned $aligned
    if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }

    Write-Host '==> signing'
    $keystore = Join-Path $Root 'android\elm-studio.keystore'
    if (-not (Test-Path $keystore)) {
        Write-Host '    creating release keystore (non-secret, committed for reproducible sideload builds)'
        & (Join-Path $Java 'bin\keytool.exe') -genkeypair -v `
            -keystore $keystore -storetype PKCS12 `
            -storepass elmstudio -keypass elmstudio `
            -alias elmstudio -keyalg RSA -keysize 2048 -validity 10000 `
            -dname "CN=ELM Studio, OU=apples1949, O=ELM Studio, L=Beijing, C=CN"
        if ($LASTEXITCODE -ne 0) { throw 'keytool failed' }
    }

    $outApk = Join-Path $Build "ELM-Studio-$Version.apk"
    & (Join-Path $Bt 'apksigner.bat') sign `
        --ks $keystore --ks-pass pass:elmstudio --key-pass pass:elmstudio --ks-key-alias elmstudio `
        --min-sdk-version 26 `
        --out $outApk $aligned
    if ($LASTEXITCODE -ne 0) { throw 'apksigner failed' }

    & (Join-Path $Bt 'apksigner.bat') verify --min-sdk-version 26 $outApk
    if ($LASTEXITCODE -ne 0) { throw 'apk signature verification failed' }

    & (Join-Path $Bt 'aapt2.exe') dump badging $outApk | Select-Object -First 4

    $size = [math]::Round((Get-Item $outApk).Length / 1MB, 1)
    Write-Host ''
    Write-Host "apk: $outApk  ($size MB)"
}
finally {
    Pop-Location
}

