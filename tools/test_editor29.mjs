import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {defaultProject,validateProject,MAP_KEYS,applyEdits} from '../shared/project.js';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const root=new URL('../',import.meta.url), data=Object.fromEntries(MAP_KEYS.map(k=>[k,JSON.parse(fs.readFileSync(new URL('data/map/'+k+'.json',root)))]));
const store={};
globalThis.fetch=async url=>{const u=new URL(url);return new Response(fs.readFileSync(u),{status:200})};
globalThis.indexedDB={open(){const req={result:{close(){},transaction(){const tx={objectStore:()=>({get:k=>({result:store[k]}),put:(v,k)=>({result:store[k]=v})})};queueMicrotask(()=>tx.oncomplete());return tx}}};queueMicrotask(()=>req.onsuccess());return req}};
function element(tag='div'){
 const e=tag==='canvas'?createCanvas(1500,900):{};
 Object.assign(e,{tagName:tag.toUpperCase(),children:[],style:{},classList:{toggle(){}},clientWidth:1500,clientHeight:900,append(...a){this.children.push(...a)},prepend(...a){this.children.unshift(...a)},replaceChildren(...a){this.children=a},get options(){return this.children},getBoundingClientRect(){return{left:0,top:0}},addEventListener(){},setPointerCapture(){},showModal(){},close(){}});
 return e;
}
const el={map:element('canvas')};globalThis.document={createElement:element,getElementById:id=>el[id]??=element()};
globalThis.Option=class{constructor(t,v){this.textContent=t;this.value=String(v)}};globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.ResizeObserver=class{observe(){}};globalThis.devicePixelRatio=1;globalThis.requestAnimationFrame=()=>1;globalThis.confirm=()=>true;
const E=await import('../editor/editor.js');assert(E.editorSnapshot().project);E.paint();
const call=(name)=>{const a=el.editor.children.find(x=>x.textContent===name);assert(a, name);return a.onclick()};
const find=(name)=>{el.search.value=name;el.find.onclick();E.paint()};
find('4630901');const r=E.selected();assert.equal(r.id,'4630901');const old=[...r.p[0]],p=E.pos(old),to=[p[0]+5,p[1]+4],event=v=>({clientX:v[0],clientY:v[1],button:0,pointerId:1});
el.map.onpointerdown(event(p));el.map.onpointermove(event(to));el.map.onpointerup(event(to));assert.notDeepEqual(E.selected().p[0],old);const edited=E.editorSnapshot().project.edits.roads;assert(edited[r.id]);
for(const [id,a] of Object.entries(edited))if(a.n.includes(r.n[0]))assert.deepEqual(a.p[a.n.indexOf(r.n[0])],E.selected().p[0]);
E.applyHistory(true);assert.deepEqual(E.selected().p[0],old);E.applyHistory(false);assert.notDeepEqual(E.selected().p[0],old);E.applyHistory(true);
E.setActive('buildings');E.create([[100,100],[120,100],[120,115],[100,115]]);assert(E.selected().tags.building==='yes');
for(const k of ['trees','streetProps','trafficSigns','signals','crossings','railCrossings','spawns']){E.setActive(k);E.create([[100,110]]);assert(E.selected()?.id.startsWith('studio-'))}
E.setActive('rail');E.create([[100,100],[125,130]]);assert.equal(E.selected().kind,'rail');
E.setActive('barrier');E.create([[110,100],[125,130]]);E.setActive('land');E.create([[100,100],[125,130],[110,140]]);
const saved=E.validate();assert.equal(Object.keys(saved.edits.landscape).length,3);assert.equal(Object.keys(saved.edits.trafficSigns).length,2);assert.equal(Object.keys(saved.edits.spawns).length,1);await el.save.onclick();assert(store.project);assert.equal(Object.keys(store.project.edits.landscape).length,3);
E.setActive('routes');const a=E.selected();assert(a&&E.editorSnapshot().route);const {makeLineRoute,routeCatalog}=globalThis.MartinRoutes;
const original=data.routes.find(a=>a.id==='13634389'),existing=makeLineRoute(data,original.id),st=existing.stops.filter((a,i)=>i===0||i===1||i===2);
const custom={id:'studio-test-route',tags:{ref:'60',name:'QA',route:'bus','studio:auto':'yes','studio:catalog':'60'},members:st.map(a=>({type:data.stops.find(s=>s.id===a.id).type==='way'?'w':'n',ref:a.id,role:'stop'}))};
const changed=validateProject({...defaultProject(),edits:{routes:{[custom.id]:custom}}}),m=applyEdits({...data},changed),route=makeLineRoute(m,custom.id);assert(route.stops.length===3&&route.length>50);assert(routeCatalog(m).some(a=>a.id==='60'));
console.log('PASS real map editor initialization, drag linked nodes, undo/redo, insertion across layers, save/restore schema, edited route via road graph');

