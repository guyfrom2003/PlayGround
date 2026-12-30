import * as THREE from "three";
import * as CANNON from "cannon-es";
import "./physics-test.css";

const mount = document.querySelector("#scene");
const phaseLabel = document.querySelector("#phase");
const stepsLabel = document.querySelector("#steps");
const groundContactsLabel = document.querySelector("#ground-contacts");
const boxContactsLabel = document.querySelector("#box-contacts");
const syncErrorLabel = document.querySelector("#sync-error");
const resetButton = document.querySelector("#reset-physics");

const scene = new THREE.Scene();
scene.background = new THREE.Color("#392117");
scene.fog = new THREE.Fog("#392117", 22, 46);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
camera.position.set(9.5, 8.2, 13.5);
camera.lookAt(0, 1.25, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.domElement.setAttribute("aria-label", "Three.js perspective view of the physics test");
mount.append(renderer.domElement);

scene.add(new THREE.AmbientLight("#ffe2bd", 1.25));
scene.add(new THREE.HemisphereLight("#ffe9c9", "#48291a", 1.15));
const sun = new THREE.DirectionalLight("#fff0d4", 3.4);
sun.position.set(-5, 11, 7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -10;
sun.shadow.camera.right = 10;
sun.shadow.camera.top = 10;
sun.shadow.camera.bottom = -8;
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.035;
scene.add(sun);
scene.add(sun.target);
const rim = new THREE.DirectionalLight("#d98a50", 1.1);
rim.position.set(5, 4, -7);
scene.add(rim);

const groundY = -0.15;
const groundMaterial = new CANNON.Material("test-ground");
const boxMaterial = new CANNON.Material("test-boxes");
const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0), allowSleep: true });
world.broadphase = new CANNON.SAPBroadphase(world);
world.solver.iterations = 18;
world.addContactMaterial(new CANNON.ContactMaterial(groundMaterial, boxMaterial, { friction: 0.78, restitution: 0.02 }));
world.addContactMaterial(new CANNON.ContactMaterial(boxMaterial, boxMaterial, { friction: 0.62, restitution: 0.015 }));
const fixedTimeStep = 1 / 60;
const maxSubSteps = 5;
let accumulator = 0;
let fixedSteps = 0;
let renderedFrames = 0;
let resetCount = 0;
let runStartTime = performance.now();
let groundPairSet = new Set();
let boxPairSet = new Set();

const groundBody = new CANNON.Body({ mass: 0, material: groundMaterial, shape: new CANNON.Plane() });
groundBody.position.set(0, groundY, 0);
groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
world.addBody(groundBody);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(28, 20),
  new THREE.MeshStandardMaterial({ color: "#a96e3e", roughness: 0.83, metalness: 0.02 }),
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = groundY;
floor.receiveShadow = true;
scene.add(floor);
const floorGrid = new THREE.GridHelper(28, 28, "#e6b56c", "#d39b5c");
floorGrid.position.set(0, groundY + 0.008, 0);
floorGrid.material.transparent = true;
floorGrid.material.opacity = 0.2;
scene.add(floorGrid);

const pedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(0.9, 1.02, 0.4, 48),
  new THREE.MeshStandardMaterial({ color: "#60351f", roughness: 0.58 }),
);
pedestal.position.set(-3.1, 0.05, 0);
pedestal.castShadow = true;
pedestal.receiveShadow = true;
scene.add(pedestal);
const demoCube = new THREE.Mesh(
  new THREE.BoxGeometry(1.35, 1.35, 1.35),
  new THREE.MeshStandardMaterial({ color: "#e0a64e", roughness: 0.3, metalness: 0.08 }),
);
demoCube.position.set(-3.1, 1.12, 0);
demoCube.castShadow = true;
demoCube.receiveShadow = true;
scene.add(demoCube);

const boxSize = new CANNON.Vec3(0.48, 0.48, 0.48);
const initialPositions = [
  new CANNON.Vec3(2.35, 5.4, 0),
  new CANNON.Vec3(2.35, 3.45, 0),
  new CANNON.Vec3(2.35, 1.5, 0),
];
const colors = ["#e6b65d", "#c77942", "#8f4e32"];
const boxes = initialPositions.map((position, index) => {
  const body = new CANNON.Body({
    mass: 1.2,
    material: boxMaterial,
    shape: new CANNON.Box(boxSize),
    linearDamping: 0.08,
    angularDamping: 0.18,
    allowSleep: true,
    sleepSpeedLimit: 0.08,
    sleepTimeLimit: 0.8,
  });
  body.position.copy(position);
  body.userData = { testBoxIndex: index };
  world.addBody(body);

  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(boxSize.x * 2, boxSize.y * 2, boxSize.z * 2),
    new THREE.MeshStandardMaterial({ color: colors[index], roughness: 0.48, metalness: 0.02 }),
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.testBoxIndex = index;
  scene.add(mesh);
  body.addEventListener("collide", (event) => {
    const other = event.body;
    if (other === groundBody) {
      groundPairSet.add(index);
    } else if (Number.isInteger(other.userData?.testBoxIndex)) {
      const pair = [index, other.userData.testBoxIndex].sort((a, b) => a - b).join(":");
      boxPairSet.add(pair);
    }
  });
  return { body, mesh, initialPosition: position.clone() };
});

