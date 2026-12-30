import * as THREE from "three";
import * as CANNON from "cannon-es";
import { Charlie } from "./characters/Charlie.js";
import { PhysicsWorld } from "./physics/PhysicsWorld.js";
import { SceneManager } from "./rendering/SceneManager.js";
import "./gameplay-test.css";

const mount = document.querySelector("#gameplay-stage");
const sceneManager = new SceneManager(mount);
const scene = sceneManager.scene;
const physics = new PhysicsWorld();
physics.world.gravity.set(0, -9.82, 0);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(2, 5.8, 18);
camera.lookAt(0, 2, 0);
sceneManager.attachCamera(camera);

const ground = new THREE.Mesh(new THREE.BoxGeometry(42, 0.45, 10), new THREE.MeshStandardMaterial({ color: "#6d3d26", roughness: 0.88 }));
ground.position.set(9, -0.48, 0);
ground.receiveShadow = true;
scene.add(ground);
const groundBody = new CANNON.Body({ mass: 0, material: physics.materials.ground, shape: new CANNON.Box(new CANNON.Vec3(21, 0.225, 5)) });
groundBody.position.set(9, -0.48, 0);
physics.addBody(groundBody);

const back = new THREE.Mesh(new THREE.PlaneGeometry(42, 12), new THREE.MeshStandardMaterial({ color: "#3e2117", roughness: 1 }));
back.position.set(9, 5.5, -5.2);
scene.add(back);

function woodMat(color = "#8a4d2d") { return new THREE.MeshStandardMaterial({ color, roughness: .62 }); }
const cratePositions = [7.4, 10.0, 12.6];
const crateGeometry = new THREE.BoxGeometry(1.25, 1.25, 1.25);
for (let i = 0; i < cratePositions.length; i++) {
  const x = cratePositions[i], y = 0.40;
  const box = new THREE.Mesh(crateGeometry, woodMat(i === 1 ? "#9a5a35" : "#79502f"));
  box.position.set(x, y, i === 1 ? 1.1 : -0.15); box.castShadow = true; box.receiveShadow = true; scene.add(box);
  const body = new CANNON.Body({ mass: i === 1 ? 2 : 1.4, material: physics.materials.prop, shape: new CANNON.Box(new CANNON.Vec3(.625,.625,.625)), linearDamping:.15, angularDamping:.25 });
  body.position.set(box.position.x, box.position.y, box.position.z); physics.addBody(body);
}

for (const x of [4.8, 15.6]) {
  const obstacle = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.7, 1.0), woodMat("#6f4228"));
  obstacle.position.set(x, .63, 0); obstacle.castShadow = true; scene.add(obstacle);
  const body = new CANNON.Body({ mass: 2.5, material: physics.materials.prop, shape: new CANNON.Box(new CANNON.Vec3(.5,.85,.5)) });
  body.position.set(x,.63,0); physics.addBody(body);
}

const slingshot = new THREE.Group(); slingshot.position.set(-5.7, 0, 0); scene.add(slingshot);
const forkL = new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,3.2,10), woodMat("#9a5a32"));
forkL.position.set(-.55,1.55,.0); forkL.rotation.z=-.12; forkL.castShadow=true; slingshot.add(forkL);
const forkR = forkL.clone(); forkR.position.x=.55; forkR.rotation.z=.12; slingshot.add(forkR);
const base = new THREE.Mesh(new THREE.BoxGeometry(1.5,.25,1.0), woodMat("#704126")); base.position.y=.18; base.castShadow=true; slingshot.add(base);

const anchorL = new THREE.Vector3(-.67,3.05,0), anchorR=new THREE.Vector3(.67,3.05,0);
const pouch = new THREE.Mesh(new THREE.SphereGeometry(.48,20,12), new THREE.MeshStandardMaterial({color:"#4a3024",roughness:.75}));
pouch.scale.set(1,.28,.7); pouch.position.set(0,2.95,0); scene.add(pouch);

const bandMat = new THREE.MeshStandardMaterial({color:"#c47a41",roughness:.42});
const bandL = new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,1,8),bandMat);
const bandR = bandL.clone(); scene.add(bandL,bandR);

const charlie = new Charlie(physics, { visualScale: .36, physicsEnabled: true });
scene.add(charlie.mesh);
charlie.body.type = CANNON.Body.KINEMATIC;
charlie.body.updateMassProperties(); charlie.body.sleep();
charlie.mesh.position.set(-5.7,2.53,0);

const MAX_PULL=3, MAX_LAUNCH=25;
const origin=new THREE.Vector3(-5.7,3.02,0);
let state="READY", aiming=false, shotCount=0, impactCooldown=0;
let settledSeconds=0, landed=false;
let currentPoint=origin.clone(), pull=0;

