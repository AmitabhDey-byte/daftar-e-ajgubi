param([switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$bureauRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$bureauLocal = Join-Path $bureauRoot '.local'
$bureauBin = Join-Path $bureauLocal 'postgres\pgsql\bin'
$bureauData = Join-Path $bureauLocal 'pgdata'
if (!(Test-Path -LiteralPath (Join-Path $bureauData 'PG_VERSION'))) { throw 'Run .\scripts\setup-office.ps1 first.' }
& (Join-Path $bureauBin 'pg_ctl.exe') -D $bureauData status *> $null
if ($LASTEXITCODE) {
  & (Join-Path $bureauBin 'pg_ctl.exe') -D $bureauData -l (Join-Path $bureauLocal 'postgres.log') -o '-p 55432 -h 127.0.0.1' start
  if ($LASTEXITCODE) { throw 'PostgreSQL startup failed.' }
}
$bureauApiReady = $false
try { $bureauApiReady = (Invoke-RestMethod 'http://127.0.0.1:8000/api/health' -TimeoutSec 2).database } catch {}
if (!$bureauApiReady) {
  $bureauPython = Join-Path $bureauRoot '.venv\Scripts\python.exe'
  Start-Process -FilePath $bureauPython -ArgumentList @('-m','backend.run') -WorkingDirectory $bureauRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $bureauLocal 'api.log') -RedirectStandardError (Join-Path $bureauLocal 'api-error.log')
}
$bureauWebReady = $false
try { $bureauWebReady = (Invoke-WebRequest 'http://127.0.0.1:5173' -TimeoutSec 2).StatusCode -eq 200 } catch {}
if (!$bureauWebReady) {
  $bureauNode = (Get-Command node).Source
  $bureauVite = Join-Path $bureauRoot 'node_modules\vite\bin\vite.js'
  Start-Process -FilePath $bureauNode -ArgumentList @(('"'+$bureauVite+'"'),'--host','127.0.0.1','--port','5173','--strictPort') -WorkingDirectory $bureauRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $bureauLocal 'web.log') -RedirectStandardError (Join-Path $bureauLocal 'web-error.log')
}
$bureauVoiceReady = $false
try { $bureauVoiceReady = (Invoke-WebRequest 'http://127.0.0.1:17494/api/health' -TimeoutSec 2).StatusCode -eq 200 } catch {}
if (!$bureauVoiceReady -and (Test-Path -LiteralPath (Join-Path $bureauRoot '.local\tools\mirli-source\server\dist\cli.js'))) {
  $bureauVoiceScript = Join-Path $PSScriptRoot 'start-voice.ps1'
  Start-Process -FilePath (Get-Process -Id $PID).Path -ArgumentList @('-NoProfile','-File',('"'+$bureauVoiceScript+'"')) -WorkingDirectory $bureauRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $bureauLocal 'voice.log') -RedirectStandardError (Join-Path $bureauLocal 'voice-error.log')
}
Write-Output 'OFFICE.EXE: http://127.0.0.1:5173 | API: http://127.0.0.1:8000/api/health | voice: http://127.0.0.1:17494'
if (!$NoBrowser) { Start-Process 'http://127.0.0.1:5173' }
