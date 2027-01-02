import {getProject,saveProject,readMap,applyEdits,exportProject,validateProject,download,uid,releaseURL,loadMapProject} from '../shared/project.js?v=0.11.003';
import '../src/engine/editor-geometry.js?v=0.11.003';
import '../src/engine/signal-program.js?v=0.11.003';
import '../src/engine/map-route.js?v=0.11.003';
import {STOP_MINUTES,clamp} from '../src/engine/simulation.mjs?v=0.11.003';
const routeRoadCache=new WeakMap();
Object.assign(globalThis,{STOP_MINUTES,clamp,excludedRoadTunnel:w=>['yes','building_passage'].includes(w.tags.tunnel)&&w.id!=='293826017',busRouteRoads:d=>{if(!routeRoadCache.has(d))routeRoadCache.set(d,new Set(d.routes.flatMap(r=>r.members.filter(m=>m.type==='w'&&!m.role).map(m=>m.ref))));return routeRoadCache.get(d)}});
const {routeCatalog,makeLineRoute,validLineRef}=globalThis.MartinRoutes;
const $=id=>document.getElementById(id),can=$('map'),ctx=can.getContext('2d'),ins=$('editor');
const layers=[
 ['roads','Cesty a pruhy','#65736f'],['routes','Linkové vedenia','#007f7c'],['stops','Zastávky','#0085a9'],['trafficSigns','Značky','#dd662f'],['autoControls','Automatické značky / semafory','#916cbd'],['signals','Semafory','#b5233c'],['crossings','Priechody','#d0a858'],['buildings','Budovy','#a9a69a'],['trees','Vegetácia','#4e8753'],['streetProps','Lampy a mobiliár','#a17d36'],['rail','Koľajnice','#756480'],['barrier','Ploty','#996741'],['land','Plochy / zeleň','#a2c39b'],['railCrossings','Železničné priecestia','#76498e'],['placements','360° GLB objekty','#ab59a2'],['spawns','Štartovacie body','#2366be']
];
const landKey=k=>['rail','barrier','land'].includes(k)?'landscape':k==='signals'?'trafficSigns':k;
const pointKeys=new Set(['autoControls','stops','trafficSigns','signals','crossings','trees','streetProps','railCrossings','spawns','placements']);
let laneVertex=0,laneEdit=false,autoInventory={revision:'published',rows:[]},previewClock='12:00';
let base,project,map,center=[-350,-400],scale=.105,w=1,h=1,active='roads',selection=null,vertex=0,lane=0,task=null,mode='select',drag=null,dirty=false,space=false,history=[],future=[],rendered=[],routePreview=null,raf=0,busWays=new Set(),topology=new Map(),index=new Map(),visible=new Set(['roads','stops','trafficSigns','autoControls','signals','crossings','buildings','rail','streetProps','spawns']);
const vec=(x,z)=>[x,z],fmt=n=>Number(n).toFixed(2),id=()=> 'studio-'+uid(),pos=p=>[(p[0]-center[0])*scale+w/2,(p[1]-center[1])*scale+h/2],world=p=>[(p[0]-w/2)/scale+center[0],(p[1]-h/2)/scale+center[1]],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const round=p=>p.map(x=>+fmt(x)),msg=s=>{$('status').textContent=s;$('hint').textContent=s},point=e=>{const b=can.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
const rows=k=>k==='autoControls'?autoInventory.rows.filter(a=>!a.rawId||a.id.startsWith('ped:')||!(a.rawId in project.edits.trafficSigns)||project.edits.trafficSigns[a.rawId]!==null&&!project.edits.trafficSigns[a.rawId]?.tags?.['studio:kind']).map(a=>({...a,p:project.controlOverrides?.[a.id]?.p||a.p,tags:{name:a.kind+' · '+a.id,yaw:String(project.controlOverrides?.[a.id]?.yaw??a.yaw)},disabled:project.controlOverrides?.[a.id]?.disabled===true})):k==='placements'?project.placements:k==='signals'?map.trafficSigns.filter(r=>r.tags.highway==='traffic_signals'):k==='trafficSigns'?map.trafficSigns.filter(r=>r.tags.highway!=='traffic_signals'):landKey(k)==='landscape'?map.landscape.filter(r=>r.kind===k):map[k]||[];
const pts=(k,r)=>k==='placements'?[[r.x,r.z]]:pointKeys.has(k)?[r.p]:r.p;
const selected=()=>selection&&rows(selection.k).find(r=>r.id===selection.id);
const snapState=()=>structuredClone(project);
function remember(before=snapState()){history.push(before);if(history.length>60)history.shift();future=[];buttons()}
function buttons(){$('undo').disabled=!history.length;$('redo').disabled=!future.length;$('finish').disabled=!task?.points||task.points.length<(active==='land'||active==='buildings'?3:2)}
function rebuild(){
 map=applyEdits(structuredClone(base),structuredClone(project));busWays=new Set(map.routes.flatMap(r=>r.members.filter(m=>m.type==='w'&&!m.role).map(m=>m.ref)));topology=new Map();index=new Map();
 for(const r of map.roads)for(let i=0;i<r.n.length;i++){if(!topology.has(r.n[i]))topology.set(r.n[i],[]);topology.get(r.n[i]).push([r,i])}
 for(const [k] of layers){if(k==='routes')continue;let a=[];for(const r of rows(k)){const p=pts(k,r);if(!p?.length)continue;const b=[Infinity,Infinity,-Infinity,-Infinity];for(const [x,z] of p){b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],z);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],z)}a.push({r,b})}index.set(k,a)}
 routePreview=null;updateRoutePreview();
}
function capture(k,row){if(k==='autoControls'){project.controlOverrides[row.id]={...project.controlOverrides[row.id],p:[...row.p],yaw:Number(row.tags.yaw)||0};const entry=index.get(k)?.find(a=>a.r.id===row.id);if(entry)entry.r.p=[...row.p];dirty=true;return;}if(k!=='placements')project.edits[landKey(k)][row.id]=structuredClone(row);if(k==='signals'&&base.signals.some(r=>r.id===row.id))project.edits.signals[row.id]={id:row.id,p:row.p,tags:row.tags};dirty=true}
function change(fn){const before=snapState();try{fn();remember(before);dirty=true;rebuild();present();draw();msg('Neuložené zmeny')}catch(e){project=before;rebuild();present();draw();msg(e.message)}}
function applyHistory(back){const from=back?history:future,to=back?future:history;if(!from.length)return;to.push(snapState());project=from.pop();dirty=true;rebuild();present();draw();buttons();msg('Neuložené zmeny')}
function resize(){const d=Math.min(devicePixelRatio||1,2);w=can.clientWidth;h=can.clientHeight;can.width=Math.round(w*d);can.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);draw()}
function draw(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;paint()})}
function path(p,close=false){ctx.beginPath();p.forEach((v,i)=>{const [x,y]=pos(v);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});if(close)ctx.closePath()}
function line(p,color,width=1,dash=[]){path(p);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
function offset(p,o){return p.map((a,i)=>{const b=p[Math.max(0,i-1)],c=p[Math.min(p.length-1,i+1)],dx=c[0]-b[0],dz=c[1]-b[1],l=Math.hypot(dx,dz)||1;return [a[0]-dz/l*o,a[1]+dx/l*o]})}
function profile(r){return roadProfile(r.tags,busWays.has(r.id),r.id)}
const laneTypes=[['through','Rovno'],['left','Vľavo'],['right','Vpravo'],['through;left','Rovno + vľavo'],['through;right','Rovno + vpravo'],['left;right','Vľavo + vpravo'],['through;left;right','Všetky tri'],['reverse','Otočenie'],['through;reverse','Rovno + otočenie']];
function ensureLayout(r){const pr=profile(r);if(r.laneLayout?.length!==pr.lanes)r.laneLayout=defaultLaneLayout(r,pr);return r.laneLayout}
function chainage(r,p){const n=nearestSeg(p,r.p),st=wayStations(r),len=st.at(-1)||1;return {s:(st[n.i]+(st[n.i+1]-st[n.i])*n.t)/len,off:n.off}}
function nodeMove(r,i,j,p){const a=ensureLayout(r)[i].nodes,n=a[j],q=chainage(r,p);n[0]=j===0?0:j===a.length-1?1:clamp(q.s,a[j-1][0]+.00001,a[j+1][0]-.00001);n[1]=+fmt(clamp(q.off,-30,30));capture('roads',r)}
function laneLinkTargets(r,i){const pr=profile(r),dir=laneDirection(pr,i);if(!dir)return [];const n=dir===1?r.n.at(-1):r.n[0],end=dir===1?r.p.at(-1):r.p[0],prev=dir===1?r.p.at(-2):r.p[1],fx=end[0]-prev[0],fz=end[1]-prev[1];const seen=new Set(),out=[];
 for(const [a,j] of topology.get(n)||[]){if(j!==0&&j!==a.n.length-1)continue;if(Number(a.tags.layer||0)!==Number(r.tags.layer||0))continue;const p=profile(a),d=j===0?1:-1,b=a.p[j===0?1:j-1],tx=b[0]-a.p[j][0],tz=b[1]-a.p[j][1],l=Math.hypot(fx,fz)*Math.hypot(tx,tz)||1,flag=laneFlag((fx*tx+fz*tz)/l,(fx*tz-fz*tx)/l);if(!laneAccept(laneAllowed(pr,dir,laneTravelIndex(pr,dir,i)),flag))continue;for(let k=0;k<p.lanes;k++){if(laneDirection(p,k)!==d||seen.has(a.id+':'+k))continue;seen.add(a.id+':'+k);out.push({way:a.id,lane:k,label:(a.tags.name||a.id)+' · Pruh '+(k+1),road:a})}}return out}
function paintArrow(p,yaw,type,size=1){const [x,y]=pos(p),m=Math.max(9,Math.min(50,scale*2.7*size)),a=yaw*Math.PI/180,pt=(u,v)=>[x+Math.sin(a)*u*m+Math.cos(a)*v*m,y-Math.cos(a)*u*m+Math.sin(a)*v*m];ctx.strokeStyle='#fff';ctx.fillStyle='#fff';ctx.lineWidth=Math.max(1,m*.07);const stroke=pts=>{ctx.beginPath();pts.forEach(([u,v],i)=>{const a=pt(u,v);i?ctx.lineTo(...a):ctx.moveTo(...a)});ctx.stroke()};stroke([[-.45,0],[.03,0]]);for(const d of type.split(';')){let p=d==='left'?[[.03,0],[.28,-.35],[.28,-.6]]:d==='right'?[[.03,0],[.28,.35],[.28,.6]]:d==='reverse'?[[.03,0],[.45,0],[.45,-.35],[-.2,-.35]]:[[.03,0],[.45,0]];stroke(p);const b=p.at(-1),c=p.at(-2),du=b[0]-c[0],dv=b[1]-c[1],l=Math.hypot(du,dv)||1;stroke([[b[0]-du/l*.17-dv/l*.12,b[1]-dv/l*.17+du/l*.12],b,[b[0]-du/l*.17+dv/l*.12,b[1]-dv/l*.17-du/l*.12]])}}
function dot(p,color,r=4){const [x,y]=pos(p);ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#f0f3e7';ctx.lineWidth=1;ctx.stroke()}
function label(p,t,color='#23392e'){const [x,y]=pos(p);ctx.font='11px system-ui';ctx.fillStyle=color;ctx.fillText(t,x+7,y-7)}
function arrow(p,yaw,color,len=18){const [x,y]=pos(p),a=yaw*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a);ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx*len,y+dy*len);ctx.stroke();ctx.beginPath();ctx.moveTo(x+dx*len,y+dy*len);ctx.lineTo(x+dx*(len-6)+dy*4,y+dy*(len-6)-dx*4);ctx.lineTo(x+dx*(len-6)-dy*4,y+dy*(len-6)+dx*4);ctx.fill()}
function midpoint(p){let i=Math.max(0,Math.floor((p.length-1)/2));return [(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2]}
function paint(){
 if(!map)return;ctx.fillStyle='#dce6d5';ctx.fillRect(0,0,w,h);ctx.lineCap='round';ctx.lineJoin='round';rendered=[];
 const a=world([-50,-50]),b=world([w+50,h+50]);
 const grid=scale>2?10:scale>.15?100:1000;
 ctx.strokeStyle='#b8cdbb66';ctx.lineWidth=1;for(let x=Math.floor(a[0]/grid)*grid;x<b[0];x+=grid){const [q]=pos([x,0]);ctx.beginPath();ctx.moveTo(q,0);ctx.lineTo(q,h);ctx.stroke()}for(let z=Math.floor(a[1]/grid)*grid;z<b[1];z+=grid){const [,q]=pos([0,z]);ctx.beginPath();ctx.moveTo(0,q);ctx.lineTo(w,q);ctx.stroke()}
 const order=['land','buildings','barrier','rail','roads','crossings','railCrossings','trees','streetProps','trafficSigns','autoControls','signals','stops','placements','spawns'];
 for(const k of order){if(!visible.has(k)&&k!==active)continue;if(scale<.06&&['buildings','trees','streetProps','trafficSigns','autoControls','crossings'].includes(k)&&k!==active)continue;
 for(const {r,b:bb} of index.get(k)||[]){if(bb[0]>b[0]||bb[1]>b[1]||bb[2]<a[0]||bb[3]<a[1])continue;const p=pts(k,r),sel=selection?.k===k&&selection.id===r.id,color=layers.find(x=>x[0]===k)[2];rendered.push({k,r,p});
  if(k==='roads'){const pr=profile(r),motor=!['footway','path','cycleway','steps','track'].includes(pr.hw);if(!r.laneLayout||scale<=.2){line(p,sel?'#e4a449':'#b8c3b9',Math.max(1,pr.width*scale+1));line(p,motor?'#717c79':'#a7b2a1',Math.max(.7,pr.width*scale));}
    if(r.laneLayout?.length===pr.lanes&&scale>.2){const layout=r.laneLayout;const a=lanePolyline(r,layout[0],-1),b=lanePolyline(r,layout.at(-1),1);path([...a,...b.reverse()],true);ctx.fillStyle='#717c79';ctx.fill();for(let i=0;i<layout.length;i++){const c=layout[i],q=lanePolyline(r,c),d=laneDirection(pr,i);if(c.busOnly)line(q,'#3b83ad',Math.max(2,scale*.35));if(sel&&i===lane)line(q,'#ecae4f',Math.max(1,scale*.18));if(i<layout.length-1&&pr.markings[i]!=='none')line(lanePolyline(r,c,1),'#eef2ee',Math.max(.7,.12*scale),pr.markings[i]==='solid'?[]:[Math.max(2,2*scale),Math.max(2,4*scale)]);if(scale>1.3||sel){for(const m of c.arrows||[]){const o=sampleLane(c,m.s)[0],p=laneWorld(r,m.s,o),a=laneWorld(r,Math.max(0,m.s-.0001),o),b=laneWorld(r,Math.min(1,m.s+.0001),o);paintArrow(p,Math.atan2((b[0]-a[0])*d,-(b[1]-a[1])*d)*180/Math.PI,m.type,m.size)}if(c.arrows===undefined){const t=laneAllowed(pr,d,laneTravelIndex(pr,d,i)),p=laneWorld(r,.5,sampleLane(c,.5)[0]),a=laneWorld(r,.49,0),b=laneWorld(r,.51,0);if(d)paintArrow(p,Math.atan2((b[0]-a[0])*d,-(b[1]-a[1])*d)*180/Math.PI,t&&t!=='none'?t:'through');}}}continue;}
    if(scale>.38&&motor){for(let i=1;i<pr.lanes;i++){const style=pr.markings[i-1];if(style!=='none')line(offset(p,laneDivider(pr,i)),style==='solid'?'#fcf5e4':'#e6e9de',Math.max(.6,.11*scale),style==='solid'?[]:[Math.max(2,2.1*scale),Math.max(2,3.8*scale)])}
    if(scale>1.3||sel){for(let i=0;i<pr.lanes;i++){const q=offset(p,(laneDivider(pr,i)+laneDivider(pr,i+1))/2),m=midpoint(q),j=Math.max(0,Math.floor((q.length-1)/2)),dx=q[j+1][0]-q[j][0],dz=q[j+1][1]-q[j][1],dir=pr.one?(pr.reverse?-1:1):i<pr.backward?-1:1;if(sel&&lane===i)line(q,'#edae4fbb',Math.max(2,pr.laneWidth*scale*.65));const t=laneAllowed(pr,dir,laneTravelIndex(pr,dir,i));if(t&&t!=='none')paintArrow(m,Math.atan2(dx*dir,-dz*dir)*180/Math.PI,t);else arrow(m,Math.atan2(dx*dir,-dz*dir)*180/Math.PI,'#eef5e5',Math.max(8,Math.min(16,3*scale)));}}
    }if(sel||scale>1.5&&r.tags.name)label(p[0],r.tags.name||r.id);
  }else if(pointKeys.has(k)){
    if(k==='crossings'){const [x,y]=pos(p[0]);ctx.fillStyle='#fff5dd';for(let i=-2;i<=2;i++)ctx.fillRect(x-6,y+i*3,12,1.8)}else dot(p[0],sel?'#eea646':r.disabled?'#8b8b8b':color,sel?7:k==='signals'?5:k==='stops'?4:3);if(k==='signals'&&sel&&r.tags['studio:yaw']!==undefined)arrow(p[0],+r.tags['studio:yaw'],color,28);if(k==='autoControls'&&sel&&r.stop)line([r.p,r.stop],'#7e55b3',2,[4,3]);
    if(k==='spawns'||k==='placements'||k==='streetProps'&&r.tags['studio:lamp'])arrow(p[0],+(r.rotation??r.tags?.yaw??r.tags?.direction??0),color,sel?35:18);
    if(sel||scale>1.1&&k==='stops')label(p[0],r.tags?.name||r.tags?.['studio:sign']||r.id);
  }else if(k==='buildings'||k==='land'){path(p,true);ctx.fillStyle=sel?'#dca95e':color;ctx.globalAlpha=k==='land'?.32:.85;ctx.fill();ctx.globalAlpha=1;if(sel){ctx.strokeStyle='#cb841a';ctx.lineWidth=2;ctx.stroke()}}
  else line(p,sel?'#c8802e':color,k==='rail'?Math.max(1.4,1.8*scale):2,k==='rail'?[7,3]:[]);
 }}
 if(routePreview){const ps=routePreview.segments.map(r=>[r.x,r.z]);if(routePreview.segments.length)ps.push([routePreview.segments.at(-1).bx,routePreview.segments.at(-1).bz]);line(ps,'#00a997',4);for(const [i,s] of routePreview.stops.entries()){dot(s.p,'#007b75',6);label(s.p,String(i+1)+' '+s.name)}}
 const r=selected();if(r&&selection.k==='signals'){for(const b of signalLaneBindings(r.tags)){const a=map.roads.find(q=>q.id===b.way);if(!a)continue;const l=laneLayout(a,profile(a))[b.lane];if(!l)continue;const [o,width]=sampleLane(l,b.s),pt=laneWorld(a,b.s,o);line(lanePolyline(a,l),'#e4aa27',3);line([r.p,pt],'#aa5733',2,[3,3]);line([laneWorld(a,b.s,o-width/2),laneWorld(a,b.s,o+width/2)],'#ffed8a',4);dot(pt,'#ffb62e',5);}}
 if(r&&selection.k==='roads'&&laneEdit){const pr=profile(r),layout=laneLayout(r,pr),a=layout[lane];for(const [i,l] of layout.entries())if(i!==lane){line(lanePolyline(r,l),'#55ad96',1);for(const n of l.nodes)dot(laneWorld(r,n[0],n[1]),'#26a38b',3.5);}if(a){line(lanePolyline(r,a),'#f6c966',Math.max(2,scale*.1));a.nodes.forEach((n,j)=>dot(laneWorld(r,n[0],n[1]),j===laneVertex?'#ffbf43':'#5ee4c3',5));for(const target of laneLinkTargets(r,lane)){const b=laneLayout(target.road,profile(target.road))[target.lane],d=laneDirection(profile(target.road),target.lane),u=d===1?0:1,pt=laneWorld(target.road,u,sampleLane(b,u)[0]),dir=laneDirection(pr,lane),s=dir===1?1:0,pa=laneWorld(r,s,sampleLane(a,s)[0]);if(a.links?.some(x=>x.way===target.way&&x.lane===target.lane)){line([pa,pt],'#36e8ac',3);dot(pt,'#36e8ac',4)}else if(task?.kind==='laneConnect')dot(pt,'#ffe390',4)}}}
 if(r&&selection.k!=='routes'&&!(selection.k==='roads'&&laneEdit)){const p=pts(selection.k,r);p.forEach((a,i)=>{const [x,y]=pos(a);ctx.fillStyle=i===vertex?'#edb75d':'#fff';ctx.fillRect(x-4,y-4,8,8);ctx.strokeStyle='#365346';ctx.lineWidth=1;ctx.strokeRect(x-4,y-4,8,8)});if(selection.k==='roads'){const pr=profile(r);for(let i=1;i<pr.lanes;i++){dot(midpoint(offset(p,laneDivider(pr,i))),'#ffbd55',5);}}}
 if(task?.points?.length){line(task.points,'#dc9b3b',3,[5,3]);for(const p of task.points)dot(p,'#e1a550',5)}
 $('scale').textContent=Math.round(100/scale)+' m / 100 px';
}
function nearestSeg(p,ps){let best={d:Infinity,i:0,t:0,off:0};for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(l*l),0,1),q=[a[0]+t*dx,a[1]+t*dz],d=dist(q,p);if(d<best.d)best={d,i:i-1,t,off:((p[0]-q[0])*-dz+(p[1]-q[1])*dx)/l,q}}return best}
function inside(p,a){let b=false;for(let i=0,j=a.length-1;i<a.length;j=i++){const [x,y]=a[i],[X,Y]=a[j];if((y>p[1])!==(Y>p[1])&&p[0]<(X-x)*(p[1]-y)/(Y-y)+x)b=!b}return b}
function pick(p,k=active){let best=null,min=12/scale;for(const item of rendered){if(item.k!==k)continue;const {r,p:ps}=item;let d=ps.length===1?dist(ps[0],p):nearestSeg(p,ps).d;if(k==='buildings'||k==='land'){if(inside(p,ps))d=0}if(k==='roads'){const pr=profile(r);if(r.laneLayout){d=Math.min(...laneLayout(r,pr).map(a=>Math.max(0,nearestSeg(p,lanePolyline(r,a)).d-sampleLane(a,chainage(r,p).s)[1]/2)))}else d=Math.max(0,d-pr.width/2);}if(d<min){min=d;best={k,id:r.id}}}return best}
function setActive(k){laneEdit=false;active=k;visible.add(k);selection=null;task=null;routePreview=null;layerUI();present();draw();buttons()}
function layerUI(){$('layers').replaceChildren();for(const [k,n,color] of layers){const d=document.createElement('div');d.className='layer';const c=document.createElement('input');c.type='checkbox';c.checked=visible.has(k);c.title='Viditeľnosť';c.onchange=()=>{c.checked?visible.add(k):visible.delete(k);draw()};const b=button(n,()=>setActive(k));const span=document.createElement('span');span.className='dot';span.style.background=color;b.prepend(span);b.classList.toggle('active',active===k);d.append(c,b);$('layers').append(d)}}
function button(t,fn,cls=''){const b=document.createElement('button');b.textContent=t;b.className=cls;b.onclick=fn;return b}
function note(t){const a=document.createElement('div');a.className='muted';a.textContent=t;ins.append(a)}
function heading(t){const a=document.createElement('h3');a.textContent=t;ins.append(a)}
function field(name,value,fn,options=null,type='text'){const l=document.createElement('label');l.textContent=name;const x=document.createElement(options?'select':'input');if(options){for(const v of options){const [key,label]=Array.isArray(v)?v:[v,v];x.append(new Option(label,key))}if(!Array.from(x.options).some(o=>o.value===String(value??'')))x.append(new Option(value,value));}else{x.type=type;if(type==='number')x.step='any'}x.value=value??'';x.onchange=()=>{try{fn(x.value)}catch(e){msg(e.message);present()}};l.append(x);ins.append(l);return x}
const auto=['','Automaticky'],yes=[auto,['yes','Áno'],['no','Nie']],fwd=[['','Automaticky'],['forward','V smere cesty'],['backward','Proti smeru cesty']];
function tag(r,key,title,options=null,type='text'){return field(title,r.tags[key]??'',v=>change(()=>{if(v==='')delete r.tags[key];else r.tags[key]=v;capture(selection.k,r)}),options,type)}
function coord(k,r){const p=pts(k,r);if(p.length>1)field('Bod',vertex,v=>{vertex=+v;present();draw()},p.map((_,i)=>[String(i),'Bod '+(i+1)]));for(const [j,n] of [[0,'X (m)'],[1,'Z (m)']])field(n,p[vertex]?.[j]??p[0][j],v=>{if(v===''||!Number.isFinite(+v))throw Error('Zadaj číslo');const q=[...(p[vertex]||p[0])];q[j]=+v;change(()=>movePoint(k,r,vertex,q))},null,'number')}
function setWidths(r,pr,v){if(v.length!==pr.lanes||v.some(x=>x<2||x>8||!Number.isFinite(x)))throw Error('Šírky pruhov musia byť 2–8 m.');const total=v.reduce((a,b)=>a+b,0)+.5;if(total<pr.lanes*pr.minLaneWidth+.5-.005||total>36)throw Error('Celková šírka nezodpovedá cestnému profilu.');r.tags.width=fmt(total);r.tags['studio:lane_widths']=v.map(fmt).join('|');capture('roads',r)}
function addBusLane(r,dir){
 const pr=profile(r);if(pr.lanes>=8)return msg('Maximálne 8 pruhov.');if(pr.one&&dir!==(pr.reverse?-1:1))return msg('Nesprávny smer jednosmerky.');
 if(!pr.one&&pr.lanes===1)return msg('Najprv nastav obojsmernú cestu na dva samostatné pruhy.');
 change(()=>{const a=ensureLayout(r),i=dir===1?a.length:0,adj=a[dir===1?a.length-1:0],w=3.5,nodes=adj.nodes.map(([s,o,width])=>[s,o+dir*(width/2+w/2),w]);a.splice(i,0,{nodes,busOnly:true});r.tags.lanes=String(pr.lanes+1);r.tags.width=fmt(pr.width+w);const widths=[...(pr.customWidths||Array(pr.lanes).fill(pr.laneWidth))];widths.splice(i,0,w);r.tags['studio:lane_widths']=widths.map(fmt).join('|');if(!pr.one){r.tags['lanes:forward']=String(pr.forward+(dir===1?1:0));r.tags['lanes:backward']=String(pr.backward+(dir===-1?1:0));}
 const key=pr.one?'turn:lanes':dir===1?'turn:lanes:forward':'turn:lanes:backward',n=dir===1?pr.forward:pr.backward,turns=Array.from({length:n},(_,j)=>r.tags[key]?.split('|')[j]||'none');turns.push('none');r.tags[key]=turns.join('|');
 const markings=Array.from({length:pr.lanes-1},(_,j)=>pr.markings[j]||'');if(dir===1)markings.push('solid');else markings.unshift('solid');r.tags['studio:markings']=markings.join('|');
 if(i===0){for(const road of map.roads){let changed=false;for(const l of road.laneLayout||[])for(const b of l.links||[])if(b.way===r.id){b.lane++;changed=true;}if(changed)capture('roads',road);}for(const sig of map.trafficSigns){const bs=signalLaneBindings(sig.tags);let updated=false;for(const b of bs)if(b.way===r.id){b.lane++;updated=true;}if(updated){sig.tags['studio:lanes']=JSON.stringify(bs);capture('signals',sig);}}}
 lane=i;laneVertex=0;laneEdit=true;capture('roads',r);
 });
}
function roadInspector(r){const pr=profile(r);tag(r,'name','Názov');tag(r,'highway','Trieda cesty',['primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','residential','unclassified','living_street','service','track','motorway','motorway_link','trunk','trunk_link','pedestrian','footway','cycleway','path']);tag(r,'oneway','Smerovanie',[auto,['yes','Jednosmerná →'],['-1','Jednosmerná ←'],['no','Obojsmerná']]);tag(r,'junction','Križovatka',[auto,['roundabout','Kruhový objazd']]);tag(r,'bridge','Most',yes);tag(r,'layer','Výšková úroveň',null,'number');tag(r,'maxspeed','Rýchlosť (km/h)',['','10','20','30','40','50','60','70','80','90','110','130']);tag(r,'sidewalk','Chodník',[auto,'both','left','right','no']);tag(r,'lit','Automatické lampy',yes);tag(r,'surface','Povrch',['','asphalt','concrete','paving_stones','gravel','unpaved']);
 heading('Priečny profil · '+pr.lanes+' pruhov');note('V smere '+pr.forward+' · proti '+pr.backward+' · šírka '+fmt(pr.width)+' m');
 function count(key,n){field(key==='lanes'?'Počet pruhov':key==='lanes:forward'?'V smere':'Proti smeru',n,v=>change(()=>{if(r.laneLayout&&!confirm('Zmena počtu pruhov obnoví ich vlastné geometrie a spojenia. Pokračovať?'))return;delete r.laneLayout;r.tags[key]=v;delete r.tags['studio:lane_widths'];delete r.tags['studio:markings'];if(key==='lanes'){delete r.tags['lanes:forward'];delete r.tags['lanes:backward']}else if(!pr.one){let f=key==='lanes:forward'?+v:pr.forward,b=key==='lanes:backward'?+v:pr.backward;r.tags.lanes=String(f+b+pr.both);r.tags['lanes:forward']=String(f);r.tags['lanes:backward']=String(b)}capture('roads',r)}),Array.from({length:8},(_,i)=>String(i+1)))}
 count('lanes',pr.lanes);if(!pr.one&&pr.lanes>1){count('lanes:forward',pr.forward);count('lanes:backward',pr.backward)}
 if(!pr.one||!pr.reverse)ins.append(button('＋ BUS pruh v smere',()=>addBusLane(r,1)));if(!pr.one||pr.reverse)ins.append(button('＋ BUS pruh proti smeru',()=>addBusLane(r,-1)));
 field('Celá vozovka (m)',fmt(pr.width),v=>change(()=>{if(!Number.isFinite(+v)||+v<3.25||+v>36)throw Error('Rozsah šírky 3,25–36 m');r.tags.width=v;delete r.tags['studio:lane_widths'];capture('roads',r)}),null,'number');
 const widths=pr.customWidths||Array(pr.lanes).fill(pr.laneWidth);for(let i=0;i<pr.lanes;i++){
  const h=button('Pruh '+(i+1)+(pr.one?(pr.reverse?' ←':' →'):i<pr.backward?' ←':' →'),()=>{lane=i;laneVertex=0;laneEdit=true;present();draw()},'lane'+(i===lane?' active':''));ins.append(h);
  if(i!==lane)continue;
  field('Šírka pruhu (m)',fmt(widths[i]),v=>change(()=>{if(r.laneLayout){if(!Number.isFinite(+v)||+v<0||+v>8)throw Error('Šírka 0–8 m');r.laneLayout[i].nodes.forEach(n=>n[2]=+v);capture('roads',r)}else{const a=[...widths];a[i]=+v;setWidths(r,pr,a)}}),null,'number');
  const dir=pr.one?(pr.reverse?-1:1):i<pr.backward?-1:1,ti=pr.one?(dir===1?i:pr.lanes-1-i):dir===1?i-pr.backward-pr.both:pr.backward-1-i,turnKey=pr.one?'turn:lanes':dir===1?'turn:lanes:forward':'turn:lanes:backward';
  if(ti>=0)field('Povolený smer',r.tags[turnKey]?.split('|')[ti]||'',v=>change(()=>{const a=Array.from({length:dir===1?pr.forward:pr.backward},(_,j)=>r.tags[turnKey]?.split('|')[j]||'none');a[ti]=v||'none';r.tags[turnKey]=a.join('|');ensureLayout(r);capture('roads',r)}),[['','Bez obmedzenia'],...laneTypes,'merge_to_left','merge_to_right']);
  heading('Prístup a rýchlosť');field('Typ pruhu',laneLayout(r,pr)[i].busOnly?'bus':'general',v=>change(()=>{const a=ensureLayout(r)[i];if(v==='bus')a.busOnly=true;else delete a.busOnly;capture('roads',r)}),[['general','Bežný'],['bus','Vyhradený BUS']]);field('Limit pruhu (km/h)',laneLayout(r,pr)[i].speed??'',v=>change(()=>{const a=ensureLayout(r)[i];if(!v)delete a.speed;else{if(+v<5||+v>130)throw Error('5–130 km/h');a.speed=+v}capture('roads',r)}),[['','Podľa cesty'],...['10','20','30','40','50','60','70','80','90','110','130']]);
  heading('Geometria pruhu');const a=laneLayout(r,pr)[i];laneVertex=clamp(laneVertex,0,a.nodes.length-1);const n=a.nodes[laneVertex];
  ins.append(button(laneEdit?'Upraviť celú os cesty':'Upraviť uzly pruhu',()=>{laneEdit=!laneEdit;present();draw()},laneEdit?'active':''));
  if(laneEdit){field('Uzol pruhu',laneVertex,v=>{laneVertex=+v;present();draw()},a.nodes.map((n,j)=>[j,'Uzol '+(j+1)+' · '+fmt(n[0]*100)+' %']));field('Poloha pozdĺž úseku (%)',fmt(n[0]*100),v=>change(()=>{const b=ensureLayout(r)[i].nodes;if(laneVertex>0&&laneVertex<b.length-1)b[laneVertex][0]=clamp(+v/100,b[laneVertex-1][0]+.00001,b[laneVertex+1][0]-.00001);capture('roads',r)}),null,'number');field('Bočný posun (m)',fmt(n[1]),v=>change(()=>{ensureLayout(r)[i].nodes[laneVertex][1]=clamp(+v,-30,30);capture('roads',r)}),null,'number');field('Šírka v uzle (0 = zánik)',fmt(n[2]),v=>change(()=>{ensureLayout(r)[i].nodes[laneVertex][2]=clamp(+v,0,8);capture('roads',r)}),null,'number');
   ins.append(button('＋ Pridať uzol pruhu',()=>{task={kind:'laneNode'};msg('Klikni na miesto na pruhu.')}),button('Odobrať uzol pruhu',()=>change(()=>{const b=ensureLayout(r)[i].nodes;if(laneVertex===0||laneVertex===b.length-1)throw Error('Koncové uzly musia zostať.');b.splice(laneVertex,1);laneVertex--;capture('roads',r)})));
  }
  heading('Prepojenia pruhu');note(a.links===undefined?'Automatické prepojenia.':'Ručné prepojenia: '+a.links.length);
  const targets=laneLinkTargets(r,i);for(const t of a.links||[]){const label=targets.find(q=>q.way===t.way&&q.lane===t.lane)?.label||t.way+' / '+(t.lane+1);ins.append(button('× '+label,()=>change(()=>{const b=ensureLayout(r)[i];b.links=b.links.filter(x=>x.way!==t.way||x.lane!==t.lane);capture('roads',r)})))}
  if(targets.length)field('Pridať cieľový pruh','',v=>{if(!v)return;const t=targets[+v];change(()=>{const b=ensureLayout(r)[i];b.links??=[];if(!b.links.some(x=>x.way===t.way&&x.lane===t.lane))b.links.push({way:t.way,lane:t.lane});capture('roads',r)})},[['','Vyber pruh'],...targets.map((t,j)=>[String(j),t.label])]);
  ins.append(button('Spojiť kliknutím',()=>{laneEdit=true;task={kind:'laneConnect'};msg('Klikni na žltý vstupný uzol cieľového pruhu.');draw()}),button('Automatické prepojenia',()=>change(()=>{delete ensureLayout(r)[i].links;capture('roads',r)})),button('Uzavrieť všetky výjazdy',()=>change(()=>{ensureLayout(r)[i].links=[];capture('roads',r)})));
  heading('Šípky na vozovke');note(a.arrows===undefined?'Automaticky podľa smerov.':'Ručné šípky: '+a.arrows.length);
  const sel=field('Typ novej šípky','through',()=>{},laneTypes),size=field('Veľkosť šípky',1,()=>{},null,'number');ins.append(button('＋ Umiestniť šípku',()=>{task={kind:'laneArrow',type:sel.value,size:clamp(+size.value||1,.5,2)};laneEdit=true;msg('Klikni na miesto na pruhu.');draw()}));
  for(const [j,m] of (a.arrows||[]).entries()){field('Šípka '+(j+1)+' · poloha (%)',fmt(m.s*100),v=>change(()=>{ensureLayout(r)[i].arrows[j].s=clamp(+v/100,0,1);capture('roads',r)}),null,'number');field('Typ šípky '+(j+1),m.type,v=>change(()=>{ensureLayout(r)[i].arrows[j].type=v;capture('roads',r)}),laneTypes);field('Veľkosť šípky '+(j+1),m.size,v=>change(()=>{ensureLayout(r)[i].arrows[j].size=clamp(+v,.5,2);capture('roads',r)}),null,'number');ins.append(button('× Odstrániť šípku '+(j+1),()=>change(()=>{ensureLayout(r)[i].arrows.splice(j,1);capture('roads',r)})))}
  ins.append(button('Bez šípok',()=>change(()=>{ensureLayout(r)[i].arrows=[];capture('roads',r)})),button('Automatické šípky',()=>change(()=>{delete ensureLayout(r)[i].arrows;capture('roads',r)})));
  if(i<pr.lanes-1)field('Čiara k nasledujúcemu pruhu',pr.markings[i]||'',v=>change(()=>{const a=Array.from({length:pr.lanes-1},(_,j)=>pr.markings[j]||'');a[i]=v;r.tags['studio:markings']=a.join('|');capture('roads',r)}),[auto,['dashed','Prerušovaná'],['solid','Súvislá'],['none','Bez čiary']]);
 }
 note('Zelené uzly sú samostatné pre každý pruh. Koncové uzly majú pevnú pozdĺžnu polohu; šírka 0 m vytvorí zánik. Žlté body medzi pruhmi umožňujú ťahaním meniť šírku susedných pruhov. Platí pre celý vybraný úsek. Priebeh cesty meníš bielymi bodmi.');
}
function routeStopRows(r){return r.members.filter(m=>m.role.startsWith('stop'))}
function routeStopName(m){return map.stops.find(s=>s.id===m.ref)?.tags.name||m.ref}
function updateRoutePreview(){routePreview=null;if(selection?.k!=='routes')return;const r=selected();if(!r)return;try{routePreview=makeLineRoute({...map},r.id)}catch(e){$('status').textContent=e.message}}
function routeInspector(r){
 heading('Linková skupina');
 const groups=routeCatalog(map),group=groups.find(g=>g.id===r.tags['studio:catalog'])||groups.find(g=>g.ids.includes(r.id)),groupId=group?.id||r.tags['studio:catalog']||r.tags.ref||'';
 const choose=id=>{selection={k:'routes',id};updateRoutePreview();present();draw()};
 const groupOptions=groups.map(g=>[g.id,g.label+' · '+g.ids.length+' variantov']);
 if(!groupOptions.some(g=>g[0]===groupId))groupOptions.push([groupId,groupId+' · koncept']);
 field('Skupina linky',groupId,v=>{const g=groups.find(g=>g.id===v);if(g?.ids.length)choose(g.ids[0])},groupOptions);
 const siblings=map.routes.filter(a=>group?.ids.includes(a.id)||a.tags['studio:catalog']===groupId||a.id===r.id);
 field('Smer / variant',r.id,choose,siblings.map(a=>[a.id,(a.tags.name||a.id)+(a.tags['studio:disabled']==='yes'?' · vypnutý':'')]));
 note(siblings.length+' variantov · každý má vlastné zastávky a zácvik.');
 ins.append(button('Pridať variant do tejto skupiny',()=>createRouteVariant(r.tags.ref||groupId,groupId)));
 tag(r,'name','Názov smeru / variantu');
 field('Označenie linky',r.tags.ref||'',v=>{v=v.trim();if(!validLineRef(v))throw Error('Zadaj označenie, napr. X51 alebo 10A.');change(()=>{r.tags.ref=v;capture('routes',r)})});
 field('ID skupiny (preradenie variantu)',groupId,v=>{v=v.trim();if(!/^[a-zA-Z0-9_-]{1,30}$/.test(v)||['__proto__','constructor','prototype'].includes(v))throw Error('Neplatné ID skupiny');change(()=>{r.tags['studio:catalog']=v;capture('routes',r)})});
 tag(r,'studio:disabled','Vypnutá v hre',yes);
 note('Zmena poradia zastávok prepne smer na automatické vedenie po cestách. Cestné úseky môžeš zvoliť aj ručne.');
 const stoplist=routeStopRows(r);
 for(const [i,m] of stoplist.entries()){const d=document.createElement('div');d.className='stoprow';const t=document.createElement('span');t.textContent=(i+1)+'. '+routeStopName(m);
  const swap=j=>change(()=>{const a=routeStopRows(r);if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];r.members=[...a,...r.members.filter(m=>m.type==='w'&&!m.role)];r.tags['studio:auto']='yes';capture('routes',r)});
  d.append(t,button('↑',()=>swap(i-1)),button('↓',()=>swap(i+1)),button('×',()=>change(()=>{r.members=r.members.filter(x=>x!==m);r.tags['studio:auto']='yes';capture('routes',r)}),'danger'));ins.append(d)}
 const select=document.createElement('select');select.append(new Option('Vyber zastávku…',''));for(const st of [...map.stops].sort((a,b)=>(a.tags.name||'').localeCompare(b.tags.name||'','sk')))select.append(new Option((st.tags.name||'Bez názvu')+' · '+st.id,st.id));ins.append(select,button('Pridať zastávku',()=>{if(select.value)addRouteStop(r,map.stops.find(s=>s.id===select.value))}),button('Pridávať zastávky kliknutím',()=>{task={kind:'routeStop'};visible.add('stops');msg('Klikaj na zastávky v požadovanom poradí. Esc ukončí režim.');draw()}));
 heading('Vedenie po cestách');
 tag(r,'studio:auto','Spôsob vedenia',[['','Podľa zoznamu ciest'],['yes','Automaticky medzi zastávkami']]);
 ins.append(button('Prekresliť ručné vedenie',()=>{if(!confirm('Začať nový zoznam ciest pre tento smer?'))return;change(()=>{r.members=r.members.filter(m=>m.role.startsWith('stop'));delete r.tags['studio:auto'];capture('routes',r)});task={kind:'routeRoad'};visible.add('roads');msg('Klikaj na cesty v poradí jazdy. Esc ukončí režim.');draw()}),button('Pridať cestu kliknutím',()=>{task={kind:'routeRoad'};visible.add('roads');msg('Klikaj na cesty. Esc ukončí režim.');draw()}),button('Odobrať poslednú cestu',()=>change(()=>{const i=r.members.findLastIndex(m=>m.type==='w'&&!m.role);if(i>=0)r.members.splice(i,1);delete r.tags['studio:auto'];capture('routes',r)})));
 note(r.members.filter(m=>m.type==='w'&&!m.role).length+' cestných úsekov · '+(routePreview?Math.round(routePreview.length)+' m · '+routePreview.stops.length+' obslúžených zastávok':'Trasa zatiaľ nie je súvislá.'));
}
function addRouteStop(r,s){if(!s)return;change(()=>{r.members.push({type:s.type==='way'?'w':'n',ref:s.id,role:'stop'});r.tags['studio:auto']='yes';capture('routes',r)})}
function programInspector(r){
 const key='studio:controller',id=r.tags[key]||'',p=project.signalPrograms[id];
 field('Radič križovatky',id,v=>change(()=>{if(v)r.tags[key]=v;else delete r.tags[key];capture(selection.k,r)}),[['','Automaticky'],...Object.keys(project.signalPrograms).map(v=>[v,v])]);
 ins.append(button('＋ Nový radič',()=>{const v=prompt('ID križovatky (bez medzier)','K'+Date.now().toString(36));if(!v)return;if(!/^[a-zA-Z0-9_-]{1,80}$/.test(v)||['__proto__','constructor','prototype'].includes(v))return msg('Neplatné ID');change(()=>{project.signalPrograms[v]??=defaultSignalProgram();r.tags[key]=v;r.tags['studio:signalGroup']??='A';capture(selection.k,r)})}));
 tag(r,'studio:signalGroup','Signálna skupina (napr. A, B, P1)');
 if(!p)return;heading('Fázový plán · '+id);
 const modify=fn=>change(()=>{fn(p);});
 note('Rovnaká signálna skupina na rovnakom radiči má spoločný stav. V každej fáze zadaj skupiny, ktoré dostanú voľno.');
 for(const [i,f] of p.phases.entries()){
  heading('Fáza '+(i+1));field('Názov fázy',f.name,v=>modify(()=>f.name=v.slice(0,60)));field('Zelená (sekundy)',f.duration,v=>modify(()=>{f.duration=clamp(+v||3,3,180)}),null,'number');field('Voľné skupiny (oddeľ čiarkou)',f.groups.join(', '),v=>modify(()=>{const a=v.split(',').map(g=>g.trim()).filter(Boolean);if(a.some(g=>!/^[A-Za-z0-9_-]{1,50}$/.test(g)))throw Error('Neplatná skupina');f.groups=[...new Set(a)]}));
  ins.append(button('↑ Fáza '+(i+1),()=>modify(()=>{if(i>0)[p.phases[i-1],p.phases[i]]=[p.phases[i],p.phases[i-1]]})),button('↓ Fáza '+(i+1),()=>modify(()=>{if(i<p.phases.length-1)[p.phases[i+1],p.phases[i]]=[p.phases[i],p.phases[i+1]]})));
  if(p.phases.length>2)ins.append(button('Odstrániť fázu '+(i+1),()=>modify(()=>p.phases.splice(i,1)),'danger'));
 }
 ins.append(button('＋ Pridať fázu',()=>modify(()=>{if(p.phases.length>=24)throw Error('Najviac 24 fáz');p.phases.push({name:'Fáza '+(p.phases.length+1),duration:20,groups:[]})})));
 for(const [k,n] of [['yellow','Žltá (s)'],['allRed','Medzičas – všetky červené (s)'],['redYellow','Červená + žltá (s)'],['offset','Posun cyklu (s)']])field(n,p[k],v=>modify(()=>p[k]=k==='offset'?clamp(+v||0,-86400,86400):clamp(+v||1,1,12)),null,'number');
 heading('Nočný režim');note('V tomto intervale vozidlové signály blikajú na žlto, chodci sú zhasnutí. Prázdne obidve polia = trvalá prevádzka.');
 for(const [k,n] of [['nightStart','Od (HH:MM)'],['nightEnd','Do (HH:MM)']])field(n,p[k],v=>modify(()=>{if(v&&clockSeconds(v)===null)throw Error('Použi čas HH:MM');p[k]=v;if(v&&!p[k==='nightStart'?'nightEnd':'nightStart'])p[k==='nightStart'?'nightEnd':'nightStart']=k==='nightStart'?'06:00':'22:00';if(!v)p.nightStart=p.nightEnd='';}),null,'time');
 field('Čas náhľadu',previewClock,v=>{previewClock=v;present();draw()},null,'time');const t=clockSeconds(previewClock)??43200;for(const g of new Set([...p.phases.flatMap(f=>f.groups),r.tags['studio:signalGroup']||'A'])){const a=programPhase(p,g,t);note(g+' · '+({green:'zelená',red:'červená',amber:'žltá',redamber:'červená + žltá',flash:'blikajúca žltá'}[a.state])+(a.seconds?' · '+a.seconds+' s':''))}
 const groups=new Set(p.phases.flatMap(f=>f.groups));if(!groups.has(r.tags['studio:signalGroup']||'A'))note('Pozor: táto skupina nemá zelenú v žiadnej fáze.');
 note('Over konfliktné smery pred uložením – editor automaticky nezaručuje bezpečný fázový plán.');
}
function signalInspector(r){
 tag(r,'studio:kind','Typ semafora',[['vehicle','Vozidlový'],['pedestrian','Chodec'],['cycle','Cyklista'],['bus','MHD – biele svetlá'],auto]);
 tag(r,'studio:mount','Uchytenie',[['roadside','Pri ceste'],['overhead','Nad cestou – rameno'],auto]);
 tag(r,'studio:height','Výška hlavy (m)',null,'number');tag(r,'studio:yaw','Otočenie (°)',null,'number');tag(r,'studio:arrow','Šípka',[['','Bez šípky'],...laneTypes]);tag(r,'studio:countdown','Odpočtový displej',[['none','Bez'],['red','Červená'],['green','Zelená'],['both','Obe']]);
 tag(r,'direction','Riadený smer (automatika)',fwd);
 heading('Priradenie k cestám / pruhom');note('Klikni na jazdný pruh v mieste stopčiary. Poloha stĺpika zostáva samostatná.');
 const bindings=signalLaneBindings(r.tags);for(const [i,b] of bindings.entries()) {note((map.roads.find(a=>a.id===b.way)?.tags.name||b.way)+' · pruh '+(b.lane+1));field('Stopčiara '+(i+1)+' (%)',fmt(b.s*100),v=>change(()=>{bindings[i].s=clamp(+v/100,0,1);r.tags['studio:lanes']=JSON.stringify(bindings);capture('signals',r)}),null,'number');ins.append(button('Odpojiť pruh '+(i+1),()=>change(()=>{bindings.splice(i,1);r.tags['studio:lanes']=JSON.stringify(bindings);capture('signals',r)})))}
 ins.append(button('＋ Priradiť pruh kliknutím',()=>{task={kind:'signalLane'};visible.add('roads');msg('Klikni na pruh v mieste stopčiary.');draw()}));
 programInspector(r);
}
function present(){
 ins.replaceChildren();let r=selected(),k=selection?.k;
 $('title').textContent=r?(r.tags?.name||r.id):layers.find(l=>l[0]===active)[1];
 if(active==='routes'&&!r){const a=rows('routes');if(a.length){selection={k:'routes',id:a[0].id};updateRoutePreview();return present()}}
 if(!r){note('Klikni na prvok. Pridávanie vytvorí nový prvok vo vybranej vrstve.');return}
 if(k==='routes'){routeInspector(r);ins.append(button('Odstrániť smer / linku',()=>remove(r,k),'danger'));return}
 if(k==='roads')roadInspector(r);
 else if(k==='buildings'){tag(r,'name','Názov');tag(r,'building','Typ budovy',['yes','residential','apartments','house','detached','semidetached_house','terrace','dormitory','industrial','warehouse','retail','commercial','supermarket','garage','garages','service','school','church','hospital','train_station','roof']);tag(r,'building:levels','Podlažia',Array.from({length:20},(_,i)=>[String(i+1),String(i+1)]).concat([auto]));tag(r,'height','Výška (m)',null,'number');tag(r,'roof:shape','Strecha',[auto,['flat','Plochá'],['gabled','Sedlová']]);tag(r,'building:colour','Fasáda',[auto,'white','gray','brown','red','beige','green','blue','yellow','black']);tag(r,'roof:colour','Farba strechy',[auto,'gray','brown','red','black','beige']);}
 else if(k==='stops'){tag(r,'name','Názov zastávky');tag(r,'public_transport','Typ',[['platform','Nástupište'],['stop_position','Poloha vozidla'],auto]);tag(r,'highway','Označenie',[['bus_stop','Zastávka autobusu'],auto]);tag(r,'shelter','Prístrešok',yes);tag(r,'bench','Lavička',yes);heading('Linky v zastávke');const links=map.routes.filter(a=>routeStopRows(a).some(m=>m.ref===r.id));for(const a of links)ins.append(button((a.tags.ref||'?')+' · '+(a.tags.name||a.id),()=>{setActive('routes');selection={k:'routes',id:a.id};updateRoutePreview();present();draw()}));if(!links.length)note('Bez priradenia k linke');}
 else if(k==='signals')signalInspector(r);
 else if(k==='autoControls'){note('Skutočne vygenerovaný prvok hry · '+(autoInventory.revision===(project.mapRevision||'published')?'aktuálny inventár':'staršia revízia – spusti hru a obnov editor'));field('Aktívny',r.disabled?'no':'yes',v=>change(()=>{project.controlOverrides[r.id]={...project.controlOverrides[r.id],disabled:v==='no'}}),[['yes','Zapnutý'],['no','Vypnutý']]);field('Otočenie (°)',r.tags.yaw,v=>change(()=>{r.tags.yaw=v;capture(k,r)}),null,'number');ins.append(button('Obnoviť automatickú polohu a stav',()=>change(()=>delete project.controlOverrides[r.id])));note('Presuň stĺpik ťahaním. Riadený smer a stopčiara sa neposunú.');if(r.kind==='signal'&&!r.id.startsWith('ped:'))ins.append(button('Vlastný semafor z automatického',()=>{const a=map.roads.find(a=>a.id===r.way);if(!a)return msg('Cesta už neexistuje.');const pr=profile(a),bs=laneLayout(a,pr).map((_,i)=>({way:a.id,lane:i,s:chainage(a,r.stop).s})).filter(b=>laneDirection(pr,b.lane)===r.dir);change(()=>{const m={id:id(),p:[...r.p],tags:{highway:'traffic_signals','studio:kind':'vehicle','studio:mount':'roadside','studio:countdown':'both','studio:lanes':JSON.stringify(bs)}};project.controlOverrides[r.id]={...project.controlOverrides[r.id],disabled:true};capture('signals',m);active='signals';selection={k:'signals',id:m.id};visible.add('signals');});}));heading('Geometria');coord(k,r);return;}
 else if(k==='trafficSigns'){field('Druh značky',r.tags.highway==='stop'?'stop':r.tags.highway==='give_way'?'give_way':r.tags['studio:sign']||'',v=>change(()=>{delete r.tags.highway;delete r.tags['studio:sign'];if(['stop','give_way'].includes(v))r.tags.highway=v;else r.tags['studio:sign']=v;capture(k,r)}),[auto,['stop','STOP'],['give_way','Daj prednosť'],['priority','Hlavná cesta'],['endpriority','Koniec hlavnej'],['speed','Obmedzenie rýchlosti'],['crosswalk','Priechod pre chodcov'],['lanes','Smery jazdných pruhov'],['noentry','Zákaz vjazdu'],['prohibited','Zákaz vjazdu vozidiel'],['buslane','Vyhradený BUS'],['parking','Parkovanie'],['oneway','Jednosmerná cesta'],['warning','Nebezpečenstvo'],['roadworks','Práce na ceste'],['narrow','Zúženie'],['children','Deti'],['cycleway','Cyklistická cesta'],['roundabout','Kruhový objazd'],['noovertaking','Zákaz predchádzania'],['endlimit','Koniec obmedzenia']]);if(r.tags['studio:sign']==='lanes'){const a=(r.tags['studio:laneSign']||'through|through').split('|').slice(0,8);field('Počet pruhov značky',a.length,v=>change(()=>{r.tags['studio:laneSign']=Array.from({length:+v},(_,i)=>a[i]||'through').join('|');capture(k,r)}),Array.from({length:8},(_,i)=>String(i+1)));a.forEach((v,i)=>field('Pruh na značke '+(i+1),v,n=>change(()=>{a[i]=n;r.tags['studio:laneSign']=a.join('|');capture(k,r)}),[...laneTypes,['opposite','Protismer'],['merge_to_left','Zbiehanie vľavo'],['merge_to_right','Zbiehanie vpravo'],['bus','BUS']]));}tag(r,'studio:exact','Presná poloha stĺpika',yes);tag(r,'direction','Smer platnosti',fwd);if(r.tags['studio:sign']==='speed')tag(r,'maxspeed','Rýchlosť',['30','40','50','60','70','80','90']);note('Bod označuje miesto na ceste. Hra automaticky umiestni stĺpik k bezpečnému okraju. Rýchlostný limit jazdy sa nastavuje na ceste.');}
 else if(k==='crossings'){tag(r,'crossing','Typ priechodu',['uncontrolled','traffic_signals','unmarked','marked',auto]);tag(r,'crossing:markings','Vodorovné značenie',yes);if(r.tags.crossing==='traffic_signals')programInspector(r);}
 else if(k==='trees'){tag(r,'species','Druh',[auto,['Betula','Breza'],['Salix','Vŕba'],['Populus','Topoľ'],['Pinus','Borovica'],['Tilia','Lipa']]);tag(r,'leaf_type','Typ listov',[auto,'broadleaved','needleleaved']);tag(r,'height','Výška (m)',null,'number');tag(r,'diameter_crown','Priemer koruny (m)',null,'number')}
 else if(k==='streetProps'){field('Mobiliár',r.tags.highway==='street_lamp'?'lamp':r.tags.amenity||r.tags.leisure||'',v=>change(()=>{delete r.tags.highway;delete r.tags.amenity;delete r.tags.leisure;if(v==='lamp'){r.tags.highway='street_lamp';r.tags['studio:lamp']='modern';r.tags.height='6'}else if(v==='playground')r.tags.leisure=v;else r.tags.amenity=v;capture(k,r)}),[['lamp','Lampa'],['bench','Lavička'],['fountain','Fontána'],['waste_basket','Kôš'],['playground','Ihrisko']]);if(r.tags.highway==='street_lamp'){tag(r,'studio:lamp','Model lampy',[['modern','Moderná'],['historic','Staršia'],['arterial','Veľká cestná']]);tag(r,'height','Výška (m)',null,'number');tag(r,'direction','Orientácia ramena (°)',null,'number')}}
 else if(k==='rail'){tag(r,'railway','Koľaj',['rail','light_rail','tram']);tag(r,'tunnel','Tunel',yes);tag(r,'bridge','Most',yes)}
 else if(k==='barrier'){tag(r,'barrier','Typ',['fence','hedge','wall']);tag(r,'height','Výška (m)',null,'number')}
 else if(k==='land'){tag(r,'landuse','Povrch / využitie',[auto,'grass','forest','residential','industrial','orchard','meadow']);tag(r,'natural','Prírodný povrch',[auto,'wood','scrub','water','grassland']);tag(r,'studio:no_vegetation','Potlačiť automatickú vegetáciu',yes)}
 else if(k==='railCrossings'){tag(r,'crossing:barrier','Závory',[auto,'yes','no','half','double_half','full']);tag(r,'crossing:light','Svetlá',yes);tag(r,'crossing:bell','Zvuk',yes)}
 else if(k==='spawns'){tag(r,'name','Názov štartu');tag(r,'yaw','Orientácia (° od severu)',null,'number');note('Štartovací bod sa zobrazí vo Voľnej jazde. Umiestni ho na vozovku.')}
 else if(k==='placements'){field('Model',r.asset,v=>change(()=>{r.asset=v;capture(k,r)}),project.assets.filter(a=>a.kind==='object').map(a=>[a.id,a.name]));field('Otočenie (°)',r.rotation,v=>change(()=>{r.rotation=+v;capture(k,r)}),null,'number');field('Mierka',r.scale,v=>change(()=>{r.scale=+v;capture(k,r)}),null,'number')}
 heading('Geometria');coord(k,r);if(!pointKeys.has(k)){
 ins.append(button('Pridať vrchol do úseku',()=>{task={kind:'insert'};msg('Klikni na čiaru medzi dvoma bodmi.')}),button('Odobrať vybraný vrchol',()=>change(()=>{const min=k==='buildings'||k==='land'?3:2;if(r.p.length<=min)throw Error('Minimálny počet bodov je '+min);if(k==='roads'&&topology.get(r.n[vertex])?.some(([a])=>a!==r))throw Error('Spoločný uzol najprv odpoj.');r.p.splice(vertex,1);if(k==='roads')r.n.splice(vertex,1);vertex=Math.max(0,vertex-1);capture(k,r)})));
 if(k==='roads'){ins.append(button('Pripojiť vybraný uzol',()=>{task={kind:'connect'};msg('Klikni na uzol druhej cesty v rovnakej úrovni.')}),button('Odpojiť vybraný uzol',()=>change(()=>{r.n[vertex]=id();capture(k,r)})),button('Rozdeliť cestu v bode',()=>splitRoad(r)),button('Zaobliť vybraný roh',()=>roundCorner(r)));note('Spoločné body sa presúvajú spolu. Rozdelenie zachová prepojenie a aktualizuje linkové relácie.')}
 }
 ins.append(button('Odstrániť prvok',()=>remove(r,k),'danger'));
}
function remove(r,k){if(k==='autoControls')return change(()=>{project.controlOverrides[r.id]={...project.controlOverrides[r.id],disabled:true}});
 if(k==='routes'&&['13634389','13634388'].includes(r.id))return msg('Zácvik vyžaduje oba smery linky 10. Ich geometriu môžeš upraviť.');
 if(k==='stops'&&map.routes.some(a=>routeStopRows(a).some(m=>m.ref===r.id)))return msg('Najprv odober zastávku zo všetkých linkových relácií.');
 if(k==='roads'&&map.routes.some(a=>a.members.some(m=>m.type==='w'&&!m.role&&m.ref===r.id)))return msg('Najprv odober cestu z vedenia liniek.');
 if(!confirm('Odstrániť '+(r.tags?.name||r.id)+'?'))return;
 change(()=>{if(k==='placements')project.placements=project.placements.filter(a=>a.id!==r.id);else {project.edits[landKey(k)][r.id]=null;if(k==='signals')project.edits.signals[r.id]=null}selection=null});
}
function movePoint(k,r,i,p){p=round(p);if(k==='roads'){for(const [a,j] of topology.get(r.n[i])||[[r,i]]){a.p[j]=p;capture(k,a)}}
 else if(k==='placements'){r.x=p[0];r.z=p[1];capture(k,r)}
 else if(pointKeys.has(k)){r.p=p;capture(k,r)}
 else{r.p[i]=p;capture(k,r)}}
