import assert from 'node:assert/strict';
import fs from 'node:fs';
import {defaultProject,validateProject,applyEdits} from '../shared/project.js';
import '../src/engine/signal-program.js';
import '../src/engine/editor-geometry.js';
const p=defaultSignalProgram();p.phases.push({name:'Chodci',duration:17,groups:['P']});p.nightStart='22:00';p.nightEnd='06:00';
for(const [hour,state] of [[21.9,false],[22,true],[23,true],[0,true],[5.99,true],[6,false]])assert.equal(flashingAt(p,hour*3600),state);
assert.equal(programPhase(p,'A',23*3600).state,'flash');assert.equal(programPhase(p,'A',23*3600).amber,true);assert.equal(programPhase(p,'A',23*3600+.5).amber,false);assert.equal(programPhase(p,'P',23*3600,true).amber,false);
for(let t=6*3600;t<6*3600+500;t+=.25){const states=['A','B','P'].map(g=>programPhase(p,g,t,g==='P'));assert(states.filter(a=>a.green).length<=1);assert(states.every(a=>a.seconds>=0));}
const project=defaultProject();project.signalPrograms.QA=p;const w={id:'qa-signal-road',p:[[1000,1000],[1000,1100]],n:['q-s-a','q-s-b'],tags:{highway:'residential',oneway:'yes',lanes:'2',width:'7.5'},laneLayout:[{nodes:[[0,-1.75,3.5],[1,-1.75,3.5]],busOnly:true},{nodes:[[0,1.75,3.5],[1,1.75,3.5]],speed:30}]};
project.edits.roads[w.id]=w;
project.edits.trafficSigns['qa-head']={id:'qa-head',p:[1020,1001],tags:{highway:'traffic_signals','studio:kind':'vehicle','studio:controller':'QA','studio:signalGroup':'A','studio:mount':'overhead','studio:countdown':'both','studio:arrow':'right','studio:lanes':JSON.stringify([{way:w.id,lane:1,s:.5},{way:w.id,lane:0,s:.48}])}};
project.edits.crossings['qa-ped']={id:'qa-ped',p:[1000,1051],tags:{crossing:'traffic_signals','studio:controller':'QA','studio:signalGroup':'P'}};
project.controlOverrides['generated:yield:example:1:1']={disabled:true,p:[100,200],yaw:45};
const validated=validateProject(JSON.parse(JSON.stringify(project)));assert.deepEqual(validated.signalPrograms,project.signalPrograms);assert.deepEqual(validated.controlOverrides,project.controlOverrides);assert.deepEqual(validated.edits.roads[w.id],w);assert.equal(signalLaneBindings(validated.edits.trafficSigns['qa-head'].tags).length,2);
const map=applyEdits({roads:[],trafficSigns:[],crossings:[]},validated);assert.deepEqual(map.signalPrograms,project.signalPrograms);assert.deepEqual(map.controlOverrides,project.controlOverrides);
const bad=structuredClone(project);bad.signalPrograms.QA.phases.pop();bad.signalPrograms.QA.phases.pop();assert.throws(()=>validateProject(bad));
if(process.env.QA_SIGNAL_MAP)fs.writeFileSync(process.env.QA_SIGNAL_MAP,JSON.stringify(validated));
console.log('PASS signal programs, 3 phases, countdown and all-red, flash across midnight, independent lanes, roundtrip validation');
