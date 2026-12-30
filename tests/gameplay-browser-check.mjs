import { chromium } from 'playwright';
const browser=await chromium.launch({headless:true,args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:3002/gameplay-test.html',{waitUntil:'networkidle'});
await page.waitForFunction(()=>window.__GAMEPLAY_TEST__?.state==='READY');
const cycles=[];
for(let i=1;i<=5;i++){
  await page.evaluate(()=>__GAMEPLAY_TEST__.reset());
  await page.waitForTimeout(100);
  // Use headless pointer to test Raycaster visible-mesh picking. Charlie screen center approximation.
  await page.mouse.move(105,340); await page.mouse.down();
  await page.mouse.move(65,300,{steps:8}); await page.waitForTimeout(150);
  const aim=await page.evaluate(()=>({state:__GAMEPLAY_TEST__.state,pull:__GAMEPLAY_TEST__.pullDistance,max:__GAMEPLAY_TEST__.maxPull}));
  await page.mouse.up();
  await page.waitForTimeout(250);
  const launched=await page.evaluate(()=>({state:__GAMEPLAY_TEST__.state,pos:__GAMEPLAY_TEST__.position,vel:__GAMEPLAY_TEST__.velocity,shotCount:__GAMEPLAY_TEST__.shotCount}));
  await page.waitForFunction(()=>['SETTLED','IMPACT','LANDING'].includes(__GAMEPLAY_TEST__.state)||__GAMEPLAY_TEST__.position.y>0,{timeout:15000}).catch(()=>{});
  await page.waitForTimeout(3500);
  const end=await page.evaluate(()=>({state:__GAMEPLAY_TEST__.state,pos:__GAMEPLAY_TEST__.position,vel:__GAMEPLAY_TEST__.velocity,settledSeconds:__GAMEPLAY_TEST__.settledSeconds,sleeping:__GAMEPLAY_TEST__.sleeping,onGround:__GAMEPLAY_TEST__.onGround,shotCount:__GAMEPLAY_TEST__.shotCount}));
  cycles.push({cycle:i,aim,launched,end});
}
await page.evaluate(()=>__GAMEPLAY_TEST__.launchForTest(.75));
await page.waitForTimeout(500);
const testLaunch=await page.evaluate(()=>({state:__GAMEPLAY_TEST__.state,pos:__GAMEPLAY_TEST__.position,vel:__GAMEPLAY_TEST__.velocity,shotCount:__GAMEPLAY_TEST__.shotCount}));
await page.waitForTimeout(8000);
const testEnd=await page.evaluate(()=>({state:__GAMEPLAY_TEST__.state,pos:__GAMEPLAY_TEST__.position,vel:__GAMEPLAY_TEST__.velocity,settledSeconds:__GAMEPLAY_TEST__.settledSeconds,sleeping:__GAMEPLAY_TEST__.sleeping,onGround:__GAMEPLAY_TEST__.onGround}));
await page.evaluate(()=>__GAMEPLAY_TEST__.reset());await page.waitForTimeout(300);await page.screenshot({path:'screenshots/gameplay-test.png',type:'png'});
const final=await page.evaluate(()=>({state:__GAMEPLAY_TEST__.state,pos:__GAMEPLAY_TEST__.position,vel:__GAMEPLAY_TEST__.velocity,shotCount:__GAMEPLAY_TEST__.shotCount}));
console.log(JSON.stringify({cycles,testLaunch,testEnd,final,errors},null,2));
await browser.close();
