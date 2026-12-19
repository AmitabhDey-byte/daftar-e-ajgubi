"""Reset exported neutral face weights without touching geometry, skinning or animation data."""
import json,struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
for id in ['tea_seller','peon','visitor','clerk','archivist','archive_assistant','brahmadaitya','mecho_bhoot','nalin','charu']:
    if not (ROOT/'public/assets/cast'/f'{id}.glb').exists():continue
    path=ROOT/'public/assets/cast'/f'{id}.glb';data=path.read_bytes();chunks=[];offset=12
    while offset<len(data):
        length,kind=struct.unpack_from('<II',data,offset);offset+=8
        chunk=data[offset:offset+length];offset+=length
        if kind==0x4e4f534a:
            document=json.loads(chunk)
            for mesh in document.get('meshes',[]):
                if mesh.get('weights'):mesh['weights']=[0]*len(mesh['weights'])
            for node in document.get('nodes',[]):
                if node.get('weights'):node['weights']=[0]*len(node['weights'])
            chunk=json.dumps(document,separators=(',',':'),ensure_ascii=False).encode('utf-8');chunk+=b' '*((-len(chunk))%4)
        chunks.append(struct.pack('<II',len(chunk),kind)+chunk)
    body=b''.join(chunks);path.write_bytes(struct.pack('<4sII',b'glTF',2,12+len(body))+body)
try:import bpy
except ImportError:pass
else:
    for mesh in bpy.data.meshes:
        if mesh.shape_keys:
            for key in mesh.shape_keys.key_blocks:key.value=0
    if Path(bpy.data.filepath).stem=='neighbourhood-cast':bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath)
print('Neutral face weights reset for neighbourhood and terrace staff.')
