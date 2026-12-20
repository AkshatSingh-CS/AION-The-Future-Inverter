import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const config=JSON.parse(await readFile(new URL('vercel.json',root),'utf8'));
test('Vercel build publishes only public allowlisted assets',async()=>{
 assert.deepEqual((await readdir(new URL('dist/',root))).sort(),['404.html','app.mjs','guide.html','index.html','model.mjs','style.css']);
 assert.equal(config.buildCommand,'npm run build');assert.equal(config.outputDirectory,'dist');
});
test('Vercel configuration sets strict security response headers',()=>{
 const rule=config.headers.find(x=>x.source==='/(.*)');assert.ok(rule);
 const h=Object.fromEntries(rule.headers.map(x=>[x.key.toLowerCase(),x.value]));const policy=h['content-security-policy'];
 for(const directive of ["default-src 'none'","script-src 'self'","connect-src 'none'","frame-ancestors 'none'","base-uri 'none'","form-action 'none'","require-trusted-types-for 'script'"])assert.ok(policy.includes(directive));
 assert.doesNotMatch(policy,/unsafe-inline|unsafe-eval/);assert.equal(h['x-frame-options'],'DENY');assert.equal(h['x-content-type-options'],'nosniff');assert.equal(h['referrer-policy'],'no-referrer');assert.match(h['strict-transport-security'],/max-age=31536000/);assert.match(h['permissions-policy'],/microphone=\(\)/);
});
test('both user guide and simulator cross-link and have no executable inline content',async()=>{
 const page=await readFile(new URL('dist/index.html',root),'utf8');const guide=await readFile(new URL('dist/guide.html',root),'utf8');
 assert.match(page,/href="\/guide.html"/);assert.match(guide,/href="\/"/);assert.match(guide,/model-generated|synthetic/i);assert.doesNotMatch(guide,/<script\b|\son[a-z]+\s*=/i);assert.doesNotMatch(page,/<script(?![^>]*\bsrc=)[^>]*>/i)
});
