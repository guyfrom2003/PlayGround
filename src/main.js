import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const app = document.getElementById('app');
app.innerHTML = `<div id="game"></div><div class="hud">
  <div class="brand"><span>🍫</span> CHOCOLATE RUSH <small id="worldLabel">THE GREAT CHOCOLATE HEIST</small></div>
  <div class="stats"><div class="stat">SCORE <b id="score">0</b></div><div class="stat">SHOTS <b id="shots">3</b></div><div class="stat">LEVEL <b id="level">01 / 20</b></div></div>
  <div class="state" id="debug">READY · Drag back, aim, release</div><button class="ability" id="ability">SPECIAL ABILITY · SPACE</button>
  <div class="controls"><button id="restart" title="Restart level">↻</button></div><div class="toast" id="toast"></div>
  <div class="menu" id="menu"><div class="card"><div class="eyebrow">WORLD 1 · CHOCOLATE FACTORY</div><h1 id="modalTitle">THE GREAT<br>CHOCOLATE HEIST</h1><p id="modalCopy">Three shots. One giant chocolate bar. Smash through the guards and vault to steal the prize.</p><div class="modalStats" id="modalStats"></div><div class="modalActions"><button id="play">BEGIN THE HEIST</button><button id="nextLevel" class="secondary" hidden>NEXT LEVEL →</button><button id="mainMenu" class="secondary" hidden>LEVEL SELECT</button></div></div></div>
</div>`;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ab3b4);
scene.fog = new THREE.Fog(0x9ab3b4, 42, 100);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .1, 180);
camera.position.set(5, 6, 29);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.getElementById('game').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe6f4ff, 0x594632, 2.2));
const sun = new THREE.DirectionalLight(0xffe4bd, 3.2); sun.position.set(-12, 22, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun);
const fill = new THREE.PointLight(0xffbb68, 75, 42); fill.position.set(25, 12, 8); scene.add(fill);

const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
world.broadphase = new CANNON.SAPBroadphase(world); world.allowSleep = true;
world.defaultContactMaterial.friction = .58; world.defaultContactMaterial.restitution = .22;
const visualObjects = [], physicalObjects = [], fragments = [], guards = [], optionalChocolates = [], particles = [], levelVisuals = [], levelBodies = [];
const bodyObjects = new Map();
let score = 0, shots = 3, shotIndex = 0, levelIndex = 0, abilityUsed = false, abilityTriggered = false;
let settledTime = 0, flightTime = 0, paused = false, drag = false, state = 'READY', objective = null, transitionTimer = 0;
const states = ['READY', 'AIMING', 'IN_FLIGHT', 'COLLISION', 'SETTLED', 'NEXT_SHOT', 'OBJECTIVE_COLLECTED', 'LEVEL_WON', 'LEVEL_FAILED'];
const names = ['BIG BOSS', 'BOUNCY BOB', 'CHOCO CHARGER', 'ROLLY RON', 'KING CHOCOLATE'];
const worlds = ['CHOCOLATE FACTORY', 'DESSERT KINGDOM', 'CHOCOLATE WAREHOUSE', 'CHOCOLATE PALACE'];
const objectiveTypes = [
  { name: 'Classic Milk Chocolate', color: 0x5a2818, score: 1000 },
  { name: 'Dark Chocolate', color: 0x32140f, score: 1000 },
  { name: 'White Chocolate', color: 0xf2dfb5, score: 1500 },
  { name: 'Caramel-Filled Chocolate', color: 0x8d471f, score: 1500 },
  { name: 'Giant Golden Chocolate Bar', color: 0xc99432, score: 3000 }
];
const maxPull = 3, maxLaunch = 35, gravity = -9.82;
const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2(), aimPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const anchor = new THREE.Vector3(-9, 2.4, 0);
function mat(color, rough = .7, metal = 0) { return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); }
function addStaticBox(pos, size, color, rough = .8) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat(color, rough)); mesh.position.set(...pos); mesh.receiveShadow = true; mesh.castShadow = true; scene.add(mesh); return mesh;
}
function addGround() {
  addStaticBox([15, -.7, 0], [80, .8, 16], 0x645b50);
  const body = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(40, .4, 8)), material: new CANNON.Material('ground') });
  body.position.set(15, -.7, 0); world.addBody(body);
}
addGround();
// Factory environment: a warm industrial backdrop, pipes, vats and a chocolate conveyor.
for (let i = 0; i < 9; i++) {
  const x = -22 + i * 8;
  const wall = addStaticBox([x, 5 + (i % 3) * .7, -9], [7.5, 11 + (i % 3), 1], i % 2 ? 0x777c75 : 0x77746d);
  wall.castShadow = false;
  const window = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.8, .08), mat(0xa7d2d1, .25, .25)); window.position.set(x, 7.2, -8.42); scene.add(window);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 7, 12), mat(0x9a6940, .4, .55)); pipe.rotation.z = Math.PI / 2; pipe.position.set(x, 1.25, -5.5); scene.add(pipe);
}
for (let x = -18; x < 42; x += 3) {
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 3, 12), mat(0x454443, .35, .7)); roller.rotation.z = Math.PI / 2; roller.position.set(x, .12, 1.6); roller.castShadow = true; scene.add(roller);
}
addStaticBox([12, .34, 1.6], [60, .18, 3.5], 0x392b25);
for (let x = -15; x < 40; x += 9) {
  const vat = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 2.4, 20), mat(0x704525, .38, .25)); vat.position.set(x, .7, -3.1); vat.castShadow = true; scene.add(vat);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.05, .08, 8, 24), mat(0xd09a55, .32, .55)); rim.rotation.x = Math.PI / 2; rim.position.set(x, 1.9, -3.1); scene.add(rim);
}

