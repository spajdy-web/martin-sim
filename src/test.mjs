import assert from 'node:assert/strict';
import * as S from './engine/simulation.mjs';
const {resetState,driveStep,setManualStation,toggleDoorGroup,toggleDemand,seedDemand,openRequestedDoors,completePassengers,clearDemand,changeRetarder,retarderPercent,gearLabel,updateTransmission,toggleParking,resetVehicleSystems,stopDwell,advanceDoorTimers,judgeContact,carSection,busSections,finalResult,newCareer,completeCareerTrip,normalizeCareer}=S;
const charged=(id)=>{const s=resetState(id);s.air1=s.air2=9.5;s.airReady=true;s.parking=false;s.battery=s.engine=true;s.gear=1;setManualStation(s,false);return s;};
const step=(s,keys,sec)=>{for(let i=0;i<Math.round(sec*60);i++)driveStep(s,1/60,new Set(keys));};
let s=charged();step(s,['ArrowUp','KeyQ'],2);assert(s.speed>0&&s.departed);
let original=s.pedal;step(s,['ArrowUp'],.3);assert.equal(s.pedal,original);step(s,['ArrowUp','KeyA'],.5);assert(s.pedal<original&&s.pedal>0);step(s,[],.5);assert.equal(s.pedal,0);
let before=s.speed;step(s,['ArrowDown','KeyQ'],.7);assert(s.pedal<0&&s.speed<before);step(s,[],.5);assert.equal(s.pedal,0);
s=charged('ikarus');assert.equal(s.doors.length,4);s.pedal=90;step(s,['ArrowUp'],3);const y=s.yaw;step(s,['ArrowUp','ArrowRight'],1.2);assert(Math.abs(s.articulation)>.01&&s.yaw>y);const hp=S.trailerPose(s);assert(Math.abs(Math.hypot(hp.axleX-hp.x,hp.axleZ-hp.z)-S.configFor(s).trailerAxle)<1e-8);
let steer=s.steer;step(s,[],.2);assert.equal(s.steer,steer);step(s,['KeyS'],.1);assert.equal(s.steer,0);s.speed=0;s.gear=-1;s.pedal=70;step(s,['ArrowUp'],2);assert(s.speed<0&&Number.isFinite(s.trailerYaw));
s=charged();s.speed=18;s.pedal=-20;step(s,['ArrowDown'],.25);const mild=retarderPercent(s);assert(mild>0&&mild<=20);s.pedal=-60;step(s,['ArrowDown'],.3);assert(retarderPercent(s)>mild&&retarderPercent(s)<=60);
s=charged();s.speed=12;changeRetarder(s,9);assert.equal(s.retarder,4);step(s,[],.5);assert(s.speed<12&&retarderPercent(s)>0);s.speed=1.30;s.retarderActual=70;step(s,[],.1);assert.equal(retarderPercent(s),0);assert(s.speed>1);s.pedal=-80;step(s,['ArrowDown'],1);assert.equal(s.speed,0);assert.equal(retarderPercent(s),0);
s=charged();updateTransmission(s,66,.3,.1);assert.equal(gearLabel(s),'D6');updateTransmission(s,0,0,.1);assert.equal(gearLabel(s),'D1');s.gear=0;updateTransmission(s,0,0,.1);assert.equal(gearLabel(s),'N');
console.log('PASS: driving, kinematics, gearbox, retarder cut-off below 5 km/h and service brake.');

