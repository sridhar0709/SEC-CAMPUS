import {DatabaseSync} from 'node:sqlite';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
await import('./build.mjs');
const {default:worker}=await import('./dist/server/index.js');
const data=process.env.ONECAMPUS_DATA||'data';
mkdirSync(data,{recursive:true});const sqlite=new DatabaseSync(join(data,'campus.sqlite'));sqlite.exec('PRAGMA journal_mode=WAL');
function statement(sql,params=[]){return {bind:(...p)=>statement(sql,p),first:async()=>sqlite.prepare(sql).get(...params),run:async()=>({meta:sqlite.prepare(sql).run(...params)})}}
const env={DB:{prepare:statement},...process.env};
if(process.platform==='win32')env.readScan=base64=>new Promise((resolve,reject)=>{
 const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','RemoteSigned','-File',join(process.cwd(),'ocr.ps1')],{windowsHide:true,stdio:['pipe','pipe','ignore']});let output='';const timeout=setTimeout(()=>child.kill(),30000);child.stdout.setEncoding('utf8');child.stdout.on('data',s=>output+=s);child.on('error',reject);child.on('close',code=>{clearTimeout(timeout);if(code===0)resolve(output.trim());else reject(new Error('OCR unavailable'))});child.stdin.on('error',()=>{});child.stdin.end(base64)
 });
if(env.RESEND_API_KEY&&env.SECCAMPUS_EMAIL_FROM)setInterval(()=>worker.scheduled(null,env).catch(()=>{}),60000).unref();
const server=createServer(async(req,res)=>{try{let chunks=[],size=0;for await(const chunk of req){size+=chunk.length;if(size>510000){res.writeHead(413);res.end();return}chunks.push(chunk)}const options={method:req.method,headers:req.headers};if(!['GET','HEAD'].includes(req.method))options.body=Buffer.concat(chunks);
const response=await worker.fetch(new Request('http://'+req.headers.host+req.url,options),env);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()))}catch{res.writeHead(500);res.end('Request failed.')}});
server.listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('OneCampus running at http://127.0.0.1:'+server.address().port));
