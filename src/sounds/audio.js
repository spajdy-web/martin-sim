// Recorded sound effects, embedded into the standalone HTML by build.py.
// A user gesture starts/resumes Web Audio; actual recorded loops replace oscillators.
function makeBusAudio(){
 let ctx=null,master=null,buffers={},ready=null,engine=null,engineGain=null,current='',lastRequest=false,testUntil=0,error='',level=0;
 let fallback=null,fallbackId='',fallbackError='',testMedia=null,lastPlaying=false,lastEnabled=true;
 const ios=typeof navigator!=='undefined'&&(/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),media={};
 const uri=name=>typeof BUS_AUDIO_DATA[name]==='string'?'data:audio/wav;base64,'+BUS_AUDIO_DATA[name]:BUS_AUDIO_DATA[name].url;
 function status(){return {backend:ctx&&!ios?'Web Audio':'HTML Audio',state:ctx?.state||'uninitialized',ready:Object.keys(buffers).length,error:error||fallbackError,engine:current||fallbackId,level:Math.round(level*100),test:performance.now()<testUntil};}
 function decode(name){const raw=typeof BUS_AUDIO_DATA[name]==='string'?Uint8Array.from(atob(BUS_AUDIO_DATA[name]),c=>c.charCodeAt(0)):new Uint8Array(BUS_AUDIO_DATA[name].bytes.slice(0));return new Promise((resolve,reject)=>{let p=ctx.decodeAudioData(raw.buffer,resolve,reject);if(p&&typeof p.then==='function')p.then(resolve,reject);}).then(b=>{buffers[name]=b;});}
 function init(){
  if(ctx?.state==='closed'){ctx=null;master=null;ready=null;buffers={};engine=null;current='';}
  if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC){error='Web Audio nie je dostupné.';return Promise.resolve(false);}
   try{ctx=new AC();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
    ready=Promise.all(Object.keys(BUS_AUDIO_DATA).map(decode)).then(()=>true).catch(e=>{error='Dekódovanie zvuku: '+e.message;return false;});
   }catch(e){error='Inicializácia zvuku: '+e.message;ctx=null;return Promise.resolve(false);}
  }
  let resume;try{resume=ctx.state==='running'?Promise.resolve():ctx.resume();}catch(e){error='Spustenie zvuku: '+e.message;return Promise.resolve(false);}
  return Promise.all([resume,ready]).then(([,ok])=>{if(ok&&ctx?.state==='running')error='';return ok&&ctx?.state==='running';}).catch(e=>{error='Spustenie zvuku: '+e.message;return false;});
 }
 function playBuffer(name,gain=.7){
  if(ctx?.state!=='running'||!buffers[name]||!master)return false;
  try{const source=ctx.createBufferSource(),g=ctx.createGain();source.buffer=buffers[name];g.gain.value=gain;source.connect(g);g.connect(master);source.onended=()=>{source.disconnect();g.disconnect();};source.start();return true;}catch(e){error='Prehratie '+name+': '+e.message;return false;}
 }
 function playMedia(name,gain=.8){
  try{const a=ios?(media[name]??=new Audio(uri(name))):new Audio(uri(name));a.currentTime=0;a.muted=false;a.volume=gain;const p=a.play();if(p?.catch)p.catch(e=>{fallbackError='Prehliadač zablokoval prehrávanie: '+e.message;});return a;}
  catch(e){fallbackError=e.message;return null;}
 }
 function stopEngine(){if(engine){try{engine.stop();engine.disconnect();engineGain.disconnect();}catch(e){}engine=null;engineGain=null;}current='';}
 function engineLoop(id){
  if(current===id&&engine)return;stopEngine();
  if(!buffers[id]||ctx?.state!=='running')return;
  try{engine=ctx.createBufferSource();engine.buffer=buffers[id];engine.loop=true;engineGain=ctx.createGain();engineGain.gain.value=0;engine.connect(engineGain);engineGain.connect(master);engine.start();current=id;}
  catch(e){error='Slučka motora: '+e.message;stopEngine();}
 }
 // Fallback media loop for a browser without functional Web Audio.
 function mediaEngine(s){
  if(!s.engine||!lastEnabled)return;
  const id=['ikarus','crossway'].includes(s.vehicleId)?'ikarus':'urbanway';
  if(fallbackId!==id){fallback?.pause();fallback=new Audio(uri(id));fallback.loop=true;fallback.volume=.65;fallbackId=id;}
  if(fallback&&!fallback.paused)return;const p=fallback?.play();if(p?.catch)p.catch(e=>{fallbackError='Motor: '+e.message;});
 }
 function kick(s,enabled=true){lastEnabled=enabled;if(!enabled)return;
  if(ios){if(s?.engine)mediaEngine(s);for(const n of ['buzzer','request'])if(!media[n]){const a=media[n]=new Audio(uri(n));a.muted=true;try{a.play()?.then(()=>{a.pause();a.currentTime=0;a.muted=false;}).catch(()=>{});}catch(e){}}return;}
  init().then(ok=>{if(!ok&&s?.engine&&lastPlaying&&lastEnabled)mediaEngine(s);});
 }
 function effect(name,gain){if(!lastEnabled)return;if(ios||!playBuffer(name,gain)&&(!ctx||error))playMedia(name,gain);}
 function buzzer(){effect('buzzer',.58);}
 function request(){effect('request',.9);}
 async function test(){
  // First try actual Web Audio. A direct HTML media path is available on the same user gesture
  // (for example if an offline file viewer does not expose AudioContext).
  const p=init();testUntil=performance.now()+4000;
  if(!ctx){testMedia=playMedia('request',.9);return !!testMedia;}
  const ok=await Promise.race([p,new Promise(resolve=>setTimeout(()=>resolve(false),2400))]);if(ok){master.gain.setTargetAtTime(.9,ctx.currentTime,.015);return playBuffer('request',.9);}
  testMedia=playMedia('request',.9);return !!testMedia;
 }
 let hornSource=null,hornMedia=null,hornWanted=false;
 function horn(on){on=!!on;if(on===hornWanted)return;hornWanted=on;
  if(!on){if(hornSource){try{hornSource.stop();hornSource.disconnect();}catch(e){}hornSource=null;}if(hornMedia){hornMedia.pause();hornMedia=null;}return;}
  if(!ios&&ctx?.state==='running'&&buffers.horn){try{hornSource=ctx.createBufferSource();hornSource.buffer=buffers.horn;hornSource.loop=true;hornSource.connect(master);hornSource.start();return;}catch(e){}}
  try{hornMedia=new Audio(uri('horn'));hornMedia.loop=true;hornMedia.volume=.65;hornMedia.play()?.catch(()=>{});}catch(e){}
 }
 function update(s,active,enabled,heldHorn=false){horn(active&&enabled&&s.battery&&heldHorn);
  lastPlaying=active;lastEnabled=enabled;
  try{
   if(ios){const run=active&&enabled&&s.engine;if(fallback&&!run&&!fallback.paused)fallback.pause();if(run&&fallback){fallback.playbackRate=clamp((.86+((s.rpm||650)-650)/1450)*(s.vehicleId==='sor'?.92:1),.70,1.8);level=.60+Math.max(0,s.pedal)/100*.26;}else level=0;}else if(ctx?.state==='running'&&master&&Object.keys(buffers).length===Object.keys(BUS_AUDIO_DATA).length){const t=ctx.currentTime,testing=performance.now()<testUntil,run=active&&enabled&&s.engine,id=['ikarus','crossway'].includes(s.vehicleId)?'ikarus':'urbanway',throttle=Math.max(0,s.pedal)/100,rpm=Math.max(600,s.rpm||650);
    master.gain.setTargetAtTime(testing?.9:enabled&&active?.88:0,t,.045);
    if(run){engineLoop(id);if(engine){level=(.60+throttle*.26)*(s.vehicleId==='sor'?.90:1);engine.playbackRate.setTargetAtTime(clamp((.86+(rpm-650)/1450)*(s.vehicleId==='sor'?.92:1),.70,1.8),t,.12);engineGain.gain.setTargetAtTime(level,t,.12);}}
    else{level=0;if(engineGain)engineGain.gain.setTargetAtTime(0,t,.07);}

    if(fallback&&!fallback.paused)fallback.pause();
   }else if(fallback){const run=active&&enabled&&s.engine;if(!run&&!fallback.paused)fallback.pause();else if(run&&fallback.paused)mediaEngine(s);fallback.playbackRate=clamp((.86+((s.rpm||650)-650)/1450)*(s.vehicleId==='sor'?.92:1),.70,1.8);}
  }catch(e){error='Zvuk počas jazdy: '+e.message;}
  if(active&&enabled&&s.stopRequested&&!lastRequest)request();
  lastRequest=active&&s.stopRequested;
 }
 async function testDirect(){try{testMedia?.pause();testMedia=new Audio(uri('request'));testMedia.volume=.9;await testMedia.play();fallbackError='';return true;}catch(e){fallbackError='Priame prehrávanie: '+e.message;return false;}}
 return {init,kick,buzzer,horn,update,test,testDirect,status};
}
