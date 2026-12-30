import test from "node:test";
import assert from "node:assert/strict";
import * as CANNON from "cannon-es";
import { PhysicsWorld } from "../src/physics/PhysicsWorld.js";

test("a body falls, collides with ground, and settles", () => {
  const physics = new PhysicsWorld();
  const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(10, 0.25, 10)) });
  ground.position.set(0, -0.25, 0);
  physics.addBody(ground);
  const ball = new CANNON.Body({ mass: 1, shape: new CANNON.Sphere(0.5) });
  ball.position.set(0, 5, 0);
  physics.addBody(ball);

  const startY = ball.position.y;
  for (let i = 0; i < 60; i += 1) physics.step(1 / 60);
  assert.ok(ball.position.y < startY, "body should fall under gravity");

  for (let i = 0; i < 300; i += 1) physics.step(1 / 60);
  assert.ok(ball.position.y >= 0.2 && ball.position.y < 1.1, "body should remain near ground");
  assert.ok(Math.abs(ball.velocity.y) < 1.2, "body should settle naturally");
});

test("two bodies collide and remain stable", () => {
  const physics = new PhysicsWorld();
  const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(10, 0.25, 10)) });
  ground.position.set(0, -0.25, 0);
  physics.addBody(ground);
  const left = new CANNON.Body({ mass: 1, shape: new CANNON.Sphere(0.5) });
  const right = new CANNON.Body({ mass: 1, shape: new CANNON.Sphere(0.5) });
  left.position.set(-1.2, 1.2, 0);
  right.position.set(1.2, 1.2, 0);
  left.velocity.set(5, 0, 0);
  physics.addBody(left);
  physics.addBody(right);

  for (let i = 0; i < 240; i += 1) physics.step(1 / 60);
  assert.ok(Math.abs(left.position.y) < 4, "left body should stay bounded");
  assert.ok(Math.abs(right.position.y) < 4, "right body should stay bounded");
  assert.ok(Math.abs(left.position.x - right.position.x) < 10, "collision should keep bodies bounded");
});