function resize() {
  const width = Math.max(1, mount.clientWidth);
  const height = Math.max(1, mount.clientHeight);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(mount);
resize();

function resetPhysics() {
  for (const { body, initialPosition } of boxes) {
    body.position.copy(initialPosition);
    body.previousPosition.copy(initialPosition);
    body.interpolatedPosition.copy(initialPosition);
    body.velocity.set(0, 0, 0);
    body.angularVelocity.set(0, 0, 0);
    body.force.set(0, 0, 0);
    body.torque.set(0, 0, 0);
    body.quaternion.set(0, 0, 0, 1);
    body.previousQuaternion.set(0, 0, 0, 1);
    body.interpolatedQuaternion.set(0, 0, 0, 1);
    body.wakeUp();
    body.aabbNeedsUpdate = true;
  }
  world.broadphase.dirty = true;
  world.collisionMatrix.reset();
  world.collisionMatrixPrevious.reset();
  world.contacts.length = 0;
  world.frictionEquations.length = 0;
  accumulator = 0;
  fixedSteps = 0;
  groundPairSet = new Set();
  boxPairSet = new Set();
  runStartTime = performance.now();
  resetCount += 1;
  phaseLabel.textContent = "FALLING";
  phaseLabel.dataset.state = "FALLING";
  syncToMeshes();
  updateReadout(0);
}

function syncToMeshes() {
  let maxError = 0;
  for (const { body, mesh } of boxes) {
    mesh.position.set(body.position.x, body.position.y, body.position.z);
    mesh.quaternion.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);
    const positionError = mesh.position.distanceTo(new THREE.Vector3(body.position.x, body.position.y, body.position.z));
    const rotationDot = Math.abs(mesh.quaternion.dot(new THREE.Quaternion(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w)));
    maxError = Math.max(maxError, positionError, 1 - rotationDot);
  }
  syncErrorLabel.textContent = maxError < 1e-8 ? "0.000000" : maxError.toExponential(2);
  return maxError;
}

function updateReadout(elapsedSeconds) {
  stepsLabel.textContent = String(fixedSteps);
  groundContactsLabel.textContent = String(groundPairSet.size);
  boxContactsLabel.textContent = `${boxPairSet.size} / 3`;
  const allSettled = boxes.every(({ body }) => body.sleepState === CANNON.Body.SLEEPING);
  const groundContactObserved = groundPairSet.size > 0;
  const completed = allSettled && groundContactObserved && elapsedSeconds > 2;
  phaseLabel.textContent = completed ? "SETTLED" : (elapsedSeconds > 2 && groundContactObserved ? "SETTLING" : "FALLING");
  phaseLabel.dataset.state = phaseLabel.textContent;
  window.__CHOCOLATE_PHYSICS_TEST__ = {
    three: {
      imported: Boolean(THREE.WebGLRenderer && THREE.PerspectiveCamera),
      renderer: renderer.info.render,
      renderedFrames,
      cubeRotation: { x: demoCube.rotation.x, y: demoCube.rotation.y, z: demoCube.rotation.z },
      shadowsEnabled: renderer.shadowMap.enabled,
      shadowMapType: renderer.shadowMap.type,
      canvas: renderer.domElement.isConnected,
    },
    cannon: {
      imported: Boolean(CANNON.World && CANNON.Body),
      gravityY: world.gravity.y,
      fixedTimeStep,
      steps: fixedSteps,
      bodies: world.bodies.length,
      positions: boxes.map(({ body }) => ({ x: body.position.x, y: body.position.y, z: body.position.z })),
      velocities: boxes.map(({ body }) => ({ x: body.velocity.x, y: body.velocity.y, z: body.velocity.z })),
      angularVelocities: boxes.map(({ body }) => ({ x: body.angularVelocity.x, y: body.angularVelocity.y, z: body.angularVelocity.z })),
      sleepStates: boxes.map(({ body }) => body.sleepState),
      groundContactCount: groundPairSet.size,
      boxContactPairs: [...boxPairSet],
      meshSyncMaxError: Number(syncErrorLabel.textContent),
      settled: completed,
      resetCount,
    },
  };
}

let previousTime = performance.now();
let readoutTime = 0;
function animate(now) {
  const frameDelta = Math.min((now - previousTime) / 1000, 0.1);
  previousTime = now;
  accumulator += frameDelta;
  let substeps = 0;
  while (accumulator >= fixedTimeStep && substeps < maxSubSteps) {
    world.step(fixedTimeStep);
    accumulator -= fixedTimeStep;
    fixedSteps += 1;
    substeps += 1;
  }
  if (substeps === maxSubSteps && accumulator >= fixedTimeStep) accumulator = 0;

  demoCube.rotation.x += frameDelta * 0.42;
  demoCube.rotation.y += frameDelta * 0.78;
  syncToMeshes();
  renderer.render(scene, camera);
  renderedFrames += 1;
  readoutTime += frameDelta;
  if (readoutTime >= 0.12) {
    updateReadout((now - runStartTime) / 1000);
    readoutTime = 0;
  }
  requestAnimationFrame(animate);
}

resetButton.addEventListener("click", resetPhysics);
window.addEventListener("beforeunload", () => {
  resizeObserver.disconnect();
  renderer.dispose();
});
resetPhysics();
requestAnimationFrame(animate);
