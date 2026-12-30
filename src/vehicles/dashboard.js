// Original functional instruments inspired by the reference cockpit, not a copied texture.
function dashboardLayout(aspect,touch){
 const scale=Math.min(1,aspect/1.14);
 return {x:-.06*scale,y:touch?-.66:-.78,z:-1.85,w:1.18*scale,h:.41*scale};
}
function pcLayout(aspect,touch){const scale=Math.min(1,aspect/1.14);return {x:Math.min(1.13,aspect*.87)*scale,y:touch?-.48:-.49,z:-1.89,w:.55*scale,h:.32*scale};}
function mirrorLayout(aspect,side){const z=-1.85;const edge=aspect*Math.tan(67*Math.PI/360)*-z;return {x:side*(edge-.17),y:.42,z,w:.205,h:.455};}
function drawDashboard(canvas,s){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 c.fillStyle='#18201e';c.fillRect(0,0,w,h);
 c.strokeStyle='#4b5553';c.lineWidth=7;c.strokeRect(4,4,w-8,h-8);
 const on=s.battery, pale=on?'#e7eee8':'#77827e',muted='#86918c',green='#91df9c',amber='#ffba48',red='#ff6154';
 const flash=Math.floor(performance.now()/400)%2===0;
 function label(t,x,y,size,color=pale,bold=false,align='left'){c.font=(bold?'700 ':'')+size+'px Arial, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(t,x,y);}
 function line(x1,y1,x2,y2,col,lw=3){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=lw;c.stroke();}
 function circ(x,y,r,stroke,color,lw=4){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(color){c.fillStyle=color;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}}
 function dial(x,y,r,val,max,step,caption,display){
  circ(x,y,r,'#64726d','#242c2a',6);circ(x,y,r-7,'#3f4a47',null,2);
  for(let n=0;n<=max;n+=step){const a=Math.PI*.75+n/max*Math.PI*1.5; const major=n%(step*2)===0;line(x+Math.cos(a)*(r-(major?22:14)),y+Math.sin(a)*(r-(major?22:14)),x+Math.cos(a)*(r-8),y+Math.sin(a)*(r-8),pale,major?4:2);if(major)label(String(n),x+Math.cos(a)*(r-43),y+Math.sin(a)*(r-43),23,pale,false,'center');}
  const a=Math.PI*.75+clamp(val,0,max)/max*Math.PI*1.5;
  line(x,y,x+Math.cos(a)*(r-19),y+Math.sin(a)*(r-19),on?'#ef614c':'#5e3a32',6);circ(x,y,10,null,'#a4aaa4');label(caption,x,y+55,20,muted,false,'center');if(on&&display)label(display,x,y+88,42,pale,true,'center');
 }
 const speed=Math.round(Math.abs(s.speed)*3.6),rpm=(s.rpm||0)/100;
 dial(195,225,171,on?speed:0,120,10,'km/h',String(speed));
 dial(1205,225,171,on?rpm:0,30,2.5,'x100 min⁻¹',null);
 // Central multifunction display and physical telltales.
 const X=390,Y=70,BW=620,BH=305;
 c.fillStyle='#0c1918';c.fillRect(X,Y,BW,BH);c.strokeStyle='#63716b';c.lineWidth=5;c.strokeRect(X,Y,BW,BH);
 if(!on)return;
 const front=s.indicator===-1||s.indicator===3,rear=s.indicator===1||s.indicator===3;
 const arrow=(x,dir,enabled)=>{c.beginPath();c.moveTo(x+dir*15,39);c.lineTo(x-dir*10,26);c.lineTo(x-dir*10,52);c.closePath();c.fillStyle=enabled&&flash?green:'#35423e';c.fill();};
 arrow(455,-1,front);arrow(944,1,rear);
 label('STOP',700,39,34,s.stopRequested?red:'#46524e',true,'center');
 circ(835,39,20,s.parking?red:'#52635b',null,4);label('R',835,39,23,s.parking?red:'#52635b',true,'center');
 const bx=421,by=126,bw=558,bh=142;
 if(!s.airReady){
  label('TLAK VZDUCHU',700,102,24,amber,true,'center');
  [s.air1,s.air2].forEach((a,i)=>{const y=144+i*67;label(String(i+1),437,y+18,26,pale,true);c.fillStyle='#283b32';c.fillRect(475,y,354,35);c.fillStyle=a>=7.5?green:amber;c.fillRect(475,y,354*clamp(a/9.5,0,1),35);line(475+354*7.5/9.5,y-3,475+354*7.5/9.5,y+38,pale,3);label(a.toFixed(1)+' bar',984,y+18,31,a>=7.5?green:amber,true,'right');});
 }else{
 c.beginPath();c.moveTo(bx+18,by);c.lineTo(bx+bw-16,by);c.lineTo(bx+bw,by+19);c.lineTo(bx+bw,by+bh);c.lineTo(bx,by+bh);c.lineTo(bx,by+37);c.closePath();
 c.fillStyle='#2d4441';c.fill();c.strokeStyle='#adc4ba';c.lineWidth=5;c.stroke();
 c.fillStyle='#496865';for(const [x,width] of [[15,67],[150,144],[338,103],[502,40]])c.fillRect(bx+x,by+17,width,54);
 if(s.doors.length===4){c.fillStyle='#192725';c.fillRect(bx+332,by+3,32,bh-6);for(let n=0;n<5;n++)line(bx+336+n*5,by+5,bx+336+n*5,by+bh-4,'#788981',2);}
 for(const xx of (s.doors.length===4?[bx+157,bx+295,bx+456]:[bx+190,bx+413]))circ(xx,by+bh,23,'#a9b5ad','#171e1c',3);
 (s.doors.length===4?[47,217,380,492]:[87,282,443]).forEach((dx,i)=>{const xx=bx+dx,yy=by+12,open=s.doors[i],requested=s.requestedDoors[i]||(s.demandEnabled&&s.outsideRequestedDoors[i]),col=open?green:requested?amber:'#97ada1';c.fillStyle=open?'#142521':requested?'#68552e':'#334842';c.fillRect(xx,yy,58,118);c.strokeStyle=col;c.lineWidth=4;c.strokeRect(xx,yy,58,118);
 if(open){c.fillStyle=green;c.fillRect(xx+3,yy+3,9,112);c.fillRect(xx+46,yy+3,9,112);}else{c.fillStyle='#69867e';c.fillRect(xx+5,yy+6,21,53);c.fillRect(xx+32,yy+6,21,53);line(xx+29,yy,xx+29,yy+118,col,2);}
 label(String(i+1),xx+29,by-17,25,col,true,'center');});
 }
 // Fuel and optional AdBlue are separate from the passenger / route computer.
 const cfg=configFor(s),fuelPerc=clamp(s.fuel/cfg.tank,0,1);
 function pump(x,y,color){c.strokeStyle=color;c.lineWidth=3.5;c.strokeRect(x,y-15,19,29);c.strokeRect(x+4,y-11,11,9);c.beginPath();c.moveTo(x+19,y-5);c.lineTo(x+27,y-5);c.lineTo(x+27,y+11);c.quadraticCurveTo(x+27,y+17,x+32,y+12);c.lineTo(x+32,y-14);c.lineTo(x+27,y-19);c.stroke();line(x-4,y+15,x+23,y+15,color,3);}
 function fuelBar(x,y,fraction,name,kind){const warning=fraction<=.15,col=warning?amber:'#a0b7ad';if(kind==='fuel')pump(x,y,col);else{c.strokeStyle=col;c.lineWidth=3;c.beginPath();c.moveTo(x+10,y-15);c.bezierCurveTo(x-17,y+14,x+35,y+18,x+10,y-15);c.stroke();}if(name)label(name,x+40,y-8,20,col,true);const start=x+40,wide=cfg.adBlueTank?95:154;c.fillStyle='#283e35';c.fillRect(start,y+3,wide,8);c.fillStyle=warning?amber:green;c.fillRect(start,y+3,wide*fraction,8);label(Math.round(fraction*100)+'%',start+wide+9,y+7,20,col,true);}
 fuelBar(431,298,fuelPerc,cfg.fuelType==='CNG'?'CNG':'','fuel');
 if(s.vehicleId==='sor'){if(s.cngReady){label('CNG',842,288,25,amber,true,'center');label('→←',842,312,29,amber,true,'center');}if(!s.photocellEnabled)label('FOTO OFF',930,298,16,amber,true,'center');}
 if(cfg.adBlueTank)fuelBar(735,298,clamp(s.adBlue/cfg.adBlueTank,0,1),'AdBlue','adBlue');
 if(s.condition<45){const col=amber;c.strokeStyle=col;c.lineWidth=3;c.strokeRect(950,21,29,25);line(944,27,950,27,col);line(979,27,985,27,col);label('!',965,34,22,col,true,'center');}
 function circleLetter(letter,x,y,active){const col=active?amber:'#52635b';circ(x,y,25,col,null,5);label(letter,x,y+1,29,col,true,'center');}
 circleLetter('H',438,344,s.station);
 circleLetter('R',523,344,retarderPercent(s)>0);
 label(retarderPercent(s)+'%',562,344,29,retarderPercent(s)>0?amber:'#52635b',true);
 if(s.retarder)label('T'+s.retarder,630,364,15,muted,true,'center');
 label(gearLabel(s),979,344,43,green,true,'right');
 label(s.demandEnabled?'DOPYT':'DOPYT',719,344,24,s.demandEnabled?amber:'#52635b',true,'center');
 if(s.doorWarning>0)label('!',829,344,36,flash?amber:'#52635b',true,'center');
}
function drawPC(canvas,info,state){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 c.fillStyle='#202a26';c.fillRect(0,0,w,h);
 c.strokeStyle='#56645b';c.lineWidth=7;c.strokeRect(4,4,w-8,h-8);
 if(!state.battery||!info.visible){c.fillStyle='#26382e';c.fillRect(18,18,w-36,h-36);return;}
 const ivory='#e9efe0',muted='#a3b8a5',green='#95d0a6';
 const txt=(t,x,y,size,color=ivory,bold=false,align='left',max=w-40)=>{c.font=(bold?'bold ':'')+size+'px Arial';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(String(t),x,y,max);};
 c.fillStyle='#3b7550';c.fillRect(20,19,100,81);txt(info.line,70,59,46,ivory,true,'center',90);
 txt(info.destination,140,45,29,ivory,true,'left',w-310);txt(info.clock,w-28,45,31,ivory,true,'right',130);
 txt(info.direction||'',140,77,20,muted,false,'left',w-180);
 c.fillStyle='#52695a';c.fillRect(20,118,w-40,2);
 txt(info.label,23,151,23,muted,true);
 txt(info.next,23,190,38,ivory,true,'left',w-44);
 txt('Cestujúci: '+(info.passengers??0),23,225,24,muted,true);
 if(info.earned!==null&&info.earned!==undefined)txt((info.earned||0).toFixed(2).replace('.',',')+' €',w-28,225,25,green,true,'right',200);
 if(info.departure)txt("Odchod "+info.departure+" · "+info.countdown,23,259,20,muted,true,"left",w-44);
 txt(info.distance,23,h-36,29,ivory,true);
 txt(info.delay,w*.56,h-36,32,info.delayColor||green,true,'center');
 txt(info.progress,w-25,h-36,24,muted,true,'right');
}
