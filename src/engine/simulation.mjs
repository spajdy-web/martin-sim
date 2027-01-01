export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const approach=(v,t,d)=>v<t?Math.min(v+d,t):Math.max(v-d,t);
export const STOP_NAMES=['Dopravný podnik mesta Martin','Turčan','SAD','Prieložtek','Jesenského','Hotel Turiec','Hviezdoslavova','Dojčenský ústav','Štadión','Sever, obch. dom','Sever II','Košúty, kostol','Campo di Martin','Priekopa I','Priekopa II','Priekopa III','Vrútky, I. čsl. brigády','Vrútky, Nábrežná','Vrútky, žel. stanica'];
// Illustrative training timings, using the published line 10 stop order; not a specific real trip.
export const STOP_MINUTES=[0,1,2,3,5,7,8,10,11,13,14,15,17,19,20,21,22,23,24];
export const RETARDER_LEVELS=[0,40,50,60,70];
export const DOOR_CLOSE_DELAY=1.6;
// Configurations are simulation approximations, not measured manufacturer data.
export const BUS_CONFIG={
 sm11:{label:'Karosa ŠM 11.1630',historical:true,doors:3,capacity:95,wheelbase:5.5,front:7.8375,rear:3.2975,articulated:false,acceleration:1.28,mass:8720,kw:132.4,nm:650,ratios:[2.44,1],final:5.9,fuelType:'Nafta',fuelUnit:'l',tank:200,consumption:.38,idle:2.1,fuelPrice:1.50,adBlueTank:0},
 ik08:{label:'Ikarus 280.08',historical:true,doors:4,capacity:125,wheelbase:5.4,front:7.86,rear:8.64,hitch:1.99,trailerAxle:4.21,articulated:true,acceleration:1.12,mass:12500,kw:141,nm:696,ratios:[6.5,3.98,2.52,1.66,1.22,1],final:6.42,fuelType:'Nafta',fuelUnit:'l',tank:220,consumption:.46,idle:2.5,fuelPrice:1.50,adBlueTank:0},
 ik10:{label:'Ikarus 280.10',historical:true,doors:2,capacity:110,wheelbase:5.4,front:7.86,rear:8.64,hitch:1.99,trailerAxle:4.21,articulated:true,acceleration:1.08,mass:13000,kw:141,nm:696,ratios:[6.5,3.98,2.52,1.66,1.22,1],final:6.42,fuelType:'Nafta',fuelUnit:'l',tank:220,consumption:.44,idle:2.5,fuelPrice:1.50,adBlueTank:0},
 urbanway:{label:'Urbanway CNG',doors:3,capacity:80,wheelbase:6.1,front:8.83,rear:3.23,articulated:false,acceleration:1.55,fuelType:'CNG',fuelUnit:'kg',tank:160,consumption:.39,idle:1.8,fuelPrice:1.60,adBlueTank:0},
 sor:{label:"SOR NSG 12 CNG",doors:3,capacity:90,wheelbase:5.9,front:8.60,rear:3.40,articulated:false,acceleration:1.47,fuelType:"CNG",fuelUnit:"kg",tank:165,consumption:.37,idle:1.65,fuelPrice:1.60,adBlueTank:0},
 crossway:{label:'Irisbus Crossway LE 12M',doors:3,capacity:80,wheelbase:6.02,front:8.82,rear:3.18,articulated:false,acceleration:1.42,fuelType:'Nafta',fuelUnit:'l',tank:250,consumption:.35,idle:1.8,fuelPrice:1.50,adBlueTank:30},
 ikarus:{label:'Ikarus 280.08',doors:4,capacity:125,wheelbase:5.4,front:8.05,rear:9.55,hitch:2.05,trailerAxle:4.65,articulated:true,acceleration:1.2,fuelType:'Nafta',fuelUnit:'l',tank:220,consumption:.46,idle:2.5,fuelPrice:1.50,adBlueTank:0}
};
export const configFor=s=>BUS_CONFIG[s.vehicleId]||BUS_CONFIG.urbanway;
export const otherDoors=s=>s.doors.map((_,i)=>i).slice(1);
export const retarderPercent=s=>Math.round(s.retarderActual||0);
export const SCORE_WEIGHTS={safety:.30,rules:.25,comfort:.20,stops:.15,schedule:.10};
export function resetState(vehicleId='urbanway'){const c=BUS_CONFIG[vehicleId]||BUS_CONFIG.urbanway;return {vehicleId, fuel:c.tank*(vehicleId==='sor'?.30:.80),adBlue:c.adBlueTank||0,condition:vehicleId==='sor'?30:100,dirt:0,odometer:0,serviceCost:0,serviceLog:[],serviceDistance:0,serviceTime:0,serviceElapsed:0, trailerYaw:null,articulation:0,carried:0,earned:0,parking:true,air1:5.2,air2:5.5,airReady:false,battery:false,engine:false,gear:0,transmission:0,rpm:0,station:vehicleId!=='sor',stationManual:vehicleId!=='sor',stationArmed:false,stationAuto:false,passengers:0,passengerDestinations:[],plannedBoard:[],demandNextSequence:0,doorFaultSeq:0,doorRetries:Array(c.doors).fill(false),doorAttempts:0,stopRequested:false,alightCount:0,boardCount:0,tripSeed:0,doors:Array(c.doors).fill(false),demandEnabled:false,requestedDoors:Array(c.doors).fill(false),outsideRequestedDoors:Array(c.doors).fill(false),demandOpened:Array(c.doors).fill(false),doorCloseTimers:Array(c.doors).fill(0),doorAutoClosing:Array(c.doors).fill(false),doorIdle:Array(c.doors).fill(0),photocellEnabled:false,accessibleRequest:null,oilTemp:12,outsideTemp:12,drivingTime:0,cngInit:0,cngReady:false,doorAlarmSeq:0,requestStop:-1,doorWarning:0,retarder:0,retarderActual:0,indicator:0,lights:false,lightMode:0,interiorLights:false,interiorLightPosition:0,pedal:0,steer:0,speed:0,x:0,z:0,yaw:0,elapsed:0,departed:false,next:0,served:0,missed:0,collisions:0,trafficIncidents:0,otherFault:0,uncertainIncidents:0,vehicleResets:0,stopErrors:0,rulesErrors:0,comfortErrors:0,safetyErrors:0,stopQuality:[],lastAcc:0,offroad:false,scores:{safety:100,rules:100,comfort:100,stops:100,schedule:100},dwell:0,boarded:false,doorlessServed:false,done:false,events:[],meters:0};}
export function driveStep(s,dt,keys){
 const up=keys.has('ArrowUp'),down=keys.has('ArrowDown'),q=keys.has('KeyQ'),a=keys.has('KeyA');
 const selected=up&&!down?1:down&&!up?-1:0;
 if(selected){
  const magnitude=Math.max(0,s.pedal*selected);
  s.pedal=selected*clamp(magnitude+(q&&!a?47:a&&!q?-60:0)*dt,0,100);
 }else s.pedal=approach(s.pedal,0,250*dt);
 const steerRate=18-Math.min(8,Math.abs(s.speed)*.5);
 if(keys.has('ArrowLeft')&&!keys.has('ArrowRight'))s.steer=clamp(s.steer-dt*steerRate,-35,35);
 else if(keys.has('ArrowRight')&&!keys.has('ArrowLeft'))s.steer=clamp(s.steer+dt*steerRate,-35,35);
 else if(keys.has('KeyS'))s.steer=0;
 // Steering stays at the selected angle until the player changes it or centres with S.
 advanceCng(s,dt);
 s.doorWarning=Math.max(0,s.doorWarning-dt);
 advancePhotocell(s,dt);
 const doorsClosed=advanceDoorTimers(s,dt);
 const throttle=Math.max(0,s.pedal)/100,brake=Math.max(0,-s.pedal)/100;
 // Door brake interlock: automatic hold stays after closing, then releases with throttle.
 // Manual hold is independent and can only be released by the driver.
 if(s.doors.some(Boolean)||s.demandEnabled)s.stationAuto=true;
 if(s.stationAuto&&!s.demandEnabled&&!s.doors.some(Boolean)&&throttle>.045&&s.engine&&s.gear!==0)s.stationAuto=false;
 if(s.vehicleId==='sor'){
  if(s.battery&&s.stationArmed&&brake>=.98&&Math.abs(s.speed)<.25)s.stationManual=true;
  if(throttle>.045&&s.engine&&s.gear!==0&&!s.demandEnabled&&!s.doors.some(Boolean))s.stationManual=false;
 }
 updateStation(s);
 // Two simplified pneumatic circuits. Compressor and air consumption are tuned for gameplay.
 updateAir(s,dt,brake);
 const locked=s.station||s.parking||!s.airReady||s.doors.some(Boolean);
 const cfg=configFor(s),kmh=Math.abs(s.speed)*3.6;
 updateTransmission(s,kmh,throttle,dt);
 const mechanical=clamp(s.condition/60,.55,1)*(cfg.adBlueTank&&s.adBlue<=.001?.65:1);let drive=s.engine&&s.fuel>0&&!locked&&s.gear!==0 ? s.gear*throttle*mechanical*(s.gear===-1?1.12:cfg.acceleration-[0,.0,.08,.15,.22,.28,.35][s.transmission])*(1-Math.min(.45,Math.abs(s.speed)/50)) :0;
 if(cfg.historical&&drive){
  const v=Math.abs(s.speed),mass=cfg.mass+75*s.passengers,ratio=cfg.final*(s.gear<0?5:cfg.ratios[s.transmission-1]),converter=cfg.articulated?1:1+Math.max(0,1-v/6);
  drive=s.shift17?0:Math.sign(drive)*throttle*mechanical*Math.min(cfg.acceleration*cfg.mass/mass,.84*cfg.kw*1000/(mass*Math.max(v,1)),.84*converter*cfg.nm*ratio/(.5*mass))*clamp((2430-s.rpm)/210,0,1);
 }
 // Blended retarder: pedal creates graduated demand, manual lever is independent.
 // Retarder fades over 5–8 km/h, drops out at 5. Normal friction brakes remain available.
 const requested=!cfg.historical&&s.engine&&throttle<.03&&kmh>5?Math.max(RETARDER_LEVELS[s.retarder]||0,brake*100)*clamp((kmh-5)/3,0,1):0;
 s.retarderActual=kmh<=5?0:approach(s.retarderActual||0,requested,195*dt);
 const retarder=2.6*s.retarderActual/100;
 // Friction makes up remaining requested service braking; don't double the pedal.
 let decel=Math.max(brake*(cfg.historical?(cfg.articulated?3.9:4.1)*cfg.mass/(cfg.mass+30*s.passengers):4.8)*clamp(s.condition/60,.65,1),retarder) + (Math.abs(s.speed)>.025? .12+Math.abs(s.speed)*.012:0);
 if(locked)decel+=5;
 let slope=(!locked&&Math.abs(s.speed)>.15)?clamp(s.grade||0,-.12,.12)*(cfg.historical?9.81:6.5):0;let speed=s.speed+(drive-slope)*dt;
 if(Math.abs(speed)<=decel*dt)speed=0;else speed-=Math.sign(speed)*decel*dt;
 if(Math.abs(s.speed)>.025&&Math.sign(speed)!==Math.sign(s.speed)&&Math.abs(drive)<.2)speed=0;
 if(s.gear===-1)speed=clamp(speed,-5,19.5); else speed=clamp(speed,-5,19.5);
 if(s.offroad)speed=approach(speed,0,1.3*dt);
 let accel=(speed-s.speed)/dt;
 if(Math.abs(speed)>.025){
  const oldH=cfg.articulated?hitchPose(s):null;
  if(cfg.articulated&&s.trailerYaw===null)s.trailerYaw=s.yaw;
  s.yaw+=speed/cfg.wheelbase*Math.tan(s.steer*Math.PI/180)*dt;s.x+=Math.sin(s.yaw)*speed*dt;s.z-=Math.cos(s.yaw)*speed*dt;s.meters+=Math.abs(speed)*dt;
  if(cfg.articulated){
   const hp=hitchPose(s),dx=hp.x-oldH.x,dz=hp.z-oldH.z;
   const rearSteer=cfg.historical?-.45*s.articulation:0;
   s.trailerYaw+=(dx*Math.cos(s.trailerYaw+rearSteer)+dz*Math.sin(s.trailerYaw+rearSteer))/(cfg.trailerAxle*Math.cos(rearSteer));
   const angle=Math.atan2(Math.sin(s.trailerYaw-s.yaw),Math.cos(s.trailerYaw-s.yaw));
   const lim=cfg.historical?35*Math.PI/180:Math.PI*.31;s.articulation=clamp(angle,-lim,lim);s.trailerYaw=s.yaw+s.articulation;
  }
 }
 if(!s.departed&&Math.abs(speed)>.3)s.departed=true;
 s.elapsed+=dt;
 updateVehicleCare(s,dt,speed,throttle,brake,accel);
 if(s.vehicleId==='sor'||s.vehicleId==='crossway'){
  const target=s.engine?82+throttle*17:s.outsideTemp;
  s.oilTemp=approach(s.oilTemp,target,dt*(s.engine?(0.037+throttle*.12)*Math.max(.15,(target-s.oilTemp)/65):.024));
  if(Math.abs(speed)>.25)s.drivingTime+=dt;
 }
 s.speed=speed;if(Math.abs(speed)*3.6<=5)s.retarderActual=0;
 return {doorsClosed,accel,lateral:Math.abs(speed*speed*Math.tan(s.steer*Math.PI/180)/cfg.wheelbase),jerk:Math.abs(accel-s.lastAcc)/dt};
}

