// Exercise the actual boot loader with local HTTP-equivalent responses and a script
// element stub that enforces SRI. This is not a real browser WebGL/SRI test.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url),order=JSON.parse(await fs.readFile(new URL('data/scripts.json',root)));
let report,seen,fetched,scenario;
globalThis.window=globalThis;
globalThis.indexedDB={open(){const req={};queueMicrotask(()=>{req.error=Error('No local changes');req.onerror()});return req;}};
const quietWarn=console.warn;console.warn=()=>{};
globalThis.fetch=async (input,opts={})=>{
 const u=new URL(input),rel=fileURLToPath(u).slice(fileURLToPath(root).length);
 assert.equal(u.searchParams.get('v'),'0.10.023','uncached release URL '+rel);
 fetched.push(rel);
 let raw=await fs.readFile(u);
 if(rel==='data/build-manifest.json'){assert.equal(opts.cache,'no-store');if(scenario==='wrong-release')raw=Buffer.from(JSON.stringify({...JSON.parse(raw),version:'0.10.022'}))}
 return new Response(raw);
};
globalThis.document={getElementById(){return {textContent:''}},createElement(){return {}},head:{append(s){
 const u=new URL(s.src),rel=fileURLToPath(u).slice(fileURLToPath(root).length);seen.push(rel);
 assert.equal(u.searchParams.get('v'),'0.10.023');
 fs.readFile(u).then(raw=>{
  if(scenario==='tampered'&&rel==='src/vehicles/heritage.js')raw=Buffer.concat([raw,Buffer.from('// corrupted')]);
  const hash='sha256-'+createHash('sha256').update(raw).digest('base64');
  if(s.integrity!==hash)return s.onerror();
  if(rel==='src/engine/game.js'){window.martinReady=true;window.martinSim={version:'0.10.023'};}
  s.onload()
 }).catch(s.onerror);
}}};
globalThis.MartinLoading={stage:async()=>{}};
globalThis.martinStartupError=e=>report=e;
const quietError=console.error;console.error=()=>{};
for(const variant of ['ok','wrong-release','tampered','old-html']){
 scenario=variant;report=null;seen=[];fetched=[];window.MARTIN_RELEASE=variant==='old-html'?'0.10.022':'0.10.023';window.martinReady=false;
 await import('../app/bootstrap.js?test='+variant);
 if(variant==='ok'){assert.equal(report,null);assert.deepEqual(seen,order);assert(martinReady);}
 else{assert(report instanceof Error);assert(!martinReady);if(variant==='tampered')assert(seen.at(-1)==='src/vehicles/heritage.js');else assert.equal(seen.length,0);}
 console.log('PASS bootstrap',variant);
}
console.warn=quietWarn;console.error=quietError;
