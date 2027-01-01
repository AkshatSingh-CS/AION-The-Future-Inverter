import {names,scenarios,interventions,costOf,makeWorlds,evaluate,optimize,validateSettings} from './model.mjs';
const $=id=>document.getElementById(id);
const ids=['scenario','severity','target','confidence','budget'];
const percent=v=>Math.round(v*100)+'%';
let seed=2027,state=null,base=null,active=null,result=null,worlds=null,dirty=false,busy=false;
const rawSettings=()=>({scenario:$('scenario').value,severity:+$('severity').value,target:+$('target').value,confidence:+$('confidence').value/100,budget:+$('budget').value});
function updateLabels(){
 const p=rawSettings();$('scenario-desc').textContent=Object.hasOwn(scenarios,p.scenario)?scenarios[p.scenario].description:'Select a supported scenario.';
 $('severity-val').textContent=p.severity+'%';$('target-val').textContent=p.target+'%';$('confidence-val').textContent=percent(p.confidence);
 $('budget-val').textContent=p.budget+' credits';$('seed').textContent=seed;
}
function markDirty(){dirty=true;updateLabels();$('dirty').textContent='Inputs changed. Run the inverter to test them.';$('dirty').hidden=false;$('result-status').textContent='Inputs pending';}
function status(message,warn=false){
 const dot=document.createElement('span');dot.className='live';
 const text=document.createElement('strong');text.textContent=message;
 $('plan-status').className='plan-status'+(warn?' warn':'');$('plan-status').replaceChildren(dot,text);
}
function showError(message){$('dirty').textContent=message;$('dirty').hidden=false;$('result-status').textContent='Input rejected';}
function setBusy(value){busy=value;$('run').disabled=value;$('reseed').disabled=value;$('restore').disabled=value;for(const e of $('actions').querySelectorAll('button'))e.disabled=value;for(const id of ids)$(id).disabled=value;}
function run(){
 if(busy)return;
 let requested;
 updateLabels();
 try{requested=validateSettings(rawSettings());}catch{showError('Invalid settings. Select a supported scenario and values within the displayed ranges.');return;}
 dirty=false;$('dirty').hidden=true;setBusy(true);
 $('result-status').textContent='Simulating…';status('Simulating possible worlds');
 // Fixed, bounded and paired scenario search. Commit a result only after all calculations pass.
 requestAnimationFrame(()=>setTimeout(()=>{
  try{
   const nextWorlds=makeWorlds(seed,requested.scenario,requested.severity,128,12);
   const nextBase=evaluate(0,nextWorlds,requested.target,true),nextResult=optimize(nextWorlds,requested.target,requested.budget,requested.confidence);
   worlds=nextWorlds;base=nextBase;result=nextResult;active=result.best;state=requested;
   render();
  }catch{showError('The simulation could not run. Change settings and try again.');status('Simulation stopped',true);}
  finally{setBusy(false);}
 },10));
}
function render(){
 const met=active.success>=state.confidence && active.cost<=state.budget;
 const isOptimal=active.mask===result.best.mask;
 $('base-p').textContent=percent(base.success);$('best-p').textContent=percent(active.success);
 const delta=Math.round((active.success-base.success)*100);$('improvement').textContent=(delta>=0?'+':'')+delta+' pp';
 $('active-label').textContent=isOptimal?'Optimized intervention':'Custom intervention';
 $('result-status').textContent=dirty?'Inputs pending':met?'Target met':'Target not met';
 status(met?(isOptimal?'Viable plan discovered':'Custom plan meets target'):(active.cost>state.budget?'Over budget':isOptimal?'No plan meets both constraints':'Custom plan misses target'),!met);
 $('plan-description').textContent=met&&isOptimal?'Cheapest tested plan reaching the requested success rate.':met?'This modified plan meets the target within budget.':isOptimal?'Showing the highest success rate achievable under this model and budget.':'Try a different set of interventions or restore the optimized plan.';
 $('cost').textContent=active.cost+' cr';$('allowance').textContent=state.budget+' cr';$('worlds-count').textContent=worlds.length;
 $('cost-bar').style.width=(state.budget===0?(active.cost?100:0):Math.min(active.cost/state.budget*100,100))+'%';
 $('cost-bar').style.background=active.cost>state.budget?'#ec8b93':'#5ce7bd';
 $('tested').textContent=result.tested;$('evaluations').textContent=(result.tested*worlds.length).toLocaleString();$('feasible').textContent=result.feasible;
 $('actions').replaceChildren();
 interventions.forEach((a,i)=>{
  const chosen=!!(active.mask>>i&1),b=document.createElement('button');b.className='action'+(chosen?' selected':'');b.type='button';b.setAttribute('aria-pressed',chosen);
  const check=document.createElement('span');check.className='check';check.textContent=chosen?'✓':'';
  const words=document.createElement('span');words.className='action-name';words.textContent=a.name;
  const desc=document.createElement('span');desc.className='action-desc';desc.textContent=a.desc;words.append(desc);
  const price=document.createElement('span');price.className='action-cost';price.textContent=a.cost+' cr';
  b.append(check,words,price);b.addEventListener('click',()=>{if(busy)return;active=evaluate(active.mask^(1<<i),worlds,state.target,true);render();$('actions').children[i]?.focus()});$('actions').append(b)
 });
 $('systems').replaceChildren();
 names.forEach((name,i)=>{
  const b=base.systems[i].meanMin,a=active.systems[i].meanMin;
  const row=document.createElement('div');row.className='system-row';
  const label=document.createElement('span');label.className='system-name';label.textContent=name;
  const dual=document.createElement('div');dual.className='dual';
  for(const [cls,value] of [['base',b],['chosen',a]]){
   const track=document.createElement('div');track.className='track';
   const bar=document.createElement('i');bar.className=cls;bar.style.width=Math.max(0,Math.min(100,value))+'%';track.append(bar);dual.append(track);
  }
  const num=document.createElement('div');num.className='system-num';num.append(document.createTextNode(Math.round(b)+' '));
  const bold=document.createElement('b');bold.textContent='→ '+Math.round(a);num.append(bold);
  row.append(label,dual,num);row.setAttribute('aria-label',name+': mean lowest service without intervention '+Math.round(b)+' percent, with selected plan '+Math.round(a)+' percent');$('systems').append(row)
 });
 draw();
}
function draw(){
 if(!base||!active)return;const canvas=$('chart'),rect=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),w=rect.width,h=rect.height;
 if(w<1||h<1)return;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);const c=canvas.getContext('2d');c.scale(dpr,dpr);
 const l=35,r=13,t=12,b=29,pw=w-l-r,ph=h-t-b;
 const X=i=>l+i/12*pw,Y=v=>t+(100-v)*ph/100;
 c.font='10px ui-monospace, monospace';c.lineWidth=1;c.textAlign='right';c.textBaseline='middle';
 for(let value=0;value<=100;value+=25){c.strokeStyle='#24323f';c.beginPath();c.moveTo(l,Y(value));c.lineTo(w-r,Y(value));c.stroke();c.fillStyle='#9aabb9';c.fillText(value,l-7,Y(value))}
 c.textAlign='center';c.textBaseline='alphabetic';for(let i=0;i<=12;i+=2){let x=X(i);c.fillStyle='#9aabb9';c.fillText(i===0?'NOW':'W'+i,x,h-8)}
 function band(traces,fill){c.fillStyle=fill;c.beginPath();traces.forEach((a,i)=>i?c.lineTo(X(i),Y(a[2])):c.moveTo(X(i),Y(a[2])));for(let i=traces.length-1;i>=0;i--)c.lineTo(X(i),Y(traces[i][0]));c.closePath();c.fill()}
 function line(traces,color){c.beginPath();traces.forEach((a,i)=>i?c.lineTo(X(i),Y(a[1])):c.moveTo(X(i),Y(a[1])));c.strokeStyle=color;c.lineWidth=2.25;c.lineJoin='round';c.stroke();for(let i=0;i<traces.length;i++){c.beginPath();c.arc(X(i),Y(traces[i][1]),2.1,0,Math.PI*2);c.fillStyle=color;c.fill()}}
 band(base.traces,'#ea7e8e21');band(active.traces,'#5ce7bd2b');
 c.strokeStyle='#e7c58b';c.setLineDash([6,5]);c.lineWidth=1.2;c.beginPath();c.moveTo(l,Y(state.target));c.lineTo(w-r,Y(state.target));c.stroke();c.setLineDash([]);
 line(base.traces,'#e88b93');line(active.traces,'#5ce7bd');
 canvas.setAttribute('aria-label','Chart of weakest service over 12 weeks. Baseline '+percent(base.success)+' successful worlds; selected plan '+percent(active.success)+'. Target '+state.target+'%. Shaded bands show 10th to 90th percentiles.')
}
ids.forEach(id=>$(id).addEventListener('input',markDirty));$('run').addEventListener('click',run);
$('reseed').addEventListener('click',()=>{if(busy)return;seed=(seed+7919)>>>0;run()});$('restore').addEventListener('click',()=>{if(!busy&&result){active=result.best;render()}});
if(typeof ResizeObserver==='function'){
 new ResizeObserver(draw).observe($('chart'));
}else{
 window.addEventListener('resize',draw);
}
updateLabels();run();
