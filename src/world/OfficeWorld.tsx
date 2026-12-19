import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF, useProgress } from '@react-three/drei';
import { Physics, RigidBody, CuboidCollider, CapsuleCollider, useRapier, type RapierRigidBody, type RapierCollider } from '@react-three/rapier';
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { PEOPLE, WORLD, point, type RoomId } from '../game/world';
import { useGameStore } from '../game/store';
import type { GameStageInput } from '../game/stage';
import type { Person } from '../Character';

const clean=(object:THREE.Object3D)=>String(object.userData.name ?? object.name).replace(/\.\d{3,}$/,'');

function RoomSet({room}:{room:RoomId}) {
  const asset=useGLTF('/assets/3d/'+WORLD[room].asset+'.glb',false,true);
  const model=useMemo(()=>{
    const scene=asset.scene.clone(true);
    const remove:THREE.Object3D[]=[];
    scene.traverse(object=>{
      if(clean(object).startsWith('actor-'))remove.push(object);
      if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;}
    });
    remove.forEach(object=>object.removeFromParent());
    return scene;
  },[asset.scene]);
  useFrame((_,dt)=>{
    const game=useGameStore.getState().game;
    model.traverse(object=>{
      const name=clean(object);
      if(name==='ceiling-fan' && game.objects.fan.condition==='on' && game.phase==='shift')object.rotation.y+=dt*2.2;
      if(name==='interactive-door')object.rotation.y=THREE.MathUtils.damp(object.rotation.y,
        game.objects.door_7half.condition==='open'?-Math.PI/2:0,6,dt);
    });
  });
  return <primitive object={model}/>;
}

function CollisionWorld({room}:{room:RoomId}) {
  return <>
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider args={[6.2,.12,4.2]} position={[0,-.13,0]}/>
      <CuboidCollider args={[.1,3.1,4.1]} position={[-5.55,3,0]}/>
      <CuboidCollider args={[.1,3.1,4.1]} position={[5.55,3,0]}/>
      <CuboidCollider args={[5.6,3,.1]} position={[0,3,-3.70]}/>
      {WORLD[room].blocked.map(([x0,x1,z0,z1],i)=><CuboidCollider key={i}
        args={[Math.max(.1,(x1-x0)/2-.16),.72,Math.max(.1,(z1-z0)/2-.16)]}
        position={[(x1+x0)/2,.72,(z1+z0)/2]}/>)}
    </RigidBody>
  </>;
}

function FollowCamera() {
  const {camera,gl}=useThree();
  const {world,rapier}=useRapier();
  const orbit=useRef({yaw:0,pitch:.30,distance:6.1,drag:false,lastX:0,lastY:0});
  const target=useRef(new THREE.Vector3());
  const desired=useRef(new THREE.Vector3());
  useEffect(()=>{
    const canvas=gl.domElement;
    const down=(event:PointerEvent)=>{
      if(event.button!==2)return;
      orbit.current.drag=true;orbit.current.lastX=event.clientX;orbit.current.lastY=event.clientY;
      canvas.setPointerCapture(event.pointerId);
    };
    const move=(event:PointerEvent)=>{
      const current=orbit.current;
      if(!current.drag)return;
      const sensitivity=useGameStore.getState().sensitivity;
      current.yaw-=(event.clientX-current.lastX)*.006*sensitivity;
      current.pitch=THREE.MathUtils.clamp(current.pitch+(event.clientY-current.lastY)*.004*sensitivity,.12,.88);
      current.lastX=event.clientX;current.lastY=event.clientY;
      useGameStore.getState().setYaw(current.yaw);
    };
    const up=()=>{orbit.current.drag=false;};
    const menu=(event:Event)=>event.preventDefault();
    const wheel=(event:WheelEvent)=>{event.preventDefault();orbit.current.distance=THREE.MathUtils.clamp(orbit.current.distance+event.deltaY*.005,3.0,9);};
    canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);
    canvas.addEventListener('contextmenu',menu);canvas.addEventListener('wheel',wheel,{passive:false});
    return ()=>{canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('contextmenu',menu);canvas.removeEventListener('wheel',wheel);};
  },[gl]);
  useFrame((_,dt)=>{
    const state=useGameStore.getState().game;
    const p=state.player.position,o=orbit.current;
    target.current.set(p.x,1.35,p.z);
    desired.current.set(p.x+Math.sin(o.yaw)*o.distance*Math.cos(o.pitch),
      1.65+Math.sin(o.pitch)*o.distance,p.z+Math.cos(o.yaw)*o.distance*Math.cos(o.pitch));
    const direction=desired.current.clone().sub(target.current);
    const length=direction.length();direction.normalize();
    const ray=new rapier.Ray(target.current,direction);
    const hit=world.castRay(ray,length,true,undefined,undefined,undefined,undefined,collider=>collider.parent()?.isFixed() ?? false);
    if(hit && hit.timeOfImpact>.4)desired.current.copy(target.current).addScaledVector(direction,Math.max(.7,hit.timeOfImpact-.22));
    camera.position.lerp(desired.current,1-Math.exp(-7*dt));
    camera.lookAt(target.current);
  });
  return null;
}