// Giant wooden slingshot and elastic bands (the existing world-ray aiming is retained).
const sling = new THREE.Group();
function tube(a, b, radius, color) { const d = b.clone().sub(a); const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, d.length(), 16), mat(color, .62)); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; sling.add(m); }
tube(new THREE.Vector3(-11, 0, 0), new THREE.Vector3(-9, 6, 0), .32, 0x5a3825); tube(new THREE.Vector3(-7, 0, 0), new THREE.Vector3(-9, 6, 0), .32, 0x5a3825);
tube(anchor, new THREE.Vector3(-9, 5.4, 0), .09, 0x351e15); scene.add(sling);
const bandLeft = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, 1, 8), mat(0x3b1a13, .5)); const bandRight = bandLeft.clone();
bandLeft.rotation.z = bandRight.rotation.z = Math.PI / 2; scene.add(bandLeft, bandRight);

function makeCharacter(characterIndex) {
  const g = new THREE.Group();
  const skin = mat(0xb78563, .55), shirt = mat([0x718b68, 0x8d6d92, 0xb58b50, 0x698492, 0x6f3027][characterIndex % 5], .75), pants = mat(0x302e29, .8);
  const body = new THREE.Mesh(new THREE.SphereGeometry(.95, 24, 16), shirt); body.scale.set(1, 1.15, .72); body.position.y = .65; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.55, 20, 14), skin); head.position.y = 2.15; head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.56, 18, 10, 0, Math.PI * 2, 0, .45), mat(0x322016, .9)); hair.position.y = 2.48; g.add(hair);
  for (const x of [-.32, .32]) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.18, 1, 5, 8), skin); arm.position.set(x, 1.15, .1); arm.castShadow = true; g.add(arm); const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.24, .65, 5, 8), pants); leg.position.set(x * .75, -.25, .05); leg.castShadow = true; g.add(leg); }
  g.position.copy(anchor); scene.add(g); return g;
}
let index = 0, character = null;
function createProjectile() {
  const g = makeCharacter(index);
  const pb = new CANNON.Body({ mass: 90, shape: new CANNON.Sphere(1), material: new CANNON.Material('character'), linearDamping: .08, angularDamping: .12 });
  pb.position.set(anchor.x, anchor.y, 0); pb.sleep(); world.addBody(pb); pb.visual = g; g.userData.pb = pb; return g;
}
character = createProjectile();
const trajectory = new THREE.Group(); for (let i = 0; i < 18; i++) { const dot = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), mat(0xffd78a)); trajectory.add(dot); } scene.add(trajectory);

