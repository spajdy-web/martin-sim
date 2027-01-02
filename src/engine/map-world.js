// OSM world: road graph, clipped display blocks and reproducible building details.
// All coordinates are local metres; no Internet calls at runtime.
const OSM_TILE=240, OSM_VIEW=650, OSM_KEEP=880;
const MAJOR=new Set(['motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary','tertiary_link']);
const key=(i,j)=>i+','+j;
const tileIndex=x=>Math.floor(x/OSM_TILE);
const numeric=(s,fallback=0)=>{const a=parseFloat(String(s||'').replace(',','.'));return Number.isFinite(a)&&a>0?a:fallback;};
const ROAD_EDGE=.25;
const ROAD_UNDERPASS=new Set(['293826017']);
function excludedRoadTunnel(w){return ['yes','building_passage'].includes(w.tags.tunnel)&&!ROAD_UNDERPASS.has(w.id);}
function movementLane(r,dir,movement='through'){const n=Math.max(1,dir===1?r.forward:r.backward),tags=(dir===1?r.turnF:r.turnB)||[],tag=i=>tags[tags.length-1-i]||'',matches=t=>t.split(';').some(v=>v===movement||v==='slight_'+movement||v==='merge_to_'+movement);for(let i=0;i<n;i++)if(matches(tag(i)))return i;for(let i=0;i<n;i++)if(!tag(movement==='left'?n-1-i:i)||tag(movement==='left'?n-1-i:i)==='none')return movement==='left'?n-1-i:i;return movement==='left'?n-1:0;}
function rawRouteLaneOffset(route,p,world){if(!p?.profile)return 0;let best=null,dd=Infinity;for(const r of world.roadCandidates(p.x,p.z,5)){if(r.way!==p.way)continue;const dot=p.tx*r.dx+p.tz*r.dz;if(Math.abs(dot)<.75)continue;const l=clamp((p.x-r.ax)*r.dx+(p.z-r.az)*r.dz,0,r.len),d=(p.x-r.ax-r.dx*l)**2+(p.z-r.az-r.dz*l)**2;if(d<dd){dd=d;best={r,l,dir:dot>=0?1:-1};}}
 if(!best)return laneCenter(p.profile,1,0);const {r,l,dir}=best;if(r.laneLayout&&Number.isInteger(p.lane)&&p.lane>=0&&p.lane<r.lanes)return dir*roadO(r,l,laneCenter(r,dir,laneTravelIndex(r,dir,p.lane)));if(r.bayProfile&&route.stops?.some(st=>Math.abs(st.s-p.s)<22)){const bay=sampleModule(r.bayProfile,r,l)[dir>0?1:0];if(bay>1.3){const edge=roadO(r,l,dir*r.width/2);return dir*edge-bay/2;}}if((dir===1?r.forward:r.backward)<=1)return dir*roadO(r,l,laneCenter(r,dir,0));if(route.stops?.some(st=>Math.abs(st.s-p.s)<17))return dir*roadO(r,l,laneCenter(r,dir,0));let movement='through',distance=Infinity;
 for(let d=5;d<=65&&p.s+d<route.length;d+=5){const q=route.at(p.s+d);if(q.way===p.way)continue;const dot=p.tx*q.tx+p.tz*q.tz,cross=p.tx*q.tz-p.tz*q.tx;if(dot<.86&&Math.abs(cross)>.35){movement=cross>0?'right':'left';distance=d;break;}}
 const a=laneCenter(r,dir,movementLane(r,dir,'through')),b=laneCenter(r,dir,movementLane(r,dir,movement)),u=clamp((65-distance)/28,0,1);return dir*roadO(r,l,a+(b-a)*u*u*(3-2*u));}
// Cache a distance-domain low-pass lane alignment. Turn geometry stays on its own
// centreline; only lateral displacement is blended between relevant parallel samples.
const guideCache=new WeakMap();
function routeLaneOffset(route,p,world){
 if(!p?.profile||!Number.isFinite(p.s))return rawRouteLaneOffset(route,p,world);
 let c=guideCache.get(route);if(!c||c.world!==world){c={world,raw:new Map(),smooth:new Map()};guideCache.set(route,c);}
 const step=3,at=i=>route.at(clamp(i*step,0,route.length)),raw=i=>{if(!c.raw.has(i)){const q=at(i);c.raw.set(i,{q,o:rawRouteLaneOffset(route,q,world)});}return c.raw.get(i);};
 const smooth=i=>{if(c.smooth.has(i))return c.smooth.get(i);const {q,o}=raw(i);let sum=o*8,w=8;
  for(let d=-7;d<=7;d++){if(!d||i+d<0||(i+d)*step>route.length)continue;const a=raw(i+d),dot=q.tx*a.q.tx+q.tz*a.q.tz;if(dot<.85)continue;const weight=(8-Math.abs(d))*dot;sum+=a.o*weight;w+=weight;}
  let off=sum/w;if(world.drivableAt){const y=world.surfaceAt(q.x,q.z,null,q.way);for(let n=0;n<4&&world.drivableAt(q.x+q.rx*off,q.z+q.rz*off,y)<.22;n++)off=(off+o)/2;}
  c.smooth.set(i,off);return off;};
 const v=p.s/step,i=Math.floor(v),t=v-i;return smooth(i)*(1-t)+smooth(i+1)*t;
}
const guidePointCache=new WeakMap();
function routeGuidePoint(route,s,world){const step=2,v=clamp(s,0,route.length)/step,i=Math.floor(v),t=v-i;let c=guidePointCache.get(route);if(!c||c.world!==world){c={world,base:new Map(),points:new Map()};guidePointCache.set(route,c);}
 const base=j=>{j=clamp(j,0,Math.ceil(route.length/step));if(!c.base.has(j)){const p=route.at(clamp(j*step,0,route.length)),o=routeLaneOffset(route,p,world);c.base.set(j,{x:p.x+p.rx*o,z:p.z+p.rz*o,way:p.way});}return c.base.get(j);};
 const point=j=>{if(c.points.has(j))return c.points.get(j);const p=base(j);let x=p.x*3,z=p.z*3,w=3;for(const d of [-2,-1,1,2]){const a=base(j+d),wt=3-Math.abs(d);x+=a.x*wt;z+=a.z*wt;w+=wt;}x/=w;z/=w;if(world.drivableAt){const y=world.surfaceAt(p.x,p.z,null,p.way);for(let n=0;n<3&&world.drivableAt(x,z,y)<.20;n++){x=(x+p.x)/2;z=(z+p.z)/2;}}const a={x,z,way:p.way};c.points.set(j,a);return a;};
 const a=point(i),b=point(i+1);return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,way:route.at(s).way};}
