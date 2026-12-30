import * as THREE from "three";
import * as CANNON from "cannon-es";

export class LevelManager {
  constructor(scene, physicsWorld) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.bodies = [];
  }

  addGround() {
    const groundBody = new CANNON.Body({
      mass: 0,
      material: this.physicsWorld.materials.ground,
      shape: new CANNON.Box(new CANNON.Vec3(18, 0.28, 5)),
    });
    groundBody.position.set(0, -0.28, 0);
    this.physicsWorld.addBody(groundBody);

    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(36, 0.56, 10),
      new THREE.MeshStandardMaterial({ color: "#a56a3b", roughness: 0.72, metalness: 0.02 }),
    );
    ground.position.set(0, -0.28, 0);
    ground.receiveShadow = true;
    this.scene.add(ground);

    for (let index = -8; index <= 8; index += 2) {
      const tile = new THREE.Mesh(
        new THREE.BoxGeometry(1.82, 0.04, 9.8),
        new THREE.MeshStandardMaterial({ color: index % 4 === 0 ? "#c89457" : "#946039", roughness: 0.9 }),
      );
      tile.position.set(index, 0.02, 0);
      tile.receiveShadow = true;
      this.scene.add(tile);
    }
  }

  addSlingShot() {
    const group = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: "#d09a50", roughness: 0.5 });
    const darkWood = new THREE.MeshStandardMaterial({ color: "#5b351f", roughness: 0.64 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 1.25), darkWood);
    base.position.y = 0.12;
    base.castShadow = true;
    group.add(base);

    for (const x of [-0.78, 0.78]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.5, 12), wood);
      arm.position.set(x, 1.36, 0);
      arm.rotation.z = x < 0 ? -0.16 : 0.16;
      arm.castShadow = true;
      group.add(arm);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), darkWood);
      cap.position.set(x * 1.18, 2.52, 0);
      cap.castShadow = true;
      group.add(cap);
    }

    const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 12), darkWood);
    pouch.scale.set(1, 0.22, 0.75);
    pouch.position.set(0, 1.9, 0);
    pouch.castShadow = true;
    group.add(pouch);

    group.position.set(-5.7, 0.02, 0);
    this.scene.add(group);
  }

  addBox(position, size = [1, 1, 1], color = "#b66b38") {
    const [width, height, depth] = size;
    const body = new CANNON.Body({
      mass: 1.4,
      material: this.physicsWorld.materials.prop,
      shape: new CANNON.Box(new CANNON.Vec3(width / 2, height / 2, depth / 2)),
      linearDamping: 0.08,
      angularDamping: 0.16,
      allowSleep: true,
      sleepSpeedLimit: 0.08,
      sleepTimeLimit: 1.4,
    });
    body.position.set(position.x, position.y, position.z);
    this.physicsWorld.addBody(body);

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.03 }),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.bodies.push({ body, mesh });
  }

  build() {
    this.addGround();
    this.addSlingShot();

    this.addBox({ x: 4.1, y: 0.75, z: 0 }, [1.5, 1.5, 1.5], "#8a4a2a");
    this.addBox({ x: 6.2, y: 0.55, z: 0.15 }, [1.1, 1.1, 1.1], "#c58a43");
    this.addBox({ x: 5.15, y: 2.15, z: 0 }, [2.4, 0.42, 1.35], "#d6a458");
    this.addBox({ x: 5.15, y: 3.0, z: 0 }, [0.72, 1.25, 0.72], "#72402a");
  }

  sync() {
    for (const item of this.bodies) {
      item.mesh.position.set(item.body.position.x, item.body.position.y, item.body.position.z);
      item.mesh.quaternion.set(item.body.quaternion.x, item.body.quaternion.y, item.body.quaternion.z, item.body.quaternion.w);
    }
  }
}