function registerBody(body, visual, record) { bodyObjects.set(body, record); if (visual) { visual.userData.pb = body; } }
function meshBox(pos, size, color, kind = 'wood', durability = 100, opts = {}) {
  const geo = new THREE.BoxGeometry(...size);
  const material = kind === 'glass' ? new THREE.MeshPhysicalMaterial({ color, roughness: .08, metalness: .18, transparent: true, opacity: .38, transmission: .45, thickness: .2 }) : mat(color, kind === 'chocolate' ? .24 : .68, kind === 'metal' ? .72 : 0);
  const mesh = new THREE.Mesh(geo, material); mesh.position.set(...pos); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
  const mass = kind === 'glass' ? 8 : kind === 'metal' ? 42 : kind === 'stone' ? 75 : kind === 'chocolate' ? 14 : 15;
  const shape = new CANNON.Box(new CANNON.Vec3(size[0] / 2, size[1] / 2, size[2] / 2));
  const body = new CANNON.Body({ mass: opts.static ? 0 : mass, shape, linearDamping: .08, angularDamping: .12, material: new CANNON.Material(kind) });
  body.position.set(...pos); body.allowSleep = true; world.addBody(body);
  const entry = { kind: 'structure', materialKind: kind, durability, threshold: kind === 'wood' ? 420 : kind === 'glass' ? 210 : kind === 'metal' ? 1350 : kind === 'stone' ? 1850 : 360, points: kind === 'wood' ? 100 : kind === 'glass' ? 150 : kind === 'metal' ? 250 : kind === 'stone' ? 225 : 300, broken: false, isObjective: false, mesh, pb: body, materialKindValue: kind };
  mesh.userData = entry;
  physicalObjects.push(mesh); levelBodies.push(body); levelVisuals.push(mesh); registerBody(body, mesh, entry); return mesh;
}
function addChocolateBar(parent, position, scale = 1, color = 0x4b2015) {
  const wrapper = new THREE.Group(); wrapper.position.copy(position); wrapper.scale.setScalar(scale); parent.add(wrapper);
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.5, .48, .24), mat(color, .2)); base.castShadow = true; wrapper.add(base);
  for (let x = -0.82; x <= .83; x += .82) for (let y = -.115; y <= .12; y += .23) {
    const segment = new THREE.Mesh(new THREE.BoxGeometry(.78, .2, .22), mat(color, .19)); segment.position.set(x, y, .13); segment.castShadow = true; wrapper.add(segment);
    const stamp = new THREE.Mesh(new THREE.BoxGeometry(.22, .035, .015), mat(0x87513b, .3)); stamp.position.set(x, y, .246); wrapper.add(stamp);
  }
  return wrapper;
}
function createChocolateObjective(levelNo) {
  const type = objectiveTypes[(levelNo === 0 ? 0 : (levelNo + Math.floor(levelNo / 4)) % objectiveTypes.length)];
  const x = 28.2 + (levelNo % 3) * .55, y = 2.5 + (levelNo % 2) * .25;
  const group = new THREE.Group(); scene.add(group);
  const bar = addChocolateBar(group, new THREE.Vector3(x, y, .35), 1.08, type.color);
  const body = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(1.42, .42, .3)), material: new CANNON.Material('objective') }); body.position.set(x, y, .35); world.addBody(body);
  objective = { id: `chocolate-${levelNo + 1}`, position: new THREE.Vector3(x, y, .35), radius: 1.65, collected: false, scoreReward: type.score, type: type.name, group, bar, body, startScale: 1.08 };
  bodyObjects.set(body, { kind: 'objective', objective });
  // Local illuminated plinth makes the prize legible from the first frame.
  const plinth = addStaticBox([x, .22, .25], [4.2, .35, 2.2], 0x392721, .5); levelVisuals.push(group, plinth);
  const glow = new THREE.PointLight(type.color, 35, 9); glow.position.set(x, 4.1, 2); scene.add(glow); objective.glow = glow; levelVisuals.push(glow); levelBodies.push(body);
  return objective;
}
function createOptionalChocolate(pos, color = 0x70402b) {
  const group = new THREE.Group(); group.position.set(...pos); scene.add(group);
  const wrapper = addChocolateBar(group, new THREE.Vector3(0, 0, 0), .36, color);
  const body = new CANNON.Body({ mass: 0, shape: new CANNON.Sphere(.58), material: new CANNON.Material('optional-chocolate') }); body.position.set(...pos); world.addBody(body);
  const pickup = { group, wrapper, body, position: new THREE.Vector3(...pos), collected: false, scoreReward: 500 };
  optionalChocolates.push(pickup); levelVisuals.push(group); levelBodies.push(body); bodyObjects.set(body, { kind: 'optional', pickup }); return pickup;
}
function makeGuard(kind, x, y = 1.15) {
  const guard = new THREE.Group(); guard.position.set(x, y, .2); scene.add(guard);
  const palette = kind === 'sleepy' ? { shirt: 0x315c9a, pants: 0x232d43, skin: 0xc18d6a, cap: 0x172e5c } : kind === 'addict' ? { shirt: 0x62402b, pants: 0x30251e, skin: 0xbe8b68, cap: 0x573419 } : { shirt: 0x17191e, pants: 0x101115, skin: 0xa9785d, cap: 0x08090b };
  const torso = new THREE.Mesh(new THREE.SphereGeometry(kind === 'boss' ? .9 : .72, 20, 14), mat(palette.shirt, .58)); torso.scale.set(1, 1.1, .78); torso.position.y = .22; torso.castShadow = true; guard.add(torso);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(.56, 20, 14), mat(kind === 'boss' ? 0x1d2025 : palette.shirt, .52)); belly.scale.set(1.15, .88, .76); belly.position.set(0, -.12, .48); guard.add(belly);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.43, 18, 14), mat(palette.skin, .6)); head.position.y = 1.15; head.castShadow = true; guard.add(head);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(.39, .43, .18, 16), mat(palette.cap)); hat.position.y = 1.56; guard.add(hat);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(.66, .08, .34), mat(palette.cap)); brim.position.set(0, 1.49, .25); guard.add(brim);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.16, .62, 4, 8), mat(palette.skin)); arm.position.set(side * .78, .25, .12); arm.rotation.z = side * -.35; guard.add(arm);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.21, .55, 4, 8), mat(palette.pants)); leg.position.set(side * .32, -.85, .05); guard.add(leg);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), mat(0x17120f)); eye.position.set(side * .14, 1.2, .38); guard.add(eye);
  }
  if (kind === 'addict') {
    const moustache = new THREE.Mesh(new THREE.SphereGeometry(.19, 12, 8), mat(0x231710)); moustache.scale.set(1.8, .52, .55); moustache.position.set(0, .99, .39); guard.add(moustache);
  }
  if (kind === 'boss') {
    for (const side of [-1, 1]) { const lens = new THREE.Mesh(new THREE.BoxGeometry(.23, .12, .08), mat(0x090a0c, .18, .35)); lens.position.set(side * .14, 1.2, .39); guard.add(lens); }
    const chain = new THREE.Mesh(new THREE.TorusGeometry(.45, .045, 8, 24, Math.PI), mat(0xd1a138, .25, .75)); chain.position.set(0, .56, .57); chain.rotation.x = Math.PI; guard.add(chain);
  }
  // The hand-held treat is decorative; the guard itself is a compound dynamic Cannon body.
  if (kind === 'sleepy') {
    const donut = new THREE.Mesh(new THREE.TorusGeometry(.22, .1, 10, 18), mat(0x552714, .25)); donut.position.set(.42, .36, .48); guard.add(donut);
    const icing = new THREE.Mesh(new THREE.TorusGeometry(.2, .035, 8, 18), mat(0xe9a0c0, .28)); icing.position.set(.42, .38, .49); guard.add(icing);
  } else {
    const treat = new THREE.Mesh(new THREE.BoxGeometry(.2, .62, .14), mat(0x542115, .2)); treat.position.set(.46, .3, .56); treat.rotation.z = -.35; guard.add(treat);
  }
  const body = new CANNON.Body({ mass: kind === 'boss' ? 190 : kind === 'sleepy' ? 105 : 125, position: new CANNON.Vec3(x, y, .2), linearDamping: .18, angularDamping: .28, allowSleep: true, material: new CANNON.Material('guard') });
  const torsoRadius = kind === 'boss' ? .8 : .65;
  body.addShape(new CANNON.Sphere(torsoRadius), new CANNON.Vec3(0, .08, 0));
  body.addShape(new CANNON.Sphere(.39), new CANNON.Vec3(0, 1.05, 0));
  body.addShape(new CANNON.Sphere(.25), new CANNON.Vec3(-.3, -.78, 0)); body.addShape(new CANNON.Sphere(.25), new CANNON.Vec3(.3, -.78, 0));
  body.angularFactor.set(0, 0, 1); world.addBody(body);
  const record = { kind, mesh: guard, pb: body, health: kind === 'boss' ? 3 : 1, defeated: false, points: kind === 'boss' ? 500 : 250, hitPower: 0, sitting: kind === 'sleepy' };
  guards.push(record); levelVisuals.push(guard); levelBodies.push(body); registerBody(body, guard, { kind: 'guard', guard: record }); return record;
}

