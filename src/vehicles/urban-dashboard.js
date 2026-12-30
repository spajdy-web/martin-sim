// Original UrbanWay-inspired analog instruments and compact multi-function display.
function urbanDisplayMode(s){return !s.airReady?'air':Math.abs(s.speed)<.3&&(s.doors.some(Boolean)||s.demandEnabled||s.stopRequested)?'doors':'drive';}
function drawUrbanDisplay(canvas,s){
 const c=canvas.getContext('2d');c.save();c.scale(canvas.width/1400,canvas.height/540);
 const on=s.battery,fg=on?(typeof localDaylight!=='undefined'&&localDaylight<.35?(s.lightMode>0?'#f4efd6':'#707a77'):'#deded6'):'#65676a',amber='#ffb52e',blue='#397cc8',yellow='#f9d247',gray='#bbc0c0';
 const rect=(x,y,w,h,fill,stroke=null)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.strokeRect(x,y,w,h);}};
 const txt=(t,x,y,size=25,col=fg,bold=false)=>{c.fillStyle=col;c.font=(bold?'bold ':'')+size+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(t),x,y);};
 const ln=(pts,col=fg,w=4)=>{c.beginPath();c.moveTo(...pts[0]);for(const pt of pts.slice(1))c.lineTo(...pt);c.lineWidth=w;c.strokeStyle=col;c.lineJoin='round';c.lineCap='round';c.stroke();};
 const circ=(x,y,r,fill,stroke=null)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.stroke();}};
 rect(0,0,1400,540,'#16191b');
 function dial(x,y,r,v,max,step,label){
  circ(x,y,r,'#22272a','#5a6062');for(let n=0;n<=max;n+=step){const a=Math.PI*.75+n/max*Math.PI*1.5,major=n%(step*2)===0;ln([[x+Math.cos(a)*(r-(major?22:14)),y+Math.sin(a)*(r-(major?22:14))],[x+Math.cos(a)*(r-5),y+Math.sin(a)*(r-5)]],fg,major?4:2);if(major)txt(n,x+Math.cos(a)*(r-42),y+Math.sin(a)*(r-42),22);}
  const a=Math.PI*.75+clamp(on?v:0,0,max)/max*Math.PI*1.5;ln([[x,y],[x+Math.cos(a)*(r-20),y+Math.sin(a)*(r-20)]],on?'#ee7260':'#6d403b',6);circ(x,y,10,'#929799');txt(label,x,y+65,22); 
 }
 dial(216,288,184,Math.abs(s.speed)*3.6,120,10,'km/h');dial(1184,288,184,(s.rpm||0)/100,30,2.5,'×100 rpm');
 rect(412,84,576,404,'#101715','#515a5c');if(!on){c.restore();return;}
 function icon(kind,x,y,col){
  const k='#202623';if(kind==='R'||kind==='H'){circ(x,y,25,col,k);txt(kind,x,y,30,k,true);}
  if(kind==='stop'){rect(x-25,y-24,28,32,col,k);rect(x-20,y-19,18,14,k);circ(x-19,y+10,5,k);circ(x-2,y+10,5,k);ln([[x+20,y+23],[x+20,y-20]],k,4);rect(x+9,y-27,24,17,col,k);}
  if(kind==='pram'){// hood facing the basket, handle and two small wheels
   c.beginPath();c.arc(x-9,y-8,20,Math.PI,0);c.lineTo(x+11,y+2);c.lineTo(x-29,y+2);c.closePath();c.fillStyle=k;c.fill();
   ln([[x-28,y+3],[x-19,y+17],[x+14,y+17],[x+21,y+3],[x+29,y-13],[x+37,y-13]],k,4);circ(x-17,y+25,6,k);circ(x+13,y+25,6,k);
  }
  if(kind==='wheelchair'){circ(x,y-20,7,k);ln([[x,y-8],[x+2,y+3],[x+22,y+3],[x+30,y+22]],k,5);c.beginPath();c.arc(x-5,y+9,20,-.9,Math.PI*1.5);c.strokeStyle=k;c.lineWidth=4;c.stroke();}
  if(kind==='mobility'){circ(x,y-24,7,k);ln([[x,y-14],[x-4,y+6],[x-15,y+25],[x-4,y+6],[x+12,y+25],[x-3,y-10],[x+15,y-2],[x+20,y+25]],k,4);}
 }
 const request=s.stopRequested||s.demandEnabled;const mode=urbanDisplayMode(s);
 if(mode==='air'){
  txt('TLAK VZDUCHU',700,128,26,amber,true);[s.air1,s.air2].forEach((a,i)=>{const y=205+i*126;txt(i+1,465,y,32,gray,true);rect(510,y-18,320,36,'#293631');rect(510,y-18,320*clamp(a/9.5,0,1),36,a>=7.5?'#8fbd84':amber);ln([[510+320*7.5/9.5,y-23],[510+320*7.5/9.5,y+23]],gray,3);txt(a.toFixed(1)+' bar',904,y,27,gray,true);});
 }else if(mode==='drive'){
  const statuses={3:s.retarderActual>0||s.retarder?'R':null,5:request?'stop':null,9:s.accessibleRequest,0:s.station?'H':null};
  for(let i=0;i<12;i++){const x=435+(i%3)*137,y=106+Math.floor(i/3)*91,kind=statuses[i],col=kind==='stop'?'#65cb46':amber;rect(x,y,121,79,kind?col:'#232a2a','#687071');if(kind)icon(kind,x+60,y+39,col);}
  const value=clamp(s.fuel/configFor(s).tank,0,1);txt('CNG',925,135,26,gray,true);rect(901,173,47,251,'#202e38','#9aafb6');rect(905,420-243*value,39,243*value,blue);txt(Math.round(value*100)+'%',925,451,27,value<.15?amber:gray,true);
 }else{
  // Front is RIGHT, unlike the SOR and generic displays. Door indices 2,1,0.
  c.beginPath();c.moveTo(440,335);c.lineTo(440,190);c.quadraticCurveTo(442,181,455,181);c.lineTo(924,181);c.quadraticCurveTo(949,183,953,210);c.lineTo(953,335);c.closePath();c.fillStyle='#a9b0af';c.fill();c.strokeStyle='#d0d5d3';c.lineWidth=3;c.stroke();rect(650,159,165,25,'#a9b0af','#d0d5d3');rect(940,202,9,65,blue);
  for(const [x,w] of [[509,58],[584,61],[729,60],[803,41]])rect(x,194,w,62,blue,'#777f83');
  const doorXs=[451,654,865];doorXs.forEach((x,i)=>{const idx=2-i;rect(x,192,74,137,s.doors[idx]?yellow:blue,'#505757');ln([[x+37,193],[x+37,328]],'#616969',2);});
  for(const x of [560,834]){circ(x,335,24,'#333839','#c2c7c7');circ(x,335,14,s.station?yellow:'#83898b');}
  const cells=[null,s.station?'H':null,request?'stop':null,s.accessibleRequest,null];cells.forEach((kind,i)=>{const x=443+i*103,col=kind==='stop'?'#65cb46':yellow;rect(x,378,91,78,kind?col:'#232a2a','#687071');if(kind)icon(kind,x+45,417,col);});
 }
 txt(gearLabel(s),1184,397,31,gray,true);c.restore();
}