s=charged('ikarus');assert.equal(toggleDoorGroup(s,[0]),'ok');assert(s.doors[0]&&s.station);const startAlarm=s.doorAlarmSeq;
assert.equal(toggleDoorGroup(s,[0]),'closing');assert.equal(s.doorAlarmSeq,startAlarm+1);assert(s.doors[0]);
step(s,['ArrowUp','KeyQ'],1.0);assert(s.doors[0]&&s.speed===0&&s.station);
step(s,[],.7);assert(!s.doors[0]&&s.station);step(s,['ArrowUp','KeyQ'],1);assert(s.speed>0&&!s.station);
for(const vehicle of ['urbanway','ikarus']){let c=charged(vehicle),doors=c.doors.map((_,i)=>i);assert.equal(toggleDoorGroup(c,doors),'ok');assert(c.doors.every(Boolean));assert.equal(toggleDoorGroup(c,doors),'closing');assert(c.doors.every(Boolean)&&c.doorCloseTimers.every(v=>v>0));step(c,[],1.65);assert(c.doors.every(v=>!v));}
s=charged('ikarus');s.passengers=7;seedDemand(s,5,true);const request=s.requestedDoors.slice();assert(toggleDemand(s));openRequestedDoors(s,true);assert.deepEqual(s.doors,request);
toggleDoorGroup(s,[0]);assert(s.doors[0]);assert(toggleDemand(s));assert(s.doors.some(Boolean)&&!s.demandEnabled);assert(s.doorCloseTimers.slice(1).some(v=>v>0));step(s,[],1.65);assert(s.doors[0]&&s.doors.slice(1).every(v=>!v));toggleDoorGroup(s,[0]);step(s,[],1.65);assert(!s.doors.some(Boolean));step(s,['ArrowUp','KeyQ'],1.3);assert(s.speed>0&&!s.station);
s=charged();s.passengers=0;seedDemand(s,4);assert(!s.stopRequested&&!s.requestedDoors.some(Boolean));toggleDemand(s);assert.equal(stopDwell(s,0,true),'demand');assert(s.boarded&&s.doorlessServed&&s.earned===0&&s.passengers===0);toggleDemand(s);assert(s.boarded&&!s.demandEnabled);
s=charged();s.passengers=0;seedDemand(s,3);assert(s.boardCount>0&&!s.stopRequested&&!s.requestedDoors.some(Boolean)&&s.outsideRequestedDoors.some(Boolean));toggleDemand(s);assert.equal(stopDwell(s,0,true),null);assert.equal(openRequestedDoors(s,true),'ok');assert(s.doors.some(Boolean));assert.equal(stopDwell(s,3.5,true),'passengers');assert(s.passengers>0&&!s.stopRequested);
s=charged();s.passengers=3;seedDemand(s,8,true);toggleDemand(s);assert.equal(stopDwell(s,5,true),null,'alighting needs doors');openRequestedDoors(s,true);assert.equal(stopDwell(s,3.5,true),'passengers');assert.equal(s.earned,3);assert.equal(s.passengers,0);assert.equal(stopDwell(s,5,true),null,'no repeated fare');
s=charged();toggleDoorGroup(s,[0]);toggleDoorGroup(s,[0]);assert(s.doorCloseTimers[0]>0);toggleDoorGroup(s,[0]);assert.equal(s.doorCloseTimers[0],0);step(s,[],2);assert(s.doors[0]);S.activateDoorWarning(s);assert(s.doorWarning>0&&!s.doorCloseTimers.some(v=>v>0));
console.log('PASS: automatic warning, 1.6-second close, cancellation, selective V close, doorless stop without phantom fares.');

s=resetState();s.battery=s.engine=true;s.gear=1;setManualStation(s,false);assert.equal(toggleParking(s),'air');step(s,['ArrowUp','KeyQ'],2);assert.equal(s.speed,0);step(s,[],7);assert(!s.airReady);step(s,[],15);assert(s.airReady&&s.parking);assert.equal(toggleParking(s),'ok');step(s,['ArrowUp','KeyQ'],1.5);assert(s.speed>0);
s=charged();s.engine=false;s.parking=true;let pressure=s.air2;step(s,[],1);const leak=pressure-s.air2;pressure=s.air2;assert.equal(toggleDoorGroup(s,[0,1,2]),'ok');assert(pressure-s.air2>leak*5);assert.equal(toggleParking(s),'engine');
s=charged('ikarus');s.x=3;s.z=4;s.yaw=.5;s.trailerYaw=.3;s.articulation=-.2;s.passengers=17;s.earned=9;s.carried=9;s.elapsed=167;s.next=8;s.served=8;s.collisions=2;s.scores.safety=72;s.demandEnabled=true;s.doors[1]=true;s.doorCloseTimers[1]=.9;s.requestedDoors[2]=true;s.stopRequested=true;
assert(resetVehicleSystems(s));assert(!s.engine&&!s.battery&&s.parking&&s.station&&!s.demandEnabled&&!s.doors.some(Boolean)&&!s.doorCloseTimers.some(v=>v>0));assert.equal(s.passengers,17);assert.equal(s.earned,9);assert.equal(s.next,8);assert.equal(s.elapsed,167);assert.equal(s.trailerYaw,.3);assert.equal(s.collisions,2);assert.equal(s.scores.safety,72);assert(s.requestedDoors[2]&&s.stopRequested);s.speed=2;assert(!resetVehicleSystems(s));
console.log('PASS: cold start, slower compressor, door air consumption, mechanical reset preserves route, score and passengers.');

