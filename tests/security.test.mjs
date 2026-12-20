import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../build/worker/index.mjs';
import {makeWorlds,evaluate,optimize,costOf,validateSettings} from '../src/public/model.mjs';
const request=(path,method='GET')=>worker.fetch(new Request('https://example.invalid'+path,{method}));
const EXPECTED_POLICY=["default-src 'none'","script-src 'self'","script-src-attr 'none'","style-src 'self'","connect-src 'none'","object-src 'none'","frame-ancestors 'none'","base-uri 'none'","form-action 'none'","require-trusted-types-for 'script'","trusted-types 'none'"];
test('GET assets have all hardening headers and correct MIME types',async()=>{
 for(const [path,mime] of [['/','text/html'],['/index.html','text/html'],['/guide.html','text/html'],['/guide','text/html'],['/app.mjs','text/javascript'],['/model.mjs','text/javascript'],['/style.css','text/css']]){
  const r=await request(path);assert.equal(r.status,200);assert.ok(r.headers.get('content-type').startsWith(mime));assert.ok((await r.text()).length>0);
  const csp=r.headers.get('content-security-policy');for(const d of EXPECTED_POLICY)assert.ok(csp.includes(d),d);
  assert.ok(!csp.includes("'unsafe-inline'")&&!csp.includes("'unsafe-eval'"));
  for(const [h,v] of [['x-frame-options','DENY'],['x-content-type-options','nosniff'],['referrer-policy','no-referrer'],['cross-origin-resource-policy','same-origin'],['cross-origin-opener-policy','same-origin'],['cache-control','private, no-store, max-age=0']])assert.equal(r.headers.get(h),v);
  assert.ok(r.headers.get('strict-transport-security').includes('max-age=31536000'));assert.ok(r.headers.get('permissions-policy').includes('camera=()'));assert.equal(r.headers.get('access-control-allow-origin'),null)
 }
});
test('HEAD has no response body and same protections',async()=>{const r=await request('/app.mjs','HEAD');assert.equal(r.status,200);assert.equal(await r.text(),'');assert.ok(r.headers.has('content-security-policy'))});
test('unlisted routes, encoded traversal and secrets are not served',async()=>{
 for(const p of ['/admin','/.env','/.git/config','/src/public/model.mjs','/src/worker/handler.mjs','/dist/server/index.js','/package.json','/SECURITY.md','/%2e%2e%2f.env','/style.css%2f..%2f.env','/__proto__','/constructor','/api/run','/model.mjs/']){
  const r=await request(p);assert.equal(r.status,404,p);assert.equal(await r.text(),'Not found');assert.equal(r.headers.get('x-content-type-options'),'nosniff');
 }
});
test('mutating and unsupported methods are rejected without CORS',async()=>{
 for(const m of ['POST','PUT','DELETE','PATCH','OPTIONS']){const r=await request('/',m);assert.equal(r.status,405);assert.equal(r.headers.get('allow'),'GET, HEAD');assert.equal(r.headers.get('access-control-allow-origin'),null)}
});
test('reflected query cannot inject content',async()=>{const a=await request('/'),b=await request('/?x=%3Cscript%3Ebad%3C%2Fscript%3E');assert.equal(await a.text(),await b.text());});
test('client contains no dynamic executable HTML, network requests or inline handlers',async()=>{
 const app=await readFile(new URL('../src/public/app.mjs',import.meta.url),'utf8');const html=await readFile(new URL('../src/public/index.html',import.meta.url),'utf8');
 assert.doesNotMatch(app,/\b(innerHTML|outerHTML|insertAdjacentHTML|eval|Function|fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage)\b/);
 assert.doesNotMatch(html,/<script(?![^>]*\bsrc=)[^>]*>|\son[a-z]+\s*=|<iframe\b/i);assert.doesNotMatch(html,/https?:\/\//);
});
const good={scenario:'compound',severity:120,target:48,confidence:.8,budget:12};
test('settings validation rejects unknown and malformed values',()=>{
 assert.deepEqual(validateSettings(good),good);
 for(const bad of [{scenario:'__proto__'},{scenario:'constructor'},{scenario:'<script>'},{severity:1000000},{severity:NaN},{severity:61},{target:24},{target:75.5},{confidence:Infinity},{confidence:.96},{confidence:.81},{budget:-1},{budget:100},{budget:'12'}]) assert.throws(()=>validateSettings({...good,...bad}),RangeError);
});
test('engine rejects oversized worlds, invalid seeds, masks and optimization inputs',()=>{
 assert.throws(()=>makeWorlds(0,'compound',120,10000000),RangeError);assert.throws(()=>makeWorlds(-1,'compound',120),RangeError);assert.throws(()=>makeWorlds(0,'__proto__',120),RangeError);assert.throws(()=>makeWorlds(0,'compound',120,128,100),RangeError);
 const w=makeWorlds(2027,'compound',120);assert.throws(()=>evaluate(256,w,48),RangeError);assert.throws(()=>evaluate(0,[],48),RangeError);assert.throws(()=>optimize(w,48,1e10,.8),RangeError);
});
test('default simulation is deterministic and exhaustively finds a minimum-cost plan',()=>{
 const w=makeWorlds(2027,'compound',120);assert.deepEqual(w,makeWorlds(2027,'compound',120));const b=evaluate(0,w,48,true),r=optimize(w,48,12,.8);assert.equal(b.success,28/128);assert.equal(r.best.success,112/128);assert.equal(r.best.cost,12);assert.equal(r.tested,97);assert.equal(r.best.traces.length,13);assert.ok(r.results.filter(x=>x.success>=.8).every(x=>x.cost>=r.best.cost));assert.equal(optimize(w,48,0,.8).best.mask,0);assert.equal(costOf(255),28);
});
