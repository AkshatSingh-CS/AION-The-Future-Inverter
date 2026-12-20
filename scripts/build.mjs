import {copyFile,mkdir,rm,readdir} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const files=['index.html','guide.html','style.css','app.mjs','model.mjs','404.html'];
await rm(new URL('dist/',root),{recursive:true,force:true});
await mkdir(new URL('dist/',root),{recursive:true});
for(const name of files)await copyFile(new URL('src/public/'+name,root),new URL('dist/'+name,root));
console.log('Vercel static build: '+(await readdir(new URL('dist/',root))).join(', '));