export function hitchPose(s){const c=configFor(s);return{x:s.x-Math.sin(s.yaw)*(c.hitch||0),z:s.z+Math.cos(s.yaw)*(c.hitch||0)};}
export function trailerPose(s){const c=configFor(s),h=hitchPose(s),yaw=s.trailerYaw??s.yaw;return {...h,yaw,axleX:h.x-Math.sin(yaw)*(c.trailerAxle||0),axleZ:h.z+Math.cos(yaw)*(c.trailerAxle||0)};}
export function applyDoors(s,indices,open,byDemand=false){
 if(!s.battery)return 'battery';
 if(Math.abs(s.speed)>.25)return 'moving';
 if(open&&!s.airReady)return 'air';
 let changed=false;
 for(const i of indices){if(i<0||i>=s.doors.length)continue;s.doorCloseTimers[i]=0;s.doorAutoClosing[i]=false;s.doorIdle[i]=0;
  if(s.doors[i]!==open){changed=true;const cost=s.engine?.11:.23;s.air2=clamp(s.air2-cost,0,9.5);s.air1=clamp(s.air1-cost*.20,0,9.5);}s.doors[i]=open;if(open){s.requestedDoors[i]=false;s.outsideRequestedDoors[i]=false;if(byDemand)s.demandOpened[i]=true;}else s.demandOpened[i]=false;}
 if(s.doors.some(Boolean)){s.stationAuto=true;updateStation(s);s.speed=0;s.pedal=Math.min(s.pedal,0);}else s.doorWarning=0;
 s.airReady=s.air1>=7.5&&s.air2>=7.5;
 return changed?'ok':'unchanged';
}
export function scheduleDoorClose(s,indices,automatic=false){
 if(!s.battery)return 'battery';if(Math.abs(s.speed)>.25)return 'moving';
 if(!automatic)for(const i of indices)if(s.doors[i])s.doorAutoClosing[i]=false;
 const pending=indices.filter(i=>s.doors[i]&&!s.doorCloseTimers[i]);
 if(!pending.length)return 'unchanged';
 for(const i of pending){s.doorCloseTimers[i]=DOOR_CLOSE_DELAY;s.doorAutoClosing[i]=automatic;}
 s.doorWarning=Math.max(s.doorWarning,DOOR_CLOSE_DELAY);s.doorAlarmSeq++;
 updateStation(s);return 'closing';
}
export function advanceDoorTimers(s,dt){
 const ready=[];
 for(let i=0;i<s.doorCloseTimers.length;i++)if(s.doorCloseTimers[i]>0){
  s.doorCloseTimers[i]=Math.max(0,s.doorCloseTimers[i]-dt);
  if(s.doorCloseTimers[i]<=.000001){s.doorCloseTimers[i]=0;ready.push(i);}
 }
 if(ready.length){const close=[];for(const i of ready){s.doorRetries??=s.doors.map(()=>false);s.doorAttempts=(s.doorAttempts||0)+1;const failChance=clamp((50-s.condition)/100,0,.32),r=demandRandom((s.tripSeed>>>0)+s.doorAttempts*104729+i*7919);
   if(!s.doorRetries[i]&&r<failChance){s.doorRetries[i]=true;s.doorAutoClosing[i]=false;s.doorIdle[i]=0;s.doorFaultSeq=(s.doorFaultSeq||0)+1;s.air2=Math.max(0,s.air2-.10);continue;}
   s.doorRetries[i]=false;close.push(i);
  }if(close.length&&applyDoors(s,close,false)==='ok')return close.length;}

 return 0;
}
export function toggleDoorGroup(s,indices){
 const open=indices.filter(i=>s.doors[i]);
 if(open.length){
  if(open.every(i=>s.doorCloseTimers[i]>0)){for(const i of open){s.doorCloseTimers[i]=0;s.doorAutoClosing[i]=false;s.doorIdle[i]=0;}if(!s.doorCloseTimers.some(v=>v>0))s.doorWarning=0;return 'cancelled';}
  return scheduleDoorClose(s,open);
 }
 return applyDoors(s,indices,true);
}