// Forward bus at origin pointing up, car approaches from side.
s=charged();const bus=busSections(s)[0];const car={x:1.9,z:-2.5,yaw:Math.PI*1.5,halfW:.88,halfL:2.05};
let h=judgeContact(bus,bus,car,{...car,x:4.8},.3,0);assert.equal(h.fault,'ai');
const frontCar={x:0,z:-9.8,yaw:0,halfW:.88,halfL:2.05};
h=judgeContact(bus,{...bus,z:bus.z+2.6},frontCar,frontCar,.4,6);assert.equal(h.fault,'driver');
h=judgeContact(bus,{...bus,z:bus.z+1},car,{...car,x:car.x+.4},.2,5);assert(h.fault==='uncertain'||h.fault==='ai');
assert.equal(judgeContact(bus,bus,{...car,x:20},car,.2,0),null);
s=charged('ikarus');assert.equal(busSections(s).length,2);const tr=busSections(s)[1];const tc={x:2,z:5,yaw:Math.PI*1.5,halfL:2.05,halfW:.88};assert.equal(judgeContact(tr,tr,tc,{...tc,x:5},.3,0).fault,'ai');
s=charged();s.served=S.STOP_NAMES.length;s.elapsed=24*60+240;s.otherFault=2;s.uncertainIncidents=1;assert(finalResult(s,S.STOP_NAMES.length).passed);s.collisions=3;assert(!finalResult(s,S.STOP_NAMES.length).passed);
const career=newCareer();career.trialPassed=true;s.earned=s.carried=14;assert(completeCareerTrip(career,s,'forward',true,{passed:true,score:85},'a'));assert(!completeCareerTrip(career,s,'forward',true,{passed:true,score:85},'a'));assert(completeCareerTrip(career,s,'reverse',true,{passed:true,score:90},'b'));assert(career.balance===228&&career.forward&&career.reverse);assert.deepEqual(normalizeCareer(JSON.parse(JSON.stringify(career))),career);
console.log('PASS: geometric collision attribution including the trailer, no blame for AI/uncertain contacts, campaign rewards.');

// Fleet fuel, workshop, sandbox and turn-around retention.
let f=charged();const fuel=f.fuel;step(f,['ArrowUp','KeyQ'],5);assert(f.fuel<fuel&&f.odometer>0&&f.condition<100);f.parking=true;f.engine=false;f.speed=0;f.fuel=10;f.dirt=40;f.condition=70;const wallet=newCareer();wallet.balance=80;let out=S.performService(f,'fuel',wallet,false,20);assert(out.ok&&Math.abs(f.fuel-30)<1e-8&&wallet.balance===48);assert(S.performService(f,'wash',wallet).ok&&f.dirt===0&&wallet.balance===33);assert(S.performService(f,'inspection',wallet).ok&&f.condition===100&&wallet.balance===15);assert(!S.performService(f,'adBlue',wallet).ok);const old=f.fuel;f.x=15;f.elapsed=90;const next=S.prepareNextTrip(f);assert(next.next===0&&next.served===0&&next.fuel===old&&next.serviceElapsed===90);assert.equal(S.restoreVehicleCare(resetState(),wallet).fuel,f.fuel);assert(S.performService(f,'fuel',wallet,true).ok&&wallet.balance===15);f.fuel=0;f.engine=true;step(f,[],.25);assert(!f.engine);
console.log('PASS: CNG/diesel fuel, condition, paid service, free sandbox, preserved vehicle on turnaround and reset.');
