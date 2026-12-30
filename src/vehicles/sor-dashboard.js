// Original digital instrument design based on the driver's supplied observations.
// A single dashboard coordinate system. The +Y edge is farther from the driver.
// Fixed tilt; responsive scaling is based on the camera field of view, not CSS.
function sorDashboardLayout(aspect,touch){
 const k=Math.min(1,aspect/1.30);
 return {x:-.055*k,y:touch?-.86:-.94,z:-2.12,w:1.40*k,h:.48*k,scale:k,tilt:-Math.PI/4};
}
function sorPCLayout(aspect,touch){
 const k=Math.min(1,aspect/1.30);
 return {x:Math.min(1.34,aspect*.87)*k,y:touch?-.25:-.30,z:-1.91,w:.52*k,h:.25*k};
}
function sorDeckPoint(layout,x,y,z=0){
 const k=layout.scale,co=Math.cos(layout.tilt),si=Math.sin(layout.tilt);
 return {x:layout.x+x*k,y:layout.y+k*(y*co-z*si),z:layout.z+k*(y*si+z*co)};
}
// Reference warning bands, in the same units as each gauge.
const SOR_GAUGE_RANGES={fuel:{max:1,red:[[0,.15]]},oil:{max:120,red:[[100,120]]},air:{min:5,max:12,red:[[5,7.5],[11,12]]}};
function drawSORDisplay(canvas,s){
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 c.save();c.scale(W/1400,H/540);
 const bg='#202629',lineCol='#a6b0b1',white='#e5ebeb',muted='#a3afaf',cyan='#75c9e6',amber='#ffb849',red='#ff5a47',green='#77e295';
 const box=(x,y,w,h,fill,stroke=null,lw=2)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.strokeRect(x,y,w,h);}};
 const text=(v,x,y,size=25,color=white,weight=500,align='center')=>{c.font=weight+' '+size+'px Arial, sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(String(v),x,y);};
 const line=(x,y,x2,y2,col=lineCol,w=3)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=w;c.stroke();};
 const circle=(x,y,r,stroke,fill=null,w=3)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}};
 const brake=(v,x,y,col)=>{circle(x,y,21,col,null,4);c.strokeStyle=col;c.lineWidth=3;for(const [a,b] of [[-.85,.85],[Math.PI-.85,Math.PI+.85]]){c.beginPath();c.arc(x,y,29,a,b);c.stroke();}text(v,x,y+1,26,col,700);};
 function hand(x,y,col,scale=1){c.save();c.translate(x,y);c.scale(scale,scale);c.fillStyle=col;c.beginPath();c.moveTo(-9,18);c.lineTo(-18,1);c.quadraticCurveTo(-20,-6,-14,-7);c.lineTo(-8,0);c.lineTo(-8,-20);c.quadraticCurveTo(-8,-26,-3,-23);c.lineTo(-2,-8);c.lineTo(0,-29);c.quadraticCurveTo(4,-33,6,-27);c.lineTo(7,-9);c.lineTo(11,-24);c.quadraticCurveTo(15,-27,16,-22);c.lineTo(16,-5);c.lineTo(20,-15);c.quadraticCurveTo(25,-17,24,-10);c.lineTo(19,13);c.quadraticCurveTo(18,21,10,24);c.lineTo(-4,24);c.closePath();c.fill();c.restore();}
 function access(type,x,y,col){c.save();c.translate(x,y);if(type==='wheelchair'){circle(-2,-22,7,null,col);circle(-4,13,16,col,null,5);line(-3,-13,-2,3,col,6);line(-2,3,17,3,col,5);line(17,3,24,17,col,5);}else if(type==='pram'){c.beginPath();c.arc(-6,-9,16,Math.PI,0);c.lineTo(10,6);c.lineTo(-22,6);c.closePath();c.fillStyle=col;c.fill();line(10,6,20,-7,col,4);circle(-15,15,5,null,col);circle(9,15,5,null,col);}else{circle(0,-22,6,null,col);line(0,-12,-2,6,col,5);line(-2,6,-10,21,col,5);line(-2,6,8,21,col,5);line(0,-8,13,0,col,4);line(13,0,15,22,col,3);}c.restore();}
 box(0,0,1400,540,'#141819');if(!s.battery){c.restore();return;}
 box(8,8,1384,524,bg,'#536062',3);
 const doorMode=sorDisplayMode(s)==='doors';
 box(8,8,1384,49,'#343c3e');text(doorMode?'DVERE':'JAZDA',31,33,26,white,700,'left');if(doorMode)text(gearLabel(s),1348,33,30,white,700,'right');
 const statusY=87;
 if(s.lightMode>0||s.lights)text(s.lightMode===3?'DIAĽK.':'SVETLÁ',92,statusY,23,s.lightMode===3?cyan:green,700);
 if(s.station)brake('H',445,statusY,amber);
 if(s.retarderActual>0||s.retarder) {brake('R',523,statusY,amber);text(retarderPercent(s)+'%',568,statusY,22,amber,600,'left');}
 if(s.demandEnabled)hand(683,statusY,'#fe9750',.85);
 if(s.accessibleRequest)access(s.accessibleRequest,752,statusY,amber);
 if(s.stopRequested)text('STOP',823,statusY,23,red,700);
 if(cngTelltale(s))text('CNG →←',970,statusY,25,amber,700);
 if(s.photocellEnabled)text('FOTO',1090,statusY,22,green,600);
 if(s.doorWarning>0)text('!',1164,statusY,33,amber,700);
 if(!s.airReady)text('! VZDUCH',1287,statusY,23,amber,700);
 line(18,121,1382,121,'#495456',2);
 function dial(x,y,r,val,max,step,caption,unit){const a0=Math.PI*.75,span=Math.PI*1.5;
  c.beginPath();c.arc(x,y,r,a0,a0+span);c.strokeStyle='#819092';c.lineWidth=3;c.stroke();
  for(let n=0;n<=max+.001;n+=step){const a=a0+span*n/max,major=Math.round(n/step)%2===0;line(x+Math.cos(a)*(r-(major?17:10)),y+Math.sin(a)*(r-(major?17:10)),x+Math.cos(a)*(r-1),y+Math.sin(a)*(r-1),white,major?3:2);if(major)text(n,x+Math.cos(a)*(r-34),y+Math.sin(a)*(r-34),20,white,500);}
  const a=a0+span*clamp(val,0,max)/max;line(x+Math.cos(a)*57,y+Math.sin(a)*57,x+Math.cos(a)*(r-18),y+Math.sin(a)*(r-18),cyan,7);
  circle(x,y,54,'#657174','#252b2e',2);if(caption)text(caption,x,y+1,23,white,600);text(unit,x,y+r*.73,21,muted,500);
 }
 function gauge(x,y,r,caption,value,valueText,kind){
  const cfg=SOR_GAUGE_RANGES[kind],max=cfg.max,min=cfg.min||0,ang=v=>Math.PI+Math.PI*clamp((v-min)/(max-min),0,1);
  c.beginPath();c.arc(x,y,r,Math.PI,Math.PI*2);c.strokeStyle='#7d8b8d';c.lineWidth=7;c.stroke();
  for(const [lo,hi] of cfg.red){c.beginPath();c.arc(x,y,r,ang(lo),ang(hi));c.strokeStyle='#e65d50';c.lineWidth=9;c.stroke();}
  const bounds=kind==='air'?[5,6,7.5,9,11,12]:kind==='oil'?[0,20,40,60,80,100,120]:[0,.25,.5,.75,1];
  for(const n of bounds){const a=ang(n);line(x+Math.cos(a)*(r-13),y+Math.sin(a)*(r-13),x+Math.cos(a)*(r+2),y+Math.sin(a)*(r+2),white,2);}
  const a=ang(value);line(x,y,x+Math.cos(a)*(r-12),y+Math.sin(a)*(r-12),cyan,5);circle(x,y,5,null,cyan);
  const warning=kind==='air'?(value<7.5||value>11):kind==='oil'?value>=100:value<.15;
  text(caption,x-r-12,y+18,18,muted,600,'left');
  text(valueText,x+r+13,y+18,22,warning?red:white,600,'right');
 }
 if(!doorMode){
  dial(237,262,133,s.rpm/100,30,2.5,'','rpm ×100');
  text('1  '+s.air1.toFixed(1),237,238,20,s.air1<7.5||s.air1>11?red:white,600);
  text('2  '+s.air2.toFixed(1),237,260,20,s.air2<7.5||s.air2>11?red:white,600);
  text(gearLabel(s),237,288,29,white,700);
  dial(1165,262,133,Math.abs(s.speed)*3.6,120,10,'','km/h');
  text(Math.round(Math.abs(s.speed)*3.6),700,255,140,white,600);text('km/h',700,329,28,muted,500);
  text('TRIP '+(s.meters/1000).toFixed(1)+' km',700,370,23,muted,500);
  line(20,405,1380,405,'#495456',2);
  const fuel=s.fuel/configFor(s).tank;
  gauge(135,490,68,'CNG',fuel,Math.round(fuel*100)+'%','fuel');
  gauge(340,490,68,'OLEJ',s.oilTemp,Math.round(s.oilTemp)+'°C','oil');
  text(s.outsideTemp.toFixed(1)+'°C',700,442,28,white,600);
  const t=Math.floor(s.drivingTime);text(String(Math.floor(t/3600)).padStart(2,'0')+':'+String(Math.floor(t/60)%60).padStart(2,'0')+':'+String(t%60).padStart(2,'0'),700,485,28,white,600);
  gauge(1060,490,68,'1',s.air1,s.air1.toFixed(1)+' bar','air');gauge(1265,490,68,'2',s.air2,s.air2.toFixed(1)+' bar','air');
 }else{
  text(Math.round(s.rpm)+' rpm',700,162,28,white,600);text(s.passengers+' os.',1335,162,24,muted,500,'right');
  // Compact original schematic: preserve the door states, reduce its visual weight.
  c.save();c.translate(700,315);c.scale(.65,.65);c.translate(-700,-315);
  c.beginPath();c.moveTo(117,397);c.lineTo(105,325);c.quadraticCurveTo(103,262,151,241);c.lineTo(1181,241);c.quadraticCurveTo(1271,241,1281,263);c.lineTo(1294,397);c.closePath();c.strokeStyle='#bac9c9';c.lineWidth=4;c.fillStyle='#303b3c';c.fill();c.stroke();
  c.beginPath();c.moveTo(505,241);c.lineTo(527,220);c.lineTo(944,220);c.lineTo(970,241);c.stroke();
  for(const [x,w] of [[260,150],[426,172],[770,170],[955,132],[1215,53]]){box(x,260,w,74,'#232e32','#879b9e',2);line(x,300,x+w,300,'#627679',2);}
  line(114,345,1288,345,'#879b9e',2);
  for(const x of [376,1041]){circle(x,397,39,'#b2c2c1','#202629',4);circle(x,397,23,'#849998','#30393a',3);}
  [135,620,1100].forEach((x,i)=>{
   const open=s.doors[i],requested=s.requestedDoors[i]||s.outsideRequestedDoors[i],warn=!s.airReady,col=open||requested||warn?amber:'#91a3a4';
   box(x,263,112,132,open?'#646b6b':requested?'#4b3828':'#293336',col,open||requested||warn?5:3);
   if(warn)text('!',x+56,330,76,'#ff9344',700);else if(!open&&requested){if(i===1&&s.accessibleRequest)access(s.accessibleRequest,x+56,328,amber);else hand(x+56,328,amber,1.3);}
   else if(!open){line(x+56,264,x+56,395,col,2);box(x+9,272,42,61,'#45585b');box(x+61,272,42,61,'#45585b');}
   text(i+1,x+56,429,22,muted,600);
  });
  c.restore();
  gauge(130,490,54,'1',s.air1,s.air1.toFixed(1)+' bar','air');gauge(1270,490,54,'2',s.air2,s.air2.toFixed(1)+' bar','air');
  text(s.doorWarning>0?'ZATVÁRANIE':s.demandEnabled?'DOPYT POVOLENÝ':'',700,491,24,amber,600);
 }
 c.restore();
}
function drawSORTelltales(canvas,s,urban=false){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height; c.fillStyle='#181b1c';c.fillRect(0,0,w,h);
 const flash=Math.floor(performance.now()/400)%2===0,dim='#454c4d';
 const items=[['left',s.indicator===-1||s.indicator===3,'#67f88b'],['R',s.parking,'#ff554c'],['low',s.lightMode>0,'#72ee8a'],['high',s.lightMode===3,'#5ebcff'],['STOP',!s.airReady||s.condition<25,'#ff4a42'],['engine',s.condition<45,'#ffb74c'],['!',!s.airReady||s.condition<25,'#ff4a42'],['right',s.indicator===1||s.indicator===3,'#67f88b']];
 if(urban)items.splice(7,0,['ramp',false,'#ffb74c']);
 const line=(x,y,x2,y2)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();};
 items.forEach(([label,on,col],i)=>{
  if(label==='left'||label==='right')on=on&&flash;
  c.save();c.translate(85+i*(w-170)/(items.length-1),h/2);c.fillStyle=c.strokeStyle=s.battery&&on?col:dim;c.lineWidth=4;c.lineCap='round';
  if(label==='left'||label==='right'){const dir=i===0?-1:1;c.beginPath();c.moveTo(dir*29,0);c.lineTo(-dir*2,-20);c.lineTo(-dir*2,-9);c.lineTo(-dir*32,-9);c.lineTo(-dir*32,9);c.lineTo(-dir*2,9);c.lineTo(-dir*2,20);c.closePath();c.fill();}
  else if(i===1||i===6){c.beginPath();c.arc(0,0,25,0,Math.PI*2);c.stroke();for(const a of [-.83,Math.PI-.83]){c.beginPath();c.arc(0,0,34,a,a+1.66);c.stroke();}c.font='bold 34px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,0);}
  else if(i===2||i===3){c.beginPath();c.moveTo(2,-21);c.lineTo(2,21);c.quadraticCurveTo(49,20,49,0);c.quadraticCurveTo(49,-20,2,-21);c.stroke();for(let j=-1;j<=1;j++)line(-8,j*12,-42,j*12+(i===2?10:0));}
  else if(i===4){if(s.battery&&on){c.fillRect(-57,-30,114,60);c.fillStyle='#380c0b';}c.font='bold 31px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,1);}
  else if(label==='ramp'){c.strokeRect(-22,-25,38,44);line(16,18,42,30);line(-28,25,20,25);}
  else if(i===5){c.strokeRect(-25,-15,48,31);line(-33,-6,-25,-6);line(-34,-15,-34,14);line(23,-5,33,-5);line(33,-5,33,12);line(-6,-15,-6,-24);line(-17,-24,8,-24);}
  c.restore();
 });
}