export function toggleDemand(s){if(configFor(s).historical)return false;
 if(s.vehicleId==='crossway'||!s.battery||Math.abs(s.speed)>.25)return false;
 s.demandEnabled=!s.demandEnabled;
 if(s.demandEnabled){
  s.stationAuto=true;s.pedal=Math.min(s.pedal,0);
  // Re-enabling during a warning cancels the queued demand closure.
  s.demandOpened.forEach((v,i)=>{if(v){s.doorCloseTimers[i]=0;s.doorAutoClosing[i]=false;s.doorIdle[i]=0;}});
  if(!s.doorCloseTimers.some(v=>v>0))s.doorWarning=0;
 }else scheduleDoorClose(s,s.demandOpened.map((on,i)=>on?i:-1).filter(i=>i>=0));
 updateStation(s);return true;
}
export const SOR_CNG_DELAY=4;
export function advanceCng(s,dt){
 if(s.vehicleId!=='sor')return;
 if(!s.battery){s.cngInit=0;s.cngReady=false;return;}
 s.cngInit=Math.min(SOR_CNG_DELAY,s.cngInit+dt);s.cngReady=s.cngInit>=SOR_CNG_DELAY-1e-6;
}
export function tryStartEngine(s){
 if(!s.battery)return 'battery';
 if(s.fuel<=.001)return 'fuel';
 if(s.vehicleId==='sor'&&!s.cngReady)return 'cng';
 s.engine=true;s.pedal=0;return 'ok';
}
export function noteDoorActivity(s,indices){
 if(s.vehicleId!=='sor')return;
 let cancelled=false;for(const i of indices){s.doorIdle[i]=0;if(s.doorAutoClosing[i]){s.doorCloseTimers[i]=0;s.doorAutoClosing[i]=false;cancelled=true;}}
 if(cancelled&&!s.doorCloseTimers.some(v=>v>0))s.doorWarning=0;
}
export function togglePhotocell(s){if(configFor(s).historical)return false;
 if(s.vehicleId!=='sor')return null;
 s.photocellEnabled=!s.photocellEnabled;
 // Reset automatic timers only; manually commanded closures remain active.
 noteDoorActivity(s,s.doors.map((_,i)=>i));return s.photocellEnabled;
}
export function advancePhotocell(s,dt){
 if(s.vehicleId!=='sor'||!s.battery||!s.photocellEnabled)return;
 const closing=[];
 for(let i=0;i<s.doors.length;i++){
  if(!s.doors[i]){s.doorIdle[i]=0;continue;}
  if(s.doorCloseTimers[i]>0)continue;
  s.doorIdle[i]+=dt;
  if(s.doorIdle[i]>=5-1e-6)closing.push(i);
 }
 if(closing.length)scheduleDoorClose(s,closing,true);
}
export function updateStation(s){s.station=!!(s.stationManual||s.stationAuto||s.demandEnabled||s.doors.some(Boolean));return s.station;}
export function setManualStation(s,on){s.stationManual=!!on;if(on&&Math.abs(s.speed)<.6)s.speed=0;return updateStation(s);}
// SOR has an armable H switch; the service brake actually engages the hold.
export function toggleStationArm(s){
 if(s.vehicleId!=='sor')return setManualStation(s,!s.stationManual);
 if(!s.battery)return false;
 s.stationArmed=!s.stationArmed;
 if(!s.stationArmed)s.stationManual=false;
 updateStation(s);return s.stationArmed;
}
export function doorControlAllowed(s,code){return !(['sor','crossway'].includes(s.vehicleId)&&/^(Digit[1-4]|Comma)$/.test(code))&&!(s.vehicleId==='crossway'&&code==='KeyV');}
export function sorDisplayMode(s){return Math.abs(s.speed)<.25&&(s.demandEnabled||s.doors.some(Boolean))?'doors':'drive';}
export function cngTelltale(s){return s.vehicleId==='sor'&&s.battery&&s.cngReady&&!s.engine;}
export function setLightMode(s,mode){if(!s.battery)return false;s.lightMode=clamp(Math.trunc(mode),0,3);s.lights=s.lightMode>0;return true;}
export function adjustLights(s,step=1,high=false){if(!s.battery)return false;const m=s.lightMode||0;if(high){if(m<2)return false;return setLightMode(s,m===3?2:3);}if(m===3&&step>0)return true;return setLightMode(s,clamp(Math.min(m,2)+step,0,2));}
export function updateAir(s,dt,brake=0){
 const consume=brake*.042;
 const leak=clamp((65-s.condition)/100,0,.6);
 s.air1=clamp(s.air1+(s.engine?(configFor(s).historical?(s.vehicleId==='sm11'?.103:.09):.119):-.022)*dt-(consume+leak*.065)*dt,0,9.5);
 s.air2=clamp(s.air2+(s.engine?.106:-.019)*dt-(consume*.5+leak*.075)*dt,0,9.5);
 s.airReady=s.air1>=7.5&&s.air2>=7.5;
 return s.airReady;
}
export function toggleParking(s){
 if(Math.abs(s.speed)>.25)return 'moving';
 if(s.parking&&!s.engine)return 'engine';
 if(s.parking&&!s.airReady)return 'air';
 s.parking=!s.parking;if(s.parking){s.speed=0;s.pedal=Math.min(s.pedal,0);}return 'ok';
}
export function changeRetarder(s,delta){if(configFor(s).historical)return 0;s.retarder=clamp(s.retarder+delta,0,4);return s.retarder;}
export function gearLabel(s){return s.gear===1?(s.manual?'M':'D')+Math.max(1,s.transmission):s.gear===-1?'R':'N';}
export function updateTransmission(s,kmh,throttle,dt){
 const c=configFor(s);
 if(c.historical){
  const n=c.ratios.length,base=kmh/3.6*60*c.final/Math.PI,old=s.transmission;
  let g=clamp(old||1,1,n);
  if(!s.manual){if(g<n&&base*c.ratios[g-1]>1600+throttle*480)g++;else if(g>1&&base*c.ratios[g-2]<1430)g--}
  s.transmission=s.gear===1?g:0;
  if(old&&old!==s.transmission)s.shift17=n===2?.14:.38;
  s.shift17=Math.max(0,(s.shift17||0)-dt);
  s.rpm=approach(s.rpm||0,s.engine?Math.min(2500,Math.max(630+throttle*420,s.gear===0?throttle*2250:base*(s.gear<0?5:c.ratios[g-1]))):0,1750*dt);return;
 }
 if(s.gear!==1)s.transmission=0;
 else {const thresholds=[0,0,11,21,32,44,55];let g=clamp(s.transmission||1,1,6);
  while(g<6&&kmh>thresholds[g+1]+throttle*5)g++;
  while(g>1&&kmh<thresholds[g]-3)g--;
  s.transmission=g;}
 let rpm=s.engine?650+throttle*450:0;if(s.engine&&s.gear===1)rpm=650+throttle*360+Math.max(0,kmh-[0,0,10,19,29,41,52][Math.max(1,s.transmission)])*55;if(s.engine&&s.gear===-1)rpm=650+throttle*500+kmh*30;
 s.rpm=approach(s.rpm||0,clamp(rpm,0,2400),1700*dt);
}
export function demandRandom(seed){let n=(Number(seed)>>>0)^0x9e3779b9;n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97);return ((n^(n>>>15))>>>0)/4294967296;}
export function passengerCount(seed,index,weight=1){const n=(Math.abs(Number(index)||0)+(seed>>>0))%11;if(n%4===0)return 0;return Math.min(20,Math.max(0,Math.round((1+n%5)*weight)));}
export function seedDemand(s,stopIndex,terminal=false,profile=null){if(s.emptyRun){clearDemand(s);s.requestStop=stopIndex;return;}
 if(s.requestStop===stopIndex)return;
 s.requestStop=stopIndex;const n=(Math.abs(Number(stopIndex)||0)+(s.tripSeed>>>0))%11;
 s.alightCount=terminal?s.passengers:s.passengers>0&&n%4!==1?Math.min(s.passengers,1+n%4):0;
 s.boardCount=terminal||n%4===0?0:1+n%5;
 if(profile){const seq=profile.sequence??stopIndex,weights=profile.weights||null; s.passengerDestinations??=[];
  // Untracked riders (e.g. migrated legacy state) still receive a sensible destination.
  while(s.passengerDestinations.length<s.passengers)s.passengerDestinations.push(seq+1+Math.floor(demandRandom(s.tripSeed+s.passengerDestinations.length*17)*3));
  s.alightCount=terminal?s.passengers:s.passengerDestinations.filter(i=>i<=seq).length;
  s.boardCount=terminal?0:Math.min(passengerCount(s.tripSeed,stopIndex,profile.weight??1),configFor(s).capacity-s.passengers+s.alightCount);
  s.plannedBoard=[];
  for(let j=0;j<s.boardCount;j++){const rand=demandRandom((s.tripSeed>>>0)+seq*5023+j*139),future=weights?weights.slice(seq+1):null;
   if(future?.length){const total=future.reduce((a,b)=>a+Math.max(.15,b),0);let q=rand*total,k=0;for(;k<future.length-1;k++){q-=Math.max(.15,future[k]);if(q<=0)break;}s.plannedBoard.push(seq+1+k);}
   else s.plannedBoard.push(seq+1+Math.floor(rand*5));
  }s.demandNextSequence=seq;
 }else{s.boardCount=Math.min(s.boardCount,configFor(s).capacity-s.passengers+s.alightCount);s.plannedBoard=[];}

 s.stopRequested=s.alightCount>0;
 s.requestedDoors=s.doors.map(()=>false);
 s.outsideRequestedDoors=s.doors.map(()=>false);
 // Interior STOP comes only from onboard passengers.
 if(s.alightCount>0){
  const choices=s.doors.length-1;
  for(let j=0;j<s.alightCount;j++)s.requestedDoors[1+((n+j*3)%choices)]=true;
 }
 if(s.boardCount>0){for(let i=0;i<Math.min(s.boardCount,2);i++)s.outsideRequestedDoors[(n+i*2)%s.doors.length]=true;}
 // An occasional real boarding/alighting request at the designated centre door only.
 s.accessibleRequest=null;
 if(s.vehicleId==='sor'&&(s.alightCount||s.boardCount)&&n%5===0){
  s.accessibleRequest=['wheelchair','pram','mobility'][((s.tripSeed>>>0)+stopIndex)%3];
  (s.boardCount?s.outsideRequestedDoors:s.requestedDoors)[1]=true;
 }
}
export function completePassengers(s){
 const exited=Math.min(s.passengers,s.alightCount);
 s.carried+=exited;s.earned+=exited*(s.fareRate??1); // Reward per completed passenger journey.
 s.passengers=clamp(s.passengers-exited+s.boardCount,0,configFor(s).capacity);
 if(s.passengerDestinations?.length||s.plannedBoard?.length){s.passengerDestinations=(s.passengerDestinations||[]).filter(i=>i>s.demandNextSequence);s.passengerDestinations.push(...(s.plannedBoard||[]));s.passengerDestinations=s.passengerDestinations.slice(0,s.passengers);}s.plannedBoard=[];

 s.alightCount=0;s.boardCount=0;s.stopRequested=false;s.accessibleRequest=null;s.requestedDoors=s.doors.map(()=>false);s.outsideRequestedDoors=s.doors.map(()=>false);
}
export function clearDemand(s){s.accessibleRequest=null;s.requestStop=-1;s.requestedDoors=s.doors.map(()=>false);s.outsideRequestedDoors=s.doors.map(()=>false);s.stopRequested=false;s.alightCount=0;s.boardCount=0;s.plannedBoard=[];}
export function openRequestedDoors(s,atStop){if(!atStop||!s.demandEnabled||s.boarded)return 'unchanged';const requested=s.requestedDoors.map((v,i)=>v||s.outsideRequestedDoors[i]?i:-1).filter(i=>i>=0);return requested.length?applyDoors(s,requested,true,true):'unchanged';}
export function activateDoorWarning(s){if(!s.battery||!s.doors.some(Boolean))return false;s.doorWarning=Math.max(s.doorWarning,2.2);s.doorAlarmSeq++;return true;}
export function stopDwell(s,dt,here){
 if(!here||Math.abs(s.speed)>=.2){if(!s.boarded)s.dwell=0;return null;}
 const doors=s.doors.some(Boolean);
 if(s.boarded){
  if(!s.doorlessServed||!doors)return null;
  s.boarded=false;s.doorlessServed=false;s.dwell=0;
 }
 const emptyDemand=s.demandEnabled&&!s.stopRequested&&!s.requestedDoors.some(Boolean)&&!s.outsideRequestedDoors.some(Boolean)&&s.boardCount===0;
 if(!doors&&!emptyDemand){s.dwell=0;return null;}
 // Doorless V counts as a valid stop, but never invents boarding or fare.
 if(doors&&(s.alightCount>0||s.boardCount>0))noteDoorActivity(s,s.doors.map((on,i)=>on?i:-1).filter(i=>i>=0));
 s.dwell+=dt;const needed=doors?3.5:0;
 if(s.dwell<needed)return null;
 if(doors)completePassengers(s);s.doorlessServed=!doors;
 s.boarded=true;return doors?'passengers':'demand';
}
export function resetVehicleSystems(s){
 if(Math.abs(s.speed)>.25)return false;
 const fresh=resetState(s.vehicleId),preserve=['damage','paint17','emptyRun','manual','vehicleId','fuel','adBlue','condition','dirt','odometer','serviceCost','serviceLog','serviceDistance','serviceTime','serviceElapsed','trailerYaw','articulation','x','z','y','grade','roll','trailerGrade','trailerRoll','yaw','carried','earned','fareRate','earlyFines','ticketRevenue','passengers','passengerDestinations','plannedBoard','demandNextSequence','stopRequested','alightCount','boardCount','tripSeed','requestedDoors','outsideRequestedDoors','accessibleRequest','requestStop','elapsed','oilTemp','outsideTemp','drivingTime','departed','next','served','missed','collisions','trafficIncidents','otherFault','uncertainIncidents','stopErrors','rulesErrors','comfortErrors','safetyErrors','stopQuality','scores','dwell','boarded','doorlessServed','done','events','meters','offroad'];
 const keep=Object.fromEntries(preserve.map(k=>[k,s[k]]));
 if(!s.boarded&&s.alightCount>0){
  keep.requestedDoors=s.requestedDoors.map((v,i)=>v||s.demandOpened[i]);
  if(!keep.requestedDoors.some(Boolean))keep.requestedDoors[1]=true;
 }if(!s.boarded&&s.boardCount>0&&!keep.outsideRequestedDoors.some(Boolean))keep.outsideRequestedDoors=s.doors.map((_,i)=>i===0);const resets=(s.vehicleResets||0)+1,alarmSeq=s.doorAlarmSeq||0;
 // Preserve persons, route position and trip; reset only the vehicle's systems.
 Object.assign(s,fresh,keep,{vehicleResets:resets,doorAlarmSeq:alarmSeq});
 if(!s.boarded)s.dwell=0;
 return true;
}
export function driveBlock(s){
 if(!s.battery)return 'Batérie sú vypnuté.';
 if(s.fuel<=.001)return 'Prázdna nádrž. Vozidlo potrebuje doplniť palivo na Podháji.';
 if(!s.engine)return s.vehicleId==='sor'&&!s.cngReady?'Čakaj na oranžovú kontrolku CNG →←.':'Motor nebeží. Stlač Q.';
 if(!s.airReady)return 'Počkaj na vzduch v oboch okruhoch.';
 if(s.parking)return 'Uvoľni parkovaciu brzdu (Ctrl + R).';
 if(s.demandEnabled)return 'Vypni dopyt (V).';
 if(s.doors.some(Boolean))return s.doorCloseTimers.some(v=>v>0)?'Dvere sa zatvárajú.':'Zatvor všetky dvere.';
 if(s.stationManual&&s.vehicleId!=='sor')return 'Uvoľni staničnú brzdu (medzerník).';
 if(s.gear===0)return 'Zaraď D (R) alebo spiatočku (W).';
 return '';
}

