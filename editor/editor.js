import {getProject,saveProject,readMap,applyEdits,exportProject,uid} from '../shared/project.js?v=0.10.024';
const $=id=>document.getElementById(id),can=$('map'),ctx=can.getContext('2d'),status=$('status'),inspector=$('editor');
let project,map,center=[-350,-400],scale=.12,w=1,h=1,selected=null,task=null,drag=null,dirty=false,vertex=0;
const fmt=n=>Number(n).toFixed(1),pos=p=>[(p[0]-center[0])*scale+w/2,(p[1]-center[1])*scale+h/2],world=(x,y)=>[(x-w/2)/scale+center[0],(y-h/2)/scale+center[1]];
const point=e=>{const b=can.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
const currentLayer=()=>$('layer').value;
const rows=k=>k==='placements'?project.placements:map[k]||[];
const pts=(k,r)=>k==='placements'?[[r.x,r.z]]:k==='stops'?[r.p]:r.p;
const msg=s=>status.textContent=s;
function resize(){const b=can.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);w=b.width;h=b.height;can.width=Math.round(w*d);can.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);draw()}
function draw(){
 if(!map)return;ctx.fillStyle='#e7e9da';ctx.fillRect(0,0,w,h);
 // Only draw features intersecting the current viewport.
 for(const k of ['buildings','roads','stops','placements']){
  if(k==='buildings'&&scale<.05&&currentLayer()!==k)continue;
  for(const row of rows(k)){const p=pts(k,row);if(!p?.length)continue;const screen=p.map(pos),xs=screen.map(x=>x[0]),ys=screen.map(x=>x[1]);if(Math.max(...xs)<-15||Math.min(...xs)>w+15||Math.max(...ys)<-15||Math.min(...ys)>h+15)continue;
   const active=selected?.id===row.id&&selected.k===k,layer=currentLayer()===k;
   ctx.beginPath();if(screen.length===1){const [x,y]=screen[0];ctx.arc(x,y,active?7:layer?4:2.5,0,Math.PI*2);ctx.fillStyle=active?'#e09524':k==='stops'?'#216448':'#9b5b95';ctx.fill()}
   else{screen.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(k==='buildings'){ctx.closePath();ctx.fillStyle=active?'#ecb65c':layer?'#9aa9a5':'#b8c2bb';ctx.fill()}else{ctx.strokeStyle=active?'#d68a1f':layer?'#75827a':'#aaafa6';ctx.lineWidth=active?4:Math.max(1.1,Math.min(7,scale*(Number(row.tags?.lanes)||2)*3.5));ctx.lineJoin='round';ctx.stroke()}}
   if(active){for(const [i,[x,y]] of screen.entries()){ctx.fillStyle=i===vertex?'#d68a1f':'#fff';ctx.fillRect(x-3,y-3,6,6);ctx.strokeStyle='#38534a';ctx.strokeRect(x-3,y-3,6,6)}}
  }
 }
 if(task?.points?.length){ctx.beginPath();task.points.map(pos).forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle='#d68a1f';ctx.lineWidth=3;ctx.stroke()}
 ctx.fillStyle='#fff';ctx.fillRect(10,h-31,160,20);ctx.fillStyle='#213c2e';ctx.font='12px system-ui';ctx.fillText(fmt(100/scale)+' m / 100 px',16,h-17);
}
function pick(k,p){let best=null,min=Math.min(10,8/scale);for(const row of rows(k)){const a=pts(k,row);if(!a?.length)continue;let d=Infinity,vd=Infinity,v=0;for(let i=0;i<a.length;i++){const dd=Math.hypot(p[0]-a[i][0],p[1]-a[i][1]);if(dd<vd){vd=dd;v=i}d=Math.min(d,dd);if(i){const x=a[i][0]-a[i-1][0],y=a[i][1]-a[i-1][1],q=Math.max(0,Math.min(1,((p[0]-a[i-1][0])*x+(p[1]-a[i-1][1])*y)/(x*x+y*y||1)));d=Math.min(d,Math.hypot(p[0]-a[i-1][0]-q*x,p[1]-a[i-1][1]-q*y));}}
 if(k==='buildings'){let inside=false;for(let i=0,j=a.length-1;i<a.length;j=i++){const [x,y]=a[i],[X,Y]=a[j];if((y>p[1])!==(Y>p[1])&&p[0]<(X-x)*(p[1]-y)/(Y-y)+x)inside=!inside}if(inside)d=0;}
 if(d<min){min=d;best={k,id:row.id,v}}
 }return best}
