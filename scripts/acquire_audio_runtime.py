"""Official CPU runtime, installed without Mirli's failing Windows directory rename."""
from pathlib import Path
import httpx,zipfile,hashlib,json
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'.local/tools/audio-cpp';OUT.mkdir(parents=True,exist_ok=True)
client=httpx.Client(follow_redirects=True,timeout=180)
release=client.get('https://api.github.com/repos/0xShug0/audio.cpp/releases/latest').json()
asset=next(a for a in release['assets'] if a['name'].endswith('bin-windows-x64-cpu.zip'))
file=OUT/asset['name']
if not file.exists():
    print('Downloading official audio.cpp CPU runtime',asset['size'],flush=True)
    with client.stream('GET',asset['browser_download_url']) as response:
        response.raise_for_status()
        with file.open('wb') as target:
            for chunk in response.iter_bytes(1024*1024):target.write(chunk)
if asset.get('digest','').startswith('sha256:'):assert hashlib.sha256(file.read_bytes()).hexdigest()==asset['digest'].split(':')[1]
with zipfile.ZipFile(file) as archive:
    for entry in archive.infolist():
        target=(OUT/entry.filename).resolve();assert target.is_relative_to(OUT.resolve())
        archive.extract(entry,OUT)
binary=next(OUT.rglob('audiocpp_cli.exe'))
(OUT/'runtime.json').write_text(json.dumps({'version':release['tag_name'],'binary':str(binary),'backend':'cpu','source':asset['browser_download_url']}),encoding='utf-8')
print('CPU runtime ready',binary,flush=True)
