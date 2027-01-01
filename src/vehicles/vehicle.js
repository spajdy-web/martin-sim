// Original mesh model based on the supplied Urbanway CNG reference photographs.
// No downloaded bus models or photo textures; actual details are approximated.
function roundShape(w,h,r){const a=w/2,b=h/2,k=Math.min(r,a,b),s=new THREE.Shape();s.moveTo(-a+k,-b);s.lineTo(a-k,-b);s.quadraticCurveTo(a,-b,a,-b+k);s.lineTo(a,b-k);s.quadraticCurveTo(a,b,a-k,b);s.lineTo(-a+k,b);s.quadraticCurveTo(-a,b,-a,b-k);s.lineTo(-a,-b+k);s.quadraticCurveTo(-a,-b,-a+k,-b);return s;}
function roundBox(parent,w,h,d,x,y,z,mat,r=.11){const shape=roundShape(w,h,r),bev=Math.min(r*.38,d*.12);const geo=new THREE.ExtrudeGeometry(shape,{depth:Math.max(.001,d-2*bev),bevelEnabled:bev>.001,bevelSize:bev,bevelThickness:bev,bevelSegments:2,steps:1,curveSegments:5});geo.translate(0,0,-d/2+bev);const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;}
function canvasMaterial(canvas){const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide});}
function printedMaterial(canvas){const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshLambertMaterial({map:tex,transparent:true,alphaTest:.2,side:THREE.DoubleSide});}

