// Original low-poly street vehicle silhouettes; model references inform proportions only.
const CITY_CARS=[
 {name:'Fabia I',l:3.98,w:1.65,h:1.46,roof:.18,front:.19,rear:.45,shape:'hatch'},
 {name:'Octavia II Combi',l:4.57,w:1.77,h:1.46,roof:.04,front:.18,rear:.44,shape:'estate'},
 {name:'Golf IV',l:4.15,w:1.74,h:1.44,roof:.11,front:.21,rear:.43,shape:'hatch'},
 {name:'Ceed',l:4.31,w:1.78,h:1.48,roof:.08,front:.18,rear:.38,shape:'hatch'},
 {name:'Duster',l:4.34,w:1.81,h:1.69,roof:.06,front:.21,rear:.43,shape:'suv'},
 {name:'206',l:3.84,w:1.66,h:1.43,roof:.10,front:.24,rear:.35,shape:'hatch'},
 {name:'Ducato',l:5.35,w:2.05,h:2.45,roof:.06,front:.32,rear:.47,shape:'van'},
 {name:'Felicia',l:3.883,w:1.635,h:1.415,roof:.12,front:.18,rear:.40,shape:'classic'}
];
const CAR_COLORS=[0xa8adb0,0xe4e5e0,0x354447,0x586f98,0xae4138,0x596956,0xd3c8ad,0x272d2c,0x8397a0,0xd4b85d,0x4c696a];
function emitCityCar(buf,id,color,pose,staticWheels=true){
 const m=CITY_CARS[id%CITY_CARS.length],w=m.w/2,l=m.l/2,h=m.h,van=m.shape==='van',suv=m.shape==='suv',hood=van?.83:suv?.84:.68,base=van?.38:suv?.34:.27;
 const p=(x,y,z)=>[pose.x+Math.cos(pose.yaw)*x+Math.sin(pose.yaw)*z,pose.y+y,pose.z-Math.sin(pose.yaw)*x+Math.cos(pose.yaw)*z];
 const q=(a,b,c,d,co)=>buf.quad(p(...a),p(...b),p(...c),p(...d),co);
 const band=(z0,z1,a,b,y0,y1,co)=>{q([-a,y0,z0],[a,y0,z0],[b,y1,z1],[-b,y1,z1],co);};
 // Bevelled lower body, hood and tail deck, with sloped windshield and roof.
 const rings=[[-l,w*.88,base,hood-.06],[-l+.18,w,base,hood],[-l+m.l*.26,w,base,hood+.04],[l-m.l*.13,w,base,hood+.06],[l-.12,w*.96,base,hood],[l,w*.82,base+.04,hood-.08]];
 for(let i=1;i<rings.length;i++){const [a,wa,ya,ha]=rings[i-1],[b,wb,yb,hb]=rings[i];for(const k of [-1,1])q([k*wa,ya,a],[k*wb,yb,b],[k*wb,hb,b],[k*wa,ha,a],color);band(a,b,wa,wb,ha,hb,color);}
 for(const [z,ww,yy,hh] of [rings[0],rings.at(-1)])q([-ww,yy,z],[ww,yy,z],[ww,hh,z],[-ww,hh,z],color);
 const glass=0x30474d,trim=0x273333,front=-l+m.l*.26,tail=l-m.l*(van?.06:m.shape==='estate'||suv?.12:.17),roofFront=front+m.l*(van?.08:.18),roofTail=tail-m.l*(van?.01:.10),wy=w*(van?.92:.82),top=h-.055;
 q([-w*.94,hood+.04,front],[w*.94,hood+.04,front],[wy,top-.10,roofFront],[-wy,top-.10,roofFront],glass);
 q([-w*.93,hood+.08,tail],[w*.93,hood+.08,tail],[wy,top-.11,roofTail],[-wy,top-.11,roofTail],van?color:glass);
 for(const side of [-1,1]){
  const a=[side*w*.95,hood+.08,front],b=[side*w*.95,hood+.08,tail],c=[side*wy,top-.09,roofTail],d=[side*wy,top-.09,roofFront];q(a,b,c,d,glass);
  for(const f of [.37,.71]){if(van&&f>.4)continue;const mix=(x,y,t)=>x.map((v,i)=>v+(y[i]-v)*t);q(mix(a,b,f-.015),mix(a,b,f+.015),mix(d,c,f+.018),mix(d,c,f-.018),trim);}
  if(van){q([side*w*.956,hood+.07,front+(tail-front)*.38],[side*w*.956,hood+.07,tail],[side*wy*1.004,top-.09,roofTail],[side*wy*1.004,top-.09,roofFront+(roofTail-roofFront)*.30],color);}
  q([side*w*1.003,hood-.10,-l+.25],[side*w*1.003,hood-.10,l-.18],[side*w*1.003,hood-.05,l-.18],[side*w*1.003,hood-.05,-l+.25],trim);
 }
 q([-wy,top-.07,roofFront],[wy,top-.07,roofFront],[wy,top-.07,roofTail],[-wy,top-.07,roofTail],color);
 q([-w*.77,hood-.19,-l-.008],[w*.77,hood-.19,-l-.008],[w*.77,hood-.11,-l-.008],[-w*.77,hood-.11,-l-.008],trim);
 for(const side of [-1,1]){let x=side*w*.63;for(const [z,co] of [[-l-.014,0xf5edcd],[l+.014,0x9c2a23]])q([x-.20,hood-.13,z],[x+.20,hood-.13,z],[x+.20,hood+.01,z],[x-.20,hood+.01,z],co);}
 if(staticWheels)for(const z of [-m.l*.30,m.l*.30])for(const side of [-1,1]){const x=side*(w-.038),rad=van?.36:suv?.34:.29;for(let i=0;i<10;i++){let a=i*Math.PI/5,b=(i+1)*Math.PI/5;const a0=[x-side*.11,rad+rad*Math.sin(a),z+rad*Math.cos(a)],a1=[x+side*.09,rad+rad*Math.sin(a),z+rad*Math.cos(a)],b0=[x-side*.11,rad+rad*Math.sin(b),z+rad*Math.cos(b)],b1=[x+side*.09,rad+rad*Math.sin(b),z+rad*Math.cos(b)];q(a0,b0,b1,a1,0x202323);buf.tri(p(x+side*.09,rad,z),p(...a1),p(...b1),0x6d7777);}}
}
function cityCarMesh(id,color){
 if(id===7)return feliciaLOD(color);
 const g=new THREE.Group(),pos=[],col=[],tri=(a,b,c,co)=>{const k=new THREE.Color(co);for(const v of [a,b,c]){pos.push(...v);col.push(k.r,k.g,k.b);}},quad=(a,b,c,d,co)=>{tri(a,b,c,co);tri(a,c,d,co);};emitCityCar({quad,tri},id,color,{x:0,y:0,z:0,yaw:0},false);
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();g.add(new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})));
 const m=CITY_CARS[id],w=m.w/2,rad=m.shape==='van'?.36:m.shape==='suv'?.34:.29,wheels=[],tail=[],ind=[];
 const rubber=new THREE.MeshLambertMaterial({color:0x202323}),rim=new THREE.MeshLambertMaterial({color:0x929797}),wg=new THREE.CylinderGeometry(rad,rad,.19,12),rg=new THREE.CylinderGeometry(rad*.59,rad*.59,.20,8);wg.rotateZ(Math.PI/2);rg.rotateZ(Math.PI/2);
 for(const z of [-m.l*.30,m.l*.30])for(const side of [-1,1]){const hub=new THREE.Group();hub.position.set(side*(w-.04),rad,z);hub.add(new THREE.Mesh(wg,rubber),new THREE.Mesh(rg,rim));g.add(hub);wheels.push(hub);}
 const hood=m.shape==='van'?.83:m.shape==='suv'?.84:.68;
 for(const side of [-1,1]){const br=new THREE.Mesh(new THREE.BoxGeometry(.30,.12,.028),new THREE.MeshBasicMaterial({color:0x8e2621}));br.position.set(side*w*.63,hood-.055,m.l/2+.033);g.add(br);tail.push(br);
 const blink=new THREE.Mesh(new THREE.BoxGeometry(.115,.115,.032),new THREE.MeshBasicMaterial({color:0x8b6326}));blink.position.set(side*w*.88,hood-.055,m.l/2+.035);g.add(blink);ind.push(blink);}
 return {g,wheels,tail,ind,rad};
}
function citySign(g,text,w,h,x,y,z,yaw=0,bg='#283d39',color='#ffffff'){const c=textCanvas(384,96,text,{size:56,bg,color}),m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),printedMaterial(c));m.position.set(x,y,z);m.rotation.y=yaw;g.add(m);return m;}
let streetUnitBox,streetMaterials=new Map();
function streetBox(g,w,h,d,x,y,z,c){if(!streetUnitBox){streetUnitBox=new THREE.BoxGeometry(1,1,1);streetUnitBox.userData.shared=true;}if(!streetMaterials.has(c)){const m=new THREE.MeshLambertMaterial({color:c});m.userData.shared=true;streetMaterials.set(c,m);}const m=new THREE.Mesh(streetUnitBox,streetMaterials.get(c));m.scale.set(w,h,d);m.position.set(x,y,z);g.add(m);return m;}
function fuelName(t){return /shell/i.test(t.name||t.brand||'')?'Martinská Mušľa':'Slovčerp';}
function buildFuelStation(g,station,terrain){
 const {x,z,yaw,name}=station,y=terrain.at(x,z),node=new THREE.Group(),cream=0xe6e5d9,accent=name==='Martinská Mušľa'?0xe6b72d:0xc34c3d;
 node.position.set(x,y,z);node.rotation.y=yaw;g.add(node);
 const w=station.w||14,d=station.d||9;
 streetBox(node,w,.10,d,0,.24,0,0x9c9b92);
 for(const xx of [-w*.30,w*.30]){for(const zz of [-d*.28,d*.28])streetBox(node,.19,4.35,.19,xx,2.38,zz,0x5c6363);
 for(const zz of [-1.25,1.25]){streetBox(node,.78,1.44,.48,xx,1.02,zz,cream);streetBox(node,.8,.24,.50,xx,1.67,zz,accent);streetBox(node,.47,.29,.035,xx,1.37,zz+.26,0x39464a);streetBox(node,.08,.56,.11,xx+.43,1.04,zz,0x283333);}}
 streetBox(node,w+.35,.34,d+.35,0,4.64,0,accent);streetBox(node,w,.11,d,0,4.86,0,cream);
 citySign(node,name,w*.54,.76,0,4.13,d/2+.18,0,'#f4f3e8','#38433b');
 streetBox(node,.34,4.4,.28,w/2+.9,2.4,-d/2,0x444f4d);streetBox(node,1.35,2.55,.18,w/2+.9,3.8,-d/2,cream);
 citySign(node,name,1.31,.45,w/2+.9,4.68,-d/2+.11,0,accent===0xe6b72d?'#e6b72d':'#b33e31','#fff');citySign(node,'95  •  D',1.31,.65,w/2+.9,3.7,-d/2+.11,0,'#343c39');
}

