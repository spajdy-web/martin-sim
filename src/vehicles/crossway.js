// Original Crossway LE 12M geometry, based on the supplied photographs.
// Shared immutable geometries; paint and animated lights are instance-local.
const crossGeometry=new Map();
const crossMaterials=new Map();
function makeCrossway(lod=0,player=false){
 lod=Math.min(2,lod);
 const bus=new THREE.Group(),paint=material(0x1489bd,{metalness:.18,roughness:.36});
 bus.name='Irisbus Crossway LE 12M';
 const mat=(color,opt={})=>{const key=JSON.stringify([color,opt]);if(!crossMaterials.has(key))crossMaterials.set(key,material(color,opt));return crossMaterials.get(key);};
 const dark=mat(0x182528),rubber=mat(0x121617),silver=mat(0xa6afb2,{metalness:.5,roughness:.45}),floor=mat(0x5c6266),lining=mat(0xb9c0c2),seat=mat(0x365985),rail=mat(0xc52c33),glass=lod===2?mat(0x304c58):mat(0x698b9c,{transparent:true,opacity:player?.16:.32,depthWrite:false,side:THREE.DoubleSide,roughness:.15});
 const geom=(key,f)=>{if(!crossGeometry.has(key))crossGeometry.set(key,f());return crossGeometry.get(key);};
 function box(p,w,h,d,x,y,z,m,r=0){const key=[w,h,d,r,lod===2?2:0].join(':');const geo=geom(key,()=>{if(!r||lod===2)return new THREE.BoxGeometry(w,h,d);const b=Math.min(r*.32,d*.11);const g=new THREE.ExtrudeGeometry(roundShape(w,h,r),{depth:d-2*b,bevelEnabled:b>.001,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:3,steps:1});g.translate(0,0,-d/2+b);return g;});const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o;}
 function cyl(p,r,d,x,y,z,m,axis='z'){const n=lod===0?20:lod===1?10:8;const g=geom('c:'+r+':'+d+':'+n,()=>new THREE.CylinderGeometry(r,r,d,n));const o=new THREE.Mesh(g,m);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=Math.PI/2;o.position.set(x,y,z);p.add(o);return o;}
 const F=-8.82,R=3.18,doors=[[-8.37,-7.10],[-3.70,-2.36],[1.84,2.88]],axles=[-6.02,0];
 const shell=new THREE.Group();shell.name='Continuous body shell';bus.add(shell);
 box(shell,2.43,.17,11.80,0,.61,-2.82,floor);
 box(shell,2.46,.17,11.82,0,3.04,-2.82,paint,.12);
 box(shell,2.34,.08,11.72,0,2.95,-2.82,lining);
 // Elevated rear section and two entrance steps, with uninterrupted underlying floor.
 if(lod<2){box(shell,2.26,.39,3.54,0,.88,-.01,floor);box(shell,1.30,.39,1.34,-.48,.88,2.43,floor);box(shell,.63,.17,1.04,.87,.79,2.36,floor);box(shell,.65,.16,1.04,.54,.95,2.36,floor);}
 const split=(a,b,gaps)=>{let spans=[[a,b]];for(const [l,r] of gaps)spans=spans.flatMap(([x,y])=>r<=x||l>=y?[[x,y]]:[[x,Math.min(l,y)],[Math.max(r,x),y]].filter(([u,v])=>v-u>.015));return spans;};
 for(const side of [-1,1]){
  const gaps=side===1?doors:[],spans=split(F+.08,R-.08,gaps);
  for(const [a,b] of spans){
   const z=(a+b)/2,d=b-a,y=1.30;
   box(shell,.105,.56,d,side*1.21,y,z,paint);
   box(shell,.10,.13,d,side*1.21,2.93,z,paint);
   const count=Math.max(1,Math.round(d/1.49)),w=d/count;
   for(let i=0;i<count;i++){const p=a+(i+.5)*w;box(shell,.055,1.25,w+.012,side*1.233,2.21,p,glass);box(shell,.09,1.38,.05,side*1.225,2.21,a+i*w,dark);}
   box(shell,.086,.10,d,side*1.237,1.57,z,dark);
   box(shell,.086,.075,d,side*1.237,2.86,z,dark);
  }
  for(const [a,b] of split(F+.07,R-.07,[...gaps,...axles.map(z=>[z-.57,z+.57])]))box(shell,.11,.61,b-a,side*1.21,.72,(a+b)/2,paint);
  for(const z of axles){box(shell,.10,.25,1.16,side*1.21,1.02,z,paint);if(lod<2){const g=geom('cw-arch-'+side,()=>{const sh=new THREE.Shape();sh.moveTo(-.60,0);sh.absarc(0,0,.60,Math.PI,0,true);sh.lineTo(.60,.065);sh.absarc(0,0,.535,0,Math.PI,false);sh.closePath();return new THREE.ShapeGeometry(sh,12);});const m=new THREE.Mesh(g,dark);m.rotation.y=side*Math.PI/2;m.position.set(side*1.269,.48,z);shell.add(m);}}
 }
 // Continuous front and rear walls with a defined opening for each glazed panel.
 box(shell,2.40,1.10,.17,0,.98,F+.035,paint,.14);box(shell,2.40,.37,.18,0,2.90,F+.035,paint,.10);
 box(shell,2.32,1.22,.05,0,2.13,F-.067,glass,.11);for(const x of [-1.17,1.17])box(shell,.13,1.43,.20,x,2.18,F+.04,dark,.035);
 box(shell,2.43,1.67,.17,0,1.25,R-.035,paint,.13);box(shell,2.43,.30,.15,0,2.91,R-.035,paint,.08);for(const x of [-1.14,1.14])box(shell,.15,1.07,.15,x,2.48,R-.04,paint,.045);
 box(shell,2.12,.94,.055,0,2.47,R+.056,glass,.095);
 box(shell,2.39,.24,.17,0,.50,F+.01,paint,.09);box(shell,2.39,.24,.17,0,.50,R-.01,paint,.09);
 box(shell,1.54,.065,.028,0,1.03,F-.071,dark,.02);box(shell,.14,.12,.028,0,1.17,F-.084,silver,.045);
 const headlights=[],brakes=[],indicators=[];
 for(const side of [-1,1]){
  box(bus,.46,.21,.085,side*.88,.69,F-.06,dark,.065);
  for(const dx of [-.105,.075]){const m=material(0xc4d1d1);headlights.push(m);cyl(bus,.082,.038,side*.88+dx,.70,F-.112,m);}
  const i=material(0x87602e);indicators.push([side,i]);cyl(bus,.056,.031,side*1.075,.67,F-.111,i);
  for(let n=0;n<3;n++){const r=[.083,.062,.047][n],x=side*(1.015-n*.085),y=.70+n*.18,m=material(n===1?0x9b6b32:0x9a302c);cyl(bus,r+.018,.025,x,y,R+.066,dark);cyl(bus,r,.03,x,y,R+.084,m);if(n===1)indicators.push([side,m]);else brakes.push(m);}
  if(lod<2){if(arguments[1]!==true){box(bus,.42,.065,.08,side*1.46,2.67,F+.47,dark,.02);box(bus,.18,.43,.20,side*1.68,2.45,F+.47,dark,.045);box(bus,.015,.34,.15,side*1.78,2.45,F+.47,silver);}const w=box(bus,.79,.023,.025,side*.47,1.61,F-.102,dark);w.rotation.z=side*.19;}
 }
 // Orange electronic panels; share one canvas for destination plus a separate rear number.
 const labels=[];if(lod<2){for(const [w,h,x,y,z,ry] of [[2.10,.30,0,2.73,F-.10,Math.PI],[.68,.22,.35,2.66,R+.095,0],[1.10,.20,1.278,2.66,-5.43,Math.PI/2]]){const cv=textCanvas(384,80,'',{bg:'#17201f',color:'#f9a52d'}),m=canvasMaterial(cv);const o=new THREE.Mesh(geom('label:'+w+':'+h,()=>new THREE.PlaneGeometry(w,h)),m);o.position.set(x,y,z);o.rotation.y=ry;bus.add(o);labels.push({cv,m,rear:ry===0});}}
 const doorParts=[];
 for(let i=0;i<doors.length;i++){const [a,b]=doors[i],w=b-a,z=(a+b)/2,h=2.24,base=.65,g=new THREE.Group();g.name='Door opening '+(i+1);g.position.set(1.235,base+h/2,z);bus.add(g);let parts=[];
  for(const sign of [-1,1]){box(g,.10,h,.052,0,0,sign*w/2,dark);const p=new THREE.Group();p.name='Outward plug leaf '+(i+1);g.add(p);
   const d=w/2-.025;box(p,.077,.32,d,0,-.96,0,paint);
   // Window plane covers an aperture; rails provide the opaque edges.
   box(p,.067,1.73,.045,0,.12,-d/2+.025,dark);box(p,.067,1.73,.045,0,.12,d/2-.025,dark);box(p,.065,.10,d,0,1.02,0,dark);box(p,.035,1.64,d-.085,0,.12,0,glass);box(p,.06,.062,d,0,-.74,0,dark);parts.push({p,sign,d,progress:0});}
  box(g,.12,.085,w,0,1.14,0,dark);doorParts.push(parts);
 }
 // Seats and red hand rails. Back compartment is raised, rear door remains a real entrance.
 if(lod<2){for(const z of (lod===0?[-5.65,-4.75,-1.62,-.69,.22,1.26]:[-5.5,-1.5,.4]))for(const side of [-1,1]){if(side===1&&doors.some(([a,b])=>z>a-.30&&z<b+.30))continue;const y=z>-1.6?1.39:1.04;for(const x of [side*.64,side*.99]){box(bus,.32,.11,.39,x,y,z,seat,.035);box(bus,.32,.55,.09,x,y+.31,z+.17,seat,.045);box(bus,.07,.29,.12,x,y-.22,z,lining);}if(lod===0)box(bus,.035,1.72,.035,side*.42,2.03,z+.29,rail);}
  for(const x of [-.44,.44])box(bus,.042,.042,9.5,x,2.77,-2.7,rail);
  box(bus,.47,.12,.48,-.67,1.10,-7.62,seat,.04);box(bus,.45,.62,.12,-.67,1.42,-7.37,seat,.05);box(bus,1.04,.30,.46,-.64,1.37,F+.45,dark,.06);
  box(bus,.04,1.72,.61,-.28,1.80,-7.20,glass);
 }
 box(bus,1.48,.13,2.19,0,3.17,-1.38,lining,.07);
 const wheels=[];
 for(const z of axles)for(const side of [-1,1]){const g=new THREE.Group();g.position.set(side*1.15,.49,z);bus.add(g);const spin=new THREE.Group();g.add(spin);cyl(spin,.49,.30,0,0,0,rubber,'x');cyl(spin,.29,.328,0,0,0,silver,'x');cyl(spin,.12,.35,0,0,0,dark,'x');if(lod===0)for(let i=0;i<6;i++)cyl(spin,.025,.02,side*.179,Math.cos(i*Math.PI/3)*.19,Math.sin(i*Math.PI/3)*.19,silver,'x');wheels.push({g,spin,front:z<0});}
 let phase=0,last='';
 function update(s,dt,destination=''){bus.position.set(s.x,s.y||0,s.z);bus.rotation.set(Math.atan(s.grade||0),-s.yaw,Math.atan(s.roll||0),'YXZ');phase-=s.speed*dt/.49;
  for(const w of wheels){w.g.rotation.y=w.front?-(s.steer||0)*Math.PI/180:0;w.spin.rotation.x=phase;}
  for(let i=0;i<3;i++)for(const d of doorParts[i]){d.progress=approach(d.progress,s.doors?.[i]?1:0,dt*1.7);const q=d.progress,slide=Math.max(0,(q-.22)/.78);d.p.position.set(.13*Math.min(1,q/.22),0,d.sign*(d.d/2+.007+slide*d.d*.89));}
  const blink=Math.floor(performance.now()/400)%2===0;
  for(const [side,m] of indicators)m.color.setHex(blink&&(s.indicator===3||s.indicator===side)?0xffc032:0x87602e);
  for(const m of headlights){m.color.setHex(s.lightMode>=2?0xfff6d2:0xc4d1d1);m.emissive.setHex(s.lightMode>=2?0xffeed2:0);m.emissiveIntensity=s.lightMode>=2?1.8:0;}
  for(const m of brakes)m.color.setHex(s.pedal<-.1||s.retarderActual>5?0xff5142:s.lights?0xe83831:0x9a302c);
  if(last!==destination){last=destination;for(const {cv,m,rear} of labels){const c=cv.getContext('2d');c.fillStyle='#17201f';c.fillRect(0,0,384,80);c.font='bold 43px Arial';c.fillStyle='#f9a52d';c.textAlign='center';c.textBaseline='middle';c.fillText(rear?destination.split(' ')[0]:destination,192,40,370);m.map.needsUpdate=true;}}
 }
 const setLivery=color=>paint.color.set(color);
 update({x:0,z:0,yaw:0,speed:0,doors:[false,false,false]},0,'MARTIN');
 return {bus,update,doorParts,setLivery,salonSource:[floor,lining,seat,rail]};
}