function textCanvas(w,h,text,{size=48,bg='#20352d',color='#eff4dd',bold=true}={}){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=color;x.font=(bold?'bold ':'')+size+'px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(text,w/2,h/2,w-12);return c;}
// Merge opaque static siblings for ambient vehicles without touching wheel or
// door pivots. Cached geometry is immutable and shared across identical buses.
const aiBatchGeometry=new Map();
function batchAmbientBus(root,type,shared=false){
 let groupNumber=0;
 function recur(parent){
  const n=groupNumber++;for(const child of [...parent.children])if(!child.isMesh)recur(child);
  const buckets=new Map();for(const m of parent.children){if(!m.isMesh||Array.isArray(m.material)||m.material.transparent||m.geometry.isInstancedBufferGeometry||!m.geometry.attributes.normal)continue;const key=m.material.uuid;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(m);}
  let ordinal=0;for(const list of buckets.values()){if(list.length<2)continue;
   const key=type+':'+n+':'+ordinal++,mat=list[0].material;let geo=aiBatchGeometry.get(key);
   if(!geo){const pv=[],nv=[],uv=[],ix=[],point=new THREE.Vector3(),normal=new THREE.Vector3(),nm=new THREE.Matrix3();for(const m of list){m.updateMatrix();nm.getNormalMatrix(m.matrix);const p=m.geometry.attributes.position,nn=m.geometry.attributes.normal,t=m.geometry.attributes.uv,g=m.geometry.index,base=pv.length/3;
    for(let i=0;i<p.count;i++){point.fromBufferAttribute(p,i).applyMatrix4(m.matrix);normal.fromBufferAttribute(nn,i).applyMatrix3(nm).normalize();pv.push(point.x,point.y,point.z);nv.push(normal.x,normal.y,normal.z);uv.push(t?t.getX(i):0,t?t.getY(i):0);}
    for(let i=0;i<(g?.count||p.count);i++)ix.push(base+(g?g.getX(i):i));}
    geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pv,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nv,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeBoundingSphere();aiBatchGeometry.set(key,geo);
   }
   for(const m of list){parent.remove(m);if(!shared)m.geometry.dispose();}parent.add(new THREE.Mesh(geo,mat));
  }
 }recur(root);
}
function makeUrbanway(){
 const bus=new THREE.Group(),paint=material(0x56b631,{metalness:.18,roughness:.36}),lightPaint=material(0x70c847,{metalness:.13,roughness:.38}),black=material(0x192423,{roughness:.65}),rubber=material(0x171b1b),glass=material(0x7d9a9e,{roughness:.13,metalness:.06,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}),rearBlack=material(0x282e2d,{roughness:.4}),silver=material(0xa6afa9,{roughness:.34,metalness:.6}),rimMat=material(0x8e9995,{metalness:.45,roughness:.4});
 // Chassis is centred over the rear axle, as in the original kinematic model.
 const zFront=-8.83,zBack=3.23;
 // Solid components form a closed passenger compartment, except functional entrances.
 const shell= new THREE.Group();shell.name='UrbanWay shell';bus.add(shell);
 const floorMat=material(0x555b58,{roughness:.9}),ceiling=material(0xd0d5c9),interiorSide=material(0xa6aea5);
 const openings=[[-8.04,-6.76],[-3.44,-2.16],[1.26,2.54]];
 function sideSpan(side,a,b){if(b-a<.025)return;const z=(a+b)/2,d=b-a;
   meshBox(shell,.10,1.14,d,side*1.215,1.10,z,paint);
   meshBox(shell,.08,.20,d,side*1.215,3.015,z,paint);
   meshBox(shell,.05,.22,d,side*1.155,1.20,z,interiorSide);
 }
 sideSpan(-1,zFront+.05,zBack-.05);
 let at=zFront+.05;for(const [a,b] of openings){sideSpan(1,at,a);at=b;}sideSpan(1,at,zBack-.05);
 meshBox(shell,2.40,.17,11.95,0,.62,-2.8,floorMat);
 meshBox(shell,2.30,.07,11.86,0,3.025,-2.8,ceiling);
 // Front mask and full rear wall, including the opaque engine compartment.
 roundBox(shell,2.45,.94,.18,0,.96,zFront+.04,paint,.10);
 roundBox(shell,2.43,.27,.15,0,2.995,zFront+.045,black,.075);
 for(const side of [-1,1])roundBox(shell,.13,1.69,.16,side*1.16,2.14,zFront+.05,black,.045);
 roundBox(shell,2.45,2.60,.18,0,1.84,zBack-.04,paint,.12);
 // Passenger saloon: seats, poles, driver partition, wheel housings and continuous ceiling.
 const seat=material(0x486454,{roughness:.9}),seatBack=material(0x66796e),rail=material(0xd4a843,{metalness:.25,roughness:.45});
 for(const z of [-5.65,-4.75,-3.85,-1.43,-.54,.35,2.78])for(const side of [-1,1]){
  if(side===1&&openings.some(([a,b])=>z>a-.30&&z<b+.30))continue;
  for(const x of [side*.60,side*.95]){
   roundBox(bus,.34,.12,.43,x,1.07,z,seat,.045);roundBox(bus,.34,.62,.10,x,1.39,z+.18,seatBack,.055);
   meshBox(bus,.075,.36,.18,x,.86,z,floorMat);
  }
  meshBox(bus,.035,1.87,.035,side*.42,2.04,z+.23,rail);
 }
 for(const x of [-.47,.47])meshBox(bus,.043,.043,9.1,x,2.79,-2.3,rail);
 for(const z of [-6.1,0])for(const side of [-1,1])roundBox(bus,.55,.49,1.16,side*.91,.92,z,interiorSide,.12);
 roundBox(bus,.48,.14,.56,-.68,1.15,-7.76,seat,.055);roundBox(bus,.47,.68,.13,-.68,1.48,-7.48,seatBack,.065);
 roundBox(bus,1.10,.32,.49,-.53,1.37,-8.40,black,.09);
 const steering=new THREE.Mesh(new THREE.TorusGeometry(.22,.024,8,24),black);steering.rotation.x=-.7;steering.position.set(-.65,1.64,-8.03);bus.add(steering);
 meshBox(bus,.036,1.72,.71,-.25,1.80,-7.37,glass);
 roundBox(bus,2.45,.19,11.85,0,3.10,-2.8,paint,.16);
 roundBox(bus,2.37,.17,11.50,0,3.19,-2.8,material(0x3c4741),.16);
 // Underbody, wheel cut-outs, green skirts and front/rear bumper bands.
 meshBox(bus,2.15,.22,11.65,0,.47,-2.8,black);
 const axles=[-6.1,0];
 for(const side of [-1,1]){
  const intervals=[[zFront+.13,axles[0]-.58],[axles[0]+.58,axles[1]-.58],[axles[1]+.58,zBack-.15]];
  for(const [a,b] of intervals){let spans=[[a,b]];if(side===1)for(const [u,v] of openings)spans=spans.flatMap(([l,r])=>v<=l||u>=r?[[l,r]]:[[l,Math.min(r,u)],[Math.max(l,v),r]].filter(([x,y])=>y-x>.025));for(const [l,r] of spans){meshBox(bus,.11,.43,r-l,side*1.215,.65,(l+r)/2,paint);meshBox(bus,.04,.055,r-l,side*1.278,.49,(l+r)/2,black);}}
  for(const z of axles){const sh=new THREE.Shape();sh.moveTo(-.64,0);sh.lineTo(-.64,.24);sh.absarc(0,.24,.64,Math.PI,0,true);sh.lineTo(.64,0);sh.lineTo(-.64,0);
   const p=new THREE.Mesh(new THREE.ShapeGeometry(sh,12),black);p.rotation.y=side*Math.PI/2;p.position.set(side*1.259,.49,z);bus.add(p);}
 }
 roundBox(bus,2.40,.36,.18,0,.53,zFront+.02,black,.13);roundBox(bus,2.42,.39,.2,0,.52,zBack-.02,black,.12);
 // Front windshield, fascia and actual-looking trim without reproducing photograph text.
 roundBox(bus,2.30,1.58,.045,0,2.13,zFront-.063,glass,.14);
 for(const side of [-1,1]){const blade=roundBox(bus,.96,.035,.035,side*.54,1.49,zFront-.105,black,.012);blade.rotation.z=side*.16;const arm=roundBox(bus,.46,.022,.025,side*.45,1.43,zFront-.11,black,.008);arm.rotation.z=side*.27;}
 
 roundBox(bus,2.19,.44,.11,0,2.92,zFront-.065,rearBlack,.07);
 const displayCan=textCanvas(768,148,'10  VRÚTKY',{size:64,bg:'#19221e',color:'#f5f0d7'});const displayMat=canvasMaterial(displayCan);
 const display=new THREE.Mesh(new THREE.PlaneGeometry(2.07,.38),displayMat);display.rotation.y=Math.PI;display.position.set(0,2.93,zFront-.133);bus.add(display);
 roundBox(bus,2.16,.22,.11,0,1.25,zFront-.086,silver,.10);roundBox(bus,1.10,.07,.07,0,1.18,zFront-.15,black,.025);
 const badge=textCanvas(320,86,'IVECO',{size:57,bg:'#a6afa9',color:'#46514e'}),badgeMat=canvasMaterial(badge);const badgeM=new THREE.Mesh(new THREE.PlaneGeometry(.71,.16),badgeMat);badgeM.rotation.y=Math.PI;badgeM.position.set(0,1.255,zFront-.158);bus.add(badgeM);
 const headlights=[],frontIndicators=[],rearIndicators=[],brakelights=[];
 const lightOff=flat(0xc8d7ce),redOff=flat(0x9a302c);
 for(const side of [-1,1]){
  const a=roundBox(bus,.48,.30,.095,side*.88,.87,zFront-.08,black,.07);
  const lamp=roundBox(bus,.405,.20,.07,side*.88,.89,zFront-.14,lightOff,.045);headlights.push(lamp);
  for(const o of [-.11,.105])roundBox(bus,.13,.13,.04,side*.88+o,.89,zFront-.189,silver,.04);
  const ind=roundBox(bus,.31,.095,.07,side*.91,1.112,zFront-.14,flat(0x80552d),.021);frontIndicators.push(ind);
  roundBox(bus,.11,.105,.055,side*.98,.62,zFront-.15,silver,.04);
 }
 // Rear black upper panel, cooling grilles, C-shaped lamp strips and green lower mask.
 roundBox(bus,2.39,.86,.12,0,2.70,zBack+.015,rearBlack,.14);
 roundBox(bus,1.78,.44,.06,-.12,2.76,zBack+.096,black,.05);
 for(let i=0;i<13;i++)meshBox(bus,.021,.37,.025,-.9+i*.12,2.76,zBack+.136,material(0x484f4b));
 roundBox(bus,1.37,.32,.13,0,2.10,zBack+.06,rearBlack,.06);
 const rearCan=textCanvas(160,94,'10',{size:68,bg:'#202824',color:'#ecf2d9'}),rearMat=canvasMaterial(rearCan),rearDisplay=new THREE.Mesh(new THREE.PlaneGeometry(.61,.30),rearMat);rearDisplay.position.set(0,2.10,zBack+.137);bus.add(rearDisplay);
 roundBox(bus,.18,1.65,.095,-1.07,1.40,zBack+.06,black,.07);roundBox(bus,.18,1.65,.095,1.07,1.40,zBack+.06,black,.07);
 for(const side of [-1,1]){const red=roundBox(bus,.115,1.49,.045,side*1.065,1.40,zBack+.12,redOff,.045);brakelights.push(red);
  const ind=roundBox(bus,.115,.23,.053,side*1.067,1.02,zBack+.15,flat(0x9d7033),.025);rearIndicators.push(ind);}
 const plate=textCanvas(320,82,'MT · SIM',{size:53,bg:'#e6e8df',color:'#1e2926'}),plateMat=canvasMaterial(plate),pm=new THREE.Mesh(new THREE.PlaneGeometry(.56,.14),plateMat);pm.position.set(0,.65,zBack+.126);bus.add(pm);
 // Dark side glazing; separate glass segments, seams and under-window livery.
 const rightDoors=[-7.40,-2.80,1.90],doorParts=[];
 const gaps=[[zFront+.05,-8.04],[-6.76,-3.44],[-2.16,1.26],[2.54,zBack-.05]];
 for(const side of [-1,1]){
  const spans=side===1?gaps:[[zFront+.05,-6.76],[-6.76,-5.04],[-5.04,-3.26],[-3.26,-1.48],[-1.48,.25],[.25,1.70],[1.70,zBack-.05]];
  for(const [a,b] of spans){
   let count=Math.max(1,Math.round((b-a)/1.52)),wide=(b-a)/count;
   for(let i=0;i<count;i++){const z=a+(i+.5)*wide;meshBox(bus,.045,1.37,.065,side*1.235,2.30,a+i*wide,black);meshBox(bus,.035,1.37,wide+.012,side*1.243,2.30,z,glass);meshBox(bus,.045,.055,wide,side*1.25,1.645,z,black);meshBox(bus,.045,.055,wide,side*1.25,2.975,z,black);}
  }
  meshBox(bus,.039,.08,11.57,side*1.256,3.03,-2.80,black);
  // Abstract white Turiec silhouette on the lower panel. Stable original graphics, not a copied decal.
  const art=document.createElement('canvas');art.width=1536;art.height=170;const c=art.getContext('2d');c.fillStyle='#57b831';c.fillRect(0,0,1536,170);
  c.fillStyle='#eef2dc';c.beginPath();c.moveTo(0,145);c.quadraticCurveTo(250,126,395,76);c.quadraticCurveTo(575,135,710,100);c.lineTo(825,49);c.lineTo(893,104);c.lineTo(1001,23);c.lineTo(1091,96);c.quadraticCurveTo(1280,60,1536,125);c.lineTo(1536,170);c.lineTo(0,170);c.closePath();c.fill();
  c.fillStyle='#fff';c.font='bold 59px Arial';c.fillText('DPMM',42,65);c.font='bold 30px Arial';c.fillText('MHD MARTIN  ·  CNG',45,105);
  const mat=printedMaterial(art);
  const stripes=side===1?[[zFront+.16,-8.04],[-6.76,-3.44],[-2.16,1.26],[2.54,zBack-.16]]:[[zFront+.16,zBack-.16]];
  for(const [a,b] of stripes){const geo=new THREE.PlaneGeometry(b-a,.62),uv=geo.attributes.uv;for(let i=0;i<uv.count;i++){const t=uv.getX(i);uv.setX(i,side===1?1-((a+(1-t)*(b-a)-zFront)/(zBack-zFront)):(a+t*(b-a)-zFront)/(zBack-zFront));}const m=new THREE.Mesh(geo,mat);m.rotation.y=side*Math.PI/2;m.position.set(side*1.270,1.20,(a+b)/2);bus.add(m);}
 
 }
 for(let i=0;i<3;i++){const z=rightDoors[i],g=new THREE.Group();g.position.set(1.256,1.77,z);bus.add(g);let leaves=[];
  for(const side of [-1,1]){meshBox(g,.09,2.36,.055,0,0,side*.652,black);}
  meshBox(g,.11,.08,1.30,0,1.17,0,black);meshBox(g,.11,.065,1.30,0,-1.14,0,black);
  for(const side of [-1,1]){const p=new THREE.Group();p.name='UrbanWay door '+(i+1)+' '+side;p.position.set(0,0,side*.015);g.add(p);const inner=side*.311;
   meshBox(p,.058,.42,.613,0,-.90,inner,black);meshBox(p,.016,.28,.54,.035,-.89,inner,paint);
   meshBox(p,.055,.085,.613,0,1.06,inner,black);
   for(const dz of [side*.034,side*.600])meshBox(p,.060,1.94,.054,0,.045,dz,black);
   meshBox(p,.028,1.81,.535,0,.10,inner,glass);
   meshBox(p,.061,.055,.613,0,.29,inner,black);
   meshBox(p,.036,1.56,.038,-.045,.05,inner,rail);leaves.push({p,side,progress:0});}
  doorParts.push(leaves);}
 // Roof-mounted CNG covers and HVAC.
 roundBox(bus,1.80,.34,4.52,0,3.40,-.15,paint,.23);roundBox(bus,1.70,.30,2.70,0,3.35,-4.95,lightPaint,.20);
 roundBox(bus,1.43,.16,1.17,0,3.32,2.16,black,.125);for(let i=0;i<7;i++)meshBox(bus,.08,.04,.8,-.52+i*.17,3.425,2.18,silver);
 // Wheels with visible rubber, rim and lug nuts. Separate carrier for steering and spin.
 const wheels=[];
 for(const z of axles)for(const side of [-1,1]){const carrier=new THREE.Group();carrier.position.set(side*1.18,.49,z);bus.add(carrier);const spin=new THREE.Group();carrier.add(spin);let tyre=new THREE.Mesh(new THREE.CylinderGeometry(.49,.49,.30,24),rubber);tyre.rotation.z=Math.PI/2;spin.add(tyre);let rim=new THREE.Mesh(new THREE.CylinderGeometry(.294,.294,.335,18),rimMat);rim.rotation.z=Math.PI/2;spin.add(rim);
  let cap=new THREE.Mesh(new THREE.CylinderGeometry(.114,.114,.35,18),silver);cap.rotation.z=Math.PI/2;spin.add(cap);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;let lug=new THREE.Mesh(new THREE.SphereGeometry(.027,6,6),black);lug.position.set(side*.176,Math.cos(a)*.194,Math.sin(a)*.194);spin.add(lug);}wheels.push({carrier,spin,front:z<0});}
 if(arguments[0]!==true)for(const side of [-1,1]){meshBox(bus,.55,.075,.09,side*1.43,2.69,-8.06,black);let mirror=roundBox(bus,.17,.51,.22,side*1.70,2.43,-8.08,black,.06);meshBox(bus,.018,.43,.17,side*1.79,2.43,-8.08,material(0x9eb8bc,{metalness:.5,roughness:.19}));}
 const reverseMat=flat(0x929895),reverseLamps=[];for(const x of [-.68,.68])reverseLamps.push(roundBox(bus,.19,.09,.04,x,.66,zBack+.136,reverseMat,.016));
 const doorMats=rightDoors.map((z,i)=>{const m=flat(0x727d70);meshBox(bus,.034,.045,.36,1.32,2.77,z,m);return m;});
 const phase={value:0};let lastDest='';
 function update(s,dt,destination){
  bus.position.set(s.x,s.y||0,s.z);bus.rotation.set(Math.atan(s.grade||0),-s.yaw,Math.atan(s.roll||0),'YXZ');
  phase.value-=s.speed*dt/.49;reverseMat.color.setHex(s.battery&&s.gear===-1?0xfff8dc:0x929895);doorMats.forEach((m,i)=>m.color.setHex(s.battery&&s.doors[i]?0xffe6bc:0x727d70));
  for(const w of wheels){w.carrier.rotation.y=w.front?-s.steer*Math.PI/180:0;w.spin.rotation.x=phase.value;}
  for(let i=0;i<3;i++)for(const d of doorParts[i]){d.progress=approach(d.progress,s.doors[i]?1:0,dt*2);const a=d.progress*Math.PI/2;d.p.rotation.y=-d.side*a;d.p.position.z=d.side*(.015+.60*Math.sin(a));}
  const blink=Math.floor(performance.now()/400)%2===0;
  for(const lamps of [frontIndicators,rearIndicators])lamps.forEach((m,i)=>m.material.color.setHex(blink&&(s.indicator===3||s.indicator===(i===0?-1:1))?0xffbc38:0x80552d));
  headlights.forEach(m=>m.material.color.setHex(s.lightMode>=2?0xfff6d2:s.lights?0xd9d3ae:0xb8c6c0));
  brakelights.forEach(m=>m.material.color.setHex(s.pedal<-.1||s.retarderActual>5&&s.speed>.5?0xff5142:s.lights?0xe83831:0x852d28));
  if(destination!==lastDest){lastDest=destination;let c=displayCan.getContext('2d');c.fillStyle='#19221e';c.fillRect(0,0,768,148);c.font='bold 63px Arial';c.fillStyle='#f0f3db';c.textBaseline='middle';c.textAlign='center';c.fillText(destination,384,74,746);displayMat.map.needsUpdate=true;let a=rearCan.getContext('2d');a.fillStyle='#202824';a.fillRect(0,0,160,94);a.font='bold 65px Arial';a.textAlign='center';a.textBaseline='middle';a.fillStyle='#edf2d9';a.fillText(/^\d+/.test(destination)?destination.match(/^\d+/)[0]:'—',80,47,145);rearMat.map.needsUpdate=true;}
 }
 return {bus,update,doorParts,salonSource:[floorMat,ceiling,interiorSide,seat,seatBack,rail]};
}

