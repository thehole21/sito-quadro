import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Interpretazione tridimensionale ispirata alle foto, non una scansione dell'opera.
export function createScene(host, modelUrl, onFailure) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
  catch { onFailure(); return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 100);
  const group = new THREE.Group();
  scene.add(group);
  scene.add(new THREE.HemisphereLight(0xe4f6e8, 0x28251c, 2.3));
  const key = new THREE.DirectionalLight(0xffedcd, 4.5);
  key.position.set(-3, 5, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0xb8e6e0, 2);
  fill.position.set(4, -1, 3); scene.add(fill);
  const layers = [];
  const palette = ['#242825', '#484b43', '#727c70', '#9cafa0', '#a6cdc0', '#c4ddd0'];
  const material = color => new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.02 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 0.1), material('#292b26'));
  base.position.z = -0.07; group.add(base);
  const ridge = (x, i, upper) => {
    const wave = Math.sin(x * 3.0 + 0.3) * .13 + Math.sin(x * 6.1 + 1.4) * .065 + Math.cos(x * 9.0) * .025;
    return wave + (upper ? 1 : -1) * (.10 + i * .125) + (upper ? .07 : -.04) * Math.sin(x * 4.2 + i * .28);
  };
  for (let i = 0; i < 6; i++) {
    const pair = new THREE.Group();
    for (const upper of [true, false]) {
      const shape = new THREE.Shape();
      shape.moveTo(-2, upper ? 1 : -1);
      shape.lineTo(2, upper ? 1 : -1);
      for (let j = 100; j >= 0; j--) {
        const x = -2 + j * .04;
        shape.lineTo(x, ridge(x, i, upper));
      }
      shape.closePath();
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: .042, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 2, steps: 1, curveSegments: 12 });
      const mesh = new THREE.Mesh(geometry, material(palette[i]));
      pair.add(mesh);
    }
    pair.position.z = i * .048;
    layers.push(pair); group.add(pair);
  }
  const frameMaterial = material('#ad8c60');
  for (const [w, h, x, y] of [[4.08, .045, 0, 1.022], [4.08, .045, 0, -1.022], [.045, 2, -2.022, 0], [.045, 2, 2.022, 0]]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, .36), frameMaterial);
    mesh.position.set(x, y, .08); group.add(mesh);
  }
  let disposed = false, inView = true, frame, lastTime = 0;
  const state = { progress: 0, light: .5, explode: 0, pointerX: 0, pointerY: 0 };
  function disposeTree(object) {
    object.traverse(o => { o.geometry?.dispose(); if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) { for (const value of Object.values(m)) if (value?.isTexture) value.dispose(); m.dispose(); } });
  }
  if (modelUrl) new GLTFLoader().load(modelUrl, gltf => {
    if (disposed) { disposeTree(gltf.scene); return; }
    [...group.children].forEach(child => { group.remove(child); disposeTree(child); });
    layers.length = 0;
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    gltf.scene.position.sub(center);
    const model = new THREE.Group(); model.add(gltf.scene);
    model.scale.setScalar(4 / Math.max(size.x, size.y, size.z)); group.add(model);
  }, undefined, () => { /* Keep procedural artwork if optional model fails. */ });
  const resize = new ResizeObserver(() => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height);
  });
  resize.observe(host);
  const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }, { rootMargin: '100px' });
  observer.observe(host);
  const lost = event => { event.preventDefault(); onFailure(); };
  renderer.domElement.addEventListener('webglcontextlost', lost);
  function render(time) {
    if (disposed) return;
    frame = requestAnimationFrame(render);
    if (!inView || document.hidden || time - lastTime < 28) return;
    lastTime = time;
    const p = state.progress;
    const angle = -.19 + Math.sin(p * Math.PI * 1.65) * .58;
    const distance = camera.aspect < 1 ? 9.9 : 7.9;
    camera.position.set(Math.sin(angle) * distance, .55 + Math.sin(p * Math.PI * 2) * 1.4, Math.cos(angle) * distance);
    camera.lookAt(0, 0, .1);
    group.rotation.x += (state.pointerY * .035 - group.rotation.x) * .06;
    group.rotation.y += (state.pointerX * .05 - group.rotation.y) * .06;
    group.rotation.z = -.025 + Math.sin(p * Math.PI * 2) * .045;
    const spread = Math.max(0, Math.sin(Math.min(1, p * 1.6) * Math.PI)) * .16 + state.explode * .14;
    layers.forEach((layer, i) => { layer.position.z += (i * (.048 + spread) - layer.position.z) * .08; });
    key.position.x = -6 + state.light * 12;
    key.intensity = 3.3 + state.light * 2;
    renderer.render(scene, camera);
  }
  frame = requestAnimationFrame(render);
  return { state, dispose() {
    disposed = true; cancelAnimationFrame(frame); resize.disconnect(); observer.disconnect();
    renderer.domElement.removeEventListener('webglcontextlost', lost);
    disposeTree(group); renderer.dispose(); renderer.domElement.remove();
  } };
}
