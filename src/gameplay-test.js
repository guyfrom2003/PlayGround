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

// Polished, genuinely curved wooden Y-frame.
const woodMain = woodMat("#9a5a32");
const woodDark = woodMat("#58301f");
const woodLight = woodMat("#b8733e");
const handle = new THREE.Mesh(new THREE.CapsuleGeometry(.24, 1.25, 8, 16), woodMain);
handle.position.set(0, .72, 0); handle.castShadow = true; handle.receiveShadow = true; slingshot.add(handle);
const grip = new THREE.Mesh(new THREE.CapsuleGeometry(.265, 1.05, 8, 16), woodDark);
grip.position.set(0, .72, 0); grip.castShadow = true; slingshot.add(grip);

function curvedArm(side) {
  const points = [];
  for (let i=0;i<=12;i++) {
    const t=i/12;
    points.push(new THREE.Vector3(side*(.18+t*.55), .18+t*2.55+t*t*.48, 0));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(curve,32,.19,12,false), woodMain);
  arm.castShadow=true; arm.receiveShadow=true; slingshot.add(arm);
  const fork = new THREE.Mesh(new THREE.SphereGeometry(.28,20,12), woodLight);
  fork.scale.set(.82,.70,1); fork.position.copy(points.at(-1)); fork.castShadow=true; slingshot.add(fork);
  const notch = new THREE.Mesh(new THREE.TorusGeometry(.205,.035,8,18), woodDark);
  notch.position.copy(points.at(-1)); notch.rotation.x=Math.PI/2; notch.castShadow=true; slingshot.add(notch);
}
curvedArm(-1); curvedArm(1);

const base = new THREE.Mesh(new THREE.BoxGeometry(1.55,.28,1.15), woodDark);
base.position.set(0,.16,0); base.castShadow=true; base.receiveShadow=true; slingshot.add(base);

const anchorL = new THREE.Vector3(-.73,3.15,.08).add(slingshot.position);
const anchorR = new THREE.Vector3(.73,3.15,.08).add(slingshot.position);
const pouch = new THREE.Mesh(new THREE.SphereGeometry(.48,24,16), new THREE.MeshStandardMaterial({color:"#3a2017",roughness:.78,metalness:.02}));
pouch.scale.set(1,.28,.70); pouch.position.set(-5.7,3.02,0); pouch.castShadow=true; scene.add(pouch);

const bandMat = new THREE.MeshStandardMaterial({color:"#d48a4a",roughness:.38,metalness:.03});
const bandL = new THREE.Mesh(new THREE.CylinderGeometry(.055,.045,1,10,1,false),bandMat);
const bandR = bandL.clone();
for (const band of [bandL,bandR]) { band.castShadow=true; band.receiveShadow=true; scene.add(band); }

const charlie = new Charlie(physics, { visualScale: .36, physicsEnabled: true });
scene.add(charlie.mesh);
charlie.body.type = CANNON.Body.KINEMATIC;
charlie.body.updateMassProperties(); charlie.body.sleep();
charlie.mesh.position.set(-5.7,2.53,0);

// Dedicated, generous interaction target. It follows Charlie visually but is not
// part of the Cannon-es body and is invisible in normal gameplay.
const hitbox = new THREE.Mesh(
  new THREE.CapsuleGeometry(.72, 1.55, 8, 16),
  new THREE.MeshBasicMaterial({ color: "#ff00aa", transparent: true, opacity: .22, depthTest: true })
);
hitbox.name = "CharlieInteractionHitbox";
hitbox.visible = false;
hitbox.userData.interactionHitbox = true;
scene.add(hitbox);

const debugMarker = new THREE.Mesh(
  new THREE.SphereGeometry(.09,10,8),
  new THREE.MeshBasicMaterial({color:"#00ffcc",depthTest:false})
);
debugMarker.visible=false;
debugMarker.renderOrder=1000;
scene.add(debugMarker);

const MAX_PULL=3, MAX_LAUNCH=25;
const origin=new THREE.Vector3(-5.7,3.02,0);
let state="READY", aiming=false, shotCount=0, impactCooldown=0;
let settledSeconds=0, landed=false;
let currentPoint=origin.clone(), pull=0;

const dotGeometry=new THREE.SphereGeometry(.055,8,6);
const dots=[];
for(let i=0;i<30;i++){const dot=new THREE.Mesh(dotGeometry,new THREE.MeshBasicMaterial({color:i%3===0?"#f7df9b":"#d99a58",transparent:true,opacity:.9-i*.012}));dot.visible=false;scene.add(dot);dots.push(dot);}