function buildCabin(isSOR=false,isUrban=false,isCrossway=false){
 const custom=isSOR||isUrban||isCrossway;
 const cab=new THREE.Group(),trim=material(0x28302f,{roughness:.8}),soft=material(0x3d4744,{roughness:.8}),black=material(0x171e1d),screenFrame=material(0x202826),buttonMat=material(0x313a37),controls=[],mirrorScreens=[],mirrors=[];
 const dashCanvas=document.createElement('canvas');dashCanvas.width=custom?1000:1400;dashCanvas.height=custom?386:440;const dashMat=canvasMaterial(dashCanvas);dashMat.map.generateMipmaps=false;dashMat.map.minFilter=THREE.LinearFilter;
 const pcCanvas=document.createElement('canvas');pcCanvas.width=840;pcCanvas.height=330;const pcMat=canvasMaterial(pcCanvas);pcMat.map.generateMipmaps=false;pcMat.map.minFilter=THREE.LinearFilter;
 const panel=new THREE.Group();cab.add(panel);
 const pc=new THREE.Group();pc.name="Trip computer";cab.add(pc);
 roundBox(panel,1.09,1.15,.06,0,0,-.045,screenFrame,.02);
 const display=new THREE.Mesh(new THREE.PlaneGeometry(1,1),dashMat);panel.add(display);
 roundBox(pc,1.10,1.14,.065,0,0,-.046,screenFrame,.022);const pcScreen=new THREE.Mesh(new THREE.PlaneGeometry(1,1),pcMat);pc.add(pcScreen);pcScreen.userData.action='pc-open';controls.push(pcScreen);if(isUrban){const brand=new THREE.Mesh(new THREE.PlaneGeometry(.54,.075),canvasMaterial(textCanvas(280,40,'Martintek',{size:27,bg:'#202826',color:'#b8c2bb'})));brand.position.set(0,-.55,.006);pc.add(brand);}
 // Low curved-profile dashboard base, ventilation housings and narrow A-pillars.
 const dashboardBase=roundBox(cab,3.64,.21,.53,.18,-1.13,-1.92,trim,.08);
 const pillarL=roundBox(cab,.048,2.15,.11,-2.00,.02,-2.07,trim,.02);
 const pillarR=roundBox(cab,.048,2.15,.11,2.00,.02,-2.07,trim,.02);
 const sidePanel=new THREE.Group();cab.add(sidePanel);
 roundBox(sidePanel,.74,.25,.065,0,0,-.04,trim,.05);
 function textPlane(parent,label,w,h,x,y,z,bg='#293431',fg='#eff0dc'){const c=textCanvas(160,72,label,{size:35,bg,color:fg});const cm=canvasMaterial(c);if(bg.startsWith('rgba'))cm.transparent=true;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),cm);m.position.set(x,y,z);parent.add(m);return m;}
 function makeBtn(parent,label,x,y,action,opt={}){
  const w=opt.w||.08,h=opt.h||.073,red=opt.red||false;
  const edge=roundBox(parent,w+.012,h+.012,.04,x,y,-.002,black,.012);
  const mat=material(red?0x832823:opt.blue?0x245b99:0x3b4743,{roughness:.65,emissive:red?0x0:0x050a07});
  let cap;if(red){const circle=new THREE.Mesh(new THREE.CylinderGeometry(w*.43,w*.43,.023,20),mat);circle.rotation.x=Math.PI/2;circle.position.set(x,y,.031);parent.add(circle);cap=circle;}
  else cap=roundBox(parent,w,h,.027,x,y,.027,mat,.012);
  let text=textPlane(parent,label,w*.78,h*.65,x,y,.063,red?'rgba(130,38,34,.01)':'#37423e',red?'#f7d8d1':'#cbd7d1');
  if(action){cap.userData.action=action;edge.userData.action=action;text.userData.action=action;controls.push(cap,edge,text);}return {cap,mat,action,rest:cap.position.z};
 }
 const gearButtons=[makeBtn(sidePanel,'D',-.16,.055,'drive'),makeBtn(sidePanel,'N',-.07,.06,'neutral'),makeBtn(sidePanel,'R',.02,.06,'reverse'),makeBtn(sidePanel,'H',.13,.06,'station'),makeBtn(sidePanel,'V',.23,.06,'demand')];
 // Small left-side parking lever; independent of the H station button.
 const parkingBase=new THREE.Group(),parkingLever=new THREE.Group();cab.add(parkingBase);parkingBase.add(parkingLever);
 const parkingHousing=roundBox(parkingBase,.18,.12,.17,0,-.045,0,trim,.025);
 const parkingStem=roundBox(parkingLever,.042,.145,.05,0,.045,0,black,.012);
 const parkingGrip=roundBox(parkingLever,.102,.056,.075,0,.126,.005,soft,.014);
 for(const m of [parkingHousing,parkingStem,parkingGrip]){m.userData.action='parking';controls.push(m);}
 const redButtons=[makeBtn(sidePanel,'1',-.15,-.040,'front',{red:true,w:.10,h:.10}),makeBtn(sidePanel,'2+',0,-.040,'other',{red:true,w:.10,h:.10}),makeBtn(sidePanel,'♬',.15,-.040,'warning',{red:true,w:.10,h:.10})];
 const ventL=new THREE.Group(),ventR=new THREE.Group();cab.add(ventL);cab.add(ventR);
 for(const vent of [ventL,ventR]){roundBox(vent,.118,.10,.018,0,0,0,black,.012);for(let j=0;j<4;j++)meshBox(vent,.098,.012,.014,0,-.034+j*.022,.015,soft);}
 const wheel=new THREE.Group();wheel.name="Steering wheel";cab.add(wheel);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(.355,.034,12,52),material(0x1c2423,{roughness:.9}));wheel.add(rim);
 const hub=roundBox(wheel,.18,.17,.085,0,0,.035,soft,.035);
 for(const a of [Math.PI*.15,Math.PI*.85,Math.PI*1.5]){const spoke=roundBox(wheel,.075,.265,.045,Math.cos(a)*.145,Math.sin(a)*.145,0,soft,.025);spoke.rotation.z=a-Math.PI/2;}
 // One continuous, softly chamfered dashboard shell instead of three raised screens.
 let urbanBattery,urbanEngine,urbanHeat,urbanWings=[],sorDeck,sorLowerConsole,sorPCMount,sorTell,sorTellMat,sorTellCanvas,sorGear=[],sorDoors=[],sorH,sorV,sorPhoto,sorLight,sorInterior,sorHazard,sorKneeling,sorRockers=[];
 if(custom){
  sidePanel.visible=false;parkingBase.visible=false;ventL.visible=ventR.visible=false;dashboardBase.visible=false;
  controls.length=0;controls.push(pcScreen);
  sorDeck=new THREE.Group();sorDeck.name=isUrban?'UrbanWay sloping dashboard':'SOR sloping dashboard';cab.add(sorDeck);
  const bezel=material(0x1e2224,{roughness:.79}),housing=material(0x444749,{roughness:.86}),inset=material(0x303335,{roughness:.76}),rubber=material(0x191c1e,{roughness:.9});
  // Shared top edge and one slope. Deep backing connects the face to the dash body.
  // The dashboard is supported by a full-width lower shell; the PC is mounted on a stem.
  sorLowerConsole=roundBox(cab,2.77,.48,.44,0,0,0,material(0x333739,{roughness:.88}),.085);sorLowerConsole.name='SOR lower console';
  sorPCMount=roundBox(cab,.084,1,.072,0,0,0,bezel,.021);sorPCMount.name='SOR PC mounting bracket';
  const shell=roundBox(sorDeck,2.88,.70,.19,0,0,-.095,housing,.095);shell.name=isUrban?'UrbanWay continuous housing':'SOR continuous housing';
  roundBox(sorDeck,2.81,.632,.021,0,0,-.003,inset,.065);
  // Shallow seams delineate switch banks, without projecting above the common surface.
  for(const x of [-1.065,1.065]){roundBox(sorDeck,.676,.555,.008,x,-.016,.009,bezel,.045);}
  roundBox(sorDeck,1.468,.492,.025,0,-.048,.008,rubber,.025);
  panel.remove(...panel.children.filter(o=>o!==display));sorDeck.add(panel);
  panel.position.set(0,-.048,.023);panel.scale.set(1.414,.455,1);
  panel.name=isUrban?'UrbanWay analog instruments':'SOR digital display';display.name='SOR screen surface';
  sorTell=new THREE.Group();sorDeck.add(sorTell);
  sorTell.position.set(0,.248,.017);roundBox(sorTell,1.47,.091,.010,0,0,0,rubber,.012);
  sorTellCanvas=document.createElement('canvas');sorTellCanvas.width=1360;sorTellCanvas.height=100;
  sorTellMat=canvasMaterial(sorTellCanvas);const tell=new THREE.Mesh(new THREE.PlaneGeometry(1.428,.075),sorTellMat);tell.position.z=.006;sorTell.add(tell);tell.name='SOR telltale row';
  // Small original vector pictograms. They are drawn as opaque white ink on a
  // transparent texture, then tinted only when the switch is active/backlit.
  function glyph(parent,kind,w,h,x,y,z){
   const cv=document.createElement('canvas');cv.width=128;cv.height=128;
   const c=cv.getContext('2d');c.clearRect(0,0,128,128);c.strokeStyle=c.fillStyle='#fff';c.lineWidth=7;c.lineCap='round';c.lineJoin='round';
   const ln=(...ps)=>{c.beginPath();c.moveTo(ps[0],ps[1]);for(let i=2;i<ps.length;i+=2)c.lineTo(ps[i],ps[i+1]);c.stroke();};
   const rect=(x,y,w,h)=>c.strokeRect(x,y,w,h);
   const circ=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();};
   if(['D','N','R','H'].includes(kind)){c.font='bold 85px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(kind,64,69);}
   else if(kind==='DEV'){c.font='bold 45px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('DEV',64,69);}
   else if(kind==='battery'||kind==='batteryOff'){rect(20,35,88,65);rect(30,25,15,10);rect(83,25,15,10);ln(31,65,47,65);ln(81,55,81,75);ln(71,65,91,65);if(kind==='batteryOff')ln(15,15,115,115);}
   else if(kind==='engine'||kind==='engineOff'){c.beginPath();c.arc(64,64,43,.4,Math.PI*2-.5);c.stroke();ln(102,16,103,43,78,40);if(kind==='engineOff')ln(15,15,115,115);}
   else if(kind==='front'||kind==='other'||kind==='demand'){rect(28,21,72,86);ln(64,21,64,107);rect(36,30,19,30);rect(73,30,19,30);if(kind==='front')ln(9,65,21,52,21,77,9,65);if(kind==='other')ln(110,52,122,65,110,78);}
   else if(kind==='buzzer'){ln(26,49,42,49,64,28,64,100,42,79,26,79,26,49);for(let i=0;i<2;i++){c.beginPath();c.arc(61,64,24+i*17,-.9,.9);c.stroke();}}
   else if(kind==='hazard'){ln(64,18,113,106,15,106,64,18);ln(64,47,64,75);circ(64,90,2);}
   else if(kind==='interior'||kind==='interior2'){rect(24,22,80,40);for(const n of [26,64,102])ln(n,80,n,99);if(kind==='interior2')ln(40,76,30,88,40,99);}
   else if(kind==='kneelUp'||kind==='kneelDown'){rect(18,33,78,50);rect(24,40,35,22);circ(35,91,9);circ(78,91,9);const sign=kind==='kneelUp'?-1:1;ln(111,38,111,91);ln(100,65+sign*23,111,65+sign*34,122,65+sign*23);}
   else if(kind==='photo'){rect(23,24,82,80);ln(64,24,64,104);for(let n=0;n<3;n++)ln(34,40+n*18,53,40+n*18);}
   else if(kind==='lamp'){ln(48,26,48,100);c.beginPath();c.moveTo(48,26);c.quadraticCurveTo(117,32,117,63);c.quadraticCurveTo(117,94,48,100);c.stroke();for(const n of [41,64,87])ln(13,n,35,n+8);}
   else if(kind==='vent'){circ(64,64,17);for(let i=0;i<4;i++){const a=i*Math.PI/2;ln(64+20*Math.cos(a),64+20*Math.sin(a),64+48*Math.cos(a+.28),64+48*Math.sin(a+.28));}}
   else if(kind==='window'){rect(25,27,78,66);ln(39,77,65,47,90,77);}
   else if(kind==='heat'){for(let i=0;i<3;i++){c.beginPath();c.moveTo(35+i*28,101);c.bezierCurveTo(10+i*28,80,60+i*28,54,35+i*28,28);c.stroke();}}
   else if(kind==='wiper'){ln(21,93,35,29,101,29,109,93,21,93);ln(64,87,86,46);ln(67,50,100,69);}
   else if(kind==='info'){circ(64,64,40);ln(64,54,64,83);circ(64,38,2);}
   const mat=canvasMaterial(cv);mat.transparent=true;mat.depthWrite=false;
   const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);o.position.set(x,y,z);parent.add(o);return o;
  }
  function bind(o,action){if(action){o.userData.action=action;controls.push(o);}return o;}
  function faceHit(parent,w,h,x,y,z,action){
   if(!action)return;
   const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));m.position.set(x,y,z);parent.add(m);bind(m,action);
  }
  function squareGear(label,x,y,action){
   const w=.083,h=.083;
   roundBox(sorDeck,w+.015,h+.015,.014,x,y,.013,rubber,.007);
   const pivot=new THREE.Group();sorDeck.add(pivot);pivot.position.set(x,y,.032);
   const mat=material(label==='N'?0x235caa:0x25282a,{roughness:.62});
   roundBox(pivot,w,h,.030,0,0,0,mat,.005);
   const icon=glyph(pivot,label,.064,.064,0,0,.017);
   faceHit(pivot,w+.006,h+.006,0,0,.019,action);
   pivot.name='SOR gear '+label;
   return {pivot,mat,icon,rest:.032,pressed:.005,label};
  }
  // Rocker section: both outer edges sit higher than the middle in neutral.
  // +rotation presses the lower half, -rotation presses the upper half.
  function rocker(x,y,lower,upper,action,positions=2,upperAction=null){
   const w=.068,h=.092;
   roundBox(sorDeck,w+.014,h+.014,.011,x,y,.015,rubber,.007);
   const pivot=new THREE.Group();pivot.position.set(x,y,.024);sorDeck.add(pivot);
   const v=[],idx=[];const yz=[[-h/2,-.012],[-h/2,.016],[0,.002],[h/2,.016],[h/2,-.012]];
   for(const side of [-1,1])for(const [yy,zz] of yz)v.push(side*w/2,yy,zz);
   // End caps and sidewalls: use a consistent outward winding.
   for(let j=1;j<4;j++){idx.push(0,j,j+1,5,5+j+1,5+j);}
   for(let j=0;j<5;j++){const k=(j+1)%5;idx.push(j,5+j,k,k,5+j,5+k);}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();
   const mat=material(0x35383a,{roughness:.7,side:THREE.DoubleSide});
   pivot.add(new THREE.Mesh(geo,mat));
   const icons=[];
   if(lower){const o=glyph(pivot,lower,.045,.032,0,-h*.25,.011);o.rotation.x=-.30;icons.push({o,side:1});}
   if(upper){const o=glyph(pivot,upper,.045,.032,0,h*.25,.011);o.rotation.x=.30;icons.push({o,side:2});}
   faceHit(pivot,w+.007,h*.50,0,-h*.25,.021,action);
   faceHit(pivot,w+.007,h*.50,0,h*.25,.021,upperAction||action);
   const a={pivot,icons,positions,position:0,action};pivot.name='SOR rocker '+(action||lower||'blank');sorRockers.push(a);return a;
  }
  function blank(x,y){roundBox(sorDeck,.069,.093,.008,x,y,.016,material(0x292c2d,{roughness:.85}),.005);}
  function pushButton(x,y,kind,action,red=false){
   const r=.038,mat=material(red?0xa02622:0x424649,{roughness:.66});
   const socket=new THREE.Mesh(new THREE.CylinderGeometry(r+.007,r+.007,.012,28),rubber);socket.rotation.x=Math.PI/2;socket.position.set(x,y,.015);sorDeck.add(socket);
   const pivot=new THREE.Group();pivot.position.set(x,y,.030);sorDeck.add(pivot);
   const cap=new THREE.Mesh(new THREE.CylinderGeometry(r,r-.003,.026,28),mat);cap.rotation.x=Math.PI/2;pivot.add(cap);
   const icon=glyph(pivot,kind,.052,.052,0,0,.015);faceHit(pivot,.082,.082,0,0,.02,action);
   pivot.name='SOR push '+kind;return {pivot,mat,icon,rest:.030};
  }
  function roundVent(x,y){
   const f=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.016,32),rubber);f.rotation.x=Math.PI/2;f.position.set(x,y,.017);sorDeck.add(f);
   const outer=new THREE.Mesh(new THREE.TorusGeometry(.050,.006,8,32),housing);outer.position.set(x,y,.029);sorDeck.add(outer);
   for(let j=-2;j<=2;j++)meshBox(sorDeck,.009,Math.sqrt(.047**2-(j*.018)**2)*1.8,.012,x+j*.018,y,.026,housing);
  }
  roundVent(-.825,.202);roundVent(.825,.202);
  if(isCrossway){
   urbanBattery=rocker(-1.30,.19,'battery','batteryOff','battery-switch',2);
   urbanEngine=rocker(-1.19,.19,'engine','engineOff','engine-switch',2);
   sorLight=pushButton(-1.065,.19,'lamp','lights');
   sorLight.knob=roundBox(sorLight.pivot,.018,.052,.014,0,0,.012,black,.006);
   sorHazard=pushButton(.83,.25,'hazard','hazard',true);
   sorInterior=rocker(-1.30,.045,'interior','interior2','interior-lower',3,'interior-upper');
   for(const x of [-1.30,-1.19,-1.08,-.97]){blank(x,-.112);blank(x,-.235);}
   sorH=pushButton(.86,.08,'H','station');
   rocker(1.05,.08,'heat',null,null,2);blank(1.18,.08);blank(1.30,.08);
   sorKneeling=rocker(.86,-.055,'kneelDown','kneelUp',null,3);
   for(const x of [.97,1.08,1.19,1.30])blank(x,-.055);
   sorDoors=[pushButton(.87,-.225,'front','front',true),pushButton(1.075,-.225,'other','other',true),pushButton(1.28,-.225,'buzzer','warning',true)];
  }else if(isUrban){
   // Two console wings, angled towards the driver, control groups on independent local axes.
   urbanBattery=rocker(-1.30,.19,'battery','batteryOff','battery-switch',2);
   urbanEngine=rocker(-1.19,.19,'engine','engineOff','engine-switch',2);
   for(const x of [-1.30,-1.19])roundBox(sorDeck,.085,.109,.009,x,.19,.011,material(0x9a3530),.007);
   sorLight=pushButton(-1.065,.19,'lamp','lights');
   sorLight.knob=roundBox(sorLight.pivot,.018,.052,.014,0,0,.012,black,.006);
   sorHazard=pushButton(-.91,.015,'hazard','hazard',true);
   urbanHeat=rocker(-1.30,.045,'heat',null,null,2);
   sorInterior=rocker(-1.19,.045,'interior','interior2','interior-lower',3,'interior-upper');
   for(const x of [-1.30,-1.19,-1.08,-.97]){blank(x,-.112);blank(x,-.235);}
   sorH=pushButton(.86,.08,'H','station');
   ['D','N','R'].forEach((label,i)=>sorGear.push(squareGear(label,1.02+i*.112,.08,['drive','neutral','reverse'][i])));
   sorKneeling=rocker(.86,-.055,'kneelDown','kneelUp',null,3);
   sorV=rocker(.97,-.055,'DEV',null,'demand',2);
   rocker(1.08,-.055,'other',null,null,2);blank(1.19,-.055);blank(1.30,-.055);
   sorDoors=[pushButton(.87,-.225,'front','front',true),pushButton(1.075,-.225,'other','other',true),pushButton(1.28,-.225,'buzzer','warning',true)];
   // Wing twist applied to surface, backing and switches together. 
   for(const side of [-1,1]){const wing=new THREE.Group();wing.position.x=side*.755;wing.rotation.y=-side*.14;sorDeck.add(wing);urbanWings.push(wing);
    for(const obj of [...sorDeck.children])if(obj!==wing&&!urbanWings.includes(obj)&&obj!==panel&&obj!==sorTell&&obj!==shell&&Math.sign(obj.position.x)===side&&Math.abs(obj.position.x)>.755){obj.position.x-=side*.755;wing.add(obj);}
   }
  }else{
  roundVent(-.825,.202);roundVent(.825,.202);
  // Left: lighting rotary selector, rocker bank, and red hazard control.
  sorLight=pushButton(-1.29,.202,'lamp','lights');
  const knob=roundBox(sorLight.pivot,.018,.052,.014,0,0,.012,material(0x2a2c2d),.006);sorLight.knob=knob;
  for(const [x,kind] of [[-1.30,'wiper'],[-1.196,'heat'],[-1.092,'vent'],[-.988,'window']])rocker(x,.018,kind,null,null,3);
  sorHazard=pushButton(-.823,.018,'hazard','hazard',true);
  for(const [x,kind] of [[-1.30,'window'],[-1.196,'heat'],[-1.092,'info']])rocker(x,-.133,kind,null,null,3);
  blank(-.988,-.133);blank(-.884,-.133);blank(-1.30,-.249);blank(-1.196,-.249);
  // Right: unambiguous three-position interior and kneeling; demand & photocell are two-position.
  sorInterior=rocker(.996,.206,'interior','interior2','interior-lower',3,'interior-upper');
  sorKneeling=rocker(1.106,.206,'kneelDown','kneelUp',null,3);
  rocker(1.216,.206,'vent',null,null,3);
  sorH=pushButton(.825,.069,'H','station');
  sorV=rocker(.956,.020,'demand',null,'demand',2);
  sorPhoto=rocker(1.065,.020,'photo',null,'photocell',2);
  rocker(1.175,.020,'window',null,null,3);
  for(const x of [.825,.956,1.065,1.175])blank(x,-.101);
  sorDoors=[pushButton(.843,-.236,'front','front',true),pushButton(.969,-.236,'other','other',true),pushButton(1.146,-.236,'buzzer','warning',true)];
  ['D','N','R'].forEach((label,i)=>sorGear.push(squareGear(label,1.341,.069-i*.116,['drive','neutral','reverse'][i])));
  }
 }
 // Only the upper wheel arc intrudes into the field of view.
 const stalk=roundBox(cab,.065,.30,.06,-.40,-1.10,-1.59,black,.015);stalk.rotation.z=-1.05;
 for(const side of [-1,1]){
  const target=new THREE.WebGLRenderTarget(148,292,{depthBuffer:true,stencilBuffer:false});target.texture.colorSpace=THREE.SRGBColorSpace;
  const mc=new THREE.PerspectiveCamera(54,148/292,.12,330);
  mirrors.push({side,target,camera:mc});

 }
 function layout(aspect,touch,pcOverride){
  const l=custom?sorDashboardLayout(aspect,touch):dashboardLayout(aspect,touch),p=custom?sorPCLayout(aspect,touch):pcLayout(aspect,touch);if(pcOverride)Object.assign(p,pcOverride);if(isUrban||isCrossway){l.tilt=-Math.PI*.22;l.y-=.03;}
  if(custom){
   sorDeck.position.set(l.x,l.y,l.z);sorDeck.rotation.x=l.tilt;sorDeck.scale.setScalar(l.scale);
   sorLowerConsole.position.set(l.x,l.y-.52*l.scale,l.z+.10*l.scale);sorLowerConsole.scale.setScalar(l.scale);
   const upper=new THREE.Vector3(p.x,p.y-p.h*.48,p.z-.055),anchor=sorDeckPoint(l,(p.x-l.x)/l.scale,.31,.015),lower=new THREE.Vector3(anchor.x,anchor.y,anchor.z);
   const delta=upper.clone().sub(lower);sorPCMount.position.copy(upper).add(lower).multiplyScalar(.5);sorPCMount.scale.set(l.scale,delta.length(),l.scale);sorPCMount.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  }
  else{panel.position.set(l.x,l.y,l.z);panel.scale.set(l.w,l.h,1);}
  pc.position.set(p.x,p.y,p.z);pc.scale.set(p.w,p.h,1);
  sidePanel.position.set(p.x+.03,p.y-.37,p.z+.075);sidePanel.scale.set(Math.min(1,aspect/1.14),Math.min(1,aspect/1.14),1);
  parkingBase.position.set(-.91*Math.min(1,aspect/1.14),touch?-.89:-1.04,-1.67);parkingBase.scale.setScalar(Math.min(1,aspect/1.14));
  wheel.position.set(-.065,custom?(touch?-1.23:-1.31):(touch?-1.045:-1.155),custom?-1.59:-1.50);wheel.scale.setScalar(Math.min(1,aspect/1.12));
  dashboardBase.position.y=touch?-1.10:-1.22;
  ventL.position.set(l.x-l.w*.58,l.y+.095,l.z+.03);ventR.position.set(l.x+l.w*.58,l.y+.095,l.z+.03);
  const edge=aspect*Math.tan(67*Math.PI/360)*2.07;
  pillarL.position.set(-edge+.032,.04,-2.07);pillarR.position.set(edge-.032,.04,-2.07);

 }
 let gaugeKey='',pcKey='',tellKey='';
 function updateGauges(s){wheel.rotation.z=-s.steer*Math.PI/180*3.4;
 const key=[(typeof localDaylight!=='undefined'&&localDaylight<.35),Math.round(s.speed*7.2),Math.round(s.rpm/25),Math.round(s.air1*10),Math.round(s.air2*10),Math.round(s.oilTemp),Math.round(s.fuel),Math.round(s.adBlue*10),Math.floor(s.drivingTime),s.battery,s.engine,s.airReady,s.condition,s.gear,s.transmission,s.retarderActual,s.station,s.parking,s.demandEnabled,s.doors.join(''),s.requestedDoors?.join(''),s.outsideRequestedDoors?.join(''),s.accessibleRequest,s.doorWarning>0,s.stopRequested,s.indicator,s.lightMode,s.cngReady,s.passengers].join('|');
 if(key!==gaugeKey){gaugeKey=key;if(custom){if(isCrossway)drawCrosswayDisplay(dashCanvas,s);else if(isUrban)drawUrbanDisplay(dashCanvas,s);else drawSORDisplay(dashCanvas,s);}else drawDashboard(dashCanvas,s);dashMat.map.needsUpdate=true;}
 const tk=[s.battery,s.indicator,s.parking,s.lightMode,s.airReady,s.condition<25,s.condition<45,s.stopRequested,s.retarderActual>0,Math.floor(performance.now()/400)%2].join('|');
 if(custom&&tk!==tellKey){tellKey=tk;if(isCrossway)drawCrosswayTelltales(sorTellCanvas,s);else drawSORTelltales(sorTellCanvas,s,isUrban);sorTellMat.map.needsUpdate=true;}
 }
 function update(s,info){updateGauges(s);const k=JSON.stringify(info)+s.battery;if(k!==pcKey){pcKey=k;drawPC(pcCanvas,info,s);pcMat.map.needsUpdate=true;}
  wheel.rotation.z=-s.steer*Math.PI/180*3.4;
  if(custom){
   const backlit=s.battery&&s.lightMode>0;
   const glow=(icon,on,col=isUrban?0xffbe66:0xb6d594)=>icon.material.color.setHex(on?col:0xe9ebeb);
   const push=(btn,on,col=isUrban?0xffbe66:0xb6d594)=>{btn.pivot.position.z=btn.rest-(on?.007:0);glow(btn.icon,!!on||backlit,col);};
   sorGear.forEach((v,i)=>{const on=[s.gear===1,s.gear===0,s.gear===-1][i];v.pivot.position.z=on?v.pressed:v.rest;glow(v.icon,s.battery&&on,isUrban?0xffb54d:0xffd84a);});
   sorDoors.forEach((v,i)=>{const on=s.battery&&(i===0?s.doors[0]:i===1?s.doors.slice(1).some(Boolean):false);v.mat.color.setHex(on?0xe53a2d:0x9c2621);v.mat.emissive.setHex(on?0xdc271a:0);v.mat.emissiveIntensity=on?.75:0;glow(v.icon,false);});
   const rockerState=(v,pos)=>{v.position=pos;v.pivot.rotation.x=pos===1?.30:pos===2?-.30:0;for(const {o,side} of v.icons)glow(o,backlit||pos===side);};
   for(const v of sorRockers)rockerState(v,0);
   if(sorV)rockerState(sorV,s.battery&&s.demandEnabled?1:2);
   if(sorPhoto)rockerState(sorPhoto,s.battery&&s.photocellEnabled?1:2);
   if(isUrban||isCrossway){rockerState(urbanBattery,s.battery?1:2);rockerState(urbanEngine,s.engine?1:2);}
   rockerState(sorInterior,s.battery&&s.interiorLights?(s.interiorLightPosition===2?2:1):0);
   rockerState(sorKneeling,0);
   push(sorH,s.battery&&(isUrban||isCrossway?s.station:s.stationArmed));push(sorHazard,s.battery&&s.indicator===3);
   glow(sorLight.icon,backlit);sorLight.knob.rotation.z=-Math.min(2,s.lightMode||0)*Math.PI/7;
   return;
  }
  parkingLever.rotation.z=approach(parkingLever.rotation.z,s.parking?-.44:.45,.10);
  for(const [i,on] of [s.gear===1,s.gear===0,s.gear===-1,s.station,s.demandEnabled].entries()){const m=gearButtons[i].mat;m.emissive.setHex(on?0x325d39:0x0);}
  for(const [i,on] of [s.doors[0],s.doors.slice(1).some(Boolean),false].entries()){let m=redButtons[i].mat;m.color.setHex(on?0xd93d31:0x822d29);m.emissive.setHex(on?0xb71e13:0x0);m.emissiveIntensity=on?.68:0;}
 }
 let mirrorFrames=0;
 function renderMirrors(renderer,scene,bus,s,now,mirrorMode,viewer){
  if(mirrorMode==='off')return;
  const reduced=mirrorMode==='reduced',range=mirrorRange20(mirrorMode),rigs=bus.live18;
  if(!rigs)return;
  const feeds=Object.values(rigs).map(r=>r.feed).filter(Boolean),visible=feeds.map(o=>o.visible);
  const oldBus=bus.visible,prev=renderer.getRenderTarget(),oldAuto=renderer.autoClear;
  bus.visible=true;renderer.autoClear=true;feeds.forEach(o=>o.visible=false);
  const windows=bus.mirrorWindows24||[];for(const [mesh,original,tint] of windows)mesh.material=tint;
  try{
   for(const m of mirrors){
    const rig=rigs[m.side];if(!s.damage[m.side]?.attached)continue;
    const g=rig.face.geometry.parameters,h=reduced?192:292,w=Math.max(64,Math.round(h*g.width/g.height));
    if(m.target.width!==w||m.target.height!==h)m.target.setSize(w,h);
    if(!reflectCamera20(m.camera,rig,viewer||driverEye20(s,bus),range))continue;
    const was=rig.base.visible;rig.base.visible=false;
    try{renderer.setRenderTarget(m.target);renderer.clear();renderer.render(scene,m.camera);mirrorFrames++;}
    finally{rig.base.visible=was}
   }
  }finally{for(const [mesh,original] of windows)mesh.material=original;feeds.forEach((o,i)=>o.visible=visible[i]);renderer.setRenderTarget(prev);renderer.autoClear=oldAuto;bus.visible=oldBus}
 }
 return {cab,pillars:[pillarL,pillarR],layout,update,updateGauges,controls,mirrors,renderMirrors,dashCanvas,pcCanvas,sorTellCanvas,sorDeck,sorGear,sorRockers,mirrorFrames:()=>mirrorFrames};
}

