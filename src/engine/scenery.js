// Original procedural assets; stop architecture inspired by locally supplied references.
function pointInPolygon(x,z,p){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
function sceneryAssets(){
 function foliage(kind,variant){const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d'),rng=seededRandom(1405+variant*71+sceneryHash(kind)),pal={tree:['#35552b','#486e31','#5c873e','#7c9b4b','#a1b76a'],birch:['#587833','#789848','#97af57','#aabc74'],willow:['#3d6441','#5c8247','#7c9e64','#9bb479'],poplar:['#355638','#4a7446','#698b4c','#829c54'],conifer:['#284b39','#3a6040','#52714a','#6e8653'],pine:['#294d37','#466840','#617a45','#7f9957']},palette=pal[kind]||pal.tree;
  for(let i=0;i<4300;i++){let x=rng()*2-1,y=rng()*2-1;let mask=kind==='conifer'?Math.abs(x)<(.95-(y+1)*.43)*(.88+.12*Math.cos(y*28))&&y>.0-1&&y<.98:kind==='pine'?(x*x+(y-.20)**2*1.6<.79):kind==='poplar'?x*x*2.7+y*y<.94:kind==='willow'?x*x+(y+.05)**2*.9<.95&&y>-.96:kind==='birch'?x*x*1.26+y*y<.92+Math.sin(x*13+y*11)*.17:x*x+y*y<.90+Math.sin(x*11+y*9)*.13;if(!mask)continue;
   g.fillStyle=palette[Math.floor(rng()*palette.length)];let sz=1.2+rng()*3.8;g.beginPath();g.ellipse(96+x*91,96-y*91,sz*(kind==='willow'?.83:1.55),sz*(kind==='willow'?2.1:.78),rng()*(kind==='willow'?.35:Math.PI),0,Math.PI*2);g.fill();
  }const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.47,side:THREE.DoubleSide});mat.userData.shared=true;return mat;
 }
 const kinds=['tree','birch','willow','poplar','conifer','pine'],atlas=document.createElement('canvas'),tileSize=192,pad=4,stride=tileSize+pad*2;atlas.width=stride*4;atlas.height=stride*3;
 const ac=atlas.getContext('2d');for(let i=0;i<12;i++){const m=foliage(kinds[Math.floor(i/2)],i%2);ac.drawImage(m.map.image,(i%4)*stride+pad,Math.floor(i/4)*stride+pad);m.map.dispose();m.dispose();}
 const tex=new THREE.CanvasTexture(atlas);tex.colorSpace=THREE.SRGBColorSpace;const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.47,side:THREE.DoubleSide});mat.userData.shared=true;
 const trunkMat=new THREE.MeshLambertMaterial({vertexColors:true});trunkMat.userData.shared=true;
 return {kinds,mat,trunkMat,atlas,stride,pad,tileSize};
}
function addFoliage(group,assets,plants,terrain,detail){
 const lod=typeof detail==='number'?detail:detail?0:1,vertices=[],uv=[],indices=[],trunks=[],colors=[],trunkIndices=[];
 const {stride,pad,tileSize,atlas}=assets;
 for(const a of plants){const {x,z,h,r,kind,seed}=a,y=terrain.at(x,z),rng=seededRandom(seed),conifer=kind==='conifer',shrub=kind==='shrub',pine=kind==='pine',willow=kind==='willow',poplar=kind==='poplar',birch=kind==='birch',index=Math.max(0,assets.kinds.indexOf(kind))*2+seed%2;
  const trunk=shrub?0:h*(pine?.74:willow?.42:conifer?.64:.58);
  if(trunk&&lod<2){const n=lod===0?5:3,rr=Math.max(.09,h*.019),col=new THREE.Color(birch?0xd9d8c6:0x705741);for(let i=0;i<n;i++){const p=i*2*Math.PI/n,q=(i+1)*2*Math.PI/n,base=trunks.length/3;trunks.push(x+Math.cos(p)*rr,y,z+Math.sin(p)*rr,x+Math.cos(q)*rr,y,z+Math.sin(q)*rr,x+Math.cos(q)*rr*.68,y+trunk,z+Math.sin(q)*rr*.68,x+Math.cos(p)*rr*.68,y+trunk,z+Math.sin(p)*rr*.68);for(let j=0;j<4;j++)colors.push(col.r,col.g,col.b);trunkIndices.push(base,base+2,base+1,base,base+3,base+2);}}
  const count=lod===0?3:lod===1?2:1,crownH=h*(shrub?1:conifer?.94:pine?.49:poplar?.91:willow?.83:.72),center=y+h-crownH/2,width=r*2*(poplar?.62:willow?1.39:pine?1.23:1);
  const u0=((index%4)*stride+pad+.5)/atlas.width,u1=((index%4)*stride+pad+tileSize-.5)/atlas.width,v1=1-(Math.floor(index/4)*stride+pad+.5)/atlas.height,v0=1-(Math.floor(index/4)*stride+pad+tileSize-.5)/atlas.height;
  for(let i=0;i<count;i++){const angle=i/count*Math.PI+rng()*.16,dx=Math.cos(angle)*width/2,dz=Math.sin(angle)*width/2,lo=center-crownH/2,hi=center+crownH/2,base=vertices.length/3;vertices.push(x-dx,lo,z-dz,x+dx,lo,z+dz,x+dx,hi,z+dz,x-dx,hi,z-dz);uv.push(u0,v0,u1,v0,u1,v1,u0,v1);indices.push(base,base+1,base+2,base,base+2,base+3);}
 }
 // Two draw calls per 60 m chunk, regardless of the number of species.
 function mesh(pos,idx,mat,extra){if(!pos.length)return;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);for(const [k,v,n] of extra)geo.setAttribute(k,new THREE.Float32BufferAttribute(v,n));geo.computeVertexNormals();geo.computeBoundingSphere();group.add(new THREE.Mesh(geo,mat));}
 mesh(vertices,indices,assets.mat,[['uv',uv,2]]);mesh(trunks,trunkIndices,assets.trunkMat,[['color',colors,3]]);
}

