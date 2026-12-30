import * as CANNON from "cannon-es";

export class PhysicsWorld {
  constructor() {
    this.fixedTimeStep = 1 / 60;
    this.maxSubSteps = 5;
    this.accumulator = 0;
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -9.82, 0),
      allowSleep: true,
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.solver.iterations = 12;
    this.world.defaultContactMaterial.friction = 0.68;
    this.world.defaultContactMaterial.restitution = 0.08;
    this.world.defaultContactMaterial.contactEquationStiffness = 1e7;
    this.world.defaultContactMaterial.contactEquationRelaxation = 4;

    this.materials = {
      ground: new CANNON.Material("toffee-ground"),
      character: new CANNON.Material("charlie"),
      prop: new CANNON.Material("cocoa-prop"),
    };
    this.world.addContactMaterial(new CANNON.ContactMaterial(
      this.materials.ground,
      this.materials.character,
      { friction: 0.72, restitution: 0.06 },
    ));
    this.world.addContactMaterial(new CANNON.ContactMaterial(
      this.materials.ground,
      this.materials.prop,
      { friction: 0.7, restitution: 0.08 },
    ));
    this.world.addContactMaterial(new CANNON.ContactMaterial(
      this.materials.character,
      this.materials.prop,
      { friction: 0.5, restitution: 0.12 },
    ));
  }

  addBody(body) {
    this.world.addBody(body);
    return body;
  }

  removeBody(body) {
    this.world.removeBody(body);
  }

  step(frameDelta) {
    // Bound catch-up time after a tab is suspended so a slow frame cannot spiral.
    this.accumulator += Math.min(Math.max(frameDelta, 0), 0.1);
    let steps = 0;
    while (this.accumulator >= this.fixedTimeStep && steps < this.maxSubSteps) {
      this.world.step(this.fixedTimeStep);
      this.accumulator -= this.fixedTimeStep;
      steps += 1;
    }
    if (steps === this.maxSubSteps && this.accumulator >= this.fixedTimeStep) {
      this.accumulator = 0;
    }
    return this.accumulator / this.fixedTimeStep;
  }
}