// Original articulated 280-inspired model. The forward body is based at the driven
// middle axle; the trailer has its own yaw and position around the moving hitch.
function makeIkarus(){
 const bus=new THREE.Group(),front=new THREE.Group(),trailer=new THREE.Group(),bellows=new THREE.Group();bus.add(front,trailer,bellows);
 const maroon=material(0x812d32,{metalness:.14,roughness:.43}),cream=material(0xe5dfcf),black=material(0x252928),glass=material(0x344b50,{metalness:.2,roughness:.16}),trim=material(0xa6a6a0,{metalness:.45,roughness:.42}),rubber=material(0x252323),rim=material(0xb4ada0),lamp=material(0xe7dec8),red=material(0xc32928),amber=material(0xec942c),fold=material(0x4b4945);
 const parts=[],wheels=[],doors=[],indicators=[],stops=[],heads=[];
 const b=(p,w,h,d,x,y,z,m,r=.035)=>roundBox(p,w,h,d,x,y,z,m,r);
 function body(p,z0,z1,doorsAt,axles,first,last){
  const center=(z0+z1)/2,len=z1-z0;
  b(p,2.48,2.27,len,0,1.81,center,maroon,.065);
  b(p,2.52,.23,len,0,3.015,center,cream,.08);
  b(p,2.54,.12,len,0,2.86,center,cream,.035);
  for(const side of [-1,1]){
   b(p,.084,.085,len-.12,side*1.27,1.42,center,trim);
   b(p,.06,.085,len-.12,side*1.27,.64,center,trim);
   for(let at=z0+.79;at<z1-.38;at+=1.46){
    if(side===1&&doorsAt.some(q=>Math.abs(q-at)<1.02))continue;
    b(p,.056,.97,1.33,side*1.274,2.35,at,cream,.03);
    b(p,.067,.88,1.21,side*1.308,2.35,at,glass,.035);
    b(p,.069,.037,1.17,side*1.345,2.67,at,trim,.006);
    b(p,.07,.87,.038,side*1.346,2.35,at,trim,.006);
   }
   for(const wz of axles){
    const ar=new THREE.Mesh(new THREE.CircleGeometry(.65,22),black);ar.rotation.y=side*Math.PI/2;ar.position.set(side*1.29,.55,wz);p.add(ar);
    const carrier=new THREE.Group();carrier.position.set(side*1.23,.53,wz);p.add(carrier);const spin=new THREE.Group();carrier.add(spin);
    let t=new THREE.Mesh(new THREE.CylinderGeometry(.53,.53,.27,24),rubber);t.rotation.z=Math.PI/2;spin.add(t);
    let disk=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.29,20),rim);disk.rotation.z=Math.PI/2;spin.add(disk);
    let hub=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.33,16),trim);hub.rotation.z=Math.PI/2;spin.add(hub);
    wheels.push({carrier,spin,front:first&&wz<0});
   }
  }
  for(const z of doorsAt){
   b(p,.075,2.12,1.32,1.285,1.56,z,black,.03);
   const open=[];
   for(let i=0;i<4;i++){const hinge=new THREE.Group();hinge.position.set(1.335,0,z-.60+i*.40);p.add(hinge);const leaf=new THREE.Group();hinge.add(leaf);
    b(leaf,.078,2.06,.312,0,1.55,0,cream,.025);b(leaf,.085,1.43,.17,.044,1.72,0,glass,.025);
    open.push({hinge,sign:i%2?1:-1});
   }doors.push(open);
  }
  if(first){
   const z=z0-.055;
   b(p,2.38,1.34,.10,0,2.34,z,cream,.09);for(const x of [-.57,.57])b(p,1.035,1.12,.08,x,2.37,z-.066,glass,.07);
   b(p,2.41,.46,.12,0,1.35,z-.06,black,.035);b(p,2.46,.22,.16,0,.78,z-.10,cream,.05);
   for(const x of [-1.0,1.0]){let l=new THREE.Mesh(new THREE.CircleGeometry(.145,24),lamp.clone());l.rotation.y=Math.PI;l.position.set(x,1.36,z-.135);p.add(l);heads.push(l);indicators.push(b(p,.19,.09,.04,x,1.72,z-.10,amber.clone()));}
   for(let i=0;i<3;i++)b(p,1.58,.04,.05,0,1.20+i*.12,z-.13,trim,.005);
   const name=textCanvas(256,96,'IKARUS',{size:43,bg:'#812d32',color:'#e4ddcb'});const label=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.20),canvasMaterial(name));label.rotation.y=Math.PI;label.position.set(0,1.77,z-.12);p.add(label);
   for(const side of [-1,1]){b(p,.48,.07,.09,side*1.46,2.83,z+.15,black);b(p,.18,.46,.22,side*1.67,2.57,z+.15,black,.04);}
  }
  if(last){
   const z=z1+.04;b(p,2.38,1.22,.09,0,2.41,z,cream,.09);b(p,2.15,1.01,.07,0,2.42,z+.07,glass,.06);
   b(p,2.46,.23,.17,0,.72,z+.09,cream,.045);
   for(const side of [-1,1]){stops.push(b(p,.24,.24,.07,side*1.02,1.00,z+.09,red.clone()));indicators.push(b(p,.22,.22,.07,side*.77,1.00,z+.09,amber.clone()));}
  }
 }
 body(front,-8.05,1.66,[-7.05,-2.16],[-5.4,0],true,false);
 body(trailer,.43,7.50,[1.32,6.45],[4.65],false,true);
 // Seven physical bellows ribs interpolate between the front and articulated trailer.
 for(let i=0;i<9;i++){
  const g=new THREE.Group();bellows.add(g);b(g,2.42,2.40,.075,0,1.70,0,i%2?fold:black,.055);parts.push(g);
 }
 const destCanvas=textCanvas(600,120,'10  VRÚTKY',{size:56,bg:'#dddcca',color:'#343b31'}),destMat=canvasMaterial(destCanvas),display=new THREE.Mesh(new THREE.PlaneGeometry(1.68,.28),destMat);
 display.rotation.y=Math.PI;display.position.set(-.04,2.92,-8.176);front.add(display);
 const reverseMat=flat(0x919895);for(const x of [-.5,.5])b(trailer,.15,.13,.04,x,1.0,7.67,reverseMat,.02);
 let phase=0,lastText='';
 function update(s,dt,destination){
  bus.position.set(s.x,s.y||0,s.z);bus.rotation.set(Math.atan(s.grade||0),-s.yaw,Math.atan(s.roll||0),'YXZ');const a=s.articulation||0;trailer.position.set(0,0,2.05);const worldTrailer=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.atan(s.trailerGrade??s.grade??0),-(s.trailerYaw??s.yaw),Math.atan(s.trailerRoll??s.roll??0),'YXZ'));trailer.quaternion.copy(bus.quaternion).invert().multiply(worldTrailer);
  // Front edge of trailer and back edge of front body form the ends of the accordion.
  for(let i=0;i<parts.length;i++){const f=i/(parts.length-1);parts[i].position.set(-Math.sin(a)*.43*f,0,1.66+(.39+.43*Math.cos(a))*f);parts[i].quaternion.identity().slerp(trailer.quaternion,f);}
  phase-=s.speed*dt/.53;reverseMat.color.setHex(s.battery&&s.gear===-1?0xfff8dc:0x919895);for(const w of wheels){w.carrier.rotation.y=w.front?-s.steer*Math.PI/180:0;w.spin.rotation.x=phase;}
  doors.forEach((ls,i)=>ls.forEach(({hinge,sign})=>hinge.rotation.y=approach(hinge.rotation.y,s.doors[i]?sign*1.35:0,dt*4.4)));
  const blink=Math.floor(performance.now()/400)%2===0;
  indicators.forEach((m,i)=>m.material.color.setHex(blink&&(s.indicator===3||s.indicator===(i%2?1:-1))?0xffbe38:0xa26b2b));
  stops.forEach(m=>m.material.color.setHex(s.pedal<-.1||s.retarderActual>5?0xff5142:s.lights?0xe83831:0x852d28));
  heads.forEach(m=>{m.material.color.setHex(s.lightMode>=2?0xfff6d2:s.lights?0xd9d3ae:0xb8bcb0);m.material.emissive.setHex(s.lightMode>=2?0xffecc9:s.lights?0xa9a180:0);m.material.emissiveIntensity=s.lightMode>=2?2.0:.3;});
  if(lastText!==destination){lastText=destination;let c=destCanvas.getContext('2d');c.fillStyle='#dedfca';c.fillRect(0,0,600,120);c.fillStyle='#343b31';c.font='bold 54px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(destination,300,60,580);destMat.map.needsUpdate=true;}
 }
 return {bus,update};
}

