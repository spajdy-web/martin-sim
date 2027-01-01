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