function buildLevel(levelNo = levelIndex) {
  levelIndex = levelNo; shots = 3; shotIndex = 0; index = 0;
  const worldNo = Math.floor(levelNo / 5), within = levelNo % 5;
  const palette = [0x9ab3b4, 0xd4b889, 0x99958a, 0xc3a4bc][worldNo];
  scene.background.setHex(palette); scene.fog.color.setHex(palette);
  document.getElementById('level').textContent = `${String(levelNo + 1).padStart(2, '0')} / 20`;
  document.getElementById('worldLabel').textContent = `${worlds[worldNo]} · LEVEL ${levelNo + 1}`;
  const theme = worldNo === 0 ? 0x70442d : worldNo === 1 ? 0x8f4e38 : worldNo === 2 ? 0x665b4b : 0x6a4b69;
  const beamWood = worldNo === 1 ? 0x9b6844 : worldNo === 2 ? 0x69503b : theme;
  // Level 1 is the authored Great Chocolate Heist: crate pyramid, two supports,
  // breakable glass, heavy beam, sleepy guard, addict and a guarded vault.
  const crateXs = levelNo === 0 ? [4.7, 7.1, 5.9] : [4.4 + within * .5, 7.1 + (within % 2) * .55, 5.8 + (within % 3) * .3, 9.4 + within * .24].slice(0, 3 + Math.floor(levelNo / 6));
  crateXs.forEach((x, i) => {
    const y = i < 2 ? 1.12 : 3.36 + (i > 2 ? 2.24 : 0);
    meshBox([x, y, 0], [2.2, 2.2, 2.1], theme, 'wood', 100 + levelNo * 9);
    // Board seams and iron corner studs give each crate a readable crafted surface.
    const seam = new THREE.Mesh(new THREE.BoxGeometry(.045, 1.9, .04), mat(0x38251b)); seam.position.set(x, y, 1.08); scene.add(seam); levelVisuals.push(seam);
    for (const dx of [-.87, .87]) for (const dy of [-.87, .87]) { const stud = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), mat(0xd1a56a, .3, .45)); stud.position.set(x + dx, y + dy, 1.1); scene.add(stud); levelVisuals.push(stud); }
  });
  const materialCycle = ['wood', 'glass', 'chocolate', 'stone', 'metal'];
  const extraMaterial = materialCycle[Math.min(4, Math.floor(levelNo / 4))];
  meshBox([12.1, 1.25, 0], [3.8, .38, 2], beamWood, 'wood', 120 + levelNo * 8);
  meshBox([15.2, 1.25, 0], [3.8, .38, 2], beamWood, 'wood', 120 + levelNo * 8);
  if (levelNo === 0) {
    meshBox([18.1, 2.15, 0], [.22, 3.7, 2.2], 0x91d5db, 'glass', 85);
    meshBox([20.1, 4.1, 0], [4.4, .45, 2.1], 0x55585b, 'metal', 300);
  } else {
    const count = 1 + Math.min(3, Math.floor(levelNo / 5));
    for (let i = 0; i < count; i++) {
      const type = i === 0 ? extraMaterial : materialCycle[(levelNo + i) % materialCycle.length];
      const pos = [17 + i * 1.75, 1.1 + ((i + within) % 3) * 1.45, 0];
      const size = type === 'glass' ? [.22, 3.2, 2] : type === 'metal' ? [3.8, .42, 2] : [1.5 + (i % 2) * .4, 1.55, 2];
      meshBox(pos, size, type === 'glass' ? 0x91d5db : type === 'metal' ? 0x585b5e : type === 'chocolate' ? 0x472016 : type === 'stone' ? 0x77716a : beamWood, type, 120 + levelNo * 12);
    }
  }
  // Vault cage leaves a real, risky approach from the left; its side panels and lintel are dynamic.
  const targetX = 28.2 + (levelNo % 3) * .55;
  meshBox([targetX - 2.3, 2.1, 0], [.3, 4.1, 2.1], 0x51443a, 'metal', 270 + levelNo * 15);
  meshBox([targetX + 2.3, 2.1, 0], [.3, 4.1, 2.1], 0x51443a, 'metal', 270 + levelNo * 15);
  meshBox([targetX, 4.25, 0], [4.9, .35, 2.1], 0x51443a, 'wood', 150 + levelNo * 12);
  if (levelNo > 0) meshBox([targetX, 1.1, -.2], [3.6, 1.9, 1.8], 0x49221a, 'chocolate', 120 + levelNo * 10);
  createChocolateObjective(levelNo);
  // The first guard is seated on the upper crate; addict guards the prize entrance.
  makeGuard('sleepy', levelNo === 0 ? 5.9 : 10 + within * .35, levelNo === 0 ? 3.8 : 1.1);
  makeGuard('addict', targetX - 3.4, 1.1);
  if (levelNo > 0 || levelNo === 0) makeGuard('boss', targetX + 3.3, 1.1);
  if (levelNo >= 3) makeGuard(within % 2 ? 'sleepy' : 'addict', 18 + within * .35, 1.1);
  createOptionalChocolate([10 + (within % 3) * 1.2, 5.7 + (within % 2), 1.2], 0x70402b);
  if (levelNo >= 5) createOptionalChocolate([20, 6.3, -.1], 0x8d471f);
  // Small colored factory signage and a spotlight arch make the active puzzle bounds obvious.
  const sign = new THREE.Mesh(new THREE.BoxGeometry(5.4, .75, .2), mat(worldNo === 3 ? 0xd4b44f : 0x563525, .4, .25));
  sign.position.set(27.6, 7, -4.8); scene.add(sign); levelVisuals.push(sign);
  return { world: worlds[worldNo], difficulty: levelNo + 1, within };
}
function clearLevel() {
  for (const visual of levelVisuals) scene.remove(visual);
  levelVisuals.length = 0;
  for (const body of levelBodies) { world.removeBody(body); bodyObjects.delete(body); }
  levelBodies.length = 0; physicalObjects.length = 0; guards.length = 0; optionalChocolates.length = 0; objective = null;
  for (const f of fragments) { scene.remove(f.v); world.removeBody(f.pb); } fragments.length = 0;
  for (const p of particles) scene.remove(p.mesh); particles.length = 0;
}

