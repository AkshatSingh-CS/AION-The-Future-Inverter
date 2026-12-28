import {createServer} from 'node:http';
import worker from '../build/worker/index.mjs';
const flag=(name)=>{const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:undefined};
const port=Number(flag('--port')||process.env.PORT||4173),host=flag('--host')||process.env.HOST||'127.0.0.1';
const server=createServer(async(req,res)=>{
 try{
   const request=new Request('http://localhost'+req.url,{method:req.method});
   const response=await worker.fetch(request);
   res.writeHead(response.status,Object.fromEntries(response.headers));
   res.end(response.body?Buffer.from(await response.arrayBuffer()):undefined);
 }catch{res.writeHead(500,{'Content-Type':'text/plain','Cache-Control':'no-store'});res.end('Preview error');}
});
server.listen(port,host,()=>console.log('AION preview ready on '+server.address().port));