function nearestNode(p,exclude){let best=null,d=10/scale;for(const [n,list] of topology){if(n===exclude)continue;const [r,i]=list[0],dd=dist(p,r.p[i]);if(dd<d){best={n,p:r.p[i],r};d=dd}}return best}
function roundCorner(r){const i=vertex;if(i<=0||i>=r.p.length-1)return msg('Vyber vnútorný bod.');if(topology.get(r.n[i])?.some(([a])=>a!==r))return msg('Spoločný uzol križovatky nemožno zaobliť.');const A=r.p[i-1],B=r.p[i],C=r.p[i+1],d=Math.min(8,dist(A,B)*.33,dist(B,C)*.33),mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],a=mix(B,A,d/(dist(A,B)||1)),c=mix(B,C,d/(dist(B,C)||1)),p=Array.from({length:7},(_,j)=>{const t=j/6;return round(mix(mix(a,B,t),mix(B,c,t),t))});change(()=>{r.p.splice(i,1,...p);r.n.splice(i,1,...p.map(()=>id()));vertex=i+3;capture('roads',r)})}
function splitRoad(r){if(vertex<=0||vertex>=r.p.length-1)return msg('Vyber vnútorný bod cesty.');change(()=>{
 const pr=profile(r),st=wayStations(r),cut=st[vertex]/st.at(-1),next={...structuredClone(r),id:id(),p:r.p.slice(vertex),n:r.n.slice(vertex)};
 if(r.laneLayout){
  const left=[],right=[];
  for(const [i,l] of r.laneLayout.entries()){
   const [o,w]=sampleLane(l,cut),a={nodes:[...l.nodes.filter(n=>n[0]<cut).map(n=>[n[0]/cut,n[1],n[2]]),[1,o,w]]},b={nodes:[[0,o,w],...l.nodes.filter(n=>n[0]>cut).map(n=>[(n[0]-cut)/(1-cut),n[1],n[2]])]},dir=laneDirection(pr,i);
   if(l.arrows!==undefined){a.arrows=l.arrows.filter(m=>m.s<cut).map(m=>({...m,s:m.s/cut}));b.arrows=l.arrows.filter(m=>m.s>=cut).map(m=>({...m,s:(m.s-cut)/(1-cut)}))}
   if(dir===1){if(l.links!==undefined)b.links=l.links;a.links=[{way:next.id,lane:i}]}else if(dir===-1){if(l.links!==undefined)a.links=l.links;b.links=[{way:r.id,lane:i}]}
   for(const k of ['speed','busOnly'])if(l[k]!==undefined)a[k]=b[k]=l[k];left.push(a);right.push(b);
  }r.laneLayout=left;next.laneLayout=right;
  // Turn restrictions belong to the outgoing end of each directed carriageway.
  const clearTurns=(road,dir)=>{const key=dir===1?'turn:lanes:forward':'turn:lanes:backward';delete road.tags[key];if(pr.one)delete road.tags['turn:lanes'];};
  r.tags.lanes=String(pr.lanes);next.tags.lanes=String(pr.lanes);
  if(!pr.one){for(const a of [r,next]){a.tags['lanes:forward']=String(pr.forward);a.tags['lanes:backward']=String(pr.backward)}}
  if(!pr.one||!pr.reverse)clearTurns(r,1);
  if(!pr.one||pr.reverse)clearTurns(next,-1);
  for(const a of map.roads){if(a===r||!a.laneLayout)continue;let changed=false;for(const l of a.laneLayout)for(const t of l.links||[])if(t.way===r.id&&laneDirection(pr,t.lane)===-1){t.way=next.id;changed=true}if(changed)capture('roads',a)}
 }
 for(const sig of map.trafficSigns){const bs=signalLaneBindings(sig.tags);let updated=false;for(const b of bs)if(b.way===r.id){if(b.s>cut){b.way=next.id;b.s=(b.s-cut)/(1-cut)}else b.s=b.s/cut;updated=true;}if(updated){sig.tags['studio:lanes']=JSON.stringify(bs);capture('signals',sig);}}
 r.p=r.p.slice(0,vertex+1);r.n=r.n.slice(0,vertex+1);capture('roads',r);capture('roads',next);for(const route of map.routes){if(route.members.some(m=>m.type==='w'&&!m.role&&m.ref===r.id)){route.members=route.members.flatMap(m=>m.type==='w'&&!m.role&&m.ref===r.id?[m,{...m,ref:next.id}]:[m]);capture('routes',route)}}
 vertex=0;laneVertex=0;
});}
function createRouteVariant(ref,group=ref){
 if(!validLineRef(ref)||!/^[a-zA-Z0-9_-]{1,30}$/.test(group)||['__proto__','constructor','prototype'].includes(group))return msg('Zadaj platné označenie linky (napr. X51).');
 const name=prompt('Názov smeru / variantu','Nový variant '+ref);if(name===null)return;
 if(!name.trim())return msg('Zadaj názov variantu.');
 change(()=>{const r={id:id(),tags:{name:name.trim(),ref,route:'bus','studio:catalog':group,'studio:auto':'yes'},members:[]};capture('routes',r);selection={k:'routes',id:r.id}});
 task={kind:'routeStop'};visible.add('stops');msg('Klikaj na zastávky variantu. Esc ukončí pridávanie.');draw();
}
function addStart(){if(active==='autoControls')return msg('Automatické prvky vytvorí hra. Použi vrstvu Značky alebo Semafory.');selection=null;routePreview=null;task=null;
 if(active==='routes'){
  const ref=prompt('Označenie linky (napr. X51 alebo 10A)','60')?.trim();if(!ref)return;
  return createRouteVariant(ref);
 }
 if(active==='placements'&&!project.assets.some(a=>a.kind==='object'))return msg('Najprv importuj objekt GLB v štúdiu.');
 task={kind:'add',points:[]};present();buttons();msg(pointKeys.has(active)?'Klikni na novú polohu.':'Klikaj na body tvaru a stlač Dokončiť.');draw();}
