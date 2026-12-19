$ErrorActionPreference = 'Stop'
$bureauRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$env:MIRLI_DATA_DIR = Join-Path $bureauRoot '.local\mirli'
$env:MIRLI_AUDIOCPP_BIN = Join-Path $bureauRoot '.local\tools\audio-cpp\audiocpp_cli.exe'
$env:MIRLI_AUDIOCPP_BACKEND = 'cpu'
# OmniVoice weights are approved for this user's personal, non-commercial prototype.
$bureauVoiceCli = Join-Path $bureauRoot '.local\tools\mirli-source\server\dist\cli.js'
if (!(Test-Path -LiteralPath $bureauVoiceCli)) { throw 'The local Mirli installation is missing. See BUREAU_GUIDE.md.' }
& node $bureauVoiceCli --host 127.0.0.1 --port 17494