const raycaster=new THREE.Raycaster(); raycaster.params.Mesh.threshold=.05; const dragOffset=new THREE.Vector3();
const aimingPlane=new THREE.Plane(new THREE.Vector3(0,0,1),0);
const ndc=new THREE.Vector2();
const pointerDebug={clientX:0,clientY:0,ndcX:0,ndcY:0,world:null,intersection:null,selected:false,inside:false};
function mousePoint(event){
  const rect=mount.getBoundingClientRect();
  ndc.set(((event.clientX-rect.left)/Math.max(1,rect.width))*2-1,-((event.clientY-rect.top)/Math.max(1,rect.height))*2+1);
  raycaster.setFromCamera(ndc,camera);
  pointerDebug.clientX=event.clientX; pointerDebug.clientY=event.clientY;
  pointerDebug.ndcX=ndc.x; pointerDebug.ndcY=ndc.y;
  const point=new THREE.Vector3();
  const hit=raycaster.ray.intersectPlane(aimingPlane,point);
  if(hit){pointerDebug.world=point.clone();}
  return hit?point:null;
}
function syncHitbox(){
  // Charlie's visual root is 2.53 + the scaled rig; the capsule covers the
  // visible torso and belly while remaining separate from physics/collision.
  hitbox.position.set(charlie.mesh.position.x,charlie.mesh.position.y+.72,charlie.mesh.position.z);
  hitbox.scale.set(1,1,1);
  hitbox.visible=Boolean(window.__GAMEPLAY_DEBUG_VISIBLE__);
  debugMarker.position.copy(currentPoint);
  debugMarker.visible=Boolean(window.__GAMEPLAY_DEBUG_VISIBLE__);
}
function syncKinematic(position){charlie.body.position.set(position.x,position.y-.72,position.z);charlie.body.velocity.setZero();charlie.body.angularVelocity.setZero();charlie.body.wakeUp();charlie.sync();}
function setState(next){state=next;document.querySelector("#gameplay-state").textContent=next;}
function setPower(v){document.querySelector("#power-fill").style.width=`${Math.round(v*100)}%`;}

mount.addEventListener("pointerdown",event=>{
  if(state!=="READY"&&state!=="AIMING")return;
  if(event.target.closest?.("button,a,header,.gameplay-status,.gameplay-instruction"))return;
  event.preventDefault();
  const rect=mount.getBoundingClientRect(); ndc.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
  raycaster.setFromCamera(ndc,camera);
  const hits=raycaster.intersectObject(hitbox,false);
  pointerDebug.clientX=event.clientX;pointerDebug.clientY=event.clientY;pointerDebug.ndcX=ndc.x;pointerDebug.ndcY=ndc.y;
  pointerDebug.intersection=hits[0]?.point?.clone()||null;pointerDebug.selected=hits.length>0;
  if(!hits.length)return;
  dragOffset.copy(hits[0].point).sub(charlie.mesh.position);
  aiming=true; setState("AIMING"); charlie.setExpression("nervous"); charlie.setAnimation("idle");
  try { mount.setPointerCapture(event.pointerId); } catch (_) {}
});
mount.addEventListener("pointercancel",event=>{ if(aiming) reset(false); pointerDebug.selected=false; try{if(mount.hasPointerCapture?.(event.pointerId))mount.releasePointerCapture(event.pointerId);}catch(_){} });
mount.addEventListener("pointerleave",event=>{ if(aiming && !mount.hasPointerCapture?.(event.pointerId)) reset(false); });
mount.addEventListener("pointermove",event=>{
  if(!aiming)return;
  const point=mousePoint(event); if(!point)return;
  let delta=point.clone().sub(dragOffset).sub(origin);
  const projected=delta.clone(); projected.z=0;
  // Clamp in a full world-space capsule; allow vertical and backward aim.
  if(projected.length()>MAX_PULL) projected.multiplyScalar(MAX_PULL/projected.length());
  currentPoint.copy(origin).add(projected);
  pull=Math.min(projected.length()/MAX_PULL,1);
  syncKinematic(currentPoint);
  setPower(pull);
  updateBands(); updateTrajectory();
});
mount.addEventListener("pointerup",event=>{
  try { if(mount.hasPointerCapture?.(event.pointerId)) mount.releasePointerCapture(event.pointerId); } catch (_) {}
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
  function tube(a,b,mesh){
    const direction=b.clone().sub(a), distance=direction.length();
    mesh.position.copy(a).add(b).multiplyScalar(.5);
    mesh.scale.set(1,distance,1);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
  }
  tube(anchorL,currentPoint,bandL);
  tube(anchorR,currentPoint,bandR);
  pouch.position.copy(currentPoint);
  const tension=.68+pull*.55;
  bandL.scale.z=tension; bandR.scale.z=tension;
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

// Global missed-pointer-up recovery: stage capture normally handles this, but
// a window-level fallback prevents permanent AIMING after lost pointer capture.
window.addEventListener("pointerup",event=>{
  if(!aiming)return;
  try{if(mount.hasPointerCapture?.(event.pointerId))return;}catch(_){}
  // If pointer capture was lost, finish the current aim safely instead of
  // allowing it to remain stuck.
  aiming=false;
  if(pull<.08){reset(false);return;}
  const delta=origin.clone().sub(currentPoint);
  if(delta.lengthSq()<.01){reset(false);return;}
  const launch=delta.normalize().multiplyScalar(MAX_LAUNCH*Math.pow(pull,1.05));
  charlie.body.type=CANNON.Body.DYNAMIC;charlie.body.updateMassProperties();
  charlie.body.velocity.set(launch.x,launch.y,0);charlie.body.angularVelocity.set(.2,-.4,1);
  charlie.body.wakeUp();charlie.setAnimation("falling");shotCount++;
  document.querySelector("#shot-count").textContent=String(shotCount).padStart(2,"0");
  setState("LAUNCHED");
});

let previousVelocity=new CANNON.Vec3();
charlie.body.addEventListener("collide",event=>{
  if(state!=="LAUNCHED"&&state!=="IN_FLIGHT"&&state!=="IMPACT"&&state!=="LANDING")return;
  const speed=Math.abs(charlie.body.velocity.y);
  if(speed>1.1){
    landed=true;
    setState("IMPACT");
    charlie.setExpression("shocked");charlie.setAnimation("landing");charlie.triggerLanding();impactCooldown=.45;settledSeconds=0;
  }
});

// SceneManager has no clock; use a local clock.
const clock=new THREE.Clock();
function frame(){requestAnimationFrame(frame);const delta=Math.min(clock.getDelta(),.05);physics.step(delta);charlie.update(delta,performance.now()*.001);syncHitbox();syncCamera(delta);updateState();sceneManager.render();}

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

    const onGround=height<.72;
    const isContact=onGround;
    const isResting=isContact && speed<.32 && angularSpeed<.42 && charlie.body.velocity.y<.20;

    if(isResting){
      if(charlie.body.sleepState===CANNON.Body.SLEEPING){ settledSeconds+=.016; }
      else settledSeconds+=.016;
      charlie.body.linearDamping=.28;
      charlie.body.angularDamping=.72;
      if(settledSeconds>=.85){
        charlie.body.sleep();
        setState("SETTLED");
        charlie.setAnimation("disappointed");
        charlie.setExpression("sad");
        document.querySelector("#gameplay-instruction").textContent="CHARLIE LANDED — PRESS RESET TO PLAY AGAIN";
      }
    }else{
      settledSeconds=Math.max(0,settledSeconds-.10);
      if(landed && charlie.body.position.y<.90){
        charlie.body.linearDamping=.10;
        charlie.body.angularDamping=.24;
      }
    }

    if(state=== "IMPACT" && impactCooldown<=0 && !isResting)setState("LANDING");
  }
}

