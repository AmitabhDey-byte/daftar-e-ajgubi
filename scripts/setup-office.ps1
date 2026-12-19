$ErrorActionPreference = 'Stop'
$bureauRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location -LiteralPath $bureauRoot
if (!(Test-Path -LiteralPath '.venv\Scripts\python.exe')) {
  python -m venv .venv
  if ($LASTEXITCODE) { throw 'Python environment creation failed.' }
}
$bureauPython = Join-Path $bureauRoot '.venv\Scripts\python.exe'
$bureauCert = Join-Path $bureauRoot '.venv\Lib\site-packages\pip\_vendor\certifi\cacert.pem'
if (Test-Path -LiteralPath $bureauCert) {
  $env:REQUESTS_CA_BUNDLE = $bureauCert
  $env:SSL_CERT_FILE = $bureauCert
}
& $bureauPython -m pip install -r backend/requirements.txt
if ($LASTEXITCODE) { throw 'Backend dependency installation failed.' }
npm install
if ($LASTEXITCODE) { throw 'Frontend dependency installation failed.' }
$bureauBin = Join-Path $bureauRoot '.local\postgres\pgsql\bin'
if (!(Test-Path -LiteralPath (Join-Path $bureauBin 'pg_ctl.exe'))) {
  New-Item -ItemType Directory -Force -Path '.local' | Out-Null
  $bureauZip = Join-Path $bureauRoot '.local\postgres.zip'
  if (!(Test-Path -LiteralPath $bureauZip)) {
    Invoke-WebRequest 'https://get.enterprisedb.com/postgresql/postgresql-17.7-1-windows-x64-binaries.zip' -OutFile $bureauZip
  }
  Expand-Archive -LiteralPath $bureauZip -DestinationPath '.local\postgres' -Force
}
if (!(Test-Path -LiteralPath '.local\pgdata\PG_VERSION')) {
  & (Join-Path $bureauBin 'initdb.exe') -D '.local\pgdata' -U bureau --auth=trust --encoding=UTF8 --locale=C
  if ($LASTEXITCODE) { throw 'PostgreSQL initialization failed.' }
}
& (Join-Path $bureauBin 'pg_ctl.exe') -D '.local\pgdata' status *> $null
if ($LASTEXITCODE) {
  & (Join-Path $bureauBin 'pg_ctl.exe') -D '.local\pgdata' -l '.local\postgres.log' -o '-p 55432 -h 127.0.0.1' start
  if ($LASTEXITCODE) { throw 'PostgreSQL startup failed.' }
}
$bureauExists = & (Join-Path $bureauBin 'psql.exe') -h 127.0.0.1 -p 55432 -U bureau -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='bureau'"
if ($bureauExists -ne '1') {
  & (Join-Path $bureauBin 'createdb.exe') -h 127.0.0.1 -p 55432 -U bureau bureau
  if ($LASTEXITCODE) { throw 'Database creation failed.' }
}
if (!(Test-Path -LiteralPath '.env.local')) { Copy-Item -LiteralPath '.env.example' -Destination '.env.local' }
Write-Output 'Setup complete. Add GEMINI_API_KEY to .env.local, then run .\scripts\start-office.ps1.'
