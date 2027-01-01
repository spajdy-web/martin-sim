// Exact spatial route projection. Search cells near the player; fall back to the
// complete route for distant points or when the ranking bound is not satisfied.
function indexedRouteProjector(segments){
 const size=64,cells=new Map();for(let i=0;i<segments.length;i++){const r=segments[i];for(let a=Math.floor(Math.min(r.x,r.bx)/size);a<=Math.floor(Math.max(r.x,r.bx)/size);a++)for(let b=Math.floor(Math.min(r.z,r.bz)/size);b<=Math.floor(Math.max(r.z,r.bz)/size);b++){const k=a+','+b;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(i);}}
 return (x,z,preferred=null)=>{let best=null,metric=Infinity,bestI=Infinity;const seen=new Set(),a=Math.floor(x/size),b=Math.floor(z/size);
 const visit=i=>{const r=segments[i],u=clamp((x-r.x)*r.tx+(z-r.z)*r.tz,0,r.len),qx=r.x+r.tx*u,qz=r.z+r.tz*u,d=(x-qx)**2+(z-qz)**2,s=r.s+u,rank=d+(preferred===null?0:Math.min(400,Math.max(0,Math.abs(s-preferred)-90)*.18));if(rank<metric||rank===metric&&i<bestI){metric=rank;bestI=i;best={...r,s,x:qx,z:qz,d,offset:(x-qx)*r.rx+(z-qz)*r.rz};}};
 for(let ring=0;ring<=3;ring++){for(let i=a-ring;i<=a+ring;i++)for(let j=b-ring;j<=b+ring;j++){if(ring&&Math.max(Math.abs(i-a),Math.abs(j-b))!==ring)continue;for(const k of cells.get(i+','+j)||[])if(!seen.has(k)){seen.add(k);visit(k);}}
  const edge=Math.min(x-(a-ring)*size,(a+ring+1)*size-x,z-(b-ring)*size,(b+ring+1)*size-z);if(metric<edge*edge)return best;}
 for(let i=0;i<segments.length;i++)if(!seen.has(i))visit(i);return best;};
}
// Road graph for legal deadhead navigation and repairing missing connector ways in OSM relations.
const roadGraphCache=new WeakMap();
function roadGraph(data){
 if(roadGraphCache.has(data))return roadGraphCache.get(data);
 const nodes=new Map(),edges=new Map();
 function add(a,b,w,p,q,dir,profile){const l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<.01)return;let a0=edges.get(a);if(!a0)edges.set(a,a0=[]);a0.push({from:a,to:b,w,p,q,l,dir,profile});}
 for(const w of data.roads){if(!w.n||['footway','path','cycleway','steps','pedestrian','construction','proposed'].includes(w.tags.highway)||w.tags.access==='private'&&!busRouteRoads(data).has(w.id)||w.tags.motor_vehicle==='no'&&!busRouteRoads(data).has(w.id)||excludedRoadTunnel(w))continue;
  const pr=roadProfile(w.tags,busRouteRoads(data).has(w.id),w.id);for(let i=0;i<w.n.length;i++){nodes.set(w.n[i],w.p[i]);if(i){if(!pr.one||!pr.reverse)add(w.n[i-1],w.n[i],w,w.p[i-1],w.p[i],1,pr);if(!pr.one||pr.reverse)add(w.n[i],w.n[i-1],w,w.p[i],w.p[i-1],-1,pr);}}
 }
 function snap(p){let best=null,d=Infinity;for(const [id,q] of nodes){let v=(p[0]-q[0])**2+(p[1]-q[1])**2;if(v<d){best=id;d=v;}}return best;}
 const hasLanes=data.roads.some(r=>r.laneLayout);
 function legalPath(a,b,lead=null,tail=null){
  const heap=[],cost=new Map(),prev=new Map(),target=nodes.get(b);if(!nodes.has(a)||!target)return null;
  const est=id=>Math.hypot(nodes.get(id)[0]-target[0],nodes.get(id)[1]-target[1]);
  const push=v=>{heap.push(v);for(let i=heap.length-1;i>0;){const j=(i-1)>>1;if(heap[j].f<=heap[i].f)break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j}};
  const pop=()=>{const v=heap[0],last=heap.pop();if(heap.length){heap[0]=last;for(let i=0;;){let j=i*2+1;if(j>=heap.length)break;if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;if(heap[i].f<=heap[j].f)break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j}}return v};
  const getLanes=e=>Array.from({length:e.profile.lanes},(_,i)=>i).filter(i=>laneDirection(e.profile,i)===e.dir||e.profile.lanes===1);
  function transitions(old,e,index){
   if(!old)return e.w.laneLayout?getLanes(e):[null];
   if(old.w.id===e.w.id&&old.dir===e.dir)return old.w.laneLayout?[index]:[null];
   if(!old.w.laneLayout&&!e.w.laneLayout)return [null];
   const dx=(old.q[0]-old.p[0])/old.l,dz=(old.q[1]-old.p[1])/old.l,tx=(e.q[0]-e.p[0])/e.l,tz=(e.q[1]-e.p[1])/e.l,flag=laneFlag(dx*tx+dz*tz,dx*tz-dz*tx);
   const from={...old.w,profile:old.profile},to={...e.w,profile:e.profile};
   const options=laneWayTransition(from,old.dir,to,e.dir,flag,index);return options.length?e.w.laneLayout?[...new Set(options.map(a=>a.to))]:[null]:[];
  }
  const key=(id,e,i)=>id+'|'+(e?.w.id||'')+'|'+(e?.dir||0)+'|'+(i??'');
  // Only preserve incoming identity in the modified network. Everywhere else
  // collapse to the baseline node state to keep the graph small.
  const relevant=new Set(data.roads.filter(w=>w.laneLayout).flatMap(w=>w.n));
  const canonical=(id,e,i)=>relevant.has(id)||e?.w.laneLayout?key(id,e,i):id;
  for(const i of lead?.w?.laneLayout?getLanes(lead):[null]){const k=canonical(a,lead,i);cost.set(k,0);push({k,id:a,e:lead,i,c:0,f:est(a)})}
  while(heap.length){const v=pop();if(v.c!==cost.get(v.k))continue;if(v.id===b&&(!tail||transitions(v.e,tail,v.i).length)){let out=[],k=v.k;while(prev.has(k)){const a=prev.get(k);out.push(a.edge);k=a.k}return out.reverse()}
   for(const e of edges.get(v.id)||[])for(const i of transitions(v.e,e,v.i)){const k=canonical(e.to,e,i),c=v.c+e.l*(e.w.tags.highway==='service'?1.25:1);if(c>=(cost.get(k)??Infinity))continue;cost.set(k,c);prev.set(k,{k:v.k,edge:{...e,lane:i}});push({k,id:e.to,e,i,c,f:c+est(e.to)})}
  }return null;
 }
 function path(a,b,lead=null,tail=null){if(hasLanes)return legalPath(a,b,lead,tail);if(a===b)return [];if(!nodes.has(a)||!nodes.has(b))return null;const costs=new Map([[a,0]]),prev=new Map(),heap=[];const target=nodes.get(b),est=n=>Math.hypot(nodes.get(n)[0]-target[0],nodes.get(n)[1]-target[1]);
  function push(v){heap.push(v);for(let i=heap.length-1;i>0;){let j=(i-1)>>1;if(heap[j][0]<=heap[i][0])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j;}}
  function pop(){const a=heap[0],v=heap.pop();if(heap.length){heap[0]=v;for(let i=0;;){let j=i*2+1;if(j>=heap.length)break;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[i][0]<=heap[j][0])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j;}}return a;}
  push([est(a),a,0]);while(heap.length){const [,id,c]=pop();if(c!==costs.get(id))continue;if(id===b){const out=[];for(let k=b;k!==a;){const v=prev.get(k);out.push(v.edge);k=v.from;}return out.reverse();}
   for(const e of edges.get(id)||[]){const n=c+e.l*(e.w.tags.highway==='service'?1.25:1);if(n<(costs.get(e.to)??Infinity)){costs.set(e.to,n);prev.set(e.to,{from:id,edge:e});push([n+est(e.to),e.to,n]);}}
  }return null;}
 // Position on a real road segment, not the closest isolated map node.
 function snapEdges(p,heading=null,strict=false){
  const found=[];for(const rows of edges.values())for(const e of rows){const dx=e.q[0]-e.p[0],dz=e.q[1]-e.p[1],u=clamp(((p[0]-e.p[0])*dx+(p[1]-e.p[1])*dz)/(e.l*e.l),0,1),q=[e.p[0]+u*dx,e.p[1]+u*dz],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d>110)continue;
   const dot=heading===null?1:(Math.sin(heading)*dx-Math.cos(heading)*dz)/e.l;if(strict&&dot<.3)continue;const turn=Math.max(0,1-dot)*(strict?18:4);
   found.push({e,u,q,d,score:d+turn});}
  return found.sort((a,b)=>a.score-b.score).slice(0,12);
 }
 const g={nodes,edges,snap,path,snapEdges};roadGraphCache.set(data,g);return g;
}
function makeNavigationRoute(data,from,to,name='Prejazd do vozovne',opts={}){
 const graph=roadGraph(data),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const gate=data.roads.find(w=>w.id==='1363996422'),lot=data.parkingAreas?.find(a=>a.id==='1363996421-0'),gateP=gate?.p.at(-1),gateN=gate?.n.at(-1);
 const inDepot=p=>{if(!gateP||!lot)return false;let inside=false;for(let i=0,j=lot.p.length-1;i<lot.p.length;j=i++){const a=lot.p[i],b=lot.p[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside||dist(p,gateP)<.2;},sourceDepot=inDepot(from),targetDepot=inDepot(to);
 const aisle={id:null,tags:{highway:'service',width:'5',lanes:'1',surface:'concrete'}};
 const cut=(e,p,q)=>({...e,p,q,l:dist(p,q)}),connector=(p,q)=>({p,q,w:aisle,l:dist(p,q)});
 let path=null,best=Infinity;
 if(sourceDepot&&targetDepot)path=[connector(from,to)];
 else{
  const starts=sourceDepot?[{node:gateN,lead:connector(from,gateP),score:0}]:graph.snapEdges(from,opts.heading??null).map(a=>({...a,node:a.e.to,lead:cut(a.e,a.q,a.e.q)}));
  const targets=targetDepot?[{node:gateN,tail:connector(gateP,to),score:0}]:graph.snapEdges(to,opts.targetHeading??null,opts.targetHeading!=null).map(a=>({...a,node:a.e.from,tail:cut(a.e,a.e.p,a.q)}));
  // Try the closest valid pair, with a small cost for detours. Never invent a street
  // connecting two disconnected road components.
  const pairs=starts.flatMap(a=>targets.map(b=>({a,b,s:a.score+b.score}))).sort((a,b)=>a.s-b.s);
  for(const {a,b,s} of pairs){
   if(path&&s>best+3)break;
   let legs=null;
   if(a.e&&b.e&&a.e===b.e&&a.u<=b.u)legs=[cut(a.e,a.q,b.q)];
   else{const middle=graph.path(a.node,b.node,a.e,b.e);if(middle)legs=[a.lead,...middle,b.tail];}
   if(!legs)continue;legs=legs.filter(e=>e&&e.l>.015);
   if(!legs.length)continue;
   const score=s+Math.min(14,legs.reduce((n,e)=>n+e.l,0)*.0015);
   if(score<best){best=score;path=legs;}
  }
 }
 if(!path?.length)throw Error('Prejazd po dostupnej cestnej sieti sa nenašiel.');
 let length=0;const segments=path.filter(e=>e.l>.015).map(e=>{const tx=(e.q[0]-e.p[0])/e.l,tz=(e.q[1]-e.p[1])/e.l,v={s:length,x:e.p[0],z:e.p[1],bx:e.q[0],bz:e.q[1],len:e.l,tx,tz,rx:-tz,rz:tx,profile:roadProfile(e.w.tags,busRouteRoads(data).has(e.w.id),e.w.id),way:e.w.id,lane:e.lane};length+=e.l;return v;});
 if(!segments.length)throw Error('Už si pri cieli.');
 const at=s=>{s=clamp(s,0,length);const r=segments.find(v=>s<=v.s+v.len)||segments.at(-1),u=clamp(s-r.s,0,r.len);return {...r,s,x:r.x+r.tx*u,z:r.z+r.tz*u};};
 const project=indexedRouteProjector(segments);
 return {length,segments,at,project,stops:[{name:'Začiatok',s:0,time:0},{name,s:length,time:Math.ceil(length/8.5)}],id:'nav:'+name,line:'X',name,nav:true,target:to};
}
// Route relation is kept separate from the driving network. OSM node/way identities
// are retained to permit reproducible routing and future validation.
function makeLineRoute(data,id,short=false){
 const rel=data.routes.find(r=>r.id===id);if(!rel)throw new Error('Chýba relácia autobusovej linky.');
 const ways=new Map(data.roads.map(r=>[r.id,r]));
 const auto=rel.tags['studio:auto']==='yes'||rel.members.some(m=>m.type==='w'&&!m.role&&ways.get(m.ref)?.laneLayout?.some(a=>a.links!==undefined));const members=auto?[]:rel.members.filter(m=>m.type==='w'&&!m.role&&ways.has(m.ref));
 const stopsById=new Map(data.stops.map(s=>[(s.type==='way'?'w':'n')+s.id,s]));
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const graph=roadGraph(data);
 // Determine the initial way direction by connectivity to the second way.
 let segments=[],length=0,previous=null,previousId=null,repairs=0;
 function append(a,b,w,lane=null){const l=dist(a,b);if(l<.05)return;const tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;segments.push({s:length,x:a[0],z:a[1],bx:b[0],bz:b[1],len:l,tx,tz,rx:-tz,rz:tx,profile:roadProfile(w.tags,busRouteRoads(data).has(w.id),w.id),way:w.id,lane});length+=l;}
 for(let i=0;i<members.length;i++){
  const w=ways.get(members[i].ref),p=w.p.slice(),ids=w.n.slice();
  if(i===0&&members[1]){const next=ways.get(members[1].ref).p;const da=Math.min(dist(p[0],next[0]),dist(p[0],next.at(-1))),db=Math.min(dist(p.at(-1),next[0]),dist(p.at(-1),next.at(-1)));if(da<db){p.reverse();ids.reverse();}}
  if(previous&&dist(previous,p[0])>dist(previous,p.at(-1))){p.reverse();ids.reverse();}
  if(previous&&dist(previous,p[0])>1.5){let link=graph.path(previousId,ids[0]);if(!link)link=graph.path(graph.snap(previous),graph.snap(p[0]));if(!link)throw new Error('Nesúvislá relácia linky pri ceste '+w.id);for(const e of link)append(e.p,e.q,e.w,e.lane);repairs++;}
  for(let j=1;j<p.length;j++)append(p[j-1],p[j],w);
  previous=p.at(-1);previousId=ids.at(-1);
 }
 function at(s){s=clamp(s,0,length);let lo=0,hi=segments.length-1;while(lo<hi){const mid=Math.floor((lo+hi+1)/2);if(segments[mid].s<=s)lo=mid;else hi=mid-1;}let r=segments[lo],u=clamp(s-r.s,0,r.len);return {...r,s,x:r.x+r.tx*u,z:r.z+r.tz*u};}
 if(auto){
  const ordered=rel.members.filter(m=>m.role.startsWith('stop')).map(m=>stopsById.get(m.type+m.ref)).filter(Boolean);
  if(ordered.length<2)throw Error('Trasa potrebuje aspoň dve zastávky.');
  segments=[];length=0;
  for(let i=1;i<ordered.length;i++){
   const snap=st=>graph.nodes.has(st.id)?st.id:graph.snap(st.p), leg=graph.path(snap(ordered[i-1]),snap(ordered[i]));
   if(!leg?.length)throw Error('Nesúvislá trasa medzi '+ordered[i-1].tags.name+' a '+ordered[i].tags.name);
   for(const e of leg)append(e.p,e.q,e.w,e.lane);
  }
 }
 if(!segments.length)throw Error('Trasa nemá cestné úseky.');
 const project=indexedRouteProjector(segments);
 let lastS=-1,stopRows=[],inferred=false;
 const mapped=rel.members.filter(m=>m.role.startsWith('stop')).map(m=>stopsById.get(m.type+m.ref)).filter(Boolean);
 function stopProject(st,lower){let best=null,dd=Infinity;for(const r of segments){if(r.s+r.len<lower)continue;const u=clamp((st.p[0]-r.x)*r.tx+(st.p[1]-r.z)*r.tz,Math.max(0,lower-r.s),r.len),qx=r.x+r.tx*u,qz=r.z+r.tz*u,s=r.s+u,d=(st.p[0]-qx)**2+(st.p[1]-qz)**2;if(d<dd){dd=d;best={s,d};}}return best;}
 if(mapped.length>=2){for(const st of mapped){const n=stopProject(st,Math.max(0,lastS+0.1));if(!n||n.d>10000)continue;lastS=n.s;stopRows.push({id:st.id,name:st.tags.name||'Zastávka',s:n.s,p:st.p,time:0});}}
 else{inferred=true;let candidates=data.stops.filter(st=>st.tags.public_transport==='stop_position'&&st.tags.name&&st.tags.bus!=='no').map(st=>({st,n:project(...st.p)})).filter(x=>x.n.d<16).sort((a,b)=>a.n.s-b.n.s);for(const {st,n} of candidates){if(stopRows.length&&n.s-stopRows.at(-1).s<30)continue;stopRows.push({id:st.id,name:st.tags.name,s:n.s,p:st.p,time:0});}}
 if(mapped.length>=2&&stopRows.length!==mapped.length){
  // Incomplete relation tail (notably a circular service): rebuild continuously through every listed stop.
  const paths=[];let ok=true;for(let i=1;i<mapped.length;i++){const a=mapped[i-1],b=mapped[i],aa=graph.nodes.has(a.id)?a.id:graph.snap(a.p),bb=graph.nodes.has(b.id)?b.id:graph.snap(b.p),leg=graph.path(aa,bb);if(!leg||!leg.length){ok=false;break;}paths.push(leg);}
  if(ok){segments=[];length=0;stopRows=[{id:mapped[0].id,name:mapped[0].tags.name,s:0,p:mapped[0].p,time:0}];for(let i=0;i<paths.length;i++){for(const e of paths[i])append(e.p,e.q,e.w,e.lane);const st=mapped[i+1];stopRows.push({id:st.id,name:st.tags.name,s:length,p:st.p,time:0});}repairs++;inferred=true;}
 }
 if(stopRows.length<2)throw Error('Málo zastávok '+rel.tags.ref);
 // Start and end are the actual first and last stops, rather than unused relation tails.
 if(rel.tags.ref!=='24'&&!['13634389','13634388'].includes(rel.id)){stopRows=stopRows.map((st,i)=>({...st,time:i===0?0:Math.round((st.s-stopRows[0].s)/8.6/15)*15+i*20}));}
 if(['13634389','13634388'].includes(rel.id))stopRows=stopRows.map((st,i)=>({...st,time:STOP_MINUTES[i]*60||i*90}));
 if(rel.tags.ref==='24'){
 if(short){const station=stopRows.findIndex(st=>st.name==='Vrútky, žel. stanica');if(station<0)throw new Error('Chýba žel. stanica');const outward=stopRows[0].name.includes('Dopravný podnik');stopRows=outward?stopRows.slice(station):stopRows.slice(0,station+1);
 const first=stopRows[0].s,last=stopRows.at(-1).s,trimmed=[];for(const seg of segments){const a=Math.max(first,seg.s),b=Math.min(last,seg.s+seg.len);if(b-a<.02)continue;const l=a-seg.s,m=b-seg.s;trimmed.push({...seg,s:a-first,x:seg.x+seg.tx*l,z:seg.z+seg.tz*l,bx:seg.x+seg.tx*m,bz:seg.z+seg.tz*m,len:b-a});}segments=trimmed;length=last-first;stopRows=stopRows.map(st=>({...st,s:st.s-first}));}
 stopRows=stopRows.map((st,i)=>({...st,time:i===0?0:Math.max(i*25,Math.round((st.s/8.6+i*19)/15)*15)}));
 }
 if(stopRows.length<2)throw new Error('Neúplná trasa.');
 return {length,segments,at,project,stops:stopRows,id:rel.id+(short?":short":""),name:rel.tags.name,line:rel.tags.ref,repairs,inferred};
}

const LEGACY_ROUTE_GROUPS=[
 ['10','10',['13634389','13634388']],['11','11',['3490195','13629996']],['12','12',['13629994','13629995']],
 ['20','20',['13629989','13629988']],['21','21',['13629992','13629993']],['22','22',['13634387','13634386']],['23','23',['13629991','13629990']],
 ['24','24 · celá trasa',['13634391','13634390']],['24short','24 · krátka',['13634391','13634390'],true],['25','25',['13629987','13629986']],
 ['30','30',['13634653','13634652']],['31','31',['13634654','13634655']],['32','32',['13637484','13637485']],['33','33 · odhad zastávok',['13637486','13637487']],
 ['40','40',['13634659','13634658']],['41','41',['13634656','13634657']],['42','42',['13637483','13637482']],
 ['50','50',['13637476','13637477']],['51','51',['13638317','13638318']],['52','52 · Vrútky',['13637938','13637939']],['52short','52 · Martin, žel. stanica',['19306745','19306744']],
 ['1','1 · okružná',['13637481']],['2','2 · okružná',['13637480']],['3','3 · okružná',['13637479']],['4','4 · okružná',['13637478']],['5','5 · okružná',['19309789']],['6','6 · okružná',['19306855']],
 ['9-1','9 · spoj 1',['13809543']],['9-3','9 · spoj 3',['13809542']],['9-5','9 · spoj 5',['13809541']]
 ];
function routeCatalog(data){
 const rows=LEGACY_ROUTE_GROUPS;
 const present=new Map(data.routes.map(r=>[r.id,r]));
 const catalog=rows.map(([id,label,ids,short])=>({id,label,ids:ids.filter(i=>present.has(i)&&present.get(i).tags['studio:disabled']!=='yes'&&(!present.get(i).tags['studio:catalog']||present.get(i).tags['studio:catalog']===id)),short:!!short})).filter(v=>v.ids.length);
 for(const r of data.routes){if(r.tags['studio:disabled']==='yes'||!r.tags['studio:catalog'])continue;
  const id=r.tags['studio:catalog'];let v=catalog.find(c=>c.id===id);
  if(!v){v={id,label:r.tags.ref||id,ids:[],short:false};catalog.push(v);}
  if(!v.ids.includes(r.id))v.ids.push(r.id);
 }
 // New relations without an explicit group are assigned by their displayed line.
 // The existing curated catalog and its short variants keep their legacy identities.
 for(const r of data.routes){if(r.tags['studio:disabled']==='yes'||r.tags['studio:catalog']||!r.studioEdited||catalog.some(v=>v.ids.includes(r.id)))continue;
  const id=r.tags.ref;if(!validLineRef(id))continue;let v=catalog.find(c=>c.id===id);if(!v){v={id,label:id,ids:[],short:false};catalog.push(v);}v.ids.push(r.id);
 }
 for(const v of catalog){const first=present.get(v.ids[0]);if(first?.tags['studio:catalog']===v.id&&first.tags.ref&&v.id!=='24short')v.label=first.tags.ref===v.id?v.id:first.tags.ref+' · '+v.id;}
 return catalog;
}
function validLineRef(ref){return typeof ref==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,15}$/.test(ref);}
function variantShort(v,id){return !!v?.short&&LEGACY_ROUTE_GROUPS.find(a=>a[0]===v.id)?.[2].includes(id);}
function resolveVariant(v,dir){if(!v)return null;if(v.ids.includes(dir))return dir;if(dir==='forward'||dir===undefined||dir==='')return v.ids[0]||null;if(dir==='reverse')return v.ids[1]||null;return null;}
function variantKey(v,id){return v.id+':'+id+(variantShort(v,id)?':short':'');}
function variantQualified(c,v,id){return !!v&&v.ids.includes(id)&&c.variantQualifications?.[variantKey(v,id)]?.passed===true;}
function migrateVariantQualifications(c,catalog){
 if(c.variantMigration===1)return c;
 c.variantQualifications??={};c.variantGroupRewards??={};
 // The original positional qualifications refer to fixed original relation IDs,
 // not whatever order survives after editing/removing directions.
 const mappings=[...LEGACY_ROUTE_GROUPS,...catalog.filter(v=>!LEGACY_ROUTE_GROUPS.some(r=>r[0]===v.id)).map(v=>[v.id,v.label,[...v.ids],v.short])];
 for(const [id,label,ids,short] of mappings){
  const q=id==='10'?c:c.qualifications?.[id];if(!q)continue;
  ids.slice(0,2).forEach((rel,i)=>{const dir=i?'reverse':'forward',best=i?'bestReverse':'bestForward',key=id+':'+rel+(short?':short':'');if(q[dir]||q[best])c.variantQualifications[key]={passed:q[dir]===true,best:Number(q[best])||0};});
  if(q.forward&&(ids.length===1||q.reverse))c.variantGroupRewards[id]=true;
 }
 c.variantMigration=1;return c;
}
globalThis.MartinRoutes={routeCatalog,makeLineRoute,roadGraph,validLineRef,variantShort,resolveVariant,variantKey,variantQualified,migrateVariantQualifications};
