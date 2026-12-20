import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const routes=[['/','index.html','text/html; charset=utf-8'],['/index.html','index.html','text/html; charset=utf-8'],['/guide.html','guide.html','text/html; charset=utf-8'],['/guide','guide.html','text/html; charset=utf-8'],['/style.css','style.css','text/css; charset=utf-8'],['/app.mjs','app.mjs','text/javascript; charset=utf-8'],['/model.mjs','model.mjs','text/javascript; charset=utf-8']];
const assets=Object.create(null);
for(const [route,filename,type] of routes)assets[route]={type,body:await readFile(new URL('src/public/'+filename,root),'utf8')};
const handler=await readFile(new URL('src/worker/handler.mjs',root),'utf8');
await rm(new URL('build/worker/',root),{recursive:true,force:true});await mkdir(new URL('build/worker/',root),{recursive:true});
await writeFile(new URL('build/worker/index.mjs',root),'// Generated from the explicit asset allowlist and security handler.\nconst ASSETS=Object.freeze('+JSON.stringify(assets)+');\n'+handler);
console.log('AION hardened Worker built with '+routes.length+' allowlisted routes.');
