import * as THREE from "three";

export class SceneManager {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#28170f");
    this.scene.fog = new THREE.Fog("#28170f", 22, 58);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.domElement.setAttribute("aria-label", "Chocolate Rush 3D physics test field");
    container.append(this.renderer.domElement);

    this.addLighting();
    this.addBackdrop();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
  }

  addLighting() {
    this.scene.add(new THREE.HemisphereLight("#ffe8be", "#3a2015", 2.05));

    const key = new THREE.DirectionalLight("#fff1d5", 3.5);
    key.position.set(-5, 12, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -18;
    key.shadow.camera.right = 18;
    key.shadow.camera.top = 14;
    key.shadow.camera.bottom = -8;
    key.shadow.bias = -0.0002;
    key.shadow.normalBias = 0.035;
    key.shadow.radius = 5;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight("#d98750", 1.15);
    fill.position.set(8, 5, -4);
    this.scene.add(fill);
  }

  addBackdrop() {
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 40),
      new THREE.MeshStandardMaterial({ color: "#49271a", roughness: 1, metalness: 0 }),
    );
    wall.position.set(0, 9, -8);
    this.scene.add(wall);

    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 48),
      new THREE.MeshBasicMaterial({ color: "#bb6b36", transparent: true, opacity: 0.22, depthWrite: false }),
    );
    sunDisc.position.set(6.8, 7.5, -7.8);
    this.scene.add(sunDisc);

    const distantFactory = new THREE.Group();
    const buildingMaterial = new THREE.MeshStandardMaterial({ color: "#623522", roughness: 0.93 });
    const towerMaterial = new THREE.MeshStandardMaterial({ color: "#754128", roughness: 0.88 });
    for (let index = 0; index < 11; index += 1) {
      const width = 1.3 + (index % 3) * 0.45;
      const height = 2.3 + ((index * 7) % 5) * 0.58;
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, 0.7),
        index % 3 === 0 ? towerMaterial : buildingMaterial,
      );
      building.position.set(-10 + index * 2.1, height / 2 - 0.25, -6.4);
      distantFactory.add(building);
      if (index % 3 === 0) {
        const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 1.2, 8), towerMaterial);
        chimney.position.set(building.position.x + width * 0.25, height + 0.35, -6.4);
        distantFactory.add(chimney);
      }
    }
    this.scene.add(distantFactory);

    const hillMaterial = new THREE.MeshStandardMaterial({ color: "#392018", roughness: 1 });
    for (let index = 0; index < 5; index += 1) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(4.8, 24, 16), hillMaterial);
      hill.scale.set(1.5, 0.42 + (index % 2) * 0.12, 0.3);
      hill.position.set(-11 + index * 5.8, -0.2, -4.8);
      this.scene.add(hill);
    }
  }

  resize() {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height, false);
    if (this.camera) {
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
    }
  }

  attachCamera(camera) {
    this.camera = camera;
    this.resize();
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.resizeObserver.disconnect();
    this.renderer.dispose();
  }
}
