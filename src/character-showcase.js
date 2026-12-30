import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Charlie } from "./characters/Charlie.js";
import "./character-showcase.css";

const mount = document.querySelector("#character-stage");
const scene = new THREE.Scene();
scene.background = new THREE.Color("#eee8dc");
scene.fog = new THREE.Fog("#eee8dc", 13, 24);

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(5.8, 3.5, 8.8);
camera.lookAt(0, 1.25, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
mount.append(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 1.25, 0);
controls.minDistance = 4.5;
controls.maxDistance = 14;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

scene.add(new THREE.HemisphereLight("#fffaf0", "#8b7862", 2.1));
const key = new THREE.DirectionalLight("#fff3df", 3.4);
key.position.set(5, 8, 6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -4;
key.shadow.camera.right = 4;
key.shadow.camera.top = 6;
key.shadow.camera.bottom = -2;
key.shadow.bias = -0.0002;
scene.add(key);
const rim = new THREE.DirectionalLight("#b9d1ff", 1.2);
rim.position.set(-5, 5, -6);
scene.add(rim);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(4.2, 64),
  new THREE.MeshStandardMaterial({ color: "#d8cfbd", roughness: 0.92 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.02;
ground.receiveShadow = true;
scene.add(ground);

const charlie = new Charlie(null, { visualScale: 1.12, physicsEnabled: false });
charlie.mesh.position.set(0, 0.02, 0);
scene.add(charlie.mesh);

const views = {
  front: { position: new THREE.Vector3(0, 2.2, 8.8), target: new THREE.Vector3(0, 1.35, 0) },
  side: { position: new THREE.Vector3(8.8, 2.2, 0), target: new THREE.Vector3(0, 1.35, 0) },
  full: { position: new THREE.Vector3(5.8, 3.5, 8.8), target: new THREE.Vector3(0, 1.25, 0) },
};
let viewTransition = null;

function setView(name) {
  const view = views[name];
  if (!view) return;
  viewTransition = {
    position: camera.position.clone(),
    target: controls.target.clone(),
    destinationPosition: view.position.clone(),
    destinationTarget: view.target.clone(),
    time: 0,
  };
  document.querySelectorAll("#view-controls button").forEach(button =>
    button.classList.toggle("active", button.dataset.view === name));
}

for (const button of document.querySelectorAll("#expression-controls button")) {
  button.addEventListener("click", () => {
    charlie.setExpression(button.dataset.expression);
    document.querySelectorAll("#expression-controls button").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
  });
}

for (const button of document.querySelectorAll("#animation-controls button")) {
  button.addEventListener("click", () => {
    charlie.setAnimation(button.dataset.animation);
    if (button.dataset.animation === "landing") charlie.triggerLanding();
    document.querySelectorAll("#animation-controls button").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
  });
}

for (const button of document.querySelectorAll("#view-controls button")) {
  button.addEventListener("click", () => setView(button.dataset.view));
}

function resize() {
  const width = mount.clientWidth;
  const height = mount.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
}
const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(mount);
resize();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  charlie.update(delta);

  if (viewTransition) {
    viewTransition.time = Math.min(1, viewTransition.time + delta * 2.4);
    const eased = 1 - Math.pow(1 - viewTransition.time, 3);
    camera.position.lerpVectors(viewTransition.position, viewTransition.destinationPosition, eased);
    controls.target.lerpVectors(viewTransition.target, viewTransition.destinationTarget, eased);
    if (viewTransition.time >= 1) viewTransition = null;
  }
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.__CHARLIE_SHOWCASE__ = {
  get expression() { return charlie.expression; },
  get animation() { return charlie.animation; },
  setExpression: expression => charlie.setExpression(expression),
  setAnimation: animation => charlie.setAnimation(animation),
};