export function score(s){return Math.round(Object.entries(SCORE_WEIGHTS).reduce((sum,[k,w])=>sum+clamp(s.scores[k],0,100)*w,0));}
export function finalResult(s,total,planned=24*60){const delay=Math.max(0,Math.round(s.elapsed-planned));s.scores.schedule=clamp(100-Math.max(0,delay)/12,0,100);const points=score(s),reasons=[];if(s.served!==total||s.missed>0)reasons.push('Neobslúžené zastávky '+(total-s.served));if(delay>240)reasons.push('Meškanie '+signedTime(delay)+' (limit 4 min)');if(points<75)reasons.push('Hodnotenie '+points+' % (minimum 75 %)');if(s.collisions>=3)reasons.push('Opakované zavinené kontakty / záchrany ('+s.collisions+')');return {delay,score:points,passed:!reasons.length,reasons};}
export function signedTime(seconds){const n=Math.round(seconds);return (n<0?'−':'+')+Math.floor(Math.abs(n)/60).toString().padStart(2,'0')+':'+(Math.abs(n)%60).toString().padStart(2,'0');}
// Campaign progression: all three conditions are checked atomically.
export const CAREER_FLEET21=[
 {id:'sm11',price:350,km:10,pax:40,era:0},
 {id:'ik08',price:450,km:18,pax:80,era:1},
 {id:'ik10',price:650,km:30,pax:140,era:1},
 {id:'crossway',price:1250,km:65,pax:300,era:2},
 {id:'urbanway',price:0,km:0,pax:0,era:3},
 {id:'sor',price:2500,km:155,pax:700,era:3}
];
export function canPurchase21(c,id){const t=CAREER_FLEET21.find(v=>v.id===id);return !!t&&!c.failed&&!c.owned[id]&&c.balance>=t.price&&c.km>=t.km&&c.carried>=t.pax;}
export function purchase21(c,id){if(!canPurchase21(c,id))return false;c.balance-=CAREER_FLEET21.find(v=>v.id===id).price;c.owned[id]=true;return true;}
export function fleetEra21(id){return CAREER_FLEET21.find(v=>v.id===id)?.era??3;}
export function normalizeMirror22(a={}){return {yaw:clamp(Number(a?.yaw)||0,-.10,.10),pitch:clamp(Number(a?.pitch)||0,-.10,.10)};}
export const newCareer=()=>({mirrorAdjustments:{},progression:24,km:0,balance:200,trialPassed:false,failed:false,owned:{urbanway:true},fleet:{},carried:0,forward:false,reverse:false,bestForward:0,bestReverse:0,qualifications:{},variantQualifications:{},variantGroupRewards:{},variantMigration:0,awardedTrips:[]});
export function normalizeCareer(value){
 const c=newCareer();if(!value||typeof value!=='object')return c;
 for(const k of ['carried','bestForward','bestReverse'])c[k]=Math.max(0,Number(value[k])||0);c.balance=Number.isFinite(value.balance)?value.balance:200;c.trialPassed=value.trialPassed===true||value.forward===true||value.reverse===true;c.failed=value.failed===true||c.balance<=-100;c.owned={urbanway:true};
 // Correct the unintended free ŠM starter on an untouched 0.10.021–023 save only.
 const unusedStarter=value.progression===21&&!c.trialPassed&&!c.failed&&!value.km&&!c.carried&&c.balance===200&&!Object.keys(value.fleet||{}).length&&!Object.keys(value.qualifications||{}).length&&Object.keys(value.owned||{}).filter(id=>value.owned[id]===true).every(id=>id==='sm11')&&!(value.awardedTrips||[]).length;
 for(const id of Object.keys(BUS_CONFIG))if(value.owned?.[id]===true&&!(unusedStarter&&id==='sm11'))c.owned[id]=true;
 if(value.owned?.ikarus)c.owned.ik08=true;
 c.km=Math.max(0,Number.isFinite(value.km)?value.km:Object.values(value.fleet||{}).reduce((a,v)=>a+Math.max(0,Number(v?.odometer)||0),0));
 for(const k of ['forward','reverse'])c[k]=value[k]===true;
 for(const id of Object.keys(BUS_CONFIG)){const a=value.mirrorAdjustments?.[id];if(a&&typeof a==='object'){c.mirrorAdjustments[id]={};for(const side of [-1,1])if(a[side])c.mirrorAdjustments[id][side]=normalizeMirror22(a[side]);}}
 for(const id of Object.keys(BUS_CONFIG)){if(value.fleet&&value.fleet[id])c.fleet[id]=normalizeVehicleCare(id,value.fleet[id]);}
 for(const id of Object.keys(value.qualifications||{})){const q=value.qualifications?.[id];if(q)c.qualifications[id]={forward:q.forward===true,reverse:q.reverse===true,bestForward:Number(q.bestForward)||0,bestReverse:Number(q.bestReverse)||0};}
 c.variantMigration=value.variantMigration===1?1:0;
 c.variantQualifications=Object.fromEntries(Object.entries(value.variantQualifications||{}).filter(([id,q])=>/^[a-zA-Z0-9:_-]{1,160}$/.test(id)&&q&&typeof q==='object').map(([id,q])=>[id,{passed:q.passed===true,best:clamp(Number(q.best)||0,0,100)}]));
 c.variantGroupRewards=Object.fromEntries(Object.entries(value.variantGroupRewards||{}).filter(([id,q])=>/^[a-zA-Z0-9_-]{1,30}$/.test(id)&&!['__proto__','constructor','prototype'].includes(id)&&q===true));
 c.awardedTrips=Array.isArray(value.awardedTrips)?value.awardedTrips.filter(v=>typeof v==='string').slice(-100):[];
 return c;
}
export function completeCareerTrip(c,s,direction,training,result,tripId,line="10",variant=null){
 if(c.awardedTrips.includes(tripId))return false;
 c.awardedTrips.push(tripId);c.awardedTrips=c.awardedTrips.slice(-100);
 c.balance+=s.earned;c.carried+=s.carried;
 if(training&&variant){c.variantQualifications??={};const q=c.variantQualifications[variant]??={passed:false,best:0};q.passed=q.passed||result.passed===true;q.best=Math.max(q.best,result.score);}
 else if(training){const key=direction==='reverse'?'reverse':'forward',best=key==='reverse'?'bestReverse':'bestForward';const q=line==="10"?c:(c.qualifications[line]??={forward:false,reverse:false,bestForward:0,bestReverse:0});q[key]=q[key]||result.passed;q[best]=Math.max(q[best],result.score);}
 return true;
}

