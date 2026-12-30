import * as THREE from "three";
import * as CANNON from "cannon-es";

const SPHERE = new THREE.SphereGeometry(1, 40, 28);

function material(color, roughness = 0.72, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, ...extra });
}

function ellipsoid(parent, name, position, scale, surface, geometry = SPHERE) {
  const mesh = new THREE.Mesh(geometry, surface);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function curve(parent, name, points, radius, surface, tubularSegments = 28) {
  const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, tubularSegments, radius, 8, false), surface);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeShirtGeometry() {
  // A continuous, softly sculpted torso surface: narrow at the waist, full through
  // the belly, and broad again across Charlie's chest.
  const profile = [
    [-0.82, 0.54, 0.42], [-0.68, 0.73, 0.51], [-0.38, 0.91, 0.65],
    [-0.04, 1.02, 0.73], [0.30, 1.00, 0.71], [0.63, 0.92, 0.63],
    [0.92, 0.98, 0.57], [1.19, 1.07, 0.56], [1.43, 0.92, 0.49],
    [1.57, 0.62, 0.39],
  ];
  const rings = [];
  const smooth = (p0, p1, p2, p3, t) => 0.5 * ((2 * p1) + (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  for (let index = 0; index < profile.length - 1; index += 1) {
    for (let step = 0; step < 8; step += 1) {
      const t = step / 8;
      const before = profile[Math.max(0, index - 1)];
      const start = profile[index];
      const end = profile[index + 1];
      const after = profile[Math.min(profile.length - 1, index + 2)];
      rings.push(start.map((_, axis) => smooth(before[axis], start[axis], end[axis], after[axis], t)));
    }
  }
  rings.push(profile.at(-1));
  const sides = 64;
  const positions = [];
  const indices = [];
  for (const [y, radiusX, radiusZ] of rings) {
    for (let side = 0; side <= sides; side += 1) {
      const angle = (side / sides) * Math.PI * 2;
      positions.push(Math.cos(angle) * radiusX, y, Math.sin(angle) * radiusZ);
    }
  }
  for (let ring = 0; ring < rings.length - 1; ring += 1) {
    for (let side = 0; side < sides; side += 1) {
      const a = ring * (sides + 1) + side;
      const b = a + sides + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function addCollarLeaf(parent, x, surface) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.16);
  shape.quadraticCurveTo(x * 0.2, 0.20, x * 0.38, 0.04);
  shape.lineTo(x * 0.15, -0.19);
  shape.quadraticCurveTo(x * 0.03, -0.05, 0, 0.16);
  const leaf = new THREE.Mesh(new THREE.ShapeGeometry(shape, 12), surface);
  leaf.position.set(x * 0.43, 1.43, 0.45);
  leaf.rotation.y = x < 0 ? 0.09 : -0.09;
  leaf.name = x < 0 ? "left-polo-collar" : "right-polo-collar";
  leaf.castShadow = true;
  parent.add(leaf);
}

export class Charlie {
  constructor(physicsWorld = null, { visualScale = 0.36, physicsEnabled = Boolean(physicsWorld) } = {}) {
    this.startPosition = new CANNON.Vec3(-5.7, 3.25, 0);
    this.visualScale = visualScale;
    this.physicsWorld = physicsWorld;
    this.body = null;
    this.mesh = new THREE.Group();
    this.mesh.name = "CharlieRoot";
    this.mesh.userData.characterName = "Charlie";
    this.mesh.userData.physicsRepresentation = "separate-compound-body";
    this.visualRig = new THREE.Group();
    this.visualRig.name = "CharlieVisualRig";
    this.visualRig.scale.setScalar(visualScale);
    this.mesh.add(this.visualRig);
    this.bodyPivot = new THREE.Group();
    this.bodyPivot.name = "CharlieBodyPivot";
    this.visualRig.add(this.bodyPivot);

    this.materials = {
      skin: material("#d89468", 0.82), skinLight: material("#e8aa7d", 0.78),
      blush: material("#cc746c", 0.88), hair: material("#30201d", 0.9),
      hairLight: material("#48302a", 0.86), shirt: material("#1558c7", 0.5),
      shirtLight: material("#3479e6", 0.48), shirtShade: material("#103c8d", 0.63),
      trousers: material("#382721", 0.82), trousersLight: material("#52392e", 0.8),
      shoe: material("#563322", 0.48), sole: material("#29211d", 0.78),
      eye: material("#fff5df", 0.42), iris: material("#68412a", 0.42),
      pupil: material("#211b19", 0.34), mouth: material("#4a1f25", 0.88),
      tongue: material("#d65b69", 0.65), teeth: material("#fff0d4", 0.42),
      stain: material("#6b351e", 0.84), button: material("#ecd9ae", 0.38),
    };
    this.createTorso();
    this.createHead();
    this.createArms();
    this.createLegs();
    this.setExpression("normal");
    this.animation = "idle";
    this.animationTime = 0;
    this.bellyOffset = 0;
    this.bellyVelocity = 0;
    this.impactPulse = 0;
    this.clock = 0;
    if (physicsEnabled && physicsWorld) this.createPhysicsBody(physicsWorld);
  }

  createPhysicsBody(physicsWorld) {
    this.body = new CANNON.Body({
      mass: 1.25,
      material: physicsWorld.materials.character,
      linearDamping: 0.12,
      angularDamping: 0.18,
      allowSleep: true,
      sleepSpeedLimit: 0.12,
      sleepTimeLimit: 1.2,
    });
    // One rigid body with a few stable shapes; the detailed rig stays visual-only.
    this.body.addShape(new CANNON.Sphere(0.45), new CANNON.Vec3(0, 0.01, 0));
    this.body.addShape(new CANNON.Sphere(0.36), new CANNON.Vec3(0, 0.31, 0));
    this.body.addShape(new CANNON.Sphere(0.25), new CANNON.Vec3(0, 0.64, 0));
    this.body.addShape(new CANNON.Sphere(0.32), new CANNON.Vec3(0, -0.42, 0));
    this.body.addShape(new CANNON.Box(new CANNON.Vec3(0.29, 0.22, 0.25)), new CANNON.Vec3(0, -0.68, 0));
    this.body.position.copy(this.startPosition);
    this.body.collisionFilterGroup = 1;
    this.body.collisionFilterMask = -1;
    this.body.addEventListener("collide", () => {
      if (this.animation === "falling") this.setAnimation("landing");
    });
    physicsWorld.addBody(this.body);
  }

  createTorso() {
    const torso = new THREE.Group();
    torso.name = "TorsoAndClothing";
    this.bodyPivot.add(torso);
    this.belly = new THREE.Group();
    this.belly.name = "BellySecondaryMotion";
    torso.add(this.belly);

    const shirt = new THREE.Mesh(makeShirtGeometry(), this.materials.shirt);
    shirt.name = "TailoredRoyalBluePolo";
    shirt.castShadow = true;
    shirt.receiveShadow = true;
    this.belly.add(shirt);

    // Waist hem, fitted side seams, fine belly creases and subtle fabric shaping.
    curve(this.belly, "polo-hem", [[-0.60, -0.71, 0.18], [-0.31, -0.76, 0.37], [0, -0.78, 0.43], [0.33, -0.76, 0.36], [0.61, -0.70, 0.16]], 0.018, this.materials.shirtShade);
    curve(this.belly, "left-shirt-seam", [[-0.84, 0.69, 0.20], [-0.94, 0.16, 0.28], [-0.83, -0.39, 0.33]], 0.012, this.materials.shirtLight);
    curve(this.belly, "right-shirt-seam", [[0.84, 0.69, 0.20], [0.94, 0.16, 0.28], [0.83, -0.39, 0.33]], 0.012, this.materials.shirtLight);
    curve(this.belly, "belly-fabric-fold-left", [[-0.67, -0.34, 0.43], [-0.48, -0.40, 0.57], [-0.27, -0.38, 0.66]], 0.012, this.materials.shirtLight, 18);
    curve(this.belly, "belly-fabric-fold-right", [[0.67, -0.34, 0.43], [0.48, -0.40, 0.57], [0.27, -0.38, 0.66]], 0.012, this.materials.shirtLight, 18);

    // Polo placket and buttons sit on the rounded front surface.
    curve(torso, "polo-placket", [[0, 1.37, 0.43], [0, 1.14, 0.55], [0, 0.91, 0.57]], 0.035, this.materials.shirtShade, 20);
    for (const y of [1.18, 1.02, 0.87]) {
      ellipsoid(torso, "polo-button", [0, y, 0.585 - (1.02 - y) * 0.12], [0.035, 0.035, 0.018], this.materials.button);
    }
    addCollarLeaf(torso, -1, this.materials.shirtLight);
    addCollarLeaf(torso, 1, this.materials.shirtLight);

    // A small chest pocket and a readable, irregular chocolate splash.
    const pocket = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape().setFromPoints([
      new THREE.Vector2(-0.15, 0.11), new THREE.Vector2(0.15, 0.11),
      new THREE.Vector2(0.13, -0.13), new THREE.Vector2(-0.13, -0.13),
    ])), this.materials.shirtLight);
    pocket.name = "polo-chest-pocket";
    pocket.position.set(-0.49, 0.78, 0.49);
    pocket.castShadow = true;
    torso.add(pocket);
    ellipsoid(torso, "chocolate-stain-main", [-0.56, 0.93, 0.515], [0.105, 0.065, 0.022], this.materials.stain);
    ellipsoid(torso, "chocolate-stain-drop", [-0.48, 0.83, 0.535], [0.045, 0.075, 0.018], this.materials.stain);
    ellipsoid(torso, "chocolate-stain-speck", [-0.68, 0.99, 0.505], [0.034, 0.03, 0.014], this.materials.stain);
  }

  createHead() {
    this.head = new THREE.Group();
    this.head.name = "Head";
    this.head.position.set(0, 1.78, 0.02);
    this.bodyPivot.add(this.head);

    ellipsoid(this.head, "head", [0, 0.11, 0], [0.64, 0.69, 0.58], this.materials.skin);
    ellipsoid(this.head, "left-cheek", [-0.39, -0.05, 0.49], [0.27, 0.21, 0.12], this.materials.skinLight);
    ellipsoid(this.head, "right-cheek", [0.39, -0.05, 0.49], [0.27, 0.21, 0.12], this.materials.skinLight);
    ellipsoid(this.head, "left-ear", [-0.65, 0.02, 0], [0.13, 0.19, 0.09], this.materials.skin);
    ellipsoid(this.head, "right-ear", [0.65, 0.02, 0], [0.13, 0.19, 0.09], this.materials.skin);

    // Short, slightly tousled hair cap and sculpted locks.
    const hairCap = ellipsoid(this.head, "hair", [0, 0.58, -0.04], [0.61, 0.29, 0.56], this.materials.hair);
    hairCap.geometry = SPHERE;
    ellipsoid(this.head, "hair-left-lock", [-0.38, 0.62, 0.38], [0.19, 0.17, 0.09], this.materials.hair);
    ellipsoid(this.head, "hair-right-lock", [0.30, 0.68, 0.38], [0.23, 0.16, 0.10], this.materials.hairLight);
    ellipsoid(this.head, "hair-tuft-one", [-0.20, 0.78, 0.20], [0.17, 0.25, 0.10], this.materials.hair);
    ellipsoid(this.head, "hair-tuft-two", [0.04, 0.82, 0.23], [0.14, 0.21, 0.10], this.materials.hairLight);

    this.leftEye = new THREE.Group();
    this.rightEye = new THREE.Group();
    this.leftEye.name = "LeftEye";
    this.rightEye.name = "RightEye";
    this.leftEye.position.set(-0.27, 0.17, 0.50);
    this.rightEye.position.set(0.27, 0.17, 0.50);
    this.head.add(this.leftEye, this.rightEye);
    for (const eye of [this.leftEye, this.rightEye]) {
      ellipsoid(eye, "eyeball", [0, 0, 0], [0.155, 0.19, 0.055], this.materials.eye);
      ellipsoid(eye, "iris", [0, -0.01, 0.052], [0.073, 0.10, 0.025], this.materials.iris);
      ellipsoid(eye, "pupil", [0, -0.01, 0.069], [0.032, 0.048, 0.012], this.materials.pupil);
      ellipsoid(eye, "eye-highlight", [-0.018, 0.035, 0.079], [0.012, 0.016, 0.006], this.materials.eye);
    }

    this.leftBrow = curve(this.head, "left-brow", [[-0.46, 0.43, 0.52], [-0.29, 0.50, 0.57], [-0.10, 0.43, 0.52]], 0.035, this.materials.hair, 16);
    this.rightBrow = curve(this.head, "right-brow", [[0.10, 0.43, 0.52], [0.29, 0.50, 0.57], [0.46, 0.43, 0.52]], 0.035, this.materials.hair, 16);

    ellipsoid(this.head, "nose", [0, -0.10, 0.61], [0.13, 0.14, 0.11], this.materials.skinLight);
    ellipsoid(this.head, "nose-tip", [0, -0.14, 0.69], [0.09, 0.07, 0.05], this.materials.skinLight);

    this.mouth = new THREE.Group();
    this.mouth.name = "MouthExpressions";
    this.mouth.position.set(0, -0.38, 0.59);
    this.head.add(this.mouth);
    this.lips = curve(this.mouth, "mouth-lips", [[-0.27, 0, 0], [-0.10, -0.06, 0.02], [0.10, -0.06, 0.02], [0.27, 0, 0]], 0.055, this.materials.mouth, 24);
    this.mouthInterior = ellipsoid(this.mouth, "mouth-interior", [0, -0.035, 0.02], [0.24, 0.115, 0.035], this.materials.mouth);
    this.teeth = ellipsoid(this.mouth, "upper-teeth", [0, 0.035, 0.045], [0.205, 0.07, 0.026], this.materials.teeth);
    this.tongue = ellipsoid(this.mouth, "tongue", [0, -0.09, 0.045], [0.16, 0.055, 0.025], this.materials.tongue);

    // A short, integrated neck connects the head to the polo collar.
    ellipsoid(this.bodyPivot, "neck", [0, 1.51, 0], [0.28, 0.32, 0.25], this.materials.skin);
  }

  createArms() {
    this.leftArm = new THREE.Group();
    this.rightArm = new THREE.Group();
    this.leftArm.name = "LeftArm";
    this.rightArm.name = "RightArm";
    this.leftArm.position.set(-0.90, 1.15, 0);
    this.rightArm.position.set(0.90, 1.15, 0);
    this.bodyPivot.add(this.leftArm, this.rightArm);

    for (const [side, arm, x] of [[-1, this.leftArm, -0.90], [1, this.rightArm, 0.90]]) {
      ellipsoid(arm, side < 0 ? "left-upper-arm-shirt" : "right-upper-arm-shirt", [side * 0.18, -0.10, 0], [0.23, 0.50, 0.22], this.materials.shirt);
      ellipsoid(arm, side < 0 ? "left-elbow" : "right-elbow", [side * 0.33, -0.52, 0], [0.20, 0.20, 0.19], this.materials.skin);
      ellipsoid(arm, side < 0 ? "left-forearm" : "right-forearm", [side * 0.39, -0.80, 0.02], [0.19, 0.38, 0.18], this.materials.skin);
      ellipsoid(arm, side < 0 ? "left-hand" : "right-hand", [side * 0.42, -1.12, 0.04], [0.25, 0.31, 0.17], this.materials.skin);
      for (let finger = -2; finger <= 2; finger += 1) {
        ellipsoid(arm, side < 0 ? `left-finger-${finger}` : `right-finger-${finger}`,
          [side * 0.42 + finger * 0.055, -1.36 + Math.abs(finger) * 0.025, 0.04],
          [0.035, 0.14, 0.045], this.materials.skinLight);
      }
    }
  }

  createLegs() {
    this.leftLeg = new THREE.Group();
    this.rightLeg = new THREE.Group();
    this.leftLeg.name = "LeftLeg";
    this.rightLeg.name = "RightLeg";
    this.leftLeg.position.set(-0.43, -0.54, 0);
    this.rightLeg.position.set(0.43, -0.54, 0);
    this.bodyPivot.add(this.leftLeg, this.rightLeg);

    for (const [side, leg] of [[-1, this.leftLeg], [1, this.rightLeg]]) {
      ellipsoid(leg, side < 0 ? "left-thigh" : "right-thigh", [0, -0.39, 0], [0.38, 0.62, 0.34], this.materials.trousers);
      ellipsoid(leg, side < 0 ? "left-knee" : "right-knee", [0, -0.82, 0.02], [0.32, 0.28, 0.30], this.materials.trousersLight);
      ellipsoid(leg, side < 0 ? "left-calf" : "right-calf", [0, -1.12, 0.02], [0.29, 0.43, 0.27], this.materials.trousers);
      curve(leg, side < 0 ? "left-trouser-seam" : "right-trouser-seam",
        [[side * 0.22, -0.10, 0.20], [side * 0.24, -0.70, 0.22], [side * 0.20, -1.42, 0.18]],
        0.012, this.materials.trousersLight, 20);

      ellipsoid(leg, side < 0 ? "left-ankle" : "right-ankle", [0, -1.52, 0], [0.23, 0.18, 0.23], this.materials.shoe);
      const foot = ellipsoid(leg, side < 0 ? "left-foot" : "right-foot", [0, -1.66, 0.20], [0.34, 0.20, 0.48], this.materials.shoe);
      foot.rotation.x = -0.08;
      ellipsoid(leg, side < 0 ? "left-sole" : "right-sole", [0, -1.82, 0.18], [0.36, 0.07, 0.50], this.materials.sole);
    }
  }

  setExpression(expression) {
    const name = expression?.toLowerCase() || "normal";
    this.expression = ["normal", "excited", "shocked", "sad"].includes(name) ? name : "normal";
    this.leftEye.scale.set(1, 1, 1);
    this.rightEye.scale.set(1, 1, 1);
    this.leftBrow.rotation.z = 0;
    this.rightBrow.rotation.z = 0;

    if (this.expression === "excited") {
      this.leftEye.scale.set(1.18, 1.35, 1);
      this.rightEye.scale.set(1.18, 1.35, 1);
      this.leftBrow.position.y = 0.12;
      this.rightBrow.position.y = 0.12;
      this.mouth.position.y = -0.40;
      this.mouthInterior.scale.set(1.28, 1.22, 1);
      this.teeth.visible = true;
      this.tongue.visible = true;
      this.lips.visible = true;
    } else if (this.expression === "shocked") {
      this.leftEye.scale.set(1.28, 1.50, 1);
      this.rightEye.scale.set(1.28, 1.50, 1);
      this.leftBrow.position.set(0, 0.16, 0);
      this.rightBrow.position.set(0, 0.16, 0);
      this.mouth.position.y = -0.43;
      this.mouthInterior.scale.set(0.72, 1.38, 1);
      this.teeth.visible = false;
      this.tongue.visible = true;
      this.lips.visible = true;
    } else if (this.expression === "sad") {
      this.leftEye.scale.set(1, 0.82, 1);
      this.rightEye.scale.set(1, 0.82, 1);
      this.leftBrow.position.set(0, 0.05, 0);
      this.rightBrow.position.set(0, 0.05, 0);
      this.leftBrow.rotation.z = -0.15;
      this.rightBrow.rotation.z = 0.15;
      this.mouth.position.y = -0.38;
      this.mouthInterior.scale.set(0.92, 0.72, 1);
      this.teeth.visible = false;
      this.tongue.visible = false;
      this.lips.visible = true;
    } else {
      this.leftBrow.position.set(0, 0, 0);
      this.rightBrow.position.set(0, 0, 0);
      this.mouth.position.y = -0.38;
      this.mouthInterior.scale.set(1, 0.72, 1);
      this.teeth.visible = true;
      this.tongue.visible = false;
      this.lips.visible = true;
    }
  }

  setAnimation(animation) {
    const name = animation?.toLowerCase() || "idle";
    this.animation = ["idle", "excited", "disappointed", "falling", "landing"].includes(name) ? name : "idle";
    this.animationTime = 0;
    if (this.animation === "excited") this.setExpression("excited");
    if (this.animation === "disappointed") this.setExpression("sad");
  }

  triggerLanding() {
    this.impactPulse = 1;
    this.bellyVelocity = 1.3;
  }

  update(delta, time = performance.now() * 0.001) {
    const dt = Math.min(delta, 0.05);
    this.clock += dt;
    this.animationTime += dt;
    const t = this.animationTime;

    this.bodyPivot.position.set(0, 0, 0);
    this.bodyPivot.rotation.set(0, 0, 0);
    this.head.position.set(0, 1.78, 0.02);
    this.head.rotation.set(0, 0, 0);
    this.leftArm.rotation.set(0, 0, 0);
    this.rightArm.rotation.set(0, 0, 0);
    this.leftLeg.rotation.set(0, 0, 0);
    this.rightLeg.rotation.set(0, 0, 0);

    if (this.animation === "idle") {
      const breath = Math.sin(this.clock * 1.55);
      this.bodyPivot.position.y = breath * 0.018;
      this.bodyPivot.scale.set(1 + breath * 0.006, 1 - breath * 0.004, 1 + breath * 0.006);
      this.head.rotation.z = Math.sin(this.clock * 0.75) * 0.018;
      this.leftArm.rotation.z = -0.025 + Math.sin(this.clock * 0.9) * 0.018;
      this.rightArm.rotation.z = 0.025 - Math.sin(this.clock * 0.9) * 0.018;
    } else if (this.animation === "excited") {
      const jump = Math.abs(Math.sin(t * 4.2));
      this.bodyPivot.position.y = jump * 0.12;
      this.leftArm.rotation.z = -1.25 - jump * 0.28;
      this.rightArm.rotation.z = 1.25 + jump * 0.28;
      this.leftArm.rotation.x = -0.16;
      this.rightArm.rotation.x = -0.16;
      this.head.rotation.z = Math.sin(t * 5.2) * 0.035;
    } else if (this.animation === "disappointed") {
      const settle = Math.min(t / 0.35, 1);
      this.bodyPivot.position.y = -settle * 0.10;
      this.bodyPivot.rotation.z = Math.sin(t * 1.8) * 0.012;
      this.head.rotation.x = -0.15 * settle;
      this.leftArm.rotation.z = 0.16;
      this.rightArm.rotation.z = -0.16;
      this.leftShoulders = 0;
    } else if (this.animation === "falling") {
      this.leftArm.rotation.z = -0.55;
      this.rightArm.rotation.z = 0.55;
      this.leftArm.rotation.x = -0.55;
      this.rightArm.rotation.x = -0.55;
      this.leftLeg.rotation.z = -0.42;
      this.rightLeg.rotation.z = 0.42;
      this.bodyPivot.rotation.z = Math.sin(t * 2.5) * 0.18;
    } else if (this.animation === "landing") {
      const decay = Math.exp(-t * 2.4);
      this.bodyPivot.position.y = -0.05 * decay;
      this.bodyPivot.rotation.z = Math.sin(t * 7.5) * 0.04 * decay;
      this.leftArm.rotation.z = -0.12 * decay;
      this.rightArm.rotation.z = 0.12 * decay;
      if (t > 1.15) this.setAnimation("idle");
    }

    // Visual-only belly spring and impact jiggle. The Cannon-es body never reads this.
    const spring = (0 - this.bellyOffset) * 36;
    this.bellyVelocity += spring * dt;
    this.bellyVelocity *= Math.exp(-7.5 * dt);
    this.bellyOffset += this.bellyVelocity * dt;
    if (this.impactPulse > 0) {
      this.bellyVelocity += this.impactPulse * 0.9;
      this.impactPulse *= Math.exp(-4 * dt);
      if (this.impactPulse < 0.02) this.impactPulse = 0;
    }
    this.belly.position.y = this.bellyOffset * 0.055;
    this.belly.scale.set(1 + this.bellyOffset * 0.018, 1 - this.bellyOffset * 0.008, 1 + this.bellyOffset * 0.012);

    this.sync();
  }

  sync() {
    if (!this.body || !this.physicsWorld) return;
    this.mesh.position.set(this.body.position.x, this.body.position.y - 0.72, this.body.position.z);
    this.mesh.quaternion.set(this.body.quaternion.x, this.body.quaternion.y, this.body.quaternion.z, this.body.quaternion.w);
  }

  reset() {
    if (this.body) {
      this.body.position.copy(this.startPosition);
      this.body.velocity.setZero();
      this.body.angularVelocity.setZero();
      this.body.quaternion.set(0, 0, 0, 1);
      this.body.wakeUp();
    }
    this.setExpression("normal");
    this.setAnimation("idle");
  }
}
