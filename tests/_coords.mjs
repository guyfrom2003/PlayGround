import { chromium } from 'playwright';
const b=await chromium.launch({headless:true,args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1280,height:720}});await p.goto('http://127.0.0.1:3002/gameplay-test.html',{waitUntil:'networkidle'});await p.waitForTimeout(300);
// project expected world point with Three is only available inside module, so grid scan rayclick API state
for(let y=250;y<470;y+=20){let found=false;for(let x=80;x<280;x+=20){await p.mouse.move(x,y);await p.mouse.down();await p.waitForTimeout(50);const s=await p.evaluate(()=>__GAMEPLAY_TEST__.state);await p.mouse.up();if(s==='AIMING'){console.log({x,y,s});found=true;break} }if(found)break}
await b.close();
