import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;
const ease=t=>t*t*(3-2*t);
const beats=[
  {a:0,e:.04,z:1,spread:0,paint:1,frame:1,cut:1,x:0},
  {a:.72,e:.18,z:1.04,spread:0,paint:1,frame:1,cut:1,x:0},
  {a:-.24,e:.04,z:1.85,spread:0,paint:1,frame:1,cut:1,x:.65},
  {a:-.12,e:.08,z:.94,spread:0,paint:0,frame:0,cut:0,x:0},
  {a:.50,e:.40,z:.86,spread:1,paint:0,frame:0,cut:1,x:0},
  {a:-.12,e:.10,z:1,spread:0,paint:.02,frame:0,cut:1,x:0},
  {a:.10,e:.05,z:1,spread:0,paint:1,frame:0,cut:1,x:0},
  {a:0,e:0,z:1,spread:0,paint:1,frame:1,cut:1,x:0},
];
function inside(point,poly){let v=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])v=!v;}return v;}
function shapesFor(loops){
  const outer=loops.filter(l=>!l.hole).map(l=>({points:l.points,shape:new THREE.Shape(l.points.map(p=>new THREE.Vector2(...p)))}));
  for(const hole of loops.filter(l=>l.hole)){
    const parent=outer.find(l=>inside(hole.points[0],l.points));
    parent?.shape.holes.push(new THREE.Path(hole.points.map(p=>new THREE.Vector2(...p))));
  }
  return outer.map(o=>o.shape);
}
export async function createScene(host,{modelUrl,onReady,onFailure}) {
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x000000,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.05,60),group=new THREE.Group();scene.add(group);
  scene.add(new THREE.AmbientLight(0xffffff,1.75));
  const key=new THREE.DirectionalLight(0xfff0df,2.4);key.position.set(-3,4,7);scene.add(key);
  const edge=new THREE.DirectionalLight(0xc5e4ed,1.4);edge.position.set(4,1,-1);scene.add(edge);
  const loader=new THREE.TextureLoader();
  let front,raw,grain,data;
  try { [front,raw,grain,data]=await Promise.all([
    loader.loadAsync('/artwork/front.webp'),loader.loadAsync('/artwork/raw.webp'),loader.loadAsync('/artwork/grain.webp'),
    fetch('/artwork/contours.json').then(r=>{if(!r.ok)throw Error('Missing contours');return r.json();}),
  ]); } catch(error) {renderer.dispose();front?.dispose();raw?.dispose();grain?.dispose();throw error;}
  [front,raw,grain].forEach(t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());});
  const paint={value:1};
  const face=new THREE.MeshStandardMaterial({map:front,roughness:.93,metalness:0});
  face.onBeforeCompile=shader=>{
    shader.uniforms.rawPhoto={value:raw};shader.uniforms.paintProgress=paint;
    shader.fragmentShader='uniform sampler2D rawPhoto; uniform float paintProgress;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec4 rawColor = texture2D(rawPhoto, vMapUv);
      float painted = 1.0 - smoothstep(paintProgress * 1.14 - 0.07, paintProgress * 1.14 + 0.01, vMapUv.x);
      diffuseColor.rgb = mix(rawColor.rgb, diffuseColor.rgb, painted);`);
  };
  const sides=new THREE.MeshStandardMaterial({map:grain,color:0xbca584,roughness:.88});
  const base=new THREE.Mesh(new THREE.BoxGeometry(4,2,.06),[sides,sides,sides,sides,face,sides]);
  base.position.z=-.035;group.add(base);
  const layers=[];
  for(const level of data){
    const shapes=shapesFor(level.loops);if(!shapes.length)continue;
    const geometry=new THREE.ExtrudeGeometry(shapes,{depth:.027,bevelEnabled:false,steps:1,curveSegments:2});
    const pos=geometry.getAttribute('position'),uv=geometry.getAttribute('uv');
    for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/4+.5,pos.getY(i)/2+.5);
    const mesh=new THREE.Mesh(geometry,[face,sides]);mesh.userData.level=level.level;mesh.position.z=(level.level-1)*.029;group.add(mesh);layers.push(mesh);
  }
  const border=new THREE.Group();group.add(border);
  const borderMaterial=new THREE.MeshStandardMaterial({map:grain,color:0xc3a377,roughness:.62});
  const frameParts=[];
  for(const [w,h,x,y,dx,dy] of [[4.07,.035,0,1.025,0,1],[4.07,.035,0,-1.025,0,-1],[.035,2.02,-2.025,0,-1,0],[.035,2.02,2.025,0,1,0]]){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.24),borderMaterial);m.position.set(x,y,.05);m.userData={x,y,dx,dy};border.add(m);frameParts.push(m);
  }
  const plain=new THREE.Mesh(new THREE.BoxGeometry(4,2,.06),new THREE.MeshStandardMaterial({map:grain,roughness:.9}));plain.position.z=.19;group.add(plain);
  const wire=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(4,2,.04)),new THREE.LineBasicMaterial({color:0xe6d6b8,transparent:true,opacity:.5}));group.add(wire);
  let disposed=false,frame=0,last=0,visible=true,isDragging=false,px=0,py=0;
  const state={progress:0,light:.35,explode:0,zoom:1,dragX:0,dragY:0,reduced:false,view:'scroll'};
  const current={...beats[0]},target=new THREE.Vector3(),position=new THREE.Vector3();
  let model;
  if(modelUrl)try{const gltf=await new GLTFLoader().loadAsync(modelUrl);model=gltf.scene;const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3());model.position.sub(box.getCenter(new THREE.Vector3()));const holder=new THREE.Group();holder.add(model);holder.scale.setScalar(4/Math.max(size.x,size.y,size.z));group.add(holder);[base,...layers,border,plain,wire].forEach(o=>o.visible=false);}catch{ /* Photographed relief remains available. */ }
  host.appendChild(renderer.domElement);
  const resize=new ResizeObserver(()=>{const {width,height}=host.getBoundingClientRect();if(!width||!height)return;camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height);});resize.observe(host);
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});observer.observe(host);
  const down=e=>{if(e.pointerType==='touch'&&!host.closest('.is-inspecting'))return;isDragging=true;px=e.clientX;py=e.clientY;host.setPointerCapture(e.pointerId);host.classList.add('is-dragging');};
  const move=e=>{if(!isDragging)return;state.dragX=clamp(state.dragX+(e.clientX-px)*.005,-1.25,1.25);state.dragY=clamp(state.dragY+(e.clientY-py)*.004,-.55,.55);px=e.clientX;py=e.clientY;};
  const up=()=>{isDragging=false;host.classList.remove('is-dragging');};
  const lost=e=>{e.preventDefault();onFailure();};
  host.addEventListener('pointerdown',down);host.addEventListener('pointermove',move);host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up);host.addEventListener('lostpointercapture',up);renderer.domElement.addEventListener('webglcontextlost',lost);
  let ready=false;
  const render=time=>{
    if(disposed)return;frame=requestAnimationFrame(render);
    if(!visible||document.hidden||time-last<22)return;last=time;
    const p=clamp(state.progress,0,1)*(beats.length-1),index=Math.min(beats.length-2,Math.floor(p)),mix=ease(p-index);
    const desired={};for(const k of Object.keys(current))desired[k]=lerp(beats[index][k],beats[index+1][k],mix);
    if(state.view==='front')Object.assign(desired,{a:0,e:0,z:1,x:0});
    if(state.view==='depth')Object.assign(desired,{a:.82,e:.24,z:1.1,x:0});
    if(state.view==='detail')Object.assign(desired,{a:-.16,e:.02,z:1.85,x:.65});
    for(const k of Object.keys(current))current[k]=state.reduced?desired[k]:lerp(current[k],desired[k],.10);
    const fov=THREE.MathUtils.degToRad(camera.fov),distance=Math.max(2.4/(Math.tan(fov/2)*camera.aspect),1.12/Math.tan(fov/2))/current.z/state.zoom;
    const a=current.a+state.dragX,e=current.e+state.dragY;
    target.set(current.x,0,.06);position.set(target.x+Math.sin(a)*distance,Math.sin(e)*distance,Math.cos(a)*Math.cos(e)*distance);camera.position.copy(position);camera.lookAt(target);
    paint.value=current.paint;
    if(!model){
      plain.visible=current.cut<.98;plain.scale.x=Math.max(.001,1-current.cut);plain.position.x=-current.cut*2;
      wire.visible=current.cut>.01&&current.cut<.99;wire.position.z=.20;wire.scale.x=Math.max(.001,current.cut);wire.position.x=(1-current.cut)*2;
      layers.forEach(layer=>{const level=layer.userData.level;layer.position.z=(level-1)*(.029+Math.max(current.spread,state.explode)*.135);layer.position.y=Math.max(current.spread,state.explode)*.025*(level-3);layer.visible=current.cut>.02;});
      frameParts.forEach(m=>{const n=1-current.frame;m.position.x=m.userData.x+m.userData.dx*n*1.7;m.position.y=m.userData.y+m.userData.dy*n*1.2;m.position.z=.05-n*.7;m.visible=current.frame>.01;});
    }
    key.position.x=-5+state.light*10;key.position.y=2+state.light*2;key.intensity=2.1+state.light;
    renderer.render(scene,camera);if(!ready){ready=true;onReady();}
  };frame=requestAnimationFrame(render);
  return {state, reset(){state.dragX=0;state.dragY=0;state.zoom=1;state.explode=0;state.view='scroll';}, dispose(){
    disposed=true;cancelAnimationFrame(frame);resize.disconnect();observer.disconnect();
    host.removeEventListener('pointerdown',down);host.removeEventListener('pointermove',move);host.removeEventListener('pointerup',up);host.removeEventListener('pointercancel',up);host.removeEventListener('lostpointercapture',up);renderer.domElement.removeEventListener('webglcontextlost',lost);
    const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());[front,raw,grain].forEach(t=>t.dispose());renderer.dispose();renderer.domElement.remove();
  }};
}