function LedgerDrawer() {
  const drawer=useRef<THREE.Group>(null);
  useFrame((_,dt)=>{
    const game=useGameStore.getState().game,actor=game.characters.kakkeshwar;
    const opened=game.objects.archive_cabinet.condition==='open' || (actor.room==='archive' && ['open_drawer','search','pickup'].includes(actor.action));
    if(drawer.current)drawer.current.position.z=THREE.MathUtils.damp(drawer.current.position.z,opened?-1.02:-1.46,5,dt);
  });
  return <group ref={drawer} position={[-1.3,1.11,-1.46]}>
    <mesh castShadow receiveShadow><boxGeometry args={[.96,.25,.42]}/><meshStandardMaterial color="#50351d" roughness={.88}/></mesh>
    <mesh position={[0,0,.223]}><boxGeometry args={[.18,.035,.035]}/><meshStandardMaterial color="#95783f" metalness={.55} roughness={.6}/></mesh>
    <mesh position={[0,.139,0]} rotation={[0,.03,0]}><boxGeometry args={[.63,.035,.31]}/><meshStandardMaterial color="#c3b18a" roughness={.97}/></mesh>
  </group>;
}

function Employee({id,onSelect}:{id:Person;onSelect:(id:Person)=>void}) {
  const asset=useGLTF('/assets/cast/'+id+'.glb',false,true);
  const model=useMemo(()=>clone(asset.scene),[asset.scene]);
  const clips=useMemo(()=>{
    const upper=(name:string)=>/^(chest|neck|head|shoulder|arm|forearm|hand|finger|thumb)/i.test(name);
    const combined:THREE.AnimationClip[]=[];
    for(const gait of ['walk','run'])for(const gesture of ['carry','argue','talk']){
      const lower=asset.animations.find(clip=>clip.name===gait),top=asset.animations.find(clip=>clip.name===gesture);
      if(lower && top)combined.push(new THREE.AnimationClip(gait+'_'+gesture,lower.duration,
        [...lower.tracks.filter(track=>!upper(track.name)),...top.tracks.filter(track=>upper(track.name))]));
    }
    const sitting=asset.animations.find(clip=>clip.name==='sit');
    if(sitting)for(const work of ['write','type']){
      const activity=asset.animations.find(clip=>clip.name===work);
      if(activity)combined.push(new THREE.AnimationClip(work+'_sit',activity.duration,
        [...sitting.tracks.filter(track=>!upper(track.name)),...activity.tracks.filter(track=>upper(track.name))]));
    }
    return [...asset.animations,...combined];
  },[asset.animations]);
  const {actions,mixer}=useAnimations(clips,model);
  const group=useRef<THREE.Group>(null);
  const body=useRef<RapierRigidBody>(null),capsule=useRef<RapierCollider>(null);
  const {world}=useRapier();
  const controller=useRef<ReturnType<typeof world.createCharacterController>|null>(null);
  const active=useRef(''),yaw=useRef(Math.PI),last=useRef(new THREE.Vector3()),stride=useRef(0);
  const head=useMemo(()=>model.getObjectByName('head'),[model]);
  const neck=useMemo(()=>model.getObjectByName('neck'),[model]);
  const hand=useMemo(()=>model.getObjectByName('handR') ?? model.getObjectByName('hand.R'),[model]);
  const document=useRef<THREE.Mesh|null>(null);
  useEffect(()=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(.20,.015,.29),new THREE.MeshStandardMaterial({color:'#d3bf91',roughness:.9}));
    mesh.position.set(0,.12,.08);mesh.visible=false;
    hand?.add(mesh);
    document.current=mesh;
    return()=>{document.current=null;mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();};
  },[hand]);
  useEffect(()=>{
    model.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;}});
    const p=useGameStore.getState().game.characters[id].position;
    body.current?.setTranslation({x:p.x,y:.9,z:p.z},true);
    last.current.set(p.x,0,p.z);
    const instance=world.createCharacterController(.012);
    instance.enableAutostep(.22,.12,true);
    instance.enableSnapToGround(.20);
    controller.current=instance;
    return ()=>{controller.current=null;world.removeCharacterController(instance);mixer.stopAllAction();};
  },[world,model,mixer,id]);
  useFrame((_,dt)=>{
    const game=useGameStore.getState().game;
    const actor=game.characters[id];
    if(!group.current || !body.current || !capsule.current || !controller.current)return;
    group.current.visible=actor.room===game.room;
    if(!group.current.visible)return;
    const movement=actor.action==='walk' || actor.action==='run' || (actor.carrying && actor.path.length>0);
    const gait=actor.action==='run'?'run':'walk';
    const carrying=actor.carrying || (id==='nyara' && game.player.inventory.length>0);
    const gesture=carrying?'carry':actor.emotion==='angry'?'argue':actor.emotion==='talking'?'talk':null;
    const wanted=movement?(gesture?gait+'_'+gesture:gait):id!=='nyara' && ['write','type'].includes(actor.action)?actor.action+'_sit':actor.action;
    const clip=actions[wanted]?wanted:'idle';
    if(active.current!==clip) {
      actions[active.current]?.fadeOut(.18);
      const action=actions[clip];
      if(action){
        action.reset().setLoop(['sit_down','stand_up','pickup','putdown','open_drawer','pass','receive','start','stop'].includes(clip)?THREE.LoopOnce:THREE.LoopRepeat,Infinity);
        action.clampWhenFinished=true;action.fadeIn(.18).play();
      }
      active.current=clip;
    }
    const at=body.current.translation();
    const delta={x:(actor.position.x-at.x)*Math.min(1,dt*17),y:-.05,z:(actor.position.z-at.z)*Math.min(1,dt*17)};
    controller.current.computeColliderMovement(capsule.current,delta);
    const allowed=controller.current.computedMovement();
    const destination={x:at.x+allowed.x,y:.9,z:at.z+allowed.z};
    // Room transitions and respawns place a body directly at its entrance.
    if(Math.hypot(actor.position.x-at.x,actor.position.z-at.z)>6) {
      destination.x=actor.position.x;destination.z=actor.position.z;
      body.current.setTranslation(destination,true);
    } else body.current.setNextKinematicTranslation(destination);
    const dx=destination.x-last.current.x,dz=destination.z-last.current.z;
    const velocity=Math.hypot(dx,dz)/Math.max(dt,.001);
    if(movement && Math.hypot(dx,dz)>.001) {
      const target=Math.atan2(dx,dz);
      yaw.current+=Math.atan2(Math.sin(target-yaw.current),Math.cos(target-yaw.current))*Math.min(1,dt*10);
      const action=actions[clip];
      if(action)action.timeScale=THREE.MathUtils.clamp(velocity/(clip.startsWith('run')?4.4:2.4),.1,1.7);
    } else if(actor.lookAt) {
      const target=Math.atan2(actor.lookAt.x-actor.position.x,actor.lookAt.z-actor.position.z);
      yaw.current+=Math.atan2(Math.sin(target-yaw.current),Math.cos(target-yaw.current))*Math.min(1,dt*4);
    }
    group.current.position.set(destination.x,0,destination.z);
    group.current.rotation.y=yaw.current;
    last.current.set(destination.x,0,destination.z);
    stride.current+=dt;
    if(head) {
      const look=actor.lookAt ?? (game.characters.nyara.room===actor.room && id!=='nyara'?game.player.position:undefined);
      if(look) {
        const target=Math.atan2(look.x-actor.position.x,look.z-actor.position.z)-yaw.current;
        head.rotation.y+=THREE.MathUtils.clamp(Math.atan2(Math.sin(target),Math.cos(target)),-.55,.55)*.45;
      }
      head.rotation.x+=Math.sin(stride.current*.7)*.014;
    }
    if(neck && actor.emotion==='surprised')neck.rotation.x-=.045;
    const meshes:THREE.Mesh[]=[];
    model.traverse(object=>{if(object instanceof THREE.Mesh && object.morphTargetInfluences)meshes.push(object);});
    for(const mesh of meshes){
      const dict=mesh.morphTargetDictionary!,values=mesh.morphTargetInfluences!;
      if(dict.Blink!==undefined)values[dict.Blink]=Math.pow(Math.max(0,Math.cos(stride.current*1.2)),38);
      if(dict.MouthOpen!==undefined)values[dict.MouthOpen]=actor.action==='talk'?.5+Math.sin(stride.current*13)*.2:actor.emotion==='surprised'?.6:0;
      if(dict.BrowAngry!==undefined)values[dict.BrowAngry]=actor.emotion==='angry'?.8:0;
      if(dict.Smile!==undefined)values[dict.Smile]=actor.emotion==='happy'?.9:0;
    }
    if(document.current)document.current.visible=carrying || ['read','write','write_sit','sort','carry','pass','receive'].includes(clip);
  });
  return <>
    <RigidBody ref={body} type="kinematicPosition" colliders={false} enabledRotations={[false,false,false]}>
      <CapsuleCollider ref={capsule} args={[.61,.19]}/>
    </RigidBody>
    <group ref={group} onClick={event=>{event.stopPropagation();if(id!=='nyara')onSelect(id);}}>
      <primitive object={model}/>
    </group>
  </>;
}