// Real, bounded-range light sources for the player only. AI lamps remain inexpensive materials.
function buildPlayerLights(scene){
 // One broad beam replaces two overlapping expensive dynamic spotlights; optical lamp meshes remain separate.
 const lights=[0].map(side=>{const beam=new THREE.SpotLight(0xffeed4,0,65,.30,.68,2);beam.visible=true;scene.add(beam,beam.target);return{side,beam};});
 // Soft additive light volume, an economical approximation of scattering in air.
 const volumeMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{strength:{value:0}},vertexShader:'varying vec2 vUv; varying vec3 vN; varying vec3 vView;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vView=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 vUv;varying vec3 vN;varying vec3 vView;uniform float strength;void main(){float edge=pow(abs(dot(normalize(vN),normalize(vView))),1.7);float fade=sin(vUv.y*3.14159)*pow(vUv.y,.6);gl_FragColor=vec4(1.,.91,.73,strength*edge*fade);}'});
 const volume=new THREE.Mesh(new THREE.CylinderGeometry(0,6,24,20,1,true),volumeMat);volume.visible=false;scene.add(volume);
 const halos=typeof glowSprite==='function'?[-1,1].flatMap(side=>[{side,front:true,g:glowSprite(0xffefcf,1.35)},{side,front:false,g:glowSprite(0xff322c,.88)}]):[];for(const h of halos)scene.add(h.g);
 const entry=new THREE.PointLight(0xffedcf,0,5,2);entry.visible=true;scene.add(entry);
 const cabinLamp=new THREE.Object3D();
 return {halos,update(s,cockpit,playing,enabled=true,effects=true,daylight=1){
  const cfg=configFor(s),fx=Math.sin(s.yaw),fz=-Math.cos(s.yaw),rx=Math.cos(s.yaw),rz=Math.sin(s.yaw),ground=s.y||0;
  const mode=s.battery?(s.lightMode||0):0;
  for(const {side,beam} of lights){
   const nose=cfg.front+.45,x=s.x+fx*nose+side*rx*.84,z=s.z+fz*nose+side*rz*.84,alt=ground+(s.grade||0)*nose+.85;
   beam.visible=enabled;beam.intensity=enabled&&playing&&mode>=2?(mode===3?590:380):0;beam.distance=mode===3?85:50;beam.angle=mode===3?.30:.42;
   beam.position.set(x,alt,z);const ahead=mode===3?48:22;beam.target.position.set(x+fx*ahead,alt+(s.grade||0)*ahead-(mode===3?.45:2.1),z+fz*ahead);
  }
  volume.visible=!!(effects&&enabled&&playing&&mode>=2);if(volume.visible){const beam=lights[0].beam,dir=beam.target.position.clone().sub(beam.position).normalize(),len=mode===3?36:24;volume.position.copy(beam.position).addScaledVector(dir,len/2);volume.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),dir);volume.scale.set(1,len/24,1);volumeMat.uniforms.strength.value=(mode===3?.23:.17)*(1-daylight*.74)*(cockpit?.70:1);}
  for(const h of halos){const longitudinal=h.front?cfg.front+.18:-cfg.rear-.15;h.g.position.set(s.x+fx*longitudinal+rx*h.side*.89,ground+.85+(s.grade||0)*longitudinal,s.z+fz*longitudinal+rz*h.side*.89);if(s.vehicleId==='sor'){h.g.position.set(h.side*(h.front?1.02:1.063),h.front?.69:.96,h.front?-8.52:3.34);bus.localToWorld(h.g.position)}else if(cfg.historical&&bus.optics18){
    const part=h.front?bus.optics18.front:bus.optics18.back;
    if(part){const ik=cfg.articulated;
     h.g.position.set(-h.side*(ik?(h.front?.86:s.pedal< -5?.835:.97):.86),ik?(h.front?.86:.83):.85,(h.front?1:-1)*(ik?8.26:5.59));
     part.localToWorld(h.g.position);
    }
   }
   h.g.visible=!!(playing&&enabled&&effects&&!cockpit&&(h.front?mode>=2:mode>=1||s.pedal< -5));}
  entry.visible=enabled;entry.intensity=enabled&&playing&&s.battery&&s.doors.some(Boolean)?12:0;
  const i=s.doors.findIndex(Boolean),f=i===0?cfg.front-1.6:i===1?2.8:-1.9;entry.position.set(s.x+fx*f+rx*1.35,ground+2.25,s.z+fz*f+rz*1.35);
  cabinLamp.visible=enabled;cabinLamp.intensity=0;cabinLamp.position.set(s.x+fx*(cfg.front-2.2),ground+2.65,s.z+fz*(cfg.front-2.2));
 }};
}

function updateSalon(model,s){if(!model||!model.bus)return;const cfg=configFor(s);if(!model.salonLamps){const lamps=[],mat=new THREE.MeshBasicMaterial({color:0x333632,toneMapped:false}),clones=new Map(),source=new Set(model.salonSource||[]);model.bus.traverse(o=>{const m=o.material;if(!m?.emissive||!(source.has(m)||/Floor rubber|Seat upholstery|Handrails yellow/i.test(m.name)))return;if(!clones.has(m))clones.set(m,m.clone());o.material=clones.get(m);});for(let z=-cfg.front+1.6;z<cfg.rear-.6;z+=2.35){const m=new THREE.Mesh(new THREE.BoxGeometry(.83,.035,.23),mat);m.position.set(0,2.88,z);model.bus.add(m);lamps.push(m);}model.salonLamps={lamps,mat,mats:[...clones.values()]};}const on=s.battery&&s.interiorLights;if(model.salonLamps.on===on)return;model.salonLamps.on=on;model.salonLamps.mat.color.setHex(on?0xffefcb:0x333632);for(const mat of model.salonLamps.mats){mat.emissive.copy(mat.color);mat.emissiveIntensity=on?.42:0;}}