function update(k,row){if(k!=='placements')project.edits[k][row.id]=structuredClone(row);dirty=true;msg('Neuložené zmeny');}
function button(txt,fn,secondary=true){const b=document.createElement('button');b.type='button';b.textContent=txt;b.className=secondary?'secondary':'';b.onclick=fn;return b}
function field(name,value,type='text'){const l=document.createElement('label');l.textContent=name;const x=document.createElement('input');x.type=type;x.value=value??'';l.append(x);inspector.append(l);return x}
function present(){
 inspector.replaceChildren();if(!selected){inspector.textContent='Vyber prvok na mape.';return}
 const {k,id}=selected,r=rows(k).find(a=>a.id===id);if(!r)return;
 const head=document.createElement('p');head.textContent=(r.tags?.name||r.id)+' · '+k;inspector.append(head);
 if(k==='placements'){const x=field('X',r.x,'number'),z=field('Z',r.z,'number'),rot=field('Otočenie (°)',r.rotation,'number'),sc=field('Mierka',r.scale,'number');inspector.append(button('Použiť',()=>{if(![x,z,rot,sc].every(a=>a.value!==''&&Number.isFinite(+a.value))||+sc.value<=0||+sc.value>100)return msg('Neplatné hodnoty');Object.assign(r,{x:+x.value,z:+z.value,rotation:+rot.value,scale:+sc.value});update(k,r);draw()}),button('Presunúť',()=>{task={kind:'move'};msg('Klikni na nové miesto.')}),button('Odstrániť',()=>{project.placements=project.placements.filter(p=>p.id!==id);selected=null;dirty=true;present();draw()}));return}
 const tagFields=k==='roads'?['name','highway','lanes','lanes:forward','lanes:backward','turn:lanes','maxspeed','oneway','bridge','layer','width']:k==='buildings'?['name','building','building:levels','height','roof:shape']:['name','highway','public_transport'];
 const f=tagFields.map(key=>[key,field(key,r.tags?.[key])]);inspector.append(button('Použiť vlastnosti',()=>{for(const [key,input] of f){if(input.value.trim())r.tags[key]=input.value.trim();else delete r.tags[key]}update(k,r);draw()}));
 const p=pts(k,r);
 if(p.length>1){const l=document.createElement('label');l.textContent='Vrchol';const s=document.createElement('select');p.forEach((v,i)=>s.append(new Option((i+1)+' · '+fmt(v[0])+', '+fmt(v[1]),i)));s.value=vertex;s.onchange=()=>{vertex=+s.value;draw()};l.append(s);inspector.append(l)}
 inspector.append(button('Presunúť '+(p.length>1?'vrchol':'bod'),()=>{task={kind:'move'};msg('Klikni na nové miesto.')}),button('Zrušiť výber',()=>{selected=null;task=null;present();draw()}));
}
function nearestRoadNode(p){let best=null,d=Math.min(10,8/scale);for(const road of map.roads)for(let i=0;i<road.p.length;i++){const q=road.p[i],a=Math.hypot(p[0]-q[0],p[1]-q[1]);if(a<d){best={n:road.n[i],p:[...q]};d=a}}return best||{n:'studio-'+uid(),p:p.map(x=>+fmt(x))}}
function move(p){const {k,id}=selected,r=rows(k).find(a=>a.id===id);p=p.map(x=>+fmt(x));if(k==='roads'){const node=r.n[vertex];for(const row of map.roads){let changed=false;for(let i=0;i<row.n.length;i++)if(row.n[i]===node){row.p[i]=p;changed=true}if(changed)update(k,row)}}
 else if(k==='buildings'){const old=r.p[vertex];r.p=r.p.map(a=>a[0]===old[0]&&a[1]===old[1]?p:a);update(k,r)}
 else if(k==='stops'){r.p=p;update(k,r)}else{r.x=p[0];r.z=p[1];update(k,r)}
 task=null;present();draw()}
