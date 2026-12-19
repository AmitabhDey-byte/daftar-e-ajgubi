"""Download official Godot and just the web template from its release archive."""
from pathlib import Path
from collections import OrderedDict
import httpx,zipfile,io,shutil,hashlib,json
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.local/tools/godot';OUT.mkdir(parents=True,exist_ok=True)
client=httpx.Client(follow_redirects=True,timeout=180)
release=client.get('https://api.github.com/repos/godotengine/godot-builds/releases/latest').json()
tag=release['tag_name'];(OUT/'release.json').write_text(json.dumps({'tag':tag}))
windows=next(a for a in release['assets'] if a['name'].endswith('_win64.exe.zip') and '_mono_' not in a['name'])
templates=next(a for a in release['assets'] if a['name'].endswith('_export_templates.tpz') and '_mono_' not in a['name'])
archive=OUT/windows['name']
if not archive.exists():
    print('Downloading',windows['name'],windows['size'],flush=True)
    with client.stream('GET',windows['browser_download_url']) as response:
        response.raise_for_status()
        with archive.open('wb') as file:
            for data in response.iter_bytes(1024*1024):file.write(data)
if windows.get('digest','').startswith('sha256:'):
    assert hashlib.sha256(archive.read_bytes()).hexdigest()==windows['digest'].split(':')[1]
with zipfile.ZipFile(archive) as file:
    for entry in file.infolist():
        target=(OUT/entry.filename).resolve()
        assert target.is_relative_to(OUT.resolve())
        file.extract(entry,OUT)
print('Godot binary ready',tag,flush=True)

class RemoteZip(io.RawIOBase):
    def __init__(self,url,size):self.url=url;self.size=size;self.pos=0;self.cache=OrderedDict();self.block=8*1024*1024
    def seekable(self):return True
    def readable(self):return True
    def tell(self):return self.pos
    def seek(self,offset,whence=0):
        self.pos=offset if whence==0 else self.pos+offset if whence==1 else self.size+offset
        return self.pos
    def read(self,n=-1):
        if n<0:n=self.size-self.pos
        result=bytearray()
        while n>0 and self.pos<self.size:
            index=self.pos//self.block
            if index not in self.cache:
                start=index*self.block;end=min(self.size-1,start+self.block-1)
                response=client.get(self.url,headers={'Range':f'bytes={start}-{end}'})
                response.raise_for_status()
                assert response.status_code==206,'Release host must support range downloads.'
                self.cache[index]=response.content
                if len(self.cache)>4:self.cache.popitem(last=False)
            data=self.cache[index];offset=self.pos%self.block;take=min(n,len(data)-offset)
            if take<=0:break
            result+=data[offset:offset+take];self.pos+=take;n-=take
        return bytes(result)

folder=OUT/'templates';folder.mkdir(exist_ok=True)
if not (folder/'web_nothreads_release.zip').exists():
    print('Reading official web template by HTTP ranges',flush=True)
    with zipfile.ZipFile(RemoteZip(templates['browser_download_url'],templates['size'])) as file:
        names=[n for n in file.namelist() if 'web' in n and n.endswith('.zip')]
        print('Available web templates',names,flush=True)
        selected=next(n for n in names if 'nothreads' in n and 'release' in n)
        with file.open(selected) as source,(folder/'web_nothreads_release.zip').open('wb') as target:shutil.copyfileobj(source,target)
print('Single-threaded web export template ready',flush=True)
