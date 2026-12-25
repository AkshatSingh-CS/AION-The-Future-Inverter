export const names=['Power','Water','Food','Communications','Mobility','Healthcare'];
export const scenarios={
 compound:{name:'Compound crisis',weights:[1.0,1.02,.74,.8,.8,.72],description:'Overlapping heat, supply disruption and infrastructure failures.'},
 heat:{name:'Extreme heat',weights:[1.18,1.39,.85,.45,.67,1.06],description:'A prolonged heat wave strains power, water and care.'},
 network:{name:'Network outage',weights:[.85,.55,.75,1.62,1.05,.66],description:'A network disruption cascades into logistics and essential services.'}
};
export const interventions=[
 {name:'Islanded microgrids',cost:4,desc:'Shield power from direct shocks.',protect:[.64,.06,0,.05,0,.04],repair:[.05,0,0,0,0,0],resilience:.03},
 {name:'Water reserves',cost:3,desc:'Buffer the water system against disruption.',protect:[0,.67,.06,0,0,.04],repair:[0,.05,0,0,0,0],resilience:.02},
 {name:'Local food depots',cost:3,desc:'Reduce exposure to disrupted supply chains.',protect:[0,.02,.61,0,.04,.02],repair:[0,0,.055,0,0,0],resilience:.03},
 {name:'Independent mesh links',cost:3,desc:'Keep critical communications connected.',protect:[.04,0,0,.69,.05,.02],repair:[0,0,0,.055,0,0],resilience:.04},
 {name:'Transport redundancy',cost:3,desc:'Provide alternative logistics routes.',protect:[0,0,.09,0,.61,.03],repair:[0,0,0,0,.055,0],resilience:.03},
 {name:'Mobile care capacity',cost:3,desc:'Keep essential healthcare accessible.',protect:[0,.03,0,.02,.02,.62],repair:[0,0,0,0,0,.055],resilience:.02},
 {name:'Mutual-aid network',cost:4,desc:'Reduce cascading dependencies across services.',protect:[.07,.07,.09,.07,.1,.11],repair:[.022,.022,.022,.022,.022,.022],resilience:.37},
 {name:'Rapid repair teams',cost:5,desc:'Accelerate restoration across all services.',protect:[.08,.08,.08,.08,.08,.08],repair:[.09,.09,.09,.09,.09,.09],resilience:.12},
];
// Fictional dependency weights: direction is source -> receiving system.
export const dependencies=[
 [0,.20,.11,.20,.09,.16],[.04,0,.12,0,0,.20],[0,0,0,0,.04,.13],
 [.10,.06,.10,0,.17,.09],[.08,.07,.19,.06,0,.12],[0,0,.03,0,.03,0]
];
export const costOf=mask=>interventions.reduce((s,a,i)=>s+((mask>>i&1)?a.cost:0),0);
// Reject malformed data and cap simulation work before any allocations.
const integer=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
export function validateSettings({scenario,severity,target,confidence,budget}={}){
 if(typeof scenario!=='string'||!Object.hasOwn(scenarios,scenario))throw new RangeError('Unknown scenario');
 if(!integer(severity,60,150)||(severity-60)%5!==0)throw new RangeError('Shock intensity must be 60–150 in steps of 5');
 if(!integer(target,25,75))throw new RangeError('Service floor must be 25–75');
 if(typeof confidence!=='number'||!Number.isFinite(confidence)||confidence<.5||confidence>.95||Math.abs(confidence*20-Math.round(confidence*20))>1e-8)throw new RangeError('Success target must be 50–95% in steps of 5');
 if(!integer(budget,0,28))throw new RangeError('Budget must be 0–28 credits');
 return Object.freeze({scenario,severity,target,confidence,budget});
}
function validateWorlds(worlds){
 if(!Array.isArray(worlds)||!integer(worlds.length,1,128))throw new RangeError('Invalid world count');
 const vector=(values,min,max)=>Array.isArray(values)&&values.length===names.length&&
  Array.from(values).every(value=>Number.isFinite(value)&&value>=min&&value<=max);
 let weeks;
 for(const world of worlds){
  if(!world||!vector(world.start,0,100)||!Number.isFinite(world.recovery)||world.recovery<0||
     !Array.isArray(world.shocks)||!integer(world.shocks.length,1,12)||
     !Array.from(world.shocks).every(shock=>vector(shock,0,Infinity)))throw new RangeError('Invalid world data');
  if(weeks===undefined)weeks=world.shocks.length;
  else if(world.shocks.length!==weeks)throw new RangeError('Worlds must have the same number of weeks');
 }
}
const validateTarget=(target)=>{if(!integer(target,25,75))throw new RangeError('Invalid service floor');};
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6D2B79F5)>>>0;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
export function makeWorlds(seed,kind,severity,n=128,weeks=12){
 if(!integer(seed,0,0xffffffff)||typeof kind!=='string'||!Object.hasOwn(scenarios,kind)||!integer(severity,60,150)||(severity-60)%5!==0||!integer(n,1,128)||!integer(weeks,1,12))throw new RangeError('Invalid or oversized simulation request');
 const rand=rng(seed),w=scenarios[kind].weights,out=[];
 for(let k=0;k<n;k++){
  const exposure=.62+rand()*.77, duration=3+Math.floor(rand()*5), recovery=.80+rand()*.45;
  const start=Array.from({length:6},()=>86+rand()*12), shocks=[];
  for(let t=0;t<weeks;t++){
   const envelope=t<duration?1:Math.exp(-(t-duration+1)*.65);
   const common=(.58+rand()*.75)*exposure*envelope;
   shocks.push(w.map(x=>(common*11+(rand()<.15?8*envelope:0)+rand()*2)*x*severity/100));
  }
  out.push({start,shocks,recovery});
 }
 return out;
}
function plan(mask){
 const protect=Array(6).fill(0),repair=Array(6).fill(0);let resilience=0;
 for(let i=0;i<interventions.length;i++)if(mask>>i&1){const a=interventions[i];for(let j=0;j<6;j++){protect[j]=1-(1-protect[j])*(1-a.protect[j]);repair[j]+=a.repair[j]}resilience=1-(1-resilience)*(1-a.resilience)}
 return {protect,repair,resilience}
}
export function evaluate(mask,worlds,target,details=false){
 if(!integer(mask,0,(1<<interventions.length)-1))throw new RangeError('Invalid intervention mask');
 validateWorlds(worlds);validateTarget(target);
 return evaluateValidated(mask,worlds,target,details);
}
// Internal hot path: callers validate the world shape once before optimization.
function evaluateValidated(mask,worlds,target,details=false){
 const a=plan(mask);let success=0,sum=0;const systemPass=Array(6).fill(0),mins=Array(6).fill(0),minimums=[],series=details?[]:null;
 for(const world of worlds){
  let x=world.start.slice(), lows=x.slice(), line=details?[Math.min(...x)]:null;
  for(const shock of world.shocks){
   const next=x.map((v,j)=>{
    let cascade=0;
    for(let i=0;i<6;i++)cascade+=Math.max(0,66-x[i])*dependencies[i][j];
    const restore=(100-v)*(.15+a.repair[j])*world.recovery;
    return clamp(v+restore-shock[j]*(1-a.protect[j])-cascade*(1-a.resilience),0,100);
   });
   x=next;for(let j=0;j<6;j++)lows[j]=Math.min(lows[j],x[j]);
   if(details)line.push(Math.min(...x));
  }
  let worst=Math.min(...lows);sum+=worst;minimums.push(worst);if(worst>=target)success++;
  for(let j=0;j<6;j++){mins[j]+=lows[j];if(lows[j]>=target)systemPass[j]++}
  if(details)series.push(line);
 }
 const n=worlds.length;minimums.sort((a,b)=>a-b);
 const r={mask,cost:costOf(mask),success:success/n,meanMin:sum/n,p10:minimums[Math.floor((n-1)*.1)],systems:mins.map((x,i)=>({meanMin:x/n,pass:systemPass[i]/n}))};
 if(details){r.traces=series[0].map((_,i)=>{const q=series.map(s=>s[i]).sort((a,b)=>a-b);return [.1,.5,.9].map(p=>q[Math.floor((n-1)*p)])});r.series=series}
 return r;
}
export function optimize(worlds,target,budget,confidence){
 validateWorlds(worlds);validateTarget(target);
 if(!integer(budget,0,28)||typeof confidence!=='number'||!Number.isFinite(confidence)||confidence<.5||confidence>.95)throw new RangeError('Invalid optimization constraints');
 let best=null,feasible=0,tested=0;const results=[];
 for(let mask=0;mask<1<<interventions.length;mask++){
  if(costOf(mask)>budget)continue;
  let r=evaluateValidated(mask,worlds,target);tested++;const meets=r.success>=confidence;if(meets)feasible++;results.push(r);
  if(!best){best=r;continue}
  const bm=best.success>=confidence;
  if(meets!==bm){if(meets)best=r;continue}
  if(meets){
   if(r.cost<best.cost||(r.cost===best.cost&&(r.success>best.success||(r.success===best.success&&r.meanMin>best.meanMin))))best=r;
  }else if(r.success>best.success||(r.success===best.success&&(r.meanMin>best.meanMin||(r.meanMin===best.meanMin&&r.cost<best.cost))))best=r;
 }
 return {best:evaluateValidated(best.mask,worlds,target,true),tested,feasible,results};
}
