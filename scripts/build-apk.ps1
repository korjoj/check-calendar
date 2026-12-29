# 휴대폰 설치용 APK를 만들어 dist 폴더에 저장한다
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$tools = 'D:\toolsetc\android-toolchain'
$env:JAVA_HOME = "$tools\jdk\jdk-21.0.13.1+2"
$env:ANDROID_HOME = "$tools\sdk"
$env:GRADLE_USER_HOME = "$tools\gradle-home"
$env:NODE_ENV = 'production'

Set-Location $root
npx expo prebuild --platform android --no-install
if ($LASTEXITCODE) { exit $LASTEXITCODE }

Set-Location "$root\android"
.\gradlew.bat :app:assembleRelease -I "$PSScriptRoot\cmake.init.gradle" '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a' --build-cache --console=plain
if ($LASTEXITCODE) { exit $LASTEXITCODE }

New-Item -ItemType Directory -Force "$root\dist" | Out-Null
Copy-Item "$root\android\app\build\outputs\apk\release\app-release.apk" "$root\dist\check-calendar.apk" -Force
Write-Host "완료: $root\dist\check-calendar.apk"
