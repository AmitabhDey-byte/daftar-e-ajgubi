$ErrorActionPreference = 'Stop'
$bureauRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$bureauBlenderCommand = Get-Command blender -ErrorAction SilentlyContinue
$bureauBlender = if ($bureauBlenderCommand) { $bureauBlenderCommand.Source } else { (Get-ChildItem -LiteralPath 'C:\Program Files\Blender Foundation' -Filter blender.exe -Recurse | Sort-Object FullName -Descending | Select-Object -First 1).FullName }
if (!$bureauBlender) { throw 'Blender was not found.' }
Push-Location $bureauRoot
try {
  & npx tsx scripts/prepare_bureau_data.ts
  if ($LASTEXITCODE) { throw 'World data preparation failed.' }
  & $bureauBlender -b --python scripts/build_living_cast.py
  if ($LASTEXITCODE) { throw 'Neighbourhood cast export failed.' }
  & $bureauBlender -b --python-exit-code 1 --python scripts/build_living_cast.py -- --terrace
  if ($LASTEXITCODE) { throw 'Terrace cast export failed.' }
  & .venv/Scripts/python.exe scripts/normalise_cast_faces.py
  if ($LASTEXITCODE) { throw 'Neutral face correction failed.' }
  & $bureauBlender -b --python scripts/build_neighbourhood.py
  if ($LASTEXITCODE) { throw 'Street, furniture and tea-cart export failed.' }
  & $bureauBlender -b --python scripts/build_office_building.py
  if ($LASTEXITCODE) { throw 'Office building and upper floor export failed.' }
  & $bureauBlender -b art-source/bureau-world.blend --python scripts/prepare_interactive_rooms.py
  if ($LASTEXITCODE) { throw 'Room opening export failed.' }
  & ./scripts/build-world.ps1
} finally { Pop-Location }
