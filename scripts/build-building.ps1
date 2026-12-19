$ErrorActionPreference = 'Stop'
$bureauRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$bureauBlender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
Push-Location $bureauRoot
try {
  & npx tsx scripts/prepare_bureau_data.ts
  if ($LASTEXITCODE) { throw 'Building data failed.' }
  & $bureauBlender -b --python scripts/build_neighbourhood.py -- --street-only
  if ($LASTEXITCODE) { throw 'Street art failed.' }
  & $bureauBlender -b --python scripts/build_office_building.py
  if ($LASTEXITCODE) { throw 'Building art failed.' }
  & $bureauBlender -b art-source/bureau-world.blend --python scripts/prepare_interactive_rooms.py
  if ($LASTEXITCODE) { throw 'Room openings failed.' }
  & powershell -NoProfile -File scripts/build-world.ps1
  if ($LASTEXITCODE) { throw 'Godot build failed.' }
} finally { Pop-Location }
