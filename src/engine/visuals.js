// Shared, offline material atlas. All samples are generated once; no image requests.
function planarSurfaceMaterial(kind,opts={}){
 const size=128,seed=kind==='asphalt'?1234:2345;let rng=seed;
 const rnd=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 const h=Float32Array.from({length:size*size},()=>rnd());
 const at=(x,y)=>h[((y+size)%size)*size+(x+size)%size];
 const map=(mode)=>{const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d'),img=ctx.createImageData(size,size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,v=at(x,y);let a,b,d;
   if(mode==='normal'){a=128+(at(x-1,y)-at(x+1,y))*28;b=128+(at(x,y-1)-at(x,y+1))*28;d=252;}
   else if(mode==='roughness')a=b=d=kind==='asphalt'?220+v*34:205+v*44;
   else a=b=d=kind==='asphalt'?213+v*42:234+v*21;
   img.data.set([a,b,d,255],i);
  }ctx.putImageData(img,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=mode==='albedo'?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=2;t.userData.shared=true;return t;};
 const m=new THREE.MeshStandardMaterial({...opts,map:map('albedo'),normalMap:map('normal'),roughnessMap:map('roughness'),normalScale:new THREE.Vector2(.22,.22),roughness:.98,metalness:0});m.userData.shared=true;return m;
}
// World-only HDR pass with quarter-resolution bloom. The cabin, mirrors and HUD
// are rendered separately, never processed or blurred.
function makeWorldFX(renderer){
 const hdr=!!renderer.extensions.has('EXT_color_buffer_float'),type=hdr?THREE.HalfFloatType:THREE.UnsignedByteType;
 const target=(depth)=>new THREE.WebGLRenderTarget(1,1,{type,depthBuffer:depth,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 const world=target(true),a=target(false),b=target(false);world.samples=0;
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;scene.add(quad);
 const vert='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const shader=(uniforms,fragmentShader,toneMapped=false)=>new THREE.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader,depthTest:false,depthWrite:false,toneMapped});
 const pick=shader({src:{value:world.texture},threshold:{value:hdr?1.12:.72}},'varying vec2 vUv;uniform sampler2D src;uniform float threshold;void main(){vec3 c=clamp(texture2D(src,vUv).rgb,vec3(0.),vec3(5.));float v=max(max(c.r,c.g),c.b);gl_FragColor=vec4(c*smoothstep(threshold,threshold+.45,v),1.);}');
 const blur=shader({src:{value:a.texture},stepUV:{value:new THREE.Vector2()}},'varying vec2 vUv;uniform sampler2D src;uniform vec2 stepUV;void main(){vec3 c=texture2D(src,vUv).rgb*.28;for(int i=1;i<=3;i++){float k=float(i);c+=(texture2D(src,vUv+stepUV*k).rgb+texture2D(src,vUv-stepUV*k).rgb)*(i==1?.22:i==2?.10:.04);}gl_FragColor=vec4(c,1.);}');
 const composite=shader({src:{value:world.texture},glow:{value:a.texture},strength:{value:.16}},'varying vec2 vUv;uniform sampler2D src;uniform sampler2D glow;uniform float strength;void main(){vec3 c=clamp(texture2D(src,vUv).rgb,vec3(0.),vec3(10.))+texture2D(glow,vUv).rgb*strength;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.0);c*=mix(vec3(.985,1.005,1.025),vec3(1.035,1.012,.975),smoothstep(.15,.9,l));gl_FragColor=vec4(max(c,vec3(0.)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',true);
 const size=new THREE.Vector2();let w=0,h=0,scale=0;
 function pass(mat,out){quad.material=mat;renderer.setRenderTarget(out);renderer.render(scene,camera);}
 return {render(s,c,quality){renderer.getDrawingBufferSize(size);const div=quality==='high'?3:4;if(w!==size.x||h!==size.y||scale!==div){w=size.x;h=size.y;scale=div;world.setSize(w,h);a.setSize(Math.max(1,w/div|0),Math.max(1,h/div|0));b.setSize(a.width,a.height);}
  const old=renderer.getRenderTarget(),auto=renderer.autoClear;try{renderer.autoClear=true;renderer.setRenderTarget(world);renderer.render(s,c);pass(pick,a);blur.uniforms.src.value=a.texture;blur.uniforms.stepUV.value.set(1/a.width,0);pass(blur,b);blur.uniforms.src.value=b.texture;blur.uniforms.stepUV.value.set(0,1/a.height);pass(blur,a);composite.uniforms.strength.value=quality==='high'?.22:.14;pass(composite,old);}finally{renderer.setRenderTarget(old);renderer.autoClear=auto;}
 }};
}

// Shared, depth-tested additive glow. It is visible even without HDR/postprocessing.
let localGlowAtlas,localGlowMaterials=new Map(),localGlowEnabled=true,localDaylight=1;
function glowSprite(color,size=.8){
 if(!localGlowAtlas){const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d'),g=c.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'rgba(255,255,255,.82)');g.addColorStop(.24,'rgba(255,255,255,.48)');g.addColorStop(.55,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64);localGlowAtlas=new THREE.CanvasTexture(cv);localGlowAtlas.userData.shared=true;}
 if(!localGlowMaterials.has(color)){const m=new THREE.SpriteMaterial({map:localGlowAtlas,color,transparent:true,opacity:.66,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});m.userData.shared=true;localGlowMaterials.set(color,m);}
 const a=new THREE.Sprite(localGlowMaterials.get(color));a.geometry.userData.shared=true;a.scale.set(size,size,1);a.visible=false;return a;
}
function dayNightFactors(seconds){const h=((seconds/3600)%24+24)%24,ss=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};return ss((h-5.0)/2.0)*(1-ss((h-18.0)/2.5));}
const SIGNAL_COLORS={red:0xff3129,amber:0xffc42c,green:0x39e66e};
let signalHoodGeometry,signalArrowCache=new Map();
function signalHood(){if(!signalHoodGeometry){const v=[];for(let i=0;i<12;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12,p=(t,z)=>[Math.cos(t)*.155,Math.sin(t)*.155,z];v.push(...p(a,0),...p(b,0),...p(b,.22),...p(a,0),...p(b,.22),...p(a,.22));}signalHoodGeometry=new THREE.BufferGeometry();signalHoodGeometry.setAttribute('position',new THREE.Float32BufferAttribute(v,3));signalHoodGeometry.computeVertexNormals();signalHoodGeometry.userData.shared=true;}return signalHoodGeometry;}
function signalArrowMaterial(tag){
 const dirs=['left','through','right'].filter(k=>tag.includes(k)),key=dirs.join('/');
 if(!key)return null;
 if(!signalArrowCache.has(key)){
  const cv=document.createElement('canvas');cv.width=cv.height=192;
  const c=cv.getContext('2d');c.translate(96,96);c.strokeStyle='#000';c.lineJoin='round';
  dirs.forEach((v,i)=>{
   c.save();c.translate((i-(dirs.length-1)/2)*(dirs.length===2?72:50),0);
   c.scale(dirs.length===1?1:dirs.length===2?.55:.39,dirs.length===1?1:.76);
   c.lineWidth=dirs.length===1?10:14;
   if(v==='left')c.scale(-1,1);
   const pts=v==='through'?[[0,-74],[48,-14],[17,-14],[17,65],[-17,65],[-17,-14],[-48,-14]]:[[-52,54],[-52,-32],[3,-32],[3,-65],[65,-16],[3,32],[3,0],[-19,0],[-19,54]];
   c.beginPath();for(const a of pts)c.lineTo(...a);c.closePath();c.stroke();c.restore()
  });
  const tex=new THREE.CanvasTexture(cv);tex.userData.shared=true;
  const m=new THREE.MeshBasicMaterial({map:tex,color:0x000000,transparent:true,depthWrite:false,toneMapped:false,fog:false,side:THREE.FrontSide});m.userData.shared=true;signalArrowCache.set(key,m)
 }
 return signalArrowCache.get(key)
}

// A single textured additive batch per sector, no shadow lights or per-window draw calls.
function glowBatch(shift=()=>0){
 const pos=[],uv=[],colors=[];
 return {quad(a,b,c,d,co){const color=new THREE.Color(co);for(const [v,u,w] of [[a,0,0],[b,1,0],[c,1,1],[a,0,0],[c,1,1],[d,0,1]]){pos.push(v[0],v[1]+shift(),v[2]);uv.push(u,w);colors.push(color.r,color.g,color.b);}},
 mesh(){if(!pos.length)return null;if(!localGlowAtlas)glowSprite(0xffdfae);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));const mat=new THREE.MeshBasicMaterial({map:localGlowAtlas,vertexColors:true,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});return new THREE.Mesh(geo,mat);}};
}
// Low-cost sky panorama: one static draw call, weather is stable for the whole trip.
function makeWeatherSky(){
 const textures=[],night=[],W=512,H=256;
 for(let weather=0;weather<3;weather++)for(let nocturnal=0;nocturnal<2;nocturnal++){
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d'),img=ctx.createImageData(W,H);let seed=1607+weather*97;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const cells=Array.from({length:384},rnd),noise=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,t=u*u*(3-2*u),w=v*v*(3-2*v),at=(i,j)=>cells[((j%12+12)%12)*32+((i%32+32)%32)];return (at(a,b)*(1-t)+at(a+1,b)*t)*(1-w)+(at(a,b+1)*(1-t)+at(a+1,b+1)*t)*w;};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const zen=Math.max(0,1-y/(H*.55)),cl=Math.max(0,Math.min(1,(noise(x/16,y/14)*.67+noise(x/8,y/7)*.33-(weather===0?.73:weather===1?.49:.27))*4))*Math.min(1,y/18)*Math.max(0,Math.min(1,(H*.60-y)/30));const c=nocturnal?[20-zen*13,33-zen*21,52-zen*29]:[192-zen*95,216-zen*72,224-zen*27],cloud=nocturnal?[43,54,71]:weather===2?[167,179,187]:[235,239,240];const i=(y*W+x)*4;for(let j=0;j<3;j++)img.data[i+j]=c[j]*(1-cl)+cloud[j]*cl;img.data[i+3]=255;}
  ctx.putImageData(img,0,0);if(nocturnal){for(let i=0;i<190-weather*65;i++){const x=rnd()*W,y=rnd()*H*.43;if(noise(x/16,y/14)>.66-weather*.12)continue;ctx.fillStyle='rgba(225,236,255,'+(.35+rnd()*.55)+')';ctx.fillRect(x,y,rnd()>.95?2:1,1);}}
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.userData.shared=true;(nocturnal?night:textures).push(tex);
 }
 const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:{day:{value:textures[0]},night:{value:night[0]},light:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D day;uniform sampler2D night;uniform float light;void main(){gl_FragColor=mix(texture2D(night,v),texture2D(day,v),light);\n#include <colorspace_fragment>\n}'});
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(1600,32,16),mat);mesh.renderOrder=-10000;mesh.frustumCulled=false;return {mesh,update(camera,d,seed){mesh.position.copy(camera.position);const i=(seed>>>0)%3;mat.uniforms.day.value=textures[i];mat.uniforms.night.value=night[i];mat.uniforms.light.value=d;}};
}

// Reusable black silhouettes on the physical signal lenses.
const pedestrianSignalCache=new Map();
function pedestrianSignalMaterial(state,kind='pedestrian'){
 const key=kind+state;if(pedestrianSignalCache.has(key))return pedestrianSignalCache.get(key);
 const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d');c.fillStyle=c.strokeStyle='#000';c.lineWidth=6;c.lineCap='round';c.lineJoin='round';
 if(kind==='cycle'){for(const x of [16,49]){c.beginPath();c.arc(x,44,10,0,Math.PI*2);c.stroke()}c.beginPath();c.moveTo(16,44);c.lineTo(26,21);c.lineTo(37,44);c.lineTo(16,44);c.moveTo(37,44);c.lineTo(49,44);c.lineTo(39,18);c.lineTo(48,18);c.stroke();}
 else {c.beginPath();c.arc(32,12,5,0,7);c.fill();c.beginPath();c.moveTo(32,21);c.lineTo(32,38);c.moveTo(32,23);c.lineTo(19,34);c.moveTo(32,23);c.lineTo(46,state==='red'?34:28);c.moveTo(32,38);c.lineTo(state==='red'?26:16,54);c.moveTo(32,38);c.lineTo(state==='red'?38:49,52);c.stroke();}
 const tex=new THREE.CanvasTexture(cv),mat=new THREE.MeshBasicMaterial({map:tex,color:0x000000,transparent:true,depthWrite:false,toneMapped:false,fog:false});tex.userData.shared=true;mat.userData.shared=true;pedestrianSignalCache.set(key,mat);return mat;
}
function drawExtraTrafficSign(c,kind){const red='#bd332f',blue='#285b9c',white='#fff',black='#202523';const circle=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()};const text=(t,x,y,size,color=black)=>{c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px Arial';c.fillText(t,x,y)};
 if(['warning','roadworks','narrow','children'].includes(kind)){c.fillStyle=red;c.beginPath();c.moveTo(64,3);c.lineTo(125,121);c.lineTo(3,121);c.closePath();c.fill();c.fillStyle=white;c.beginPath();c.moveTo(64,25);c.lineTo(105,108);c.lineTo(23,108);c.closePath();c.fill();if(kind==='warning')text('!',64,78,59);else if(kind==='narrow'){c.strokeStyle=black;c.lineWidth=8;c.beginPath();c.moveTo(45,99);c.lineTo(55,57);c.moveTo(83,99);c.lineTo(73,57);c.stroke()}else{circle(60,58,7,black);c.strokeStyle=black;c.lineWidth=7;c.beginPath();c.moveTo(60,66);c.lineTo(71,82);c.lineTo(62,101);c.moveTo(71,82);c.lineTo(87,101);c.moveTo(63,73);c.lineTo(43,83);c.stroke();if(kind==='roadworks'){c.lineWidth=3;c.beginPath();c.moveTo(43,83);c.lineTo(35,104);c.stroke();}else circle(84,69,6,black)}return;}
 if(['parking','buslane','oneway','cycleway'].includes(kind)){c.fillStyle=blue;c.fillRect(3,3,122,122);if(kind==='parking')text('P',64,64,92,white);else if(kind==='buslane')text('BUS',64,75,47,white);else if(kind==='oneway'){text('↑',64,63,105,white)}else{text('↔',64,64,80,white)}return;}
 if(kind==='roundabout'){circle(64,64,61,blue);text('⟳',64,64,98,white);return;}
 circle(64,64,61,kind==='endlimit'?black:red);circle(64,64,48,kind==='noentry'?red:white);
 if(kind==='noentry'){c.fillStyle=white;c.fillRect(22,51,84,26);}else if(kind==='noovertaking'){for(const [i,x] of [43,84].entries()){c.fillStyle=i?black:red;c.fillRect(x-13,45,26,42);c.fillRect(x-16,64,32,14);c.fillRect(x-11,36,22,12);}}else if(kind==='endlimit'){c.strokeStyle=black;c.lineWidth=6;for(let i=-16;i<=16;i+=8){c.beginPath();c.moveTo(23+i,105);c.lineTo(105+i,23);c.stroke()}}
}