// Vehicle economy is gameplay-balanced, not a workshop specification or real tariff.
export const SERVICE_PRICES={wash:15,inspection:18,repair:30,adBlue:.75};
export function normalizeVehicleCare(id,value={}){const c=BUS_CONFIG[id]||BUS_CONFIG.urbanway,fallback={fuel:c.tank*(id==='sor'?.30:.8),adBlue:c.adBlueTank||0,condition:id==='sor'?30:100,dirt:0,odometer:0};const n=(k,min,max)=>clamp(Number.isFinite(Number(value[k]))&&value[k]!==null?Number(value[k]):fallback[k],min,max);return {...(value.damage?.[1]&&value.damage?.[-1]?{damage:structuredClone(value.damage)}:{}),fuel:n('fuel',0,c.tank),adBlue:n('adBlue',0,c.adBlueTank||0),condition:n('condition',0,100),dirt:n('dirt',0,100),odometer:n('odometer',0,1e9)};}
export function restoreVehicleCare(s,career){Object.assign(s,normalizeVehicleCare(s.vehicleId,career.fleet?.[s.vehicleId]));return s;}
export function storeVehicleCare(s,career){career.fleet??={};career.fleet[s.vehicleId]=normalizeVehicleCare(s.vehicleId,s);}
export function updateVehicleCare(s,dt,speed,throttle,brake,accel){const c=configFor(s),km=Math.abs(speed)*dt/1000;s.odometer+=km;s.serviceDistance+=km;
 s.dirt=clamp(s.dirt+km*.50,0,100);s.condition=clamp(s.condition-km*(.055+Math.max(0,Math.abs(accel)-2)*.025),0,100);
 if(s.engine){const used=dt/3600*c.idle+km*c.consumption*(.75+throttle*.6+Math.max(0,s.grade||0)*2);s.fuel=Math.max(0,s.fuel-used);if(c.adBlueTank)s.adBlue=Math.max(0,s.adBlue-used*.045);if(s.fuel<=.001){s.fuel=0;s.engine=false;s.pedal=0;}}
}
export function serviceQuote(s,kind){const c=configFor(s);if(kind==='fuel'){let qty=Math.max(0,c.tank-s.fuel);return {quantity:qty,price:qty*c.fuelPrice};}if(kind==='adBlue'){let qty=Math.max(0,c.adBlueTank-s.adBlue);return {quantity:qty,price:qty*SERVICE_PRICES.adBlue};}if(kind==='wash')return {quantity:s.dirt,price:s.dirt>.1?SERVICE_PRICES.wash:0};if(kind==='inspection')return {quantity:Math.max(0,100-s.condition),price:s.condition<99.9?SERVICE_PRICES.inspection:0};return {quantity:0,price:0};}
export function performService(s,kind,wallet,sandbox=false,amount=null){const cfg=configFor(s);if(s.engine||!s.parking||Math.abs(s.speed)>.15)return {ok:false,reason:'secure'};if(kind==='adBlue'&&!cfg.adBlueTank)return {ok:false,reason:'unsupported'};
 let q=serviceQuote(s,kind);if(kind==='fuel'||kind==='adBlue'){q.quantity=Math.min(q.quantity,amount===null?Infinity:Math.max(0,amount),sandbox?Infinity:Math.max(0,wallet.balance)/(kind==='fuel'?cfg.fuelPrice:SERVICE_PRICES.adBlue));q.price=q.quantity*(kind==='fuel'?cfg.fuelPrice:SERVICE_PRICES.adBlue);}
 q.price=Math.floor(q.price*100+1e-7)/100;if(q.quantity<.001||q.price<=0)return {ok:false,reason:'nothing'};if(!sandbox&&wallet.balance+1e-8<q.price)return {ok:false,reason:'funds'};
 if(kind==='fuel')s.fuel=Math.min(cfg.tank,s.fuel+q.quantity);else if(kind==='adBlue')s.adBlue=Math.min(cfg.adBlueTank,s.adBlue+q.quantity);else if(kind==='wash')s.dirt=0;else if(kind==='inspection'){s.condition=100;s.doorRetries=s.doors.map(()=>false);}else return {ok:false,reason:'unsupported'};
 if(!sandbox){wallet.balance=Math.max(0,Math.round((wallet.balance-q.price)*100)/100);s.serviceCost+=q.price;storeVehicleCare(s,wallet);}s.serviceLog.push({kind,quantity:q.quantity,price:sandbox?0:q.price});return {ok:true,quantity:q.quantity,price:sandbox?0:q.price};
}
export function prepareNextTrip(s){const fresh=resetState(s.vehicleId),preserve=['damage','paint17','emptyRun','manual','vehicleId','fuel','adBlue','condition','dirt','odometer','serviceCost','serviceLog','serviceDistance','serviceTime','serviceElapsed','battery','engine','cngInit','cngReady','photocellEnabled','air1','air2','airReady','lights','lightMode','interiorLights','interiorLightPosition','indicator','stationArmed','oilTemp','outsideTemp','drivingTime'];const keep=Object.fromEntries(preserve.map(k=>[k,s[k]]));Object.assign(fresh,keep,{serviceElapsed:(s.serviceElapsed||0)+s.elapsed,parking:true,station:s.vehicleId!=='sor',stationManual:s.vehicleId!=='sor',gear:0,transmission:0,pedal:0,steer:0});return fresh;}
// Vehicle collision geometry; each section is an oriented rectangle. Contact normal
// is the minimum-penetration separating axis, pointing from bus to car.
export function busSections(s){
 const cfg=configFor(s),section=(x,z,yaw,front,rear,id)=>{const a=(front-rear)/2;return{x:x+Math.sin(yaw)*a,z:z-Math.cos(yaw)*a,yaw,halfL:(front+rear)/2,halfW:1.26,id};};
 const r=[section(s.x,s.z,s.yaw,cfg.front,cfg.articulated?cfg.hitch:cfg.rear,'front')];
 if(cfg.articulated){const h=trailerPose(s);r.push(section(h.x,h.z,h.yaw,0,cfg.rear-cfg.hitch,'trailer'));}return r;
}
export function carSection(c){return{x:c.x,z:c.z,yaw:c.yaw,halfL:c.length?c.length/2:2.05,halfW:c.width?c.width/2:.88};}
export function overlapContact(a,b){
 const fa=[Math.sin(a.yaw),-Math.cos(a.yaw)],ra=[Math.cos(a.yaw),Math.sin(a.yaw)],fb=[Math.sin(b.yaw),-Math.cos(b.yaw)],rb=[Math.cos(b.yaw),Math.sin(b.yaw)],dx=b.x-a.x,dz=b.z-a.z;
 const dot=(u,v)=>u[0]*v[0]+u[1]*v[1];let min=Infinity,normal=null;
 for(const axis of [fa,ra,fb,rb]){
  const dist=dx*axis[0]+dz*axis[1],radius=a.halfL*Math.abs(dot(fa,axis))+a.halfW*Math.abs(dot(ra,axis))+b.halfL*Math.abs(dot(fb,axis))+b.halfW*Math.abs(dot(rb,axis));
  const pen=radius-Math.abs(dist);if(pen<=0)return null;if(pen<min){min=pen;const sign=dist>=0?1:-1;normal=[axis[0]*sign,axis[1]*sign];}
 }return{normal,penetration:min};
}
export function judgeContact(busNow,busBefore,carNow,carBefore,dt,busSpeed=0){
 const contact=overlapContact(busNow,carNow);
 if(!contact)return null;
 if(!busBefore||!carBefore||dt<=0)return {fault:'uncertain',...contact};
 const [nx,nz]=contact.normal;
 const busApproach=((busNow.x-busBefore.x)*nx+(busNow.z-busBefore.z)*nz)/dt;
 const carApproach=-((carNow.x-carBefore.x)*nx+(carNow.z-carBefore.z)*nz)/dt;
 const busMotion=Math.hypot(busNow.x-busBefore.x,busNow.z-busBefore.z)/dt,carMotion=Math.hypot(carNow.x-carBefore.x,carNow.z-carBefore.z)/dt;
 let fault='uncertain';
 if(busMotion<.35&&Math.abs(busSpeed)<.5&&carMotion>.5)fault='ai';
 else if(carMotion<.25&&busApproach>.55)fault='driver';
 else if(carApproach>.7&&carApproach>Math.max(.25,busApproach)*2.1)fault='ai';
 else if(busApproach>.7&&busApproach>Math.max(.25,carApproach)*2.1)fault='driver';
 return {fault,busApproach,carApproach,...contact};
}

