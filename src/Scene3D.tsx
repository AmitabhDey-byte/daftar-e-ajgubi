import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Act, Fx, Room } from './App';
import type { Mood, Person } from './Character';
import type { GameStageInput } from './game/stage';

type Props = {
  room: Room;
  moods: Record<Person, Mood>;
  acts: Record<Person, Act>;
  motion: boolean;
  doorOpen: boolean;
  effect: Fx | null;
  onSelect: (person: Person) => void;
  onDoor: () => void;
  game?: GameStageInput;
};

const isPerson = (value: string): value is Person =>
  value === 'cat' || value === 'kakkeshwar' || value === 'hijibijbij' || value === 'udo' || value === 'budho' || value === 'nyara';

const nodeName = (object: THREE.Object3D) =>
  String(object.userData.name ?? object.name).replace(/\.\d{3,}$/, '');

function disposeModel(model: THREE.Object3D) {
  const resources = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture>();
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    resources.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      resources.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) resources.add(value);
      }
    }
  });
  resources.forEach((resource) => resource.dispose());
}

export default function Scene3D(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef(props);
  const markerElements = useRef(new Map<string,HTMLButtonElement>());
  const playerLabel = useRef<HTMLSpanElement>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  useEffect(() => { live.current = props; }, [props]);

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let alive = true;
    const outdoor = props.room.area === 'Neighbourhood';
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1a1d1e');
    scene.fog = new THREE.FogExp2(outdoor ? '#637070' : '#564630', outdoor ? .012 : .009);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      setLoading(false);
      setLoadError(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.17;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.className = 'scene3d-canvas';
    renderer.domElement.setAttribute('aria-label', props.game
      ? `${props.room.name}. Click the floor to walk or a character to interact.`
      : `${props.room.name}, interactive 3D scene. Drag a character to reposition it.`);
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xd8e4e8, 0x654935, outdoor ? 1.78 : 1.33));
    const key = new THREE.DirectionalLight(0xfff1da, outdoor ? 2.55 : 1.93);
    key.position.set(-5.5, 10, 7.2);
    key.castShadow = true;
    const shadowSize = container.clientWidth < 520 ? 1024 : 2048;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    Object.assign(key.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: .5, far: 26 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias = .045;
    key.shadow.bias = -.00035;
    key.shadow.intensity = .73;
    scene.add(key);
    const fill = new THREE.PointLight(0xffad58, 27, 13, 2);
    fill.position.set(outdoor ? 4.5 : .9, outdoor ? 4.35 : 4.50, outdoor ? 1.3 : -.85);
    scene.add(fill);
    const windowLight = new THREE.PointLight(0xaad7ec, outdoor ? 19 : 35, 13, 2);
    windowLight.position.set(-3.7, 3.9, -2.75);
    scene.add(windowLight);

    const world = new THREE.Group();
    scene.add(world);
    const actors = new Map<Person, THREE.Object3D>();
    const eyes = new Map<Person, THREE.Mesh[]>();
    const fans: THREE.Object3D[] = [];
    const steamPlumes: { object: THREE.Object3D; height: number }[] = [];
    const shadows: { object: THREE.Object3D; x: number; z: number }[] = [];
    const leaves: THREE.Object3D[] = [];
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const dragPoint = new THREE.Vector3();
    const dragOffset = new THREE.Vector3();
    let dragging: THREE.Object3D | null = null;
    let door: THREE.Object3D | undefined;
    const projection = new THREE.Vector3();
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    setLoading(true);
    setLoadError(false);
    loader.load(`/assets/3d/${props.room.id}.glb`, (gltf) => {
      if (!alive) { disposeModel(gltf.scene); return; }
      world.add(gltf.scene);
      gltf.scene.traverse((object) => {
        const name = nodeName(object);
        if (name.startsWith('actor-')) {
          const id = name.slice('actor-'.length);
          if (isPerson(id)) {
            actors.set(id, object);
            object.userData.baseY = object.position.y;
            const actorEyes: THREE.Mesh[] = [];
            object.traverse((part) => {
              if (part instanceof THREE.Mesh && part.name.toLowerCase().includes('eye')) {
                if (part.material instanceof THREE.MeshStandardMaterial) part.material = part.material.clone();
                actorEyes.push(part);
              }
            });
            eyes.set(id, actorEyes);
          }
        }
        if (name === 'ceiling-fan') fans.push(object);
        if (name === 'steam-plume') steamPlumes.push({ object, height: object.position.y });
        if (name === 'interactive-door') door = object;
        if (name === 'moving-shadow') shadows.push({ object, x: object.position.x, z: object.position.z });
        if (name.startsWith('drifting pipal leaf')) leaves.push(object);
        if (object instanceof THREE.Mesh) {
          object.castShadow = true;
          object.receiveShadow = true;
          if (object.material instanceof THREE.MeshStandardMaterial) {
            object.material.envMapIntensity = .65;
          }
        }
      });
      setLoading(false);
    }, undefined, () => {
      if (alive) { setLoading(false); setLoadError(true); }
    });

    // A small cloud of warm motes gives the rooms depth and responds to the ambience switch.
    const moteCount = 70;
    const motePositions = new Float32Array(moteCount * 3);
    const moteSeeds: Array<{ x: number; y: number; z: number; speed: number; phase: number }> = [];
    for (let i = 0; i < moteCount; i++) {
      const seed = { x: (Math.random() - .5) * 11.5, y: .3 + Math.random() * 5.1, z: -2.8 + Math.random() * 7, speed: .12 + Math.random() * .25, phase: Math.random() * Math.PI * 2 };
      moteSeeds.push(seed);
      motePositions.set([seed.x, seed.y, seed.z], i * 3);
    }
    const moteGeometry = new THREE.BufferGeometry();
    moteGeometry.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMaterial = new THREE.PointsMaterial({ color: 0xe8c885, size: .022, transparent: true, opacity: .35, depthWrite: false, sizeAttenuation: true });
    const motes = new THREE.Points(moteGeometry, moteMaterial);
    scene.add(motes);

    // Fine floor grain is represented by a discreet scatter of warm flecks, not a flat backdrop.
    const time = new THREE.Timer();
    time.connect(document);
    let elapsed = 0;
    const resize = () => {
      if (!container) return;
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      const compact = width < 520;
      camera.aspect = width / height;
      const vertical = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(23)) / camera.aspect);
      camera.fov = Math.max(compact ? 25 : 27, THREE.MathUtils.radToDeg(vertical));
      camera.position.set(0, 8, 17.2);
      camera.lookAt(0, 2.65, -.10);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const findActor = (object: THREE.Object3D | null): Person | null => {
      let node = object;
      while (node && node !== world) {
        const name = nodeName(node);
        if (name.startsWith('actor-')) {
          const id = name.slice('actor-'.length);
          return isPerson(id) ? id : null;
        }
        node = node.parent;
      }
      return null;
    };
    const castPointer = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
    };
    const down = (event: PointerEvent) => {
      castPointer(event);
      const hits = raycaster.intersectObjects([...actors.values()].filter(actor=>actor.visible), true);
      const hit = hits.find((item) => findActor(item.object));
      if (live.current.game) {
        const game=live.current.game;
        if (!game.active || event.button!==0) return;
        const id=hit?findActor(hit.object):null;
        if (id && id!=='nyara') live.current.onSelect(id);
        else if (raycaster.ray.intersectPlane(ground,dragPoint)) game.onGround({x:dragPoint.x,z:dragPoint.z});
        return;
      }
      if (!hit) return;
      const id = findActor(hit.object);
      if (!id) return;
      const actor = actors.get(id);
      if (!actor) return;
      live.current.onSelect(id);
      if (!raycaster.ray.intersectPlane(ground, dragPoint)) return;
      dragOffset.subVectors(actor.position, dragPoint);
      dragging = actor;
      renderer.domElement.setPointerCapture(event.pointerId);
      renderer.domElement.style.cursor = 'grabbing';
    };
    const move = (event: PointerEvent) => {
      if (live.current.game) return;
      if (!dragging) {
        castPointer(event);
        renderer.domElement.style.cursor = raycaster.intersectObject(world, true).some((hit) => !!findActor(hit.object)) ? 'grab' : 'default';
        return;
      }
      castPointer(event);
      if (raycaster.ray.intersectPlane(ground, dragPoint)) {
        dragging.position.x = THREE.MathUtils.clamp(dragPoint.x + dragOffset.x, -5.35, 5.35);
        dragging.position.z = THREE.MathUtils.clamp(dragPoint.z + dragOffset.z, -.1, 3.6);
        dragging.userData.baseX = dragging.position.x;
        dragging.userData.baseZ = dragging.position.z;
      }
    };
    const up = () => {
      dragging = null;
      renderer.domElement.style.cursor = 'grab';
    };
    renderer.domElement.addEventListener('pointerdown', down);
    renderer.domElement.addEventListener('pointermove', move);
    renderer.domElement.addEventListener('pointerup', up);
    renderer.domElement.addEventListener('pointercancel', up);
    renderer.domElement.style.cursor = props.game ? 'crosshair' : 'grab';

    const projectMarker = (element:HTMLElement, x:number, y:number, z:number) => {
      projection.set(x,y,z).project(camera);
      element.style.left=`${50+projection.x*50}%`;
      element.style.top=`${50-projection.y*50}%`;
      element.style.visibility=Math.abs(projection.x)>1 || Math.abs(projection.y)>1?'hidden':'visible';
    };

    const animate = () => {
      if (!alive) return;
      time.update();
      const dt = Math.min(time.getDelta(), .05);
      if (live.current.motion) elapsed += dt;
      const t = elapsed;
      for (let i = 0; i < moteCount; i++) {
        const seed = moteSeeds[i];
        motePositions[i * 3] = seed.x + Math.sin(t * seed.speed + seed.phase) * .18;
        motePositions[i * 3 + 1] = .3 + ((seed.y - .3 + t * seed.speed * .13) % 5.1);
        motePositions[i * 3 + 2] = seed.z + Math.cos(t * seed.speed * .8 + seed.phase) * .16;
      }
      moteGeometry.attributes.position.needsUpdate = true;

      const game=live.current.game;
      if (live.current.motion && (!game || game.fanRunning)) fans.forEach((object) => { object.rotation.y += dt * 1.2; });
      steamPlumes.forEach(({ object, height }) => { object.position.y = height + Math.sin(t * 2.1) * .06; });
      if (live.current.motion) {
        shadows.forEach(({ object, x, z }) => {
          object.position.x = x + Math.sin(t * .45) * 1.35;
          object.position.z = z + Math.cos(t * .38) * .28;
          object.rotation.y = Math.sin(t * .45) * .16;
        });
        leaves.forEach((object) => {
          object.position.y += dt * .12;
          if (object.position.y > 5.8) object.position.y = .08;
          object.rotation.z += dt * .7;
        });
      }

      if (door) {
        const target = live.current.doorOpen ? -Math.PI / 2 : 0;
        door.rotation.y = THREE.MathUtils.damp(door.rotation.y, target, 5, dt);
      }
      for (const [id, actor] of actors) {
        const gameplayActor=game?.actors[id];
        if (gameplayActor) {
          actor.visible=gameplayActor.visible;
          if (!actor.visible) continue;
          const {position}=gameplayActor;
          if (actor.userData.gamePlaced) {
            actor.userData.gameX=THREE.MathUtils.damp(actor.userData.gameX,position.x,17,dt);
            actor.userData.gameZ=THREE.MathUtils.damp(actor.userData.gameZ,position.z,17,dt);
          } else {
            actor.userData.gameX=position.x;
            actor.userData.gameZ=position.z;
            actor.userData.gamePlaced=true;
          }
        }
        const mood = live.current.moods[id];
        const action = live.current.acts[id];
        if (actor !== dragging) {
          const baseX = gameplayActor ? actor.userData.gameX : (actor.userData.baseX ?? actor.position.x);
          const baseZ = gameplayActor ? actor.userData.gameZ : (actor.userData.baseZ ?? actor.position.z);
          actor.userData.baseX = baseX;
          actor.userData.baseZ = baseZ;
          const phase = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) * .11;
          let dx = 0;
          let lift = Math.sin(t * 1.55 + phase) * .018;
          let lean = 0;
          if (action === 'walk') {
            dx = gameplayActor ? 0 : Math.sin(t * 2.1 + phase) * .40;
            lift += Math.abs(Math.sin(t * 8.4 + phase)) * .095;
            if (gameplayActor) {
              const tx=gameplayActor.position.x-baseX, tz=gameplayActor.position.z-baseZ;
              if (Math.hypot(tx,tz)>.025) {
                const desired=Math.atan2(tx,tz);
                const change=Math.atan2(Math.sin(desired-actor.rotation.y),Math.cos(desired-actor.rotation.y));
                actor.rotation.y+=change*Math.min(dt*9,1);
              }
            }
          }
          if (action === 'talk') lift += Math.sin(t * 4.2 + phase) * .045;
          if (action === 'argue') { lean = Math.sin(t * 5 + phase) * .09; lift += Math.max(0, Math.sin(t * 5 + phase)) * .04; }
          if (action === 'laugh') lift += Math.abs(Math.sin(t * 5.4 + phase)) * .13;
          if (action === 'stumble') { lean = Math.sin(t * 2.7 + phase) * .24; dx = Math.sin(t * 2.4 + phase) * .17; }
          if (action === 'enter') dx = -1.15 + Math.min((t % 4) * .5, 1.15);
          if (action === 'exit') dx = Math.min((t % 4) * .5, 1.5);
          if (action === 'react') lift += Math.max(0, Math.sin(t * 1.7 + phase)) * .22;
          if (mood === 'angry') lean += Math.sin(t * 3 + phase) * .025;
          if (mood === 'surprised') lift += Math.max(0, Math.sin(t * .9 + phase)) * .045;
          if (mood === 'amused') lean += Math.sin(t * 2.2 + phase) * .035;
          actor.position.x = baseX + dx;
          actor.position.y = actor.userData.baseY + lift;
          actor.position.z = baseZ;
          actor.rotation.z = lean;
          if (game && id==='nyara' && playerLabel.current) projectMarker(playerLabel.current,actor.position.x,2.57,actor.position.z);
          const eyeColor = mood === 'angry' ? 0xd36b38 : mood === 'surprised' ? 0xffdf83 : mood === 'amused' ? 0xc6a15e : 0xa9864c;
          eyes.get(id)?.forEach((part) => {
            if (part.material instanceof THREE.MeshStandardMaterial) {
              part.material.emissive.setHex(eyeColor);
              part.material.emissiveIntensity = mood === 'idle' ? .05 : .28;
            }
          });
        }
      }

      if (game) {
        for (const marker of game.markers) {
          const element=markerElements.current.get(marker.id);
          if (element) projectMarker(element,marker.at.x,marker.at.y,marker.at.z);
        }
        moteMaterial.opacity=.33+game.chaos*.003;
        motes.rotation.y=Math.sin(t*.17)*game.chaos*.001;
      }
      fill.intensity = 27 + Math.sin(t * 2.4) * ((props.room.id === 'archive' ? 2.5 : .75)+(game?.chaos ?? 0)*.038) + (live.current.effect === 'spotlight' ? 22 : 0);
      renderer.render(scene, camera);
    };
    const frame = () => { animate(); raf = requestAnimationFrame(frame); };
    let raf = requestAnimationFrame(frame);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      renderer.domElement.removeEventListener('pointerdown', down);
      renderer.domElement.removeEventListener('pointermove', move);
      renderer.domElement.removeEventListener('pointerup', up);
      renderer.domElement.removeEventListener('pointercancel', up);
      moteGeometry.dispose();
      moteMaterial.dispose();
      disposeModel(world);
      key.shadow.dispose();
      time.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [props.room.id]);

  return <div className={`scene3d ${props.effect === 'shake' ? 'scene3d-shake' : ''}`} ref={host}>
    {loading && <div className="scene3d-status">Opening the room…</div>}
    {loadError && <div className="scene3d-status scene3d-error">
      {props.game?'The 3D view is unavailable. Use the room buttons and interaction panel.':'The 3D view is unavailable.'}
    </div>}
    {!props.game && (props.room.id === 'reception' || props.room.id === 'corridor') ? <button className={`scene-door-control ${props.doorOpen ? 'door-control-open' : ''}`} onClick={props.onDoor}>{props.doorOpen ? 'CLOSE DOOR' : 'OPEN DOOR'}</button> : null}
    {props.game && !loading && !loadError && <>
      <span className="player-locator" ref={playerLabel} aria-hidden="true">Nyara</span>
      <div className="scene-hotspots">
        {props.game.markers.map(marker=><button key={marker.id}
          ref={element=>{ if (element) markerElements.current.set(marker.id,element); else markerElements.current.delete(marker.id); }}
          className={`scene-hotspot ${marker.token?'hotspot-item':''}`}
          aria-label={marker.state?`${marker.label}, ${marker.state}`:marker.label}
          aria-pressed={props.game?.selected===marker.id} disabled={!props.game?.active}
          onClick={()=>props.game?.onObject(marker.id)}>
          <span className="hotspot-dot" aria-hidden="true"/>{marker.label}
          {marker.state && <small>{marker.state}</small>}
        </button>)}
      </div>
    </>}
  </div>;
}
