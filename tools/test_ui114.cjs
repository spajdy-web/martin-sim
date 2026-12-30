// Lightweight DOM/Canvas smoke harness. No actual browser/WebGL or audio validation.
const fs=require('fs'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas');
const html=fs.readFileSync(process.argv[2]||'../deliverables/Martin_SIM_0.10.011.html','utf8');
const elements=new Map(),eventHandlers={},storage=new Map();let calls=0;
function element(type='div',id=''){
 let el=type==='canvas'?createCanvas(1,1):{},v='',content='',opts=[];
 Object.assign(el,{id,style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false;}},firstChild:{nodeValue:''},appendChild(){},replaceWith(x){elements.set(id,x)},setAttribute(){},addEventListener(){},querySelector(){return element()},getBoundingClientRect(){return {width:1024,height:768,left:0,top:0}}});
 Object.defineProperties(el,{innerHTML:{get:()=>content,set:s=>{content=s;opts=[...s.matchAll(/<option(?:[^>]*?value="([^"]*)")?[^>]*>([^<]*)<\/option>/g)].map(m=>({value:m[1]??m[2],textContent:m[2],disabled:false}));if(opts.length)v=opts[0].value;for(const m of s.matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g))if(!elements.has(m[2]))elements.set(m[2],element(m[1],m[2]));}},value:{get:()=>v,set:s=>{v=String(s)}},options:{get:()=>opts}});
 return el;
}
for(const m of html.split('<script')[0].matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g)){const e=element(m[1],m[2]);elements.set(m[2],e);const val=m[0].match(/\bvalue="([^"]*)"/);if(val)e.value=val[1];}
for(const m of html.matchAll(/<select[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){if(elements.has(m[1]))elements.get(m[1]).innerHTML=m[2];}
const $=id=>{if(!elements.has(id))elements.set(id,element('div',id));return elements.get(id)};
global.document={createElement:t=>element(t),getElementById:$,documentElement:{dataset:{}},body:element(),querySelectorAll:()=>[],addEventListener(){}};
global.Image=class {};global.window=global;global.innerWidth=1024;global.innerHeight=768;global.devicePixelRatio=1;global.matchMedia=()=>({matches:false});global.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};global.addEventListener=(e,fn)=>(eventHandlers[e]??=[]).push(fn);global.requestAnimationFrame=()=>++calls;global.cancelAnimationFrame=()=>{};global.confirm=()=>true;
window.martinStartupError=e=>{throw e};
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
let code=scripts.at(-1)[1];
code=code.replace("window.martinSim={","window.__smoke={setMode,startGame,showPerformanceMenu,activatePerformance,lineRoute,performanceOrigin,finishNavigation,finish,pause,settings:()=>settings,state:()=>s,cockpit:()=>cockpit,clock:()=>startSeconds+s.elapsed};window.martinSim={");
new Function(code)();assert(window.martinReady);
const g=window.__smoke;g.setMode('free');$('vehicle').value='crossway';g.startGame();assert.equal(g.state().vehicleId,'crossway');assert(g.state().adBlue>0);assert(window.martinSim.snapshot().playing);
g.pause();$('pausePC').onclick();assert($('modal').innerHTML.includes('Martintek'));$('pcScope').value='all';$('pcScope').onchange();assert($('pcRoute').options.length===51);$('pcApply').onclick();
assert(['line','deadhead'].includes(window.martinSim.snapshot().mode));if(window.martinSim.snapshot().mode==='deadhead'){const prev=g.state();const identity=prev;prev.engine=true;prev.battery=true;prev.parking=false;prev.air1=9;prev.air2=9;prev.fuel=39;const clock=g.clock();g.finishNavigation();assert.equal(g.state(),identity);assert.equal(g.clock(),clock);assert.equal(g.state().fuel,39);assert(g.state().engine);assert.equal(window.martinSim.snapshot().mode,'line');}
g.pause();$('pauseSettings').onclick();assert.equal($('mirrorSetting').value,'normal');$('mirrorSetting').value='off';$('setSave').onclick();assert.equal(g.settings().mirrors,'off'); console.log('PASS fallback startup, free session, pause Martintek, 51 options, same vehicle/time on service transition, mirror settings.');

g.setMode('free');$('vehicle').value='sor';g.startGame();const state=g.state(),cab=g.cockpit(),ctx=cab.dashCanvas.getContext('2d');state.battery=false;cab.updateGauges(state);const off=Buffer.from(ctx.getImageData(0,0,cab.dashCanvas.width,cab.dashCanvas.height).data);state.battery=true;state.air1=9;state.air2=9;cab.updateGauges(state);const on=Buffer.from(ctx.getImageData(0,0,cab.dashCanvas.width,cab.dashCanvas.height).data);let changed=0;for(let i=0;i<on.length;i+=4)if(off[i]!==on[i]||off[i+1]!==on[i+1]||off[i+2]!==on[i+2])changed++;assert(changed>1000,'SOR display must render when batteries enabled');console.log('PASS SOR display battery power cycle: changed pixels',changed);