// Local traffic safety: use the actual oriented vehicle footprint, independent of AI lane IDs.
export function localTrafficBoxes(actor,player,vehicles,radius=55){
 const near=p=>Math.abs((p.y??0)-(actor.y??0))<2.4&&Math.hypot(p.x-actor.x,p.z-actor.z)<radius;
 return [...busSections(player).map(p=>({...p,y:player.y,speed:Math.max(0,player.speed)})),...vehicles.filter(v=>v&&v!==actor&&near(v)).map(v=>({...carSection(v),y:v.y,speed:Math.max(0,v.speed||0)}))].filter(near);
}
export function localTrafficLimit(actor,boxes,target){
 const a=carSection(actor),fx=Math.sin(a.yaw),fz=-Math.cos(a.yaw);
 for(const b of boxes){const dx=b.x-a.x,dz=b.z-a.z,along=dx*fx+dz*fz,lat=Math.abs(-fz*dx+fx*dz),cos=Math.cos(b.yaw-a.yaw),sin=Math.abs(Math.sin(b.yaw-a.yaw)),extent=b.halfL*Math.abs(cos)+b.halfW*sin,wide=b.halfW*Math.abs(cos)+b.halfL*sin;
  if(along>0&&along<45&&lat<a.halfW+wide+.3){const gap=along-a.halfL-extent-2.0,lead=Math.max(0,b.speed*cos);target=Math.min(target,Math.sqrt(Math.max(0,lead*lead+2*3.5*Math.max(0,gap))),Math.max(0,lead+gap*.65));}
  if(Math.abs(cos)<.85&&along>0){for(const t of [.4,.8,1.25,1.8]){const next={...a,x:a.x+fx*target*t,z:a.z+fz*target*t},other={...b,x:b.x+Math.sin(b.yaw)*b.speed*t,z:b.z-Math.cos(b.yaw)*b.speed*t};if(overlapContact(next,other)){target=Math.min(target,Math.max(0,(along-a.halfL-extent-1)/Math.max(t,.4)));break;}}}
 }return target;
}
export function localTrafficBlocked(actor,before,boxes){
 const a=carSection(actor);for(const b of boxes){if(Math.abs((actor.y??0)-(b.y??0))>2.4)continue;const padded={...b,halfW:b.halfW+.12,halfL:b.halfL+.18},now=overlapContact(a,padded);if(!now)continue;const old=overlapContact(carSection(before),padded);if(!old||now.penetration>old.penetration+.015)return true;}return false;
}
