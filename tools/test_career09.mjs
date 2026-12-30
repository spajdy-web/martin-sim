import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clamp,STOP_MINUTES,newCareer,normalizeCareer,completeCareerTrip,resetState,performService} from '../src/engine/simulation.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),data=JSON.parse(read('data/martin.json'));
const {makeLineRoute,routeCatalog,makeNavigationRoute}=new Function('clamp','STOP_MINUTES',read('src/engine/map-world.js')+'\n'+read('src/engine/map-route.js')+'\nreturn {makeLineRoute,routeCatalog,makeNavigationRoute};')(clamp,STOP_MINUTES);
const catalog=routeCatalog(data);let directions=0;
for(const v of catalog)for(const id of v.ids){const r=makeLineRoute(data,id,v.short);assert(r.length>0&&r.stops.length>=2,v.id);assert(r.stops.every((s,i)=>i===0||s.s>=r.stops[i-1].s&&s.time>=r.stops[i-1].time),v.id);assert(r.segments.every((s,i)=>i===0||Math.hypot(s.x-r.segments[i-1].bx,s.z-r.segments[i-1].bz)<1.6),v.id);directions++;}
const first=makeLineRoute(data,catalog[0].ids[0]).stops[0].p;for(const [a,b] of [[[-812,-860],first],[first,[-812,-860]]])assert(makeNavigationRoute(data,a,b).length>0);
const c=newCareer(),s=resetState();assert.equal(c.balance,200);assert.equal(c.trialPassed,false);s.earned=5;s.carried=10;completeCareerTrip(c,s,'forward',true,{passed:true,score:80},'1','24short');assert.equal(c.balance,205);assert(c.qualifications['24short'].forward&&!c.forward);c.balance=-100;assert(normalizeCareer(c).failed);s.fuel=10;s.engine=false;s.parking=true;c.balance=50;assert(performService(s,'fuel',c,false,20/1.6).ok);assert.equal(c.balance,30);
console.log('PASS:',catalog.length,'variants,',directions,'directions, continuous segments, ordered stops/times, navigation and career economy.');
