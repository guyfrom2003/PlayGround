import * as THREE from 'three';

const app=document.getElementById('app');
app.innerHTML=`<div id="game"></div><div class="hud"><div class="topbar"><div class="brand"><h1>CHOCOLATE<span>RUSH</span></h1></div><div class="stats"><div class="pill"><small>SCORE</small><b id="score">0</b></div><div class="pill"><small>SHOTS</small><b id="shots">3</b></div></div></div><div class="level"><h2 id="levelName">LEVEL 1 · THE BAKERY</h2><div class="progress"><i id="progress"></i></div></div><div class="hint" id="hint">DRAG THE THIEF • AIM • RELEASE</div><div class="actions"><button class="action" id="reset" title="Reset">↻</button><button class="action" id="sound" title="Sound">♪</button></div><div class="toast" id="toast"></div><div class="menu" id="menu"><div class="menu-card"><div class="kicker">THE GREAT CHOCOLATE HEIST</div><h2>CHOCOLATE<br>RUSH</h2><p>Launch the gang, topple the guard depot, and steal the legendary chocolate bar.</p><button class="primary" id="play">BEGIN THE HEIST</button></div></div></div>`;

const scene=new THREE.Scene(); scene.background=new THREE.Color(0x9fb3b6); scene.fog=new THREE.Fog(0x9fb3b6,38,82);
const camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.1,200); camera.position.set(0,7,28);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'}); renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05; document.getElementById('game').appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9efff,0x59402c,2.1));
const sun=new THREE.DirectionalLight(0xfff1d2,4); sun.position.set(-15,25,12); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=20;sun.shadow.camera.bottom=-10; scene.add(sun);

const mat=new THREE.MeshStandardMaterial({color:0xb9a485,roughness:.75});
const ground=new THREE.Mesh(new THREE.BoxGeometry(90,.8,18),mat); ground.position.y=-.7; ground.receiveShadow=true; scene.add(ground);
const road=new THREE.Mesh(new THREE.PlaneGeometry(70,7),new THREE.MeshStandardMaterial({color:0x8c8172,roughness:.9}));road.rotation.x=-Math.PI/2;road.position.set(5,.05,1);road.receiveShadow=true;scene.add(road);

function building(x,z,w,h,d,color){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.72}));m.position.set(x,h/2-.3,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m}
building(-38, -4,14,13,10,0x8f9e9e); building(31,-5,18,15,11,0x7d6f62); building(48,-7,12,11,12,0xa49a86);
for(let i=-28;i<48;i+=5) if(i< -10||i>12){const b=building(i,-10,3.5,5+(i%3)*2,4,i%2?0x9e8e75:0x777f78);b.position.z=-9}

const crates=[], targets=[];
function meshBox(pos,size,color,physical=true){const m=new THREE.Mesh(new THREE.BoxGeometry(...size),new THREE.MeshStandardMaterial({color,roughness:.65,metalness:.03}));m.position.set(...pos);m.castShadow=m.receiveShadow=true;scene.add(m);if(physical)crates.push({mesh:m,v:new THREE.Vector3(),a:new THREE.Vector3(),rot:new THREE.Vector3(),broken:false,kind:'crate',hp:1});return m}
function addStructure(){
  meshBox([12,1.1,-1],[2.4,2.2,2.4],0x6c3e27);meshBox([16,1.1,-1],[2.4,2.2,2.4],0x805038);
  meshBox([14,3.4,-1],[6.8,.45,2.4],0x3e271d);meshBox([14,5.2,-1],[.5,3.2,2.4],0x8a5a3d);meshBox([18,5.2,-1],[.5,3.2,2.4],0x8a5a3d);
  meshBox([14,7.1,-1],[7.8,.5,2.4],0x5a3524);
  meshBox([21,1.1,-1],[2.4,2.2,2.4],0x70442f);meshBox([23.7,3.3,-1],[.45,3.8,2.4],0x5b3928);
  const target=new THREE.Mesh(new THREE.SphereGeometry(1.05,24,16),new THREE.MeshStandardMaterial({color:0x5c2718,roughness:.25,clearcoat:.15}));target.position.set(14,5.9,-.9);target.castShadow=true;scene.add(target);targets.push(target);crates.push({mesh:target,v:new THREE.Vector3(),a:new THREE.Vector3(),rot:new THREE.Vector3(),broken:false,kind:'target',hp:2});
}
addStructure();

