// Actual Copernicus GLO-30 surface elevations. All heights relative to 350 m AMSL.
function buildTerrain(data) {
 const bytes=Uint8Array.from(atob(data.heights),c=>c.charCodeAt(0)),vals=new Int16Array(bytes.buffer);
 const sample=(x,z)=>{let ix=clamp((x-data.x0)/data.dx,0,data.width-1.00001),iz=clamp((z-data.z0)/data.dz,0,data.height-1.00001),i=Math.floor(ix),j=Math.floor(iz),u=ix-i,v=iz-j,k=j*data.width+i;return ((vals[k]*(1-u)+vals[k+1]*u)*(1-v)+(vals[k+data.width]*(1-u)+vals[k+data.width+1]*u)*v)/10;};
 return {at:sample,data};
}
function seededRandom(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function sceneryHash(s){let x=2166136261;for(const c of String(s))x=Math.imul(x^c.charCodeAt(0),16777619)>>>0;return x;}
function makeGrassTexture(){const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d'),rng=seededRandom(42),img=ctx.createImageData(256,256);for(let i=0;i<65536;i++){const v=rng()*16-8;img.data[i*4]=119+v;img.data[i*4+1]=143+v;img.data[i*4+2]=88+v*.75;img.data[i*4+3]=255;}ctx.putImageData(img,0,0);for(let i=0;i<3300;i++){let x=rng()*256,y=rng()*256;ctx.strokeStyle=rng()>.42?'rgba(181,189,117,.16)':'rgba(55,89,36,.16)';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rng()*2-1,y-1-rng()*3);ctx.stroke();}const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;return tex;}
function terrainMesh(terrain,x0,z0,w,h,step,mat,lower=0,far=false){
 const nx=Math.ceil(w/step),nz=Math.ceil(h/step),pos=[],uv=[],colors=[],idx=[];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+w*i/nx,z=z0+h*j/nz,y=terrain.at(x,z);pos.push(x,y-lower,z);uv.push(x/14,z/14);const c=new THREE.Color(far?(y>350?0x637b50:y>180?0x7d9569:0x96a483):0xffffff);colors.push(c.r,c.g,c.b);}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){let a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;idx.push(a,c,b,b,c,d);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();return new THREE.Mesh(g,mat);
}
