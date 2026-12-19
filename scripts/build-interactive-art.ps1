$ErrorActionPreference = 'Stop'
$bureauRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$bureauBlenderCommand = Get-Command blender -ErrorAction SilentlyContinue
$bureauBlender = if ($bureauBlenderCommand) { $bureauBlenderCommand.Source } else { (Get-ChildItem -LiteralPath 'C:\Program Files\Blender Foundation' -Filter blender.exe -Recurse | Sort-Object FullName -Descending | Select-Object -First 1).FullName }
if (!$bureauBlender) { throw 'Blender was not found. Add its executable to PATH.' }
Push-Location $bureauRoot
try {
  & npx tsx scripts/prepare_bureau_data.ts
  if ($LASTEXITCODE) { throw 'World data preparation failed.' }
  & $bureauBlender -b art-source/bureau-world.blend --python scripts/prepare_interactive_rooms.py
  if ($LASTEXITCODE) { throw 'Interactive room and prop export failed.' }
} finally { Pop-Location }
