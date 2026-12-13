// A notification is committed with the business operation. The delivery table
// leases committed notifications independently so provider calls never hold a write lock.
const mailSchema = `CREATE TABLE IF NOT EXISTS email_delivery (
 id TEXT PRIMARY KEY, owner TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Queued',
 tries INTEGER NOT NULL DEFAULT 0, first_try INTEGER, due INTEGER NOT NULL DEFAULT 0,
 lease TEXT, provider_id TEXT, sender TEXT, updated INTEGER NOT NULL DEFAULT 0
)`;

function emailConfigured(env) {
 return Boolean(env.RESEND_API_KEY && env.SECCAMPUS_EMAIL_FROM);
}

function makeNotification(d, to, message, id, kind='activity') {
 const account=d.users.find(x=>x.id===to);
 const alert={uid:uid(),to,message,id,kind,time:now(),read:false};
 if(account?.email && !account.demo && (kind==='welcome'||account.emailNotifications!==false)) {
  alert.destination=account.email;
 }
 d.alerts.push(alert);
}

async function registerDeliveries(db) {
 await db.prepare(`INSERT OR IGNORE INTO email_delivery (id,owner)
  SELECT json_extract(a.value,'$.uid'),json_extract(a.value,'$.to')
  FROM campus c,json_each(c.body,'$.alerts') a
  WHERE c.id=1 AND json_extract(a.value,'$.destination') IS NOT NULL`).run();
}

async function mailState(d,u,env,base) {
 const state=view(d,u);
 const admin=u.role==='admin';
 const result=await env.DB.prepare(`SELECT json_group_object(id,status) AS statuses FROM email_delivery WHERE owner=? OR ?=1`).bind(u.id,admin?1:0).first();
 const statuses=JSON.parse(result?.statuses||'{}');
 const configured=emailConfigured(env);
 function status(a) {
  if(!a.destination)return 'In-app only';
  const current=statuses[a.uid]||'Queued';
  return !configured&&current==='Queued'?'Awaiting sender setup':current;
 }
 const own=d.alerts.filter(a=>a.to===u.id);
 state.unread=own.filter(a=>!a.read).length;
 state.alerts=own.slice(-60).reverse().map(({destination,...a})=>({...a,emailStatus:status({...a,destination})}));
 state.mailAdmin=admin?{configured,queue:d.alerts.filter(a=>a.destination).slice(-100).reverse().map(a=>({id:a.uid,owner:a.to,time:a.time,kind:a.kind,status:status(a)}))}:null;
 state.user={...publicUser(base),role:u.role};
 return state;
}

function composeEmail(alert, env, sender) {
 const welcome=alert.kind==='welcome';
 const subject=welcome?'Welcome to SEC CAMPUS':alert.kind==='registration'?'SEC CAMPUS registration update':'New SEC CAMPUS notification';
 let text=welcome?'Your SEC CAMPUS account is registered. Your college ID is '+alert.to+'. Sign in using the access details provided by your college.':alert.kind==='registration'?'There is an update to your registration. Open your SEC CAMPUS inbox for its status.':'There is a new update in your SEC CAMPUS inbox. Sign in to see the details.';
 if(env.SECCAMPUS_PUBLIC_ORIGIN)text+='\n\n'+env.SECCAMPUS_PUBLIC_ORIGIN.replace(/\/$/,'')+'/?view=inbox';
 return {from:sender,to:[alert.destination],subject,text};
}

async function deliverMail(env, send=fetch) {
 if(!emailConfigured(env))return 0;
 const db=env.DB;
 await registerDeliveries(db);
 let processed=0;
 while(processed<10) {
  const time=Date.now(),lease=uid();
  const job=await db.prepare(`UPDATE email_delivery SET lease=?,due=?,tries=tries+1,
   first_try=coalesce(first_try,?),sender=coalesce(sender,?),updated=?,status='Sending'
   WHERE id=(SELECT id FROM email_delivery WHERE status IN ('Queued','Retry pending','Sending') AND due<=? ORDER BY due,rowid LIMIT 1)
   RETURNING *`).bind(lease,time+120000,time,env.SECCAMPUS_EMAIL_FROM,time,time).first();
  if(!job)break;
  processed++;
  const record=await db.prepare('SELECT body FROM campus WHERE id=1').first();
  const d=JSON.parse(record.body),alert=d.alerts.find(a=>a.uid===job.id);
  const account=d.users.find(x=>x.id===job.owner);
  let status='Cancelled',providerId=null,due=0;
  if(alert&&account&&!account.demo&&account.email===alert.destination&&(alert.kind==='welcome'||account.emailNotifications!==false)) {
   if(time-job.first_try>=23*3600000)status='Needs delivery review';
   else try {
    const response=await send('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'seccampus/'+job.id},body:JSON.stringify(composeEmail(alert,env,job.sender)),signal:AbortSignal.timeout(9000)});
    if(response.ok){providerId=(await response.json()).id;if(!providerId)throw Error('Missing provider receipt');status='Provider accepted'}
    else if(response.status===429||response.status>=500||response.status===409)throw Error('Temporary delivery failure');
    else status='Provider rejected';
   }catch{status='Retry pending';due=time+Math.min(3600000,60000*2**Math.min(6,job.tries-1))}
  }
  await db.prepare('UPDATE email_delivery SET status=?,provider_id=?,due=?,updated=?,lease=NULL WHERE id=? AND lease=?').bind(status,providerId,due,Date.now(),job.id,lease).run();
 }
 return processed;
}

async function refreshDelivery(env,id,send=fetch){
 const db=env.DB;
 requireThat(emailConfigured(env),'Configure the email provider first.',409);
 const job=await db.prepare('SELECT * FROM email_delivery WHERE id=?').bind(id).first();
 requireThat(job,'Unknown email.',404);
 if(job.status==='Provider rejected'){
  await db.prepare("UPDATE email_delivery SET status='Queued',first_try=NULL,tries=0,due=0,sender=NULL WHERE id=? AND status='Provider rejected'").bind(id).run();
  return;
 }
 requireThat(job.provider_id,'No provider receipt is available yet.',409);
 const response=await send('https://api.resend.com/emails/'+encodeURIComponent(job.provider_id),{headers:{Authorization:'Bearer '+env.RESEND_API_KEY},signal:AbortSignal.timeout(9000)});
 requireThat(response.ok,'Provider status lookup failed.',502);
 const event=(await response.json()).last_event;
 const labels={delivered:'Delivered',opened:'Delivered',clicked:'Delivered',bounced:'Bounced',complained:'Spam complaint',delivery_delayed:'Delivery delayed',failed:'Delivery failed',suppressed:'Suppressed'};
 if(labels[event])await db.prepare('UPDATE email_delivery SET status=?,updated=? WHERE id=?').bind(labels[event],Date.now(),id).run();
}
