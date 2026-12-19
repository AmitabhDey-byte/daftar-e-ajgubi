import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('all cast exports contain skinning, real animation tracks and neutral facial targets',()=>{
  const manifest=JSON.parse(readFileSync(new URL('../public/assets/cast/manifest.json',import.meta.url),'utf8'));
  for(const id of Object.keys(manifest)){
    const data=readFileSync(new URL('../public/assets/cast/'+id+'.glb',import.meta.url));
    const gltf=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString());
    assert(gltf.skins.length>=1,id+' skin');assert(gltf.skins[0].joints.length>=26,id+' joints');
    assert.equal(gltf.animations.length,43,id+' clip count');
    for(const name of ['idle','walk','run','sit_down','stand_up','write','read','search','open_drawer','pickup','carry','talk']){
      const clip=gltf.animations.find((a:any)=>a.name===name);assert(clip?.channels.length>10,id+' '+name);
    }
    const face=gltf.meshes.find((mesh:any)=>mesh.extras?.targetNames?.includes('Blink'));
    assert.deepEqual(face.extras.targetNames,['Blink','MouthOpen','BrowAngry','Smile']);
    assert(face.weights.every((weight:number)=>weight===0),id+' neutral facial default');
    assert(gltf.extensionsUsed.some((name:string)=>name.includes('meshopt')),id+' geometry compression');
  }
});
