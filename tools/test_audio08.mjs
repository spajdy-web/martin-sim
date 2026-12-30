import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const names=['urbanway','ikarus','buzzer','request','horn'],BUS_AUDIO_DATA=Object.fromEntries(names.map(n=>[n,read('assets/audio/'+n+'.wav').toString('base64')]));
for(const name of names){const b=Buffer.from(BUS_AUDIO_DATA[name],'base64');assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WAVE');let peak=0;for(let i=44;i+1<b.length;i+=2)peak=Math.max(peak,Math.abs(b.readInt16LE(i)));assert(peak>3000&&peak<32767);}
const started=[],gains=[];
class Param{value=0;setTargetAtTime(v){this.value=v;}}
class Node{connect(n){return n;}disconnect(){}}
class Gain extends Node{gain=new Param();}
class Source extends Node{buffer=null;loop=false;playbackRate=new Param();start(){started.push(this);}stop(){}}
class AC{state='suspended';currentTime=1;destination=new Node();resume(){this.state='running';return Promise.resolve();}createGain(){const g=new Gain();gains.push(g);return g;}createBufferSource(){return new Source();}decodeAudioData(b,ok){assert.equal(Buffer.from(b).toString('ascii',0,4),'RIFF');const result={duration:1};ok(result);return Promise.resolve(result);}}
globalThis.window={AudioContext:AC};
globalThis.Audio=class {play(){return Promise.resolve();}pause(){}};
const audio=new Function('BUS_AUDIO_DATA','clamp',read('src/sounds/audio.js').toString()+'\nreturn makeBusAudio()')(BUS_AUDIO_DATA,(n,l,h)=>Math.max(l,Math.min(h,n)));
assert(await audio.init());assert.equal(audio.status().ready,5);assert.equal(audio.status().state,'running');
const state={battery:true,vehicleId:'urbanway',engine:true,pedal:20,rpm:1000,stopRequested:false};
audio.update(state,true,true);assert.equal(audio.status().engine,'urbanway');assert(started.at(-1).loop);assert(gains[0].gain.value>0);audio.buzzer();assert(!started.at(-1).loop);
state.stopRequested=true;audio.update(state,true,true);assert(!started.at(-1).loop);
state.vehicleId='ikarus';audio.update(state,true,true);assert.equal(audio.status().engine,'ikarus');assert(started.at(-1).loop);
audio.horn(true);assert(started.at(-1).loop);audio.horn(false);audio.update(state,false,true);assert.equal(gains[0].gain.value,0);
assert(await audio.test());assert.equal(gains[0].gain.value,.9);assert(await audio.testDirect());
console.log('PASS: five valid non-silent WAVs (including horn), context resume/decode, switchable looping engines, buzzer, request, paused master and user-triggered tests (mock Web Audio API).');
