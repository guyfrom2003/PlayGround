import * as THREE from "three";
import * as CANNON from "cannon-es";

export class Charlie {
  constructor(physicsWorld) {
    this.startPosition = new CANNON.Vec3(-5.7, 3.25, 0);
    this.body = new CANNON.Body({
      mass: 1.25,
      material: physicsWorld.materials.character,
      shape: new CANNON.Sphere(0.62),
      linearDamping: 0.12,
      angularDamping: 0.18,
      allowSleep: true,
      sleepSpeedLimit: 0.12,
      sleepTimeLimit: 1.2,
    });
    this.body.position.copy(this.startPosition);
    this.body.collisionFilterGroup = 1;
    this.body.collisionFilterMask = -1;
    physicsWorld.addBody(this.body);

    this.mesh = new THREE.Group();
    const cocoa = new THREE.MeshStandardMaterial({ color: "#6b3821", roughness: 0.48, metalness: 0.04 });
    const cream = new THREE.MeshStandardMaterial({ color: "#f2cf91", roughness: 0.7 });
    const gold = new THREE.MeshStandardMaterial({ color: "#b98a32", roughness: 0.35, metalness: 0.55 });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 24), cocoa);
    head.castShadow = head.receiveShadow = true;
    this.mesh.add(head);

    const eyeGeometry = new THREE.SphereGeometry(0.095, 16, 10);
    for (const x of [-0.22, 0.22]) {
      const eye = new THREE.Mesh(eyeGeometry, cream);
      eye.position.set(x, 0.12, 0.55);
      eye.castShadow = true;
      this.mesh.add(eye);
    }

    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.42, 20), gold);
    hat.position.set(0, 0.66, 0);
    hat.castShadow = true;
    this.mesh.add(hat);

    const cape = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.85, 24), cream);
    cape.position.set(0, -0.48, -0.08);
    cape.rotation.x = 0.12;
    cape.castShadow = true;
    this.mesh.add(cape);
  }

  reset() {
    this.body.position.copy(this.startPosition);
    this.body.velocity.setZero();
    this.body.angularVelocity.setZero();
    this.body.quaternion.set(0, 0, 0, 1);
    this.body.wakeUp();
  }

  launch(direction) {
    this.body.wakeUp();
    this.body.velocity.set(direction.x, direction.y, 0);
    this.body.angularVelocity.set(0, 0, direction.x * 1.6);
  }

  sync() {
    this.mesh.position.set(this.body.position.x, this.body.position.y, this.body.position.z);
    this.mesh.quaternion.set(this.body.quaternion.x, this.body.quaternion.y, this.body.quaternion.z, this.body.quaternion.w);
  }
}