function stopDesign(st,lines){
 const name=st.tags.name||'',n=name.toLowerCase(),seed=sceneryHash(st.id),shelter=st.tags.shelter;
 let type=shelter==='no'?'none':shelter==='yes'?'modern':seed%5===0?'modern':'none';
 if(n.includes('ľadoveň')&&shelter!=='no')type='blue';if((n.includes('sad')||n.includes('košúty, sídlisko'))&&shelter!=='no')type='metal';
 if(type==='modern'&&/bystrička|kľačany|lipovec/.test(n)&&seed%3===0)type='rural';
 return {type,bench:st.tags.bench==='yes'||(st.tags.bench!=='no'&&(type!=='none'||seed%7===0)),bin:seed%3===0,ad:type==='modern'&&seed%2===0,lines};
}
function stopSignCanvas(name,lines){
 const canvas=document.createElement('canvas');canvas.width=192;canvas.height=420;const c=canvas.getContext('2d');
 c.fillStyle='#414e56';c.fillRect(0,0,192,420);c.strokeStyle='#e7e9e7';c.lineWidth=5;c.strokeRect(5,5,182,410);
 c.fillStyle='#e1e7eb';c.fillRect(13,13,166,137);c.fillStyle='#12568b';c.fillRect(21,21,150,121);c.fillStyle='#f1f3f2';c.fillRect(35,34,122,95);
 c.fillStyle='#354856';c.fillRect(47,61,97,35);for(let i=0;i<4;i++){c.fillStyle='#e7edf0';c.fillRect(53+i*22,65,17,17);}c.fillStyle='#27343e';for(const x of [65,125]){c.beginPath();c.arc(x,96,10,0,7);c.fill();c.fillStyle='#bdc9cb';c.beginPath();c.arc(x,96,5,0,7);c.fill();c.fillStyle='#27343e';}
 c.fillStyle='#d5e0e0';c.font='11px Arial';c.fillText('MARTIN SIM',15,166);
 c.fillStyle='#fff';c.font='bold 20px Arial';let words=name.split(' '),line='',y=189;for(const word of words){if(c.measureText(line+' '+word).width>165&&line){c.fillText(line,14,y,165);y+=23;line=word;}else line+=(line?' ':'')+word;}c.fillText(line,14,y,165);
 c.fillStyle='#f1f4f3';c.fillRect(12,245,168,155);c.font='bold 16px Arial';c.textAlign='center';lines.slice(0,24).forEach((l,i)=>{const a=Number(l)||0,x=16+(i%5)*32,yy=254+Math.floor(i/5)*23;c.fillStyle=a<10?'#6a8da4':a<20?'#214a78':a<30?'#b76260':'#645782';c.fillRect(x,yy,27,19);c.fillStyle='#fff';c.fillText(l,x+13.5,yy+15,26);});c.textAlign='left';c.fillStyle='#4b5960';c.font='11px Arial';c.fillText('Zastávka MHD',17,390);return canvas;
}
function timetableCanvas(name,lines){const c=document.createElement('canvas');c.width=192;c.height=244;const g=c.getContext('2d');g.fillStyle='#f8f6e8';g.fillRect(0,0,192,244);g.fillStyle='#2c5948';g.fillRect(0,0,192,27);g.fillStyle='#fff';g.font='bold 13px Arial';g.fillText('CESTOVNÝ PORIADOK',6,18,180);g.fillStyle='#34463f';g.font='bold 12px Arial';g.fillText(name,8,43,176);g.font='11px Arial';g.fillText('Linky: '+(lines.join(' · ')||'—'),8,59,176);for(let i=0;i<8;i++){g.fillStyle=i%2?'#e1e7d8':'#f6f6ec';g.fillRect(7,70+i*17,178,15);g.fillStyle='#7d8a80';g.fillRect(12,75+i*17,25,2);for(let j=0;j<5;j++)g.fillRect(51+j*25,75+i*17,12,2);}g.font='9px Arial';g.fillStyle='#54675b';g.fillText('Ilustračná tabuľa simulátora',8,230,178);return c;}
function makeStopAsset(group,db,st,layout,terrain,detail){
 const {x,z,ux,uz,s,design}=layout,y=layout.y??terrain.at(x,z)+.12,ox=-uz*s,oz=ux*s,base=(u,o,h)=>[x+ux*u+ox*o,y+h,z+uz*u+oz*o];
 function rect(u,o,w,d,lo,hi,col){const p=(a,b,h)=>base(u+a*w/2,o+b*d/2,h);db.quad(p(-1,-1,lo),p(1,-1,lo),p(1,-1,hi),p(-1,-1,hi),col);db.quad(p(1,-1,lo),p(1,1,lo),p(1,1,hi),p(1,-1,hi),col);db.quad(p(1,1,lo),p(-1,1,lo),p(-1,1,hi),p(1,1,hi),col);db.quad(p(-1,1,lo),p(-1,-1,lo),p(-1,-1,hi),p(-1,1,hi),col);db.quad(p(-1,-1,hi),p(1,-1,hi),p(1,1,hi),p(-1,1,hi),col);}
 rect(0,0,.09,.09,0,2.77,0x89938e);
 function plane(canvas,u,o,h,w,hg,rotation=0){const mat=printedMaterial(canvas),m=new THREE.Mesh(new THREE.PlaneGeometry(w,hg),mat);m.position.set(...base(u,o,h));m.rotation.y=Math.atan2(ux,uz)+rotation;group.add(m);}
 for(const dir of [-1,1]){plane(stopSignCanvas(st.tags.name,design.lines),dir*.075,0,2.22,.55,1.20,dir<0?Math.PI:0);plane(timetableCanvas(st.tags.name,design.lines),dir*.075,0,1.20,.34,.44,dir<0?Math.PI:0);}
 if(!detail)return;
 const t=design.type;
 if(t!=='none'){const frame=t==='blue'?0x365985:t==='metal'?0x8e9990:t==='rural'?0xb29b80:0x344845,wall=t==='blue'?0x46688b:t==='metal'?0x87938b:t==='rural'?0xbaa98c:0x91b3ad;
  const u=-3.2,o=1.2;rect(u,o,4.0,1.65,-.04,.04,0xc0c1b2);rect(u,o,4.18,1.85,2.28,2.44,frame);
  rect(u,o+.78,4,.09,.15,2.28,wall);
  for(const a of [-1.94,1.94]){for(const b of [-.78,.78])rect(u+a,o+b,.095,.095,.03,2.28,frame);if(t!=='modern')rect(u+a,o,.08,1.56,.12,2.26,wall);else rect(u+a,o+.42,.065,.66,.32,2.18,0xa0b9b4);}
  if(t==='modern'){for(let a=-1;a<=1;a++)rect(u+a*1.3,o+.72,.07,.07,.30,2.28,frame);}
  if(design.ad){rect(u+1.6,o-.07,.13,.75,.35,2.15,0x344845);const c=document.createElement('canvas');c.width=100;c.height=170;const g=c.getContext('2d');g.fillStyle='#d8d5b9';g.fillRect(0,0,100,170);g.fillStyle='#47755b';g.fillRect(8,10,84,105);g.fillStyle='#fff';g.font='bold 12px Arial';g.fillText('TURIEC',16,139);g.font='10px Arial';g.fillText('MARTIN SIM',16,153);plane(c,u+1.68,o-.07,1.25,.68,1.45,Math.PI/2);}
 }
 if(design.bench){const u=t==='none'?-2.1:-3.2,o=t==='none'?.7:1.55;rect(u,o,1.75,.43,.45,.52,0xa08863);rect(u,o+.19,1.75,.08,.56,.95,0xa08863);for(const a of [-.68,.68])rect(u+a,o,.08,.34,.02,.46,0x56655c);}
 if(design.bin)rect(1.0,.62,.40,.40,.02,.88,0x53675b);
}
