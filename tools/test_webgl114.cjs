const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']});try{
const page=await browser.newPage({viewport:{width:1024,height:700}});let errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.type(),m.text().slice(0,600));});
await page.goto('file://'+path.resolve(process.argv[2]));await page.waitForFunction(()=>window.martinReady,{timeout:120000});await page.waitForTimeout(1000);
console.log('renderer',await page.evaluate(()=>martinSim.renderer()));assert.equal(await page.evaluate(()=>martinSim.renderer()),'webgl');
await page.locator('[data-mode=free]').click();await page.selectOption('#vehicle','sor');await page.locator('#start').click();await page.waitForTimeout(900);await page.keyboard.press('KeyQ');await page.waitForTimeout(900);
const s=await page.evaluate(()=>martinSim.snapshot());console.log('SOR',s.state.vehicleId,s.state.battery,s.performance);assert.equal(s.state.vehicleId,'sor');assert(s.state.battery);assert.equal(errors.length,0,errors.join('\n'));await page.screenshot({path:'/tmp/ms14-webgl.png'});console.log('PASS actual WebGL SOR session');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
