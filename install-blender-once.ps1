$ErrorActionPreference = 'Stop'
$logPath = Join-Path $PSScriptRoot 'blender-install.log'
$winget = 'C:\Users\amita\AppData\Local\Microsoft\WindowsApps\winget.exe'
if (-not (Test-Path $winget)) { throw "Winget not found at $winget" }
$output = & $winget install --id BlenderFoundation.Blender -e --scope machine --silent --accept-source-agreements --accept-package-agreements --disable-interactivity 2>&1
$exitCode = $LASTEXITCODE
$output | Out-File -FilePath $logPath -Encoding utf8
"Installer exit code: $exitCode" | Out-File -FilePath $logPath -Append -Encoding utf8
if ($exitCode -ne 0) { exit $exitCode }
$exe = Get-ChildItem "$env:ProgramFiles\Blender Foundation" -Filter blender.exe -File -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $exe) { throw 'Installer completed but blender.exe was not found under Program Files.' }
"Blender executable: $($exe.FullName)" | Out-File -FilePath $logPath -Append -Encoding utf8
exit 0
