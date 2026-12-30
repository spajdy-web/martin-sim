// Special buildings from OSM footprints: no downloaded photos or textures in runtime.
const LANDMARKS={'200356681':'railHalt','321475499':'kosutyChurch','244677090':'martinRail','189357471':'vrutkyRail','245060829':'martinBus','1418242726':'vrutkyShelter','1418242727':'vrutkyShelter','1418242728':'vrutkyShelter','1418242729':'vrutkyShelter','875114136':'fuelRoof','1354621105':'fuelRoof','214452297':'fuelRoof','160780774':'autoWash','1456681522':'washBays','1235148363':'washBays'};
function specialType(t){if(t.building==='school'||t.amenity==='school'||t.amenity==='kindergarten')return 'school';if(['restaurant','pub','bar','cafe'].includes(t.amenity))return t.amenity==='pub'||t.amenity==='bar'?'pub':'restaurant';if(t.building==='church'||t.building==='chapel')return 'church';if(t.amenity==='car_wash')return 'autoWash';if(t.amenity==='pharmacy'||t.healthcare==='pharmacy')return 'pharmacy';if(t.building==='hospital'||t.amenity==='hospital'||t.healthcare==='hospital')return 'hospital';if(t.amenity==='clinic'||t.amenity==='doctors'||t.healthcare||t.building==='clinic'||t.amenity==='dentist')return 'clinic';if(t.building==='train_station')return 'railOther';if(t.amenity==='shelter')return 'shelter';return null;}
function footprintFrame(b){let longest=0,ux=1,uz=0;for(let i=0;i<b.pts.length;i++){const a=b.pts[i],c=b.pts[(i+1)%b.pts.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l>longest){longest=l;ux=(c[0]-a[0])/l;uz=(c[1]-a[1])/l;}}const rx=-uz,rz=ux,local=b.pts.map(([x,z])=>[(x-b.cx)*ux+(z-b.cz)*uz,(x-b.cx)*rx+(z-b.cz)*rz]),u=local.map(p=>p[0]),v=local.map(p=>p[1]),w=Math.max(...u)-Math.min(...u),d=Math.max(...v)-Math.min(...v),cu=(Math.max(...u)+Math.min(...u))/2,cv=(Math.max(...v)+Math.min(...v))/2;return {w,d,x:b.cx+ux*cu+rx*cv,z:b.cz+uz*cu+rz*cv,yaw:Math.atan2(-uz,ux),ux,uz,rx,rz};}
function specialBuilding(g,b,terrain,detail){
 const k=b.special;if(!k||k==='fuelRoof')return false;
 const a=footprintFrame(b),node=new THREE.Group(),base=terrain.at(a.x,a.z)+.08;node.name=k+' '+b.id;node.position.set(a.x,base,a.z);node.rotation.y=a.yaw;g.add(node);
 const X=(w,h,d,x,y,z,c)=>streetBox(node,w,h,d,x,y,z,c),w=a.w,d=a.d,white=0xe6e5dc,gray=0x5d6867,glass=0x54737a,red=0xa16644,green=0x38855b;
 if(k==='kosutyChurch'||k==='church'){
  // Preserve the unusually shaped modern church footprint rather than substituting an apartment.
  const shape=new THREE.Shape(),pts=b.pts.map(([x,z])=>[(x-a.x)*a.ux+(z-a.z)*a.uz,(x-a.x)*a.rx+(z-a.z)*a.rz]);
  pts.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();const h=k==='kosutyChurch'?7.0:Math.max(4,b.h);
  const geom=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});geom.rotateX(-Math.PI/2);node.add(new THREE.Mesh(geom,new THREE.MeshLambertMaterial({color:0xe1d6c1})));
  const cx=pts.reduce((v,p)=>v+p[0],0)/pts.length,cz=pts.reduce((v,p)=>v+p[1],0)/pts.length,pos=[];for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];pos.push(p[0],h,p[1],q[0],h,q[1],cx,h+Math.min(5,d*.20),cz);}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));rg.computeVertexNormals();node.add(new THREE.Mesh(rg,new THREE.MeshLambertMaterial({color:0x736b60,side:THREE.DoubleSide})));
  const outer=pts.reduce((v,p)=>Math.hypot(p[0]-cx,p[1]-cz)>Math.hypot(v[0]-cx,v[1]-cz)?p:v,pts[0]),tx=cx+(outer[0]-cx)*.72,tz=cz+(outer[1]-cz)*.72;
  X(2.6,h+5,2.6,tx,(h+5)/2,tz,0xd4c8b3);X(3.0,.38,3.0,tx,h+5,tz,0x76736b);X(.16,2.0,.18,tx,h+6.1,tz,gray);X(1.12,.16,.18,tx,h+6.4,tz,gray);
  for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);if(l<3.6)continue;const f=new THREE.Group(),nx=dz/l*b.winding,nz=-dx/l*b.winding;f.position.set((p[0]+q[0])/2+nx*.07,0,(p[1]+q[1])/2+nz*.07);f.rotation.y=Math.atan2(nx,nz);node.add(f);for(let n=0,N=Math.max(1,Math.floor(l/3.5));n<N;n++){const x=-l/2+(n+.5)*l/N;streetBox(f,.62,3.6,.12,x,3.85,.06,0x687d83);streetBox(f,.052,3.6,.14,x,3.85,.08,0xbdb9aa);}}
  return true;
 }
 if(['autoWash','washBays','shelter','vrutkyShelter','railHalt'].includes(k)){
  const wash=k==='autoWash'||k==='washBays';const h=wash?3.3:2.55,ww=k==='railHalt'?Math.min(7,Math.max(2,w)):Math.max(2,w),dd=k==='railHalt'?Math.min(3,Math.max(1.7,d)):Math.max(1.7,d);X(ww,.14,dd,0,.13,0,0x939a93);X(ww+.26,.25,dd+.25,0,h,0,wash?0x63787d:0x536e76);
  const bays=k==='washBays'?Math.max(1,Math.floor(ww/4)):1;
  for(let i=0;i<=bays;i++){const xx=-ww/2+i*ww/bays;X(.16,h,.16,xx,h/2,-dd/2,gray);X(.16,h,.16,xx,h/2,dd/2,gray);if(wash)X(.12,h-.30,dd,xx,(h-.30)/2,0,i===0||i===bays?0xc1c5be:0x9ca9a5);}
  if(wash){for(let i=0;i<bays;i++){const xx=-ww/2+(i+.5)*ww/bays;X(.45,1.3,.42,xx+.7,.80,-dd*.36,0x344c51);citySign(node,k==='washBays'?'WAP · '+(i+1):'AUTOMYVÁREŇ',Math.min(ww/bays-.20,4.0),.43,xx,h-.25,dd/2+.18,0,'#426d77');if(k==='autoWash'){X(.18,2.4,.24,xx-ww*.23,1.25,dd*.24,0x3676a1);X(.18,2.4,.24,xx+ww*.23,1.25,dd*.24,0x3676a1);X(ww*.46,.18,.24,xx,2.42,dd*.24,0x3676a1);}}}
  else{X(ww,.06,.10,0,.44,-dd*.28,0x987f5d);X(ww,.08,.42,0,.47,-dd*.28,0x987f5d);X(ww,1.4,.07,0,1.2,-dd/2,0x91adb1);citySign(node,k==='railHalt'?'PRIEKOPA':'NÁSTUPIŠTE',Math.min(ww*.7,4.4),.30,0,h-.23,dd/2+.14,0,'#315565');}return true;
 }
 // Station and medical models retain actual footprint walls using local extruded polygons.
 const rail=k==='martinRail'||k==='vrutkyRail'||k==='railOther',busStation=k==='martinBus',med=['hospital','clinic','pharmacy'].includes(k),classic=k==='vrutkyRail'||k==='railOther';
 const h=rail?(k==='martinRail'?6.4:classic?7.3:6.4):busStation?4.7:Math.max(3.2,b.levels*3.1),co=classic?0xd4c19e:rail?0xf0f0e9:busStation?0xd9d8c8:k==='hospital'?0xe6e3d8:k==='school'?0xe2c9a1:k==='pub'?0xc9ae89:k==='restaurant'?0xf0dfc7:0xe1e7de,roof=classic?0x955f45:0x69787c;
 const pts=b.pts.map(([x,z])=>[(x-a.x)*a.ux+(z-a.z)*a.uz,(x-a.x)*a.rx+(z-a.z)*a.rz]);
 const shape=new THREE.Shape();pts.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
 const geom=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});geom.rotateX(-Math.PI/2);const core=new THREE.Mesh(geom,new THREE.MeshLambertMaterial({color:co}));node.add(core);
 const topGeom=new THREE.ShapeGeometry(shape);topGeom.rotateX(-Math.PI/2);const cap=new THREE.Mesh(topGeom,new THREE.MeshLambertMaterial({color:roof,side:THREE.DoubleSide}));cap.position.y=h+.025;node.add(cap);
 // Individually styled facade, window bays and porticos on the original building edges.
 for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);if(l<2.1)continue;const nx=dz/l*b.winding,nz=-dx/l*b.winding,fac=new THREE.Group();fac.position.set((p[0]+q[0])/2+nx*.055,0,(p[1]+q[1])/2+nz*.055);fac.rotation.y=Math.atan2(nx,nz);node.add(fac);const floors=rail?2:busStation?1:Math.max(1,Math.round(h/3.1)),bay=Math.max(1,Math.min(detail?30:14,Math.round(l/(rail?3.7:detail?3.3:5.0))));
  for(let f=0;f<floors;f++){const yy=f*h/floors+1.62,wh=classic?1.70:1.55;for(let j=0;j<bay;j++){const xx=(j+.5)*l/bay-l/2,ww=Math.min(1.7,l/bay*.68);if(classic&&detail){const sh=new THREE.Shape();sh.moveTo(-ww/2,-wh/2);sh.lineTo(ww/2,-wh/2);sh.lineTo(ww/2,wh/2-ww/2);sh.absarc(0,wh/2-ww/2,ww/2,0,Math.PI,false);sh.closePath();const m=new THREE.Mesh(new THREE.ShapeGeometry(sh,12),new THREE.MeshLambertMaterial({color:glass,side:THREE.DoubleSide}));m.position.set(xx,yy,.045);fac.add(m);}else{if(detail)streetBox(fac,ww+.12,wh+.12,.09,xx,yy,.04,0xc0c9c4);streetBox(fac,ww,wh,.10,xx,yy,.08,glass);}if(detail)streetBox(fac,.045,wh,.12,xx,yy,.10,white);}
   streetBox(fac,l,.10,.12,0,(f+1)*h/floors-.16,.015,classic?0xb39c77:0xbecac6);
  }
  if(l>Math.max(7,w*.34)||l===Math.max(...pts.map((v,j)=>Math.hypot(v[0]-pts[(j+1)%pts.length][0],v[1]-pts[(j+1)%pts.length][1])))){
   const entrance=Math.min(5,l*.40),canH=3.0;streetBox(fac,entrance,2.55,.17,0,1.38,.13,glass);
   for(const xx of [-entrance*.38,0,entrance*.38])streetBox(fac,.055,2.55,.24,xx,1.38,.18,white);
   streetBox(fac,entrance+.65,.22,rail?2.45:1.65,0,canH,rail?1.10:.70,roof);
   for(const xx of [-entrance*.49,entrance*.49])streetBox(fac,.11,canH,.11,xx,canH/2,1.7,rail?0xd0ae51:gray);
   const name=k==='martinRail'?'MARTIN':k==='vrutkyRail'?'VRÚTKY':busStation?'AUTOBUSOVÁ STANICA':k==='pharmacy'?'LEKÁREŇ  +':k==='hospital'?(b.name?.slice(0,44)||'NEMOCNICA'):k==='school'?(b.name||'ŠKOLA'):k==='pub'?(b.name||'HOSTINEC'):k==='restaurant'?(b.name||'REŠTAURÁCIA'):(b.name?.slice(0,44)||'POLIKLINIKA');
   citySign(fac,name,Math.min(l*.83,Math.max(4,name.length*.20)),.58,0,Math.min(h-.38,3.54),.20,0,rail?'#e7e8e4':k==='pharmacy'?'#308447':'#3c6666',rail?'#263c4b':'#ffffff');
   if(med&&k!=='pharmacy'){streetBox(fac,.76,.19,.09,-entrance/2-.6,3.55,.15,green);streetBox(fac,.19,.76,.09,-entrance/2-.6,3.55,.15,green);}
  }
 }
 if(classic){
  // hipped metal/tile roof using the true polygon outline and a narrow ridge.
  const positions=[],indices=[];const ridge=Math.max(1.0,Math.min(3.1,d*.12)),minX=Math.min(...pts.map(p=>p[0])),maxX=Math.max(...pts.map(p=>p[0]));
  const extent=Math.max(1,...pts.map(p=>Math.abs(p[1]))),Y=p=>h+.07+ridge*(1-Math.abs(p[1])/extent),v=p=>[p[0],Y(p),p[1]],tri=(a,b,c)=>{const n=positions.length/3;positions.push(...a,...b,...c);indices.push(n,n+1,n+2);};
  const clip=(poly,side)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],x=a[1]*side,y=b[1]*side;if(x>=0)out.push(a);if((x>=0)!==(y>=0))out.push([a[0]+(b[0]-a[0])*x/(x-y),0]);}return out;};
  for(const ids of THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(...p)),[])){for(const side of [-1,1]){const q=clip(ids.map(i=>pts[i]),side);for(let i=1;i<q.length-1;i++)tri(v(q[0]),v(q[i]),v(q[i+1]));}}
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],q=a[1]*b[1]<0?[a,[a[0]+(b[0]-a[0])*a[1]/(a[1]-b[1]),0],b]:[a,b];for(let j=1;j<q.length;j++){const c=q[j-1],d=q[j];tri([c[0],h,c[1]],v(c),v(d));tri([c[0],h,c[1]],v(d),[d[0],h,d[1]]);}}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));rg.setIndex(indices);rg.computeVertexNormals();node.add(new THREE.Mesh(rg,new THREE.MeshLambertMaterial({color:roof,side:THREE.DoubleSide})));
 }else if(rail){X(Math.min(w*.8,22),.16,Math.min(d*.75,7),0,h+.25,0,gray);}
 return true;
}