// Use the actual editor buttons: create an alphanumeric group, then add >2 variants.
const prompts=['X51','QA Variant 1'];globalThis.prompt=()=>prompts.shift()??null;
E.setActive('routes');el.new.onclick();
const newIds=[];
for(let i=0;i<4;i++){
 if(i){prompts.push('QA Variant '+(i+1));call('Pridať variant do tejto skupiny');}
 const r=E.selected();newIds.push(r.id);assert.equal(r.tags.ref,'X51');assert.equal(r.tags['studio:catalog'],'X51');
 for(const a of st.slice(0,i===2?2:3))E.addRouteStop(E.selected(),data.stops.find(s=>s.id===a.id));
}
assert.equal(E.validate().edits.routes[newIds[3]].tags.ref,'X51');
await el.save.onclick();assert(newIds.every(id=>store.project.edits.routes[id]));
const savedRouteData=applyEdits({...data},store.project),x=routeCatalog(savedRouteData).find(v=>v.id==='X51');
assert.deepEqual(x.ids,newIds);assert.equal(new Set(x.ids).size,4);
assert.notEqual(makeLineRoute(savedRouteData,x.ids[2]).length,makeLineRoute(savedRouteData,x.ids[0]).length);
console.log('PASS editor UI creates X51 and four independent variants; saves all, distinct route lengths');
// A real editor -> persistent snapshot -> independent game data read roundtrip.
{
const P=await import('../shared/project.js?v=0.11.003');
E.setActive('roads');find('4630901');
const laneRoad=E.selected(),pr=E.profile(laneRoad),beforeLayout=defaultLaneLayout(laneRoad,pr);
E.change(()=>{E.ensureLayout(laneRoad);E.nodeMove(laneRoad,0,0,laneWorld(laneRoad,0,beforeLayout[0].nodes[0][1]-.5))});
assert.notEqual(E.selected().laneLayout[0].nodes[0][1],beforeLayout[0].nodes[0][1]);assert.deepEqual(E.selected().laneLayout[1],beforeLayout[1]);
await el.save.onclick();assert(store.project.mapRevision);const loaded=await P.loadMapProject();assert.equal(loaded.project.mapRevision,store.project.mapRevision);assert.deepEqual(loaded.map.roads.find(a=>a.id===laneRoad.id).laneLayout,E.selected().laneLayout);
const originSnapshot=structuredClone(loaded.project),tags={highway:'residential',oneway:'yes',lanes:'2',width:'7.5',maxspeed:'30'};
const a={id:'qa-lanes-a',p:[[1000,1000],[1000,1064]],n:['qa-node-a','qa-node-b'],tags:{...tags,'turn:lanes':'through|through'},laneLayout:[{nodes:[[0,-1.75,3.5],[1,-1.75,3.5]],links:[{way:'qa-lanes-b',lane:0}],arrows:[{s:.4,type:'left;through',size:1.2}]},{nodes:[[0,1.75,3.5],[.5,1.75,3.5],[1,-1.75,0]],links:[{way:'qa-lanes-b',lane:0}],arrows:[]}]};
const b={id:'qa-lanes-b',p:[[1000,1064],[1000,1128]],n:['qa-node-b','qa-node-c'],tags:{...tags,lanes:'1',width:'4'},laneLayout:[{nodes:[[0,-1.75,3.5],[1,0,3.5]],links:[]}]};
const c={id:'qa-lanes-c',p:[[1000,1064],[1064,1064]],n:['qa-node-b','qa-node-d'],tags:{...tags,lanes:'1',width:'4'}};
const f={id:'qa-lanes-f',p:[[1000,1128],[1064,1128]],n:['qa-node-c','qa-node-e'],tags:{...tags,lanes:'1',width:'4'}};
for(const x of [a,b,c,f])originSnapshot.edits.roads[x.id]=x;
const savedAgain=await P.saveProject(originSnapshot),gameData=await P.loadMapProject();
assert.equal(gameData.project.mapRevision,savedAgain.mapRevision);assert.deepEqual(gameData.map.roads.find(r=>r.id===a.id).laneLayout,a.laneLayout);
const graph=globalThis.MartinRoutes.roadGraph(gameData.map);
assert(graph.path('qa-node-a','qa-node-c')?.some(e=>e.w.id===b.id));assert.equal(graph.path('qa-node-a','qa-node-d'),null);assert.equal(graph.path('qa-node-a','qa-node-e'),null);
console.log('PASS saved revision reloaded, independent lane nodes, merge, explicit routing and closed exit');
if(process.env.QA_MAP)fs.writeFileSync(process.env.QA_MAP,JSON.stringify(savedAgain));
}
{
 const field=(name,v)=>{const a=el.editor.children.find(x=>x.textContent===name);assert(a,name);a.children[0].value=String(v);a.children[0].onchange()};
 E.setActive('roads');E.create([[2000,2000],[2000,2060]]);
 const road=E.selected().id;call('＋ BUS pruh v smere');assert(E.selected().laneLayout.at(-1).busOnly);assert.equal(E.selected().laneLayout.length,3);field('Limit pruhu (km/h)','30');assert.equal(E.selected().laneLayout.at(-1).speed,30);
 E.setActive('signals');E.create([[2008,2030]]);const signal=E.selected().id;globalThis.prompt=()=> 'QA-editor-controller';call('＋ Nový radič');call('＋ Pridať fázu');assert.equal(E.editorSnapshot().project.signalPrograms['QA-editor-controller'].phases.length,3);
 field('Od (HH:MM)','22:00');field('Do (HH:MM)','06:00');
 find(signal);call('＋ Priradiť pruh kliknutím');E.paint();const pt=E.pos([1994.75,2030]);const event={clientX:pt[0],clientY:pt[1],button:0,pointerId:1};el.map.onpointerdown(event);el.map.onpointerup(event);
 const b=signalLaneBindings(E.selected().tags);assert.equal(b.length,1);assert.equal(b[0].way,road);
 await el.save.onclick();assert.equal(store.project.signalPrograms['QA-editor-controller'].nightStart,'22:00');assert.equal(store.project.signalPrograms['QA-editor-controller'].nightEnd,'06:00');assert.equal(signalLaneBindings(store.project.edits.trafficSigns[signal].tags).length,1);assert(store.project.edits.roads[road].laneLayout.at(-1).busOnly);
 const inv=JSON.parse(fs.readFileSync(new URL('../data/control-inventory.json',import.meta.url)));const auto=inv.rows.find(a=>a.kind==='yield');assert(auto);E.setActive('autoControls');find(auto.id);field('Aktívny','no');assert.equal(E.editorSnapshot().project.controlOverrides[auto.id].disabled,true);await el.save.onclick();assert(store.project.controlOverrides[auto.id].disabled);field('Aktívny','yes');assert(!E.editorSnapshot().project.controlOverrides[auto.id].disabled);
 console.log('PASS actual editor buttons: extra BUS lane, speed, controller, third phase, clock, lane click assignment, save, auto sign toggle');
}
