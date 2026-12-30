import * as THREE from "three";

export class SideCamera {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    this.camera.position.set(0, 7.2, 20);
    this.camera.lookAt(1.5, 3.1, 0);
  }

  update(projectilePosition) {
    const desiredX = THREE.MathUtils.clamp(projectilePosition.x * 0.32, -1.5, 3.2);
    this.camera.position.x += (desiredX - this.camera.position.x) * 0.018;
    this.camera.lookAt(1.5 + desiredX * 0.25, 3.1, 0);
  }
}
