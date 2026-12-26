import { surfaceTextures, surroundings } from './surfaces.js';
import {
  ACESFilmicToneMapping, DoubleSide, Color, DataTexture, DirectionalLight, GLTFLoader,
  HemisphereLight, LinearFilter, MathUtils, Mesh, OrbitControls, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, PointLight, Raycaster, RepeatWrapping,
  Scene, ShadowMaterial, Vector2, Vector3, Water, WebGLRenderer
} from '../vendor/three.js';

// Blender exports the model in metres, with Y up and the pool facing +Z.
const views = [
  [[-12,9.5,27],[0,1.1,0]],
  [[14,24,16],[0,.7,0]],
  [[6.6,2.16,6.37],[4.9,1.65,-1.2]],
  [[-2,2.2,4.7],[-.5,1.48,-2.7]],
  [[-7.2,2.17,.84],[1.5,1.53,-.73]],
  [[7.4,2.9,6.7],[5.2,1.1,1.5]],
  [[-6,1.3,6.15],[.8,1.7,-.9]],
  [[0,29,.001],[0,0,0]],
];
const skies = [
  ['#c8baca','#ffd8a2',1.45,1.3,[16,4,-4],7],
  ['#e7e1ce','#ffebc8',2.7,1.9,[12,11,6],1],
  ['#e3e1d8','#fff8e9',2.8,2.35,[4,18,4],0],
  ['#e2d6c3','#ffe1b4',3,1.75,[-9,11,8],4],
  ['#af9da2','#ffbc76',1.35,.88,[-12,3,4],13],
  ['#273143','#a4bfff',.44,.48,[2,12,-6],22],
];
const materials = {
  finish: ['#d2ba99','#5a5953','#bd8468'],
  wood: ['#9e663c','#653d2a','#c79b6c'],
  floor: ['#b68760','#a9a399','#d4c7ae'],
};

function pool() {
  const n = 256;
  const pixels = new Uint8Array(n*n*4);
  for (let i=0; i<n*n; i++) {
    const u = (i%n)*Math.PI*2/n;
    const v = Math.floor(i/n)*Math.PI*2/n;
    pixels.set([128+8*Math.sin(5*u+Math.cos(v*3))+3*Math.sin(19*u+5*v),128+12*Math.sin(v*13+Math.sin(u*4))+6*Math.cos(v*34+u*7),255,255],i*4);
  }
  const normals = new DataTexture(pixels,n,n);
  normals.magFilter = normals.minFilter = LinearFilter;
  normals.wrapS = normals.wrapT = RepeatWrapping;
  normals.repeat.set(1,1);
  normals.needsUpdate = true;
  const water = new Water(new PlaneGeometry(11.62,4.79),{
    textureWidth:512,textureHeight:512, waterNormals:normals,
    waterColor:0x296258, distortionScale:1.38, sunColor:0xffedc8, fog:false
  });
  water.material.uniforms.size.value = 3.8;
  water.rotation.x = -Math.PI/2;
  water.position.set(-1.9,.1,3.3);
  return water;
}