function add(p){
 const k=currentLayer();if(k==='roads'){
  task.points.push(p);if(task.points.length<2){msg('Klikni na koncový uzol novej cesty.');draw();return}
  const a=task.points.map(nearestRoadNode);if(a[0].n===a[1].n){msg('Zvoľ rozdielne uzly.');task.points.pop();return}
  const r={id:'studio-'+uid(),n:a.map(x=>x.n),p:a.map(x=>x.p),tags:{highway:'residential',lanes:'2',maxspeed:'50',surface:'asphalt'}};map.roads.push(r);update(k,r);selected={k,id:r.id};
 }else if(k==='buildings'){
  task.points.push(p);if(task.points.length<2){msg('Klikni na opačný roh budovy.');draw();return}
  const [a,b]=task.points,r={id:'studio-'+uid(),p:[a,[b[0],a[1]],b,[a[0],b[1]]],tags:{building:'yes','building:levels':'1'}};map.buildings.push(r);update(k,r);selected={k,id:r.id};
 }else if(k==='stops'){const name=prompt('Názov zastávky','Nová zastávka');if(!name){task=null;return}const r={id:'studio-'+uid(),p,type:'node',tags:{name,highway:'bus_stop',public_transport:'platform'}};map.stops.push(r);update(k,r);selected={k,id:r.id}}
 else{const asset=task.asset;if(!asset)return;const r={id:uid(),asset,x:p[0],z:p[1],rotation:0,scale:1};project.placements.push(r);update(k,r);selected={k,id:r.id}}
 task=null;vertex=0;present();draw();
}
can.onpointerdown=e=>{const p=point(e);drag={p,center:[...center],moved:false};can.setPointerCapture(e.pointerId)};
can.onpointermove=e=>{if(!drag)return;const p=point(e),dx=p[0]-drag.p[0],dy=p[1]-drag.p[1];if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved){center=[drag.center[0]-dx/scale,drag.center[1]-dy/scale];draw()}};
can.onpointerup=e=>{if(!drag)return;const click=!drag.moved;drag=null;if(!click)return;const p=world(...point(e));if(task?.kind==='move')return move(p);if(task?.kind==='add')return add(p);selected=pick(currentLayer(),p);vertex=selected?.v||0;present();draw()};can.onpointercancel=()=>drag=null;
function zoom(f,p=[w/2,h/2]){const before=world(...p);scale=Math.max(.025,Math.min(10,scale*f));const after=world(...p);center[0]+=before[0]-after[0];center[1]+=before[1]-after[1];draw()}
can.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001),point(e))},{passive:false});
$('zoomIn').onclick=()=>zoom(1.6);$('zoomOut').onclick=()=>zoom(1/1.6);$('fit').onclick=()=>{center=[-350,-400];scale=.12;draw()};
$('layer').onchange=()=>{selected=null;task=null;present();draw()};
$('find').onclick=()=>{const q=$('search').value.toLowerCase().trim();if(!q)return;for(const k of [currentLayer(),'stops','roads','buildings']){const row=rows(k).find(r=>r.tags?.name?.toLowerCase().includes(q)||r.id===q);if(row){center=[...pts(k,row)[0]];scale=Math.max(.5,scale);$('layer').value=k;selected={k,id:row.id};vertex=0;task=null;present();draw();return}}msg('Nenašlo sa.')};
$('new').onclick=()=>{selected=null;task={kind:'add',points:[]};present();if(currentLayer()==='placements'){const a=project.assets.filter(a=>a.kind==='object');if(!a.length){task=null;return msg('Najprv importuj objekt GLB.')}const sel=document.createElement('select');a.forEach(k=>sel.append(new Option(k.name,k.id)));task.asset=sel.value;sel.onchange=()=>task.asset=sel.value;inspector.replaceChildren(sel);msg('Vyber model a klikni do mapy.')}else msg('Klikni na '+(currentLayer()==='stops'?'polohu zastávky.':'prvý bod.'));draw()};
$('save').onclick=async()=>{try{project=await saveProject(project);dirty=false;msg('Uložené. V hre sa zmeny načítajú pri ďalšom otvorení.')}catch(e){msg(e.message)}};
$('export').onclick=async()=>{try{project=await saveProject(project);dirty=false;await exportProject(project);msg('ZIP pripravený.')}catch(e){msg(e.message)}};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
try{project=await getProject();map=applyEdits(await readMap(['roads','buildings','stops']),project);new ResizeObserver(resize).observe(can.parentElement);resize();msg('Mapa načítaná.')}catch(e){msg(e.message)}
