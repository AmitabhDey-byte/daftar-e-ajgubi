$ErrorActionPreference = 'Stop'
$bureauRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location $bureauRoot
try {
  & npx tsx scripts/prepare_bureau_data.ts
  if ($LASTEXITCODE) { throw 'World data preparation failed.' }
  & node scripts/prepare_godot_assets.mjs
  if ($LASTEXITCODE) { throw 'Godot asset conversion failed.' }
  $bureauGodot = Join-Path $bureauRoot '.local\tools\godot\Godot_v4.8-stable_win64_console.exe'
  & $bureauGodot --headless --path godot --editor --import --quit
  if ($LASTEXITCODE) { throw 'Godot import failed.' }
  & $bureauGodot --headless --path godot --export-release Web ../public/godot/index.html
  if ($LASTEXITCODE) { throw 'Godot export failed.' }
} finally { Pop-Location }