function create(points){const k=active,p=points.map(round),r={id:id(),p:pointKeys.has(k)?p[0]:p,tags:{}};
 if(p.some((a,i)=>i>0&&dist(a,p[i-1])<.1))return msg('Dva susedné body sú príliš blízko.');
 if(k==='roads'){r.tags={highway:'residential',lanes:'2',maxspeed:'50',surface:'asphalt'};r.n=p.map((q,i)=>{const a=nearestNode(q);if(a&&Number(a.r.tags.layer||0)===0){r.p[i]=a.p;return a.n}return id()})}
 if(k==='buildings')r.tags={building:'yes','building:levels':'1'};
 if(k==='stops'){r.type='node';r.tags={name:'Nová zastávka',highway:'bus_stop',public_transport:'platform'}}
 if(k==='trafficSigns')r.tags={highway:'give_way',direction:'forward'};
 if(k==='signals')r.tags={highway:'traffic_signals',direction:'forward','studio:kind':'vehicle','studio:mount':'roadside','studio:countdown':'none'};
 if(k==='crossings')r.tags={crossing:'uncontrolled','crossing:markings':'yes'};
 if(k==='trees')r.tags={species:'Tilia',height:'7'};
 if(k==='streetProps')r.tags={highway:'street_lamp','studio:lamp':'modern',height:'6',direction:'0'};
 if(k==='spawns')r.tags={name:'Vlastný štart',yaw:'0'};
 if(k==='railCrossings')r.tags={railway:'level_crossing','crossing:light':'yes'};
 if(k==='rail'||k==='barrier'||k==='land'){r.kind=k;r.tags=k==='rail'?{railway:'rail'}:k==='barrier'?{barrier:'fence'}:{landuse:'grass'}}
 if(k==='placements'){delete r.p;delete r.tags;Object.assign(r,{asset:project.assets.find(a=>a.kind==='object').id,x:p[0][0],z:p[0][1],rotation:0,scale:1})}
 task=null;vertex=0;lane=0;change(()=>{if(k==='placements')project.placements.push(r);capture(k,r);selection={k,id:r.id}});buttons();
}
function clickTask(p){const r=selected(),k=selection?.k;
 if(task.kind==='add'){if(pointKeys.has(active))create([p]);else{task.points.push(round(p));buttons();draw()}return}
 if(task.kind==='routeStop'){const a=pick(p,'stops');if(a){addRouteStop(r,rows('stops').find(s=>s.id===a.id));}return}
 if(task.kind==='signalLane'){task=null;const hit=pick(p,'roads'),a=hit&&map.roads.find(q=>q.id===hit.id);if(!a)return msg('Vyber pruh.');const pr=profile(a),ls=laneLayout(a,pr);let i=0,d=Infinity;ls.forEach((l,j)=>{const v=nearestSeg(p,lanePolyline(a,l)).d;if(v<d){d=v;i=j}});if(!laneDirection(pr,i))return msg('Vyber smerový pruh.');change(()=>{const b=signalLaneBindings(r.tags),s=chainage(a,p).s;if(b.length>=24)throw Error('Najviac 24 priradení na hlavu');if(!b.some(x=>x.way===a.id&&x.lane===i))b.push({way:a.id,lane:i,s});r.tags['studio:lanes']=JSON.stringify(b);r.tags['studio:kind']??='vehicle';capture('signals',r)});return}
 if(task.kind==='laneNode'){task=null;change(()=>{const b=ensureLayout(r)[lane].nodes,q=chainage(r,p);if(q.s<.00001||q.s>.99999||b.some(n=>Math.abs(n[0]-q.s)<.00001))throw Error('Vyber miesto medzi existujúcimi uzlami.');const width=sampleLane({nodes:b},q.s)[1];b.push([q.s,q.off,width]);b.sort((a,b)=>a[0]-b[0]);laneVertex=b.findIndex(n=>n[0]===q.s);capture('roads',r)});return}
 if(task.kind==='laneArrow'){const t=task;task=null;change(()=>{const a=ensureLayout(r)[lane];a.arrows??=[];a.arrows.push({s:chainage(r,p).s,type:t.type,size:t.size});capture('roads',r)});return}
 if(task.kind==='laneConnect'){task=null;let best=null,dd=16/scale;for(const t of laneLinkTargets(r,lane)){const pr=profile(t.road),a=laneLayout(t.road,pr)[t.lane],s=laneDirection(pr,t.lane)===1?0:1,pt=laneWorld(t.road,s,sampleLane(a,s)[0]),d=dist(pt,p);if(d<dd){best=t;dd=d}}if(!best)return msg('Vyber vstupný uzol pruhu na spoločnom cestnom uzle.');change(()=>{const a=ensureLayout(r)[lane];a.links??=[];if(!a.links.some(x=>x.way===best.way&&x.lane===best.lane))a.links.push({way:best.way,lane:best.lane});capture('roads',r)});return}
 if(task.kind==='routeRoad'){const a=pick(p,'roads');if(a)change(()=>{r.members.push({type:'w',ref:a.id,role:''});delete r.tags['studio:auto'];capture('routes',r)});return}
 if(task.kind==='insert'){task=null;const n=nearestSeg(p,r.p);change(()=>{r.p.splice(n.i+1,0,round(p));if(k==='roads')r.n.splice(n.i+1,0,id());vertex=n.i+1;capture(k,r)});return}
 if(task.kind==='connect'){task=null;const n=nearestNode(p,r.n[vertex]);if(!n||Number(n.r.tags.layer||0)!==Number(r.tags.layer||0))return msg('Vyber uzol v rovnakej výškovej úrovni.');change(()=>{r.n[vertex]=n.n;r.p[vertex]=n.p;capture(k,r)});}
}
function setMode(m){mode=m;$('select').classList.toggle('active',m==='select');$('pan').classList.toggle('active',m==='pan')}
can.onpointerdown=e=>{
 if(!map)return;const p=point(e),q=world(p);can.setPointerCapture(e.pointerId);
 if(task){drag={kind:'task',p};return}
 if(e.button===1||e.button===2||space||mode==='pan'){drag={kind:'pan',p,center:[...center]};return}
 let r=selected(),k=selection?.k;
 if(r&&k==='roads'&&laneEdit){const ls=laneLayout(r,profile(r));let best=null,dd=10;for(const [i,a] of ls.entries())for(let j=0;j<a.nodes.length;j++){const n=a.nodes[j],d=dist(pos(laneWorld(r,n[0],n[1])),p);if(d<dd){best={i,j};dd=d}}if(best){lane=best.i;laneVertex=best.j;drag={kind:'laneNode',p,q,r,k,j:best.j,i:best.i,before:snapState()};return}}
 if(r&&k!=='routes'&&!(k==='roads'&&laneEdit)){const ps=pts(k,r);for(let i=0;i<ps.length;i++)if(dist(pos(ps[i]),p)<9){vertex=i;drag={kind:'vertex',p,q,r,k,i,before:snapState()};return}
  if(k==='roads'){const pr=profile(r);for(let i=1;i<pr.lanes;i++)if(dist(pos(midpoint(offset(ps,laneDivider(pr,i)))),p)<10){drag={kind:'lane',p,q,r,k,i,pr,before:snapState()};return}}
  if(pointKeys.has(k)&&['spawns','placements','streetProps'].includes(k)){const yaw=+(r.rotation??r.tags?.yaw??r.tags?.direction??0),a=yaw*Math.PI/180,pt=pos(ps[0]);if(dist(p,[pt[0]+Math.sin(a)*35,pt[1]-Math.cos(a)*35])<12){drag={kind:'rotate',p,q,k,r,before:snapState()};return}}
 }
 const hit=pick(q);if(hit){selection=hit;r=selected();k=hit.k;vertex=0;lane=0;if(k==='roads'){const pr=profile(r),off=nearestSeg(q,r.p).off;laneVertex=0;lane=clamp(Array.from({length:pr.lanes},(_,i)=>i).find(i=>off<=laneDivider(pr,i+1))??pr.lanes-1,0,pr.lanes-1);if(r.laneLayout){let d=Infinity;laneLayout(r,pr).forEach((a,i)=>{const v=nearestSeg(q,lanePolyline(r,a)).d;if(v<d){d=v;lane=i}})}laneEdit=true;}
  if(pointKeys.has(k))drag={kind:'vertex',p,q,r,k,i:0,before:snapState()};else if(k!=='roads')drag={kind:'shape',p,q,r,k,original:r.p.map(p=>[...p]),before:snapState()};else drag={kind:'pan',p,center:[...center]};present();draw();
 }else{if(active!=='routes'){selection=null;present()}drag={kind:'pan',p,center:[...center]};draw()}
};
can.onpointermove=e=>{const p=point(e),q=world(p);$('coords').textContent='X '+fmt(q[0])+'   Z '+fmt(q[1]);if(!drag)return;if(dist(p,drag.p)<3&&!drag.moved)return;drag.moved=true;
 if(drag.kind==='pan'){center=[drag.center[0]-(p[0]-drag.p[0])/scale,drag.center[1]-(p[1]-drag.p[1])/scale]}
 else if(drag.kind==='shape'){drag.r.p=drag.original.map(a=>round([a[0]+q[0]-drag.q[0],a[1]+q[1]-drag.q[1]]));capture(drag.k,drag.r)}
 else if(drag.kind==='laneNode')nodeMove(drag.r,drag.i,drag.j,q);
 else if(drag.kind==='vertex')movePoint(drag.k,drag.r,drag.i,q);
 else if(drag.kind==='rotate'){const a=pts(drag.k,drag.r)[0],yaw=(Math.atan2(q[0]-a[0],a[1]-q[1])*180/Math.PI+360)%360;if(drag.k==='placements')drag.r.rotation=+fmt(yaw);else drag.r.tags[drag.k==='spawns'?'yaw':'direction']=fmt(yaw);capture(drag.k,drag.r)}
 else if(drag.kind==='lane'){const {r,pr,i}=drag,v=[...(pr.customWidths||Array(pr.lanes).fill(pr.laneWidth))],delta=nearestSeg(q,r.p).off-laneDivider(pr,i),d=clamp(delta,Math.max(2-v[i-1],v[i]-8),Math.min(8-v[i-1],v[i]-2));v[i-1]+=d;v[i]-=d;try{setWidths(r,pr,v)}catch{}}
 draw();
};
can.onpointerup=e=>{if(!drag)return;const d=drag;drag=null;if(d.kind==='task'&&!d.moved)return clickTask(world(point(e)));if(d.before&&d.moved){remember(d.before);rebuild();present();draw();msg('Neuložené zmeny')}else if(d.kind==='vertex'||d.kind==='lane'||d.kind==='laneNode'){present();draw()}};
can.onpointercancel=()=>{if(drag?.before){project=drag.before;rebuild();present();draw()}drag=null};can.oncontextmenu=e=>e.preventDefault();
function zoom(f,p=[w/2,h/2]){const a=world(p);scale=clamp(scale*f,.025,25);const b=world(p);center[0]+=a[0]-b[0];center[1]+=a[1]-b[1];draw()}
can.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001),point(e))},{passive:false});
$('plus').onclick=()=>zoom(1.5);$('minus').onclick=()=>zoom(1/1.5);$('fit').onclick=()=>{center=[-350,-400];scale=.105;draw()};
$('select').onclick=()=>setMode('select');$('pan').onclick=()=>setMode('pan');$('new').onclick=addStart;$('finish').onclick=()=>{if(task?.points)create(task.points)};$('cancel').onclick=()=>{task=null;buttons();msg('Výber');draw()};
$('undo').onclick=()=>applyHistory(true);$('redo').onclick=()=>applyHistory(false);
$('hide').onclick=()=>{$('right').hidden=true;$('show').hidden=false};$('show').onclick=()=>{$('right').hidden=false;$('show').hidden=true};
$('find').onclick=()=>{const q=$('search').value.toLowerCase().trim();if(!q)return;for(const k of [active,...layers.map(x=>x[0])]){const r=rows(k).find(a=>(a.tags?.name||'').toLowerCase().includes(q)||(a.tags?.ref||'').toLowerCase()===q||a.id===q);if(r){setActive(k);selection={k,id:r.id};vertex=0;lane=0;laneVertex=0;laneEdit=k==='roads'&&!!r.laneLayout;updateRoutePreview();const p=k==='routes'?routePreview?.stops[0]?.p:pts(k,r)[0];if(p){center=[...p];scale=Math.max(scale,1)}present();draw();return}}msg('Nenašlo sa.')};
$('search').onkeydown=e=>{if(e.key==='Enter')$('find').click()};
function validate(){
 const p=validateProject(project);
 for(const sig of map.trafficSigns.filter(r=>r.tags.highway==='traffic_signals'))for(const b of signalLaneBindings(sig.tags)){const r=map.roads.find(r=>r.id===b.way);if(!r||b.lane>=profile(r).lanes||!laneDirection(profile(r),b.lane))throw Error('Neplatné priradenie semafora '+sig.id);}
 
 for(const id of Object.keys(p.edits.roads)){const r=map.roads.find(a=>a.id===id);if(!r)continue;if(r.p.some((a,i)=>i&&dist(a,r.p[i-1])<.05))throw Error('Nulová dĺžka cesty '+id);if(r.tags['studio:lane_widths']&&!profile(r).customWidths)throw Error('Šírky pruhov nezodpovedajú vozovke '+id);if(r.laneLayout){const pr=profile(r);if(r.laneLayout.length!==pr.lanes)throw Error('Počet ručných pruhov nezodpovedá profilu '+id);const nodes=[...new Set(r.laneLayout.flatMap(a=>a.nodes.map(n=>n[0])))];for(const s of nodes){const v=r.laneLayout.map(a=>sampleLane(a,s));if(v.some((a,i)=>i&&a[0]<v[i-1][0]-.01))throw Error('Pruhy sa krížia na ceste '+id);}for(let i=0;i<pr.lanes;i++)if(r.laneLayout[i].links?.some(t=>!laneLinkTargets(r,i).some(b=>b.way===t.way&&b.lane===t.lane)))throw Error('Neplatné prepojenie pruhu '+id+' / '+(i+1));}}
 // Verify only affected/new relations, preserving existing imperfect OSM data.
 const changedRoads=new Set(Object.keys(p.edits.roads)),changedStops=new Set(Object.keys(p.edits.stops));
 const checked=new Set(Object.keys(p.edits.routes));
 for(const r of map.routes.filter(a=>checked.has(a.id)&&a.tags['studio:disabled']!=='yes')){if(!validLineRef(r.tags.ref||''))throw Error('Neplatné číslo linky '+r.id);if(r.tags['studio:catalog']&&!/^[a-zA-Z0-9_-]{1,30}$/.test(r.tags['studio:catalog']))throw Error('Neplatná skupina linky');if(!r.tags.name)throw Error('Chýba názov trasy');try{makeLineRoute({...map},r.id)}catch(e){throw Error('Linka '+r.tags.ref+' · '+e.message)}}
 if(!routeCatalog(map).some(a=>a.id==='10'&&a.ids.includes('13634389')&&a.ids.includes('13634388')))throw Error('Zácvik vyžaduje oba smery linky 10.');
 try{makeLineRoute(map,'13634389');makeLineRoute(map,'13634388')}catch(e){throw Error('Zácvik – trasa 10 je nepriechodná: '+e.message)}
 return p;
}
async function save(){const p=validate();const latest=await getProject();latest.edits=p.edits;latest.placements=p.placements;latest.signalPrograms=p.signalPrograms;latest.controlOverrides=p.controlOverrides;project=await saveProject(latest);dirty=false;msg('Uložené · revízia '+project.mapRevision.slice(0,8)+' · '+Object.values(project.edits).reduce((n,a)=>n+Object.keys(a).length,0)+' úprav. Obnov hru.');return project}
$('save').onclick=async()=>{try{await save()}catch(e){msg('NEULOŽENÉ: '+e.message);if(typeof alert==='function')alert('Mapa nebola uložená: '+e.message)}};$('export').onclick=async()=>{try{await exportProject(await save());msg('Projektový ZIP pripravený.')}catch(e){msg(e.message)}};
$('load').onclick=()=>$('loadDialog').showModal();function load(p){remember();project=p;try{const inv=globalThis.localStorage?.getItem('martin-sim-control-inventory-v1');if(inv)autoInventory=JSON.parse(inv)}catch{}dirty=true;selection=null;task=null;rebuild();present();draw();buttons();$('loadDialog').close()}
$('reload').onclick=async()=>{if(!dirty||confirm('Zahodiť neuložené zmeny?')){load(await getProject());dirty=false;msg('Uložený projekt načítaný.')}};
$('backup').onclick=()=>download(project,'Martin_SIM_map_backup.json');$('file').onchange=async e=>{try{const p=validateProject(JSON.parse(await e.target.files[0].text()));if(!dirty||confirm('Nahradiť aktuálne mapové úpravy zálohou?')){load(p);msg('Záloha načítaná. Ulož ju pre hru.')}}catch(e){msg(e.message)}};
$('restore').onclick=async()=>{if(confirm('Obnoviť publikovanú mapu? Úpravy vozového parku a importované modely zostanú.')){const published=validateProject(await (await fetch(releaseURL('data/project.json'))).json());load({...project,edits:published.edits,signalPrograms:published.signalPrograms,controlOverrides:published.controlOverrides,placements:published.placements.filter(a=>project.assets.some(b=>b.id===a.asset))});msg('Mapa obnovená. Ulož pre hru.')}};
window.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(e.code==='Space'){space=true;e.preventDefault()}if(e.key==='Escape')$('cancel').click();if(e.key==='Enter'&&!$('finish').disabled)$('finish').click();if(e.ctrlKey&&e.key==='z'){e.preventDefault();applyHistory(true)}if(e.ctrlKey&&e.key==='y'){e.preventDefault();applyHistory(false)}if(e.ctrlKey&&e.key==='s'){e.preventDefault();$('save').click()}if(e.key==='Delete'&&selected())remove(selected(),selection.k)});
window.addEventListener('keyup',e=>{if(e.code==='Space')space=false});window.addEventListener('blur',()=>space=false);window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
try{({project,base}=await loadMapProject());try{const inv=globalThis.localStorage?.getItem('martin-sim-control-inventory-v1');autoInventory=inv?JSON.parse(inv):await (await fetch(releaseURL('data/control-inventory.json'))).json();if(!Array.isArray(autoInventory.rows))autoInventory={revision:'published',rows:[]}}catch{}rebuild();layerUI();present();buttons();new ResizeObserver(resize).observe(can);resize();msg('Mapa · revízia '+(project.mapRevision||'published').slice(0,8)+' · '+Object.values(project.edits).reduce((n,a)=>n+Object.keys(a).length,0)+' úprav.');}catch(e){msg(e.message);console.error(e)}
// Exposed as module exports for the automated editor harness, not a game API.
export {ensureLayout,nodeMove,laneLinkTargets,paint,profile,setActive,create,selected,change,validate,applyHistory,updateRoutePreview,world,pos,addRouteStop};
export const editorSnapshot=()=>({project:structuredClone(project),selection,route:routePreview&&{length:routePreview.length,stops:routePreview.stops},center,scale});
