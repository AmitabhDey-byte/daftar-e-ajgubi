import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Mesh, type Group } from 'three';

function Chamber() {
  const asset=useGLTF('/assets/3d/director.glb',false,true);
  const model=useMemo(()=>{
    const scene=asset.scene.clone(true),remove:Mesh[]=[];
    scene.traverse((object:any)=>{
      if(String(object.userData.name ?? object.name).startsWith('actor-'))remove.push(object);
      if(object instanceof Mesh){object.castShadow=true;object.receiveShadow=true;}
    });
    remove.forEach(object=>object.removeFromParent());return scene;
  },[asset.scene]);
  const {camera}=useThree();
  useEffect(()=>{camera.lookAt(0,1.20,-1.1);},[camera]);
  return <primitive object={model}/>;
}

function Judge({speaking}:{speaking:boolean}) {
  const asset=useGLTF('/assets/cast/owl.glb',false,true);
  const model=useMemo(()=>clone(asset.scene),[asset.scene]);
  const {actions}=useAnimations(asset.animations,model);
  const root=useRef<Group>(null);
  const started=useRef('');
  useFrame(({clock})=>{
    const clip=speaking?'talk':'read';
    if(started.current!==clip){actions[started.current]?.fadeOut(.3);actions[clip]?.reset().fadeIn(.3).play();started.current=clip;}
    if(root.current)root.current.rotation.y=Math.sin(clock.elapsedTime*.5)*.12;
    model.traverse((object:any)=>{if(object.morphTargetDictionary && object.morphTargetInfluences){
      const keys=object.morphTargetDictionary,v=object.morphTargetInfluences;
      v[keys.Blink]=Math.pow(Math.max(0,Math.cos(clock.elapsedTime*1.3)),45);
      v[keys.MouthOpen]=speaking?.4+Math.sin(clock.elapsedTime*11)*.18:0;
    }});
  });
  return <group ref={root} position={[0,0,-1.48]}><primitive object={model}/></group>;
}
export default function HearingWorld({speaking}:{speaking:boolean}) {
  return <div className="hearing-judge" aria-label="Animated Owl Judge presiding over the hearing">
    <Canvas shadows camera={{position:[0,2.7,5.6],fov:34}} dpr={[1,1.5]}>
      <color attach="background" args={['#29251c']}/><ambientLight intensity={2.1}/>
      <directionalLight position={[-3,5,4]} color="#ffdda1" intensity={3} castShadow/>
      <Suspense fallback={null}><Chamber/><Judge speaking={speaking}/></Suspense>
    </Canvas>
  </div>;
}
