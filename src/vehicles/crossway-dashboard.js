// Original analogue cluster with monochrome green LCD and separately bounded lamps.
function drawCrosswayDisplay(canvas,s){
 const c=canvas.getContext('2d');c.save();c.scale(canvas.width/1400,canvas.height/540);
 const on=s.battery,fg=on?(typeof localDaylight!=='undefined'&&localDaylight<.35?(s.lightMode>0?'#f4efd6':'#707a77'):'#deded2'):'#737976',orange='#f4ac3c',red='#f34135',lcd='#a3af72',ink='#293a24';
 const rect=(x,y,w,h,fill,stroke)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.strokeRect(x,y,w,h);}};
 const text=(t,x,y,size=25,color=fg)=>{c.font='bold '+size+'px Arial';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(String(t),x,y);};
 const line=(x,y,X,Y,col=fg,w=4)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();};
 function circle(x,y,r,col,stroke){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.stroke();}}
 function dial(x,y,r,v,min,max,steps,label,warning){circle(x,y,r,'#202526','#545b5c');for(let i=0;i<=steps;i++){const a=Math.PI*.75+i/steps*Math.PI*1.5,major=i%2===0;line(x+Math.cos(a)*(r-(major?17:10)),y+Math.sin(a)*(r-(major?17:10)),x+Math.cos(a)*(r-4),y+Math.sin(a)*(r-4),fg,major?4:2);if(major)text(Math.round(min+i/steps*(max-min)),x+Math.cos(a)*(r*.71),y+Math.sin(a)*(r*.71),r>100?23:14);}
 if(warning){c.beginPath();c.arc(x,y,r-7,Math.PI*.75+(warning-min)/(max-min)*Math.PI*1.5,Math.PI*2.25);c.strokeStyle='#c13b34';c.lineWidth=7;c.stroke();}
 const a=Math.PI*.75+clamp((on?v:min)-min,0,max-min)/(max-min)*Math.PI*1.5;line(x,y,x+Math.cos(a)*(r-17),y+Math.sin(a)*(r-17),on?'#f57249':'#7b4839',5);circle(x,y,7,'#959e99');text(label,x,y+r*.48,r>100?22:14);}
 function lamp(x,y,w,h,t,active,col,circ=false){rect(x,y,w,h,'#101415','#555c5d');if(circ){circle(x+w/2,y+h/2,Math.min(w,h)*.35,'#101415',on&&active?col:'#3d4545');text(t,x+w/2,y+h/2,28,on&&active?col:'#3d4545');}else text(t,x+w/2,y+h/2,24,on&&active?col:'#3d4545');}
 rect(0,0,1400,540,'#141819');dial(225,275,178,Math.abs(s.speed)*3.6,0,120,12,'km/h');dial(1175,275,178,(s.rpm||0)/100,0,30,12,'×100 rpm',25);
 rect(505,108,390,164,on?lcd:'#354033','#626a5e');
 if(on){if(!s.airReady){text('TLAK VZDUCHU',700,136,23,ink);for(let i=0;i<2;i++){const a=i?s.air2:s.air1,y=170+i*51;text(i+1,542,y,22,ink);rect(564,y-10,200,20,'#768553',ink);rect(566,y-8,196*clamp(a/9.5,0,1),16,ink);text(a.toFixed(1),831,y,25,ink);}}
 else{const gear=s.gear===1?'D'+(s.transmission||1):s.gear===-1?'R':'N';text(gear,700,151,46,ink);if(s.stopRequested)text('STOP',700,214,29,ink);else if(s.doors.some(Boolean))text('DVERE  '+s.doors.map((v,i)=>v?i+1:'–').join(' '),700,214,24,ink);else if(s.station)text('H',700,214,27,ink);}}
 lamp(415,120,72,65,'DV',s.doors.some(Boolean),orange);
 lamp(913,109,72,65,'R',s.parking,red,true);lamp(913,183,72,65,'ENG',s.condition<45,orange);
 lamp(666,290,68,57,'!',!s.airReady||s.condition<25,red,true);
 lamp(575,290,68,57,'R',s.retarderActual>0,orange,true);
 lamp(758,290,79,57,'H',s.station,orange,true);
 dial(563,425,66,100*s.fuel/configFor(s).tank,0,100,4,'PALIVO');dial(837,425,66,s.oilTemp,40,120,4,'OLEJ °C',100);
 if(on&&s.adBlue/configFor(s).adBlueTank<.15){rect(650,383,100,79,'#101415','#666');c.strokeStyle=orange;c.lineWidth=3;c.strokeRect(674,390,18,29);line(691,394,703,400,orange,3);line(703,400,703,415,orange,3);text('AdBlue',700,445,18,orange);}
 c.restore();
}
function drawCrosswayTelltales(canvas,s){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,flash=Math.floor(performance.now()/400)%2===0;
 c.fillStyle='#181b1c';c.fillRect(0,0,w,h);
 const cells=[['←',flash&&(s.indicator===-1||s.indicator===3),'#66ed92'],['☼',s.lightMode>0,'#66ed92'],['≋',s.lightMode===3,'#5cb7ff'],['STOP',!s.airReady||s.stopRequested||s.condition<25,'#f14d43'],['R',s.retarderActual>0,'#ffb44d'],['→',flash&&(s.indicator===1||s.indicator===3),'#66ed92']];
 const dw=w/cells.length;
 cells.forEach(([label,active,color],i)=>{c.strokeStyle='#4b5051';c.lineWidth=2;c.strokeRect(i*dw+4,7,dw-8,h-14);c.fillStyle=s.battery&&active?color:'#424849';c.font='bold 45px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(label,(i+.5)*dw,h/2);});
}
