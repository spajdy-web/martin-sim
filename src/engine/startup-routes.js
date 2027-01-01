const catalog=routeCatalog(MARTIN_DATA),catalogById=new Map(catalog.map(v=>[v.id,v])),lineCache=new Map();
function lineRoute(id,dir='forward'){const v=catalogById.get(id),r=resolveVariant(v,dir);if(!r)throw Error('Neplatná linka alebo variant: '+id+' / '+dir);const short=variantShort(v,r),key=r+(short?':short':'');if(!lineCache.has(key))lineCache.set(key,makeLineRoute(MARTIN_DATA,r,short));return lineCache.get(key);}
let route=lineRoute('10'),TOTAL=route.length,STOPS=route.stops;
const trialTarget=STOPS[0].p,LEAD=60;
const FLEET=[{id:'urbanway',name:'Iveco UrbanWay CNG',price:0,ready:true},{id:'man',name:'MAN Lion’s City U CNG',price:1500},{id:'sor',name:'SOR NSG 12',price:2500,ready:true,test:true},{id:'karosa',name:'Karosa B 732/1',price:4000},{id:'c744',name:'Karosa C 744',price:5000},{id:'crossway',name:'Irisbus Crossway LE 12M',price:3000,ready:true,test:true},{id:'sorc105',name:'SOR C 10,5',price:2200}];
const TICKETS=[{name:'Jednorazový',price:1},{name:'Zľavnený',price:.5},{name:'Denný',price:3},{name:'Mesačný',price:25}];
let departureWatch=null,ticketQueue=[],ticketStop=-1,navFree=false,sessionCareer=true,pendingPerformance=null,lastResultHTML=null;
function setRoute(r){route=r;TOTAL=r.length;STOPS=r.stops;buildRouteGuides();}
const originalTrial=()=>makeNavigationRoute(MARTIN_DATA,[DEPOT.x,DEPOT.z],trialTarget,'DPMM');
const at=v=>route.at(v);
function nearest(x,z){return route.project(x,z,typeof projection==='undefined'?null:projection.s);}
function atOffset(p,o,along=0){return {x:p.x+p.rx*o+p.tx*along,z:p.z+p.rz*o+p.tz*along};}
function orient(p){return Math.atan2(-p.tx,-p.tz);}
const routeRibbon=new THREE.Group(),markerMats=[],markerMeshes=[];scene.add(routeRibbon);
const laneOffset=p=>routeLaneOffset(route,p,osmWorld);
function buildRouteGuides(){
 for(const mesh of [...routeRibbon.children]){mesh.geometry?.dispose();mesh.material?.dispose();routeRibbon.remove(mesh);}markerMats.length=markerMeshes.length=0;
 let guidePos=[];
 const point=(d,o)=>{const p=routeGuidePoint(route,d,osmWorld),a=routeGuidePoint(route,d-1,osmWorld),b=routeGuidePoint(route,d+1,osmWorld),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,x=p.x-dz/l*o,z=p.z+dx/l*o;return [x,osmWorld.surfaceAt(x,z,null,p.way)+.115,z];};
 for(let d=STOPS[0].s+5;d<STOPS.at(-1).s;d+=8){const end=Math.min(TOTAL,d+3.6);
  for(let v=d;v<end-.02;){const next=Math.min(end,v+.75);
   const A=point(v,-.075),B=point(v,.075),C=point(next,.075),D=point(next,-.075);guidePos.push(...A,...B,...C,...A,...C,...D);v=next;}
 }
 const guideG=new THREE.BufferGeometry();guideG.setAttribute('position',new THREE.Float32BufferAttribute(guidePos,3));routeRibbon.add(new THREE.Mesh(guideG,flat(0x54bd75,{side:THREE.DoubleSide,transparent:true,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})));

}
const routeOption=()=>$('line').value||'10';
const lineLabel=()=>route.nav?'X':route.line;
const routeDemandCache=new WeakMap();
function routeDemand(){let weights=routeDemandCache.get(route);if(!weights){weights=route.stops.map(st=>{const p=route.at(st.s);return osmWorld.passengerWeight({id:st.id,name:st.name,p:[p.x,p.z]});});routeDemandCache.set(route,weights);}return {weight:weights[s.next]||1,weights,sequence:s.next};}
let freeSequence=0;
function seedFree(near){seedDemand(s,Math.abs(Number(near.id))%100000,false,{weight:near.weight||1,sequence:freeSequence++});}
function chooseRoute(){if(mode==='trial'){if(!route.nav||route.name!=='DPMM')setRoute(originalTrial());return;}if(mode==='deadhead')return;const r=lineRoute(routeOption(),$('direction').value||'forward');if(route!==r)setRoute(r);}

buildRouteGuides();
function meshBox(parent,w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;}
function buildDepot(){const g=new THREE.Group(),y=osmWorld.heightAt(DEPOT.x+6,DEPOT.z),concrete=material(0x9ca49a),green=material(0x25824f),gray=material(0x3f4b48),cream=material(0xefeee0);
 g.position.set(DEPOT.x+8.0,y,DEPOT.z);meshBox(g,4.6,.12,11,0,.03,0,concrete);
 for(const z of [-2.4,2.4]){meshBox(g,.84,1.48,.63,0,.8,z,cream);meshBox(g,.87,.27,.68,0,1.42,z,z<0?green:gray);meshBox(g,.49,.33,.02,0,1.1,z+.33,gray);meshBox(g,.12,.58,.13,.52,.86,z,gray);
  const c=textCanvas(256,96,z<0?'CNG':'NAFTA',{size:52,bg:z<0?'#25824f':'#3f4b48',color:'#ffffff'}),m=new THREE.Mesh(new THREE.PlaneGeometry(.72,.28),canvasMaterial(c));m.position.set(0,1.44,z+.35);g.add(m);}
 for(const z of [-4,4])meshBox(g,.17,4.7,.17,0,2.35,z,gray);meshBox(g,5.6,.20,11.4,0,4.80,0,green);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(3.35,.76),canvasMaterial(textCanvas(512,120,'PODHÁJ · SERVIS',{size:48,bg:'#f0f3e8',color:'#235d40'})));m.position.set(0,4.31,5.75);g.add(m);scene.add(g);}
buildDepot();
// Standalone parking/depot scenery is kept when streaming moves to another tile.
function makeLabel(text,color='#216747',size=28){const c=document.createElement('canvas');c.width=512;c.height=128;let ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,512,128);ctx.fillStyle=color;ctx.fillRect(0,0,512,15);ctx.font=`bold ${size}px Arial`;ctx.fillStyle='#234333';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,67,485);let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide});}
