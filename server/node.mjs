import {createServer} from 'node:http';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {store} from './sqlite.mjs';
import {localAPI} from './session.mjs';
import {files} from './files.mjs';
import {respond} from './assets.mjs';
process.umask(0o077);
const folder=resolve(process.env.CRADLEFOLK_DATA||'data');
mkdirSync(folder,{recursive:true,mode:0o700});
const storage=store(resolve(folder,'cradlefolk.sqlite')),api=localAPI(storage),archive=files();
const host=process.env.HOST||'127.0.0.1',port=Number(process.env.PORT||3000);
const base=process.env.CRADLEFOLK_ORIGIN;
if(base&&new URL(base).origin!==base)throw new Error('Set CRADLEFOLK_ORIGIN to a full origin without a trailing slash.');
if(host!=='127.0.0.1'&&host!=='localhost'&&!base?.startsWith('https://'))throw new Error('Configure a HTTPS reverse proxy and CRADLEFOLK_ORIGIN before external use.');
createServer(async(req,res)=>{
 try{
  const local=/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host||'');
  if(!local&&!base){res.writeHead(403);res.end();return}
  const origin=base||'http://'+req.headers.host;
  const url=new URL(req.url,origin);
  if(url.origin!==origin){res.writeHead(403);res.end();return}
  let reply;
  if(url.pathname.startsWith('/api/')){
   const parts=[];let len=0;
   for await(const chunk of req){len+=chunk.length;if(len>=105000){res.writeHead(413);res.end();return}parts.push(chunk)}
   const request=new Request(url,{method:req.method,headers:req.headers,body:len?Buffer.concat(parts):undefined});
   reply=await api(request,req.socket.remoteAddress);
  }else reply=respond(url.pathname,archive);
  res.writeHead(reply.status,Object.fromEntries(reply.headers));
  res.end(Buffer.from(await reply.arrayBuffer()));
 }catch{res.writeHead(400);res.end('Invalid request.')}
}).listen(port,host,()=>console.log(`Cradlefolk listening on ${host}:${port}`));
