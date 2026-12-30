// Reusable, batched neighbourhood assets. Coordinates are facade-local metres:
// face(u,height,depth) transforms to world space. No per-prop draw calls.
function propBox(buf,face,u,y,o,w,h,d,color){
 const p=(a,b,c)=>face(u+a*w/2,y+b*h/2,o+c*d/2);
 for(const side of [-1,1]){
  buf.quad(p(side,-1,-1),p(side,-1,1),p(side,1,1),p(side,1,-1),color);
  buf.quad(p(-1,-1,side),p(1,-1,side),p(1,1,side),p(-1,1,side),color);
 }
 buf.quad(p(-1,1,-1),p(1,1,-1),p(1,1,1),p(-1,1,1),color);
}
function planterAsset(buf,face,u,y,o,seed){
 const pot=[0x936b52,0xc0ad8e,0x6a7774,0x7d7e75][seed%4],green=[0x668746,0x436a3e,0x83994a][(seed>>>4)%3];
 propBox(buf,face,u,y+.105,o,.30,.21,.29,pot);
 for(let i=0;i<3;i++){const a=u+(i-1)*.075,h=.12+(seed+i*17)%8*.012;
  propBox(buf,face,a,y+.23+h/2,o,.12,h,.15,green);
  if(seed%3===0)propBox(buf,face,a,y+.23+h+.035,o,.065,.07,.07,[0xca6e68,0xe9d694,0xb985b0][(seed+i)%3]);
 }
}
function chairAsset(buf,face,u,y,o,color=0x9f8461){
 const frame=0x5e625c;propBox(buf,face,u,y+.43,o,.43,.075,.43,color);
 for(const a of [-.16,.16])for(const z of [-.16,.16])propBox(buf,face,u+a,y+.21,o+z,.05,.42,.05,frame);
 propBox(buf,face,u,y+.76,o+.19,.42,.49,.07,color);
}
function tableAsset(buf,face,u,y,o,color=0xc0a37b){
 propBox(buf,face,u,y+.72,o,.76,.08,.56,color);
 for(const a of [-.28,.28])for(const z of [-.19,.19])propBox(buf,face,u+a,y+.34,o+z,.055,.68,.055,0x686a61);
}
function balconyAsset(buf,face,l,r,floor,seed,style,decorate=true){
 const mid=(l+r)/2,w=r-l,depth=1.03+style*.10,rail=[0x56676a,0xd1cdc0,0x846952,0x708881][style%4];
 propBox(buf,face,mid,floor-.06,depth*.5,w,.15,depth,0xa9aea4);
 const panel=[0x819693,0xa7a29a,0x968876,0x9aaeb0][style%4];
 const post=(u,o)=>{buf.quad(face(u-.023,floor+.015,o),face(u+.023,floor+.015,o),face(u+.023,floor+.98,o),face(u-.023,floor+.98,o),rail);buf.quad(face(u,floor+.015,o-.023),face(u,floor+.015,o+.023),face(u,floor+.98,o+.023),face(u,floor+.98,o-.023),rail);};
 for(const u of [l,r]){post(u,.08);post(u,depth);propBox(buf,face,u,floor+.96,depth*.54,.055,.075,depth-.08,rail);
  if(style===1||style===3)propBox(buf,face,u,floor+.46,depth*.54,.032,.77,depth-.1,panel);else for(let o=.22;o<depth;o+=.23)post(u,o);}
 propBox(buf,face,mid,floor+.96,depth,w+.055,.07,.07,rail);
 propBox(buf,face,mid,floor+.10,depth,w,.055,.055,rail);
 if(style===1||style===3){for(let u=l+.04;u<r-.08;u+=.66){const ww=Math.min(.59,r-u-.04);if(ww>.07){propBox(buf,face,u+ww/2,floor+.48,depth-.023,ww,.75,.033,panel);post(u,depth);}}}
 else for(let u=l+.24;u<r-.04;u+=.23)post(u,depth);
 if(!decorate)return;
 // Varied independent contents, fixed for the duration of a ride.
 if(seed%3===0){planterAsset(buf,face,l+.22,floor,depth-.21,seed);if(w>1.8)planterAsset(buf,face,r-.24,floor,depth-.22,seed+7);}
 if(seed%4===0&&w>1.45){const x=mid-.22,o=.6;propBox(buf,face,x,floor+.78,o,w*.67,.04,.43,0xaeb8b6);
  for(const a of [-1,1])propBox(buf,face,x+a*w*.29,floor+.40,o,.045,.8,.05,0x737f80);
  const clothes=[0xe9e1d5,0xc5ac62,0xa46461,0x7192b1,0x8eaa91];for(let j=0;j<3;j++){const u=x+(j-1)*w*.19;propBox(buf,face,u,floor+.55,o+.2,w*.16,.44,.025,clothes[(seed+j)%5]);}
 }else if(seed%5===1&&w>1.65){chairAsset(buf,face,l+.31,floor,.6);tableAsset(buf,face,r-.41,floor,.55);propBox(buf,face,r-.48,floor+.80,.58,.11,.08,.10,0xe5dfcf);}
 else if(seed%6===2){propBox(buf,face,r-.30,floor+.24,.38,.45,.48,.36,0x887d61);}
}
function patioAsset(buf,face,w,d,seed,cafe=false){
 const h=.045;propBox(buf,face,0,h/2,d*.5,w,h,d,seed%2?0xa9a59a:0xb8a48c);
 // Timber boards or paving seams. Only placed in clear space by the map generator.
 for(let o=.25;o<d;o+=.38)propBox(buf,face,0,h+.006,o,w,.012,.014,0x928d82);
 tableAsset(buf,face,-w*.17,h,d*.49);
 chairAsset(buf,face,-w*.36,h,d*.49,0x937d60);chairAsset(buf,face,w*.09,h,d*.49,0xa28e68);
 if(cafe||seed%3===0){const u=-w*.17,o=d*.49;propBox(buf,face,u,h+1.12,o,.045,2.24,.045,0x686e69);
  const col=cafe?0xb75c47:[0xddd2b1,0x768d7d,0xb29169][seed%3],top=face(u,h+2.35,o);
  for(let i=0;i<8;i++){const a=i*Math.PI/4,b=a+Math.PI/4;buf.tri(top,face(u+1.02*Math.cos(a),h+1.99,o+1.02*Math.sin(a)),face(u+1.02*Math.cos(b),h+1.99,o+1.02*Math.sin(b)),col);}
 }
 planterAsset(buf,face,w*.36,h,d*.79,seed+2);
 if(seed%2===0)planterAsset(buf,face,w*.36,h,.3,seed+11);
}
function emitWaitingPerson(buf,face){
 // Low-poly standing figure with distinct clothing, hands, shoes and a small shoulder bag.
 propBox(buf,face,-.10,.08,0,.16,.15,.29,0x323837);propBox(buf,face,.10,.08,0,.16,.15,.29,0x323837);
 for(const side of [-1,1]){propBox(buf,face,side*.102,.43,0,.155,.62,.18,0x4d565b);propBox(buf,face,side*.25,1.08,.015,.115,.47,.14,0x6b8990);propBox(buf,face,side*.25,.79,.015,.10,.13,.12,0xc49b7b);}
 propBox(buf,face,0,.78,0,.38,.19,.245,0x4b5557);
 propBox(buf,face,0,1.12,0,.405,.58,.25,0x6f9290);
 propBox(buf,face,0,1.45,0,.12,.12,.12,0xc49b7b);
 const ring=(y,rx,rz)=>Array.from({length:8},(_,i)=>face(Math.cos(i*Math.PI/4)*rx,y,Math.sin(i*Math.PI/4)*rz));
 const low=ring(1.48,.095,.085),mid=ring(1.60,.125,.11),top=ring(1.73,.085,.075);
 for(let i=0;i<8;i++){const j=(i+1)%8;buf.quad(low[i],low[j],mid[j],mid[i],0xc49b7b);buf.quad(mid[i],mid[j],top[j],top[i],i<4?0x5b483c:0xc49b7b);buf.tri(top[i],top[j],face(0,1.76,0),0x554237);}
 propBox(buf,face,.22,.93,.12,.21,.28,.14,0x8a6c4e);
}