// Felicia hatchback, original mesh built to the supplied 3883 × 1635 × 1415 mm drawing.
// Body, greenhouse, wheel arches and trim are separate meshes; a lighter version shares the proportions.
function feliciaVehicle(color,detail=true){
 const g=new THREE.Group(),paint=new THREE.MeshStandardMaterial({color,roughness:.36,metalness:.20}),black=new THREE.MeshLambertMaterial({color:0x202323}),glass=new THREE.MeshStandardMaterial({color:0x47656d,roughness:.15,metalness:.12,transparent:detail,opacity:detail?.42:1,depthWrite:!detail,side:THREE.DoubleSide}),rubber=new THREE.MeshLambertMaterial({color:0x252525}),rim=new THREE.MeshLambertMaterial({color:0xb8bfc0}),chrome=new THREE.MeshStandardMaterial({color:0xb5b7ad,roughness:.31,metalness:.5}),lens=new THREE.MeshStandardMaterial({color:0xe6e7d8,roughness:.18,metalness:.15}),amber=new THREE.MeshStandardMaterial({color:0xc9a05d,roughness:.21}),tailMat=new THREE.MeshBasicMaterial({color:0x8e2621}),indMat=new THREE.MeshBasicMaterial({color:0x805a21});
 const buf=new Map(),tail=[],ind=[];
 function tri(mat,a,b,c){if(!buf.has(mat))buf.set(mat,[]);buf.get(mat).push(...a,...b,...c);}
 function quad(mat,a,b,c,d,flip=false){if(flip){tri(mat,a,c,b);tri(mat,a,d,c);}else{tri(mat,a,b,c);tri(mat,a,c,d);}}
 function box(w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);g.add(m);return m;}
 const axles=[-1.1235,1.3265],rad=.285,front=-1.9415,rear=1.9415;
 // Smooth cross-sections, rounded nose and hatch corners; no separate bolted-on fenders.
 const rings=[[front,.69,.36,.72],[front+.065,.766,.30,.753],[front+.18,.804,.28,.77],[-1.40,.8175,.265,.791],[-.65,.8175,.265,.824],[.85,.8175,.265,.829],[1.60,.81,.28,.823],[1.80,.785,.30,.795],[rear-.035,.747,.34,.765],[rear,.71,.36,.75]];
 function interp(z,k){let i=1;while(i<rings.length-1&&rings[i][0]<z)i++;const a=rings[i-1],b=rings[i],A=rings[Math.max(0,i-2)],B=rings[Math.min(rings.length-1,i+1)],u=clamp((z-a[0])/(b[0]-a[0]),0,1),t=u*u*(3-2*u);return a[k]+(b[k]-a[k])*t;}
 function sill(z){let y=interp(z,2);for(const ax of axles){const t=Math.abs(z-ax)/.345;if(t<1)y=Math.max(y,.26+.36*Math.sqrt(1-t*t));}return y;}
 const steps=detail?96:32,Z=[...new Set([...rings.map(r=>r[0]),...Array.from({length:steps+1},(_,i)=>front+(rear-front)*i/steps),...axles.flatMap(a=>[a-.345,a+.345])])].sort((a,b)=>a-b);
 function contour(z,k){const w=interp(z,1),h=interp(z,3),low=sill(z);return [[k*w*.89,low,z],[k*w*.97,low+.023,z],[k*w,low+.065,z],[k*w,Math.max(low+.07,h-.18),z],[k*w*.985,h-.092,z],[k*w*.952,h-.040,z],[k*w*.895,h-.009,z],[k*w*.71,h+.019,z],[k*w*.39,h+.033,z],[0,h+.037,z]];}
 for(let i=1;i<Z.length;i++){const a=Z[i-1],b=Z[i];for(const k of [-1,1]){const A=contour(a,k),B=contour(b,k);for(let j=1;j<A.length;j++)quad(paint,A[j-1],B[j-1],B[j],A[j],k<0);quad(black,A[0],[k*.59,A[0][1]-.015,a],[k*.59,B[0][1]-.015,b],B[0],k<0);}quad(black,[-.59,.22,a],[.59,.22,a],[.59,.22,b],[-.59,.22,b]);}
 // Front/rear cap follows the same rounded cross-section, with lamps mapped onto it.
 const cap=(k,x,y,offset=0)=>{const end=k<0?front:rear,w=interp(end,1),h=interp(end,3);return [x,y,end+k*offset];};
 for(const k of [-1,1]){const z=k<0?front:rear,C=contour(z,1);const poly=[...C,...C.slice(0,-1).reverse().map(v=>[-v[0],v[1],v[2]])];for(let j=0;j<poly.length;j++)tri(paint,[0,.57,z],poly[j],poly[(j+1)%poly.length]);}
 // Curved windshield/rear window and side windows share the body seam.
 const mix=(a,b,t)=>a+(b-a)*t;
 function side(s,u,v){const z0=mix(-.69,1.78,u),z1=mix(.025,1.045,u),z=mix(z0,z1,v),w=mix(.74,.628,v)+.025*Math.sin(Math.PI*v),y=mix(.824,1.385,v);return [s*w,y,z];}
 function screen(end,u,v){const x=(2*u-1)*mix(.74,.628,v),camber=(1-(2*u-1)**2);const z=mix(end<0?-.69:1.78,end<0?.025:1.045,v)+end*.035*camber*Math.sin(Math.PI*v);return [x,mix(.824,1.385,v)+.012*camber*Math.sin(Math.PI*v),z];}
 function patch(mat,fn,u0,u1,v0,v1,nu,nv,flip=false){for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=mix(u0,u1,i/nu),b=mix(u0,u1,(i+1)/nu),c=mix(v0,v1,j/nv),d=mix(v0,v1,(j+1)/nv);quad(mat,fn(a,c),fn(b,c),fn(b,d),fn(a,d),flip);}}
 for(const k of [-1,1]){const f=(u,v)=>screen(k,u,v);patch(paint,f,0,1,0,.045,detail?14:5,1,k>0);patch(paint,f,0,1,.95,1,detail?14:5,1,k>0);patch(paint,f,0,.052,.045,.95,2,detail?8:3,k>0);patch(paint,f,.948,1,.045,.95,2,detail?8:3,k>0);patch(glass,f,.052,.948,.045,.95,detail?16:6,detail?10:4,k>0);}
 for(const k of [-1,1]){const f=(u,v)=>side(k,u,v);const cuts=[0,.035,.43,.475,.735,.775,.958,1];for(let j=1;j<cuts.length;j++){const a=cuts[j-1],b=cuts[j];if(j%2)patch(paint,f,a,b,0,1,2,detail?8:3,k<0);else{patch(paint,f,a,b,0,.06,detail?8:3,1,k<0);patch(glass,f,a,b,.06,.94,detail?8:3,detail?8:3,k<0);patch(paint,f,a,b,.94,1,detail?8:3,1,k<0);}}
 }
 const roof=(u,v)=>{const xx=(2*u-1)*.628,y=1.385+.031*(1-(2*u-1)**2)*Math.sin(Math.PI*v);return [xx,y,mix(.025,1.045,v)];};patch(paint,roof,0,1,0,1,detail?18:6,detail?14:4);
 // Lens surfaces are shallow rounded polygons at the cap, not boxes projecting forward.
 function roundedPanel(name,k,cx,cy,w,h,r,mat,offset=.003){
  const pts=[],n=detail?6:2;for(let j=0;j<4;j++){const a=j*Math.PI/2,ox=cx+Math.cos(a+Math.PI/4)*(w/2-r)*Math.SQRT2,oy=cy+Math.sin(a+Math.PI/4)*(h/2-r)*Math.SQRT2;for(let i=0;i<=n;i++){const t=a+i*Math.PI/2/n;pts.push(cap(k,ox+r*Math.cos(t),oy+r*Math.sin(t),offset));}}
  const verts=[...cap(k,cx,cy,offset+.002)],idx=[];for(const p of pts)verts.push(...p);for(let i=0;i<pts.length;i++)idx.push(0,1+i,1+(i+1)%pts.length);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();mat.side=THREE.DoubleSide;const mesh=new THREE.Mesh(geo,mat);mesh.name=name;g.add(mesh);return mesh;
 }
 for(const k of [-1,1])roundedPanel('Integrated bumper',k,0,.416,1.36,.135,.045,black,.004);
 roundedPanel('First-generation horizontal intake',-1,0,.645,.59,.071,.022,black,.004);
 roundedPanel('Lower intake',-1,0,.50,.53,.065,.016,black,.006);
 roundedPanel('Front plate',-1,0,.395,.42,.085,.008,chrome,.010);roundedPanel('Rear plate',1,0,.48,.43,.085,.009,chrome,.006);
 for(const k of [-1,1]){
  const cx=k*.49;roundedPanel('Headlamp recess',-1,cx,.648,.405,.165,.034,black,.004);roundedPanel('Headlamp lens',-1,cx-k*.033,.65,.321,.137,.025,lens,.008);roundedPanel('Front indicator lens',-1,cx+k*.15,.65,.065,.128,.018,amber,.010);
  if(detail)for(let j=0;j<8;j++){const x=cx-k*.033-.135+j*.038;roundedPanel('Lens flute',-1,x,.65,.007,.102,.003,chrome,.011);}
  roundedPanel('Rear lamp recess',1,k*.59,.654,.208,.204,.027,black,.004);
  tail.push(roundedPanel('Rear brake lens',1,k*.59,.710,.185,.080,.017,tailMat,.008));ind.push(roundedPanel('Rear indicator lens',1,k*.59,.638,.185,.049,.008,indMat,.008));roundedPanel('Rear reverse lens',1,k*.59,.584,.185,.039,.008,lens,.009);
  if(detail)for(let j=0;j<4;j++)roundedPanel('Rear lens ribs',1,k*.59-.065+j*.043,.710,.006,.056,.003,chrome,.010);
 }
 // Flush emblem and subtle door-pressed lines instead of thick external strips.
 const badge=new THREE.Mesh(new THREE.CircleGeometry(.032,detail?24:12),chrome);badge.rotation.y=Math.PI;badge.position.set(0,.728,front-.009);g.add(badge);const inset=new THREE.Mesh(new THREE.CircleGeometry(.023,detail?24:12),black);inset.rotation.y=Math.PI;inset.position.set(0,.728,front-.011);g.add(inset);
 for(const k of [-1,1]){const trim=(z,y,delta=.003)=>[k*(interp(z,1)*.995+delta),y,z];for(const [a,b] of [[-.83,-.5],[-.5,.4],[.4,1.52]])quad(black,trim(a,.663),trim(b,.663),trim(b,.685),trim(a,.685),k<0);
  if(detail){for(const z of [-.50,.43,1.49])quad(black,trim(z-.003,.47),trim(z+.003,.47),trim(z+.003,.788),trim(z-.003,.788),k<0);for(const z of [.11,1.01])quad(black,trim(z-.064,.758),trim(z+.064,.758),trim(z+.064,.78),trim(z-.064,.78),k<0);
   roundBox(g,.16,.07,.07,k*.78,.855,-.49,black,.025);roundBox(g,.18,.11,.15,k*.873,.88,-.49,black,.035);box(.10,.061,.008,k*.88,.88,-.564,glass);
  }
 }
 if(detail){box(1.38,.09,2.1,0,.81,.48,black);for(const x of [-.36,.36]){box(.46,.13,.43,x,.91,.08,black);box(.44,.38,.12,x,1.075,.29,black).rotation.x=-.12;}
  box(1.22,.13,.44,0,.91,1.10,black);box(1.22,.22,.13,0,1.02,1.32,black);box(1.35,.11,.26,0,.885,-.25,black);const wheel=new THREE.Mesh(new THREE.TorusGeometry(.15,.022,8,18),black);wheel.position.set(-.35,1.02,-.08);wheel.rotation.x=-.55;g.add(wheel);}
 // Weld coincident points within each material to share normals across the curved shell.
 for(const [mat,pos] of buf){const v=[],idx=[],lookup=new Map();for(let i=0;i<pos.length;i+=3){const k=pos.slice(i,i+3).map(n=>Math.round(n*1e5)).join(',');if(!lookup.has(k)){lookup.set(k,v.length/3);v.push(pos[i],pos[i+1],pos[i+2]);}idx.push(lookup.get(k));}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();mat.side=THREE.DoubleSide;const mesh=new THREE.Mesh(geo,mat);mesh.name=mat===paint?'Continuous rounded body':mat===glass?'Curved glazing':'Trim';g.add(mesh);}
 const wheels=[],wg=new THREE.CylinderGeometry(rad,rad,.185,detail?28:10),rg=new THREE.CylinderGeometry(.167,.167,.195,detail?24:8);wg.rotateZ(Math.PI/2);rg.rotateZ(Math.PI/2);
 for(const z of axles)for(const k of [-1,1]){const hub=new THREE.Group();hub.position.set(k*.715,rad,z);hub.add(new THREE.Mesh(wg,rubber),new THREE.Mesh(rg,rim));if(detail)for(let i=0;i<5;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.012,.047,.085),black),a=i*2*Math.PI/5;m.position.set(k*.102,Math.cos(a)*.102,Math.sin(a)*.102);m.rotation.x=a;hub.add(m);}g.add(hub);wheels.push(hub);}
 return {g,wheels,tail,ind,rad,paint};
}
function feliciaLOD(color){const high=feliciaVehicle(color,true),low=feliciaVehicle(color,false),g=new THREE.Group();g.add(high.g,low.g);low.g.visible=false;return {g,rad:high.rad,wheels:[...high.wheels,...low.wheels],tail:[...high.tail,...low.tail],ind:[...high.ind,...low.ind],setLOD(d){high.g.visible=high.g.visible?d<37:d<30;low.g.visible=!high.g.visible;},setColor(c){high.paint.color.setHex(c);low.paint.color.setHex(c);}};}
