/* Progress is raised only after a real stage completes. Allow the browser to
   paint the current stage before the next synchronous geometry/data task. */
(function(){
 const overlay=document.getElementById('loading21'),needle=document.getElementById('loadNeedle21'),status=document.getElementById('loadLabel21'),detail=document.getElementById('loadDetail21');
 let progress=0,raf=0;
 function set(n,label){progress=Math.max(progress,Math.min(1,n));needle.setAttribute('transform','rotate('+(-90+180*progress)+' 160 148)');detail.textContent=label;for(const e of document.querySelectorAll('[data-load-stage]'))e.classList.toggle('done',progress>=Number(e.dataset.loadStage));}
 const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 window.MartinLoading={set,paint,async stage(n,label){set(n,label);await paint()},ready(){set(1,'Všetky systémy pripravené');status.textContent='READY';setTimeout(()=>{overlay.classList.add('finished');setTimeout(()=>overlay.classList.add('hidden'),280)},350)},fail(){overlay.classList.add('hidden')},begin(label){progress=0;status.textContent='LOADING';overlay.classList.remove('finished','hidden');set(0,label)}};
})();