// Giant chocolate bar
const prize=new THREE.Group();for(let x=-2.2;x<=2.2;x+=1.1)for(let y=-1.1;y<=1.1;y+=1.1){const p=new THREE.Mesh(new THREE.BoxGeometry(.95,.95,.28),new THREE.MeshStandardMaterial({color:0x4a2117,roughness:.3,clearcoat:.1}));p.position.set(x,y,0);p.castShadow=true;prize.add(p)}prize.position.set(27,5,-1);scene.add(prize);

// Slingshot
const sling=new THREE.Group();function tube(a,b,r,color){const d=b.clone().sub(a),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),20),new THREE.MeshStandardMaterial({color,roughness:.55}));m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.copy(q);m.castShadow=true;sling.add(m)}
tube(new THREE.Vector3(-9,0,-1),new THREE.Vector3(-9,6,-1),.28,0x5a3825);tube(new THREE.Vector3(-11,0,-1),new THREE.Vector3(-9,6,-1),.28,0x5a3825);tube(new THREE.Vector3(-7,0,-1),new THREE.Vector3(-9,6,-1),.28,0x5a3825);scene.add(sling);

// Character
function makeThief(){const g=new THREE.Group();const skin=new THREE.MeshStandardMaterial({color:0xb98462,roughness:.55});const shirt=new THREE.MeshStandardMaterial({color:0x6f9b73,roughness:.7});const pants=new THREE.MeshStandardMaterial({color:0x2d2d28,roughness:.75});const body=new THREE.Mesh(new THREE.SphereGeometry(1.15,28,18),shirt);body.scale.set(1,1.12,.72);body.position.y=1.35;body.castShadow=true;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.68,24,16),skin);head.position.y=3.05;head.scale.set(.88,1.05,.85);head.castShadow=true;g.add(head);for(const x of [-.28,.28]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.09,12,8),new THREE.MeshStandardMaterial({color:0x15110f,roughness:.3}));eye.position.set(x,3.12,.58);g.add(eye)}const hair=new THREE.Mesh(new THREE.SphereGeometry(.7,20,10,0,Math.PI*2,0,Math.PI*.45),new THREE.MeshStandardMaterial({color:0x342019,roughness:.9}));hair.position.y=3.42;g.add(hair);for(const x of [-.42,.42]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.25,1.25,6,10),skin);arm.position.set(x,1.55,.15);arm.rotation.z=x>0?-0.35:.35;arm.castShadow=true;g.add(arm);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.32,.85,6,10),pants);leg.position.set(x*.75,.25,.1);leg.castShadow=true;g.add(leg)}g.position.set(-9,1,-1);scene.add(g);return g}
const thief=makeThief();let active=true,drag=false,velocity=new THREE.Vector3(),aimPoint=new THREE.Vector3(-9,1,-1),shots=3,score=0,levelStart=performance.now();let audio=true;

function updateHUD(){document.getElementById('score').textContent=score.toLocaleString();document.getElementById('shots').textContent=shots;const destroyed=targets.filter(t=>t.userData?.destroyed).length+crates.filter(c=>c.broken&&c.kind==='crate').length;document.getElementById('progress').style.width=Math.min(100,destroyed*12)+'%'}

