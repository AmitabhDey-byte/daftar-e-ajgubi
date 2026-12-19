import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import {readdir,mkdir,writeFile,readFile,copyFile} from 'node:fs/promises';
import path from 'node:path';
import {tailor} from './tailor_cast.mjs';
const cast=JSON.parse(await readFile('public/assets/cast/manifest.json','utf8'));
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
for(const [source,target] of [['public/assets/3d','godot/assets/rooms'],['public/assets/cast','godot/assets/cast'],['public/assets/props','godot/assets/props']]){
  await mkdir(target,{recursive:true});
  for(const file of (await readdir(source)).filter(name=>name.endsWith('.glb'))){
    let input=path.join(source,file);
    if(source.endsWith('/3d')){const derived=path.join('art-source/quality-review/interactive-room-exports',file);try{await readFile(derived);input=derived;}catch{}}
    const document=await io.read(input);
    if(source.endsWith('/cast'))tailor(document,path.basename(file,'.glb'),cast[path.basename(file,'.glb')]);
    // Godot's sparse decoder requires exact view lengths; dense morph arrays
    // also avoid padded sparse buffers produced by some glTF writers.
    for(const accessor of document.getRoot().listAccessors())accessor.setSparse(false);
    if(source.endsWith('/3d')){
      for(const node of document.getRoot().listNodes())if(node.getName().startsWith('actor-')){
        const children=[];node.traverse(child=>children.push(child));children.reverse().forEach(child=>child.dispose());
      }
    }
    for(const extension of document.getRoot().listExtensionsUsed())if(extension.extensionName.includes('meshopt'))extension.dispose();
    await io.write(path.join(target,file),document);
    console.log('Godot asset:',file);
  }
}