function laneMovements(tag){const result=[];for(const m of String(tag||'').split(';')){if(/left/.test(m)&&!result.includes('left'))result.push('left');else if(/right/.test(m)&&!result.includes('right'))result.push('right');else if(m==='through'&&!result.includes('through'))result.push('through');}return result.length?result:['through'];}
function drawLaneSign(ctx,tags){const w=ctx.canvas.width,h=ctx.canvas.height;ctx.fillStyle='#fff';ctx.fillRect(2,2,w-4,h-4);ctx.strokeStyle='#111';ctx.lineWidth=5;ctx.strokeRect(4,4,w-8,h-8);
 tags.forEach((v,i)=>{const unit=w/tags.length,cx=(i+.5)*unit,cy=h*.56;ctx.save();ctx.translate(cx,0);ctx.strokeStyle=ctx.fillStyle='#151515';ctx.lineWidth=Math.min(6,unit*.10);ctx.lineCap='round';ctx.lineJoin='round';
 if(v==='bus'){ctx.font='bold '+Math.min(24,unit*.33)+'px Arial';ctx.textAlign='center';ctx.fillText('BUS',0,h*.91);}
 if(v==='opposite'){ctx.translate(0,h);ctx.scale(1,-1);}
 const draw=(pts)=>{ctx.beginPath();for(const [j,p] of pts.entries())j?ctx.lineTo(...p):ctx.moveTo(...p);ctx.stroke();const e=pts.at(-1),q=pts.at(-2),dx=e[0]-q[0],dy=e[1]-q[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,sz=Math.min(10,unit*.16);ctx.beginPath();ctx.moveTo(e[0]+ux*sz*.4,e[1]+uy*sz*.4);ctx.lineTo(e[0]-ux*sz-uy*sz,e[1]-uy*sz+ux*sz);ctx.lineTo(e[0]-ux*sz+uy*sz,e[1]-uy*sz-ux*sz);ctx.closePath();ctx.fill()};
 if(v.startsWith('merge_to_'))draw([[0,h*.83],[0,cy],[unit*(v.endsWith('left')?-.31:.31),h*.24]]);
 else for(const m of laneMovements(v)){const dx=m==='left'?-unit*.30:m==='right'?unit*.30:0;draw([[0,v==='bus'?h*.69:h*.83],[0,cy],[dx,m==='through'?h*.18:h*.36],...(m==='through'?[]:[[dx,h*.19]])])}
 ctx.restore();});}
function trafficSignalPhase(c,time){if(c.program)return programPhase(c.program,c.signalGroup,time,c.pedOnly);if(c.pedSource){const p=trafficSignalPhase(c.pedSource,time);return p.state==='flash'?phaseResult('flash'):phaseResult(p.state==='red'&&p.seconds>5&&p.seconds<30?'green':'red',0)}const local=((time+(Number(c.group.id)%17||0)-c.axis*32)%64+64)%64;const state=local<2?'redamber':local<28?'green':local<30?'amber':'red';return {state,red:state==='red'||state==='redamber',amber:state==='amber'||state==='redamber',green:state==='green'&&(local<25||Math.floor((local-25)*2)%2===0),seconds:Math.ceil(state==='green'?28-local:state==='red'?64-local:state==='redamber'?2-local:30-local)};}

const routeRoadCache=new WeakMap();
function busRouteRoads(data){if(!routeRoadCache.has(data)){const ids=new Set();for(const route of data.routes||[])if(route.tags.route==='bus'&&route.tags['studio:disabled']!=='yes')for(const m of route.members)if(m.type==='w'&&!m.role)ids.add(m.ref);routeRoadCache.set(data,ids);}return routeRoadCache.get(data);}
function stopKey(name){return String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
// Reusable road cross-sections, connected by topology rather than individual OSM ways.
// A socket describes physical outer edges and direction divider in metres.
function roadModules(roads,stops=[]){
 const nodes=new Map(),chains=[],seen=new Set(),key=(r,e)=>r[e===0?'idA':'idB']||((e?r.bx:r.ax).toFixed(3)+','+(e?r.bz:r.az).toFixed(3));
 for(const r of roads)for(const e of [0,1]){const k=key(r,e),a={r,e,dx:r.dx*(e?-1:1),dz:r.dz*(e?-1:1)};if(!r.sockets)Object.defineProperty(r,"sockets",{value:[],configurable:true});r.sockets[e]=a;if(!nodes.has(k))nodes.set(k,[]);nodes.get(k).push(a);}
 for(const rows of nodes.values()){
  const pairs=[];for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){const a=rows[i],b=rows[j],r=a.r,q=b.r,dot=-(a.dx*b.dx+a.dz*b.dz);
   if((r.level!==q.level&&(!(a.e?r.idB:r.idA)||Math.abs((a.e?r.by:r.ay)-(b.e?q.by:q.ay))>.25))||r.one!==q.one||r.roundabout!==q.roundabout||dot<(rows.length===2?.18:.79))continue;
   if(r.one&&((a.e===1)!==r.reverse)===((b.e===1)!==q.reverse))continue;
   if(rows.length>2&&r.way!==q.way&&r.hw!==q.hw)continue;
   pairs.push({a,b,score:dot+(r.way===q.way?3:r.name&&r.name===q.name?1:0)+(r.hw===q.hw?.3:0)});
  }
  pairs.sort((a,b)=>b.score-a.score);for(const {a,b} of pairs){if(a.next||b.next)continue;a.next=b;b.next=a;
   // Identical physical miter sockets, including reversed digitisation.
   const align=a.e===b.e?-1:1, nx=-a.r.dz-b.r.dz*align,nz=a.r.dx+b.r.dx*align,L=Math.hypot(nx,nz)||1,scale=1/Math.max(.72,(nx*(-a.r.dz)+nz*a.r.dx)/L);
   a.normal=[nx/L*scale,nz/L*scale];b.normal=a.normal.map(v=>v*align);
  }
 }
 const nominal=(r,dir)=>{let a=-r.width/2,b=r.width/2,d=0;
  if(r.one){const p=String(r.placement||'').match(/^(left_of|middle_of|right_of):(\d+)$/);if(p){const n=+p[2]-(p[1]==='left_of'?1:p[1]==='middle_of'?.5:0);a=-n*r.laneWidth-ROAD_EDGE;b=a+r.width;if(r.reverse)[a,b]=[-b,-a];}}
  else if(r.lanes>1){d=laneDivider(r,r.backward)+(r.both?r.laneWidth/2:0);a-=d;b-=d;d=0;}
  return dir===1?[a,b,d]:[-b,-a,-d];
 };
 const walk=(first,e)=>{let r=first,start=e,s=0,rows=[];while(r&&!seen.has(r)){seen.add(r);const dir=start===0?1:-1;rows.push({r,dir,s});s+=r.len;const next=r.sockets[1-start].next;r=next?.r;start=next?.e;}const c={rows,length:s,closed:r===first};chains.push(c);};
 for(const r of roads)if(!seen.has(r)&&r.sockets.some(a=>!a.next))walk(r,r.sockets[0].next?1:0);
 for(const r of roads)if(!seen.has(r))walk(r,0);
 const ss=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
 for(const c of chains){
  // Heal an untagged short interruption in a lane run. Never overwrite explicit turns.
  const groups=[];const signature=q=>[q.r.lanes,q.dir===1?q.r.forward:q.r.backward,q.r.hw].join('/');
  for(const q of c.rows){const sig=signature(q),last=groups.at(-1);if(last?.sig===sig){last.rows.push(q);last.len+=q.r.len;}else groups.push({sig,rows:[q],len:q.r.len});}
  for(let i=1;i<groups.length-1;i++){const a=groups[i-1],m=groups[i],b=groups[i+1];if(a.sig!==b.sig||m.len>110||a.rows[0].r.lanes<=m.rows[0].r.lanes||m.rows.some(q=>q.r.manual||q.r.turnF.some(Boolean)||q.r.turnB.some(Boolean)||q.r.roundabout||q.r.hw!==a.rows[0].r.hw))continue;const src=a.rows[0];for(const q of m.rows){const r=q.r,swap=q.dir!==src.dir;r.lanes=src.r.lanes;r.forward=swap?src.r.backward:src.r.forward;r.backward=swap?src.r.forward:src.r.backward;r.both=src.r.both;r.width=src.r.width;r.laneWidth=src.r.laneWidth;r.moduleHealed=true;}}
  const runs=[];for(const q of c.rows){q.nom=nominal(q.r,q.dir);const last=runs.at(-1);if(last&&q.nom.every((v,i)=>Math.abs(v-last.nom[i])<.025)){last.rows.push(q);last.end=q.s+q.r.len;}else runs.push({nom:q.nom,rows:[q],start:q.s,end:q.s+q.r.len});Object.defineProperty(q.r,"moduleChain",{value:c,configurable:true});q.r.moduleS=q.s;q.r.moduleDir=q.dir;}
  // Anchor surviving lanes to the opposite edge of the added turn lane.
  for(let i=1;i<runs.length;i++){const a=runs[i-1],b=runs[i],r=b.rows[0].r,q=a.rows.at(-1).r;if(!r.one||!q.one||r.placement||q.placement)continue;const wa=a.nom[1]-a.nom[0],wb=b.nom[1]-b.nom[0];if(Math.abs(wa-wb)<.15)continue;
   const wide=wb>wa?b:a,wr=wide.rows[0],tags=wr.r.reverse?wr.r.turnB:wr.r.turnF,turnLeft=tags[0]?.includes('left')&&!tags[0]?.includes('through'),nativeRight=wr.dir*(wr.r.reverse?-1:1)>0,addRight=turnLeft?!nativeRight:nativeRight,edge=addRight?0:1,delta=a.nom[edge]-b.nom[edge];b.nom=b.nom.map((v,j)=>j===2?v:v+delta);
  }
  const join=(a,b)=>{if(!a)return b.nom;if(!b)return a.nom;const wa=a.nom[1]-a.nom[0],wb=b.nom[1]-b.nom[0];if(Math.abs(wa-wb)>.15){const x=a.rows.at(-1),y=b.rows[0],wide=wa>wb?a:b,w=wide===a?x:y,tag=(w.r.reverse?w.r.turnB:w.r.turnF).join('|'),junction=(x.dir===1?x.r.joinB:x.r.joinA)||(y.dir===1?y.r.joinA:y.r.joinB);
   if(junction&&(x.r.one&&y.r.one&&/(left|right)/.test(tag)||['196217648','34551691','34551693','196217649','261120399','304853279','34551689','200356869'].includes(x.r.way)&&['196217648','34551691','34551693','196217649','261120399','304853279','34551689','200356869'].includes(y.r.way)))return wide.nom;
   return wa<wb?a.nom:b.nom;}return a.nom.map((v,i)=>(v+b.nom[i])/2);};
  for(let i=0;i<runs.length;i++){const run=runs[i],a=join(runs[i-1]||(c.closed?runs.at(-1):null),run),b=join(run,runs[i+1]||(c.closed?runs[0]:null)),span=Math.min(36,(run.end-run.start)/2)||1;
   for(const q of run.rows){const r=q.r;r.moduleNominal=q.dir===1?run.nom:[-run.nom[1],-run.nom[0],-run.nom[2]];const N=Math.max(1,Math.ceil(r.len/2));r.moduleProfile=[];for(let j=0;j<=N;j++){const l=r.len*j/N,s=q.s+(q.dir===1?l:r.len-l),u=ss((s-run.start)/span),v=ss((run.end-s)/span);let bounds=run.nom.map((k,k0)=>k+(a[k0]-k)*(1-u)+(b[k0]-k)*(1-v));if(q.dir<0)bounds=[-bounds[1],-bounds[0],-bounds[2]];r.moduleProfile.push(bounds);}if(r.moduleProfile.every(a=>a.every((v,i)=>Math.abs(v-r.moduleProfile[0][i])<1e-8)))r.moduleProfile=[r.moduleProfile[0]];}
  }
 }
 // Explicit bus bays are independent of through-lane counts. A plateau covers the
 // full stop and both transitions follow the connected corridor, not an OSM way boundary.
 const bays=[];
 for(const st of stops){if(!(st.tags.name&&(/campo di martin/i.test(st.tags.name)||st.tags.bus_bay==='yes'))||st.tags.public_transport==='stop_position')continue;
  let best=null,dd=Infinity;for(const r of roads){if(!MAJOR.has(r.hw)||r.roundabout||r.bridge||!r.moduleChain)continue;const l=clamp((st.p[0]-r.ax)*r.dx+(st.p[1]-r.az)*r.dz,0,r.len),x=r.ax+r.dx*l,z=r.az+r.dz*l,d=(x-st.p[0])**2+(z-st.p[1])**2;if(d<dd){dd=d;best={r,l,side:Math.sign((st.p[0]-x)*-r.dz+(st.p[1]-z)*r.dx)||1};}}
  if(!best||dd>225)continue;const {r,l,side}=best,c=r.moduleChain,center=r.moduleS+(r.moduleDir===1?l:r.len-l),sg=side*r.moduleDir;if(center<25||center>c.length-25||bays.some(b=>b.c===c&&b.sg===sg&&Math.abs(b.center-center)<35))continue;
  // Do not widen through a junction or across an adjacent mapped parallel carriageway.
  const affected=c.rows.filter(q=>q.s+q.r.len>=center-30&&q.s<=center+30);
  if(affected.some(q=>q.r.manual)||affected.some(q=>(q.r.joinA||q.r.joinB)&&Math.abs(q.s-center)<16))continue;
  const bay={c,center,sg,id:st.id};bays.push(bay);
  const narrow=affected.reduce((a,b)=>a.r.lanes<=b.r.lanes?a:b),stable=nominal(narrow.r,narrow.dir),keepThrough=affected.every(q=>q.r.one&&q.r.hw===r.hw&&!q.r.customWidths&&!q.r.manual);
  if(keepThrough)for(const q of affected){const a=q.r,N=Math.max(1,Math.ceil(a.len/2)),old=a.moduleProfile,nom=q.dir===1?stable:[-stable[1],-stable[0],-stable[2]];a.moduleProfile=Array.from({length:N+1},(_,j)=>{const s=q.s+(q.dir===1?j/N:1-j/N)*a.len,w=ss((30-Math.abs(s-center))/17),p=sampleModule(old,a,j/N*a.len);return p.map((v,i)=>v+(nom[i]-v)*w);});
   if(q.s<center+13&&q.s+a.len>center-13&&a.lanes!==narrow.r.lanes){a.lanes=narrow.r.lanes;a.width=narrow.r.width;a.laneWidth=narrow.r.laneWidth;a.forward=a.reverse?0:a.lanes;a.backward=a.reverse?a.lanes:0;a.turnF=[];a.turnB=[];a.moduleBayThrough=true;}
  }
  for(const q of affected){const a=q.r,N=Math.max(1,Math.ceil(a.len/2));a.bayProfile??=Array.from({length:N+1},()=>[0,0]);for(let j=0;j<=N;j++){const s=q.s+(q.dir===1?j/N:1-j/N)*a.len,w=3.1*ss((30-Math.abs(s-center))/17),side=sg*q.dir>0?1:0;a.bayProfile[j][side]=Math.max(a.bayProfile[j][side],w);}}
 }
 return {chains,bays};
}
function sampleModule(profile,r,l){if(profile.length===1)return profile[0];const v=clamp(l/r.len,0,1)*(profile.length-1),i=Math.min(profile.length-2,Math.floor(v)),u=v-i;return profile[i].map((a,j)=>a+(profile[i+1][j]-a)*u);}
function moduleBounds(r,l){const a=sampleModule(r.moduleProfile,r,l),b=r.bayProfile?sampleModule(r.bayProfile,r,l):[0,0];return [a[0]-b[0],a[1]+b[1],a[2]];}
function roadPoint(r,l,o){const v=roadO(r,l,o),N=[-r.dz,r.dx];let nx=N[0],nz=N[1];if(r.sockets){for(const e of [0,1]){const n=r.sockets[e].normal;if(!n)continue;const w=1-clamp((e?r.len-l:l)/Math.min(3,r.len/2),0,1);nx+=(n[0]-N[0])*w;nz+=(n[1]-N[1])*w;}}return [r.ax+r.dx*l+nx*v,r.az+r.dz*l+nz*v];}

const NO_LANE_TAPER={left:0,right:0,shift:0};
function manualBounds(r,l){if(r.laneLayout)return laneBounds(r.laneLayout,clamp((r.wayD+l)/r.wayLength,0,1));return [-r.width/2,r.width/2]}
function laneTransition(r,l){if(r.manual){const [a,b]=manualBounds(r,l);return {left:r.width/2+a,right:r.width/2-b,shift:(a+b)/2}}if(r.moduleProfile){const [a,b]=moduleBounds(r,l);return {left:r.width/2+a,right:r.width/2-b,shift:(a+b)/2};}let trimL=0,trimR=0;const ranges=r.laneTaperRange||[];for(const q of ranges){const u=clamp(((r.wayD||0)+l-q.at)*q.dir/q.span,0,1),f=1-u*u*(3-2*u);trimL=Math.max(trimL,q.trim[0]*f);trimR=Math.max(trimR,q.trim[1]*f);}return trimL||trimR?{left:trimL,right:trimR,shift:(trimL-trimR)/2}:NO_LANE_TAPER;}
function roadHalf(r,l){if(r.manual){const [a,b]=manualBounds(r,l);return (b-a)/2}if(r.moduleProfile){const [a,b]=moduleBounds(r,l);return (b-a)/2;}let h=r.width/2;if(r.taperA!=null)h=Math.min(h,r.taperA+(h-r.taperA)*clamp(l/Math.min(24,r.len*.7),0,1));if(r.taperB!=null)h=Math.min(h,r.taperB+(h-r.taperB)*clamp((r.len-l)/Math.min(24,r.len*.7),0,1));const t=laneTransition(r,l);return Math.max(h,(r.lanes*(r.minLaneWidth||2.75)+2*ROAD_EDGE)/2)-(t.left+t.right)/2+(r.extraA||0)*Math.max(0,1-l/Math.min(16,r.len))+(r.extraB||0)*Math.max(0,1-(r.len-l)/Math.min(16,r.len));}
function roadO(r,l,o){if(!r.width)return o;if(r.laneLayout){
 const t=clamp((r.wayD+l)/r.wayLength,0,1),v=r.laneLayout.map(a=>sampleLane(a,t)),[a,b]=manualBounds(r,l),h=r.width/2,anchors=[[-h,a]];
 for(let i=0;i<v.length;i++){const c=(laneDivider(r,i)+laneDivider(r,i+1))/2;anchors.push([c,v[i][0]]);if(i+1<v.length)anchors.push([laneDivider(r,i+1),clamp((v[i][0]+v[i][1]/2+v[i+1][0]-v[i+1][1]/2)/2,v[i][0],v[i+1][0])]);}
 anchors.push([h,b]);if(o<=-h)return a+o+h;if(o>=h)return b+o-h;for(let i=1;i<anchors.length;i++)if(o<=anchors[i][0]){const x=anchors[i-1],y=anchors[i];return x[1]+(y[1]-x[1])*(o-x[0])/(y[0]-x[0]);}return o;
 }if(r.manual)return o;if(r.moduleProfile){const [a,b,d]=sampleModule(r.moduleProfile,r,l),h=r.width/2,divider=!r.one&&r.lanes>1?laneDivider(r,r.backward)+(r.both?r.laneWidth/2:0):0;
 let v;if(o<=-h)v=a+o+h;else if(o>=h)v=b+o-h;else if(!r.one&&r.lanes>1){const edge=o<divider?a:b,sg=o<divider?-1:1,nom=o-divider,full=o<divider?divider+h:h-divider,avail=Math.abs(edge-d),band=Math.min(full,r.laneWidth||3.5);v=d+sg*(Math.abs(nom)<=full-band?Math.min(avail,Math.abs(nom)):Math.min(avail,Math.min(avail,full-band)+(avail-Math.min(avail,full-band))*clamp((Math.abs(nom)-(full-band))/band,0,1)));}
 else {const [na,nb]=r.moduleNominal||[-h,h],dl=a-na,dr=b-nb,base=na+(o+h);const band=Math.min(r.width/2,r.laneWidth||3.5);
 const shift=Math.abs(dl)<Math.abs(dr)?dl:dr;const coreL=clamp(na+band+shift,a,b),coreR=clamp(nb-band+shift,coreL,b),u=(o+h);v=u<band?a+(coreL-a)*u/band:u>r.width-band?coreR+(b-coreR)*(u-(r.width-band))/band:coreL+(coreR-coreL)*(u-band)/Math.max(.001,r.width-2*band);}
 if(!r.bayProfile&&o>-h&&o<h&&r.sockets){for(const end of [0,1]){const n=r.sockets[end].next;if(!n||n.r.lanes!==r.lanes||n.r.bayProfile)continue;const q=n.r,align=end===n.e?-1:1;if(!r.one&&(r.forward!==(align===1?q.forward:q.backward)||r.backward!==(align===1?q.backward:q.forward)))continue;const l0=end?r.len:0,[aa,bb,dd]=sampleModule(r.moduleProfile,r,l),dist=Math.abs(l-l0),u=1-clamp(dist/Math.min(7,r.len/2),0,1),t=u*u*(3-2*u);
 // Same lane topology, same normalized cross-section at the socket.
 const at=(a,b,x,y,z)=>a+(b-a)*clamp((x-y)/(z-y),0,1),socket=!r.one&&r.lanes>1?(o<divider?at(aa,dd,o,-h,divider):at(dd,bb,o,divider,h)):at(aa,bb,o,-h,h);
 v+=(socket-v)*t;}}
 if(r.bayProfile){const [L,R]=sampleModule(r.bayProfile,r,l);v+=R*Math.max(0,Math.min(1,(o-h+ROAD_EDGE)/ROAD_EDGE))-L*Math.max(0,Math.min(1,(-o-h+ROAD_EDGE)/ROAD_EDGE));}return v;}const h=r.width/2,a=Math.abs(o),t=laneTransition(r,l),w=roadHalf(r,l)+(t.left+t.right)/2,v=Math.sign(o)*(a<=h?a*w/h:w+a-h),band=(r.laneWidth||3.25)+ROAD_EDGE;
 return v-t.right*clamp((v-w+band)/band,0,1)+t.left*clamp((-v-w+band)/band,0,1);}
function roadDistance(r,l,x,z){const off=laneTransition(r,l).shift;return Math.hypot(x-r.ax-r.dx*l+r.dz*off,z-r.az-r.dz*l-r.dx*off);}
function laneSpeedAt(n){if(!n?.road)return 50;const r=n.road,u=n.u*r.len;if(!r.laneLayout)return parseInt(r.maxspeed)||50;let best=null,d=Infinity;for(let i=0;i<r.lanes;i++){const a=r.laneLayout[i],o=roadO(r,u,(laneDivider(r,i)+laneDivider(r,i+1))/2),delta=Math.abs(n.offset-o);if(delta<d){best=a;d=delta}}return best?.speed||parseInt(r.maxspeed)||50;}
function roadRank(r){return ['motorway','trunk'].includes(r.hw)?5:r.hw==='primary'?4:r.hw==='secondary'?3:r.hw==='tertiary'?2:r.hw.endsWith('_link')?2:1;}
// Cut convex pedestrian strips against the actual union of overlapping road footprints.
function subtractConvex(poly,clip){
 const area=clip.reduce((v,p,i)=>v+p[0]*clip[(i+1)%clip.length][1]-p[1]*clip[(i+1)%clip.length][0],0),sign=Math.sign(area)||1,out=[];let inside=poly;
 for(let i=0;i<clip.length&&inside.length>=3;i++){const a=clip[i],b=clip[(i+1)%clip.length],side=p=>sign*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]));let yes=[],no=[];
  for(let j=0;j<inside.length;j++){const v=inside[j],w=inside[(j+1)%inside.length],d=side(v),e=side(w);(d>=-1e-8?yes:no).push(v);if((d>=-1e-8)!==(e>=-1e-8)){const t=d/(d-e),q=[v[0]+(w[0]-v[0])*t,v[1]+(w[1]-v[1])*t];yes.push(q);no.push(q);}}
  if(no.length>=3)out.push(no);inside=yes;
 }return out;
}
function bridgeOffsets(data){
 const graph=new Map(),offsets=new Map(),queue=[],rail=data.landscape.filter(a=>a.kind==='rail').map(a=>({...a,b:[Math.min(...a.p.map(p=>p[0])),Math.min(...a.p.map(p=>p[1])),Math.max(...a.p.map(p=>p[0])),Math.max(...a.p.map(p=>p[1]))]}));
 const crosses=(a,b,c,d)=>{const x=b[0]-a[0],z=b[1]-a[1],u=d[0]-c[0],v=d[1]-c[1],den=x*v-z*u;if(Math.abs(den)<1e-8)return false;const r=c[0]-a[0],t=c[1]-a[1],q=(r*v-t*u)/den,k=(r*z-t*x)/den;return q>=0&&q<=1&&k>=0&&k<=1;};
 const add=(a,b,len)=>{if(!graph.has(a))graph.set(a,[]);graph.get(a).push([b,len]);};
 const set=(n,h)=>{if(h>(offsets.get(n)||0)+.015){offsets.set(n,h);queue.push([n,h]);}};
 const depths=new Map();
 for(const w of data.roads){if(excludedRoadTunnel(w))continue;for(let i=1;i<w.n.length;i++){const l=Math.hypot(w.p[i][0]-w.p[i-1][0],w.p[i][1]-w.p[i-1][1]);add(w.n[i-1],w.n[i],l);add(w.n[i],w.n[i-1],l);}
  if(!w.tags.bridge||w.tags.bridge==='no')continue;
  const isRail=rail.some(a=>{let minX=Math.min(...w.p.map(p=>p[0]))-2,maxX=Math.max(...w.p.map(p=>p[0]))+2,minZ=Math.min(...w.p.map(p=>p[1]))-2,maxZ=Math.max(...w.p.map(p=>p[1]))+2;
   if(a.b[0]>maxX||a.b[2]<minX||a.b[1]>maxZ||a.b[3]<minZ)return false;
   return w.p.slice(1).some((b,i)=>a.p.slice(1).some((d,j)=>crosses(w.p[i],b,a.p[j],d)));});
  const isWater=data.landscape.some(a=>a.kind==='waterline'&&a.p.some(p=>Math.abs(p[0]-w.p[0][0])<120&&Math.abs(p[1]-w.p[0][1])<120)&&w.p.slice(1).some((b,i)=>a.p.slice(1).some((d,j)=>crosses(w.p[i],b,a.p[j],d))));
  const roadCross=data.roads.some(a=>a!==w&&a.tags.highway&&!a.tags.bridge&&!excludedRoadTunnel(a)&&a.p.some(p=>Math.abs(p[0]-w.p[0][0])<100&&Math.abs(p[1]-w.p[0][1])<100)&&w.p.slice(1).some((b,i)=>a.p.slice(1).some((d,j)=>crosses(w.p[i],b,a.p[j],d)&&![w.n[i],w.n[i+1]].some(n=>n===a.n[j]||n===a.n[j+1]))));
  const h=isRail?6.6:roadCross?5.8:isWater?.55:(MAJOR.has(w.tags.highway)&&Number(w.tags.layer)>0?4.8:2.6);depths.set(w.id,h);for(const n of w.n)set(n,h);
 }
 for(let i=0;i<queue.length;i++){const [n,h]=queue[i];if(h<(offsets.get(n)||0)-.02)continue;for(const [v,l] of graph.get(n)||[]){const candidate=h-l*.055;if(candidate>.05)set(v,candidate);}}
 return {offsets,depths};
}
function buildMapWorld(data,scene){
 const terrain=buildTerrain(TERRAIN_DATA),smoothGround=(x,z)=>{let h=terrain.at(x,z)*4;for(const dx of [-16,0,16])for(const dz of [-16,0,16])if(dx||dz)h+=terrain.at(x+dx,z+dz)*(dx&&dz?1:2);return h/16;},elevation=bridgeOffsets(data),assets=sceneryAssets(),tiles=new Map(),nodeDegree=new Map(),roads=[],stops=data.stops, loaded=new Map();let runSeed=0;
 function tile(i,j){const k=key(i,j);if(!tiles.has(k))tiles.set(k,{i,j,roads:[],buildings:[],stops:[],trees:[],crossings:[],land:[],landLines:[],signals:[],props:[],stopAssets:[],parking:[],fuel:[],controls:[],fillets:[],plants:null});return tiles.get(k);}
 // DEM is a surface model. Keep a connected bridge deck at a common absolute altitude,
 // then blend the approaches into the smoothed terrain with a grade-limited envelope.
 const positions=new Map(),bridgeGraph=new Map(),roadGraph=new Map();
 const link=(g,a,b,l)=>{if(!g.has(a))g.set(a,[]);g.get(a).push([b,l]);};
 for(const w of data.roads){if(excludedRoadTunnel(w))continue;for(let i=0;i<w.n.length;i++){positions.set(w.n[i],w.p[i]);if(i){const a=w.n[i-1],b=w.n[i],l=Math.hypot(w.p[i][0]-w.p[i-1][0],w.p[i][1]-w.p[i-1][1]);link(roadGraph,a,b,l);link(roadGraph,b,a,l);if(elevation.depths.has(w.id)){link(bridgeGraph,a,b,l);link(bridgeGraph,b,a,l);}}}}
 const absolute=new Map(),deckNodes=new Set(),pending=[],groundNode=new Map();
 for(const [id,p] of positions)groundNode.set(id,smoothGround(...p));
 // Locally continuous bridge groups. A vertical correction is relative to the local terrain,
 // not an absolute height propagated downhill along the graph.
 for(const a of bridgeGraph.keys()){if(deckNodes.has(a))continue;const comp=[a];deckNodes.add(a);for(let i=0;i<comp.length;i++)for(const [b] of bridgeGraph.get(comp[i])||[])if(!deckNodes.has(b)){deckNodes.add(b);comp.push(b);}
  const gs=comp.map(n=>groundNode.get(n)),h=Math.max(...comp.map(n=>groundNode.get(n)+(elevation.offsets.get(n)||2.6)));
  for(const n of comp){const g=groundNode.get(n);absolute.set(n,Math.min(h,g+8));}
 }
 // Route I/18: the neighbouring bridge spans and the connecting embankment are one elevated corridor.
 const kosutyWays=new Set(['34551688','34551689','34551690','34551691','34551692','34551693','35547667','35547668','196217648','196217649','200356869','261120399','304853276','304853279']);
 const kosuty=data.roads.filter(w=>kosutyWays.has(w.id));
 const corridorNodes=new Set(kosuty.flatMap(w=>w.n));
 // Fit a locally horizontal deck through the rail spans, bounded by the local DEM.
 const corridorHeights=[...corridorNodes].map(n=>groundNode.get(n)).sort((a,b)=>a-b);
 const deckH=Math.max(corridorHeights[Math.floor(corridorHeights.length*.55)]+5.7,...kosuty.filter(w=>elevation.depths.get(w.id)>=6).flatMap(w=>w.n.map(n=>groundNode.get(n)+6.0)));
 for(const n of corridorNodes){absolute.set(n,Math.min(deckH,groundNode.get(n)+8));deckNodes.add(n);}
 // Slimák: the spiral is a ramp, not one horizontal bridge component.
 const slimUpper=data.roads.find(w=>w.id==='1544410581'),slimRamp=data.roads.find(w=>w.id==='42749629'),slimLower=data.roads.filter(w=>['1235808995','1544410580','1544410579'].includes(w.id)),lockedLower=new Set(slimLower.flatMap(w=>w.n));
 if(slimRamp&&slimUpper&&slimLower.length){
  const end=slimRamp.n.at(-1),start=slimRamp.n[0],low=groundNode.get(end),high=Math.max(groundNode.get(start)+6.4,...slimLower.flatMap(w=>w.n.map(n=>groundNode.get(n)+6.4)));
  const dist=[0];for(let i=1;i<slimRamp.p.length;i++)dist.push(dist.at(-1)+Math.hypot(slimRamp.p[i][0]-slimRamp.p[i-1][0],slimRamp.p[i][1]-slimRamp.p[i-1][1]));
  for(const n of lockedLower){absolute.set(n,groundNode.get(n));deckNodes.add(n);}
  for(let i=0;i<slimRamp.n.length;i++){const u=clamp((dist[i]-40)/Math.max(1,dist.at(-1)-40),0,1);absolute.set(slimRamp.n[i],high+(low-high)*u*u*(3-2*u));}
  const join=slimUpper.n.indexOf(start),other=join===0?slimUpper.n.at(-1):slimUpper.n[0],west=Math.max(absolute.get(other)||high,groundNode.get(other)+5.7);
  const lens=[0];for(let i=1;i<slimUpper.p.length;i++)lens.push(lens.at(-1)+Math.hypot(slimUpper.p[i][0]-slimUpper.p[i-1][0],slimUpper.p[i][1]-slimUpper.p[i-1][1]));
  for(let i=0;i<slimUpper.n.length;i++){let u=lens[i]/Math.max(1,lens.at(-1));if(join===0)u=1-u;absolute.set(slimUpper.n[i],west+(high-west)*u*u*(3-2*u));}
  absolute.set(end,low);
 }
 // Decaying RELATIVE corrections cannot climb another valley or amplify downhill.
 const corrections=new Map(),distance=new Map();
 for(const n of deckNodes){corrections.set(n,Math.max(0,absolute.get(n)-groundNode.get(n)));distance.set(n,0);pending.push(n);}
 for(let i=0;i<pending.length;i++){const a=pending[i],h=corrections.get(a),d=distance.get(a);for(const [b,l] of roadGraph.get(a)||[]){if(deckNodes.has(b))continue;const dist=d+l,v=h-l*.052;if(dist>175||v<=.035||v<=(corrections.get(b)||0)+.02)continue;corrections.set(b,v);distance.set(b,dist);absolute.set(b,groundNode.get(b)+v);pending.push(b);}}
 // Smooth the ground reference across the network; retain fixed deck anchors.
 const base=new Map(groundNode);
 for(let pass=0;pass<3;pass++){const next=new Map(base);for(const [n,links] of roadGraph){if(deckNodes.has(n)||links.length<2)continue;let sum=base.get(n)*2,wt=2;for(const [b,l] of links){const w=Math.min(1,12/Math.max(1,l));sum+=base.get(b)*w;wt+=w;}next.set(n,clamp(sum/wt,groundNode.get(n)-1.0,groundNode.get(n)+1.0));}for(const [n,h] of next)base.set(n,h);}
 for(const [n,v] of corrections)if(!deckNodes.has(n))absolute.set(n,base.get(n)+v);
 const lazkyWays=new Set(['40522144','1018507043','1018507044']),lazkyA=[-4027.38,556.29],lazkyB=[-4013.77,579.45],ax=lazkyB[0]-lazkyA[0],az=lazkyB[1]-lazkyA[1],aY=smoothGround(...lazkyA),bY=smoothGround(...lazkyB);
 for(const w of data.roads.filter(w=>lazkyWays.has(w.id)))for(let i=0;i<w.n.length;i++){const p=w.p[i],u=clamp(((p[0]-lazkyA[0])*ax+(p[1]-lazkyA[1])*az)/(ax*ax+az*az),0,1);absolute.set(w.n[i],aY+(bY-aY)*u);}
 // The mapped Vrútky railway underpass is a road, not an excluded building tunnel.
 const cuts=new Map(),cutQueue=[];for(const w of data.roads.filter(w=>ROAD_UNDERPASS.has(w.id)))for(const n of w.n){cuts.set(n,5.4);cutQueue.push(n);}
 for(let i=0;i<cutQueue.length;i++){const n=cutQueue[i],h=cuts.get(n);for(const [v,l] of roadGraph.get(n)||[]){const d=h-l*.065;if(d>.08&&!deckNodes.has(v)&&d>(cuts.get(v)||0)+.03){cuts.set(v,d);cutQueue.push(v);}}}
 for(const [n,h] of cuts)absolute.set(n,base.get(n)-h);
 // The large I/65D junction west of Slimák is a single at-grade platform.
 const bypassCenter=[-468,-1128],bypassH=smoothGround(...bypassCenter);
 const flatten=(x,z)=>{const u=clamp((110-Math.hypot(x-bypassCenter[0],z-bypassCenter[1]))/43,0,1);return u*u*(3-2*u);};
 // Never alter the verified spiral, bridge deck, or railway underpass.
 for(const [n,p] of positions){if(deckNodes.has(n)||cuts.has(n))continue;const w=flatten(...p);if(w>0)absolute.set(n,(absolute.get(n)??base.get(n))*(1-w)+bypassH*w);}
 const nodeHeight=n=>absolute.get(n)??base.get(n);
 // Monotone cubic interpolation, with shared junction height and no overshoot.
 const slopeAt=(n,other,sec)=>{const links=roadGraph.get(n)||[];if(deckNodes.has(n)||links.length!==2)return 0;const adj=links.find(([id])=>id!==other);if(!adj)return sec;const prior=(nodeHeight(n)-nodeHeight(adj[0]))/Math.max(.1,adj[1]);return prior*sec>0?Math.sign(sec)*Math.min(Math.abs(sec)*1.5,Math.abs(prior)*1.5,Math.abs((prior+sec)/2)):0;};

 for(const w of data.roads)for(let i=0;i<w.n.length;i++){let k=w.n[i];nodeDegree.set(k,(nodeDegree.get(k)||0)+(i>0?1:0)+(i<w.n.length-1?1:0));}
 for(const w of data.roads){
  if(excludedRoadTunnel(w))continue;
  const tags={...w.tags};
  // Keep the auxiliary lane continuous between the two nearby ramp junctions.
  if(!w.studioEdited&&['196217649','261120399'].includes(w.id)){tags.lanes='4';tags['lanes:forward']='2';tags['lanes:backward']='2';}
  const p=roadProfile(tags,busRouteRoads(data).has(w.id),w.id),wayLength=wayStations(w).at(-1),layout=w.laneLayout?.length===p.lanes?w.laneLayout:null,bridge=!!w.tags.bridge&&w.tags.bridge!=='no';
  let progress=0;
  for(let i=1;i<w.p.length;i++){
   const a=w.p[i-1],b=w.p[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<.1)continue;
   const na=w.n[i-1],nb=w.n[i],ya=nodeHeight(na),yb=nodeHeight(nb),ha=absolute.has(na),hb=absolute.has(nb),sec=(yb-ya)/length;
   const ma=slopeAt(na,nb,sec),mb=-slopeAt(nb,na,-sec);
   const height0=t=>{if(lazkyWays.has(w.id))return ya+(yb-ya)*t;const t2=t*t,t3=t2*t,cubic=(2*t3-3*t2+1)*ya+(t3-2*t2+t)*length*ma+(-2*t3+3*t2)*yb+(t3-t2)*length*mb;
    if(length<60||deckNodes.has(na)&&deckNodes.has(nb))return cubic;
    const g=smoothGround(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),offset=(ya-groundNode.get(na))*(1-t)+(yb-groundNode.get(nb))*t,u=clamp(Math.min(t,1-t)*length/26,0,1),blend=u*u*(3-2*u);return cubic*(1-blend)+(g+offset)*blend;
   };
   const height=t=>{const h=height0(t);if(bridge||ROAD_UNDERPASS.has(w.id)||lockedLower.has(na)||lockedLower.has(nb))return h;const q=flatten(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);if(t===0||t===1)return h;return h*(1-q)+bypassH*q;};
   const lift=t=>Math.max(0,height(t)-smoothGround(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t));
   const n=Math.ceil(length/(ha||hb?8:16)),breaks=Array.from({length:n+1},(_,j)=>j/n);if(layout)for(const a of layout)for(const node of a.nodes){const t=(node[0]*wayLength-progress)/length;if(t>1e-6&&t<1-1e-6)breaks.push(t);}breaks.sort((a,b)=>a-b);for(let k=breaks.length-1;k>0;k--)if(breaks[k]-breaks[k-1]<1e-6)breaks.splice(k,1);const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
   for(let j=0;j<breaks.length-1;j++){
    const t0=breaks[j],t1=breaks[j+1], ax=a[0]+(b[0]-a[0])*t0,az=a[1]+(b[1]-a[1])*t0,bx=a[0]+(b[0]-a[0])*t1,bz=a[1]+(b[1]-a[1])*t1;
    const r={...p,way:w.id,manual:!!w.studioEdited||!!layout,laneLayout:layout,wayLength,wayStart:i===1&&j===0,wayEnd:i===w.p.length-1&&j===breaks.length-2,ax,az,bx,bz,dx,dz,len:length*(t1-t0),joinA:j===0&&(nodeDegree.get(w.n[i-1])||0)>2,joinB:j===breaks.length-2&&(nodeDegree.get(w.n[i])||0)>2,idA:j===0?w.n[i-1]:null,idB:j===breaks.length-2?w.n[i]:null,reverse:w.tags.oneway==='-1',bridge,underpass:ROAD_UNDERPASS.has(w.id),cutA:(cuts.get(na)||0)*(1-t0)+(cuts.get(nb)||0)*t0,cutB:(cuts.get(na)||0)*(1-t1)+(cuts.get(nb)||0)*t1,raised:bridge||(ha||hb)&&(lift(t0)>.35||lift(t1)>.35),offA:lift(t0),offB:lift(t1),ay:height(t0),by:height(t1),wayD:progress+length*t0};
    tile(tileIndex((ax+bx)/2),tileIndex((az+bz)/2)).roads.push(r);roads.push(r);
   }progress+=length;
  }
 }
 // The last metres of a newly widening road become a taper instead of a square lateral step.
 const ends=new Map();for(const r of roads)for(const [id,side] of [[r.idA,'A'],[r.idB,'B']])if(id){if(!ends.has(id))ends.set(id,[]);ends.get(id).push([r,side]);}
 const modules=roadModules(roads,stops);
 // At this shared split point, two single-direction arms must occupy opposite halves
 // of the two-way road, rather than both narrowing to the same centreline.
 for(const r of roads){if(r.manual||!['425729941','875114137'].includes(r.way))continue;const atA=Math.hypot(r.ax-708.67,r.az+3055.74),atB=Math.hypot(r.bx-708.67,r.bz+3055.74);if(Math.min(atA,atB)>28)continue;const original=r.moduleProfile,N=Math.max(1,Math.ceil(r.len/2));r.moduleProfile=Array.from({length:N+1},(_,i)=>{const l=r.len*i/N,d=Math.hypot(r.ax+r.dx*l-708.67,r.az+r.dz*l+3055.74),u=clamp(1-d/24,0,1),delta=(r.reverse?-1:1)*1.75*u*u*(3-2*u);return sampleModule(original,r,l).map(v=>v+delta);});}
 const ways=new Map();for(const r of roads){if(!ways.has(r.way))ways.set(r.way,[]);ways.get(r.way).push(r);}for(const rows of ways.values())rows.sort((a,b)=>a.wayD-b.wayD);
 // Shared cross sections for continuous retaining walls. Match physical left/right
 // even when an OSM way reverses its digitisation direction.
 const wallNodes=new Map(),wallKey=(r,end)=>end?(r.idB||r.bx.toFixed(2)+','+r.bz.toFixed(2)):(r.idA||r.ax.toFixed(2)+','+r.az.toFixed(2));
 for(const r of roads)if(Math.max(r.cutA,r.cutB)>.65)for(const e of [0,1]){const k=wallKey(r,e);if(!wallNodes.has(k))wallNodes.set(k,[]);wallNodes.get(k).push({r,e});}
 const wallEdges=(r,e,sign)=>{const l=e?r.len:0,base={x:e?r.bx:r.ax,z:e?r.bz:r.az,y:e?r.by:r.ay},rows=wallNodes.get(wallKey(r,e))||[],s=e?1:-1,other=rows.filter(a=>a.r!==r&&a.r.level===r.level).map(a=>({...a,dot:(r.dx*a.r.dx+r.dz*a.r.dz)*s*(a.e?-1:1)})).filter(a=>a.dot>.65).sort((a,b)=>b.dot-a.dot)[0];
  const width=(a,k,sg)=>Math.abs(roadO(a,k,sg*(a.width/2+((sg<0?a.sidewalkL:a.sidewalkR)?1.65:0)+.22)));let nx=-r.dz,nz=r.dx,w=width(r,l,sign),h=Math.max(.35,e?r.cutB:r.cutA);
  if(other){const a=other.r,align=r.dx*a.dx+r.dz*a.dz>0?1:-1;nx+=-a.dz*align;nz+=a.dx*align;const len=Math.hypot(nx,nz)||1;nx/=len;nz/=len;w=(w+width(a,other.e?a.len:0,sign*align))/2/Math.max(.7,nx*(-r.dz)+nz*r.dx);h=Math.max(h,other.e?a.cutB:a.cutA);}
  const x=base.x+nx*sign*w,z=base.z+nz*sign*w;return {bottom:[x,base.y+.27,z],top:[x,base.y+h,z],outer:[x+nx*sign*.24,base.y+h,z+nz*sign*.24]};};
 function straightRoadJoin(r,id){const rows=ends.get(id)||[];if(r.sockets?.some(a=>a.next&&(a.e?r.idB:r.idA)===id))return rows.length===2;return !r.roundabout&&rows.length===2&&rows.every(([q])=>!q.roundabout&&q.one===r.one&&Math.abs(q.dx*r.dx+q.dz*r.dz)>.985);}
 // The bus-route outside shoulder widens locally at a tight turn; shared end radii,
 // then a taper back to the mapped lane width, avoiding square corners.
 for(const rows of ends.values()){for(const [r,side] of rows){if(!r.busRoute||VRUTKY_WIDE.has(r.way))continue;const dir=side==='A'?1:-1;let extra=0;
   for(const [a,as] of rows){if(a===r||!a.busRoute||a.level!==r.level)continue;const d=as==='A'?1:-1,cos=clamp((r.dx*a.dx+r.dz*a.dz)*dir*d,-1,1),turn=Math.PI-Math.acos(cos);extra=Math.max(extra,clamp((turn-.45)*.7,0,1.05));}
   if(extra>.05)r['extra'+side]=extra;
 }}
 // Connected minor approaches use the same surface as the primary road while inside its
 // pavement. Road identity is shared by the actual OSM node, never inferred at a flyover.
 const connectedMajor=new Map();
 for(const rows of ends.values())for(const [r] of rows)for(const [q] of rows){
   if(r.way===q.way||r.level!==q.level||r.bridge!==q.bridge||roadRank(q)<=roadRank(r))continue;
   if(!connectedMajor.has(r.way))connectedMajor.set(r.way,new Set());connectedMajor.get(r.way).add(q.way);
 }
 // Small circular corner fillets between connected arms; no fake junctions at grade-separated crossings.
 const fillets=[],junctionNodes=new Set();
 const hull=pts=>{pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),half=p=>{const out=[];for(const x of p){while(out.length>=2&&cross(out.at(-2),out.at(-1),x)<=1e-8)out.pop();out.push(x);}return out.slice(0,-1);};return [...half(pts),...half([...pts].reverse())];};
 for(const [id,rows] of ends){if(rows.length<3||rows.some(([r,side])=>r.roundabout||Math.abs((side==='A'?r.ay:r.by)-(rows[0][1]==='A'?rows[0][0].ay:rows[0][0].by))>.25))continue;const pts=rows.flatMap(([r,side])=>{const l=side==='A'?0:r.len;return [-1,1].map(s=>roadPoint(r,l,s*r.width/2));}),p=hull(pts);if(p.length<3)continue;
 const [r,side]=rows[0],x=side==='A'?r.ax:r.bx,z=side==='A'?r.az:r.bz,y=side==='A'?r.ay:r.by;
 const f={p,bounds:[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))],x,z,r,y,junction:true,tris:Array.from({length:p.length-2},(_,i)=>[p[0],p[i+1],p[i+2]])};fillets.push(f);tile(tileIndex(x),tileIndex(z)).fillets.push(f);junctionNodes.add(id);
 }
 for(const rows of ends.values()){if(rows.length<3)continue;
  const arms=rows.map(([r,side])=>({r,side,dx:r.dx*(side==='A'?1:-1),dz:r.dz*(side==='A'?1:-1),h:roadHalf(r,side==='A'?0:r.len),x:side==='A'?r.ax:r.bx,z:side==='A'?r.az:r.bz,y:side==='A'?r.ay:r.by})).filter(a=>!a.r.bridge);
  arms.sort((a,b)=>Math.atan2(a.dz,a.dx)-Math.atan2(b.dz,b.dx));for(let i=0;i<arms.length;i++){const a=arms[i],b=arms[(i+1)%arms.length],angle=(Math.atan2(b.dz,b.dx)-Math.atan2(a.dz,a.dx)+Math.PI*2)%(Math.PI*2);if(angle<.65||angle>2.55||Math.abs(a.y-b.y)>.6||a.r.level!==b.r.level)continue;
   const ax=a.x-a.dz*a.h,az=a.z+a.dx*a.h,bx=b.x+b.dz*b.h,bz=b.z-b.dx*b.h,den=a.dx*b.dz-a.dz*b.dx;if(Math.abs(den)<.2)continue;
   const t=((bx-ax)*b.dz-(bz-az)*b.dx)/den,u=((bx-ax)*a.dz-(bz-az)*a.dx)/den,R=2.15,d=R/Math.tan(angle/2);
   if(t<-.5||u<-.5||t+d>a.r.len||u+d>b.r.len)continue;const cx=ax+a.dx*t,cz=az+a.dz*t,tx=cx+a.dx*d,tz=cz+a.dz*d,ox=tx-a.dz*R,oz=tz+a.dx*R,start=Math.atan2(tz-oz,tx-ox),sweep=-(Math.PI-angle),p=[[cx,cz]];
   for(let j=0;j<=10;j++){let v=start+sweep*j/10;p.push([ox+R*Math.cos(v),oz+R*Math.sin(v)]);}const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]),f={p,bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],x:cx,z:cz,r:a.r,y:(a.y+b.y)/2};
   f.tris=Array.from({length:p.length-2},(_,j)=>[p[0],p[j+1],p[j+2]]);fillets.push(f);tile(tileIndex(cx),tileIndex(cz)).fillets.push(f);
  }
 }
 const palette=[0xd6cbb6,0xe5dfcf,0xcacdbf,0xe3dbc6,0xd1beb1,0xc0c7ca,0xd8d6bc,0xc4bda9,0xc3cbc0,0xe6e1d6,0xb7b8b2,0xdfc9bb];
 const roofs=[0x865544,0x6a6d64,0x776659,0x89857e,0x9b624c,0x686967];
 function hash(s){let x=2166136261;for(let i=0;i<s.length;i++)x=Math.imul(x^s.charCodeAt(i),16777619)>>>0;return x;}
 function colorTag(s,otherwise){if(!s)return otherwise;if(/^#[0-9a-f]{6}$/i.test(s))return parseInt(s.slice(1),16);const lookup={white:0xe8e8df,gray:0xa2a19d,grey:0xa2a19d,brown:0x9f846d,red:0xb76c54,beige:0xd9ccb1,green:0x98b28f,blue:0x9caebd,yellow:0xe6d7a4,black:0x414740};return lookup[s.toLowerCase()]??otherwise;}
 const buildings=[];
 for(const raw of data.buildings){
  let pts=raw.p.filter((p,i,a)=>i===0||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>.07); if(pts.length<3)continue;
  if(pts.length>4)pts=pts.filter((b,i)=>{const a=pts[(i+pts.length-1)%pts.length],c=pts[(i+1)%pts.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);return l<.2||Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/l>.12;});if(pts.length<3)continue;
  let area=0,cx=0,cz=0;for(let i=0;i<pts.length;i++){let a=pts[i],b=pts[(i+1)%pts.length];area+=a[0]*b[1]-b[0]*a[1];cx+=a[0];cz+=a[1];}
  const winding=area>0?1:-1;area=Math.abs(area/2);cx/=pts.length;cz/=pts.length;if(area<3)continue;
  const hsh=hash(raw.id),type=raw.tags.building;
  const flats=area>180&&(['apartments','dormitory','residential'].includes(type)||numeric(raw.tags['building:levels'])>=4), industrial=['industrial','warehouse','retail','commercial','supermarket','garage','garages','service'].includes(type);
  const levels=clamp(Math.round(numeric(raw.tags['building:levels'],flats?4+hsh%4:industrial?1:area<45?1:area>450?2+hsh%3:1+hsh%2)),1,20);
  const h=clamp(numeric(raw.tags.height,levels*(industrial?4.7:2.9)+.5),2.1,70);
  const b={id:raw.id,studioEdited:raw.studioEdited,pts,cx,cz,area,h,levels,flats,winding,flat:flats||industrial||raw.tags['roof:shape']==='flat',industrial,color:colorTag(raw.tags['building:colour'],palette[hsh%palette.length]),roof:colorTag(raw.tags['roof:colour'],roofs[(hsh>>>5)%roofs.length]),hash:hsh,name:raw.tags.name||'',base:terrain.at(cx,cz),bounds:[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))]};
  buildings.push(b);tile(tileIndex(cx),tileIndex(cz)).buildings.push(b);
 }
 for(const s of stops)tile(tileIndex(s.p[0]),tileIndex(s.p[1])).stops.push(s);
 for(const a of data.trees||[])tile(tileIndex(a.p[0]),tileIndex(a.p[1])).trees.push(a);
 for(const a of data.crossings||[])tile(tileIndex(a.p[0]),tileIndex(a.p[1])).crossings.push(a);
 for(const a of data.signals||[])tile(tileIndex(a.p[0]),tileIndex(a.p[1])).signals.push(a);
 for(const a of data.streetProps||[])tile(tileIndex(a.p[0]),tileIndex(a.p[1])).props.push(a);
 for(const a of data.landscape||[]){
  if(a.kind==='land'){const cx=a.p.reduce((v,p)=>v+p[0],0)/a.p.length,cz=a.p.reduce((v,p)=>v+p[1],0)/a.p.length,bounds=[Infinity,Infinity,-Infinity,-Infinity];for(const [x,z] of a.p){bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],z);bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],z);}const item={...a,cx,cz,bounds};for(let i=Math.max(-48,tileIndex(bounds[0]));i<=Math.min(38,tileIndex(bounds[2]));i++)for(let j=Math.max(-49,tileIndex(bounds[1]));j<=Math.min(40,tileIndex(bounds[3]));j++)tile(i,j).land.push(item);continue;}
  for(let i=1;i<a.p.length;i++){
   const p=a.p[i-1],q=a.p[i],len=Math.hypot(q[0]-p[0],q[1]-p[1]);if(len<.1)continue;
   const n=Math.ceil(len/80),dx=(q[0]-p[0])/len,dz=(q[1]-p[1])/len;
   for(let j=0;j<n;j++){let ax=p[0]+dx*len*j/n,az=p[1]+dz*len*j/n,bx=p[0]+dx*len*(j+1)/n,bz=p[1]+dz*len*(j+1)/n;tile(tileIndex((ax+bx)/2),tileIndex((az+bz)/2)).landLines.push({kind:a.kind,tags:a.tags,ax,az,bx,bz,dx,dz,len:len/n,id:a.id});}
  }
 }

 function nearby(x,z,range){
  const result=[],i0=tileIndex(x-range),i1=tileIndex(x+range),j0=tileIndex(z-range),j1=tileIndex(z+range);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){let t=tiles.get(key(i,j));if(t)result.push(t);}return result;
 }
 // Spatial broad phase, using immutable road segments and padded footprints.
 const roadGrid=new Map(),cellSize=32;
 for(const r of roads){const m=Math.max(roadHalf(r,0),roadHalf(r,r.len),r.width/2,...(r.laneLayout?r.laneLayout.flatMap(a=>a.nodes.map(n=>Math.abs(n[1])+n[2]/2)):[]))+4;for(let i=Math.floor((Math.min(r.ax,r.bx)-m)/cellSize);i<=Math.floor((Math.max(r.ax,r.bx)+m)/cellSize);i++)for(let j=Math.floor((Math.min(r.az,r.bz)-m)/cellSize);j<=Math.floor((Math.max(r.az,r.bz)+m)/cellSize);j++){const k=i+','+j;if(!roadGrid.has(k))roadGrid.set(k,[]);roadGrid.get(k).push(r);}}
 function roadCandidates(x,z,range=0){if(!range)return roadGrid.get(Math.floor(x/cellSize)+','+Math.floor(z/cellSize))||[];const out=new Set();for(let i=Math.floor((x-range)/cellSize);i<=Math.floor((x+range)/cellSize);i++)for(let j=Math.floor((z-range)/cellSize);j<=Math.floor((z+range)/cellSize);j++)for(const r of roadGrid.get(i+','+j)||[])out.add(r);return out;}
 // Median candidates only where two physically distinct, opposing mapped
 // carriageways run alongside each other. No island is inferred in a shared road.
 const medians=[],medianCoverage=new Map(),cover=(r,side,len)=>{let a=medianCoverage.get(r)||[0,0];a[side<0?0:1]+=len;medianCoverage.set(r,a);},roadOrder=new Map(roads.map((r,i)=>[r,i]));
 for(const r of roads){if(!r.one||r.roundabout||!MAJOR.has(r.hw)||r.bridge||r.cutA>.65||r.cutB>.65)continue;
  const near=roadCandidates((r.ax+r.bx)/2,(r.az+r.bz)/2,r.len/2+20);
  for(const q of near){if(roadOrder.get(q)<=roadOrder.get(r)||!q.one||q.roundabout||q.bridge||q.level!==r.level||q.hw!==r.hw||q.way===r.way||(r.name&&q.name&&r.name!==q.name))continue;
   const dot=r.dx*q.dx+r.dz*q.dz;if(dot*(r.reverse?-1:1)*(q.reverse?-1:1)>-.94)continue;
   const qa=(q.ax-r.ax)*r.dx+(q.az-r.az)*r.dz,qb=(q.bx-r.ax)*r.dx+(q.bz-r.az)*r.dz,lo=Math.max(0,Math.min(qa,qb)),hi=Math.min(r.len,Math.max(qa,qb));if(hi-lo<.8)continue;
   const cross=(q.ax-r.ax)*-r.dz+(q.az-r.az)*r.dx,sg=Math.sign(cross),qs=-sg*Math.sign(dot);
   const inner=(a,l,side)=>{return roadPoint(a,l,side*(a.width/2+.11));};
   const pair=l=>{const x=r.ax+r.dx*l,z=r.az+r.dz*l,u=clamp((x-q.ax)*q.dx+(z-q.az)*q.dz,0,q.len);if(Math.abs(roadY(r,l)-roadY(q,u))>.65)return null;const a=inner(r,l,sg),b=inner(q,u,qs),gap=((b[0]-a[0])*-r.dz+(b[1]-a[1])*r.dx)*sg;return gap>.42&&gap<7?{a,b,y:(roadY(r,l)+roadY(q,u))/2+.42}:null;};
   for(let l=lo;l<hi-.25;l+=2){const m=Math.min(hi,l+2),a=pair(l),b=pair(m);if(!a||!b)continue;const center=[(a.a[0]+a.b[0]+b.a[0]+b.b[0])/4,(a.a[1]+a.b[1]+b.a[1]+b.b[1])/4];const blocked=[...roadCandidates(...center,7)].some(t=>{if(t===r||t===q||t.level!==r.level)return false;const u=clamp((center[0]-t.ax)*t.dx+(center[1]-t.az)*t.dz,0,t.len);return roadDistance(t,u,...center)<roadHalf(t,u)+.2&&Math.abs(roadY(t,u)-a.y)<1.1;});if(blocked)continue;const item={a,b};medians.push(item);cover(r,sg,m-l);cover(q,qs,m-l);(tile(tileIndex(center[0]),tileIndex(center[1])).medians??=[]).push(item);}
  }
 }
 // Do not generate two opposing sidewalks inside a central median.
 for(const [r,a] of medianCoverage){if(a[0]>r.len*.35)r.sidewalkL=false;if(a[1]>r.len*.35)r.sidewalkR=false;}
 // Real paved polygons are independent of road centerlines but belong to the same drivable surface.
 const parking=[],fuelStations=[];
 const terminalApron={id:'terminal-lazky',terminal:true,tags:{surface:'concrete'},p:[[-4027.38,556.29],[-4039.5,559.5],[-4040,570],[-4028,583],[-4013.77,579.45]]};
 for(const a of [...(data.parkingAreas||[]),terminalApron]){const p=a.p;if(p.length<3||p.length>160)continue;const cx=p.reduce((v,q)=>v+q[0],0)/p.length,cz=p.reduce((v,q)=>v+q[1],0)/p.length,bounds=[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];const item={...a,cx,cz,bounds,depot:a.id.startsWith('1363996421-')};parking.push(item);for(let i=tileIndex(bounds[0]);i<=tileIndex(bounds[2]);i++)for(let j=tileIndex(bounds[1]);j<=tileIndex(bounds[3]);j++)tile(i,j).parking.push(item);}
 function parkHeight(a,x,z){if(a?.depot){const g=nodeHeight('12630065059')??smoothGround(-800.15,-898.19),slope=clamp((smoothGround(-812,-860)-g)/38.19,-.025,.025);return g+slope*(z+898.19);}if(!a?.terminal)return terrain.at(x,z);const ax=-4027.38,az=556.29,bx=-4013.77,bz=579.45,t=clamp(((x-ax)*(bx-ax)+(z-az)*(bz-az))/((bx-ax)**2+(bz-az)**2),0,1);return aY*(1-t)+bY*t;}
 function filletAt(x,z){for(const t of nearby(x,z,12))for(const f of t.fillets)if(x>=f.bounds[0]&&x<=f.bounds[2]&&z>=f.bounds[1]&&z<=f.bounds[3]&&pointInPolygon(x,z,f.p))return f;return null;}
 function parkingAt(x,z){for(const t of nearby(x,z,0))for(const a of t.parking)if(x>=a.bounds[0]&&x<=a.bounds[2]&&z>=a.bounds[1]&&z<=a.bounds[3]&&pointInPolygon(x,z,a.p))return a;return null;}
 function pointMargin(a,x,z){let d=Infinity;for(let i=0;i<a.p.length;i++){const p=a.p[i],q=a.p[(i+1)%a.p.length],dx=q[0]-p[0],dz=q[1]-p[1],l=dx*dx+dz*dz,t=l?clamp(((x-p[0])*dx+(z-p[1])*dz)/l,0,1):0;d=Math.min(d,Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t));}return d;}
 // Merge POI nodes with their containing buildings, but never turn an entire apartment block into a shop.
 // Suppress duplicate shells with substantially identical footprint, keeping distinct building parts.
 const suppressed=new Set();for(const t of tiles.values()){for(const a of t.buildings){if(suppressed.has(a))continue;for(const q of nearby(a.cx,a.cz,45))for(const b of q.buildings){if(a===b||suppressed.has(b)||a.area>b.area||a.area===b.area&&a.id>b.id||a.area/b.area<.80||Math.hypot(a.cx-b.cx,a.cz-b.cz)>8)continue;
 if(Math.max(a.bounds[0],b.bounds[0])>=Math.min(a.bounds[2],b.bounds[2])||Math.max(a.bounds[1],b.bounds[1])>=Math.min(a.bounds[3],b.bounds[3]))continue;
 const overlaps=(u,v)=>u.pts.filter(([x,z])=>pointInPolygon(x,z,v.pts)||pointMargin({p:v.pts},x,z)<.40).length/u.pts.length;
 if(overlaps(a,b)>=.85&&overlaps(b,a)>=.85){const important=id=>typeof LANDMARKS!=='undefined'&&!!LANDMARKS[id];if(a.studioEdited&&b.studioEdited)continue;suppressed.add(a.studioEdited||!b.studioEdited&&important(a.id)&&!important(b.id)?b:a);}}}}
 if(suppressed.size){for(const t of tiles.values())t.buildings=t.buildings.filter(b=>!suppressed.has(b));for(let i=buildings.length-1;i>=0;i--)if(suppressed.has(buildings[i]))buildings.splice(i,1);}
 for(const b of buildings){b.shop=false;b.special=typeof LANDMARKS!=='undefined'?LANDMARKS[b.id]||null:null;}
 const rawById=new Map(data.buildings.map(b=>[b.id,b.tags]));
 for(const b of buildings){const tg=rawById.get(b.id)||{};const commercial=['commercial','retail','supermarket','kiosk'].includes(tg.building)||tg.shop||['fast_food','restaurant','cafe','pub','bar'].includes(tg.amenity);if(commercial){b.shop=true;b.business=tg.name||tg.brand|| (tg.amenity==='restaurant'?'Reštaurácia':tg.amenity==='cafe'?'Kaviareň':'Obchod');}b.rawTags=tg;}
 for(const poi of data.businesses||[]){const [x,z]=poi.p,tg=poi.tags;if(tg.amenity==='fuel')continue;let chosen=null,dd=16;for(const t of nearby(x,z,48))for(const b of t.buildings){if(b.rawTags.building==='garage'||b.area<12)continue;const inside=pointInPolygon(x,z,b.pts),v=inside?0:Math.hypot(b.cx-x,b.cz-z)+4;if(v<dd){chosen=b;dd=v;}}if(chosen){chosen.shop=true;chosen.businessAmenity=tg.amenity;chosen.business=/mcdonald/i.test(tg.name||tg.brand||'')?'MtBurger':tg.name||tg.brand||chosen.business||(tg.amenity==='restaurant'?'Reštaurácia':tg.amenity==='cafe'?'Kaviareň':tg.amenity==='fast_food'?'Bistro':'Obchod');}}
 for(const b of buildings){if(!b.shop)continue;if(/mcdonald/i.test(b.business||''))b.business='MtBurger';if(b.business==='MtBurger'){b.flat=true;b.levels=1;b.h=3.9;b.color=0x5b625b;b.roof=0x424a46;}}
 // Special OSM polygon tags and points. Hospitals may be a whole campus.
 const specials=data.specialAreas||[],poiSpecial=data.specialPOIs||[];
 const specialTags=new Map(specials.map(a=>[a.id,a.tags]));
 for(const b of buildings){const tg={...b.rawTags,...specialTags.get(b.id),...(b.businessAmenity&&b.business!=='MtBurger'&&b.levels<=2?{amenity:b.businessAmenity,name:b.business}:{})};if(typeof specialType==='function')b.special=b.special||specialType(tg);if(b.special)b.name=tg.name||b.name;}
 for(const poi of poiSpecial){if(poi.kind==='station'||typeof specialType!=='function')continue;const [x,z]=poi.p,tg=poi.tags;let best=null,dd=16;for(const t of nearby(x,z,38))for(const b of t.buildings){if(b.area<12||b.special==='fuelRoof')continue;const v=pointInPolygon(x,z,b.pts)?0:Math.hypot(x-b.cx,z-b.cz)+4;if(v<dd){best=b;dd=v;}}if(best){best.special=best.special||specialType(tg);best.name=tg.name||best.name;}}
 for(const a of specials.filter(a=>a.kind==='medical'&&a.tags.amenity==='hospital'&&!a.tags.building)){for(const b of buildings){if(b.area>80&&pointInPolygon(b.cx,b.cz,a.p)&&!b.special){b.special='hospital';b.name='Nemocnica';}}}
 for(const b of buildings){if(b.special==='fuelRoof')b.fuelCanopy=true;if(b.special==='hospital'||b.special==='clinic'||b.special==='pharmacy'){b.shop=false;b.flats=false;b.flat=true;b.color=0xe5e2d9;}if(['martinRail','vrutkyRail','railOther','martinBus','vrutkyShelter'].includes(b.special)){b.shop=false;b.flats=false;}}
 // Industry polygons from the locally extracted OSM source. Explicit residential/medical/retail tags win.
 function industryAt(x,z){return tiles.get(key(tileIndex(x),tileIndex(z)))?.land.find(a=>a.tags.landuse==='industrial'&&x>=a.bounds[0]&&x<=a.bounds[2]&&z>=a.bounds[1]&&z<=a.bounds[3]&&pointInPolygon(x,z,a.p))||null;}
 if(typeof industrialType==='function')for(const b of buildings){b.industryArea=industryAt(b.cx,b.cz)?.id||null;b.industryType=industrialType(b,!!b.industryArea);if(b.industryType)industryStyle(b);}
 function industryYard(t){
  if(typeof INDUSTRY_PROPS==='undefined')return [];
  if(t.industrySeed===runSeed&&t.industryProps)return t.industryProps;
  const out=[],areas=t.land.filter(a=>a.tags.landuse==='industrial'),local=nearby((t.i+.5)*OSM_TILE,(t.j+.5)*OSM_TILE,230),bs=local.flatMap(t=>t.buildings),roadsHere=local.flatMap(t=>t.roads),x0=t.i*OSM_TILE,z0=t.j*OSM_TILE;
  const rng=seededRandom(hash(key(t.i,t.j)+':industry')^runSeed);
  const clear=(x,z,r,area)=>x>x0+r+1&&x<x0+OSM_TILE-r-1&&z>z0+r+1&&z<z0+OSM_TILE-r-1&&industryAt(x,z)?.id===area.id&&pointMargin(area,x,z)>r+1&&
   !parkingAt(x,z)&&!filletAt(x,z)&&!plantForbidden(x,z,r+1,local)&&!local.some(q=>q.landLines.some(l=>['barrier','path'].includes(l.kind)&&segmentDistance(x,z,l)<r+1.6))&&
   !roadsHere.some(a=>segmentDistance(x,z,a)<a.width/2+r+3.0)&&!bs.some(b=>x>=b.bounds[0]-r-1&&x<=b.bounds[2]+r+1&&z>=b.bounds[1]-r-1&&z<=b.bounds[3]+r+1&&(pointInPolygon(x,z,b.pts)||pointMargin({p:b.pts},x,z)<r+1))&&
   !out.some(a=>Math.hypot(a.x-x,a.z-z)<a.r+r+1)&&!local.some(q=>q.stopAssets.some(a=>Math.hypot(a.x-x,a.z-z)<r+5)||q.fuel.some(a=>Math.hypot(a.x-x,a.z-z)<r+20));
  for(const area of areas){const anchors=bs.filter(b=>b.industryArea===area.id&&b.industryType&&b.area>35);
   for(const b of anchors){if(out.length>=22)break;
    const es=b.pts.map((a,i)=>{const c=b.pts[(i+1)%b.pts.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]);return {a,c,len};}).filter(e=>e.len>5);
    for(const e of es){if(out.length>=22||rng()>.72)continue;const ux=(e.c[0]-e.a[0])/e.len,uz=(e.c[1]-e.a[1])/e.len;
     for(let j=0;j<3;j++){if(out.length>=22)break;const choices=b.industryType==='logistics'?[0,1,2,3,9,10,11,18,19,21]:b.industryType==='technology'?[6,7,12,13,16,23,24,25,29]:b.industryType==='office'?[26,27,28,29]:[0,1,2,3,4,5,6,7,8,9,12,14,15,16,17,18,20,21,22,25];const [kind,r]=INDUSTRY_PROPS[choices[Math.floor(rng()*choices.length)]],u=e.len*(.12+rng()*.76),offset=r+2.6+rng()*2.5,x=e.a[0]+u*ux+uz*b.winding*offset,z=e.a[1]+u*uz-ux*b.winding*offset;
      if(!clear(x,z,r,area))continue;const h=groundMeshHeight(x,z),edges=[[-r,0],[r,0],[0,r],[0,-r]].map(([dx,dz])=>groundMeshHeight(x+dx,z+dz));if(Math.max(...edges,h)-Math.min(...edges,h)>.65)continue;
      out.push({kind,r,x,z,angle:Math.atan2(uz,ux)+(kind.startsWith('container')?Math.PI/2:0),color:Math.floor(rng()*4),area:area.id,y:h});
     }
    }
   }
  }
  t.industryProps=out;t.industrySeed=runSeed;return out;
 }
 const roofStations=buildings.filter(b=>b.rawTags.building==='roof'&&(b.rawTags.amenity==='fuel'||b.special==='fuelRoof'||(data.businesses||[]).some(p=>p.tags.amenity==='fuel'&&Math.hypot(b.cx-p.p[0],b.cz-p.p[1])<24)));
 for(const poi of [...(data.businesses||[]).filter(p=>p.tags.amenity==='fuel'),...(data.fuelAreas||[]).map(a=>({id:a.id,p:[a.p.reduce((v,q)=>v+q[0],0)/a.p.length,a.p.reduce((v,q)=>v+q[1],0)/a.p.length],tags:a.tags}))]){
  let [x,z]=poi.p;const roof=roofStations.find(b=>Math.hypot(b.cx-x,b.cz-z)<45);if(roof){x=roof.cx;z=roof.cz;roof.fuelCanopy=true;}
  if(fuelStations.some(p=>Math.hypot(p.x-x,p.z-z)<35))continue;
  const r=nearest(x,z,80),heading=r?Math.atan2(-r.tx,-r.tz):0,w=roof?Math.max(7,Math.min(24,Math.sqrt(roof.area)*1.5)):14,d=roof?Math.max(5,Math.min(12,roof.area/w)):9;
  // POI on a shop building: locate canopy nearer its forecourt instead.
  if(!roof){const b=nearby(x,z,35).flatMap(t=>t.buildings).find(b=>pointInPolygon(x,z,b.pts));if(b&&r){const dx=r.x-x,dz=r.z-z,len=Math.hypot(dx,dz)||1,move=Math.min(13,Math.max(0,len-r.road.width/2-5));x+=dx/len*move;z+=dz/len*move;}if(r&&Math.hypot(x-r.x,z-r.z)<r.road.width/2+5){const off=(r.offset>=0?1:-1)*(r.road.width/2+7);x=r.x+r.rx*off;z=r.z+r.rz*off;}}
  const f=roof&&typeof footprintFrame==='function'?footprintFrame(roof):null;const station={x,z,yaw:f?f.yaw:heading,name:fuelName(poi.tags),w:f?f.w:w,d:f?f.d:d};fuelStations.push(station);tile(tileIndex(x),tileIndex(z)).fuel.push(station);
 }
 function nearest(x,z,maxDistance=95,preferY=null){
  let best=null,dd=maxDistance*maxDistance;
  for(const r of roadCandidates(x,z,maxDistance)){
   let u=clamp(((x-r.ax)*r.dx+(z-r.az)*r.dz)/r.len,0,1),qx=r.ax+r.dx*r.len*u,qz=r.az+r.dz*r.len*u,d=(x-qx)**2+(z-qz)**2;
   const ry=roadY(r,r.len*u),rank=d+(preferY===null?0:Math.min(100,(ry-preferY)**2*2));if(rank<dd){dd=rank;const offset=(x-qx)*(-r.dz)+(z-qz)*r.dx;best={x:qx,z:qz,tx:r.dx,tz:r.dz,rx:-r.dz,rz:r.dx,offset,d,road:r,u,s:0,y:ry};}
  }
  return best;
 }
 // Use mapped control nodes and approach directions. Signal phases are simulated, not the actual controller plan.
 const controls=[],signalGroups=[];
 for(const raw of data.trafficSigns||[]){const tg=raw.tags,kind=tg.highway==='traffic_signals'?'signal':tg.highway==='stop'?'stop':tg.highway==='give_way'?'yield':['priority','endpriority','speed','crosswalk','lanes','noentry','prohibited','buslane','parking','oneway','warning','roadworks','narrow','children','cycleway','roundabout','noovertaking','endlimit'].includes(tg['studio:sign'])?tg['studio:sign']:null;if(!kind)continue;
  const [x,z]=raw.p,bindings=kind==='signal'?signalLaneBindings(tg):[],controller=data.signalPrograms?.[tg['studio:controller']],manual=kind==='signal'&&(bindings.length||controller||tg['studio:kind']||tg['studio:mount']||tg['studio:countdown']||tg['studio:arrow']!==undefined);
  if(manual){
   const selected=[];for(const b of bindings){const list=ways.get(b.way);if(!list?.length)continue;const d=b.s*list[0].wayLength,r=list.find(q=>d>=q.wayD-.001&&d<=q.wayD+q.len+.001)||list.at(-1),dir=laneDirection(r,b.lane);if(!dir)continue;selected.push({r,l:clamp(d-r.wayD,0,r.len),dir,lane:b.lane});}
   if(!selected.length&&bindings.length)continue;if(!selected.length){const n=nearest(x,z,70);if(!n)continue;const dir=tg.direction==='backward'?-1:n.road.one&&n.road.reverse?-1:1;selected.push({r:n.road,l:n.u*n.road.len,dir,lane:null});}
   const group={id:tg['studio:controller']||tg['studio:group']||raw.id,fx:selected[0].r.dx,fz:selected[0].r.dz};const program=controller||defaultSignalProgram(),signalGroup=tg['studio:signalGroup']|| (tg['studio:phase']==='1'?'B':'A');
   for(const [i,a] of selected.entries()){const {r,l,dir,lane}=a,fx=r.dx*dir,fz=r.dz*dir,c={id:raw.id+':manual:'+i,rawId:raw.id,kind:'signal',x:r.ax+r.dx*l,z:r.az+r.dz*l,fx,fz,dir,road:r,width:r.width,signX:i===0?x:null,signZ:i===0?z:null,axis:0,group,program,signalGroup,laneIndex:lane,manualHead:true,headKind:tg['studio:kind']||'vehicle',pedOnly:tg['studio:kind']==='pedestrian'||tg['studio:kind']==='cycle',mount:tg['studio:mount']||'roadside',height:Math.max(1.5,Math.min(8,Number(tg['studio:height'])||3.27)),arrow:tg['studio:arrow']||'',countdown:tg['studio:countdown']||'none',yaw:tg['studio:yaw']!==undefined?Number(tg['studio:yaw']):null};controls.push(c);tile(tileIndex(c.x),tileIndex(c.z)).controls.push(c);}
   continue;
  }
  const n=nearest(x,z,raw.studioEdited?70:12);if(!n)continue;const dirTag=tg['traffic_signals:direction']||tg.direction;
  let candidates=ends.get(raw.id)||[];let dirs=dirTag==='forward'?[1]:dirTag==='backward'?[-1]:n.road.one?[n.road.reverse?-1:1]:[1,-1];
  if(!raw.studioEdited&&kind!=='signal'&&!dirTag&&!n.road.one){const along=(x-n.road.ax)*n.road.dx+(z-n.road.az)*n.road.dz,wd=n.road.wayD+along;let f=Infinity,b=Infinity;for(const t of nearby(x,z,60))for(const r of t.roads){if(r.way!==n.road.way)continue;for(const [flag,d] of [[r.joinA,r.wayD],[r.joinB,r.wayD+r.len]])if(flag){const q=d-wd;if(q>1.0)f=Math.min(f,q);if(q< -1.0)b=Math.min(b,-q);}}dirs=f<40&&f+4<b?[1]:b<40&&b+4<f?[-1]:[];}

  const approaches=kind==='signal'&&!dirTag&&candidates.length>2?candidates.map(([r,side])=>({dir:side==='B'?1:-1,r})):dirs.map(dir=>({dir,r:null}));
  for(const approach of approaches){const dir=approach.dir;let chosen=approach.r||candidates.filter(([r,side])=>(dir===1?side==='B':side==='A')&&(!r.one||dir===(r.reverse?-1:1))).sort((a,b)=>roadRank(b[0])-roadRank(a[0]))[0]?.[0]||n.road;if(chosen.one&&dir!==(chosen.reverse?-1:1))continue;
   const along=clamp((x-chosen.ax)*chosen.dx+(z-chosen.az)*chosen.dz,0,chosen.len),fx=chosen.dx*dir,fz=chosen.dz*dir;
   // For signals mapped at the actual crossing, shift the stop line back onto its approach.
   const setback=(dir===1?chosen.joinB&&along>chosen.len-2:chosen.joinA&&along<2)?Math.min(5,chosen.width*.6):.8;
   const xx=(raw.studioEdited?n.x:x)-fx*setback,zz=(raw.studioEdited?n.z:z)-fz*setback,side=chosen.width/2+.63;
   const c={id:raw.id+':'+dir+':'+chosen.way,rawId:raw.id,kind,x:xx,z:zz,fx,fz,dir,road:chosen,signX:null,signZ:null,width:chosen.width,axis:0,group:null,laneTags:kind==='speed'?[tg.maxspeed||'50']:kind==='lanes'?(tg['studio:laneSign']||'through').split('|'):undefined};
   // A post must clear the union of ALL road surfaces at this elevation, not only its own road.
   for(const setback0 of [0,2,4,7,10,14,18,24]){for(const extra of [0,.45,1.1,2.1,3.8,5.5]){const px=xx-fx*setback0-fz*(side+extra),pz=zz-fz*setback0+fx*(side+extra);if(drivableAt(px,pz,roadY(chosen,along)+.27)<-.28&&!nearby(px,pz,30).some(t=>t.buildings.some(b=>pointInPolygon(px,pz,b.pts)))){c.signX=px;c.signZ=pz;break;}}if(c.signX!==null)break;}
   if(raw.studioEdited&&dirTag&&(tg['studio:exact']==='yes'||drivableAt(x,z,roadY(chosen,along)+.27)<-.28)){c.signX=x;c.signZ=z;}if(c.signX===null&&kind!=='signal')continue;
   if(kind==='signal'){let g=signalGroups.find(g=>tg['studio:group']?g.manual===tg['studio:group']:!g.manual&&Math.hypot(g.x-x,g.z-z)<48);if(!g){g={x,z,fx,fz,id:raw.id,manual:tg['studio:group']||'',rank:roadRank(chosen)};signalGroups.push(g);}else if(roadRank(chosen)>g.rank){g.fx=fx;g.fz=fz;g.rank=roadRank(chosen);}c.group=g;c.manualAxis=tg['studio:phase']==='0'?0:tg['studio:phase']==='1'?1:null;}
   if(!controls.some(a=>a.kind===kind&&Math.hypot(a.x-xx,a.z-zz)<2&&a.fx*fx+a.fz*fz>.94)){controls.push(c);tile(tileIndex(xx),tileIndex(zz)).controls.push(c);}
  }
 }
 // Fill missing roundabout entrance signs from the connected, directed graph, not proximity alone.
 function generatedControl(r,dir,l,kind,tags=null,approachDistance=null){const x=r.ax+r.dx*l,z=r.az+r.dz*l,fx=r.dx*dir,fz=r.dz*dir;if(controls.some(c=>c.kind===kind&&Math.hypot(c.x-x,c.z-z)<18&&c.fx*fx+c.fz*fz>.90))return;
 const c={id:'generated:'+kind+':'+r.way+':'+Math.round(r.wayD+l)+':'+dir,kind,x,z,fx,fz,dir,road:r,width:r.width,signX:null,signZ:null,laneTags:tags,approachDistance};for(const e of [0,.5,1.3,2.6,4]){const off=roadO(r,l,dir*(r.width/2+.8+e))*dir,px=x-fz*off,pz=z+fx*off;if(drivableAt(px,pz,roadY(r,l)+.27)<-.3&&!nearby(px,pz,30).some(t=>t.buildings.some(b=>pointInPolygon(px,pz,b.pts)))){c.signX=px;c.signZ=pz;break;}}if(c.signX!==null){controls.push(c);tile(tileIndex(x),tileIndex(z)).controls.push(c);return c;}return null;}
 for(const rows of ends.values()){if(rows.length<3)continue;const circle=rows.some(([r])=>r.roundabout),maxRank=Math.max(...rows.map(([r])=>roadRank(r)));for(const [r,side] of rows){const dir=side==='B'?1:-1;if(r.one&&dir!==(r.reverse?-1:1))continue;const l=dir===1?Math.max(0,r.len-4):Math.min(r.len,4);
 if(circle&&!r.roundabout)generatedControl(r,dir,l,'yield');else if(!circle&&maxRank>=3&&roadRank(r)<maxRank&&!rows.some(([q])=>q.level!==r.level||q.bridge)&&!controls.some(c=>['signal','stop','yield'].includes(c.kind)&&Math.hypot(c.x-(side==='A'?r.ax:r.bx),c.z-(side==='A'?r.az:r.bz))<22&&c.fx*r.dx*dir+c.fz*r.dz*dir>.7))generatedControl(r,dir,l,'yield');else if(!circle&&maxRank>=3&&roadRank(r)===maxRank&&rows.some(([q])=>roadRank(q)<maxRank)&&!controls.some(c=>c.kind==='signal'&&Math.hypot(c.x-r.ax,c.z-r.az)<28))generatedControl(r,dir,l,'priority');
 if(!circle&&roadRank(r)>=3&&rows.some(([q])=>q!==r&&q.level===r.level&&roadRank(q)<3)&&!rows.some(([q])=>q!==r&&roadRank(q)>=3&&q.one===r.one&&(r.dx*q.dx+r.dz*q.dz)**2>.75)&&!controls.some(c=>c.kind==='signal'&&Math.hypot(c.x-r.ax,c.z-r.az)<30))generatedControl(r,dir,l,'endpriority');
 const tags=dir===1?r.turnF:r.turnB;if(tags.length>1&&tags.some(Boolean)){const boundary=r.wayD+(dir===1?r.len:0),rows=ways.get(r.way),min=rows[0].wayD,max=rows.at(-1).wayD+rows.at(-1).len;let target=clamp(boundary-dir*42,min,max),q=rows.find(a=>target>=a.wayD-.001&&target<=a.wayD+a.len+.001)||r,dist=Math.abs(boundary-target);if(dist>=18)generatedControl(q,dir,clamp(target-q.wayD,0,q.len),'lanes',tags,dist);else{const k=dir===1?rows[0].idA:rows.at(-1).idB,prev=(ends.get(k)||[]).filter(([a])=>a.way!==r.way&&a.level===r.level).map(([a,side])=>({a,d:side==='B'?1:-1})).filter(({a,d})=>(a.dx*r.dx+a.dz*r.dz)*dir*d>.85&&(!a.one||d===(a.reverse?-1:1))).sort((a,b)=>b.a.len-a.a.len)[0];if(prev){const list=ways.get(prev.a.way),end=prev.a.wayD+(prev.d===1?prev.a.len:0),t=clamp(end-prev.d*(42-dist),list[0].wayD,list.at(-1).wayD+list.at(-1).len),seg=list.find(a=>t>=a.wayD-.001&&t<=a.wayD+a.len+.001);if(seg&&dist+Math.abs(t-end)>=18)generatedControl(seg,prev.d,clamp(t-seg.wayD,0,seg.len),'lanes',tags,dist+Math.abs(t-end));}}}}}
 // Static, informational signs along actually mapped approaches.
 for(const t of tiles.values())for(const c of t.crossings){if(c.tags['crossing:markings']==='no'||c.tags.crossing==='unmarked')continue;const p=nearest(...c.p,9);if(!p)continue;for(const dir of p.road.one?[p.road.reverse?-1:1]:[-1,1])generatedControl(p.road,dir,clamp(p.u*p.road.len-dir*5,0,p.road.len),'crosswalk');}
 for(const rows of ways.values()){const r=rows[0];if(!r.maxspeed||!/^\d+$/.test(r.maxspeed)||!MAJOR.has(r.hw)||rows.reduce((n,q)=>n+q.len,0)<65)continue;for(const dir of r.one?[r.reverse?-1:1]:[-1,1]){const q=dir===1?r:rows.at(-1),node=dir===1?q.idA:q.idB;const prior=(ends.get(node)||[]).filter(([a])=>a!==q&&a.level===q.level&&roadRank(a)>=roadRank(q)-1);if(prior.some(([a])=>a.maxspeed===r.maxspeed))continue;generatedControl(q,dir,dir===1?Math.min(q.len,4):Math.max(0,q.len-4),'speed',[r.maxspeed]);}}
 for(const rr of ways.values())for(const dir of rr[0].one?[rr[0].reverse?-1:1]:[-1,1]){const r=dir===1?rr[0]:rr.at(-1);if(r.laneLayout?.some((a,i)=>a.busOnly&&laneDirection(r,i)===dir))generatedControl(r,dir,dir===1?Math.min(r.len,5):Math.max(0,r.len-5),'buslane');}
 const radars=[];const radarAnchor=stops.find(s=>s.id==='9387837895');if(radarAnchor){const n=nearest(...radarAnchor.p,15);if(n){const r=n.road,dir=r.one?(r.reverse?-1:1):(r.dz<0?1:-1),l=clamp(n.u*r.len,0,r.len),c=generatedControl(r,dir,l,'radar',['50']);if(c)radars.push({...c,limit:50});}}
 const railwayCrossings=[];
 for(const raw of data.railCrossings||[]){const n=nearest(...raw.p,12);if(!n||n.road.bridge||roadY(n.road,n.u*n.road.len)-terrain.at(n.x,n.z)>2||n.road.level!==0||['path','footway','cycleway','steps','pedestrian'].includes(n.road.hw))continue;const near=railwayCrossings.find(g=>Math.hypot(g.x-n.x,g.z-n.z)<17&&Math.abs(g.fx*n.tx+g.fz*n.tz)>.85);if(near){near.points.push([n.x,n.z]);near.barrier=near.barrier||!!raw.tags['crossing:barrier']&&raw.tags['crossing:barrier']!=='no';near.lights=near.lights||raw.tags['crossing:light']==='yes';continue;}railwayCrossings.push({id:raw.id,x:n.x,z:n.z,fx:n.tx,fz:n.tz,road:n.road,points:[[n.x,n.z]],barrier:!!raw.tags['crossing:barrier']&&raw.tags['crossing:barrier']!=='no',lights:raw.tags['crossing:light']==='yes'});}
 for(const a of railwayCrossings){const offsets=a.points.map(p=>(p[0]-a.x)*a.fx+(p[1]-a.z)*a.fz);a.min=Math.min(...offsets);a.max=Math.max(...offsets);
  for(const dir of [1,-1]){if(a.road.one&&dir!==(a.road.reverse?-1:1))continue;const offset=dir===1?a.min-4:a.max+4,fx=a.fx*dir,fz=a.fz*dir,x=a.x+a.fx*offset,z=a.z+a.fz*offset,side=a.road.width/2+.7;
   const c={id:'rail:'+a.id+':'+dir,kind:'rail',x,z,fx,fz,dir,road:a.road,width:a.road.width,group:null,crossing:a,signX:null,signZ:null};
   for(const extra of [0,.5,1.0,2,3.5]){const px=x-fz*(side+extra),pz=z+fx*(side+extra);if(drivableAt(px,pz)<-.28){c.signX=px;c.signZ=pz;break;}}
   controls.push(c);tile(tileIndex(x),tileIndex(z)).controls.push(c);
  }
 }
 let railController=null;function setRailController(fn){railController=fn;}
 function railState(a,time){if(railController)return railController(a,time);if(!a.lights&&!a.barrier)return 'open';const t=((time+Number(a.id)%89)%115+115)%115;return t<8?'warning':t<38?'closed':t<43?'opening':'open';}
 for(const c of controls)if(c.group)c.axis=c.manualAxis??(Math.abs(c.fx*c.group.fx+c.fz*c.group.fz)>.70?0:1);
 // One shared automatic pedestrian group per crossing, independent of streamed sectors.
 for(const raw of data.crossings||[]){if(raw.tags.crossing!=='traffic_signals')continue;const n=nearest(...raw.p,12);if(!n)continue;const candidates=controls.filter(c=>c.kind==='signal'&&!c.pedOnly&&c.signX!==null&&c.road.way===n.road.way&&Math.hypot(c.x-raw.p[0],c.z-raw.p[1])<35).sort((a,b)=>a.id.localeCompare(b.id));const source=candidates[0]||controls.filter(c=>c.kind==='signal'&&!c.pedOnly&&c.signX!==null&&Math.hypot(c.x-raw.p[0],c.z-raw.p[1])<20).sort((a,b)=>Math.hypot(a.x-raw.p[0],a.z-raw.p[1])-Math.hypot(b.x-raw.p[0],b.z-raw.p[1])||a.id.localeCompare(b.id))[0];const program=data.signalPrograms?.[raw.tags['studio:controller']];if(!source&&!program)continue;const sg=raw.tags['studio:signalGroup']||'P';for(const side of [-1,1]){const r=n.road,x=raw.p[0]-r.dz*side*(r.width/2+.85),z=raw.p[1]+r.dx*side*(r.width/2+.85),c={id:'ped:'+raw.id+':'+side,rawId:raw.id,kind:'signal',x,z,signX:x,signZ:z,road:r,width:r.width,fx:r.dz*side,fz:-r.dx*side,dir:1,manualHead:true,pedOnly:true,headKind:'pedestrian',height:2.12,group:source?.group||{id:raw.id,fx:r.dx,fz:r.dz},axis:source?.axis||0,program,signalGroup:sg,pedSource:source,countdown:'none'};controls.push(c);tile(tileIndex(x),tileIndex(z)).controls.push(c);}}
 // The editor reads this actual runtime inventory, not an approximate second generator.
 try{if(typeof PROJECT_DATA!=='undefined'&&typeof localStorage!=='undefined')localStorage.setItem('martin-sim-control-inventory-v1',JSON.stringify({revision:PROJECT_DATA.mapRevision||'published',rows:controls.filter(c=>c.signX!==null&&!c.manualHead||c.id.startsWith('ped:')).map(c=>({id:c.id,p:[c.signX,c.signZ],kind:c.kind,way:c.road.way,dir:c.dir,stop:[c.x,c.z],yaw:c.yaw??Math.atan2(-c.fx,-c.fz)*180/Math.PI,rawId:c.rawId||'',laneTags:c.laneTags||[]}))}));}catch(e){console.warn('Inventár značiek:',e)}
 // Apply saved generated-control overrides to both visual and operational controls.
 for(let i=controls.length-1;i>=0;i--){const c=controls[i],o=data.controlOverrides?.[c.id];if(o?.disabled){controls.splice(i,1);const t=tile(tileIndex(c.x),tileIndex(c.z));t.controls=t.controls.filter(v=>v!==c);const j=radars.findIndex(v=>v.id===c.id);if(j>=0)radars.splice(j,1);continue;}if(o?.p){[c.signX,c.signZ]=o.p;}if(Number.isFinite(o?.yaw))c.yaw=o.yaw;}
 function signalState(c,time){if(c.kind==='rail')return railState(c.crossing,time)==='open'?'green':'red';if(c.kind!=='signal')return null;return trafficSignalPhase(c,time).state;}
 function controlAhead(x,z,fx,fz,range=45,preferY=null,actor=null){let best=null;for(const t of nearby(x,z,range+10))for(const c of t.controls){if(!['signal','rail','yield','stop'].includes(c.kind)||c.pedOnly||c.headKind==='bus'&&!actor?.bus)continue;
 if(c.laneIndex!==null&&c.laneIndex!==undefined){const r=c.road;if(actor?.edge){const match=a=>a&&a.edge.way===r.way&&a.dir===c.dir&&lanePhysicalIndex(a.edge,a.dir,a.lane??0)===c.laneIndex;if(!match(actor)&&!match(actor.next))continue;}else{const n=nearest(x,z,15,preferY);if(!n||n.road.way!==r.way)continue;const rr=n.road,u=n.u*rr.len,off=(x-rr.ax)*-rr.dz+(z-rr.az)*rr.dx,center=roadO(rr,u,laneCenter(rr,c.dir,laneTravelIndex(rr,c.dir,c.laneIndex))),width=rr.laneLayout?sampleLane(rr.laneLayout[c.laneIndex],(rr.wayD+u)/rr.wayLength)[1]:rr.laneWidth;if(Math.abs(off-center)>width/2+.25)continue;}}
 if(c.fx*fx+c.fz*fz<.83)continue;const dx=c.x-x,dz=c.z-z,d=dx*fx+dz*fz,lat=fz*dx-fx*dz;if(d<-.45||d>range||(c.laneIndex==null&&(Math.abs(lat)>c.width/2+.7||!c.road.one&&c.road.lanes>1&&lat<-.25)))continue;if(preferY!==null&&Math.abs((c.surfaceY??=surfaceAt(c.x,c.z,null,c.road.way))-preferY)>2.1)continue;if(!best||d<best.distance)best={control:c,distance:d};}return best;}
 function updateSignals(time){for(const v of loaded.values()){for(const item of v.group.userData.signalDisplays||[]){const raw=trafficSignalPhase(item.c,time),phase=raw;for(const [k,m] of Object.entries(item.lamps)){const color=item.c.headKind==='bus'?0xf8f8ee:({red:0xff3129,amber:0xffc42c,green:0x39e66e}[k]);m.material.color.setHex(phase[k]?color:item.c.headKind==='bus'?0x343936:({red:0x552522,amber:0x554920,green:0x224b2e}[k]));if(item.hoods?.[k])item.hoods[k].material.color.setHex(phase[k]?color:0x262b29).multiplyScalar(phase[k]?.32:1);if(item.glows?.[k])item.glows[k].visible=phase[k]&&typeof localGlowEnabled!=='undefined'&&localGlowEnabled;}if(item.timer){const mode=item.c.countdown||'both',label=phase.seconds>0&&phase.state==='green'&&['green','both'].includes(mode)?'g'+phase.seconds:phase.seconds>0&&phase.state==='red'&&['red','both'].includes(mode)?'r'+phase.seconds:'';if(label!==item.last){item.last=label;const ctx=item.timer.cv.getContext('2d');ctx.fillStyle='#192322';ctx.fillRect(0,0,96,64);if(label){ctx.fillStyle=label[0]==='g'?'#39e66e':'#ff3129';if(phase.seconds>99){ctx.font='bold 43px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(phase.seconds),48,32);}else{const digits=['ab cdef'.replace(/ /g,''),'bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];const seg={a:[8,5,21,5],b:[27,10,5,19],c:[27,34,5,19],d:[8,54,21,5],e:[3,34,5,19],f:[3,10,5,19],g:[8,30,21,5]};for(const [i,d] of label.slice(1).padStart(2,'0').split('').entries())for(const k of digits[+d]){const v=seg[k];ctx.fillRect(15+i*39+v[0],v[1],v[2],v[3]);}}}item.timer.tex.needsUpdate=true;}}}for(const item of v.group.userData.railDisplays||[]){const state=railState(item.c.crossing,time),closed=state==='closed'||state==='opening';if(item.arm)item.arm.rotation.z=closed?0:-Math.PI/2;item.lamps.forEach((m,i)=>m.material.color.setHex(state!=='open'&&Math.floor(time*2.7)%2===i?0xff302a:0x502322));}}}
 function drivableAt(x,z,preferY=null){const park=parkingAt(x,z),fillet=filletAt(x,z);let margin=park&&(preferY===null||Math.abs(parkHeight(park,x,z)+.27-preferY)<2.2)?pointMargin(park,x,z):-Infinity;if(fillet&&(preferY===null||Math.abs(fillet.y+.27-preferY)<2.2))margin=Math.max(margin,pointMargin(fillet,x,z));for(const r of roadCandidates(x,z,8)){let l=clamp((x-r.ax)*r.dx+(z-r.az)*r.dz,0,r.len),qx=r.ax+r.dx*l,qz=r.az+r.dz*l;if(preferY!==null&&Math.abs(roadY(r,l)+.27-preferY)>2.2)continue;margin=Math.max(margin,roadHalf(r,l)-roadDistance(r,l,x,z));}return margin;}
 function obstacleAt(x,z,preferY=null){if(drivableAt(x,z,preferY)>-.35)return null;if(preferY!==null&&Math.abs(terrain.at(x,z)+.27-preferY)>2)return null;for(const t of nearby(x,z,5)){for(const b of t.buildings){if(b.fuelCanopy||x<b.bounds[0]||x>b.bounds[2]||z<b.bounds[1]||z>b.bounds[3])continue;if(pointInPolygon(x,z,b.pts))return 'budova';}for(const a of t.landLines){if(a.kind!=='barrier'||a.tags.barrier==='hedge')continue;const u=clamp((x-a.ax)*a.dx+(z-a.az)*a.dz,0,a.len);if(Math.hypot(x-a.ax-u*a.dx,z-a.az-u*a.dz)<.26)return 'plot';}for(const a of t.industryProps||[]){if(Math.hypot(x-a.x,z-a.z)<a.r*.7)return 'skladovaný materiál';}for(const a of t.plants||[]){if(a.kind!=='shrub'&&Math.hypot(x-a.x,z-a.z)<.29)return 'strom';}}return null;}
 function roadY(r,l){l=clamp(l,0,r.len);if(r.ay==null)return smoothGround(r.ax+r.dx*l,r.az+r.dz*l);const t=l/r.len;return r.ay+(r.by-r.ay)*t;}
 // All paved geometry and queries use the same cross-sectional surface. A bridge deck
 // stays planar across its width; on normal streets retain the DEM's lateral grade.
 function rawSurfaceBase(r,l,o=0){
  // The actual pavement triangles are sampled in two-metre slices. Interpolate the
  // same triangles at markings/tyres, even when DEM samples change across a lane.
  l=clamp(l,0,r.len);
  if(!r.surfaceSamples){const n=Math.max(1,Math.ceil(r.len/2)),samples=[];
   for(let i=0;i<=n;i++){const ll=r.len*i/n,half=roadHalf(r,ll),x=r.ax+r.dx*ll,z=r.az+r.dz*ll,cy=roadY(r,ll);
    const fade=Math.min(r.idA?clamp(ll/4,0,1):1,r.idB?clamp((r.len-ll)/4,0,1):1);
    const bank=r.bridge?0:(1-flatten(x,z))*fade*clamp((smoothGround(x-r.dz*half,z+r.dx*half)-smoothGround(x+r.dz*half,z-r.dx*half))/Math.max(.1,2*half),-.025,.025);
    samples.push({half,left:cy-bank*half,right:cy+bank*half});
   }r.surfaceSamples=samples;
  }
  o-=laneTransition(r,l).shift;const ss=r.surfaceSamples,n=ss.length-1,v=l/r.len*n,i=Math.min(n-1,Math.floor(v)),u=v-i,a=ss[i],b=ss[i+1];
  const edge=a.half*(1-u)+b.half*u,left=a.left*(1-u)+b.left*u,right=a.right*(1-u)+b.right*u,diag=-a.half*(1-u)+b.half*u,yd=a.left*(1-u)+b.right*u;
  if(o<=-edge||o>=edge)return left+(right-left)*(o+edge)/Math.max(.001,2*edge);
  if(o<=diag)return left+(yd-left)*(o+edge)/Math.max(.00001,diag+edge);
  return yd+(right-yd)*(o-diag)/Math.max(.00001,edge-diag);
 }
 // Blend a connected minor road to its major neighbour across the junction and approach.
 // Both rendering and wheel contact use this function.
 function surfaceBase(r,l,o=0){
  const x0=r.ax+r.dx*l-r.dz*o,z0=r.az+r.dz*l+r.dx*o;if(!r.bridge&&!r.underpass&&Math.hypot(x0+468,z0+1128)<67)return bypassH;
  const own=rawSurfaceBase(r,l,o),connected=connectedMajor.get(r.way);if(!connected?.size)return own;
  if(!r.surfaceConnections)r.surfaceConnections=nearby((r.ax+r.bx)/2,(r.az+r.bz)/2,r.len/2+34).flatMap(t=>t.roads).filter(q=>connected.has(q.way)&&q.level===r.level&&q.bridge===r.bridge);
  const x=r.ax+r.dx*l-r.dz*o,z=r.az+r.dz*l+r.dx*o;let best=null;
  for(const q of r.surfaceConnections){const u=clamp((x-q.ax)*q.dx+(z-q.az)*q.dz,0,q.len),qx=q.ax+q.dx*u,qz=q.az+q.dz*u,d=Math.hypot(x-qx,z-qz),off=(x-qx)*-q.dz+(z-qz)*q.dx,edge=roadDistance(q,u,x,z)-roadHalf(q,u);
   if(edge>9)continue;const score=edge-roadRank(q)*.4;if(!best||score<best.score)best={score,edge,h:rawSurfaceBase(q,u,off)};}
  if(!best)return own;const t=clamp(1-best.edge/9,0,1),blend=t*t*(3-2*t);
  return own+(best.h-own)*blend;
 }
 // Select from actual paved footprints, rather than selecting a centreline first and
 // falling back to terrain if that line happens to be a narrow side road.
 function surfaceAt(x,z,preferY=null,way=null){
  const apron=parkingAt(x,z);if(apron?.terminal||apron?.depot)return parkHeight(apron,x,z)+.27;
  let best=null,shoulder=null,wayBest=null;
  for(const r of roadCandidates(x,z)){
   const along=(x-r.ax)*r.dx+(z-r.az)*r.dz,l=clamp(along,0,r.len),qx=r.ax+r.dx*l,qz=r.az+r.dz*l,d=Math.hypot(x-qx,z-qz),off=(x-qx)*-r.dz+(z-qz)*r.dx,half=roadHalf(r,l),edge=roadDistance(r,l,x,z)-half;
   if(edge>3.1)continue;
   const cap=along<-.03||along>r.len+.03;if(cap&&!(along<0?r.idA:r.idB))continue;
   const h=surfaceBase(r,l,off)+.27,dh=preferY===null?0:Math.abs(h-preferY),levelPenalty=dh>1?6*(dh-1)**2:dh*.15;
   const score=d*d/(half*half)+levelPenalty-roadRank(r)*1.25+(cap?.28:0);
   if(edge<=.06){const v={h,score,r};if(!best||score<best.score)best=v;if(way===r.way&&(!wayBest||score<wayBest.score))wayBest=v;}
   else{const score2=edge+levelPenalty;const walk=off<0?r.sidewalkL:r.sidewalkR;if(!shoulder||score2<shoulder.score)shoulder={h:h+(walk?.15:0),edge,walk,score:score2};}
  }
  if(wayBest)return wayBest.h;
  if(best)return best.h;
  const f=filletAt(x,z);if(apron)return parkHeight(apron,x,z)+.255;if(f)return f.y+.27;
  if(shoulder&&shoulder.edge<=(shoulder.walk?1.67:.45))return shoulder.h;
  const ground=groundMeshHeight(x,z);
  if(shoulder){const u=clamp((shoulder.edge-(shoulder.walk?1.65:.45))/1.4,0,1);return shoulder.h+(ground-shoulder.h)*u*u*(3-2*u);}
  return ground+.05;
 }
 function heightAt(x,z,preferY=null){return surfaceAt(x,z,preferY);}

 // Physical platforms are paired to their stop_position by route relation, not nearest road.
 const used=[],linesByStop=new Map(),linesByName=new Map(),byId=new Map(stops.map(st=>[(st.type==='way'?'w':'n')+st.id,st]));
 const pairs=new Map(),pairedStops=new Set(),busMembers=new Set(),stopId=st=>(st.type==='way'?'w':'n')+st.id;
 for(const rel of data.routes){if(rel.tags.route!=='bus'||!rel.tags.ref)continue;let last=null;
  for(const m of rel.members){const k=m.type+m.ref,st=byId.get(k);if(!st)continue;
   if(!m.role.startsWith('stop')&&!m.role.startsWith('platform'))continue;
   busMembers.add(k);for(const [map,id] of [[linesByStop,k],[linesByName,stopKey(st.tags.name)]]){if(!map.has(id))map.set(id,new Set());map.get(id).add(rel.tags.ref);}
   if(m.role.startsWith('stop'))last=st;
   else if(last&&Math.hypot(last.p[0]-st.p[0],last.p[1]-st.p[1])<80){if(!pairs.has(k))pairs.set(k,last);pairedStops.add(stopId(last));last=null;}
  }
 }
 function anchorRoad(st,platform){
  const n=nearest(...st.p,38);if(!n)return null;
  let best=n,rank=Infinity;
  // mapped stop node belongs to a specific road; prefer it over an unrelated side street.
  for(const t of nearby(...st.p,42))for(const r of t.roads){const l=clamp((st.p[0]-r.ax)*r.dx+(st.p[1]-r.az)*r.dz,0,r.len),x=r.ax+r.dx*l,z=r.az+r.dz*l,d=(x-st.p[0])**2+(z-st.p[1])**2;
   if(d>20*20)continue;const exact=r.idA===st.id||r.idB===st.id,rank0=d+(exact?-400:0)+(r.hw==='service'&&!exact?9:0);
   if(rank0<rank){rank=rank0;best={x,z,u:l/r.len,tx:r.dx,tz:r.dz,rx:-r.dz,rz:r.dx,offset:(st.p[0]-x)*(-r.dz)+(st.p[1]-z)*r.dx,d,road:r,y:roadY(r,l)};}
  }return best;
 }
 const candidates=stops.filter(st=>st.tags.name&&(busMembers.has(stopId(st))||st.tags.bus==='yes'||st.tags.highway==='bus_stop'&&st.tags.bus!=='no')).sort((a,b)=>(a.tags.public_transport==='stop_position')-(b.tags.public_transport==='stop_position'));
 for(const st of candidates){const id=stopId(st),centered=st.tags.public_transport==='stop_position',anchor=pairs.get(id);
   if(centered&&pairedStops.has(id))continue;
   if(st.tags.bus==='no'&&!anchor)continue;
   const n=anchor&&!st.studioEdited?anchorRoad(anchor,st):nearest(...st.p,38);if(!n)continue;const r=n.road;
   const offset=(st.p[0]-n.x)*n.rx+(st.p[1]-n.z)*n.rz,side=Math.abs(offset)>.15?Math.sign(offset):r.reverse?-1:1;
   const half=Math.abs(roadO(r,n.u*r.len,side*r.width/2)),o=side*(half+1.25),x=st.studioEdited&&Math.abs(offset)>half-.4?st.p[0]:n.x+n.rx*o,z=st.studioEdited&&Math.abs(offset)>half-.4?st.p[1]:n.z+n.rz*o,name=anchor?.tags.name||st.tags.name,norm=stopKey(name);
   if(used.some(v=>v.norm===norm&&Math.hypot(v.x-x,v.z-z)<9))continue;
   // An unmatched stop_position beside a same-name platform represents the same physical stop.
   if(centered&&used.some(v=>v.norm===norm&&Math.hypot(v.x-st.p[0],v.z-st.p[1])<20))continue;
   const lines=[...(linesByStop.get(id)||linesByName.get(norm)||[])].sort((a,b)=>a.localeCompare(b,'sk',{numeric:true}));
   const y=surfaceBase(r,n.u*r.len,side*(half+1.25))+((side>0?r.sidewalkR:r.sidewalkL)?.425:.28);const layout={x,z,y,ux:n.tx,uz:n.tz,s:side,n,design:stopDesign(st,lines),name,norm,st:{...st,tags:{...st.tags,name}},anchorId:anchor?.id||st.id};used.push(layout);tile(tileIndex(x),tileIndex(z)).stopAssets.push(layout);
 }
 // Land-use attractiveness: mapped destinations and stop names, with a small local density term.
 const magnets=[];
 const magnet=(p,w,r)=>{if(p&&p.length===2&&Number.isFinite(p[0]))magnets.push({p,w,r});};
 for(const a of data.specialPOIs||[]){const tg=a.tags||{};if(a.kind==='station')magnet(a.p,3,200);else if(a.kind==='medical')magnet(a.p,tg.amenity==='hospital'?2.2:1.55,145);}
 for(const a of data.businesses||[]){const tg=a.tags||{};if(tg.shop||tg.amenity==='marketplace')magnet(a.p,['mall','supermarket','department_store'].includes(tg.shop)?2:1.4,125);}
 for(const b of buildings){const tg=b.rawTags||{},type=tg.amenity||tg.building;if(['school','kindergarten','university','college'].includes(type))magnet([b.cx,b.cz],1.8,150);else if(['church','place_of_worship','chapel'].includes(type))magnet([b.cx,b.cz],1.25,100);else if(b.flats)magnet([b.cx,b.cz],1.5,110);else if(['retail','supermarket','commercial'].includes(type))magnet([b.cx,b.cz],b.area>1000?2:1.45,130);}
 const demandCache=new Map();
 function passengerWeight(st){
  if(!st)return 1;const name=st.name||st.tags?.name||'',p=st.p||[st.x,st.z],id=String(st.id||st.anchorId||name)+'@'+name;if(demandCache.has(id))return demandCache.get(id);
  const k=stopKey(name);let w=/bystricka|klacany|lipovec|tomcany|strane|lazky/.test(k)?.55:1;
  if(/zel stanica|autobusova stanica|zeleznicna stanica/.test(k))w=3;else if(/centrum|hotel turiec|hlavna posta|divadlo/.test(k))w=Math.max(w,2.5);else if(/nemocnica|poliklinika/.test(k))w=Math.max(w,2.2);else if(/obch|tesco|kaufland|campo|galeria/.test(k))w=Math.max(w,2);else if(/skola|gymnazium|ucebn/.test(k))w=Math.max(w,1.8);else if(/sidlisko|ladoven|sever/.test(k))w=Math.max(w,1.5);else if(/kostol/.test(k))w=Math.max(w,1.2);
  if(Number.isFinite(p[0])){for(const m of magnets){const d=Math.hypot(p[0]-m.p[0],p[1]-m.p[1]);if(d<m.r)w=Math.max(w,1+(m.w-1)*(1-d/m.r*.65));}}
  demandCache.set(id,w);return w;
 }
 for(const a of used)a.demandWeight=passengerWeight({id:a.anchorId,name:a.name,p:[a.x,a.z]});
 const stopTargetCache=new WeakMap();
 function stopTarget(st,p){if(stopTargetCache.has(st))return stopTargetCache.get(st);let best=null,dd=Infinity;
  for(const a of used){if(a.anchorId!==st.id&&a.norm!==stopKey(st.name))continue;const d=Math.hypot(a.n.x-p.x,a.n.z-p.z),lateral=(a.x-p.x)*p.rx+(a.z-p.z)*p.rz;if(d>45)continue;const rank=d+(lateral<0?35:0)+(a.anchorId===st.id?-12:0);if(rank<dd){best=a;dd=rank;}}
  const t=best?{x:best.n.x,z:best.n.z,ux:best.ux,uz:best.uz,rx:best.n.rx*best.s,rz:best.n.rz*best.s,half:Math.abs(roadO(best.n.road,best.n.u*best.n.road.len,best.s*best.n.road.width/2)),layout:best}: {x:p.x,z:p.z,ux:p.tx,uz:p.tz,rx:p.rx,rz:p.rz,half:p.profile.width/2};
  // Keep the physical platform as primary. A shared, opposite-side marker can also accept a bus on its route's curb.
  if(best&&(best.x-p.x)*p.rx+(best.z-p.z)*p.rz<-.5)t.alternative={...t,rx:p.rx,rz:p.rz};
  stopTargetCache.set(st,t);return t;}
 function serviceMetrics(st,p,door,center){const a=stopTarget(st,p);
  const terminal=stopKey(st.name)==='bystricka lazky'&&[door,center].some(v=>v&&parkingAt(v.x,v.z)?.terminal);
  const evaluate=t=>{const dx=door.x-t.x,dz=door.z-t.z,along=Math.abs(dx*t.ux+dz*t.uz),side=dx*t.rx+dz*t.rz,gap=t.half-side;
   return {ok:terminal||along<=12.5&&side>=Math.max(.10,t.half-3.1)&&gap>=-1.6,terminal,along,gap,quality:terminal?100:clamp(100-Math.max(0,along-4)*2.1-Math.max(0,Math.abs(gap-.4)-.85)*18,20,100)};};
  const main=evaluate(a);if(!a.alternative||main.ok)return main;const other=evaluate(a.alternative);return other.ok||other.quality>main.quality?other:main;}
 function stationNear(x,z,range=450){let best=null,dd=range*range;for(const t of nearby(x,z,range))for(let a of t.stopAssets){const d=(a.x-x)**2+(a.z-z)**2;if(d<dd){dd=d;best={id:a.st.id,name:a.name,distance:Math.sqrt(d),x:a.x,z:a.z,weight:a.demandWeight};}}return best;}
 function spawn(name){
  const manual=(data.spawns||[]).find(a=>'studio:'+a.id===name);if(manual){const [x,z]=manual.p;return {x,z,yaw:(Number(manual.tags.yaw)||0)*Math.PI/180,stop:manual.tags.name||'Editor',road:'Editor'};}

  let st=data.stops.find(s=>stopKey(s.tags.name)===stopKey(name))||data.stops.find(s=>(s.tags.name||'').toLowerCase().includes(name.toLowerCase()));
  const desired=st?.p||[0,0];
  let p=nearest(desired[0],desired[1],280);if(!p)throw new Error('Štartovací cestný úsek sa nenašiel.');
  const r=p.road,direction=r.reverse?-1:1, u=clamp(p.u,.15,.85);
  let cx=r.ax+r.dx*r.len*u,cz=r.az+r.dz*r.len*u;
  let side=laneCenter(r,direction);
  return {x:cx-r.dz*side,z:cz+r.dx*side,yaw:Math.atan2(r.dx*direction,-r.dz*direction),stop:st?.tags.name||'Martin',road:r.name};
 }
 const turfMat=new THREE.MeshLambertMaterial({color:0xffffff,map:makeGrassTexture(),vertexColors:true,side:THREE.DoubleSide});turfMat.userData.shared=true;
 const distantMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});distantMat.userData.shared=true;
 const farX=Math.floor(TERRAIN_DATA.x0/OSM_TILE)*OSM_TILE,farZ=Math.floor(TERRAIN_DATA.z0/OSM_TILE)*OSM_TILE,farW=Math.ceil((TERRAIN_DATA.x0+TERRAIN_DATA.dx*(TERRAIN_DATA.width-1)-farX)/OSM_TILE)*OSM_TILE,farH=Math.ceil((TERRAIN_DATA.z0+TERRAIN_DATA.dz*(TERRAIN_DATA.height-1)-farZ)/OSM_TILE)*OSM_TILE;
 const farGround=terrainMesh(terrain,farX,farZ,farW,farH,OSM_TILE/2,distantMat,2,true);scene.add(farGround);const farCells=new Map(),fp=farGround.geometry.attributes.position,fi=farGround.geometry.index.array;
 for(let i=0;i<fi.length;i+=3){const a=fi[i],b=fi[i+1],c=fi[i+2],k=key(tileIndex((fp.getX(a)+fp.getX(b)+fp.getX(c))/3),tileIndex((fp.getZ(a)+fp.getZ(b)+fp.getZ(c))/3));if(!farCells.has(k))farCells.set(k,[]);farCells.get(k).push(a,b,c);}
 function clipFarGround(){let n=0;for(const [k,v] of farCells)if(!loaded.has(k))for(const i of v)fi[n++]=i;farGround.geometry.index.needsUpdate=true;farGround.geometry.setDrawRange(0,n);}
 // The ground is shaped once, against the union of ordinary road footprints.
 // Roads take precedence over their neighbour's earthworks; bridge spans retain free space below.
 // The ground follows the road foundation, with a continuous sloping verge.
 // Keep the 4 m terrain lattice identical on tile boundaries. True bridges remain free.
 function groundFor(t){
  if(t.groundShape)return t.groundShape;
  const near=nearby((t.i+.5)*OSM_TILE,(t.j+.5)*OSM_TILE,OSM_TILE/2+55),rs=[...new Set(near.flatMap(q=>q.roads))],ps=[...new Set(near.flatMap(q=>q.parking))],fs=[...new Set(near.flatMap(q=>q.fillets))];
  const local=new Map(),cell=20;for(const r of rs){const m=r.width/2+33;for(let i=Math.floor((Math.min(r.ax,r.bx)-m)/cell);i<=Math.floor((Math.max(r.ax,r.bx)+m)/cell);i++)for(let j=Math.floor((Math.min(r.az,r.bz)-m)/cell);j<=Math.floor((Math.max(r.az,r.bz)+m)/cell);j++){const k=i+','+j;if(!local.has(k))local.set(k,[]);local.get(k).push(r);}}
  const waterLocal=new Map(),waterPolys=[...new Set(near.flatMap(q=>q.land.filter(waterLand)))];for(const a of new Set(near.flatMap(q=>q.landLines.filter(a=>a.kind==='waterline')))){const m=waterWidth(a)/2+5;for(let i=Math.floor((Math.min(a.ax,a.bx)-m)/cell);i<=Math.floor((Math.max(a.ax,a.bx)+m)/cell);i++)for(let j=Math.floor((Math.min(a.az,a.bz)-m)/cell);j<=Math.floor((Math.max(a.az,a.bz)+m)/cell);j++){const k=i+','+j;if(!waterLocal.has(k))waterLocal.set(k,[]);waterLocal.get(k).push(a);}}
  const N=61,grid=new Float32Array(N*N);grid.fill(NaN);
  function compute(x,z){
   const raw0=terrain.at(x,z);let cut=0;for(const a of waterLocal.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[]){if(a.kind!=='waterline'||a.tags.tunnel==='yes')continue;const w=waterWidth(a),dist=segmentDistance(x,z,a),u=clamp((w/2+5-dist)/5,0,1);cut=Math.max(cut,(w>12?2.3:1.65)*u*u*(3-2*u));}
   // Keep the terrain below polygonal water surfaces too.
   for(const a of waterPolys)if(waterLand(a)&&x>=a.bounds[0]-4&&x<=a.bounds[2]+4&&z>=a.bounds[1]-4&&z<=a.bounds[3]+4){const d=pointInPolygon(x,z,a.p)?1:clamp(1-pointMargin(a,x,z)/4,0,1);cut=Math.max(cut,2.1*d);}
   const raw=raw0-cut;let paved=Infinity,weighted=0,weights=0,bridgeCeil=Infinity;
   for(const r of local.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[]){
    const l=clamp((x-r.ax)*r.dx+(z-r.az)*r.dz,0,r.len),qx=r.ax+r.dx*l,qz=r.az+r.dz*l,off=(x-qx)*-r.dz+(z-qz)*r.dx,d=Math.hypot(x-qx,z-qz),walk=(off<0?r.sidewalkL:r.sidewalkR)?1.65:0,edge=roadDistance(r,l,x,z)-roadHalf(r,l)-walk;
    if(edge>28)continue;
    const h=surfaceBase(r,l,clamp(off,-roadHalf(r,l),roadHalf(r,l)));
    if(r.bridge){if(edge<3.5)bridgeCeil=Math.min(bridgeCeil,h-.78);continue;}
    // 0.21 m clearance between grass lattice and asphalt gives a shallow continuous verge,
    // instead of the original 0.8 m trench and grey vertical blocks.
    const limit=h+.16;
    if(edge<=3.35){paved=Math.min(paved,limit);continue;}
    const range=clamp(7+Math.abs(limit-raw)*3,7,24),u=clamp(1-(edge-3.35)/range,0,1),blend=u*u*(3-2*u);
    if(blend>0){weighted+=(raw+(limit-raw)*blend)*blend;weights+=blend;}
   }
   for(const a of ps)if((a.terminal||a.depot)&&x>=a.bounds[0]-3.4&&x<=a.bounds[2]+3.4&&z>=a.bounds[1]-3.4&&z<=a.bounds[3]+3.4&&(pointInPolygon(x,z,a.p)||pointMargin(a,x,z)<3.4))paved=Math.min(paved,parkHeight(a,x,z)+.10);
   for(const f of fs)if(x>=f.bounds[0]-1&&x<=f.bounds[2]+1&&z>=f.bounds[1]-1&&z<=f.bounds[3]+1&&pointInPolygon(x,z,f.p))paved=Math.min(paved,f.y+.10);
   if(Number.isFinite(paved))return Math.min(paved,bridgeCeil);
   if(weights){let wish=weighted/weights;
    // Keep rivers and tracks at their natural level, with a smooth transition at the banks.
    if(wish>raw+.05){let protect=1;for(const tt of near)for(const a of tt.landLines)if(a.kind==='rail'||a.kind==='waterline'){const gap=segmentDistance(x,z,a)-(a.kind==='rail'?2:waterWidth(a)/2);if(gap<4)protect=Math.min(protect,clamp(gap/4,0,1));}wish=raw+(wish-raw)*protect;}
    return Math.min(wish,bridgeCeil);}
   return Math.min(raw,bridgeCeil);
  }
  return t.groundShape={at(x,z){const ix=(x-t.i*OSM_TILE)/4,iz=(z-t.j*OSM_TILE)/4,i=Math.round(ix),j=Math.round(iz);if(i>=0&&i<N&&j>=0&&j<N&&Math.abs(ix-i)<1e-6&&Math.abs(iz-j)<1e-6){const k=j*N+i;if(!Number.isFinite(grid[k]))grid[k]=compute(x,z);return grid[k];}return compute(x,z);}};
 }
 // Exact interpolation of the terrain triangles actually drawn by terrainMesh.
 function groundMeshHeight(x,z){
  const t=tiles.get(key(tileIndex(x),tileIndex(z)));if(!t)return terrain.at(x,z)-.10;
  const ix=Math.floor(x/4)*4,iz=Math.floor(z/4)*4,u=(x-ix)/4,v=(z-iz)/4,g=groundFor(t),a=g.at(ix,iz),b=g.at(ix+4,iz),c=g.at(ix,iz+4),d=g.at(ix+4,iz+4);
  return (u+v<=1?a*(1-u-v)+b*u+c*v:b*(1-v)+c*(1-u)+d*(u+v-1))-.1;
 }

 const busMarkCanvas=document.createElement('canvas');busMarkCanvas.width=256;busMarkCanvas.height=256;const bc=busMarkCanvas.getContext('2d');bc.fillStyle='#e7e9dc';bc.textAlign='center';bc.textBaseline='middle';bc.font='900 110px Arial';bc.save();bc.translate(128,128);bc.scale(.93,1.85);bc.fillText('BUS',0,0,244);bc.restore();const busMarkMat=new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(busMarkCanvas),transparent:false,alphaTest:.5,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});busMarkMat.map.colorSpace=THREE.SRGBColorSpace;busMarkMat.userData.shared=true;
 const roadMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 const landMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 const buildMat=typeof planarSurfaceMaterial==="function"?planarSurfaceMaterial("plaster",{vertexColors:true,side:THREE.DoubleSide}):new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 const asphaltMat=typeof planarSurfaceMaterial==="function"?planarSurfaceMaterial("asphalt",{vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}):roadMat;
 const liteMat=(m)=>{if(!m.map)return m;const v=new THREE.MeshLambertMaterial({map:m.map,vertexColors:true,side:THREE.DoubleSide,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits});v.userData.shared=true;return v;};
 const asphaltLite=liteMat(asphaltMat),buildLite=liteMat(buildMat);
 const nightWindowMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false,transparent:true,opacity:0,depthWrite:false});nightWindowMat.userData.shared=true;
 const detailMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 function batch(shift=()=>0){const positions=[],cols=[];function tri(a,b,c,color){const k=new THREE.Color(color);for(const v of [a,b,c]){positions.push(v[0],v[1]+shift(),v[2]);cols.push(k.r,k.g,k.b);}}function quad(a,b,c,d,co){tri(a,b,c,co);tri(a,c,d,co);}function mesh(mat){if(!positions.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));g.computeVertexNormals();if(mat.map){const uv=[],n=g.attributes.normal;for(let i=0;i<positions.length/3;i++){const x=positions[i*3],y=positions[i*3+1],z=positions[i*3+2],nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));uv.push((ny>=nx&&ny>=nz?x:nx>nz?z:x)/3,(ny>=nx&&ny>=nz?z:y)/3);}g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));}g.computeBoundingSphere();return new THREE.Mesh(g,mat);}return {tri,quad,mesh};}
 function segQuad(buf,r,l0,l1,o0,o1,y,c){
  if(l1-l0<.08)return;const p=(l,o)=>{const [x,z]=roadPoint(r,l,o);o=roadO(r,l,o);return [x,(r.width?surfaceBase(r,l,o):terrain.at(x,z))+y,z];};
  const count=Math.ceil((l1-l0)/(r.width?2:6));for(let i=0;i<count;i++){const a=l0+(l1-l0)*i/count,b=l0+(l1-l0)*(i+1)/count;buf.quad(p(a,o0),p(b,o0),p(b,o1),p(a,o1),c);}
 }
 function roadFootprints(r){
  if(r.footprints)return r.footprints;const h=r.width/2,p=(l,o)=>roadPoint(r,l,o),out=[];const samples=[0,...(r.moduleProfile&&(r.moduleProfile.length>1||r.bayProfile)?Array.from({length:Math.floor(r.len/2)},(_,i)=>(i+1)*2):[]),...(r.extraA?[Math.min(16,r.len)]:[]),...(r.extraB?[r.len-Math.min(16,r.len)]:[]),...(r.taperA!=null?[Math.min(24,r.len*.7)]:[]),...(r.taperB!=null?[r.len-Math.min(24,r.len*.7)]:[]),r.len].sort((a,b)=>a-b);for(let j=1;j<samples.length;j++){let a=samples[j-1],b=samples[j];if(b-a>.01)out.push({p:[p(a,-h),p(b,-h),p(b,h),p(a,h)],r});};
  for(const [x,z,id,l] of [[r.ax,r.az,r.idA,0],[r.bx,r.bz,r.idB,r.len]])if(id){const joins=ends.get(id)||[];if(straightRoadJoin(r,id)||junctionNodes.has(id))continue;const rad=roadHalf(r,l),off=laneTransition(r,l).shift;out.push({p:Array.from({length:24},(_,i)=>[x-r.dz*off+rad*Math.cos(i*Math.PI/12),z+r.dx*off+rad*Math.sin(i*Math.PI/12)]),r});}
  for(const a of out)a.b=[Math.min(...a.p.map(p=>p[0])),Math.min(...a.p.map(p=>p[1])),Math.max(...a.p.map(p=>p[0])),Math.max(...a.p.map(p=>p[1]))];return r.footprints=out;
 }
 function clippedStrip(buf,r,l0,l1,o0,o1,y,c,mark=false){
  if(l1-l0<.08)return;const x=(l,o)=>roadPoint(r,l,o);
  const store=mark?"markCuts":"walkCuts";const candidates=r[store]??=(nearby((r.ax+r.bx)/2,(r.az+r.bz)/2,r.len/2+r.width+35).flatMap(t=>t.roads).filter(t=>t!==r&&(!mark||t.moduleChain!==r.moduleChain)).flatMap(roadFootprints));
  for(let n=0,N=Math.ceil((l1-l0)/(r.moduleProfile?2:6));n<N;n++){let a=l0+(l1-l0)*n/N,b=l0+(l1-l0)*(n+1)/N,poly=[x(a,o0),x(b,o0),x(b,o1),x(a,o1)],parts=[poly],xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]),box=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];const yy=roadY(r,(a+b)/2);
   for(const f of candidates){if(f.b[0]>box[2]||f.b[2]<box[0]||f.b[1]>box[3]||f.b[3]<box[1])continue;let rr=f.r,xx=(box[0]+box[2])/2,zz=(box[1]+box[3])/2,u=clamp((xx-rr.ax)*rr.dx+(zz-rr.az)*rr.dz,0,rr.len);if(Math.abs(roadY(rr,u)-yy)>1.3)continue;
    parts=parts.flatMap(p=>subtractConvex(p,f.p));if(!parts.length)break;
   }
   if(!mark&&parts.length){for(const t of nearby((box[0]+box[2])/2,(box[1]+box[3])/2,13))for(const f of t.fillets){if(f.bounds[0]>box[2]||f.bounds[2]<box[0]||f.bounds[1]>box[3]||f.bounds[3]<box[1]||Math.abs(f.y-yy)>1.3)continue;for(const tri of f.tris)parts=parts.flatMap(p=>subtractConvex(p,tri));}}
   if(!mark&&parts.length){const parks=nearby((box[0]+box[2])/2,(box[1]+box[3])/2,4).flatMap(t=>t.parking);for(const a of new Set(parks)){if(a.bounds[0]>box[2]||a.bounds[2]<box[0]||a.bounds[1]>box[3]||a.bounds[3]<box[1])continue;const tris=a.clipTriangles??=THREE.ShapeUtils.triangulateShape(a.p.map(v=>new THREE.Vector2(...v)),[]).map(t=>t.map(i=>a.p[i]));for(const tri of tris){parts=parts.flatMap(p=>subtractConvex(p,tri));if(!parts.length)break;}if(!parts.length)break;}}
   for(const p of parts){const vert=([x,z])=>[x,surfaceBase(r,clamp((x-r.ax)*r.dx+(z-r.az)*r.dz,0,r.len),(x-r.ax)*-r.dz+(z-r.az)*r.dx)+y,z];for(let j=1;j<p.length-1;j++)buf.tri(vert(p[0]),vert(p[j]),vert(p[j+1]),c);}
  }
 }
 function curbFace(buf,r,a,b,o){if(b-a<.08)return;const p=(l,h)=>{const off=roadO(r,l,o),[x,z]=roadPoint(r,l,o);return [x,surfaceBase(r,l,off)+h,z];};const others=nearby((r.ax+r.bx)/2,(r.az+r.bz)/2,r.len/2+45).flatMap(t=>t.roads).filter(t=>t!==r);for(let l=a;l<b;l+=1){const m=(l+Math.min(l+1,b))/2,q=p(m,.28);if(parkingAt(q[0]+Math.sign(o)*(-r.dz)*.12,q[2]+Math.sign(o)*r.dx*.12)||filletAt(q[0]+Math.sign(o)*(-r.dz)*.12,q[2]+Math.sign(o)*r.dx*.12)||others.some(t=>{const u=clamp((q[0]-t.ax)*t.dx+(q[2]-t.az)*t.dz,0,t.len);return Math.hypot(q[0]-t.ax-u*t.dx,q[2]-t.az-u*t.dz)<roadHalf(t,u)+.03&&Math.abs(q[1]-roadY(t,u)-.27)<1.2;}))continue;const e=Math.min(l+1,b);buf.quad(p(l,.27),p(e,.27),p(e,.42),p(l,.42),0xa7a59c);}}
 function disk(buf,x,z,rad,y,c,bridgeY=null){const p=(xx,zz)=>[xx,(typeof bridgeY==='function'?bridgeY(xx,zz):bridgeY??terrain.at(xx,zz))+y,zz];for(let j=0;j<24;j++){const a=j*Math.PI/12,b=(j+1)*Math.PI/12;buf.tri(p(x,z),p(x+rad*Math.cos(a),z+rad*Math.sin(a)),p(x+rad*Math.cos(b),z+rad*Math.sin(b)),c);}}
 function roadArrow(buf,r,l,o,dir,type,size=1){const p=(a,b)=>{const d=r.wayD+l+a*dir*size,rr=r.laneLayout?(ways.get(r.way)?.find(q=>d>=q.wayD-1e-6&&d<=q.wayD+q.len+1e-6)||r):r,u=clamp(d-rr.wayD,0,rr.len),off=roadO(rr,u,o+b*dir*size),x=rr.ax+rr.dx*u-rr.dz*off,z=rr.az+rr.dz*u+rr.dx*off;return [x,surfaceBase(rr,u,off)+.34,z];};const line=(a,b,c,d,w=.11)=>{let dx=c-a,dz=d-b,ln=Math.hypot(dx,dz),u=-dz/ln*w,v=dx/ln*w;buf.quad(p(a+u,b+v),p(c+u,d+v),p(c-u,d-v),p(a-u,b-v),0xefeee4);};line(-1.3,0,.15,0);if(type.includes('through')||!/(left|right|reverse)/.test(type)){line(.15,0,1.22,0);buf.tri(p(1.48,0),p(.85,-.35),p(.85,.35),0xefeee4);}
 for(const sign of [-1,1])if(type.includes(sign<0?'left':'right')){line(.05,0,.57,sign*.55);buf.tri(p(.64,sign*.9),p(.22,sign*.45),p(.93,sign*.45),0xefeee4);}if(type.includes('reverse')){line(.05,0,.85,0);line(.85,0,.85,-.65);line(.85,-.65,-.35,-.65);buf.tri(p(-.7,-.65),p(-.05,-.98),p(-.05,-.32),0xefeee4);}}
 function roadColor(r){if(r.way==='40522144'||r.way==='1018507043')return 0xa9aaa3;return ['unpaved','gravel','ground','dirt','fine_gravel'].includes(r.surface)?0xa49b82:0x656964;}
 let figureGeometry=null,figureMaterial=null;
 function waitingPeople(g,t,detail){
  if(!detail||!t.stopAssets.length)return;
  if(!figureGeometry){const b=batch();emitWaitingPerson(b,(u,y,o)=>[u,y,o]);figureMaterial=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});figureMaterial.userData.shared=true;figureGeometry=b.mesh(figureMaterial).geometry;}
  const mesh=new THREE.InstancedMesh(figureGeometry.clone(),figureMaterial,t.stopAssets.length*20);mesh.count=0;mesh.frustumCulled=false;g.add(mesh);g.userData.waiting={mesh,layouts:t.stopAssets};
 }
 let waitingRoute=null,waitingIndex=new Map(),waitingServed=new Set(),waitingSeed=null,waitingVersion=0;
 function updateWaiting(state,route,free,freeServed,active){
  if(waitingRoute!==route||waitingSeed!==state.tripSeed){waitingRoute=route;waitingVersion++;waitingSeed=state.tripSeed;waitingIndex=new Map();waitingServed.clear();
   if(route)for(let i=0;i<route.stops.length;i++){const st=route.stops[i],p=route.at(st.s),near=used.filter(a=>a.anchorId===st.id||a.norm===stopKey(st.name)&&Math.hypot(a.x-p.x,a.z-p.z)<35);
    let best=null,dd=Infinity;for(const a of near){const lateral=(a.x-p.x)*p.rx+(a.z-p.z)*p.rz,d=Math.hypot(a.x-p.x,a.z-p.z)+(lateral<0?35:0);if(d<dd){dd=d;best=a;}}if(best)waitingIndex.set(best.st.id,i);
   }
  }
  if(active&&free&&freeServed!=null)waitingServed.add(freeServed);
  const dummy=new THREE.Object3D(),color=new THREE.Color();
  for(const entry of loaded.values()){const q=entry.group.userData.waiting;if(!q)continue;const near=Math.hypot((entry.tile.i+.5)*OSM_TILE-state.x,(entry.tile.j+.5)*OSM_TILE-state.z)<330;q.mesh.visible=near;if(!near)continue;const sig=[waitingVersion,state.tripSeed,state.next,state.boarded,state.boardCount,state.requestStop,free,active,waitingServed.size].join('/');if(q.sig===sig)continue;q.sig=sig;let count=0;
   for(const a of q.layouts){const i=waitingIndex.get(a.st.id),n=(Math.abs(Number(free?a.st.id:i)||0)+(state.tripSeed>>>0))%11;
    let num=free||i!==undefined?passengerCount(state.tripSeed,free?Math.abs(Number(a.st.id))%100000:i,a.demandWeight):Math.min(20,Math.round((hash(a.st.id+':'+runSeed)%4)*a.demandWeight));
    if(active&&!free&&i===state.next&&state.requestStop===i)num=state.boardCount;
    if(active&&!free&&i!==undefined&&(i===route.stops.length-1||i<state.next||i===state.next&&state.boarded))num=0;
    if(active&&free&&waitingServed.has(a.st.id))num=0;
    const rng=seededRandom(hash(a.st.id+'people')^(state.tripSeed>>>0));
    // Stay beside the stop, out of the street and beyond the adjacent shelter.
    for(let j=0;j<num;j++){const u=1.5+Math.floor(j/2)*.8+(rng()-.5)*.24,o=-.18+(j%2)*.60,x=a.x+a.ux*u-a.uz*a.s*o,z=a.z+a.uz*u+a.ux*a.s*o;
     if(drivableAt(x,z)>-.35||nearby(x,z,8).some(t=>t.buildings.some(b=>pointInPolygon(x,z,b.pts))))continue;
     const hasWalk=a.s>0?a.n.road.sidewalkR:a.n.road.sidewalkL;dummy.position.set(x,a.y,z);dummy.rotation.set(0,Math.atan2(a.uz*a.s,-a.ux*a.s)+(rng()-.5)*.80,0);const h=.90+rng()*.16;dummy.scale.set(h,h,h);dummy.updateMatrix();q.mesh.setMatrixAt(count,dummy.matrix);
     color.setHSL(rng(),.13+rng()*.20,.65+rng()*.23);q.mesh.setColorAt(count,color);count++;
    }
   }q.mesh.count=count;q.mesh.instanceMatrix.needsUpdate=true;if(q.mesh.instanceColor)q.mesh.instanceColor.needsUpdate=true;
  }
 }
 function waitingCount(){let n=0;for(const v of loaded.values())n+=v.group.userData.waiting?.mesh.count||0;return n;}
 function* buildTileSteps(t,detail,tier,job){
  let shift=0;const nightBatch=batch(()=>shift),glows=typeof glowBatch==='function'?glowBatch(()=>shift):null,lampBatch=batch(),lampGlows=typeof glowBatch==='function'?glowBatch():null;
  const g=job.group=new THREE.Group(),bb=batch(()=>shift),db=batch(()=>shift);let rb=batch(),landBatch=batch(),asphalt=batch();
  const shape=groundFor(t);for(let j=0;j<=60;j++){for(let i=0;i<=60;i++)shape.at(t.i*OSM_TILE+i*4,t.j*OSM_TILE+j*4);yield;}
  // Terrain is batched per 240 m cell, with colour from mapped land-use polygons.
  const ground=terrainMesh(groundFor(t),t.i*OSM_TILE,t.j*OSM_TILE,OSM_TILE,OSM_TILE,4,turfMat,.10);
  const pa=ground.geometry.attributes.position,ca=ground.geometry.attributes.color;
  for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i),a=t.land.find(a=>x>=a.bounds[0]&&x<=a.bounds[2]&&z>=a.bounds[1]&&z<=a.bounds[3]&&pointInPolygon(x,z,a.p));if(a){const tg=a.tags,col=new THREE.Color(tg.natural==='water'?0x71a1b0:tg.natural==='wood'||tg.landuse==='forest'?0x8eaa78:tg.leisure==='pitch'?0xb1c49b:tg.leisure==='playground'?0xc7b99b:tg.landuse==='industrial'?0xb4b5a5:0xe1e6cb);ca.setXYZ(i,col.r,col.g,col.b);}}
  g.add(ground);yield;
  // Only draw actual water polygon once; roads and footpaths follow terrain.
  for(const a of t.land){yield;if(!waterLand(a)||tileIndex(a.cx)!==t.i||tileIndex(a.cz)!==t.j||a.p.length>400)continue;
   const tris=THREE.ShapeUtils.triangulateShape(a.p.map(p=>new THREE.Vector2(...p)),[]);
   for(const [i,j,k] of tris)landBatch.tri(...[i,j,k].map(l=>[a.p[l][0],smoothGround(...a.p[l])-.65,a.p[l][1]]),0x6d9ba4);
  }
  for(const r of t.landLines){yield;
   if(r.tags.tunnel==='yes')continue;
   if(r.kind==='waterline'){let w=numeric(r.tags.width,r.tags.waterway==='river'?(r.tags.name==='Váh'?35:11):r.tags.waterway==='canal'?11:2);const v=(l,o)=>{const x=r.ax+r.dx*l,z=r.az+r.dz*l;return [x,smoothGround(x,z)-(w>12?1.15:.72),z];};landBatch.quad(v(0,-w/2),v(r.len,-w/2),v(r.len,w/2),v(0,w/2),0x6796a1);const bank=(l,o)=>{const a=v(l,o);a[1]=Math.min(terrain.at(a[0],a[2]),a[1]+.65);return a;};for(const side of [-1,1])landBatch.quad(v(0,side*w/2),v(r.len,side*w/2),bank(r.len,side*(w/2+2)),bank(0,side*(w/2+2)),0x778958);}
   else if(r.kind==='rail'){const cutRoads=t.roads.filter(q=>q.underpass);for(const q of cutRoads){const den=r.dx*q.dz-r.dz*q.dx;if(Math.abs(den)<.20)continue;const dx=q.ax-r.ax,dz=q.az-r.az,u=(dx*q.dz-dz*q.dx)/den,v=(dx*r.dz-dz*r.dx)/den;if(u<0||u>=r.len||v<0||v>=q.len)continue;const x=r.ax+r.dx*u,z=r.az+r.dz*u,y=terrain.at(x,z),len=(q.width+3)/Math.abs(den),pt=(a,b,h)=>[x+r.dx*a-r.dz*b,y+h,z+r.dz*a+r.dx*b];db.quad(pt(-len/2,-1.7,-.45),pt(len/2,-1.7,-.45),pt(len/2,1.7,-.45),pt(-len/2,1.7,-.45),0x999e98);for(const o of [-1.7,1.7])db.quad(pt(-len/2,o,-.45),pt(len/2,o,-.45),pt(len/2,o,.12),pt(-len/2,o,.12),0xaeb1a8);}
   segQuad(rb,r,0,r.len,-1.30,1.30,.12,0x9c9789);segQuad(rb,r,0,r.len,-.745,-.68,.14,0x555d5d);segQuad(rb,r,0,r.len,.68,.745,.14,0x555d5d);if(detail)for(let l=0;l<r.len;l+=1.05)segQuad(rb,r,l,Math.min(l+.19,r.len),-1.10,1.10,.13,0x777062);}
   else if(r.kind==='path'){const w=numeric(r.tags.width,r.tags.highway==='cycleway'?2.4:1.55);segQuad(landBatch,r,0,r.len,-w/2,w/2,.13,r.tags.surface==='asphalt'?0x9e9e95:0xc2bca5);}
   else if(r.kind==='barrier'&&detail){const h=clamp(numeric(r.tags.height,r.tags.barrier==='hedge'?1.0:.95),.3,2.2),a=terrain.at(r.ax,r.az),b=terrain.at(r.bx,r.bz),col=r.tags.barrier==='hedge'?0x6a8548:r.tags.barrier==='wall'?0xaca99a:0x7d8c83;
    if(r.tags.barrier==='fence'){for(let l=0;l<r.len;l+=2.2){let x=r.ax+r.dx*l,z=r.az+r.dz*l,y=terrain.at(x,z);db.quad([x-.045,y,z],[x+.045,y,z],[x+.045,y+h,z],[x-.045,y+h,z],col);}for(const f of [.28,.88])db.quad([r.ax,a+h*f,r.az],[r.bx,b+h*f,r.bz],[r.bx,b+h*f+.055,r.bz],[r.ax,a+h*f+.055,r.az],col);}
    else db.quad([r.ax,a,r.az],[r.bx,b,r.bz],[r.bx,b+h,r.bz],[r.ax,a+h,r.az],col);
   }
  }
  for(const a of t.parking){yield;if(tileIndex(a.cx)!==t.i||tileIndex(a.cz)!==t.j)continue;const p=a.p,tri=THREE.ShapeUtils.triangulateShape(p.map(v=>new THREE.Vector2(...v)),[]),v=(x,z,h=.255)=>[x,parkHeight(a,x,z)+h+(a.terminal?.025:0),z];
   for(const [i,j,k] of tri)rb.tri(v(...p[i]),v(...p[j]),v(...p[k]),a.depot||a.terminal?0xa9aaa3:0x777974);
   if(!detail||a.terminal)continue;
   let long=0,axis=[1,0];for(let i=0;i<p.length;i++){const b=p[(i+1)%p.length],d=Math.hypot(b[0]-p[i][0],b[1]-p[i][1]);if(d>long){long=d;axis=[(b[0]-p[i][0])/d,(b[1]-p[i][1])/d];}}
   const [ux,uz]=axis,rx=-uz,rz=ux,local=p.map(([x,z])=>[(x-a.cx)*ux+(z-a.cz)*uz,(x-a.cx)*rx+(z-a.cz)*rz]),L=Math.min(...local.map(p=>p[0])),R=Math.max(...local.map(p=>p[0])),B=Math.min(...local.map(p=>p[1])),T=Math.max(...local.map(p=>p[1])),spotW=a.depot?4:2.6,spotD=a.depot?14:5.2;
   let placed=0,marked=0;
   const xy=(u,w)=>[a.cx+ux*u+rx*w,a.cz+uz*u+rz*w],inside=(u,w)=>pointInPolygon(...xy(u,w),p),line=(u,w,u2,w2)=>{const a=xy(u,w),b=xy(u2,w2),c=xy(u2+.06,w2),d=xy(u+.06,w);rb.quad(v(...a,.29),v(...b,.29),v(...c,.29),v(...d,.29),0xdde0d6);};
   for(const row of [B+1,T-spotD-1]){if(T-B<spotD+2)continue;for(let u=L+.75;u+spotW<R-.5;u+=spotW){if(marked>50||![[-.10,.10],[spotW,.10],[spotW,spotD],[-.10,spotD]].every(([q,r])=>inside(u+q,row+r)))continue;
    const c=xy(u+spotW/2,row+spotD/2),rd=nearest(...c,12);if(rd&&Math.sqrt(rd.d)<rd.road.width/2+1.15)continue;line(u,row,u,row+spotD);line(u+spotW,row,u+spotW,row+spotD);marked++;
    if(!a.depot&&placed<7&&hash(a.id+':'+marked)%3!==0){const typ=hash(a.id+marked)%CITY_CARS.length;if(CITY_CARS[typ].l>spotD-.2)continue;emitCityCar(db,typ,CAR_COLORS[hash(a.id+marked+'c')%CAR_COLORS.length],{x:c[0],z:c[1],y:terrain.at(...c)+.27,yaw:Math.atan2(rx,rz)},true);placed++;}
   }}
  }
  for(const f of t.fillets){for(const tri of f.tris)asphalt.tri(...tri.map(([x,z])=>[x,f.y+.275,z]),roadColor(f.r));}
  for(const station of t.fuel)buildFuelStation(g,station,terrain);
  // Bridge supports are placed on safe ground, never on a rail, waterway or lower road.
  const safePier=(r,x,z,y)=>{if(plantForbidden(x,z,.8))return false;
   return !nearby(x,z,40).some(t=>t.roads.some(a=>a.way!==r.way&&segmentDistance(x,z,a)<a.width/2+1&&roadY(a,clamp((x-a.ax)*a.dx+(z-a.az)*a.dz,0,a.len))<y-1.6));};
  for(const r of t.roads){yield;const half=r.width/2,col=roadColor(r),start=r.joinA?Math.min(r.len/2,half+.7):0,end=r.len-(r.joinB?Math.min(r.len/2,half+.7):0);
   if(r.sidewalkL){clippedStrip(rb,r,start,end,-half-1.65,-half,.42,0xc4c2b7);clippedStrip(rb,r,start,end,-half-.19,-half,.425,0xd4d3c7);curbFace(rb,r,start,end,-half);}
   if(r.sidewalkR){clippedStrip(rb,r,start,end,half,half+1.65,.42,0xc4c2b7);clippedStrip(rb,r,start,end,half,half+.19,.425,0xd4d3c7);curbFace(rb,r,start,end,half);}
   // Standard reusable lane strips; the shoulder modules meet at identical sockets.
   segQuad(asphalt,r,0,r.len,-half,half,.27,col);
   for(const [id,l,x,z] of [[r.idA,0,r.ax,r.az],[r.idB,r.len,r.bx,r.bz]])if(id){const joins=ends.get(id)||[];if(straightRoadJoin(r,id)||junctionNodes.has(id))continue;const shift=laneTransition(r,l).shift;disk(asphalt,x-r.dz*shift,z+r.dx*shift,roadHalf(r,l),.255,col,roadY(r,l));}
   if(!r.bridge){for(const sign of [-1,1]){
    const walk=sign<0?r.sidewalkL:r.sidewalkR,edge=sign*(half+(walk?1.65:0)),pt=(l,o)=>{const off=roadO(r,l,o);return [r.ax+r.dx*l-r.dz*off,surfaceBase(r,l,off)+(walk?.42:.27),r.az+r.dz*l+r.dx*off];};
    const others=nearby((r.ax+r.bx)/2,(r.az+r.bz)/2,r.len/2+25).flatMap(t=>t.roads).filter(a=>a!==r);
    const blocked=(q)=>parkingAt(q[0],q[2])||filletAt(q[0],q[2])||others.some(a=>{const u=clamp((q[0]-a.ax)*a.dx+(q[2]-a.az)*a.dz,0,a.len);return Math.hypot(q[0]-a.ax-a.dx*u,q[2]-a.az-a.dz*u)<roadHalf(a,u)+.18&&Math.abs(roadY(a,u)+.27-q[1])<1.6;});
    for(let l=0;l<r.len;l+=2){const e=Math.min(l+2,r.len),m=(l+e)/2,A=pt(l,edge),B=pt(e,edge),q=pt(m,edge),C=pt(e,edge+sign*1.65),D=pt(l,edge+sign*1.65);if(blocked(q)||blocked(C)||blocked(D))continue;
     // Turf-coloured sloping shoulder meets the actual terrain mesh (no floating slabs).
     C[1]=groundMeshHeight(C[0],C[2])-.012;D[1]=groundMeshHeight(D[0],D[2])-.012;
     landBatch.quad(A,B,C,D,0x82985e);
    }
   }}
   if(r.cutA>.65||r.cutB>.65){for(const sign of [-1,1]){const a=wallEdges(r,0,sign),b=wallEdges(r,1,sign),mix=(k,t)=>a[k].map((v,i)=>v+(b[k][i]-v)*t);for(let l=0;l<r.len;l+=2){const u=l/r.len,v=Math.min(l+2,r.len)/r.len;db.quad(mix('bottom',u),mix('bottom',v),mix('top',v),mix('top',u),0xa4a69e);db.quad(mix('top',u),mix('top',v),mix('outer',v),mix('outer',u),0xb7b9b0);}}}
   if(r.bridge){const p=(l,o,h)=>[r.ax+r.dx*l-r.dz*o,roadY(r,l)+h,r.az+r.dz*l+r.dx*o];for(const off of [-half-.24,half+.24]){db.quad(p(0,off,-.64),p(r.len,off,-.64),p(r.len,off,.29),p(0,off,.29),0x9ca49d);}db.quad(p(0,-half-.24,-.62),p(r.len,-half-.24,-.62),p(r.len,half+.24,-.62),p(0,half+.24,-.62),0x999e96);}
   if(r.bridge){const start=Math.ceil((r.wayD-.001)/18)*18-r.wayD;
    for(let l=start;l<r.len-.001;l+=18){if(l<0)continue;const x=r.ax+r.dx*l,z=r.az+r.dz*l,y=roadY(r,l),base=terrain.at(x,z),h=y-base-.64;if(h<1.6||!safePier(r,x,z,y))continue;
     const node=new THREE.Group();node.name="Bridge pier";node.position.set(x,base,z);node.rotation.y=Math.atan2(r.dx,r.dz);g.add(node);
     streetBox(node,1.35,h+.2,1.1,0,h/2-.12,0,0x9a9b91);streetBox(node,Math.min(r.width*.78,7),.38,1.35,0,h-.16,0,0x969990);
     if(detail&&hash(r.way+Math.round(r.wayD+l))%4===0){const cv=document.createElement('canvas');cv.width=192;cv.height=96;const c=cv.getContext('2d');c.font='italic bold 40px sans-serif';c.textAlign='center';c.textBaseline='middle';c.strokeStyle='#344046';c.lineWidth=7;c.strokeText('MT',96,45);c.fillStyle='#73a9a0';c.fillText('MT',96,45);const tex=new THREE.CanvasTexture(cv),mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});const sticker=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.53),mat);sticker.position.set(0,Math.min(h-.55,1.45),.556);node.add(sticker);}
    }}
   // Join the outer cross sections at a shared curved node rather than leaving wedge-shaped gaps.
   if(r.bridge){for(const [id,l] of [[r.idA,0],[r.idB,r.len]]){if(!id)continue;const rows=ends.get(id);if(!rows)continue;const next=rows.find(([other])=>other!==r&&other.bridge&&other.way===r.way)||rows.find(([other])=>other!==r&&other.bridge);if(!next||r.way>next[0].way)continue;
    const [other,side]=next,j=side==='A'?0:other.len,x=r.ax+r.dx*l,z=r.az+r.dz*l,y=roadY(r,l),p=(a,k,w,h)=>[x-a.dz*k*w,h,z+a.dx*k*w],inverse=(l===0)===(j===0)?-1:1;
    for(const k of [-1,1]){const A=p(r,k,roadHalf(r,l)+.24,y+.255),B=p(other,k*inverse,roadHalf(other,j)+.24,y+.255),C=[A[0],y-.64,A[2]],D=[B[0],y-.64,B[2]];db.quad(A,B,D,C,0x9ca49d);db.tri([x,y-.64,z],C,D,0x999e96);}
   }}
   if(r.bridge){for(const off of [-half-.24,half+.24]){segQuad(rb,r,0,r.len,off-.22,off+.22,.31,0xb0b1a6);const p=(l,h)=>{const [x,z]=roadPoint(r,l,off);return [x,roadY(r,l)+h,z];};db.quad(p(0,.27),p(r.len,.27),p(r.len,.65),p(0,.65),0xa2a6a0);db.quad(p(0,1.14),p(r.len,1.14),p(r.len,1.23),p(0,1.23),0x75837d);if(detail)for(let l=0;l<r.len;l+=2.5)db.quad(p(l,.61),p(Math.min(l+.065,r.len),.61),p(Math.min(l+.065,r.len),1.2),p(l,1.2),0x75837d);}}
   if(r.laneLayout){for(let i=0;i<r.laneLayout.length;i++){const a=r.laneLayout[i],dir=laneDirection(r,i);if(!a.busOnly||!dir)continue;for(let D=Math.ceil((r.wayD-12)/32)*32+12;D<r.wayD+r.len;D+=32){const l=D-r.wayD;if(l<1||l>r.len-1||sampleLane(a,D/r.wayLength)[1]<2)continue;const o=(laneDivider(r,i)+laneDivider(r,i+1))/2,mark=(u,v)=>{const a=clamp(l+u*dir,0,r.len),b=o+v*dir,[x,z]=roadPoint(r,a,b);return [x,surfaceBase(r,a,roadO(r,a,b))+.36,z]};const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([...mark(-1.35,-1),...mark(-1.35,1),...mark(1.35,1),...mark(1.35,-1)],3));geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));geo.setIndex([0,1,2,0,2,3]);g.add(new THREE.Mesh(geo,busMarkMat));}}}
   if(r.laneLayout){for(let i=0;i<r.laneLayout.length;i++){const a=r.laneLayout[i],dir=laneDirection(r,i);if(!dir)continue;for(const m of a.arrows||[]){const l=m.s*r.wayLength-r.wayD;if(l>=0&&l<r.len&&sampleLane(a,m.s)[1]>1.5)roadArrow(rb,r,l,laneCenter(r,dir,laneTravelIndex(r,dir,i)),dir,m.type,m.size);}}}
   if(r.len<3||['track','service','pedestrian','living_street'].includes(r.hw))continue;
   if(MAJOR.has(r.hw)){for(const sign of [-1,1]){const e=sign*(half-.13);if(!r.bayProfile)clippedStrip(rb,r,start,end,e-.04,e+.04,.30,0xe8e9df,true);else for(let l=start;l<end;l+=2){const m=Math.min(end,l+2),bay=sampleModule(r.bayProfile,r,(l+m)/2)[sign>0?1:0];if(bay>.35){const e=sign*half;segQuad(rb,r,l,m,e,e+sign*.08,.32,0xe8e9df);if(bay>1&&Math.floor((r.wayD+l)/3)%2===0)segQuad(rb,r,l,m,sign*(half-.34),sign*(half-.26),.32,0xe8e9df);}else clippedStrip(rb,r,l,m,e-.04,e+.04,.30,0xe8e9df,true);}}}
   for(let lane=1;lane<r.lanes;lane++){const off=laneDivider(r,lane),opposing=!r.one&&(lane===r.backward||r.both&&lane===r.backward+1);
    const style=r.markings?.[lane-1];if(r.laneLayout){const a=r.laneLayout[lane-1],b=r.laneLayout[lane],t=(r.wayD+r.len/2)/r.wayLength;if(sampleLane(a,t)[1]<.08||sampleLane(b,t)[1]<.08)continue;}if(style==='none')continue;if(style==='solid'){clippedStrip(rb,r,start,end,off-.045,off+.045,.31,0xeff0e5,true);continue;}let gap=opposing?8:6,dash=opposing?3.5:2.1,phase=((r.moduleDir===-1?-(r.moduleS+r.len)-dash:r.moduleS??r.wayD)%gap+gap)%gap;for(let d=-phase;d<end;d+=gap){const a=Math.max(start,d),b=Math.min(end,d+dash),mid=(a+b)/2,offset=roadO(r,mid,off),left=roadO(r,mid,-half),right=roadO(r,mid,half);if(Math.min(offset-left,right-offset)<.12)continue;clippedStrip(rb,r,a,b,off-.045,off+.045,.31,0xeff0e5,true);}
   }
   if(detail&&r.len>8){for(const dir of [1,-1]){const n=dir===1?r.forward:r.backward,turns=dir===1?r.turnF:r.turnB;if(r.one&&dir===(r.reverse?1:-1)||!turns.some(Boolean))continue;for(let l=13-(r.wayD%24);l<r.len-4;l+=24){if(l<start+3||l>end-3||roadHalf(r,l)<half-.5)continue;for(let i=0;i<Math.min(n,turns.length);i++){const type=turns[turns.length-1-i];if(r.laneLayout?.[lanePhysicalIndex(r,dir,i)]?.arrows!==undefined)continue;if(!type||type==='none')continue;roadArrow(rb,r,l,laneCenter(r,dir,i),dir,type);}}}
    if((hash(r.way)+Math.floor(r.wayD/70))%4===0&&!r.raised){const l=r.len*.43,o=laneCenter(r,1)*.75,x=r.ax+r.dx*l-r.dz*o,z=r.az+r.dz*l+r.dx*o;disk(rb,x,z,.36,.318,0x41494a,surfaceBase(r,l,o));disk(rb,x,z,.27,.325,0x626968,surfaceBase(r,l,o));for(let k=-.14;k<=.14;k+=.14)segQuad(rb,r,l-.18,l+.18,o+k-.018,o+k+.018,.331,0x42494a);}}

  }
  for(const m of t.medians||[]){yield;const A=[...m.a.a],B=[...m.a.b],C=[...m.b.b],D=[...m.b.a],p=(v,y)=>[v[0],y,v[1]],a=m.a.y,b=m.b.y;
   rb.quad(p(A,a),p(D,b),p(C,b),p(B,a),0x80965d);for(const [v,w] of [[A,D],[B,C]])rb.quad(p(v,a-.15),p(w,b-.15),p(w,b),p(v,a),0xb9b8ad);
  }
  // Road-level crossing deck and rail strips (rail geometry normally lies below asphalt).
  for(const a of railwayCrossings){if(tileIndex(a.x)!==t.i||tileIndex(a.z)!==t.j)continue;for(const point of a.points){const n=nearest(...point,10);if(!n)continue;const rr=nearby(...point,22).flatMap(t=>t.landLines).filter(r=>r.kind==='rail').sort((a,b)=>Math.hypot((a.ax+a.bx)/2-point[0],(a.az+a.bz)/2-point[1])-Math.hypot((b.ax+b.bx)/2-point[0],(b.az+b.bz)/2-point[1]))[0];if(!rr)continue;const denom=Math.max(.35,Math.abs(n.tx*rr.dz-n.tz*rr.dx)),length=Math.min(34,n.road.width/denom+2);const xy=(u,o)=>{const x=point[0]+rr.dx*u-rr.dz*o,z=point[1]+rr.dz*u+rr.dx*o;return [x,surfaceAt(x,z)+.036,z];};rb.quad(xy(-length/2,-1.02),xy(length/2,-1.02),xy(length/2,1.02),xy(-length/2,1.02),0x777a76);for(const off of [-.72,.72])rb.quad(xy(-length/2,off-.045),xy(length/2,off-.045),xy(length/2,off+.045),xy(-length/2,off+.045),0x454a4a);}}
  for(const [buf,mat] of [[landBatch,landMat],[asphalt,detail?(job.profile==='high'?asphaltMat:asphaltLite):roadMat],[rb,roadMat]]){const mesh=buf.mesh(mat);if(mesh)g.add(mesh);}rb=batch();landBatch=batch();
  if(!loaded.has(job.id)){scene.add(g);loaded.set(job.id,{tile:t,detail:false,tier:'partial',group:g});clipDirty=true;job.baseReady=true;}yield;
  if(typeof emitIndustryProp==='function'&&tier!=='far')for(const a of industryYard(t)){yield;if(!detail&&a.r<2.1)continue;
   const r=a.r+.35,corner=(x,z)=>[x,groundMeshHeight(x,z)+.035,z];
   // Small concrete storage foundation: contour-following visual pad, never a new roadway.
   const N=Math.max(1,Math.ceil(r*2/2));for(let i=0;i<N;i++)for(let j=0;j<N;j++){let x=a.x-r+2*r*i/N,z=a.z-r+2*r*j/N,d=2*r/N;if(Math.hypot(x+d*.5-a.x,z+d*.5-a.z)>r*.91)continue;landBatch.quad(corner(x,z),corner(x+d,z),corner(x+d,z+d),corner(x,z+d),0x92968d);}
   emitIndustryProp(db,a,a.y+.07,detail);g.userData.industrialProps=(g.userData.industrialProps||0)+1;
  }
  for(const b of t.buildings){yield;if(b.fuelCanopy)continue;if(tier==='far'){shift=b.base;const col=0x9ca6a2;for(let i=0;i<b.pts.length;i++){const a=b.pts[i],c=b.pts[(i+1)%b.pts.length];bb.quad([a[0],-.4,a[1]],[c[0],-.4,c[1]],[c[0],b.h,c[1]],[a[0],b.h,a[1]],col);}for(const tr of THREE.ShapeUtils.triangulateShape(b.pts.map(v=>new THREE.Vector2(...v)),[]))bb.tri(...tr.map(i=>[b.pts[i][0],b.h,b.pts[i][1]]),0xa4adab);shift=0;continue;}if(b.industryType&&typeof emitIndustrialBuilding==='function'){shift=b.base;emitIndustrialBuilding(bb,db,b,terrain,detail);shift=0;g.userData.industrialBuildings=(g.userData.industrialBuildings||0)+1;continue;}if(b.special&&typeof specialBuilding==='function'&&specialBuilding(g,b,terrain,detail))continue;shift=b.base;const pts=b.pts,h=b.h,co=b.color;
   for(let i=0;i<pts.length;i++){const a=pts[i],c=pts[(i+1)%pts.length],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);if(len<.1)continue;
    const wa=[a[0],Math.min(-.3,terrain.at(...a)-b.base-.25),a[1]],wb=[c[0],Math.min(-.3,terrain.at(...c)-b.base-.25),c[1]],wc=[c[0],h,c[1]],wd=[a[0],h,a[1]];bb.quad(wa,wb,wc,wd,co);
    if(!detail||b.area<20||len<2.1)continue;
    // Logical repeated window openings, color and curtain variation per building/edge/floor.
    const spacing=b.industrial?4.9:b.flat?2.7:3.3;const count=Math.max(1,Math.floor(len/spacing));const ux=dx/len,uz=dz/len,ox=-uz*.065,oz=ux*.065;
    const floorH=(h-.32)/b.levels;
    const edge=(d,y,out)=>[a[0]+ux*d+ox*out*(-b.winding),y,a[1]+uz*d+oz*out*(-b.winding)];
    const plinth=b.industrial?0x9ca49a:0xb0ada3;
    db.quad(edge(0,.08,1.3),edge(len,.08,1.3),edge(len,Math.min(.48,h*.12),1.3),edge(0,Math.min(.48,h*.12),1.3),plinth);
    if(b.shop&&len>2.8){const high=Math.min(h-.38,3.15,floorH-.15),low=.4;
     if(high>1.3){db.quad(edge(.24,low,2.1),edge(len-.24,low,2.1),edge(len-.24,high,2.1),edge(.24,high,2.1),0x445c60);
      for(let d=.28;d<len-.2;d+=2.05){db.quad(edge(d-.035,low,2.4),edge(d+.035,low,2.4),edge(d+.035,high,2.4),edge(d-.035,high,2.4),0xc0c7c1);}
      db.quad(edge(.24,high-.35,2.4),edge(len-.24,high-.35,2.4),edge(len-.24,high-.29,2.4),edge(.24,high-.29,2.4),0xb2c0ba);
      const brand=b.business==='MtBurger'?0xa64732:0x64796d;db.quad(edge(0,high,2.4),edge(len,high,2.4),edge(len,Math.min(h,high+.48),2.4),edge(0,Math.min(h,high+.48),2.4),brand);
      const lens=pts.map((v,j)=>Math.hypot(v[0]-pts[(j+1)%pts.length][0],v[1]-pts[(j+1)%pts.length][1]));
      if(len===Math.max(...lens)&&b.business){const e=edge(len/2,Math.min(h-.20,high+.24),3.7),yaw=Math.atan2(-uz*(-b.winding),ux*(-b.winding));citySign(g,b.business,Math.min(6.5,len*.75),.42,e[0],b.base+e[1],e[2],yaw,b.business==='MtBurger'?'#ad4732':'#394e45');}
     }
    }
    if(b.flat||b.industrial){
      if(!b.shop&&b.industrial&&len>13&&i===b.hash%pts.length){let d=len*.18;db.quad(edge(d,.02,1.9),edge(d+3.1,.02,1.9),edge(d+3.1,Math.min(3.2,h-.8),1.9),edge(d,Math.min(3.2,h-.8),1.9),0x6a7774);for(let y=.4;y<Math.min(3.1,h-.8);y+=.27)db.quad(edge(d,y,2),edge(d+3.1,y,2),edge(d+3.1,y+.045,2),edge(d,y+.045,2),0x52615d);}
      if(b.flats)for(let f=1;f<b.levels;f++){const y=f*floorH;db.quad(edge(0,y-.045,1.22),edge(len,y-.045,1.22),edge(len,y+.055,1.22),edge(0,y+.055,1.22),0xb9bcb0);}
      db.quad(edge(0,h-.21,1.25),edge(len,h-.21,1.25),edge(len,h,1.25),edge(0,h,1.25),b.roof);
    }
    if(!b.shop&&!b.industrial&&len>4&&i===b.hash%pts.length){
      const door=Math.min(len-1.6,len*.29),dh=Math.min(2.15,floorH*.79);
      db.quad(edge(door,.09,1.8),edge(door+1.08,.09,1.8),edge(door+1.08,dh,1.8),edge(door,dh,1.8),0x445752);
      db.quad(edge(door-.075,dh,1.9),edge(door+1.155,dh,1.9),edge(door+1.155,dh+.12,1.9),edge(door-.075,dh+.12,1.9),0xd6d2c2);
    }
    for(let f=b.shop?1:0;f<Math.min(b.levels,16);f++)for(let j=0;j<count;j++){
      const v=(j+.5)*len/count,ww=Math.min(b.industrial?2.0:1.28,len/count*.55),lo=Math.max(.2,v-ww/2),hi=Math.min(len-.2,v+ww/2),y=f*floorH+Math.min(1.0,floorH*.33),top=y+Math.min(1.28,floorH*.5);
      if(hi-lo<.25)continue;
      const decorHash=(Math.imul(b.hash^runSeed,2654435761)+i*53+f*317+j*61)>>>0;
      const glass=(decorHash%11===0)?0x98aaa2:((decorHash%3===0)?0x435f66:0x637b80);
      // Double sided exterior window, small offset both sides avoids footprint winding dependence.
      for(const sign of [-b.winding]){
       const q=(d,yy)=>[a[0]+ux*d+ox*sign,yy,a[1]+uz*d+oz*sign];
       db.quad(q(lo-.045,y-.045),q(hi+.045,y-.045),q(hi+.045,top+.045),q(lo-.045,top+.045),0xd3d3c7);
       const gf=(d,yy)=>[a[0]+ux*d+ox*sign*1.14,yy,a[1]+uz*d+oz*sign*1.14];
       db.quad(gf(lo,y),gf(hi,y),gf(hi,top),gf(lo,top),glass);
       if(decorHash%7===0){const p=(v,h)=>{const a=gf(v,h),cx=b.cx,cz=b.cz,dx=a[0]-cx,dz=a[2]-cz,L=Math.hypot(dx,dz)||1;return [a[0]+dx/L*.021,a[1],a[2]+dz/L*.021];};nightBatch.quad(p(lo,y),p(hi,y),p(hi,top),p(lo,top),0xffcf81);if(glows)glows.quad(p(lo-.29,y-.32),p(hi+.29,y-.32),p(hi+.29,top+.32),p(lo-.29,top+.32),0xffc073);}
       if(hi-lo>.95&&decorHash%3!==0)db.quad(gf((lo+hi)/2-.025,y),gf((lo+hi)/2+.025,y),gf((lo+hi)/2+.025,top),gf((lo+hi)/2-.025,top),0xadb4aa);
       if(decorHash%5===0){
        const curtain=(d,yy)=>[a[0]+ux*d+ox*sign*1.6,yy,a[1]+uz*d+oz*sign*1.6];
        db.quad(curtain((lo+hi)/2+.02,y+.05),curtain(hi-.1,y+.05),curtain(hi-.1,top-.07),curtain((lo+hi)/2+.02,top-.07),[0xc7c8b7,0xb7bd9b,0xd4cab5,0xaabbbc][(decorHash>>>5)%4]);
       }
       const face=(d,yy,out)=>[a[0]+ux*d-uz*out*sign,yy,a[1]+uz*d+ux*out*sign];
       db.quad(face(lo-.045,y-.055,.085),face(hi+.045,y-.055,.085),face(hi+.045,y+.025,.085),face(lo-.045,y+.025,.085),0xd6d5c7);
       // Occasionally an outward-open sash; reveal dark opening and actual angled glass.
       if(!b.industrial&&!b.shop&&decorHash%17===0&&ww>.65){g.userData.openWindows=(g.userData.openWindows||0)+1;
        const m=(lo+hi)/2,wing=hi-m,op=(u,yy)=>face(m+(u-m)*.77,yy,.12+(u-m)*.64);
        db.quad(face(m,y,.10),face(hi,y,.10),face(hi,top,.10),face(m,top,.10),0x344442);
        db.quad(op(m,y),op(hi,y),op(hi,top),op(m,top),0xbfc6bf);
        db.quad(op(m+.045,y+.055),op(hi-.045,y+.055),op(hi-.045,top-.055),op(m+.045,top-.055),0x6c9094);
       }
       if(b.flats&&f>0&&len>7&&((b.hash+i*3+j)%3===0)){
        const l=Math.max(.10,lo-.37),r=Math.min(len-.1,hi+.37),floor=y-.83;
        // A proper full-height balcony door, instead of a window behind a railing.
        db.quad(face(lo-.04,floor+.13,.103),face(hi+.04,floor+.13,.103),face(hi+.04,top+.035,.103),face(lo-.04,top+.035,.103),0xd6d6c9);
        db.quad(face(lo+.035,floor+.20,.115),face(hi-.035,floor+.20,.115),face(hi-.035,top-.035,.115),face(lo+.035,top-.035,.115),0x668185);
        db.quad(face(v-.025,floor+.13,.126),face(v+.025,floor+.13,.126),face(v+.025,top+.035,.126),face(v-.025,top+.035,.126),0xc9d1c9);
        balconyAsset(db,face,l,r,floor,decorHash,(b.hash>>>4)%4,f<9);g.userData.balconies=(g.userData.balconies||0)+1;
       }
      }
    }
   }
   let roofed=false;
   // Gable only for near-rectangular house footprints, so it remains inside the actual outline.
   if(!b.flat&&pts.length===4&&b.area>35&&b.area<350){
    const len=(a,c)=>Math.hypot(a[0]-c[0],a[1]-c[1]),edge=pts.map((a,i)=>len(a,pts[(i+1)%4]));
    if(Math.abs(edge[0]-edge[2])<Math.max(edge[0],edge[2])*.17&&Math.abs(edge[1]-edge[3])<Math.max(edge[1],edge[3])*.17){
     let p=edge[0]>=edge[1]?pts:pts.slice(1).concat(pts.slice(0,1));
     let [a,c,d,e]=p.map(v=>[v[0],h,v[1]]),rise=Math.min(3,Math.max(.7,len(p[0],p[3])*.23)),r0=[(a[0]+e[0])/2,h+rise,(a[2]+e[2])/2],r1=[(c[0]+d[0])/2,h+rise,(c[2]+d[2])/2];
     bb.quad(a,c,r1,r0,b.roof);bb.quad(e,d,r1,r0,b.roof);bb.tri(a,e,r0,co);bb.tri(c,d,r1,co);roofed=true;
    }
   }
   if(!roofed&&!b.flat&&b.area>35&&b.area<250&&pts.length<=8){let convex=true;for(let i=0;i<pts.length;i++){const a=pts[i],c=pts[(i+1)%pts.length],d=pts[(i+2)%pts.length];if(((c[0]-a[0])*(d[1]-c[1])-(c[1]-a[1])*(d[0]-c[0]))*b.winding<-.1)convex=false;}if(convex){const rise=Math.min(2.6,Math.sqrt(b.area)*.19);for(let i=0;i<pts.length;i++){const a=pts[i],c=pts[(i+1)%pts.length];bb.tri([a[0],h,a[1]],[c[0],h,c[1]],[b.cx,h+rise,b.cz],b.roof);}roofed=true;}}
   if(!roofed){const v2=pts.map(p=>new THREE.Vector2(p[0],p[1]));const tris=THREE.ShapeUtils.triangulateShape(v2,[]);
    for(const [a,c,d] of tris)bb.tri([pts[a][0],h,pts[a][1]],[pts[c][0],h,pts[c][1]],[pts[d][0],h,pts[d][1]],b.roof);}

   // Choose a clear facade-side space, avoiding building footprints, roads and parking.
   if(detail&&(b.shop&&(/burger|reštaur|cafe|bistro|kavia/i.test(b.business||'')||['restaurant','cafe','fast_food'].includes(b.rawTags.amenity))||!b.industrial&&!b.shop&&!b.flats&&b.area>35&&b.area<280&&b.hash%3===0||b.flats&&b.hash%5===0)){
    const ed=pts.map((a,i)=>{const c=pts[(i+1)%pts.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]);return {a,c,len};}).filter(e=>e.len>=4.2).sort((a,b)=>b.len-a.len);
    const cafe=!!b.shop,w=cafe?4.8:3.7,d=cafe?3.5:2.6;
    for(const e of ed){if(e.len<w+.6)continue;const ux=(e.c[0]-e.a[0])/e.len,uz=(e.c[1]-e.a[1])/e.len,ox=uz*b.winding,oz=-ux*b.winding,cx=(e.a[0]+e.c[0])/2+ox*.55,cz=(e.a[1]+e.c[1])/2+oz*.55;
     const face=(u,y,o)=>{const x=cx+ux*u+ox*o,z=cz+uz*u+oz*o;return [x,terrain.at(x,z)-b.base+y,z];};
     const clear=(u,o)=>{const [x,,z]=face(u,0,o);if(drivableAt(x,z)>-1.6||parkingAt(x,z))return false;return !nearby(x,z,24).some(t=>t.buildings.some(k=>k!==b&&pointInPolygon(x,z,k.pts)));};
     if(![-w/2,0,w/2].every(u=>[.15,d/2,d+.25].every(o=>clear(u,o))))continue;
     patioAsset(db,face,w,d,(b.hash^runSeed)>>>0,cafe);g.userData.patios=(g.userData.patios||0)+1;
     // A small yard with separate flower beds and a low fence, not a random wall in a road.
     if(!cafe&&!b.flats&&clear(w*.5+.35,d*.6)){for(let j=0;j<3;j++)planterAsset(db,face,w*.5+.22,0,.45+j*.7,b.hash+j);for(let o=.15;o<d;o+=.48)propBox(db,face,-w/2-.20,.36,o,.055,.72,.055,0x82745f);propBox(db,face,-w/2-.20,.56,d/2,.055,.055,d,0x82745f);}
     break;
    }
   }
   if(b.business==='MtBurger'){
    const near=nearest(b.cx,b.cz,80);if(near){const dx=near.x-b.cx,dz=near.z-b.cz,ll=Math.hypot(dx,dz)||1,ux=dx/ll,uz=dz/ll;let placed=false;
     for(const side of [1,-1,2,-2])for(const dist of [8,12,16,20,24,28]){if(placed)break;const x=b.cx+ux*dist-uz*side*5,z=b.cz+uz*dist+ux*side*5;if(pointInPolygon(x,z,b.pts)||drivableAt(x,z)>-1.15||nearby(x,z,24).some(t=>t.buildings.some(k=>pointInPolygon(x,z,k.pts))))continue;
      const base=terrain.at(x,z),node=new THREE.Group();node.name='MtBurger M';node.position.set(x,base,z);node.rotation.y=Math.atan2(ux,uz);g.add(node);streetBox(node,.28,7.5,.28,0,3.8,0,0x505751);streetBox(node,1.85,1.85,.30,0,7.25,0,0xa64732);for(const side of [-1,1]){const canvas=textCanvas(256,256,'M',{size:208,bg:'#a64732',color:'#faf4e5'}),sign=new THREE.Mesh(new THREE.PlaneGeometry(1.72,1.67),printedMaterial(canvas));sign.position.set(0,7.25,side*.17);sign.rotation.y=side<0?Math.PI:0;node.add(sign);}placed=true;
     }
    }
   }
  }
  shift=0;

  for(const c of t.crossings){yield;if(c.tags['crossing:markings']==='no'||c.tags.crossing==='unmarked')continue;const p=nearest(c.p[0],c.p[1],10);if(!p)continue;
   const r=p.road,ux=r.dx,uz=r.dz,y=surfaceAt(p.x,p.z,null,r.way),w=r.width+4;
   const v=(l,o)=>{const x=p.x+ux*l-uz*o,z=p.z+uz*l+ux*o;return [x,surfaceAt(x,z,y)+.045,z];};
   for(let off=-w/2;off<w/2;off+=.75)for(let l=-1.25;l<1.24;l+=.50){const q=[v(l,off),v(Math.min(1.25,l+.50),off),v(Math.min(1.25,l+.50),off+.43),v(l,off+.43)];if(q.every(([x,h,z])=>Math.abs(h-y)<.65&&[...roadCandidates(x,z,2)].some(a=>{const l=(x-a.ax)*a.dx+(z-a.az)*a.dz;return l>=-.04&&l<=a.len+.04&&Math.abs(roadY(a,l)+.27-y)<.6&&roadHalf(a,l)-roadDistance(a,l,x,z)>.25;})))rb.quad(...q,0xefeee5);}
  }

  // Roadside control models and white stop lines, oriented towards the approaching lane.
  g.userData.signalDisplays=[];
  g.userData.railDisplays=[];for(const c of t.controls){yield;
   if(c.kind==='signal'&&!c.pedOnly&&c.manualHead){const r=c.road,l=clamp((c.x-r.ax)*r.dx+(c.z-r.az)*r.dz,0,r.len),i=c.laneIndex,lo=i==null?(r.one?-r.width/2+.25:c.dir===1?0:-r.width/2+.25):laneDivider(r,i),hi=i==null?(r.one?r.width/2-.25:c.dir===1?r.width/2-.25:0):laneDivider(r,i+1);segQuad(rb,r,Math.max(0,l-.20),Math.min(r.len,l+.20),lo,hi,.34,0xf1f0e5);}
   if(c.signX===null)continue;const x=c.signX,z=c.signZ,sl=clamp((x-c.road.ax)*c.road.dx+(z-c.road.az)*c.road.dz,0,c.road.len),so=(x-c.road.ax)*-c.road.dz+(z-c.road.az)*c.road.dx,sw=so<0?c.road.sidewalkL:c.road.sidewalkR,base=surfaceBase(c.road,sl,so)+(sw&&Math.abs(so)<=roadHalf(c.road,sl)+1.85?.42:-.25),yaw=Number.isFinite(c.yaw)?c.yaw*Math.PI/180:Math.atan2(-c.fx,-c.fz),node=new THREE.Group();node.position.set(x,base,z);node.rotation.y=yaw;g.add(node);streetBox(node,.085,c.manualHead?c.height+.08:3.35,.085,0,(c.manualHead?c.height+.08:3.35)/2,0,0x69716c);
   if(c.kind==='rail'){const lamps=[];for(const sign of [-1,1]){const cross=streetBox(node,.97,.135,.075,0,3.01,.095,0xf4eee2);cross.rotation.z=sign*Math.PI/4;const inner=streetBox(node,.90,.055,.018,0,3.01,.144,0xb73832);inner.rotation.z=sign*Math.PI/4;}if(c.crossing.lights||c.crossing.barrier){streetBox(node,.77,.35,.15,0,2.38,.075,0x22292c);for(const off of [-.20,.20]){const l=new THREE.Mesh(new THREE.CircleGeometry(.114,12),new THREE.MeshBasicMaterial({color:0x502322}));l.position.set(off,2.38,.17);node.add(l);lamps.push(l);}}let arm=null;if(c.crossing.barrier){arm=new THREE.Group();arm.position.set(0,1.0,0);node.add(arm);const length=Math.max(2.5,c.width/2+.30);for(let j=0;j<Math.ceil(length/.45);j++)streetBox(arm,.45,.12,.10,-j*.45-.225,0,0,j%2?0xb52f2a:0xf1eee1);arm.rotation.z=-Math.PI/2;}g.userData.railDisplays.push({c,arm,lamps});continue;}
   if(c.kind==='signal'){
   const tags=c.dir===1?c.road.turnF:c.road.turnB,heads=[],makeHead=(x,y,tag='')=>{if(c.headKind==='bus'){streetBox(node,.66,.66,.22,x,y,0,0x29302c);const lamps={},hoods={},glows={};for(const [k,pts] of Object.entries({red:[[-.19,.17],[0,.17],[.19,.17]],amber:[[-.19,-.17],[.19,-.17]],green:[[0,-.17]]})){const group=new THREE.Group(),mat=new THREE.MeshBasicMaterial({color:0x343936,toneMapped:false});group.material=mat;for(const [a,b] of pts){const dot=new THREE.Mesh(new THREE.CircleGeometry(.064,10),mat);dot.position.set(x+a,y+b,.132);group.add(dot)}node.add(group);lamps[k]=group;}const head={c,lamps,hoods,glows,timer:null};heads.push(head);return head;}const keys=c.pedOnly?['red','green']:['red','amber','green'];streetBox(node,.43,c.pedOnly?.70:1.04,.25,x,y,0,0x29302c);const lamps={},hoods={},glows={};for(const [i,k] of keys.entries()){const yy=y+(c.pedOnly?.16:.32)-i*.32,m=new THREE.Mesh(new THREE.CircleGeometry(.128,12),new THREE.MeshBasicMaterial({color:0x242724,toneMapped:false}));m.position.set(x,yy,.139);node.add(m);lamps[k]=m;
   if(typeof signalHood==='function'){const hood=new THREE.Mesh(signalHood(),new THREE.MeshBasicMaterial({color:0x262b29,side:THREE.DoubleSide,toneMapped:false}));hood.position.set(x,yy,.13);node.add(hood);hoods[k]=hood;if(tier!=='far'){const glow=glowSprite(SIGNAL_COLORS[k],.76);glow.position.set(x,yy,.37);node.add(glow);glows[k]=glow;}const mat=c.pedOnly?pedestrianSignalMaterial(k,c.headKind):c.headKind==='bus'?null:signalArrowMaterial(tag);if(mat){const arrow=new THREE.Mesh(new THREE.PlaneGeometry(.245,.245),mat);arrow.renderOrder=8;arrow.position.set(x,yy,.147);node.add(arrow);}}
   }const head={c,lamps,hoods,glows,timer:null};heads.push(head);return head;};
   const reach=c.manualHead&&c.mount==='overhead'?Math.min(c.width/2+1,5):0,hy=c.manualHead?c.height:3.27;if(reach)streetBox(node,reach,.13,.13,-reach/2,hy+.54,0,0x68706d);const main=makeHead(-reach,hy,c.manualHead?c.arrow:tags.at(-1)||'');if(c.manualHead?c.countdown!=='none':hash(c.id)%3===0){const cv=document.createElement('canvas');cv.width=96;cv.height=64;const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(.46,.29),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));streetBox(node,.51,.34,.19,-reach,hy+.73,0,0x29302c);m.position.set(-reach,hy+.73,.12);node.add(m);main.timer={cv,tex};}
   const lanes=c.dir===1?c.road.forward:c.road.backward;if(!c.manualHead&&lanes>1&&MAJOR.has(c.road.hw)){const reach=Math.min(c.width-1,lanes*c.road.laneWidth);streetBox(node,.13,2.1,.13,0,4.4,0,0x68706d);streetBox(node,reach,.12,.12,-reach/2,5.4,0,0x68706d);for(let i=0;i<lanes;i++)makeHead(-Math.min(reach,2+i*c.road.laneWidth),4.97,tags[tags.length-1-i]||'through');}
   g.userData.signalDisplays.push(...heads);if(c.manualHead)continue;}

   else if(['priority','lanes','crosswalk','speed','radar','endpriority','noentry','prohibited','buslane','parking','oneway','warning','roadworks','narrow','children','cycleway','roundabout','noovertaking','endlimit'].includes(c.kind)){const cv=document.createElement('canvas');cv.width=128;cv.height=128;const ctx=cv.getContext('2d');if(c.kind==='priority'||c.kind==='endpriority'){ctx.save();ctx.translate(64,64);ctx.rotate(Math.PI/4);ctx.fillStyle='#252b28';ctx.fillRect(-42,-42,84,84);ctx.fillStyle='#fff';ctx.fillRect(-39,-39,78,78);ctx.fillStyle='#ecc744';ctx.fillRect(-30,-30,60,60);ctx.restore();if(c.kind==='endpriority'){ctx.strokeStyle='#333';ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(20,108);ctx.lineTo(108,20);ctx.stroke();}}else if(c.kind==='speed'){ctx.fillStyle='#bd332f';ctx.beginPath();ctx.arc(64,64,61,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(64,64,48,0,7);ctx.fill();ctx.fillStyle='#252b28';ctx.font='bold 54px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(c.laneTags[0],64,65);}else if(c.kind==='crosswalk'){ctx.fillStyle='#285b9c';ctx.fillRect(3,3,122,122);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(64,10);ctx.lineTo(119,111);ctx.lineTo(9,111);ctx.fill();ctx.fillStyle='#222';ctx.beginPath();ctx.arc(64,43,9,0,7);ctx.fill();ctx.strokeStyle='#222';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(64,55);ctx.lineTo(59,77);ctx.lineTo(44,94);ctx.moveTo(59,77);ctx.lineTo(77,94);ctx.moveTo(63,57);ctx.lineTo(49,70);ctx.moveTo(63,57);ctx.lineTo(80,68);ctx.stroke();for(let i=0;i<5;i++)ctx.fillRect(27+i*16,100,10,5);}else if(c.kind==='radar'){ctx.fillStyle='#eeeeea';ctx.fillRect(4,4,120,120);ctx.fillStyle='#222';ctx.font='bold 23px Arial';ctx.textAlign='center';ctx.fillText('RADAR',64,45);ctx.fillText('50',64,93);streetBox(node,.29,.26,.38,0,3.54,.03,0x626963);}else if(c.kind==='lanes'){const tags=c.laneTags||(c.dir===1?c.road.turnF:c.road.turnB);cv.width=Math.max(128,tags.length*76);drawLaneSign(ctx,tags);}else drawExtraTrafficSign(ctx,c.kind);const mat=printedMaterial(cv);const m=new THREE.Mesh(new THREE.PlaneGeometry(.88*cv.width/cv.height,.88),mat);m.position.set(0,2.76,.08);node.add(m);continue;}
   else{const cv=document.createElement('canvas');cv.width=cv.height=128;const ctx=cv.getContext('2d');ctx.clearRect(0,0,128,128);ctx.fillStyle='#bd332f';ctx.beginPath();if(c.kind==='stop'){for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;ctx.lineTo(64+60*Math.cos(a),64+60*Math.sin(a));}ctx.closePath();ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 34px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('STOP',64,66);}else{ctx.moveTo(5,7);ctx.lineTo(123,7);ctx.lineTo(64,120);ctx.closePath();ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(24,18);ctx.lineTo(104,18);ctx.lineTo(64,95);ctx.closePath();ctx.fill();}
    const mat=printedMaterial(cv);const m=new THREE.Mesh(new THREE.PlaneGeometry(.72,.72),mat);m.position.set(0,2.77,.06);node.add(m);}
   const w=c.road.one?c.width/2-.2:Math.max(.7,c.width/2-.2),lo=c.road.one?-w:.13,hi=w;const mark=(a,b)=>[c.x+c.fx*a-c.fz*b,surfaceAt(c.x+c.fx*a-c.fz*b,c.z+c.fz*a+c.fx*b,null,c.road.way)+.07,c.z+c.fz*a+c.fx*b];
   if(c.kind==='yield'){for(let d=lo+.18;d<hi-.2;d+=.65)rb.tri(mark(-.30,d),mark(.20,d-.21),mark(.20,d+.21),0xf1f0e5);}else rb.quad(mark(-.20,lo),mark(.20,lo),mark(.20,hi),mark(-.20,hi),0xf1f0e5);
  }
  for(const layout of t.stopAssets){yield;const {st,n,s:side}=layout;makeStopAsset(g,db,st,layout,terrain,detail);
   const length=19,half=Math.abs(roadO(n.road,n.u*n.road.len,side*n.road.width/2)),lo=side>0?Math.max(.05,half-2.8):-half+.22,hi=side>0?half-.22:Math.min(-.05,-half+2.8);
   if(hi-lo<.65)continue;
   const center=n.u*n.road.len,r=n.road,mark=(l,o)=>{let cx=n.x+r.dx*l,cz=n.z+r.dz*l,p=nearest(cx,cz,10,n.y),align=p?p.tx*r.dx+p.tz*r.dz:0;let x=cx-r.dz*o,z=cz+r.dx*o;if(p&&p.road.moduleChain===r.moduleChain&&Math.abs(align)>.72){x=p.x+p.rx*o*Math.sign(align);z=p.z+p.rz*o*Math.sign(align);}return [x,surfaceAt(x,z,n.y,r.way)+.055,z];};
   // White dashed bus bay borders and a painted BUS label, never a green stop rectangle.
   const line=(l0,l1,o0,o1)=>rb.quad(mark(l0,o0),mark(l1,o0),mark(l1,o1),mark(l0,o1),0xecefe2);
   const edge=side>0?lo:hi;for(let l=-length/2;l<length/2;l+=3)line(l,l+1.7,edge-.065,edge+.065);
   for(const l of [-length/2,length/2])line(l-.055,l+.055,lo,hi);
   const pos=[],uv=[],indices=[],oMid=(lo+hi)/2,ow=Math.min(hi-lo-.1,2.1),sz=2.8;
   for(let j=0;j<=4;j++)for(let i=0;i<=2;i++){const u=i/2,v=j/4,l=(v-.5)*sz*side,o=oMid+(u-.5)*ow*side;pos.push(...mark(l,o));uv.push(u,v);}
   for(let j=0;j<4;j++)for(let i=0;i<2;i++){let a=j*3+i;indices.push(a,a+1,a+3,a+1,a+4,a+3);}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);g.add(new THREE.Mesh(geo,busMarkMat));

  }
  if(tier!=='far')for(const r of t.roads){if(r.lit==='no'||r.bridge||r.roundabout||!['primary','secondary','tertiary','residential','unclassified','living_street','trunk'].includes(r.hw))continue;const arterial=MAJOR.has(r.hw),spacing=arterial?38:44,style=hash((r.name||r.way)+'lamp')%3;
   for(let D=Math.ceil((r.moduleS||0)/spacing)*spacing;D<(r.moduleS||0)+r.len-.01;D+=spacing){const l=r.moduleDir===-1?r.len-(D-(r.moduleS||0)):D-(r.moduleS||0),side=(Math.floor(D/spacing)%2?1:-1),o=side*(r.width/2+((side>0?r.sidewalkR:r.sidewalkL)?1.85:.7)),[x,z]=roadPoint(r,l,o);if(drivableAt(x,z,roadY(r,l)+.27)>-.25||nearby(x,z,2).some(q=>q.buildings.some(b=>pointInPolygon(x,z,b.pts))))continue;
    const y=groundMeshHeight(x,z),h=arterial?8.2:style===0?4.8:6.1,arm=arterial?1.9:style===0?.55:1.15,nx=r.dz*side,nz=-r.dx*side,ex=x+nx*arm,ez=z+nz*arm,k=style===0?0x4c5754:0x78817f;
    (g.userData.poles17??=[]).push({x,z,y});const pole=(ax,az,ay,bx,bz,by,w,col)=>{lampBatch.quad([ax-w,ay,az],[ax+w,ay,az],[bx+w,by,bz],[bx-w,by,bz],col);lampBatch.quad([ax,ay,az-w],[ax,ay,az+w],[bx,by,bz+w],[bx,by,bz-w],col);};pole(x,z,y,x,z,y+h,.055,k);pole(x,z,y+h-.2,ex,ez,y+h+.05,.045,k);
    lampBatch.quad([ex-.30,y+h+.04,ez-.16],[ex+.30,y+h+.04,ez-.16],[ex+.30,y+h+.04,ez+.16],[ex-.30,y+h+.04,ez+.16],k);
    if(lampGlows){const c=style===0?0xffba70:0xffe6bc,R=arterial?6.7:4.7,px=ex+nx*1.6,pz=ez+nz*1.6,pt=(a,b)=>[px+a,Math.max(groundMeshHeight(px+a,pz+b),heightAt(px+a,pz+b,roadY(r,l)))+.052,pz+b];
     lampGlows.quad(pt(-R,-R),pt(R,-R),pt(R,R),pt(-R,R),c);lampGlows.quad([ex-.65,y+h-.55,ez],[ex+.65,y+h-.55,ez],[ex+.65,y+h+.65,ez],[ex-.65,y+h+.65,ez],c);lampGlows.quad([ex,y+h-.55,ez-.65],[ex,y+h-.55,ez+.65],[ex,y+h+.65,ez+.65],[ex,y+h+.65,ez-.65],c);
    }
   }yield;
  }
  waitingPeople(g,t,detail);
  if(detail)for(const prop of t.props){yield;const [x,z]=prop.p,y=terrain.at(x,z),tag=prop.tags;
   if(tag.highway==='street_lamp'&&tag['studio:lamp']){const h=clamp(numeric(tag.height,6),3,12),rot=(Number(tag.direction)||0)*Math.PI/180,arm=tag['studio:lamp']==='historic'?.65:tag['studio:lamp']==='arterial'?1.9:1.15,dx=Math.sin(rot),dz=-Math.cos(rot),ex=x+dx*arm,ez=z+dz*arm,base=groundMeshHeight(x,z),col=0x77817e;
    const pole=(ax,az,ay,bx,bz,by,w)=>{lampBatch.quad([ax-w,ay,az],[ax+w,ay,az],[bx+w,by,bz],[bx-w,by,bz],col);lampBatch.quad([ax,ay,az-w],[ax,ay,az+w],[bx,by,bz+w],[bx,by,bz-w],col);};
    pole(x,z,base,x,z,base+h,.055);pole(x,z,base+h-.2,ex,ez,base+h,.045);
    lampBatch.quad([ex-.30,base+h,ez-.16],[ex+.30,base+h,ez-.16],[ex+.30,base+h,ez+.16],[ex-.30,base+h,ez+.16],col);
    (g.userData.poles17??=[]).push({x,z,y:base});if(lampGlows){const c=tag['studio:lamp']==='historic'?0xffba70:0xffe6bc,R=5,pt=(a,b)=>[ex+a,groundMeshHeight(ex+a,ez+b)+.05,ez+b];lampGlows.quad(pt(-R,-R),pt(R,-R),pt(R,R),pt(-R,R),c);lampGlows.quad([ex-.45,base+h-.4,ez],[ex+.45,base+h-.4,ez],[ex+.45,base+h+.4,ez],[ex-.45,base+h+.4,ez],c);}
   }
   else if(tag.amenity==='fountain'){disk(db,x,z,2.0,.13,0xb0b5ac);disk(db,x,z,1.72,.17,0x6a9da9);}
   else if(tag.amenity==='bench'){db.quad([x-.8,y+.48,z-.23],[x+.8,y+.48,z-.23],[x+.8,y+.48,z+.23],[x-.8,y+.48,z+.23],0x9e8058);db.quad([x-.8,y+.48,z+.23],[x+.8,y+.48,z+.23],[x+.8,y+.92,z+.23],[x-.8,y+.92,z+.23],0x9e8058);}
   else if(tag.leisure==='playground'){disk(db,x,z,1.8,.12,0xcdb57f);for(const off of [-1,1]){db.quad([x+off-.06,y,z],[x+off+.06,y,z],[x+off+.06,y+1.6,z],[x+off-.06,y+1.6,z],0xb3654e);}db.quad([x-1.05,y+1.55,z],[x+1.05,y+1.55,z],[x+1.05,y+1.68,z],[x-1.05,y+1.68,z],0x508796);}
   else if(tag.amenity==='waste_basket'){db.quad([x-.22,y,z],[x+.22,y,z],[x+.22,y+.85,z],[x-.22,y+.85,z],0x596f60);}
  }
  if(detail)for(const a of t.land){yield;if(a.tags.leisure!=='playground'||tileIndex(a.cx)!==t.i||tileIndex(a.cz)!==t.j||!pointInPolygon(a.cx,a.cz,a.p))continue;const x=a.cx,z=a.cz,y=terrain.at(x,z);disk(db,x,z,2.2,.1,0xc6ad78);
   const pole=(x,z,h,c)=>db.quad([x-.055,y,z],[x+.055,y,z],[x+.055,y+h,z],[x-.055,y+h,z],c);pole(x-1.5,z,2.1,0xa65246);pole(x+1.5,z,2.1,0x527e9b);db.quad([x-1.5,y+2,z],[x+1.5,y+2,z],[x+1.5,y+2.13,z],[x-1.5,y+2.13,z],0x507d86);for(const off of [-.65,.65]){pole(x+off,z,1.9,0x777c70);db.quad([x+off-.2,y+.46,z-.18],[x+off+.2,y+.46,z-.18],[x+off+.2,y+.46,z+.18],[x+off-.2,y+.46,z+.18],0x916a45);}}
  for(const [b,m] of [[landBatch,landMat],[rb,roadMat],[bb,detail?(job.profile==='high'?buildMat:buildLite):detailMat],[db,detailMat],[lampBatch,detailMat]]){const mesh=b.mesh(m);if(mesh)g.add(mesh);}const night=nightBatch.mesh(nightWindowMat);if(night){night.visible=false;g.add(night);g.userData.nightWindows=night;}g.userData.nightGlows=[glows?.mesh(),lampGlows?.mesh()].filter(Boolean);for(const mesh of g.userData.nightGlows){mesh.visible=false;g.add(mesh);}return g;
 }
 function waterWidth(r){return numeric(r.tags.width,r.tags.waterway==='river'?(r.tags.name==='Váh'?35:11):r.tags.waterway==='canal'?11:2);}
 function segmentDistance(x,z,r){const l=clamp((x-r.ax)*r.dx+(z-r.az)*r.dz,0,r.len);return Math.hypot(x-r.ax-r.dx*l,z-r.az-r.dz*l);}
 function waterLand(a){return a.tags.natural==='water'||a.tags.landuse==='reservoir'||a.tags.waterway==='riverbank';}
 function plantForbidden(x,z,r,local=nearby(x,z,65)){
  for(const t of local){for(const a of t.land){if(waterLand(a)&&x>=a.bounds[0]-r&&x<=a.bounds[2]+r&&z>=a.bounds[1]-r&&z<=a.bounds[3]+r&&(pointInPolygon(x,z,a.p)||pointMargin(a,x,z)<r+.4))return true;}
   for(const a of t.landLines){if(a.kind==='rail'&&segmentDistance(x,z,a)<2.1+r||a.kind==='waterline'&&segmentDistance(x,z,a)<waterWidth(a)/2+r+.4)return true;}}
  return false;
 }
 function* plantSteps(t){if(t.plants)return t.plants;const plants=[],grid=new Set(),rng=seededRandom(sceneryHash(key(t.i,t.j))),x0=t.i*OSM_TILE,z0=t.j*OSM_TILE,local=nearby(x0+120,z0+120,210),bs=local.flatMap(t=>t.buildings);
  const add=(x,z,h,r,kind,seed,mapped=false)=>{const q=Math.round(x/4)+','+Math.round(z/4);if(grid.has(q)||plantForbidden(x,z,r,local)||parkingAt(x,z)||t.fuel.some(a=>Math.hypot(x-a.x,z-a.z)<14))return;if(!mapped){if(t.land.some(a=>a.tags['studio:no_vegetation']==='yes'&&pointInPolygon(x,z,a.p)))return;if(industryAt(x,z))return;if(t.land.some(a=>a.tags.natural==='water'&&x>=a.bounds[0]&&x<=a.bounds[2]&&z>=a.bounds[1]&&z<=a.bounds[3]&&pointInPolygon(x,z,a.p)))return;const n=nearest(x,z,22);if(n&&Math.sqrt(n.d)<n.road.width/2+r*.45+1.8)return;if(bs.some(b=>x>=b.bounds[0]-1&&x<=b.bounds[2]+1&&z>=b.bounds[1]-1&&z<=b.bounds[3]+1&&pointInPolygon(x,z,b.pts)))return;if(t.stopAssets.some(a=>Math.hypot(x-a.x,z-a.z)<5))return;}grid.add(q);plants.push({x,z,h,r,kind,seed,mapped});};
  for(const a of t.trees){yield;const [x,z]=a.p,seed=sceneryHash(a.id),h=clamp(numeric(a.tags.height,5+seed%8),3,18);add(x,z,h,clamp(numeric(a.tags.diameter_crown,h*.65)/2,1.2,5.5),/betula/i.test(a.tags.species||a.tags.genus||'')?'birch':/salix/i.test(a.tags.species||a.tags.genus||'')?'willow':/populus/i.test(a.tags.species||a.tags.genus||'')?'poplar':/pinus/i.test(a.tags.species||a.tags.genus||'')?'pine':a.tags.leaf_type==='needleleaved'?'conifer':'tree',seed,true);}
  for(let z=z0+5;z<z0+OSM_TILE;z+=12){yield;for(let x=x0+5;x<x0+OSM_TILE;x+=12){let xx=x+rng()*6-3,zz=z+rng()*6-3;const a=t.land.find(a=>xx>=a.bounds[0]&&xx<=a.bounds[2]&&zz>=a.bounds[1]&&zz<=a.bounds[3]&&pointInPolygon(xx,zz,a.p));const tg=a?.tags||{},wood=tg.natural==='wood'||tg.landuse==='forest',park=tg.leisure==='park'||tg.leisure==='garden'||tg.landuse==='cemetery'||tg.landuse==='orchard',grass=tg.landuse==='grass'||tg.natural==='grassland'||tg.landuse==='village_green';
   const urban=bs.length>9&&bs.some(b=>Math.hypot(b.cx-xx,b.cz-zz)<43);
   if(!wood&&!park&&tg.natural!=='scrub'&&!((grass||!a)&&urban))continue;
   if(wood&&rng()>.65)continue;if(park&&rng()>.40)continue;if(!wood&&!park&&tg.natural!=='scrub'&&rng()>(grass?.20:.10))continue;
   const shrub=tg.natural==='scrub'||((park||grass||!a)&&rng()<.35),h=shrub?.8+rng()*1.8:wood?9+rng()*8:4+rng()*9;add(xx,zz,h,shrub?h*.8:h*(.26+rng()*.13),shrub?'shrub':wood&&rng()<.28?(rng()<.35?'pine':'conifer'):['tree','birch','willow','poplar'][Math.floor(rng()*4)],Math.floor(rng()*1e9));}}
  // Supplement untagged verges; no random flora in lanes or building footprints.
  for(const r of t.roads){yield;if(!r.sidewalkL&&!r.sidewalkR||r.raised)continue;for(let l=6;l<r.len;l+=25){if(rng()>.66)continue;const side=rng()<.5?-1:1,off=side*(r.width/2+3.5+rng()*2),x=r.ax+r.dx*l-r.dz*off,z=r.az+r.dz*l+r.dx*off,h=4+rng()*6;add(x,z,h,h*.29,'tree',Math.floor(rng()*1e9));}}
  t.plants=plants;return plants;
 }
 function plantsFor(t){if(t.plants)return t.plants;const it=plantSteps(t);let v;do{v=it.next();}while(!v.done);return v.value;}
 function dispose(group){group.removeFromParent();group.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&!o.geometry.userData.shared)o.geometry.dispose();if(o.material&&!o.material.userData.shared&&![roadMat,landMat,buildMat,detailMat].includes(o.material)){if(!o.material.map?.userData.shared)o.material.map?.dispose();o.material.dispose();}});}
 let lastX=Infinity,lastZ=Infinity,lastYaw=0,quality='',lastPlan=0,clipDirty=false,revision=0;
 const jobs=new Map(),vegetation=new Map(),plantJobs=new Map(),desired=new Map();
 let streamStats={pending:0,plants:0,ms:0,steps:0};
 function dropJob(id,j){if(j.group&&loaded.get(id)?.group!==j.group)dispose(j.group);jobs.delete(id);}
 function setRunSeed(seed){runSeed=seed>>>0;quality='';for(const [id,j] of jobs){if(j.t.land.some(a=>a.tags.landuse==='industrial'))dropJob(id,j);else j.seed=runSeed;}for(const v of loaded.values())v.seed=v.tile.land.some(a=>a.tags.landuse==='industrial')?-1:runSeed;}
 function stream(x,z,low=false,customRange=0,progressive=false,yaw=0,profile='auto',options={}){
  const now=performance.now(),q=[low,customRange,profile].join(':'),range=customRange||(low?380:profile==='high'?OSM_VIEW:560),fx=Math.sin(yaw),fz=-Math.cos(yaw),keep=range+260;
  if(q!==quality||Math.hypot(x-lastX,z-lastZ)>38||Math.abs(Math.atan2(Math.sin(yaw-lastYaw),Math.cos(yaw-lastYaw)))>.65||now-lastPlan>650){
   quality=q;lastX=x;lastZ=z;lastYaw=yaw;lastPlan=now;desired.clear();
   const routePoints=options.lookAhead||[];
   for(const [id,v] of loaded){const d=Math.hypot((v.tile.i+.5)*OSM_TILE-x,(v.tile.j+.5)*OSM_TILE-z);if(d>keep){if(jobs.has(id))dropJob(id,jobs.get(id));dispose(v.group);loaded.delete(id);clipDirty=true;revision++;}}
   for(const [id,j] of jobs)if(Math.hypot((j.t.i+.5)*OSM_TILE-x,(j.t.j+.5)*OSM_TILE-z)>keep)dropJob(id,j);
   for(let a=tileIndex(x-range-OSM_TILE);a<=tileIndex(x+range+OSM_TILE);a++)for(let b=tileIndex(z-range-OSM_TILE);b<=tileIndex(z+range+OSM_TILE);b++){
    const cx=(a+.5)*OSM_TILE,cz=(b+.5)*OSM_TILE,d=Math.hypot(cx-x,cz-z);if(d>range+OSM_TILE*.6)continue;
    const t=tile(a,b),id=key(a,b),old=loaded.get(id),inFront=(cx-x)*fx+(cz-z)*fz,dist=Math.max(0,d-OSM_TILE*.45);
    let near=low?110:profile==='high'?265:185,mid=low?245:profile==='high'?480:360;
    const tier=dist<(near+(old?.tier==='near'?45:0))?'near':dist<(mid+(old?.tier==='mid'?50:0))?'mid':'far';
    const predicted=routePoints.some(p=>Math.hypot(p.x-cx,p.z-cz)<155);
    const priority=d-inFront*.30-(predicted?115:0)-(old?0:180)-(a===tileIndex(x)&&b===tileIndex(z)?550:0);
    desired.set(id,{t,tier,priority,d});
    const queued=jobs.get(id);if(queued&&queued.tier!==tier&&!queued.group)dropJob(id,queued);
    if((!old||old.tier!==tier||old.seed!==runSeed||(tier==='near'&&old.profile!==profile))&&!jobs.has(id)){const job={t,id,tier,priority,seed:runSeed,group:null,profile};job.it=buildTileSteps(t,tier==='near',tier,job);jobs.set(id,job);}
   }
   for(const [id,j] of jobs){const v=desired.get(id);if(v)j.priority=v.priority;else j.priority=10000;}
   // Vegetation chunks are independent of scenery/road geometry.
   for(const [id,v] of vegetation)if(Math.hypot(v.x-x,v.z-z)>Math.min(range+70,low?300:510)){dispose(v.group);vegetation.delete(id);}
   for(const [id,j] of plantJobs)if(!desired.has(id))plantJobs.delete(id);
   let freed=0;for(const [id,t] of tiles){if(freed>=6)break;if(!loaded.has(id)&&!jobs.has(id)&&!plantJobs.has(id)&&Math.hypot((t.i+.5)*OSM_TILE-x,(t.j+.5)*OSM_TILE-z)>keep+360&&(t.groundShape||t.plants)){delete t.groundShape;t.plants=null;delete t.plantCells;freed++;}}
  }
  const budget=options.budget??(progressive?(low?2.1:3.2):100000),deadline=now+budget;let steps=0;
  // Finish in-progress work before upgrades, with bounded time per animation frame.
  const sorted=[...jobs.values()].sort((a,b)=>(a.priority-(a.group?85:0)+(a.baseReady?110:0))-(b.priority-(b.group?85:0)+(b.baseReady?110:0)));
  const roadDeadline=progressive&&loaded.size>3&&options.vegetation!==false?now+budget*.70:deadline;
  while(sorted.length&&performance.now()<roadDeadline){
   const j=sorted[0],r=j.it.next();steps++;
   if(r.done){const old=loaded.get(j.id);if(old&&old.group!==r.value)dispose(old.group);scene.add(r.value);loaded.set(j.id,{tile:j.t,detail:j.tier==='near',tier:j.tier,profile:j.profile,group:r.value,seed:j.seed});jobs.delete(j.id);sorted.shift();if(!old)clipDirty=true;revision++;}
  }
  if(clipDirty){clipFarGround();clipDirty=false;}
  const vegOn=options.vegetation!==false,vr=Math.min(range+30,low?260:profile==='high'?470:390);
  if(!vegOn){for(const v of vegetation.values())v.group.visible=false;}
  else if(performance.now()<deadline){
   for(const v of vegetation.values())v.group.visible=true;
   // At most a single vegetation cell is uploaded per frame, even when jobs finish quickly.
   const candidates=[];
   for(const [id,v] of desired){if(v.d>vr+110||!loaded.has(id))continue;const t=v.t;
    if(!t.plants){if(!plantJobs.has(id))plantJobs.set(id,plantSteps(t));continue;}
    if(!t.plantCells){t.plantCells=new Map();for(const a of t.plants){const k=Math.floor(a.x/60)+','+Math.floor(a.z/60);if(!t.plantCells.has(k))t.plantCells.set(k,[]);t.plantCells.get(k).push(a);}}
    for(const [k,plants] of t.plantCells){const [i,j]=k.split(',').map(Number),cx=(i+.5)*60,cz=(j+.5)*60,d=Math.hypot(cx-x,cz-z),id2=id+':'+k,old=vegetation.get(id2);if(d>vr)continue;const lod=d<125+(old?.lod===0?22:0)?0:d<250+(old?.lod===1?25:0)?1:2;if(old?.lod===lod)continue;candidates.push({id:id2,plants,x:cx,z:cz,lod,d});}
   }
   if(performance.now()<deadline&&plantJobs.size){const entries=[...plantJobs].sort((a,b)=>(desired.get(a[0])?.d||0)-(desired.get(b[0])?.d||0));const [id,it]=entries[0];while(performance.now()<deadline){const r=it.next();steps++;if(r.done){plantJobs.delete(id);break;}}}
   if(performance.now()<deadline&&candidates.length){candidates.sort((a,b)=>a.d-b.d);const v=candidates[0],old=vegetation.get(v.id),group=new THREE.Group();const plants=v.plants.filter(a=>v.lod===0||v.lod===1?(a.kind!=='shrub'||v.lod===0):a.kind!=='shrub'&&(a.mapped||a.seed%3===0));addFoliage(group,assets,plants,terrain,v.lod);scene.add(group);if(old)dispose(old.group);vegetation.set(v.id,{...v,group});}
  }
  streamStats={pending:jobs.size,plants:vegetation.size,plantJobs:plantJobs.size,ms:performance.now()-now,steps,revision};
 }
 return {setDaylight(day){nightWindowMat.opacity=(1-day)*.9;for(const v of loaded.values()){const mesh=v.group.userData.nightWindows;if(mesh)mesh.visible=day<.70;for(const a of v.group.userData.nightGlows||[]){a.visible=day<.70&&(typeof localGlowEnabled==='undefined'||localGlowEnabled);a.material.opacity=(1-day)*.64;}}},radars,modules,wallEdges,medians,streamStats:()=>({...streamStats}),roadCandidates,industryAt,industryYard,passengerWeight,groundFor,groundMeshHeight,roads,buildings,stops,nearby,nearest,drivableAt,stationNear,spawn,stream,setRunSeed,loaded,tiles,terrain,heightAt,surfaceAt,surfaceBase,roadY,updateWaiting,waitingCount,plantsFor,stopAssets:used,stopTarget,serviceMetrics,elevation,parking,fillets,plantForbidden,deckNodes,absolute,suppressedBuildings:suppressed.size,parkingAt,fuelStations,controls,railwayCrossings,railState,setRailController,controlAhead,signalState,updateSignals,obstacleAt};
}
