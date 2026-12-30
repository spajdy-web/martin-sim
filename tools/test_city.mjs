import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clamp,STOP_MINUTES,newCareer,completeCareerTrip,normalizeCareer} from '../src/engine/simulation.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),d=JSON.parse(read('data/martin.json'));
const {roadProfile,laneCenter,laneDivider,makeLineRoute}=new Function('clamp','STOP_MINUTES',read('src/engine/map-world.js')+'\n'+read('src/engine/map-route.js')+'\nreturn {roadProfile,laneCenter,laneDivider,makeLineRoute};')(clamp,STOP_MINUTES);
for(const w of d.roads){const p=roadProfile(w.tags);assert(p.laneWidth>=2.5-1e-8);assert(p.width>=p.lanes*2.5+.49);assert(laneCenter(p,1)>=0);assert(laneCenter(p,-1)<=0);if(p.lanes>1)for(let i=1;i<p.lanes;i++)assert(Math.abs(laneDivider(p,i))<p.width/2);}
let r=roadProfile({highway:'primary',lanes:3,'lanes:forward':2,'lanes:backward':1,width:6});assert.equal(r.forward,2);assert.equal(r.backward,1);assert.equal(r.width,10.25);
for(const id of ['13634390','13634391'])for(const short of [false,true]){const r=makeLineRoute(d,id,short);assert.equal(r.stops[0].s,0);assert(r.stops.length===(short?7:id==='13634390'?24:25));assert(r.stops.every((s,i)=>i===0||s.time>r.stops[i-1].time));assert(r.length>(short?3500:12000));assert(Math.abs(r.stops.at(-1).s-r.length)<2);}
const c=newCareer();completeCareerTrip(c,{earned:3,carried:3},'forward',true,{passed:true,score:91},'t','24short');assert(!c.forward&&c.qualifications['24short'].forward);assert.equal(normalizeCareer(c).qualifications['24short'].bestForward,91);
const p=d.parkingAreas.find(a=>a.id==='1363996421-0');assert(p&&d.parkingAreas.length===459);assert(d.trafficSigns.length>=200);assert(d.businesses.some(p=>/mcdonald/i.test(p.tags.name||'')));assert(d.roads.some(r=>'turn:lanes:forward' in r.tags));
console.log('PASS: usable lane minima with separate shoulders with separate shoulders, asymmetric lane count, 4 real route-24 variants, monotone timetables, distinct career qualification and real mapped parking/business/traffic tags.');
