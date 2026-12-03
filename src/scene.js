import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp,ease=t=>t*t*(3-2*t);
const beats=[
 {a:0,e:0,z:1,paint:1,frame:1,carve:1,x:0},
 {a:.25,e:.06,z:1.04,paint:1,frame:1,carve:1,x:0},
 {a:-.12,e:.03,z:1.18,paint:1,frame:1,carve:1,x:.12},
 {a:-.08,e:.05,z:.96,paint:0,frame:0,carve:0,x:0},
 {a:.19,e:.10,z:1,paint:0,frame:0,carve:.65,x:0},
 {a:-.10,e:.05,z:1.02,paint:0,frame:0,carve:1,x:0},
 {a:.10,e:.02,z:1.02,paint:1,frame:0,carve:1,x:0},
 {a:0,e:0,z:1,paint:1,frame:1,carve:1,x:0},
];
export async function createScene(host,{modelUrl,onReady,onFailure}) {
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setClearColor(0x000000,0);renderer.setPixelRatio(Math.min(window.devicePixelRatio,2.25));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.05,60),group=new THREE.Group();scene.add(group);scene.add(new THREE.AmbientLight(0xffffff,2.1));
 const key=new THREE.DirectionalLight(0xfffaf4,1.2);key.position.set(-2,3,6);scene.add(key);
 const rim=new THREE.DirectionalLight(0xe4f0ff,.45);rim.position.set(3,1,3);scene.add(rim);
 const loader=new THREE.TextureLoader(),paths=['/artwork/front.webp','/artwork/raw.webp','/materials/wood-color.webp','/materials/wood-normal.webp','/materials/wood-roughness.webp'];
 const loaded=await Promise.allSettled([...paths.map(p=>loader.loadAsync(p)),fetch('/artwork/surface.json').then(r=>{if(!r.ok)throw Error('Missing surface');return r.json();})]);
 if(loaded.some(r=>r.status==='rejected')){loaded.forEach(r=>{if(r.status==='fulfilled'&&r.value?.isTexture)r.value.dispose();});renderer.dispose();throw Error('Unable to load artwork');}
 const [front,raw,wood,normal,roughness,data]=loaded.map(r=>r.value);
 [front,raw,wood].forEach(t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());});
 const paint={value:1},carve={value:1},light={value:new THREE.Vector2(.35,.55)};
 // A continuous photographic surface avoids fabricated outlines and visible contour seams.
 const face=new THREE.MeshBasicMaterial({map:front,toneMapped:false});
 face.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{rawPhoto:{value:raw},woodPhoto:{value:wood},paintProgress:paint,carveProgress:carve,lightPosition:light});
  shader.vertexShader='uniform float carveProgress;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.z *= smoothstep(0.0, 0.8, carveProgress);');
  shader.fragmentShader='uniform sampler2D rawPhoto; uniform sampler2D woodPhoto; uniform float paintProgress; uniform float carveProgress; uniform vec2 lightPosition;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 rawColor = texture2D(rawPhoto, vMapUv).rgb;
   vec3 timber = texture2D(woodPhoto, vec2(vMapUv.x, vMapUv.y * .5)).rgb;
   float shaped = 1.0 - smoothstep(carveProgress * 1.3 - .15, carveProgress * 1.3 + .06, vMapUv.x);
   float painted = 1.0 - smoothstep(paintProgress * 1.3 - .15, paintProgress * 1.3 + .06, vMapUv.x);
   diffuseColor.rgb = mix(mix(timber, rawColor, shaped), diffuseColor.rgb, painted);
   float sweep = exp(-pow((vMapUv.x-lightPosition.x)*2.4,2.0)-pow((vMapUv.y-lightPosition.y)*1.8,2.0));
   diffuseColor.rgb *= .97 + sweep * .065;`);
 };
 const geometry=new THREE.PlaneGeometry(4,2,data.width-1,data.height-1),positions=geometry.getAttribute('position');
 for(let i=0;i<positions.count;i++)positions.setZ(i,data.heights[i]*.045);
 geometry.computeVertexNormals();const surface=new THREE.Mesh(geometry,face);group.add(surface);
 const timber=new THREE.MeshStandardMaterial({map:wood,normalMap:normal,normalScale:new THREE.Vector2(.16,.16),roughnessMap:roughness,roughness:.8});
 const backing=new THREE.Mesh(new THREE.BoxGeometry(4,2,.035),timber);backing.position.z=-.021;group.add(backing);
 const frameGroup=new THREE.Group();group.add(frameGroup);const frameParts=[];
 for(const [w,h,x,y,dx,dy] of [[4.046,.023,0,1.012,0,1],[4.046,.023,0,-1.012,0,-1],[.023,2,-2.012,0,-1,0],[.023,2,2.012,0,1,0]]){
  const material=timber.clone(),texture=wood.clone();texture.needsUpdate=true;
  if(h>w){texture.rotation=Math.PI/2;texture.center.set(.5,.5);}material.map=texture;material.transparent=true;
  const part=new THREE.Mesh(new THREE.BoxGeometry(w,h,.065),material);part.userData={x,y,dx,dy};frameParts.push(part);frameGroup.add(part);
 }
 let custom;
 if(modelUrl)try{const gltf=await new GLTFLoader().loadAsync(modelUrl);custom=gltf.scene;const box=new THREE.Box3().setFromObject(custom),size=box.getSize(new THREE.Vector3());custom.position.sub(box.getCenter(new THREE.Vector3()));const holder=new THREE.Group();holder.add(custom);holder.scale.setScalar(4/Math.max(size.x,size.y,size.z));group.add(holder);surface.visible=false;backing.visible=false;frameGroup.visible=false;}catch{}
 host.appendChild(renderer.domElement);
 const state={progress:0,reduced:false},current={...beats[0]},pointer={x:0,y:0},smooth={x:0,y:0};
 let disposed=false,frame=0,last=0,visible=true,ready=false;
 const resize=new ResizeObserver(()=>{const {width,height}=host.getBoundingClientRect();if(!width||!height)return;camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height);});resize.observe(host);
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});observer.observe(host);
 const move=e=>{if(e.pointerType==='touch'||state.reduced)return;const b=host.getBoundingClientRect();pointer.x=clamp((e.clientX-b.left)/b.width*2-1,-1,1);pointer.y=clamp((e.clientY-b.top)/b.height*2-1,-1,1);};
 const leave=()=>{pointer.x=0;pointer.y=0;};const lost=e=>{e.preventDefault();onFailure();};
 host.addEventListener('pointermove',move);host.addEventListener('pointerleave',leave);renderer.domElement.addEventListener('webglcontextlost',lost);
 const render=time=>{
  if(disposed)return;frame=requestAnimationFrame(render);if(!visible||document.hidden||time-last<16)return;last=time;
  const p=clamp(state.progress,0,1)*7,index=Math.min(6,Math.floor(p)),mix=ease(p-index);
  for(const k of Object.keys(current)){const v=lerp(beats[index][k],beats[index+1][k],mix);current[k]=state.reduced?v:lerp(current[k],v,.12);}
  smooth.x=lerp(smooth.x,state.reduced?0:pointer.x,.065);smooth.y=lerp(smooth.y,state.reduced?0:pointer.y,.065);
  const tangent=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2),distance=Math.max((camera.aspect<1?2.12:2.48)/(tangent*camera.aspect),1.25/tangent)/current.z;
  const a=current.a+smooth.x*.065,e=current.e-smooth.y*.04;
  camera.position.set(current.x+Math.sin(a)*distance,Math.sin(e)*distance,Math.cos(a)*Math.cos(e)*distance);camera.lookAt(current.x,0,0);
  paint.value=current.paint;carve.value=current.carve;light.value.set(.35+smooth.x*.25+current.a*.4,.55-smooth.y*.1);key.position.x=-2+smooth.x*3;
  if(!custom)frameParts.forEach(part=>{const out=1-current.frame;part.position.set(part.userData.x+part.userData.dx*out*.35,part.userData.y+part.userData.dy*out*.25,-.01-out*.1);part.scale.setScalar(.9+.1*current.frame);part.visible=current.frame>.015;part.material.opacity=current.frame;});
  renderer.render(scene,camera);if(!ready){ready=true;onReady();}
 };frame=requestAnimationFrame(render);
 return {state,reset:leave,dispose(){
  disposed=true;cancelAnimationFrame(frame);resize.disconnect();observer.disconnect();host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave);renderer.domElement.removeEventListener('webglcontextlost',lost);
  const geometries=new Set(),materials=new Set(),textures=new Set([front,raw,wood,normal,roughness]);
  scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{materials.add(m);Object.values(m).forEach(v=>{if(v?.isTexture)textures.add(v);});});});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose();renderer.domElement.remove();
 }};
}