const dotGeometry=new THREE.SphereGeometry(.055,8,6);
const dots=[];
for(let i=0;i<30;i++){const dot=new THREE.Mesh(dotGeometry,new THREE.MeshBasicMaterial({color:i%3===0?"#f7df9b":"#d99a58",transparent:true,opacity:.9-i*.012}));dot.visible=false;scene.add(dot);dots.push(dot);}

const raycaster=new THREE.Raycaster();
const aimingPlane=new THREE.Plane(new THREE.Vector3(0,0,1),0);
const ndc=new THREE.Vector2();
function mousePoint(event){const rect=mount.getBoundingClientRect();ndc.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(ndc,camera);const point=new THREE.Vector3();return raycaster.ray.intersectPlane(aimingPlane,point)?point:null;}
function syncKinematic(position){charlie.body.position.set(position.x,position.y-.72,position.z);charlie.body.velocity.setZero();charlie.body.angularVelocity.setZero();charlie.body.wakeUp();charlie.sync();}
function setState(next){state=next;document.querySelector("#gameplay-state").textContent=next;}
function setPower(v){document.querySelector("#power-fill").style.width=`${Math.round(v*100)}%`;}

mount.addEventListener("pointerdown",event=>{
  if(state!=="READY"&&state!=="AIMING")return;
  const point=mousePoint(event); if(!point)return;
  const p=charlie.mesh.position.clone(); p.y+=.72;
  if(point.distanceTo(p)>1.35)return;
  aiming=true; setState("AIMING"); charlie.setExpression("nervous"); mount.setPointerCapture(event.pointerId);
});
mount.addEventListener("pointermove",event=>{
  if(!aiming)return;
  const point=mousePoint(event); if(!point)return;
  let delta=point.clone().sub(origin);
  const backward=new THREE.Vector3(-1,0,0), projected=delta.clone();
  projected.z=0;
  // Clamp in a full world-space capsule; allow vertical and backward aim.
  if(projected.length()>MAX_PULL) projected.multiplyScalar(MAX_PULL/projected.length());
  currentPoint.copy(origin).add(projected);
  pull=Math.min(projected.length()/MAX_PULL,1);
  syncKinematic(currentPoint);
  setPower(pull);
  updateBands(); updateTrajectory();
});
mount.addEventListener("pointerup",()=>{
  if(!aiming)return; aiming=false;
  if(pull<.08){reset(false);return;}
  const delta=origin.clone().sub(currentPoint);
  if(delta.lengthSq()<.01){reset(false);return;}
  const launch=delta.normalize().multiplyScalar(MAX_LAUNCH*Math.pow(pull,1.05));
  charlie.body.type=CANNON.Body.DYNAMIC; charlie.body.updateMassProperties();
  charlie.body.velocity.set(launch.x,launch.y,0);
  charlie.body.angularVelocity.set(0,0,(Math.random()-.5)*3.5); charlie.body.wakeUp();
  charlie.setExpression("normal"); charlie.setAnimation("falling");
  shotCount++; document.querySelector("#shot-count").textContent=String(shotCount).padStart(2,"0");
  dots.forEach(d=>d.visible=false); setPower(0); setState("LAUNCHED");
  document.querySelector("#gameplay-instruction").textContent="CHARLIE IS AIRBORNE";
});

function updateBands(){
  function tube(a,b,tube){const mid=a.clone().add(b).multiplyScalar(.5);tube.position.copy(mid);tube.scale.set(1,b.distanceTo(a),1);tube.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());}
  tube(new THREE.Vector3(-.67,3.05,.12).add(slingshot.position),currentPoint.clone(),bandL);
  tube(new THREE.Vector3(.67,3.05,.12).add(slingshot.position),currentPoint.clone(),bandR);
  pouch.position.copy(currentPoint);
}
function resetBands(){pouch.position.copy(origin);updateBands();}

function updateTrajectory(){
  const delta=origin.clone().sub(currentPoint); if(delta.length()<.01)return;
  const velocity=delta.normalize().multiplyScalar(MAX_LAUNCH*Math.pow(pull,1.05));
  const position=origin.clone(); position.y-=.72;
  for(let i=0;i<dots.length;i++){
    const t=i*.16;
    dots[i].position.set(position.x+velocity.x*t,position.y+velocity.y*t-4.91*t*t,position.z);
    dots[i].visible=true;
  }
}

