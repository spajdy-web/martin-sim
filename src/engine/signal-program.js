// Shared by editor and simulation; times are seconds of the simulated day.
(()=>{
const mod=(a,b)=>((a%b)+b)%b;
function clockSeconds(s){if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s||''))return null;const [h,m]=s.split(':').map(Number);return h*3600+m*60}
function flashingAt(p,time){const a=clockSeconds(p?.nightStart),b=clockSeconds(p?.nightEnd),t=mod(time,86400);return a!==null&&b!==null&&a!==b&&(a<b?t>=a&&t<b:t>=a||t<b)}
function phaseResult(state,seconds=0,amber=false){return {state,seconds:Math.max(0,Math.ceil(seconds)),red:state==='red'||state==='redamber',amber:state==='amber'||state==='redamber'||amber,green:state==='green'}}
function programPhase(p,group,time,ped=false){
 if(flashingAt(p,time))return phaseResult('flash',0,!ped&&Math.floor(time*2)%2===0);
 const phases=p.phases,ys=p.yellow??3,rs=p.allRed??2,as=p.redYellow??2,cycle=phases.reduce((n,f)=>n+f.duration+ys+rs+as,0);
 let t=mod(time+(p.offset||0),cycle),i=0;
 for(;i<phases.length-1;i++){const len=phases[i].duration+ys+rs+as;if(t<len)break;t-=len}
 const f=phases[i],next=phases[(i+1)%phases.length],on=f.groups.includes(group),up=next.groups.includes(group);
 if(t<f.duration&&on)return phaseResult('green',f.duration-t);
 if(t>=f.duration&&t<f.duration+ys&&on&&!ped)return phaseResult('amber',f.duration+ys-t);
 if(t>=f.duration+ys+rs&&up&&!ped)return phaseResult('redamber',f.duration+ys+rs+as-t);
 let remaining=f.duration+ys+rs+as-t;
 for(let j=1;j<=phases.length;j++){const n=phases[(i+j)%phases.length];if(n.groups.includes(group))return phaseResult('red',remaining);remaining+=n.duration+ys+rs+as}
 return phaseResult('red',0)
}
function defaultSignalProgram(){return {phases:[{name:'A',duration:28,groups:['A']},{name:'B',duration:28,groups:['B']}],yellow:3,allRed:2,redYellow:2,offset:0,nightStart:'',nightEnd:''}}
function signalLaneBindings(tags){try{const a=JSON.parse(tags['studio:lanes']||'[]');return Array.isArray(a)?a.filter(x=>typeof x.way==='string'&&Number.isInteger(x.lane)&&x.lane>=0&&x.lane<8&&Number.isFinite(x.s)&&x.s>=0&&x.s<=1):[]}catch{return []}}
Object.assign(globalThis,{clockSeconds,flashingAt,programPhase,defaultSignalProgram,signalLaneBindings,phaseResult});
})();
