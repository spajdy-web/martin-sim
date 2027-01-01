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
