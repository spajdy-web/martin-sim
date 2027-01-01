// Shared road layout for the editor and simulation.
(()=>{
const ROAD_EDGE=.25,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),numeric=(s,fallback=0)=>{const a=parseFloat(String(s||'').replace(',','.'));return Number.isFinite(a)&&a>0?a:fallback;};
const VRUTKY_WIDE=new Set(['1017791186','1017855246']);
function roadProfile(tags,busRoute=false,wayId=null){
 const hw=tags.highway,reverse=tags.oneway==='-1',one=['yes','1','-1','true'].includes(tags.oneway)||tags.junction==='roundabout'||(hw==='motorway'&&tags.oneway!=='no');
 const count=t=>t?t.split('|').length:0,turnF=tags['turn:lanes:forward']||'',turnB=tags['turn:lanes:backward']||'',turnO=tags['turn:lanes']||'';
 const both=one?0:Math.min(1,Math.round(numeric(tags['lanes:both_ways'])));
 const guessed=one?Math.max(1,count(turnO)):['service','track','pedestrian','living_street'].includes(hw)?((numeric(tags.width)>=5.5||busRoute&&hw==='service'&&!tags.lanes&&!tags.service)?2:1):2;
 const taggedF=Math.round(numeric(tags['lanes:forward'],count(turnF))),taggedB=Math.round(numeric(tags['lanes:backward'],count(turnB)));
 let lanes=clamp(Math.round(numeric(tags.lanes,taggedF+taggedB+both||guessed)),1,8);
 if(!one&&!['service','track','pedestrian','living_street'].includes(hw))lanes=Math.max(2,lanes);
 let forward=one?(reverse?0:lanes):lanes===1?1:clamp(taggedF||lanes-taggedB-both||(Math.ceil(lanes/2)),1,Math.max(1,lanes-both-1));
 if(!one&&!taggedF&&!taggedB)forward=lanes===1?1:Math.ceil((lanes-both)/2);
 const backward=one?(reverse?lanes:0):lanes===1?1:lanes-forward-both;
 const minor=['service','track','pedestrian','living_street'].includes(hw);
 const desired=minor&&!busRoute?3.0:3.5;
 // Respect explicitly narrow streets, but bus routes and ordinary roads retain a usable minimum.
 const minimum=minor&&!busRoute?2.75:3.5;
 const singleShared=busRoute&&lanes===1&&!one;
 const width=clamp(Math.max(lanes*minimum+2*ROAD_EDGE,numeric(tags.width,lanes*desired+2*ROAD_EDGE),singleShared?4.8:0,VRUTKY_WIDE.has(wayId)?8.4:0),3.25,36);
 const laneWidth=(width-2*ROAD_EDGE)/lanes;
 const explicitSidewalk=tags.sidewalk, walk=!['motorway','motorway_link','trunk','trunk_link','service','track','pedestrian','living_street'].includes(hw);
 const widths=(tags['studio:lane_widths']||'').split('|').map(Number);const customWidths=widths.length===lanes&&widths.every(v=>v>=2&&v<=8)&&Math.abs(widths.reduce((a,b)=>a+b,0)-(width-2*ROAD_EDGE))<.05?widths:null;
 return {customWidths,markings:(tags['studio:markings']||'').split('|'),placement:tags.placement||'',roundabout:tags.junction==='roundabout',passing:tags.overtaking!=='no'&&tags['overtaking:forward']!=='no'&&tags['overtaking:backward']!=='no',width,lanes,laneWidth,minLaneWidth:minimum,busRoute,forward,backward,both,one,reverse,hw,turnF:(one&&!reverse?turnO||turnF:turnF).split('|'),turnB:(one&&reverse?turnO||turnB:turnB).split('|'),sidewalkL:explicitSidewalk==='both'||explicitSidewalk==='left'||(!explicitSidewalk&&walk),sidewalkR:explicitSidewalk==='both'||explicitSidewalk==='right'||(!explicitSidewalk&&walk),surface:tags.surface||'asphalt',maxspeed:tags.maxspeed||'',name:tags.name||tags.ref||'',lit:tags.lit||'',restricted:tags.access==='private'||tags.access==='no',level:parseInt(tags.layer||0)||0};
}
function laneCenter(r,dir=1,index=0){if(r.lanes===1)return 0;if(r.customWidths){const q=Math.max(0,Math.min(r.lanes-1,dir===1?r.lanes-1-index:index)),i=Math.floor(q),j=Math.min(r.lanes-1,i+1),mid=k=>(laneDivider(r,k)+laneDivider(r,k+1))/2;return mid(i)+(mid(j)-mid(i))*(q-i);}return dir*(r.width/2-ROAD_EDGE-r.laneWidth*(index+.5));}
function laneDivider(r,i){return -r.width/2+ROAD_EDGE+(r.customWidths?r.customWidths.slice(0,i).reduce((a,b)=>a+b,0):r.laneWidth*i);}

Object.assign(globalThis,{roadProfile,laneCenter,laneDivider,VRUTKY_WIDE});
})();