function reset(restoreInstruction=true){
  setState("RESETTING"); aiming=false;
  charlie.body.type=CANNON.Body.DYNAMIC; charlie.body.updateMassProperties();
  charlie.reset(); charlie.body.position.copy(charlie.startPosition); charlie.body.velocity.setZero();charlie.body.angularVelocity.setZero();charlie.body.quaternion.set(0,0,0,1);charlie.body.linearDamping=.12;charlie.body.angularDamping=.18;charlie.body.wakeUp();
  charlie.body.type=CANNON.Body.KINEMATIC;charlie.body.updateMassProperties();charlie.body.sleep();
  charlie.setExpression("normal");charlie.setAnimation("idle");
  currentPoint.copy(origin);pull=0;pouch.position.copy(origin);resetBands();dots.forEach(d=>d.visible=false);setPower(0);
  camera.position.set(2,5.8,18);camera.lookAt(0,2,0);impactCooldown=0;settledSeconds=0;landed=false;
  if(restoreInstruction) document.querySelector("#gameplay-instruction").textContent="DRAG CHARLIE BACKWARDS TO LAUNCH";
  setState("READY");
}
document.querySelector("#reset-gameplay").addEventListener("click",()=>reset());

let previousVelocity=new CANNON.Vec3();
charlie.body.addEventListener("collide",event=>{
  if(state!=="LAUNCHED"&&state!=="IN_FLIGHT"&&state!=="IMPACT"&&state!=="LANDING")return;
  const speed=Math.abs(charlie.body.velocity.y);
  if(speed>1.5){
    landed=true;
    setState("IMPACT");
    charlie.setExpression("shocked");charlie.setAnimation("landing");charlie.triggerLanding();impactCooldown=.45;settledSeconds=0;
  }
});

// SceneManager has no clock; use a local clock.
const clock=new THREE.Clock();
function frame(){requestAnimationFrame(frame);const delta=Math.min(clock.getDelta(),.05);physics.step(delta);charlie.update(delta,performance.now()*.001);syncCamera(delta);updateState();sceneManager.render();}

function syncCamera(delta){
  if(state==="READY"||state==="AIMING"||state==="RESETTING")return;
  const targetX=THREE.MathUtils.clamp(charlie.body.position.x,0,12);
  const desired=new THREE.Vector3(targetX,Math.max(4.8,charlie.body.position.y+.8),18);
  camera.position.lerp(desired,1-Math.pow(.001,delta));camera.lookAt(new THREE.Vector3(targetX,Math.max(1.8,charlie.body.position.y-.2),0));
}
function updateState(){
  if(state=== "LAUNCHED") setState("IN_FLIGHT");
  if(state=== "IN_FLIGHT" || state=== "IMPACT" || state=== "LANDING"){
    const height=charlie.body.position.y;
    const speed=charlie.body.velocity.length();
    const angularSpeed=charlie.body.angularVelocity.length();
    if(impactCooldown>0) impactCooldown-=.016;

    if(landed && height<.82) {
      charlie.body.linearDamping=0.82;
      charlie.body.angularDamping=0.98;
    }

    const onGround=height<.82;
    const isResting=onGround && speed<.85 && angularSpeed<1.15 && Math.abs(charlie.body.velocity.y)<.55;
    if(isResting){
      settledSeconds+=.016;
      if(settledSeconds>.6){
        charlie.body.sleep();
        setState("SETTLED");
        charlie.setAnimation("disappointed");
        charlie.setExpression("sad");
        document.querySelector("#gameplay-instruction").textContent="CHARLIE LANDED — PRESS RESET TO PLAY AGAIN";
      }
    }else{
      settledSeconds=Math.max(0,settledSeconds-.04);
    }

    if(state=== "IMPACT" && impactCooldown<=0 && !isResting)setState("LANDING");
  }
}

charlie.sync();resetBands();setState("READY");reset(false);

window.__GAMEPLAY_TEST__={
  get state(){return state},get shotCount(){return shotCount},get pullDistance(){return pull*MAX_PULL},get maxPull(){return MAX_PULL},get maxLaunch(){return MAX_LAUNCH},
  get position(){return {x:charlie.body.position.x,y:charlie.body.position.y,z:charlie.body.position.z}},get velocity(){return {x:charlie.body.velocity.x,y:charlie.body.velocity.y,z:charlie.body.velocity.z}},
  get angularVelocity(){return {x:charlie.body.angularVelocity.x,y:charlie.body.angularVelocity.y,z:charlie.body.angularVelocity.z}},
  reset:()=>reset(),launchForTest:(power=.75)=>{const p=MAX_PULL*power;currentPoint.copy(origin).add(new THREE.Vector3(-p,1.1*power,0));pull=power;syncKinematic(currentPoint);updateBands();const delta=origin.clone().sub(currentPoint);const launch=delta.normalize().multiplyScalar(MAX_LAUNCH*power);charlie.body.type=CANNON.Body.DYNAMIC;charlie.body.updateMassProperties();charlie.body.velocity.set(launch.x,launch.y,0);charlie.body.angularVelocity.set(.2,-.4,1.0);charlie.body.wakeUp();charlie.setAnimation("falling");shotCount++;document.querySelector("#shot-count").textContent=String(shotCount).padStart(2,"0");setState("LAUNCHED");}
};
frame();