export async function createVilla(canvas) {
  const gl = canvas.getContext('webgl2',{antialias:true,alpha:false});
  const {scene:house} = await new GLTFLoader().loadAsync('/assets/aruna.glb');
  const renderer = gl ? new WebGLRenderer({canvas,context:gl,antialias:true}) : null;
  if (renderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = ACESFilmicToneMapping;
  }
  const scene = new Scene();
  if (renderer) scene.environment=surroundings();
  const camera = new PerspectiveCamera(37,1,.09,180);
  const controls = new OrbitControls(camera,canvas);
  controls.minDistance = 2.3;
  controls.maxDistance = 90;
  controls.maxPolarAngle = Math.PI*.49;
  controls.minPolarAngle = .001;
  controls.maxTargetRadius = 10;
  controls.zoomSpeed = 1.65;
  controls.rotateSpeed = .72;
  const sunlight = new DirectionalLight();
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048);
  Object.assign(sunlight.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.1,far:46});
  sunlight.shadow.camera.updateProjectionMatrix();
  sunlight.shadow.bias = -.00025;
  sunlight.shadow.normalBias = .022;
  sunlight.shadow.radius = 3;
  const sky = new HemisphereLight(0xfff8eb,0xc5b399);
  const lamps = [-3.54,2.13,5.16].map(x => {
    const lamp = new PointLight(0xffb563,5,7,1.6);
    lamp.position.set(x,2.1,-2.9);
    return lamp;
  });
  const pathLight=new PointLight(0xffbd78,0,4,1.7);
  pathLight.position.set(5.55,.74,1.88);
  scene.add(pathLight);
  const floor = new Mesh(new PlaneGeometry(120,120),new ShadowMaterial({opacity:.22}));
  floor.rotation.x = -Math.PI/2;
  floor.position.y = -.907;
  floor.receiveShadow = true;
  const water = pool();
  scene.add(house,water,sky,sunlight,floor,...lamps);
  const textures = renderer ? surfaceTextures() : {};
  const finishes = {finish:new Set(),wood:new Set(),floor:new Set()};
  const meshes = [];
  house.traverse(mesh => {
    if (!mesh.isMesh) return;
    meshes.push(mesh);
    mesh.userData.stage = Number(mesh.name[1]);
    const m = mesh.material;
    mesh.castShadow = m.name !== 'Glass';
    mesh.receiveShadow = true;
    if (m.name === 'Glass') {
      Object.assign(m,{transparent:true,opacity:.27,depthWrite:false,roughness:.085,metalness:.38,envMapIntensity:1.8});
    }
    if (['Jade','Fern','Sage','Forest','Petal'].includes(m.name)) {
      m.side=DoubleSide;
      m.roughness=.62;
    }
    if (['Frame','Roof','Seam','Brass'].includes(m.name)) {
      m.metalness=m.name==='Brass' ? .8 : .32;
      m.roughness=m.name==='Brass' ? .31 : .58;
    }
    if (m.name === 'Light') m.emissive.set(0xffc776);
    const key = m.name === 'Stone' ? 'finish' : m.name === 'Floor' ? 'floor'
      : ['Timber','Ceiling','Reed'].includes(m.name) ? 'wood' : null;
    if (key) finishes[key].add(m);
    const fabric=['Linen','Sand','Umber'].includes(m.name);
    if (!gl || (!key && !fabric && !['Travertine','Plinth'].includes(m.name))) return;
    if (!key) applySurface(m,fabric ? 'fabric' : 'stone');
    // Separate UV projections for horizontal slabs and vertical stonework.
    const p = mesh.geometry.attributes.position;
    const uv = new Float32Array(p.count*2);
    for (let i=0; i<p.count; i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const normal=mesh.geometry.attributes.normal;
      const horizontal=Math.abs(normal.getY(i))>.6;
      const along=Math.abs(normal.getX(i))>.6 ? z : x;
      uv[i*2] = (key==='floor' ? z : along)/1.82;
      uv[i*2+1] = key==='floor' ? x : horizontal ? z : y;
    }
    mesh.geometry.setAttribute('uv',new p.constructor(uv,2));
  });

  const software = gl ? null : (await import('./software.js')).softwareView(canvas,meshes,sunlight,sky);
  let active = true;
  let frame = 0;
  let transition;
  let settle;
  function moving() {
    if (!software) return;
    clearTimeout(settle);
    software.resize(true);
    invalidate();
  }
  function settleView() {
    if (!software) return;
    clearTimeout(settle);
    settle=setTimeout(()=>{
      software.resize();
      invalidate();
    },160);
  }
  let view = 0;
  let customized = false;
  let stage = 4;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function invalidate() {
    if (active && !frame) frame=requestAnimationFrame(render);
  }
  function render(now) {
    frame=0;
    if (!active || gl?.isContextLost()) return;
    if (transition) {
      const {start,from,to,origin,target,duration,arc} = transition;
      const t = MathUtils.clamp((now-start)/duration,0,1);
      const ease = t*t*t*(t*(t*6-15)+10);
      camera.position.lerpVectors(from,to,ease);
      camera.position.y+=arc*Math.sin(Math.PI*ease);
      controls.target.lerpVectors(origin,target,ease);
      controls.update();
      if (t >= 1) {transition=null;settleView();}
      else invalidate();
    }
    water.material.uniforms.time.value=now*.00037;
    (renderer || software).render(scene,camera);
  }
  function animate(to,target,immediate=false) {
    transition = null;
    if (reduce.matches || immediate) {
      settleView();
      camera.position.copy(to);
      controls.target.copy(target);
      controls.update();
    } else {
      moving();
      const travel=camera.position.distanceTo(to);
      transition = {from:camera.position.clone(),origin:controls.target.clone(),to,target,
        duration:Math.min(1620,480+travel*58),arc:travel>12 ? Math.min(2,travel*.06) : 0,start:performance.now()};
    }
    invalidate();
  }
  function changeView(index,immediate=false) {
    view=index;
    customized=false;
    const [position,center]=views[index];
    const target = new Vector3(...center);
    const offset = new Vector3(...position).sub(target);
    if (index===0 && camera.aspect<1.1) {
      offset.set(-14,21,20);
    }
    if ([0,1,7].includes(index)) offset.multiplyScalar(Math.max(index===0 ? .87 : .95,1.13/camera.aspect));
    else offset.multiplyScalar(Math.min(1.22,Math.max(1,.78/camera.aspect)));
    animate(offset.add(target),target,immediate);
  }
  function resize() {
    const {clientWidth:w,clientHeight:h}=canvas;
    if (!w || !h) return;
    if (software) software.resize();
    renderer?.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(3100000/(w*h))));
    renderer?.setSize(w,h,false);
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
    controls.maxDistance=Math.max(52,42/camera.aspect);
    if (!customized) changeView(view,true);
    invalidate();
  }
  function manual() {
    transition = null;
    customized = true;
  }
  controls.addEventListener('start',()=>{manual();moving();});
  controls.addEventListener('end',settleView);
  controls.addEventListener('change',invalidate);
  canvas.addEventListener('wheel',event=>{
    // Let the page scroll into position first, and release it at either zoom limit.
    const rect=canvas.getBoundingClientRect();
    const visible=Math.min(innerHeight,rect.bottom)-Math.max(0,rect.top);
    const viewerTop=canvas.closest('#model').getBoundingClientRect().top;
    const distance=controls.getDistance();
    if (event.ctrlKey || event.metaKey || viewerTop>110 || visible<Math.min(rect.height,innerHeight)*.84 ||
        (event.deltaY>0 && distance>=controls.maxDistance-.01) ||
        (event.deltaY<0 && distance<=controls.minDistance+.01)) event.stopImmediatePropagation();
  },{capture:true,passive:true});
  const ray = new Raycaster();
  function focus(event) {
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2((event.clientX-rect.left)*2/rect.width-1,
      1-(event.clientY-rect.top)*2/rect.height),camera);
    const [hit]=ray.intersectObjects([...meshes.filter(m=>m.visible),water],false);
    if (!hit) return;
    manual();
    const offset=camera.position.clone().sub(hit.point).setLength(Math.max(3.2,controls.getDistance()*.47));
    animate(offset.add(hit.point),hit.point);
  }
  canvas.addEventListener('dblclick',focus);
  let tap;
  canvas.addEventListener('pointerup',event=>{
    if (event.pointerType!=='touch') return;
    if (tap && event.timeStamp-tap.timeStamp<340 &&
        Math.hypot(event.clientX-tap.clientX,event.clientY-tap.clientY)<20) {
      focus(event);
      tap=null;
    } else tap=event;
  });
  function zoom(factor) {
    manual();
    const offset=camera.position.clone().sub(controls.target);
    const distance=MathUtils.clamp(offset.length()*factor,controls.minDistance,controls.maxDistance);
    animate(offset.setLength(distance).add(controls.target),controls.target.clone());
  }
  function orbit(angle) {
    manual();
    const offset=camera.position.clone().sub(controls.target).applyAxisAngle(new Vector3(0,1,0),angle);
    animate(offset.add(controls.target),controls.target.clone());
  }
  function light(index) {
    const [back,color,strength,ambient,position,glow]=skies[index];
    scene.background=new Color(back);
    const model=canvas.closest('#model');
    model.style.setProperty('--sky',back);
    model.classList.toggle('night',index===5);
    scene.environmentIntensity=ambient*.24;
    sky.intensity=ambient*.86;
    sky.color.set(index===5 ? 0xa1baff : 0xfff8eb);
    pathLight.intensity=stage>=1 ? glow*.39 : 0;
    sunlight.color.set(color);
    sunlight.intensity=strength;
    sunlight.position.set(...position).setLength(25);
    for (const lamp of lamps) lamp.intensity=stage>=2 ? glow : 0;
    for (const mesh of meshes) {
      if (mesh.material.name==='Light') mesh.material.emissiveIntensity=.33+glow*.14;
    }
    water.material.uniforms.sunDirection.value.copy(sunlight.position).normalize();
    water.material.uniforms.sunColor.value.copy(sunlight.color).multiplyScalar(strength/3);
    if (renderer) renderer.shadowMap.needsUpdate=true;
    invalidate();
  }
  function assemble(state) {
    stage=state.stage;
    for (const mesh of meshes) {
      const part=mesh.userData.stage;
      mesh.visible=part<=stage && !(part===3 && state.plan);
      mesh.position.y=(state.layers ? [0,.65,1.6,3.4,0][part] : 0)+(part===3 && state.roof ? 3.8 : 0);
    }
    light(state.light);
  }
  function applySurface(m,kind) {
    m.map=m.bumpMap=m.roughnessMap=textures[kind];
    m.bumpScale=kind==='stone' ? .026 : .009;
    m.roughness=kind==='wood' ? .53 : .87;
    m.needsUpdate=true;
  }
  function material(key,index) {
    for (const m of finishes[key]) {
      m.color.set(materials[key][index]);
      if (gl) applySurface(m,key==='finish'||(key==='floor' && index!==0) ? 'stone' : 'wood');
    }
    invalidate();
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting;
    if (active) invalidate();
  }).observe(canvas);
  // The pool moves at a low idle rate. Dragging uses the display refresh rate.
  const timer=gl && !navigator.connection?.saveData && setInterval(()=>{
    if (!reduce.matches && !document.hidden && !transition) invalidate();
  },100);
  canvas.addEventListener('webglcontextlost',()=>{
    active=false;
    clearInterval(timer);
    controls.dispose();
  },{once:true});
  return {changeView,assemble,material,light,zoom,orbit};
}
