import "./styles.css";
import { PhysicsWorld } from "./physics/PhysicsWorld.js";
import { SceneManager } from "./rendering/SceneManager.js";
import { SideCamera } from "./camera/SideCamera.js";
import { Charlie } from "./characters/Charlie.js";
import { InputManager } from "./input/InputManager.js";
import { GameState } from "./gameplay/GameState.js";
import { LevelManager } from "./levels/LevelManager.js";
import { UIManager } from "./ui/UIManager.js";

const app = document.querySelector("#app");
const physics = new PhysicsWorld();
const sceneManager = new SceneManager(app);
const sideCamera = new SideCamera();
sceneManager.attachCamera(sideCamera.camera);

const level = new LevelManager(sceneManager.scene, physics);
level.build();

const charlie = new Charlie(physics);
sceneManager.scene.add(charlie.mesh);
const input = new InputManager(sceneManager.renderer.domElement);
const gameState = new GameState();
const ui = new UIManager(app);

ui.onReset(() => {
  charlie.reset();
  gameState.reset();
  ui.setStatus("Pull Charlie back and release");
});

let previousTime = performance.now();
let elapsed = 0;

function animate(now) {
  const frameDelta = (now - previousTime) / 1000;
  previousTime = now;
  elapsed += frameDelta;

  const launch = input.consumeLaunch();
  if (launch) {
    const power = Math.min(Math.hypot(launch.x, launch.y), 13);
    if (power > 0.15) {
      charlie.launch({ x: Math.min(launch.x, 12), y: Math.min(launch.y, 10) });
      gameState.launch();
      ui.setStatus(`Charlie launched · ${gameState.launchCount} shot${gameState.launchCount === 1 ? "" : "s"}`);
    }
  }

  physics.step(frameDelta);
  charlie.update(frameDelta);
  level.sync();
  sideCamera.update(charlie.mesh.position);
  gameState.update(charlie);
  if (gameState.phase === "settled") {
    ui.setStatus("Charlie settled · Reset for another shot");
  }

  sceneManager.render();
  window.__CHOCOLATE_RUSH__ = {
    physics: {
      fixedTimeStep: physics.fixedTimeStep,
      bodies: physics.world.bodies.length,
      gravity: physics.world.gravity.y,
      elapsed,
    },
    charlie: {
      position: { x: charlie.body.position.x, y: charlie.body.position.y, z: charlie.body.position.z },
      velocity: { x: charlie.body.velocity.x, y: charlie.body.velocity.y, z: charlie.body.velocity.z },
      sleeping: charlie.body.sleepState,
    },
    phase: gameState.phase,
  };
  requestAnimationFrame(animate);
}

charlie.sync();
requestAnimationFrame(animate);
