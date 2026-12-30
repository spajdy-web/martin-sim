// Ambient DMJ rail traffic. Paths are continuous chains of the embedded OSM railway graph.
// Vehicle dimensions and livery are approximations based on the supplied side elevation.
function makeRailPaths(data){
 const graph=new Map(),nodes=new Map(),key=p=>p[0].toFixed(2)+','+p[1].toFixed(2);
 for(const a of data.landscape||[]){if(a.kind!=='rail'||a.tags.tunnel==='yes')continue;for(let i=1;i<a.p.length;i++){const p=a.p[i-1],q=a.p[i],u=key(p),v=key(q),l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<.05)continue;nodes.set(u,p);nodes.set(v,q);if(!graph.has(u))graph.set(u,[]);if(!graph.has(v))graph.set(v,[]);graph.get(u).push({v,l});graph.get(v).push({v:u,l});}}
 // Largest connected component excludes industrial disconnected tracks.
 const seen=new Set(),components=[];for(const k of graph.keys()){if(seen.has(k))continue;const q=[k];seen.add(k);for(let i=0;i<q.length;i++)for(const e of graph.get(q[i]))if(!seen.has(e.v)){seen.add(e.v);q.push(e.v);}components.push(q);}
 const comp=components.sort((a,b)=>b.length-a.length)[0]||[],closest=p=>comp.reduce((best,k)=>{const a=nodes.get(k),d=(a[0]-p[0])**2+(a[1]-p[1])**2;return d<best.d?{k,d}:best;},{d:Infinity,k:null}).k;
 function shortest(a,b){if(!a||!b)return null;const dist=new Map([[a,0]]),prior=new Map(),heap=[[0,a]];
  const push=(v)=>{let i=heap.length;heap.push(v);while(i>0){const j=(i-1)>>1;if(heap[j][0]<=v[0])break;heap[i]=heap[j];i=j;}heap[i]=v;};
  const pop=()=>{const out=heap[0],v=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[j][0]>=v[0])break;heap[i]=heap[j];i=j;}heap[i]=v;}return out;};
  while(heap.length){const [d,u]=pop();if(d!==dist.get(u))continue;if(u===b)break;for(const e of graph.get(u)||[]){const nd=d+e.l;if(nd<(dist.get(e.v)??Infinity)){dist.set(e.v,nd);prior.set(e.v,u);push([nd,e.v]);}}}if(!dist.has(b))return null;const path=[b];while(path.at(-1)!==a)path.push(prior.get(path.at(-1)));return path.reverse();}
 const specs=[{id:'martin-vrutky',a:[-3164,7921],b:[-100,-5660]},{id:'vrutky-sucany',a:[-2000,-7900],b:[6900,-3000]}],out=[];
 for(const spec of specs){const keys=shortest(closest(spec.a),closest(spec.b));if(!keys||keys.length<5)continue;let length=0;const segs=[];for(let i=1;i<keys.length;i++){const p=nodes.get(keys[i-1]),q=nodes.get(keys[i]),len=Math.hypot(q[0]-p[0],q[1]-p[1]);segs.push({x:p[0],z:p[1],dx:(q[0]-p[0])/len,dz:(q[1]-p[1])/len,s:length,len,a:keys[i-1],b:keys[i]});length+=len;}
  function at(s){s=clamp(s,0,length);let lo=0,hi=segs.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(segs[m].s<=s)lo=m;else hi=m-1;}const r=segs[lo],d=clamp(s-r.s,0,r.len);return {x:r.x+r.dx*d,z:r.z+r.dz*d,dx:r.dx,dz:r.dz};}
  function project(x,z){let best={d:Infinity,s:0};for(const r of segs){const u=clamp((x-r.x)*r.dx+(z-r.z)*r.dz,0,r.len),d=(x-r.x-r.dx*u)**2+(z-r.z-r.dz*u)**2;if(d<best.d)best={d,s:r.s+u};}return best;}
  const stations=(data.specialPOIs||[]).filter(p=>p.kind==='station'&&['station','halt'].includes(p.tags.railway)&&!/nákladná/i.test(p.tags.name||'')).map(p=>({...project(...p.p),name:p.tags.name})).filter(p=>p.d<65**2&&p.s>60&&p.s<length-60).sort((a,b)=>a.s-b.s).filter((p,i,a)=>i===0||p.s-a[i-1].s>100);
  out.push({...spec,length,segs,at,project,stations});
 }return out;
}
function makeDMJ(cars,detail){
 const group=new THREE.Group(),modules=[],bogies=[],paint=material(0xecebe6,{roughness:.46}),red=material(0xc32934,{roughness:.42}),roof=material(0x85898a),skirt=material(0x7d8587),dark=material(0x202c31),glass=material(0x34545f,{roughness:.24,metalness:.20}),metal=material(0x737b80),yellow=flat(0xffedc4),tail=flat(0xb53432);
 const rounded=(...a)=>detail?roundBox(...a):meshBox(...a.slice(0,8));
 function face(m,mat,ps){const a=[];for(let i=1;i<ps.length-1;i++)a.push(...ps[0],...ps[i],...ps[i+1]);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));geo.computeVertexNormals();mat.side=THREE.DoubleSide;m.add(new THREE.Mesh(geo,mat));}
 for(let i=0;i<cars;i++){const m=new THREE.Group(),end=i===0||i===cars-1,L=end?16.8:15.8,noseSign=i===cars-1?1:-1;group.add(m);modules.push({g:m,L});
  const bodyLength=end?L-1.6:L-.2,center=end?-noseSign*.70:0,lo=center-bodyLength/2+.06,hi=center+bodyLength/2-.06;
  rounded(m,2.64,2.56,bodyLength,0,2.00,center,paint,.19);
  rounded(m,2.65,.31,bodyLength-.08,0,3.37,center,roof,.12);
  for(const side of [-1,1]){
   const panel=(y,h,a,b,mat,x=1.418)=>{if(b-a>.025)meshBox(m,.035,h,b-a,side*x,y,(a+b)/2,mat);};
   panel(.99,.48,lo,hi,skirt,1.405);panel(3.21,.085,lo,hi,red,1.398);
   const doors=[center+(end?-noseSign*bodyLength*.24:0)],bounds=[lo,doors[0]-.67,doors[0]+.67,hi];m.userData.doorPairs=1;
   for(let j=0;j<bounds.length-1;j++){const a=bounds[j],b=bounds[j+1];if(j%2===0){const cut=end?(noseSign<0?Math.max(a,lo+2.1):a):a,cutB=end?(noseSign>0?Math.min(b,hi-2.1):b):b;panel(1.43,.56,cut,cutB,red);const N=Math.max(1,Math.round((b-a)/1.65));for(let k=0;k<N;k++){const w=(b-a)/N,z=a+(k+.5)*w;panel(2.42,.84,z-w*.45,z+w*.45,dark,1.424);panel(2.42,.72,z-w*.41,z+w*.41,glass,1.447);}}else{panel(1.55,.09,a,b,red);}}
   for(const z of doors){panel(1.96,2.04,z-.61,z+.61,red,1.444);for(const d of [-1,1]){panel(2.50,.79,z+d*.29-.23,z+d*.29+.23,glass,1.466);}panel(1.96,2.00,z-.019,z+.019,dark,1.47);if(detail)panel(.93,.08,z-.61,z+.61,metal,1.47);}
  }
  if(end){
   // The front and rear are the very same cab profile, mirrored about the joint.
   const sign=noseSign,z0=L/2-1.6,z1=L/2-.93,z2=L/2-.27,z3=L/2-.03;
   function ring(z,w,bottom,top){return [[-w,bottom,sign*z],[w,bottom,sign*z],[w,1.22,sign*z],[w,1.86,sign*z],[w,top-.22,sign*z],[w-.20,top,sign*z],[-w+.20,top,sign*z],[-w,top-.22,sign*z],[-w,1.86,sign*z],[-w,1.22,sign*z]];}
   const rings=[ring(z0,1.39,.73,3.35),ring(z1,1.35,.76,3.18),ring(z2,1.18,.85,2.65),ring(z3,.99,.97,2.22)];
   for(let j=1;j<rings.length;j++){const a=rings[j-1],b=rings[j];for(let q=0;q<10;q++){const k=(q+1)%10;const mat=q===0?dark:q===1||q===9?skirt:paint;face(m,mat,[a[q],a[k],b[k],b[q]]);}}
   const zf=sign*(z3+.008);face(m,skirt,[[-.99,.97,zf],[.99,.97,zf],[.99,1.22,zf],[-.99,1.22,zf]]);face(m,red,[[-.99,1.22,zf],[.99,1.22,zf],[.99,1.86,zf],[-.99,1.86,zf]]);face(m,paint,[[-.99,1.86,zf],[.99,1.86,zf],[.79,2.22,zf],[-.79,2.22,zf]]);
   const section=[[z1,.98,3.18],[z2,.83,2.65],[z3,.66,2.22]];
   for(let j=1;j<section.length;j++){const [a,wa,ha]=section[j-1],[b,wb,hb]=section[j];face(m,glass,[[-wa,ha+.022,sign*a],[wa,ha+.022,sign*a],[wb,hb+.022,sign*b],[-wb,hb+.022,sign*b]]);}
   // Slanted link from the lower red body band to the thin upper red band, on the side only.
   for(const k of [-1,1]){const a=sign<0?lo+2.1:hi-2.1,b=sign<0?lo+.25:hi-.25,x=k*1.451;face(m,red,[[x,1.43,a],[x,1.56,a],[x,3.255,b],[x,3.17,b]]);}
   // Raised ivory cab brow fades into the roof after a short distance.
   const brow0=sign*(z0-1.25),brow1=sign*z0,brow2=sign*z1;
   face(m,paint,[[-1.12,3.50,brow0],[1.12,3.50,brow0],[1.12,3.72,brow1],[-1.12,3.72,brow1]]);
   face(m,paint,[[-1.12,3.72,brow1],[1.12,3.72,brow1],[1.03,3.24,brow2],[-1.03,3.24,brow2]]);
   for(const k of [-1,1]){face(m,paint,[[k*1.12,3.50,brow0],[k*1.12,3.72,brow1],[k*1.03,3.24,brow2],[k*1.12,3.33,brow1]]);}
   for(const side of [-1,1]){rounded(m,.25,.13,.06,side*.73,1.44,zf,yellow,.025);rounded(m,.10,.08,.065,side*.50,1.40,zf,tail,.018);}
   rounded(m,.25,.10,.075,0,3.19,sign*(z1-.08),yellow,.025);
   meshBox(m,.4,.12,.08,0,1.78,zf,paint);if(detail)meshBox(m,.30,.15,.15,0,1.04,zf,dark);
  }
  meshBox(m,1.72,.24,3.5,0,3.65,center,roof);if(detail)for(let j=0;j<7;j++)meshBox(m,1.35,.043,.045,0,3.79,center-1.2+j*.39,dark);
  for(const side of [-1,1])if(i>0&&side<0||i<cars-1&&side>0)rounded(m,2.32,2.25,.25,0,1.94,side*(L/2-.04),dark,.07);
 }
 // Jacobs articulated undercarriage: one outer bogie per cab, one shared at each joint.
 const length=modules.reduce((n,m)=>n+m.L,0);let q=-length/2;
 const offsets=[q+3.1];for(let i=0;i<modules.length-1;i++){q+=modules[i].L;offsets.push(q);}offsets.push(length/2-3.1);
 for(const offset of offsets){const g=new THREE.Group();g.name='DMJ bogie';group.add(g);g.position.z=offset;bogies.push({g,offset});
  rounded(g,2.1,.42,2.9,0,.68,0,dark,.08);
  for(const z of [-.90,.90])for(const side of [-1,1]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.15,detail?18:8),metal);wheel.rotation.z=Math.PI/2;wheel.position.set(side*.76,.43,z);g.add(wheel);}
  if(detail)for(const side of [-1,1])for(let j=0;j<5;j++)meshBox(g,.045,.23,.07,side*.99,.75,-.7+j*.32,skirt);
 }
 return {group,modules,bogies,length};
}
function buildRailTraffic(world,scene,data){
 const paths=makeRailPaths(data),trains=[],pool=[],crossings=new Map();let active=false;
 for(const crossing of world.railwayCrossings){const hits=[];for(const p of paths){const pr=p.project(crossing.x,crossing.z);if(pr.d<22**2)hits.push({p,s:pr.s});}crossings.set(crossing.id,hits);}
 function hide(){for(const v of pool)if(v)for(const m of Object.values(v)){m.group.visible=false;m.group.removeFromParent();}}
 function reset(s,seed){hide();trains.length=0;const rng=seededRandom(seed||1);for(let i=0;i<paths.length;i++){const p=paths[i],pr=p.project(s.x,s.z),cars=i%2?2:3,dir=(rng()>.5?1:-1),progress=clamp(pr.d<2500**2?pr.s-dir*(850+rng()*350):p.length*(.34+.16*rng()),90,p.length-90);trains.push({index:i,path:p,cars,dir,progress,speed:14+rng()*5,dwell:0,lastStation:null,lod:-1,length:cars===3?49.4:33.6});}active=true;}
 function phase(a){if(!active)return 'open';let state='open';for(const hit of crossings.get(a.id)||[])for(const t of trains){if(t.path!==hit.p)continue;const d=(hit.s-t.progress)*t.dir,half=t.length/2+8,front=d-half;if(Math.abs(d)<half)return 'closed';if(t.dwell>0||t.speed<.2)continue;if(d>=half&&front<Math.max(38,t.speed*17)){if(front<t.speed*12+12)return 'closed';state='warning';}else if(d< -half&&d> -half-Math.max(8,t.speed*3)&&state==='open')state='opening';}return state;}
 world.setRailController(phase);
 function update(s,dt,enabled,time,camera){if(!enabled){hide();active=false;return;}if(!active)reset(s,s.tripSeed);const cam=camera?.position||s;
  for(const t of trains){const p=t.path;let target=19.5;
   if(t.dwell>0){t.dwell-=dt;target=0;if(t.dwell<=0&&t.turnaround){t.dir*=-1;t.turnaround=false;t.lastStation=null;}}
   else{const stop=p.stations.filter(a=>a.name!==t.lastStation&&(a.s-t.progress)*t.dir>=-3).sort((a,b)=>(a.s-b.s)*t.dir)[0],d=stop?(stop.s-t.progress)*t.dir:Infinity,limit=t.dir===1?p.length-40-t.progress:t.progress-40;
    target=Math.min(target,Math.sqrt(Math.max(0,2*.65*(limit-1))),Math.sqrt(Math.max(0,2*.65*(d-1))));
    if(d<2.8&&t.speed<.4){t.lastStation=stop.name;t.dwell=22+(t.index*7);target=0;}else if(limit<2.8&&t.speed<.4){t.dwell=25;t.turnaround=true;target=0;}
   }
   t.speed=approach(t.speed,target,dt*(target<t.speed?.70:.60));t.progress=clamp(t.progress+t.dir*t.speed*dt,40,p.length-40);
   const c=p.at(t.progress),d=Math.hypot(c.x-cam.x,c.z-cam.z),lod=d<(t.lod===0?160:150)?0:d<750?1:-1;t.lod=lod;
   if(!pool[t.index])pool[t.index]={};const m=pool[t.index];for(const [k,v] of Object.entries(m))if(Number(k)!==lod){v.group.visible=false;v.group.removeFromParent();}if(lod<0||typeof renderMode!=='undefined'&&renderMode==='canvas')continue;
   if(!m[lod])m[lod]=makeDMJ(t.cars,lod===0);const model=m[lod];if(!model.group.parent)scene.add(model.group);model.group.visible=true;
   let off=t.length/2;for(const part of model.modules){const v=t.progress+(off-part.L/2)*t.dir,pa=p.at(v-4*t.dir),pb=p.at(v+4*t.dir),a=p.at(v),y=world.terrain.at(a.x,a.z)+.16;part.g.position.set(a.x,y,a.z);part.g.rotation.set(Math.atan2(world.terrain.at(pb.x,pb.z)-world.terrain.at(pa.x,pa.z),8),Math.atan2(-(pb.x-pa.x),-(pb.z-pa.z)),0,'YXZ');off-=part.L;}
   for(const bogie of model.bogies){const v=t.progress-bogie.offset*t.dir,a=p.at(v),pa=p.at(v-2*t.dir),pb=p.at(v+2*t.dir);bogie.g.position.set(a.x,world.terrain.at(a.x,a.z)+.16,a.z);bogie.g.rotation.set(Math.atan2(world.terrain.at(pb.x,pb.z)-world.terrain.at(pa.x,pa.z),4),Math.atan2(-(pb.x-pa.x),-(pb.z-pa.z)),0,'YXZ');}
  }
 }
 return {paths,trains,reset,update,visibility(on){if(!on){hide();active=false;}},phase};
}