function sound(type = 'tap') {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return;
    sound.ctx ||= new Audio(); const ctx = sound.ctx; if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator(), gain = ctx.createGain(); osc.connect(gain); gain.connect(ctx.destination);
    const now = ctx.currentTime;
    const presets = { break: [180, 70, .18], glass: [920, 220, .25], metal: [320, 95, .22], guard: [145, 75, .24], collect: [520, 1040, .55], eat: [240, 330, .3], win: [440, 880, .9], fail: [260, 110, .6] };
    const [from, to, duration] = presets[type] || [330, 220, .12]; osc.type = type === 'glass' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(from, now); osc.frequency.exponentialRampToValueAtTime(Math.max(35, to), now + duration);
    gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.12, now + .025); gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    osc.start(now); osc.stop(now + duration + .03);
  } catch { /* Audio is an enhancement; physics and objectives work without it. */ }
}
function toast(message) { const el = document.getElementById('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 1600); }
function updateScore(points) { score += points; document.getElementById('score').textContent = score.toLocaleString(); }
function spawnFragments(mesh, kind, count = 7) {
  const baseMaterial = mesh.material;
  for (let i = 0; i < count; i++) {
    const size = kind === 'glass' ? .14 : .22 + Math.random() * .16;
    const fragmentMesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), baseMaterial.clone()); fragmentMesh.position.copy(mesh.position);
    fragmentMesh.position.x += (Math.random() - .5) * 1.15; fragmentMesh.position.y += (Math.random() - .2) * .9; fragmentMesh.position.z += (Math.random() - .5) * .8; fragmentMesh.castShadow = true; scene.add(fragmentMesh);
    const body = new CANNON.Body({ mass: kind === 'glass' ? .25 : .8, shape: new CANNON.Box(new CANNON.Vec3(size / 2, size / 2, size / 2)), position: new CANNON.Vec3(fragmentMesh.position.x, fragmentMesh.position.y, fragmentMesh.position.z), linearDamping: .12 });
    body.velocity.set((Math.random() - .5) * 6, Math.random() * 5, (Math.random() - .5) * 3); world.addBody(body); fragments.push({ v: fragmentMesh, pb: body, life: 5 });
  }
}
function breakObject(mesh) {
  const data = mesh.userData; if (!data || data.broken || data.isObjective) return;
  data.broken = true; updateScore(data.points); toast(`${data.kind.toUpperCase()} SMASHED +${data.points}`);
  sound(data.kind === 'glass' ? 'glass' : data.kind === 'metal' ? 'metal' : 'break');
  scene.remove(mesh); world.removeBody(data.pb); bodyObjects.delete(data.pb); spawnFragments(mesh, data.kind, data.kind === 'glass' ? 10 : 7);
}
function defeatGuard(guard) {
  if (guard.defeated) return; guard.defeated = true; updateScore(guard.points); sound('guard'); toast(`GUARD DOWN +${guard.points}`);
}
function collectOptional(pickup) {
  if (pickup.collected) return; pickup.collected = true; updateScore(pickup.scoreReward); sound('collect');
  pickup.group.visible = false; world.removeBody(pickup.body); bodyObjects.delete(pickup.body); toast(`BONUS CHOCOLATE +${pickup.scoreReward}`);
  for (let i = 0; i < 12; i++) spawnParticle(pickup.position, 0xd59655);
}
function spawnParticle(position, color = 0x7e3422) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(.07 + Math.random() * .09, 8, 6), mat(color, .35)); mesh.position.copy(position); scene.add(mesh);
  particles.push({ mesh, velocity: new THREE.Vector3((Math.random() - .5) * 4, Math.random() * 4 + 1, (Math.random() - .5) * 2), life: .65 + Math.random() * .65 });
}
function collectObjective() {
  if (!objective || objective.collected || state === 'OBJECTIVE_COLLECTED' || state === 'LEVEL_WON') return;
  objective.collected = true; state = 'OBJECTIVE_COLLECTED'; transitionTimer = 0; settledTime = 0;
  updateScore(objective.scoreReward); sound('collect'); toast('CHOCOLATE STOLEN!');
  world.removeBody(objective.body); bodyObjects.delete(objective.body);
  for (let i = 0; i < 28; i++) spawnParticle(objective.position, [0x6a2c1b, 0x9f6330, 0xf0c27a][i % 3]);
}
function levelWon() {
  if (state === 'LEVEL_WON' || state === 'LEVEL_FAILED') return;
  state = 'LEVEL_WON'; sound('win');
  const bonus = shots * 500; if (bonus) updateScore(bonus);
  const best = Number(localStorage.getItem('chocolate-rush-best') || 0); if (score > best) localStorage.setItem('chocolate-rush-best', String(score));
  const stars = score >= 3500 ? '★★★' : score >= 2200 ? '★★☆' : '★☆☆';
  showModal('CHOCOLATE<br>STOLEN!', 'THE HEIST WAS A SUCCESS!', true,
    `Score ${score.toLocaleString()} · Guards ${guards.filter(g => g.defeated).length}/${guards.length} · Structures ${physicalObjects.filter(v => v.userData?.broken).length} · ${objective.type} · ${shots} shots left · ${stars}`);
}
function levelFailed() {
  if (state === 'LEVEL_FAILED' || state === 'LEVEL_WON') return;
  state = 'LEVEL_FAILED'; sound('fail'); showModal('HEIST<br>FOILED', 'No thieves left. Rethink your angle and try again.', false,
    `Score ${score.toLocaleString()} · Guards ${guards.filter(g => g.defeated).length}/${guards.length} · ${objective?.type || 'Chocolate'} still guarded`);
}
function showModal(title, copy, won, stats = '') {
  document.getElementById('modalTitle').innerHTML = title;
  document.getElementById('modalCopy').textContent = copy;
  document.getElementById('modalStats').textContent = stats;
  document.getElementById('play').textContent = won ? 'REPLAY LEVEL' : 'TRY AGAIN';
  document.getElementById('nextLevel').hidden = !won || levelIndex >= 19;
  document.getElementById('mainMenu').hidden = false;
  document.getElementById('menu').classList.remove('hide');
}
function beginLevel() { document.getElementById('menu').classList.add('hide'); if (state === 'LEVEL_WON' || state === 'LEVEL_FAILED') restart(); }
function setCharacterReady() {
  if (character?.parent) scene.remove(character);
  if (character?.userData?.pb) world.removeBody(character.userData.pb);
  index = shotIndex % names.length; abilityUsed = false; abilityTriggered = false; flightTime = 0; settledTime = 0;
  character = createProjectile(); state = 'READY';
  document.getElementById('shots').textContent = String(shots);
}
function toWorld(event) {
  const rect = renderer.domElement.getBoundingClientRect(); pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera); const point = new THREE.Vector3(); return raycaster.ray.intersectPlane(aimPlane, point) ? point : null;
}
function updateTrajectory() {
  const pull = character.position.clone().sub(anchor); const direction = anchor.clone().sub(character.position).normalize(); const power = Math.min(pull.length() / maxPull, 1);
  const velocity = new THREE.Vector3(direction.x * power * maxLaunch, direction.y * power * maxLaunch, 0);
  trajectory.children.forEach((dot, i) => { const t = i * .11; dot.position.set(character.position.x + velocity.x * t, character.position.y + velocity.y * t + .5 * gravity * t * t, 0); dot.visible = true; });
}
function onContact(event) {
  const a = event.bodyA, b = event.bodyB, rel = a.velocity.vsub(b.velocity), impact = rel.length();
  const heroBody = character?.userData?.pb;
  const heroContact = a === heroBody || b === heroBody;
  const first = bodyObjects.get(a), second = bodyObjects.get(b);
  if (heroContact && (state === 'IN_FLIGHT' || state === 'COLLISION')) { state = 'COLLISION'; settledTime = 0; }
  const objectiveRecord = first?.kind === 'objective' ? first : second?.kind === 'objective' ? second : null;
  if (heroContact && objectiveRecord) collectObjective();
  for (const rec of [first, second]) {
    if (!rec) continue;
    if (rec.kind === 'guard' && impact > (rec.guard.kind === 'boss' ? 5.5 : 1.8)) {
      const g = rec.guard; g.health -= rec.guard.kind === 'boss' ? Math.max(1, Math.floor(impact / 7)) : 1;
      g.pb.wakeUp(); if (g.health <= 0) defeatGuard(g);
    }
    if (rec.kind === 'optional' && heroContact) collectOptional(rec.pickup);
    if (rec.kind === 'structure' && impact > .55) {
      const mesh = rec.mesh;
      const data = mesh?.userData;
      if (!mesh || !data || data.broken) continue;
      data.durability -= impact * impact * 9;
      if (data.durability <= 0 || impact * impact * 9 >= data.threshold) breakObject(mesh);
    }
  }
  if (heroContact && !abilityUsed && abilityTriggered && names[index] === 'KING CHOCOLATE') applyShockwave();
  if (import.meta.env.DEV && window.__gameDebug) {
    window.__gameDebug.contacts.push({ impact, aKind: a.material?.name, bKind: b.material?.name, aPosition: a.position.toArray(), bPosition: b.position.toArray() });
    if (window.__gameDebug.contacts.length > 100) window.__gameDebug.contacts.shift();
  }
}
world.addEventListener('beginContact', onContact);
function applyShockwave() {
  const pb = character?.userData?.pb; if (!pb || abilityUsed) return;
  for (const item of physicalObjects) if (item.userData?.pb && item.position.distanceTo(character.position) < 8) {
    const direction = item.position.clone().sub(character.position).normalize(); item.userData.pb.applyImpulse(new CANNON.Vec3(direction.x * 600, direction.y * 600, direction.z * 600), item.userData.pb.position);
  }
  abilityUsed = true;
}
function activateAbility() {
  if (!['IN_FLIGHT', 'COLLISION'].includes(state) || abilityUsed) return;
  const pb = character.userData.pb;
  if (names[index] === 'BIG BOSS') { pb.mass = 180; pb.updateMassProperties(); abilityUsed = true; }
  else if (names[index] === 'BOUNCY BOB') { pb.velocity.y = Math.max(pb.velocity.y, 12); pb.velocity.scale(.75, pb.velocity); abilityUsed = true; }
  else if (names[index] === 'CHOCO CHARGER') { pb.velocity.x += 10; abilityUsed = true; }
  else if (names[index] === 'ROLLY RON') { pb.angularVelocity.set(pb.angularVelocity.x, pb.angularVelocity.y, 12); pb.torque.y = 500; abilityUsed = true; }
  else { abilityTriggered = true; applyShockwave(); }
  toast(`${names[index]} ABILITY`);
}
function updateBands() {
  const p = character.position;
  bandLeft.position.set((anchor.x + p.x) / 2, (anchor.y + p.y) / 2, 0); bandRight.position.set((-7 + p.x) / 2, (6 + p.y) / 2, 0);
  bandLeft.scale.set(p.distanceTo(anchor) * 2, .05, .05); bandRight.scale.set(p.distanceTo(new THREE.Vector3(-7, 6, 0)) * 2, .05, .05);
}
function launchCharacter() {
  const pb = character.userData.pb, pull = character.position.clone().sub(anchor);
  if (pull.length() < .2) { character.position.copy(anchor); pb.position.set(anchor.x, anchor.y, 0); state = 'READY'; trajectory.children.forEach(dot => dot.visible = false); return; }
  const direction = anchor.clone().sub(character.position).normalize(); const power = Math.min(pull.length() / maxPull, 1); const speed = power * maxLaunch;
  pb.velocity.set(direction.x * speed, direction.y * speed, 0); pb.wakeUp(); trajectory.children.forEach(dot => dot.visible = false);
  state = 'IN_FLIGHT'; flightTime = 0; settledTime = 0; shots = Math.max(0, shots - 1); shotIndex++;
  document.getElementById('shots').textContent = String(shots); toast(`LAUNCH · ${names[index]} · ${Math.round(power * 100)}%`);
}
renderer.domElement.addEventListener('pointerdown', event => {
  if (paused || !document.getElementById('menu').classList.contains('hide') || state !== 'READY') return;
  const point = toWorld(event); if (!point || point.distanceTo(character.position) > 2.5) return;
  drag = true; state = 'AIMING'; renderer.domElement.setPointerCapture?.(event.pointerId);
});
renderer.domElement.addEventListener('pointermove', event => {
  if (!drag) return; const point = toWorld(event); if (!point) return;
  const pull = point.clone().sub(anchor); if (pull.length() > maxPull) pull.setLength(maxPull);
  character.position.copy(anchor).add(pull); character.userData.pb.position.set(character.position.x, character.position.y, 0); character.userData.pb.wakeUp(); updateTrajectory();
});
renderer.domElement.addEventListener('pointerup', () => { if (!drag) return; drag = false; launchCharacter(); });
function restart() {
  if (character?.userData?.pb) world.removeBody(character.userData.pb); if (character?.parent) scene.remove(character);
  clearLevel(); score = 0; shots = 3; shotIndex = 0; abilityUsed = false; abilityTriggered = false; paused = false; state = 'READY';
  document.getElementById('score').textContent = '0'; document.getElementById('shots').textContent = '3';
  buildLevel(levelIndex); character = createProjectile(); document.getElementById('menu').classList.add('hide');
}
function loadNextLevel() {
  if (levelIndex >= 19) return; if (character?.userData?.pb) world.removeBody(character.userData.pb); if (character?.parent) scene.remove(character);
  clearLevel(); levelIndex++; shotIndex = 0; shots = 3; state = 'READY'; abilityUsed = false; abilityTriggered = false;
  document.getElementById('shots').textContent = '3'; buildLevel(levelIndex); character = createProjectile(); document.getElementById('menu').classList.add('hide');
}
document.getElementById('restart').onclick = restart;
document.getElementById('ability').onclick = activateAbility;
document.getElementById('play').onclick = beginLevel;
document.getElementById('nextLevel').onclick = loadNextLevel;
document.getElementById('mainMenu').onclick = () => {
  if (character?.userData?.pb) world.removeBody(character.userData.pb); if (character?.parent) scene.remove(character);
  clearLevel(); levelIndex = 0; score = 0; shots = 3; shotIndex = 0; buildLevel(0); character = createProjectile();
  document.getElementById('score').textContent = '0'; document.getElementById('shots').textContent = '3';
  showModal('THE GREAT<br>CHOCOLATE HEIST', 'Three shots. One giant chocolate bar. Smash through the guards and vault to steal the prize.', false);
  document.getElementById('play').textContent = 'BEGIN THE HEIST'; document.getElementById('mainMenu').hidden = true;
};
addEventListener('keydown', event => { if (event.code === 'Space') { event.preventDefault(); activateAbility(); } if (event.key?.toLowerCase() === 'r') restart(); if (event.key === 'Escape') paused = !paused; });

