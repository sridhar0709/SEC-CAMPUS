const encoder=new TextEncoder();
const hex=bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
async function passwordHash(password,salt){
 const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:encoder.encode(salt),iterations:100000,hash:'SHA-256'},key,256))
}
const digest=async v=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(v)));
const json=(value,status=200,headers={})=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers}});
const cookie=(token,url,ttl)=>'oc_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+ttl+(url.protocol==='https:'?'; Secure':'');
let initialized;
async function setup(db,env){
 for(const sql of ['CREATE TABLE IF NOT EXISTS profile_photos (id TEXT PRIMARY KEY, data TEXT NOT NULL)',signingSchema,mailSchema,'CREATE TABLE IF NOT EXISTS campus (id INTEGER PRIMARY KEY, version INTEGER NOT NULL, body TEXT NOT NULL)','CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL)'])await db.prepare(sql).run();
 if(!await db.prepare('SELECT id FROM campus WHERE id=1').first()){
 const state=seed();if(env.ONECAMPUS_MODE==='college'){const password=env.ONECAMPUS_ADMIN_PASSWORD;requireThat(password&&password.length>=16,'Set the initial administrator password.',503);const salt=uid();for(const k of ['marks','attendance','pubs','ledger'])state[k]=[];state.users=[{id:'admin',name:'College administrator',role:'admin',dept:'Administration',group:'Office',salt,hash:await passwordHash(password,salt)}]}
 await db.prepare('INSERT OR IGNORE INTO campus VALUES(1,0,?)').bind(JSON.stringify(state)).run()}
 while(true){
  const row=await db.prepare('SELECT body,version FROM campus WHERE id=1').first(),d=JSON.parse(row.body);
  if(d.manualGuardianVersion===1)break;
  for(const r of d.requests.filter(r=>!r.closed)){
   if(upgradeGuardianStep(r)&&r.status==='Warden guardian call'){
    for(const w of d.users.filter(s=>(s.roles||[s.role]).includes('warden')))makeNotification(d,w.id,'Outpass awaiting manual guardian call',r.id)
   }
  }
  d.manualGuardianVersion=1;
  const result=await db.prepare('UPDATE campus SET body=?,version=version+1 WHERE id=1 AND version=?').bind(JSON.stringify(d),row.version).run();
  if(result.meta.changes)break
 }
}
function qrImage(payload){const QR=qrRequire('./index'),qr=new QR(-1,1);qr.addData(payload);qr.make();const n=qr.getModuleCount();let cells='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))cells+='M'+x+' '+y+'h1v1h-1z';return new Response('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 '+(n+8)+' '+(n+8)+'"><rect x="-4" y="-4" width="100%" height="100%" fill="white"/><path d="'+cells+'"/></svg>',{headers:{'Content-Type':'image/svg+xml','Cache-Control':'private, no-store'}})}
let mailPump;
function dispatchMail(env,ctx){
 if(!emailConfigured(env))return Promise.resolve();
 if(!mailPump)mailPump=deliverMail(env).catch(()=>{}).finally(()=>{mailPump=null});
 if(ctx?.waitUntil)ctx.waitUntil(mailPump);
 return mailPump
}
async function handle(req,env,ctx){
 const url=new URL(req.url),path=url.pathname;
 try{
 if(path==='/excel.js')return new Response(EXCEL_CLIENT,{headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'}});
 if(path==='/college-logo.png')return new Response(Uint8Array.from(atob(LOGO),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=86400'}});
 if(path==='/style.css'||path==='/app.js'||path==='/'){const [data,type]=path==='/'?[HTML,'text/html']:path==='/app.js'?[CLIENT,'text/javascript']:[STYLE,'text/css'];return new Response(data,{headers:{'Content-Type':type+'; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'self'"}})}
 const db=env.DB;await(initialized??=setup(db,env).catch(e=>{initialized=null;throw e}));
 const entry=await db.prepare('SELECT * FROM campus WHERE id=1').first(),d=JSON.parse(entry.body);
 applyDemoNames(d.users);
 for(const [index,alert] of d.alerts.entries())alert.uid??='legacy-'+index;
 requireThat(env.ONECAMPUS_MODE!=='college'||!d.users.some(u=>u.demo),'College mode requires a fresh college database.',503);
 if(path==='/api/catalog')return json({...catalog,college,demo:d.users.filter(x=>x.demo).map(x=>({id:x.id,role:x.role,name:x.name}))});
 if(path.startsWith('/qr/')){const id=path.slice(4);requireThat(d.requests.some(x=>x.id===id&&x.status==='Completed'),'Unknown document.',404);return qrImage(url.origin+'/verify/'+id)}
 if(path.startsWith('/verify/')){const r=d.requests.find(x=>x.id===path.slice(8)&&x.status==='Completed'&&['Bonafide certificate','Hall ticket','No-dues clearance'].includes(x.service));return json(r?{verified:true,document:r.service,issuedTo:d.users.find(x=>x.id===r.owner).name,issued:r.history.at(-1).time,reference:r.id}:{verified:false},r?200:404)}
 const raw=(req.headers.get('Cookie')||'').match(/(?:^|;\s*)oc_session=([a-f0-9-]+)/)?.[1]||'';
 const token=await digest(raw),session=raw&&await db.prepare('SELECT owner FROM sessions WHERE token=? AND expires>?').bind(token,Date.now()).first();
 const [accountId,activeRole]=session?session.owner.split('|'):[];const base=d.users.find(x=>x.id===accountId);const u=base&&Object.assign(Object.create(base),{role:activeRole&&(base.roles||[base.role]).includes(activeRole)?activeRole:base.role});
 if(req.method==='GET'&&path.startsWith('/api/account-record/')){
  const record=d.users.find(s=>s.id===path.split('/').at(-1));
  requireThat(record&&(u?.role==='admin'||u?.role==='office'&&record.role==='student'),'Account unavailable.',403);
  return json(accountRecord(record))
 }
 if(req.method==='GET'&&path.startsWith('/photo/')){
  requireThat(u,'Sign in to continue.',401);const person=d.users.find(s=>s.id===path.slice(7));
  requireThat(person?.photoKey&&(person.id===u.id||d.requests.some(r=>r.owner===person.id&&seesRequest(d,u,r))),'Photo unavailable.',404);
  const row=await db.prepare('SELECT data FROM profile_photos WHERE id=?').bind(person.photoKey).first();requireThat(row,'Photo unavailable.',404);
  return new Response(bytes64(row.data),{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
 }
 if(req.method==='GET'&&path.startsWith('/letters/')){
  requireThat(u,'Sign in to continue.',401);
  const r=d.requests.find(x=>x.id+'.pdf'===path.slice(9));
  requireThat(r&&r.status==='Completed'&&seesRequest(d,u,r),'Letter unavailable.',404);
  const file=await approvalLetter(db,await letterRecord(db,d,r));
  return new Response(file,{headers:{'Content-Type':'application/pdf','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Disposition':(url.searchParams.has('download')?'attachment':'inline')+'; filename="SEC CAMPUS-'+r.id+'.pdf"'}})
 }
 if(req.method==='GET'&&path.startsWith('/gate-qr/')){
  requireThat(u,'Sign in to continue.',401);
  const pass=d.requests.find(r=>r.id===path.slice(9)&&r.service==='Hostel gate pass'&&!r.closed&&step(r)?.[1]==='gate');
  requireThat(pass&&(u.id===pass.owner||u.role==='warden'||u.role==='gate'),'No active gate pass.',404);
  return qrImage(url.origin+'/?gatePass='+pass.id)
 }
 if(req.method==='GET'){requireThat(u,'Sign in to continue.',401);if(path==='/api/state')dispatchMail(env,ctx);return path==='/api/state'?json(await mailState(d,u,env,base)):json({error:'Page unavailable.'},404)}
 requireThat(req.method==='POST'&&req.headers.get('Content-Type')?.includes('application/json')&&(!req.headers.get('Origin')||req.headers.get('Origin')===url.origin),'Invalid request.',403);
 let body=await req.text();requireThat(body.length<500000,'Request too large.',413);const p=JSON.parse(body);
 if(path==='/api/login'){let account=d.users.find(x=>x.id===words(p.id).toLowerCase());const ok=account&&(account.demo?p.password==='OneCampus-Demo':await passwordHash(String(p.password),account.salt)===account.hash);requireThat(ok,'Check your college ID and password.',401);const secret=uid()+uid();await db.prepare('DELETE FROM sessions WHERE expires<=?').bind(Date.now()).run();await db.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(await digest(secret),account.id,Date.now()+28800000).run();return json({ok:true},200,{'Set-Cookie':cookie(secret,url,28800)})}
 requireThat(u,'Sign in to continue.',401);
 if(path==='/api/preview-marks'){change(d,u,{...p,action:'batchMarks'});return json({count:p.rows.length})}
 if(path==='/api/scan'){requireThat(['office','admin','manager'].includes(u.role),'Staff access required.',403);requireThat(env.readScan,'Scan extraction is available in the Windows local edition. Enter the form fields manually here.',503);requireThat(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p.image)&&p.image.length<350000,'Choose a PNG or JPEG under 250 KB.');let text;try{text=await env.readScan(p.image.split(',')[1])}catch{requireThat(false,'Windows OCR could not read this image. Check the OCR language pack or enter the fields manually.',422)}return json({text})}
 if(path==='/api/switch'){requireThat((base.roles||[base.role]).includes(p.role),'Role is not assigned.',403);await db.prepare('UPDATE sessions SET owner=? WHERE token=?').bind(base.id+'|'+p.role,token).run();return json({ok:true})}
 if(path==='/api/mail-admin'){
  requireThat(u.role==='admin','Administrator access required.',403);
  if(p.id)await refreshDelivery(env,words(p.id));await dispatchMail(env,ctx);
  return json(await mailState(d,u,env,base))
 }
 if(path==='/api/logout'){await db.prepare('DELETE FROM sessions WHERE token=?').bind(token).run();return json({ok:true},200,{'Set-Cookie':cookie('',url,0)})}
 requireThat(path==='/api/action','Page unavailable.',404);
 requireThat(typeof p.key==='string'&&p.key.length===36,'Missing operation ID.');
 if(d.actions.some(x=>x.key===p.key&&x.by===u.id))return json(await mailState(d,u,env,base));
 if(p.action==='accounts'){requireThat(['admin','office'].includes(u.role)&&Array.isArray(p.rows)&&p.rows.length<=100,'Invalid import.',403);for(const row of p.rows){requireThat(typeof row.password==='string'&&row.password.length>=12&&row.password.length<=128,'Each new account needs a 12–128 character password.');row.salt=uid();delete row.pinHash;row.hash=await passwordHash(row.password,row.salt);delete row.password}}
 const signingAction=['request','resubmit','decision','manualCall','gateMovement'].includes(p.action);
 const prior=signingAction&&p.action!=='request'?d.requests.find(r=>r.id===p.id):null;
 const count=prior?.history.length||0;
 change(d,u,p);
 if(signingAction)await signEvents(db,u,p.action==='request'?d.requests.at(-1):prior,count,p);
 if(p.action==='profile'&&p.photo){
  requireThat(typeof p.photo==='string'&&p.photo.length<100000&&/^\/9j\/[a-zA-Z0-9+/=]+$/.test(p.photo),'Choose a smaller JPEG profile photo.');
  const bytes=bytes64(p.photo);
  requireThat(bytes.length>100&&bytes[bytes.length-2]===255&&bytes[bytes.length-1]===217&&bytes.some((v,i)=>v===255&&[192,193,194].includes(bytes[i+1])),'Upload a valid JPEG photo.');
  base.photoKey=await digest(p.photo);await db.prepare('INSERT OR IGNORE INTO profile_photos VALUES(?,?)').bind(base.photoKey,p.photo).run()
 }
 if(p.action==='profile'){base.email=u.email;base.notifications=u.notifications;base.emailNotifications=u.emailNotifications}d.actions.push({key:p.key,by:u.id});
 const saved=await db.prepare('UPDATE campus SET body=?,version=version+1 WHERE id=1 AND version=?').bind(JSON.stringify(d),entry.version).run();requireThat(saved.meta.changes===1,'Another user saved changes. Refresh and try again.',409);
 dispatchMail(env,ctx);return json(await mailState(d,u,env,base))
 }catch(e){return json({error:e.status?e.message:e instanceof SyntaxError?'Invalid input.':'The service could not complete this request.'},e.status||(e instanceof SyntaxError?400:500))}
}
export {deliverMail,refreshDelivery,mailSchema};
export default {fetch:handle,async scheduled(event,env,ctx){await(initialized??=setup(env.DB,env));await dispatchMail(env,ctx)}};