const ray=new THREE.Raycaster();const pointer=new THREE.Vector2();function onPointer(e){const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;ray.setFromCamera(pointer,camera);const p=new THREE.Plane(new THREE.Vector3(0,0,1),1);const hit=new THREE.Vector3();return ray.ray.intersectPlane(p,hit)||hit}
renderer.domElement.addEventListener('pointerdown',e=>{if(!active)return;const p=onPointer(e);if(p&&p.distanceTo(thief.position)<3.5&&shots>0){drag=true;thief.position.z=-1}});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;const p=onPointer(e);p.z=-1;p.x=Math.min(-5.8,Math.max(-15,p.x));p.y=Math.min(7,Math.max(.5,p.y));thief.position.copy(p);aimPoint.copy(p)});
renderer.domElement.addEventListener('pointerup',()=>{if(!drag)return;drag=false;velocity.copy(thief.position.clone().sub(new THREE.Vector3(-9,1,-1)).multiplyScalar(-8));active=false;shots--;updateHUD();beep(110,.12)});

function beep(freq,duration){if(!audio)return;try{const ctx=new(window.AudioContext||window.webkitAudioContext)();const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=freq;o.type='triangle';g.gain.setValueAtTime(.035,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+duration);o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+duration)}catch(e){}}

function reset(){active=true;thief.position.set(-9,1,-1);thief.rotation.set(0,0,0);velocity.set(0,0,0);shots=3;score=0;crates.forEach(c=>{if(c.broken){scene.remove(c.mesh)}});crates.length=0;targets.length=0;addStructure();updateHUD();document.getElementById('hint').textContent='DRAG THE THIEF • AIM • RELEASE'}
document.getElementById('reset').onclick=reset;document.getElementById('sound').onclick=e=>{audio=!audio;e.currentTarget.textContent=audio?'♪':'×'};
document.getElementById('play').onclick=()=>{document.getElementById('menu').classList.add('hidden');beep(220,.15)};

let elapsed=0;function animate(t){requestAnimationFrame(animate);elapsed=t*.001;
  if(!drag){if(!active){velocity.y-=9.8*.016;thief.position.addScaledVector(velocity,.016);thief.rotation.z+=.09;thief.rotation.x+=.05;if(thief.position.y<.9){thief.position.y=.9;velocity.y=Math.abs(velocity.y)*.38;velocity.x*=.82;if(Math.abs(velocity.y)<.8&&Math.abs(velocity.x)<.8){velocity.set(0,0,0)}}
    for(const c of crates){if(c.broken)continue;const d=c.mesh.position.distanceTo(thief.position);if(d<1.55){const dir=c.mesh.position.clone().sub(thief.position).normalize();c.v.add(dir.multiplyScalar(.22));c.v.add(velocity.clone().multiplyScalar(.08));c.hp-=.5;score+=40;if(c.hp<=0)c.broken=true;beep(55,.06)}}
    if(thief.position.x>31||thief.position.y<-2||(!active&&velocity.length()<.35)){setTimeout(()=>{if(!active&&shots>0){active=true;thief.position.set(-9,1,-1);thief.rotation.set(0,0,0);velocity.set(0,0,0);document.getElementById('hint').textContent='NEXT THIEF READY'}else if(shots===0){document.getElementById('hint').textContent='THE HEIST ENDS — PRESS RESET'}},1200)}
  }
  for(const c of crates){if(c.broken){c.mesh.rotation.x+=.04;c.mesh.rotation.z+=.025;c.v.y-=.006;c.mesh.position.add(c.v);c.mesh.position.y=Math.max(.2,c.mesh.position.y);if(c.mesh.position.y===.2)c.v.multiplyScalar(.92);continue}c.mesh.rotation.x*=.99;c.mesh.rotation.z*=.99}
  // Prize sits as a target and reacts when structure is weak
  const power=crates.filter(c=>c.kind==='crate'&&c.broken).length; if(power>=4)prize.position.y-=.015;if(prize.position.y<.8){prize.position.y=.8;score=Math.max(score,2500)}
  camera.position.x+=(thief.position.x*.18-camera.position.x)*.018; camera.lookAt(camera.position.x*.25,3,0);
  sun.position.x=thief.position.x-10;
  renderer.render(scene,camera);updateHUD();
}
}
animate();

addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