function ProjectLabels({overlay}:{overlay:React.RefObject<HTMLDivElement|null>}) {
  const {camera,size}=useThree();
  const vector=useMemo(()=>new THREE.Vector3(),[]);
  useFrame(()=>{
    for(const label of overlay.current?.querySelectorAll<HTMLElement>('[data-world]') ?? []){
      const [x,y,z]=label.dataset.world!.split(',').map(Number);
      vector.set(x,y,z).project(camera);
      const show=vector.z>-1 && vector.z<1 && Math.abs(vector.x)<1.15 && Math.abs(vector.y)<1.15;
      label.style.visibility=show?'visible':'hidden';
      label.style.transform=`translate(${(vector.x*.5+.5)*size.width}px,${(-vector.y*.5+.5)*size.height}px) translate(-50%,-50%)`;
    }
  });
  return null;
}
function OfficeScene({room,game,onSelect,overlay}:{room:RoomId;game:GameStageInput;onSelect:(id:Person)=>void;overlay:React.RefObject<HTMLDivElement|null>}) {
  return <>
    <color attach="background" args={['#37332a']}/>
    <fog attach="fog" args={['#655a43',14,37]}/>
    <hemisphereLight args={['#e5e7d7','#68523b',2.1]}/>
    <directionalLight position={[-4,9,6]} intensity={2.5} color="#ffe2ac" castShadow
      shadow-mapSize={[2048,2048]} shadow-camera-left={-9} shadow-camera-right={9}
      shadow-camera-top={8} shadow-camera-bottom={-8} shadow-normalBias={.04}/>
    <pointLight position={[0,4,-1]} color="#ffb86b" intensity={35} distance={12}/>
    <RoomSet room={room}/>
    {room==='archive' && <LedgerDrawer/>}
    <CollisionWorld room={room}/>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,.025,0]} visible={false}
      onClick={event=>{if(game.active){event.stopPropagation();game.onGround(point(event.point.x,event.point.z));}}}>
      <planeGeometry args={[11,7]}/><meshBasicMaterial/>
    </mesh>
    {PEOPLE.filter(id=>game.actors[id].visible).map(id=><Employee key={room+id} id={id} onSelect={onSelect}/>)}
    <ProjectLabels overlay={overlay}/>
    <FollowCamera/>
  </>;
}

