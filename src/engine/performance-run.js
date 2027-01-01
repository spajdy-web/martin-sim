// A driving session has one mechanical vehicle; only trip counters are reset.
function resetPerformanceTrip(s){
 const fresh=resetState(s.vehicleId),clock=s.elapsed;
 for(const k of ['carried','earned','passengers','passengerDestinations','plannedBoard','demandNextSequence','stopRequested','alightCount','boardCount','requestStop','elapsed','departed','next','served','missed','collisions','trafficIncidents','otherFault','uncertainIncidents','vehicleResets','stopErrors','rulesErrors','comfortErrors','safetyErrors','stopQuality','scores','dwell','boarded','doorlessServed','done','events','meters','offroad'])s[k]=fresh[k];
 for(const k of ['requestedDoors','outsideRequestedDoors','accessibleRequest'])s[k]=fresh[k];
 s.serviceElapsed=(s.serviceElapsed||0)+clock;s.lastCareSave=0;s.earlyFines=0;s.ticketSales=0;s.ticketRevenue=0;s.fareRate=0;s.pedal=0;
 return s;
}
function performanceOrigin(r,s){
 const st=r.stops[0],back=configFor(s).front+.8,p=r.at(Math.max(0,st.s-back)),forward=Math.atan2(p.tx,-p.tz),extra=Math.max(0,back-st.s);
 const target=[p.x-p.tx*extra,p.z-p.tz*extra],o=laneCenter(p.profile,1,0),lane=[target[0]+p.rx*o,target[1]+p.rz*o];return {st,p,forward,target,lane};
}
function atPerformanceOrigin(r,s){
 const x=performanceOrigin(r,s),distance=Math.hypot(s.x-x.lane[0],s.z-x.lane[1]),angle=Math.abs(Math.atan2(Math.sin(s.yaw-x.forward),Math.cos(s.yaw-x.forward)));
 // Stop near the approach, facing the correct direction. Never teleport across terminal platforms.
 return distance<15&&angle<Math.PI*.42&&Math.abs(s.speed)<.25;
}
function eligiblePerformance(c,id,mode,qualified,sessionCareer,dir,testing=false){
 if(testing)return mode==='line';
 if(c.failed||!c.trialPassed)return false;
 return mode==='training'?sessionCareer:mode==='line'&&qualified(id,dir);
}
