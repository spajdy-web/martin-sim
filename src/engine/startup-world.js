const $=id=>document.getElementById(id);
let world=$('world'),renderer,renderMode='webgl';
function useFallback(){if(renderMode==='canvas')return;renderMode='canvas';const replace=document.createElement('canvas');replace.id='world';replace.setAttribute('aria-label','Zjednodušená 3D jazdná scéna');world.replaceWith(replace);world=replace;renderer=makeFallbackRenderer(world);renderer.setSize(innerWidth,innerHeight,false);document.documentElement.dataset.renderer='canvas';}
try {renderer=new THREE.WebGLRenderer({canvas:world,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;document.documentElement.dataset.renderer='webgl';world.addEventListener('webglcontextlost',event=>{event.preventDefault();try{useFallback();}catch(e){window.martinStartupError(e);}});} catch(err){try{useFallback();}catch(e){window.martinStartupError(e);throw e;}}
const scene=new THREE.Scene();scene.background=new THREE.Color(0xc5dce2);scene.fog=new THREE.FogExp2(0xc5dce2,.00020);
const camera=new THREE.PerspectiveCamera(67,innerWidth/innerHeight,.18,23500);
const skyLight=new THREE.HemisphereLight(0xe4f0ff,0x89916b,2.1);scene.add(skyLight);let sun=new THREE.DirectionalLight(0xffefd4,2.3);sun.position.set(-180,260,-110);scene.add(sun);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const material=(c,opts={})=>new THREE.MeshStandardMaterial({color:c,roughness:.88,...opts});
const flat=(c,opts={})=>new THREE.MeshBasicMaterial({color:c,...opts});
// Actual OSM road network and both coordinate-preserving route directions.
const osmWorld=buildMapWorld(MARTIN_DATA,scene);
const DEPOT={x:-812,z:-860,radius:24,name:'Podháj – servisné stanovište'};
function depotNear(){return Math.hypot(s.x-DEPOT.x,s.z-DEPOT.z)<DEPOT.radius;}