window.__gameDebug = {
  state: 'READY', levelIndex: 0, shots: 3, score: 0, objective: null,
  character: null, guards: [], optionalChocolates: [], contacts: [],
  collectObjective, levelWon, levelFailed, restart, buildLevel, activateAbility,
  setShots(value) { shots = value; document.getElementById('shots').textContent = String(shots); },
  launch() { if (state === 'READY') { character.position.set(-5, 5, 0); character.userData.pb.position.set(-5, 5, 0); launchCharacter(); } },
  forceCollect() { collectObjective(); }
};

buildLevel(0);
character = createProjectile();
document.getElementById('shots').textContent = '3';
document.getElementById('score').textContent = '0';

let previousTime = performance.now(), accumulator = 0;
const fixedTime = 1 / 60;
function animate(now) {
  const elapsed = Math.min(.05, (now - previousTime) / 1000); previousTime = now;
  if (!paused) {
    accumulator += elapsed;
    while (accumulator >= fixedTime) { world.step(fixedTime); accumulator -= fixedTime; }
  }

  if (!drag && character?.userData?.pb) {
    character.position.copy(character.userData.pb.position);
    character.quaternion.copy(character.userData.pb.quaternion);
  }
  for (const pb of world.bodies) {
    if (pb.visual) { pb.visual.position.copy(pb.position); pb.visual.quaternion.copy(pb.quaternion); }
  }
  for (const guard of guards) {
    if (guard.defeated) continue;
    guard.mesh.position.copy(guard.pb.position); guard.mesh.quaternion.copy(guard.pb.quaternion);
  }
  for (const pickup of optionalChocolates) {
    if (!pickup.collected) {
      pickup.group.rotation.y += elapsed * 1.8;
      const bob = Math.sin(now * .002 + pickup.position.x) * .12;
      pickup.group.position.y = pickup.position.y + bob;
    }
  }

  if (objective && !objective.collected) {
    objective.group.rotation.y += elapsed * .32;
    objective.group.position.y = Math.sin(now * .0017) * .11;
    if (character && character.position.distanceTo(objective.position) <= objective.radius) collectObjective();
  }

  if (objective?.collected && state === 'OBJECTIVE_COLLECTED') {
    transitionTimer += elapsed;
    objective.group.scale.multiplyScalar(Math.pow(.78, elapsed));
    objective.group.visible = objective.group.scale.x > .04;
    if (objective.group.visible) for (let i = 0; i < 2; i++) spawnParticle(objective.position, 0x8d471f);
    if (transitionTimer > 1.15) levelWon();
  }

  if (state === 'IN_FLIGHT' || state === 'COLLISION') {
    flightTime += elapsed;
    const pb = character?.userData?.pb;
    if (pb) {
      const speed = pb.velocity.length();
      if (speed < .22) settledTime += elapsed; else settledTime = 0;
      if (character.position.x > 42 || character.position.y < -4 || character.position.y > 24) settledTime += elapsed;
    }
    if (settledTime > 1.7 || flightTime > 11) {
      if (objective && !objective.collected && shots <= 0) levelFailed();
      else if (!objective?.collected) {
        state = 'NEXT_SHOT'; settledTime = 0; flightTime = 0;
        setTimeout(() => { if (state === 'NEXT_SHOT') setCharacterReady(); }, 420);
      }
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.life -= elapsed; p.velocity.y -= elapsed * 7; p.mesh.position.addScaledVector(p.velocity, elapsed); p.mesh.rotation.x += elapsed * 3;
    if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
  }
  for (let i = fragments.length - 1; i >= 0; i--) {
    const f = fragments[i]; f.life -= elapsed; f.v.position.copy(f.pb.position); f.v.quaternion.copy(f.pb.quaternion); f.pb.velocity.y -= elapsed * 2;
    if (f.life <= 0 || f.pb.position.y < -4) { scene.remove(f.v); world.removeBody(f.pb); fragments.splice(i, 1); }
  }

  if (!drag) {
    const desiredX = character ? THREE.MathUtils.clamp(character.position.x * .42 - 2, -2, 14) : 5;
    camera.position.x += (desiredX - camera.position.x) * Math.min(1, elapsed * 1.8);
    camera.lookAt(camera.position.x * .2 + 8, 3.2, 0);
  }

  if (character && state === 'READY') character.position.y = anchor.y + Math.sin(now * .0016) * .025;
  if (character && state === 'READY') character.userData.pb.position.set(character.position.x, character.position.y, 0);
  updateBands();

  document.getElementById('debug').textContent = `${state} · ${names[index]} · ${shots} SHOTS · X ${character ? character.position.x.toFixed(1) : 0} Y ${character ? character.position.y.toFixed(1) : 0}`;
  window.__gameDebug.state = state; window.__gameDebug.levelIndex = levelIndex; window.__gameDebug.shots = shots; window.__gameDebug.score = score;
  window.__gameDebug.objective = objective ? { collected: objective.collected, position: objective.position.toArray(), radius: objective.radius } : null;
  window.__gameDebug.character = character ? { position: character.position.toArray(), velocity: character.userData?.pb?.velocity.toArray() } : null;
  window.__gameDebug.guards = guards.map(g => ({ defeated: g.defeated, health: g.health, kind: g.kind, position: g.pb.position.toArray() }));
  window.__gameDebug.optionalChocolates = optionalChocolates.map(p => ({ collected: p.collected, position: p.position.toArray() }));

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(2, devicePixelRatio));
});