export default function OfficeWorld({room,game,onSelect}:{room:RoomId;game:GameStageInput;onSelect:(id:Person)=>void}) {
  const overlay=useRef<HTMLDivElement>(null);
  const {active}=useProgress();
  return <><Canvas shadows camera={{position:[0,5,10],fov:49,near:.15,far:70}} dpr={[1,1.7]}
    gl={{antialias:true,powerPreference:'high-performance'}} style={{position:'absolute',inset:0}}
    onCreated={({gl})=>{gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.13;}}>
    <Suspense fallback={null}>
      <Physics timeStep={1/60} gravity={[0,-9.81,0]}>
        <OfficeScene key={room} room={room} game={game} onSelect={onSelect} overlay={overlay}/>
      </Physics>
    </Suspense>
  </Canvas><div ref={overlay} className="world-labels">
    {game.markers.map(marker=><button key={marker.id} data-world={`${marker.at.x},${marker.at.y},${marker.at.z}`}
      className="world-hotspot" aria-pressed={game.selected===marker.id} onClick={()=>game.onObject(marker.id)} disabled={!game.active}>
      {marker.label}{marker.state?' · '+marker.state:''}</button>)}
    {WORLD[room].exits.map((exit,i)=><button key={exit} data-world={`${-4.7+i*2.4},2.7,-3.25`} className="world-exit"
      disabled={!game.active} onClick={()=>useGameStore.getState().command({type:'travel',room:exit})}>↗ {WORLD[exit].label}</button>)}
  </div>{active && <span className="scene3d-status">Opening the bureau…</span>}</>;
}