charlie.sync();resetBands();setState("READY");reset(false);

window.__GAMEPLAY_DEBUG_VISIBLE__=false;
window.__GAMEPLAY_TEST__={
  get state(){return state},get shotCount(){return shotCount},get pullDistance(){return pull*MAX_PULL},get maxPull(){return MAX_PULL},get maxLaunch(){return MAX_LAUNCH},
  get position(){return {x:charlie.body.position.x,y:charlie.body.position.y,z:charlie.body.position.z}},get velocity(){return {x:charlie.body.velocity.x,y:charlie.body.velocity.y,z:charlie.body.velocity.z}},
  get angularVelocity(){return {x:charlie.body.angularVelocity.x,y:charlie.body.angularVelocity.y,z:charlie.body.angularVelocity.z}},get settledSeconds(){return settledSeconds},get sleeping(){return charlie.body.sleepState===CANNON.Body.SLEEPING},get onGround(){return charlie.body.position.y<.72},
  get debug(){return {pointer:pointerDebug,aiming,hitbox:{position:{x:hitbox.position.x,y:hitbox.position.y,z:hitbox.position.z}},intersection:pointerDebug.intersection,worldAim:pointerDebug.world?{x:pointerDebug.world.x,y:pointerDebug.world.y,z:pointerDebug.world.z}:null,anchor:{x:anchorL.x,y:anchorL.y,z:anchorL.z},projectile:{x:currentPoint.x,y:currentPoint.y,z:currentPoint.z},state}},
  setDebug:(visible=true)=>{window.__GAMEPLAY_DEBUG_VISIBLE__=Boolean(visible);hitbox.visible=Boolean(visible);debugMarker.visible=Boolean(visible);},
  reset:()=>reset(),launchForTest:(power=.75)=>{const p=MAX_PULL*power;currentPoint.copy(origin).add(new THREE.Vector3(-p,1.1*power,0));pull=power;syncKinematic(currentPoint);updateBands();const delta=origin.clone().sub(currentPoint);const launch=delta.normalize().multiplyScalar(MAX_LAUNCH*power);charlie.body.type=CANNON.Body.DYNAMIC;charlie.body.updateMassProperties();charlie.body.velocity.set(launch.x,launch.y,0);charlie.body.angularVelocity.set(.2,-.4,1.0);charlie.body.wakeUp();charlie.setAnimation("falling");shotCount++;document.querySelector("#shot-count").textContent=String(shotCount).padStart(2,"0");setState("LAUNCHED");}
};
frame();