// Editable lane geometry is stored in the road's own chainage, not in duplicated
// map coordinates. Each lane has its own nodes and width at every node.
(()=>{
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function wayStations(w){const s=[0];for(let i=1;i<w.p.length;i++)s.push(s.at(-1)+Math.hypot(w.p[i][0]-w.p[i-1][0],w.p[i][1]-w.p[i-1][1]));return s}
function laneDirection(pr,i){return pr.one?(pr.reverse?-1:1):i<pr.backward?-1:i>=pr.backward+pr.both?1:0}
function lanePhysicalIndex(pr,dir,i){return dir===1?pr.lanes-1-i:i}
function laneTravelIndex(pr,dir,i){return dir===1?pr.lanes-1-i:i}
function defaultLaneLayout(w,pr){const stations=wayStations(w),len=stations.at(-1)||1;return Array.from({length:pr.lanes},(_,i)=>({nodes:stations.map((s,j)=>[j===stations.length-1?1:s/len,(laneDivider(pr,i)+laneDivider(pr,i+1))/2,laneDivider(pr,i+1)-laneDivider(pr,i)]).filter((n,i,a)=>!i||n[0]>a[i-1][0])}))}
function laneLayout(w,pr){return w.laneLayout?.length===pr.lanes?w.laneLayout:defaultLaneLayout(w,pr)}
function sampleLane(a,s){const rows=a.nodes;s=clamp(s,0,1);let i=1;while(i<rows.length-1&&rows[i][0]<s)i++;const x=rows[i-1],y=rows[i],u=clamp((s-x[0])/(y[0]-x[0]||1),0,1);return [x[1]+(y[1]-x[1])*u,x[2]+(y[2]-x[2])*u]}
function laneBounds(layout,s){const v=layout.map(a=>sampleLane(a,s));return [Math.min(...v.map(a=>a[0]-a[1]/2))-.25,Math.max(...v.map(a=>a[0]+a[1]/2))+.25]}
function laneWorld(w,s,o=0){const st=wayStations(w),d=clamp(s,0,1)*st.at(-1);let i=1;while(i<st.length-1&&st[i]<d)i++;const a=w.p[i-1],b=w.p[i],len=st[i]-st[i-1]||1,u=clamp((d-st[i-1])/len,0,1);let nx=-(b[1]-a[1])/len,nz=(b[0]-a[0])/len;
 // A shared miter at an original vertex makes both adjacent segments meet.
 let j=u<1e-7?i-1:u>1-1e-7?i:-1;if(j>0&&j<w.p.length-1){const p=w.p[j-1],q=w.p[j],r=w.p[j+1],A=Math.hypot(q[0]-p[0],q[1]-p[1])||1,B=Math.hypot(r[0]-q[0],r[1]-q[1])||1;let x=-(q[1]-p[1])/A-(r[1]-q[1])/B,z=(q[0]-p[0])/A+(r[0]-q[0])/B,L=Math.hypot(x,z)||1;x/=L;z/=L;const m=1/Math.max(.72,x*nx+z*nz);nx=x*m;nz=z*m;}
 return [a[0]+(b[0]-a[0])*u+nx*o,a[1]+(b[1]-a[1])*u+nz*o]}
function lanePolyline(w,a,edge=0){const st=wayStations(w),len=st.at(-1)||1,ss=[...new Set([...st.map(n=>n/len),...a.nodes.map(n=>n[0])])].sort((a,b)=>a-b);return ss.map(s=>{const [o,width]=sampleLane(a,s);return laneWorld(w,s,o+edge*width/2)})}
function laneAllowed(pr,dir,i){const tags=dir===1?pr.turnF:pr.turnB;return tags?.[tags.length-1-i]||''}
function laneFlag(dot,cross){return dot<-.82?'reverse':dot>.72?'through':cross>0?'right':'left'}
function laneAccept(tag,flag){return !tag||tag==='none'||tag.split(';').some(x=>x===flag||x==='slight_'+flag||x.startsWith('merge_to_')&&flag==='through')}
function laneWayTransition(a,ad,b,bd,flag,fromIndex=null){const ap=a.profile||a,bp=b.profile||b,al=a.laneLayout,bl=b.laneLayout,rows=[];for(let i=0;i<ap.lanes;i++){if(laneDirection(ap,i)!==ad&&ap.lanes!==1)continue;if(fromIndex!==null&&i!==fromIndex)continue;const l=al?.[i],tag=laneAllowed(ap,ad,laneTravelIndex(ap,ad,i));if(!laneAccept(tag,flag))continue;for(let j=0;j<bp.lanes;j++){if(laneDirection(bp,j)!==bd&&bp.lanes!==1)continue;if(l?.links!==undefined&&!l.links.some(t=>t.way===b.id&&t.lane===j))continue;if(bl?.[j]&&sampleLane(bl[j],bd===1?0:1)[1]<1.5)continue;rows.push({from:i,to:j})}}return rows}
Object.assign(globalThis,{wayStations,laneDirection,lanePhysicalIndex,laneTravelIndex,defaultLaneLayout,laneLayout,sampleLane,laneBounds,laneWorld,lanePolyline,laneAllowed,laneFlag,laneAccept,laneWayTransition});
})();
