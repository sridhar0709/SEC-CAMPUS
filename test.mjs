import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';

test('Multi-role workflows over HTTP and SQLite',async t=>{
 const data=await mkdtemp(join(tmpdir(),'onecampus-test-'));
 let origin,fetch=globalThis.fetch;
 if(process.env.ONECAMPUS_IN_PROCESS==='1'){
 await import('./build.mjs');const {default:worker}=await import('./dist/server/index.js'),{DatabaseSync}=await import('node:sqlite');const db=new DatabaseSync(join(data,'test.sqlite'));function prepare(sql,args=[]){return {bind:(...a)=>prepare(sql,a),first:async()=>db.prepare(sql).get(...args),run:async()=>({meta:db.prepare(sql).run(...args)})}}origin='http://localhost';const env={DB:{prepare}};fetch=(url,opts)=>worker.fetch(new Request(url,opts),env);t.after(async()=>{db.close();await rm(data,{recursive:true,force:true})});
 }else{const proc=spawn(process.execPath,['local.mjs'],{env:{...process.env,ONECAMPUS_DATA:data,PORT:'0',RESEND_API_KEY:'',SECCAMPUS_EMAIL_FROM:''},stdio:['ignore','pipe','inherit']});
 t.after(async()=>{proc.kill();await once(proc,'exit');await rm(data,{recursive:true,force:true})});
 const [line]=await once(proc.stdout,'data');origin=String(line).match(/http:\/\/127\.0\.0\.1:\d+/)[0]}
 const cookies={};
 async function post(role,route,body){return fetch(origin+'/api/'+route,{method:'POST',headers:{'Content-Type':'application/json',Cookie:cookies[role]||''},body:JSON.stringify(body)})}
 async function login(role,password='OneCampus-Demo'){const r=await post(role,'login',{id:role,password});assert.equal(r.status,200);cookies[role]=r.headers.get('set-cookie').split(';')[0]}
 async function state(role){return (await fetch(origin+'/api/state',{headers:{Cookie:cookies[role]}})).json()}
 async function act(role,action,p={},expected=200){let r=await post(role,'action',{action,key:crypto.randomUUID(),...p}),d=await r.json();assert.equal(r.status,expected,JSON.stringify(d.error));return d}
 for(const r of ['student','student2','faculty','hod','guardian','warden','gate','accounts','manager','principal','office','admin'])await login(r);
 const photo='/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD8qqKKKAP/2Q==';
 async function uploadPhoto(id){const me=(await state(id)).user;await act(id,'profile',{photo,email:me.email})}
 await t.test('Student photo gate and register number',async()=>{
  await act('student','request',{service:'Leave',title:'Leave',body:'Test'},409);
  await act('student','profile',{photo:'/9j/bad'},400);
  await uploadPhoto('student');await uploadPhoto('student2');
  await act('office','registerNumber',{id:'student',registerNumber:'SEC-1001'});
  assert.equal((await state('student')).user.registerNumber,'SEC-1001');
  assert.equal((await fetch(origin+'/photo/student',{headers:{Cookie:cookies.student2}})).status,404)
 });
 await t.test('Student names and official college directory',async()=>{
 const c=await (await fetch(origin+'/api/catalog')).json();
 assert.equal(c.demo.find(x=>x.id==='student').name,'Sridhar');
 assert.equal(c.demo.find(x=>x.id==='student2').name,'Rithika');
 assert.equal((await state('student2')).user.name,'Rithika');
 assert.equal(c.college.directory.filter(g=>g.source.endsWith('.pdf')).flatMap(g=>g.members).length,95);
 });
 await t.test('Principal timetable filters, full greeting, college logo and service visibility',async()=>{
 const logo=await fetch(origin+'/college-logo.png');assert.equal(logo.headers.get('content-type'),'image/png');
 assert.equal(Buffer.from(await logo.arrayBuffer()).readUInt32BE(0),0x89504e47);
 const slot={type:'Class schedule',title:'Circuits workshop',startTime:'10:00',endTime:'11:00',room:'E-202',lecturer:'Dr Example',body:'10:00 in E-202',date:'2027-02-12',dept:'Electrical and Electronics Engineering',year:'2',group:'B'};
 await act('office','publication',slot);
 for(const conflicting of [{dept:'Mathematics',lecturer:'Other',group:'C'},{room:'Lab C',group:'C'},{room:'Lab C',lecturer:'Other'}]){
  await act('office','publication',{...slot,...conflicting,startTime:'10:30',endTime:'11:15'},409);
 }
 await act('office','publication',{...slot,title:'Next period',startTime:'11:00',endTime:'12:00'});
 const principal=await state('principal'),student=await state('student'),admin=await state('admin');
 assert.ok(principal.pubs.some(x=>x.title===slot.title));assert.ok(!student.pubs.some(x=>x.title===slot.title));
 const {runInNewContext}=await import('node:vm'),client=await(await fetch(origin+'/app.js')).text(),catalog=await(await fetch(origin+'/api/catalog')).json();
 const ctx={document:{querySelector:()=>({}),addEventListener(){}},catalog,principal,student,admin};
 runInNewContext(client.replace(/start\(\);\s*$/,''),ctx);
 const run=src=>runInNewContext(src,ctx);run('C=catalog; S=principal');
 assert.match(run('overview()'),/Welcome, Dr\. P\. Marimuthu</);
 run("weekDate='2027-02-12';Object.assign(timetableFilters,{dept:'Electrical and Electronics Engineering',year:'2',section:'B'})");
 assert.match(run('principalTimetable()'),/Circuits workshop/);assert.doesNotMatch(run('principalTimetable()'),/Machine Learning/);
 run("timetableFilters.year='3'");assert.match(run('principalTimetable()'),/No classes have been published/);
 assert.equal(run("S=admin;pages().includes('Services')"),false);assert.equal(run("S=student;pages().includes('Services')"),true);
 });
 await t.test('Role boundaries and guardian → warden → exit → return',async()=>{
 let d=await act('student','request',{service:'Hostel gate pass',title:'Weekend leave',body:'Family visit',start:new Date(Date.now()-3600000).toISOString(),end:new Date(Date.now()+3600000).toISOString()});let id=d.requests.at(-1).id;
 assert.equal((await state('student2')).requests.length,0);
 await act('student2','decision',{id,index:0,choice:'approve',note:'test'},403);
 await act('gate','decision',{id,index:0,choice:'approve',note:'test'},403);
 for(const [i,role] of ['faculty','hod','principal','warden','warden'].entries())await act(role,i===3?'manualCall':'decision',{id,index:i,choice:'approve',outcome:'confirmed',verified:true,note:'Checked by '+role});
 const qr=await fetch(origin+'/gate-qr/'+id,{headers:{Cookie:cookies.student}});assert.match(await qr.text(),/<svg/);
 assert.equal((await fetch(origin+'/gate-qr/'+id,{headers:{Cookie:cookies.student2}})).status,404);
 await act('student','gateMovement',{id,movement:'checkout'},403);
 await act('gate','gateMovement',{id,movement:'checkout'});
 await act('gate','gateMovement',{id,movement:'checkout'},409);
 await act('gate','gateMovement',{id,movement:'return'});
 await act('gate','gateMovement',{id,movement:'return'},409);
 const letterUrl=origin+'/letters/'+id+'.pdf';
 assert.equal((await fetch(letterUrl)).status,401);
 assert.equal((await fetch(letterUrl,{headers:{Cookie:cookies.student2}})).status,404);
 const file=await fetch(letterUrl+'?download',{headers:{Cookie:cookies.student}});
 assert.equal(file.status,200, file.ok?'':await file.text());
 assert.match(file.headers.get('content-disposition'),/^attachment/);
 const pdf=Buffer.from(await file.arrayBuffer());assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
 assert.match(pdf.toString('latin1'),/adbe.pkcs7.detached/);
 if(process.env.LETTER_TEST_PDF)await (await import('node:fs/promises')).writeFile(process.env.LETTER_TEST_PDF,pdf);
 const events=(await state('student')).requests.at(-1).history;
 for(const event of events){
  const sig=event.signature;
  const pub=await crypto.subtle.importKey('spki',Buffer.from(sig.publicKey,'base64'),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  const check=value=>crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pub,Buffer.from(sig.value,'base64'),new TextEncoder().encode(value));
  assert.ok(await check(sig.payload));assert.equal(await check(sig.payload+'!'),false)
 }
 assert.equal((await state('student')).requests.at(-1).status,'Completed')});
 await t.test('Expired gate pass and faculty review access',async()=>{
 const past='2020-01-01T10:00';let d=await act('student','request',{service:'Hostel gate pass',title:'Expired outing',body:'Test',start:past,end:'2020-01-01T18:00'});let id=d.requests.at(-1).id;
 for(const [index,role] of ['faculty','hod','principal','warden','warden'].entries())await act(role,index===3?'manualCall':'decision',{id,index,choice:'approve',outcome:'confirmed',verified:true,note:'Verified'});
 await act('gate','gateMovement',{id,movement:'checkout'},409);
 const review={subject:'Machine Learning',topic:'Overfitting',date:new Date().toISOString().slice(0,10),note:'Reviewed a worked example.'};
 d=await act('faculty','followup',review);assert.equal(d.followups.at(-1).note,review.note);
 assert.ok(d.evaluation.some(x=>x.count>0&&Number.isFinite(x.baselineMAE)&&Number.isFinite(x.modelMAE)));
 assert.equal((await state('student')).followups.length,0);await act('student','followup',review,403);
 });
 await t.test('Faculty attendance, unpublished marks, HOD publication and scoped results',async()=>{
 const cls=(await state('faculty')).rolls[0],roll={classKey:cls.key,revision:0,subject:'Statistics',topic:'Sampling',date:'2026-01-01',session:'Period 1',rows:cls.students.map((s,i)=>({student:s.id,status:i?'Absent':'Present'}))};
 await act('faculty','attendance',roll,403);
 await act('hod','teach',{classKey:cls.key,faculty:'faculty',subject:'Statistics'});
 await act('hod','teach',{classKey:cls.key,faculty:'faculty',subject:'Spreadsheet workflow'});
 await act('student','attendance',roll,403);await act('hod','attendance',roll,403);
 await act('faculty','attendance',{...roll,rows:roll.rows.slice(1)},400);
 await act('faculty','attendance',roll);await act('faculty','attendance',roll,409);
 await act('faculty','attendance',{...roll,revision:1});
 assert.equal((await state('student2')).attendance.filter(a=>a.subject==='Statistics')[0].present,false);
 const catalog=await (await fetch(origin+'/api/catalog')).json();assert.equal(catalog.assessments.length,14);
 const entry={student:'student',subject:'Statistics',topic:'Sampling',assessment:'Cycle Test 7',academicYear:'2026',semester:'5',max:30,score:25};
 await act('faculty','marks',{...entry,assessment:'Other test'},400);
 await act('faculty','marks',{...entry,score:31},400);
 await act('hod','marks',entry,403);await act('faculty','marks',entry);
 await act('faculty','marks',{...entry,subject:'STATISTICS'},409);
 assert.ok(!(await state('student')).marks.some(x=>x.subject==='Statistics'));
 const mark=(await state('hod')).marks.at(-1),id=mark.id;
 await act('faculty','publishMark',{id,revision:1},403);
 const file=(await state('hod')).reviewFiles.find(f=>f.subject==='Statistics');
 const review=(rev,decision,note,expected)=>act('hod','reviewClass',{file:file.key,version:JSON.stringify([[id,rev]]),decision,note},expected);
 await review(1,'return','Check the score');
 await act('faculty','marks',{...entry,id,revision:2,score:24});
 await review(1,'approve','',409);
 await review(3,'approve');
 assert.equal((await state('student')).marks.at(-1).score,24);
 await review(4,'return','Recheck attendance');
 await act('faculty','marks',{...entry,id,revision:5,absent:true});
 const visible=(await state('student')).marks.at(-1);assert.equal(visible.score,24);assert.equal(visible.proposed,undefined);
 await review(6,'approve');
 assert.equal((await state('student')).marks.at(-1).score,null);
 for(const assessment of catalog.assessments.filter(a=>a!==entry.assessment))await act('faculty','marks',{...entry,assessment});
 await act('faculty','marks',{...entry,semester:'6'},409);
 await act('faculty','registerTerm',{id:'student',academicYear:'2027',semester:'6'},403);
 await act('office','registerTerm',{id:'student',academicYear:'2027',semester:'6'});
 const fresh=await act('faculty','marks',{...entry,academicYear:undefined,semester:undefined});
 assert.equal(fresh.marks.at(-1).academicYear,'2027');assert.equal(fresh.marks.at(-1).semester,'6');
 assert.equal(fresh.marks.find(m=>m.id===id).semester,'5');
 await act('office','registerTerm',{id:'student',academicYear:'2026',semester:'5'});
 assert.ok((await state('student2')).marks.every(x=>x.student==='student2'));
 let r=await post('hod','switch',{role:'faculty'});assert.equal(r.status,200);assert.equal((await state('hod')).user.role,'faculty')});
 await t.test('Class Excel preview, atomic submission and HOD visibility',async()=>{
  const cls=(await state('faculty')).advising.classes[0];
  const p={classKey:cls.key,subject:'Spreadsheet workflow',assessment:'Assignment 1',max:20,date:'2026-12-03',
   rows:cls.students.map((s,i)=>({student:s.id,name:s.name,semester:s.semester,academicYear:s.academicYear,line:i+2,score:i?null:19,absent:!!i}))};
  assert.equal((await post('faculty','preview-marks',p)).status,200);
  const matching=async role=>(await state(role)).marks.filter(m=>m.subject===p.subject);
  assert.equal((await matching('faculty')).length,0);
  const invalid={...p,rows:[p.rows[0],{...p.rows[1],student:'outside'}]};
  await act('faculty','batchMarks',invalid,403);
  await act('faculty','batchMarks',{...p,rows:[p.rows[0],p.rows[0]]},400);
  await act('faculty','batchMarks',{...p,rows:[p.rows[0],{...p.rows[1],score:21,absent:false}]},400);
  assert.equal((await matching('faculty')).length,0);
  await act('student','batchMarks',p,403);await act('faculty','batchMarks',p);
  assert.equal((await matching('student')).length,0);
  assert.deepEqual((await matching('faculty')).map(m=>m.score),[19,null]);
  await act('faculty','batchMarks',p,409);
  await post('hod','switch',{role:'hod'});
  const file=(await state('hod')).reviewFiles.find(f=>f.subject===p.subject);
  const pair=file.rows.map(r=>[r.id,r.revision]);
  await act('hod','publishMark',{id:pair[0][0],revision:pair[0][1]},403);
  await act('hod','reviewClass',{file:file.key,version:JSON.stringify(pair.slice(0,1)),decision:'approve'},409);
  await act('hod','reviewClass',{file:file.key,version:JSON.stringify(pair),decision:'approve'});
  for(const role of ['principal','director','special_officer','chairman']){
   await login(role);const s=await state(role),summary=s.classResults.find(f=>f.key===file.key);
   assert.equal(summary.percent,47.5);assert.equal(summary.absent,1);assert.ok(s.alerts.some(a=>a.kind==='classResult'&&a.id===file.key))
  }
  assert.equal((await state('student')).classResults.length,0);
  assert.equal((await matching('student2'))[0].score,null);
  assert.equal((await matching('student'))[0].score,19);
 });
 await t.test('Fees, idempotency, duplicate references and reversal',async()=>{
 const transaction={student:'student',type:'Payment',amount:100,title:'Tuition',ref:'PAY-UNIQUE',key:crypto.randomUUID()};await act('accounts','finance',transaction);await act('accounts','finance',transaction);
 await act('accounts','finance',{...transaction,key:crypto.randomUUID()},409);
 assert.equal((await state('student')).ledger.filter(x=>x.type==='Payment').length,1);await act('manager','reverse',{ref:'PAY-UNIQUE',note:'Duplicate external payment'});assert.equal((await state('student')).ledger.at(-1).type,'Reversal')});
 await t.test('Certificate, QR and published resource clash',async()=>{
 let d=await act('student','request',{service:'Bonafide certificate',title:'Enrollment certificate',body:'Required for scholarship'}),id=d.requests.at(-1).id;
 await post('hod','switch',{role:'hod'});for(const [index,role] of ['faculty','hod','principal','office','principal'].entries())await act(role,index===0?'manualCall':'decision',{id,index,outcome:'confirmed',verified:true,choice:'approve',note:'Verified'});
 assert.equal((await (await fetch(origin+'/verify/'+id)).json()).verified,true);
 assert.match(await (await fetch(origin+'/qr/'+id)).text(),/<svg/);
 let room=d.pubs.find(x=>x.type==='Room'),p={service:'Room booking',item:room.id,title:'Workshop',body:'Student workshop',start:'2027-02-01T09:00',end:'2027-02-01T12:00'};await act('student','request',p);await act('student2','request',p,409)});
 await t.test('Batch creation rolls back on a duplicate; imported accounts authenticate',async()=>{
 const row={id:'new-student',name:'New student',dept:'Mechanical Engineering',group:'B',email:'new-student@example.invalid',password:'Confident-demo-secret'};
 await act('office','accounts',{rows:[row,row]},400);await act('office','accounts',{rows:[row]});await login(row.id,row.password);assert.equal((await state(row.id)).marks.length,0);
 let registered=await state(row.id);assert.equal(registered.user.email,row.email);
 assert.equal(registered.alerts[0].kind,'welcome');assert.equal(registered.unread,1);
 assert.equal(registered.alerts[0].emailStatus,'Awaiting sender setup');
 assert.equal(registered.mailAdmin,null);
 await act('student','readNotification',{uid:registered.alerts[0].uid},404);
 await act(row.id,'readNotification',{uid:registered.alerts[0].uid});assert.equal((await state(row.id)).unread,0);
 assert.ok((await state('admin')).mailAdmin.queue.some(x=>x.owner===row.id));
 await act('office','accounts',{rows:[{...row,id:'bad-email',email:'invalid'}]},400);
 await act(row.id,'finance',{student:row.id},403);await act(row.id,'profile',{email:'demo@example.edu',notifications:false});assert.equal((await state(row.id)).user.email,'demo@example.edu')});
 await t.test('Digitized forms, model output, and all catalog service definitions',async()=>{
 const catalog=await (await fetch(origin+'/api/catalog')).json();let d=await act('office','formTemplate',{title:'Lab access permit',fields:'Lab name\nReason',roles:'office,principal'});assert.ok(d.forms['Lab access permit']);
 d=await act('student','request',{service:'Lab access permit',title:'Lab access',body:'Project work',answers:{'Lab name':'Lab A',Reason:'Training'}});assert.equal(d.requests.at(-1).answers['Lab name'],'Lab A');
 assert.ok(d.forecast.find(x=>x.prediction!==null));for(const [service,[area,roles,steps]] of Object.entries(catalog.services)){assert.ok(area&&(steps.length||(service==='Supervisor review'&&roles.split(' ').every(role=>catalog.reportsTo[role]))),service);assert.ok(roles.split(' ').every(r=>r in catalog.roles));assert.ok(steps.every(([,r])=>r in catalog.roles))}
 });
 await t.test('Reporting hierarchy, peer restrictions and academic cohort isolation',async()=>{
  for(const role of ['special_officer','director','chairman'])await login(role);
  await post('hod','switch',{role:'hod'});
  for(const [requester,superior,peer] of [
   ['student','faculty','hod'],['faculty','hod','warden'],['warden','principal','hod'],
   ['hod','principal','warden'],['principal','chairman','director'],
   ['special_officer','chairman','principal'],['director','chairman','special_officer']
  ]){
   const d=await act(requester,'request',{service:'Supervisor review',title:'Review requested',body:'Please review this matter.'});
   const id=d.requests.at(-1).id;
   assert.ok(!(await state(peer)).requests.some(r=>r.id===id),peer);
   await act(peer,'decision',{id,index:0,choice:'approve',note:'Denied'},403);
   await act(superior,requester==='student'?'manualCall':'decision',{id,index:0,outcome:'confirmed',verified:true,choice:'approve',note:'Reviewed'});
   if(requester==='student'){
    await act('hod','decision',{id,index:1,choice:'approve',note:'Department reviewed'});
    await act('principal','decision',{id,index:2,choice:'approve',note:'Approved'});
   }
   assert.equal((await state(requester)).requests.find(r=>r.id===id).status,'Completed');
  }
  assert.equal((await state('director')).students.length,0);
  await act('special_officer','assignRoles',{id:'new-student',roles:'student,admin'},403);
  await act('admin','route',{service:'Supervisor review',roles:'director'},400);
  const initial=(await state('student2')).user;
  await act('admin','assignCohort',{id:'student2',dept:initial.dept,year:'2',group:initial.group});
  assert.ok(!(await state('faculty')).students.some(s=>s.id==='student2'));
  assert.ok((await state('hod')).students.some(s=>s.id==='student2'));
  await act('faculty','marks',{student:'student2',subject:'Maths',topic:'Limits',assessment:'Class test',score:1,max:5},403);
  await act('admin','assignCohort',{id:'student2',dept:'Mechanical Engineering',year:'3',group:''});
  assert.ok(!(await state('hod')).students.some(s=>s.id==='student2'));
  await act('admin','assignCohort',{id:'student2',dept:initial.dept,year:initial.year,group:initial.group});
 });
 await t.test('HOD class advisor designation, reassignment, scope and custom-service routing',async()=>{
  const student=(await state('student')).user,cohort=(await state('hod')).advising.classes.find(x=>x.students.some(s=>s.id===student.id));
  const password='Advisor-testing-123';
  const row={id:'other-teacher',name:'Other teacher',role:'faculty',dept:student.dept,year:'2',group:'B',email:'teacher@example.invalid',password};
  await act('admin','accounts',{rows:[row,{...row,id:'outside-teacher',dept:'Mechanical Engineering',email:'outside@example.invalid'}]});
  const getRecord=(who,id)=>fetch(origin+'/api/account-record/'+id,{headers:{Cookie:cookies[who]}});
  assert.equal((await getRecord('faculty','student')).status,403);
  assert.equal((await getRecord('office',row.id)).status,403);
  const record=await (await getRecord('admin',row.id)).json();
  await act('admin','editAccount',{...record,dept:'Unlisted',original:JSON.stringify(record)},400);
  assert.ok((await state('hod')).advising.faculty.some(f=>f.id===row.id));
  const pupil=await (await getRecord('office','student2')).json();
  const update={...pupil,registerNumber:'SEC-202',guardianName:'Test guardian',phone:'+919123456789',original:JSON.stringify(pupil)};
  await act('office','editAccount',update);
  const changed=await (await getRecord('office','student2')).json();assert.equal(changed.phone,update.phone);assert.equal(changed.registerNumber,update.registerNumber);
  await act('office','editAccount',update,409);
  await login(row.id,password);
  await act('faculty','assignAdvisor',{classKey:cohort.key,faculty:row.id},403);
  await act('hod','assignAdvisor',{classKey:cohort.key,faculty:'outside-teacher'},403);
  await act('hod','assignAdvisor',{classKey:cohort.key,faculty:row.id});
  assert.equal((await state('student')).advising.classes[0].advisor,'Other teacher');
  assert.equal((await state(row.id)).students.some(s=>s.id===student.id),false);
  const entry={student:student.id,subject:'Advisor reassignment',assessment:'Model Exam',semester:'5',academicYear:'2026',score:56,max:80};
  await act('faculty','marks',entry,403);
  await act(row.id,'marks',entry,403);
  await act('hod','teach',{classKey:cohort.key,faculty:row.id,subject:entry.subject});
  const advised=await act(row.id,'marks',entry);
  assert.ok(advised.marks.some(m=>m.subject===entry.subject));
  const assignment=(await state('hod')).teaching.find(t=>t.faculty===row.id&&t.subject===entry.subject);
  await act(row.id,'unteach',{id:assignment.id},403);
  await act('hod','unteach',{id:assignment.id});
  await act(row.id,'marks',{...entry,assessment:'Assignment 2'},403);
  assert.equal((await state(row.id)).marks.some(m=>m.subject===entry.subject),false);
  let d=await act('student','request',{service:'Lab access permit',title:'Advisor flow',body:'Request',answers:{'Lab name':'Lab A',Reason:'Project'}});
  const id=d.requests.at(-1).id;
  assert.equal((await state(row.id)).requests.find(r=>r.id===id).canAct,true);
  await act('faculty','decision',{id,index:0,choice:'approve',note:'Wrong advisor'},403);
  await act('principal','decision',{id,index:0,choice:'approve',note:'Cannot skip'},403);
  await act('hod','assignAdvisor',{classKey:cohort.key,faculty:'faculty'});
  await act(row.id,'decision',{id,index:0,choice:'approve',note:'Prior advisor'},403);
  for(const [index,role] of ['faculty','hod','principal','office','principal'].entries())await act(role,index===0?'manualCall':'decision',{id,index,outcome:'confirmed',verified:true,choice:'approve',note:'Reviewed'});
  assert.equal((await state('student')).requests.find(r=>r.id===id).status,'Completed');
  await act('new-student','request',{service:'Profile correction',title:'No advisor',body:'Test'},409);
 });
 await t.test('Role scope, request retry, catalog and report',async()=>{
 assert.ok((await state('principal')).reports.length);let d=await act('student','request',{service:'Leave',title:'Leave',body:'Personal',start:'2027-01-01T09:00',end:'2027-01-01T13:00'});const id=d.requests.at(-1).id;
 await post('hod','switch',{role:'hod'});await act('faculty','decision',{id,index:0,choice:'return',note:'Please add details'});await act('student','resubmit',{id,body:'Medical appointment'});assert.equal((await state('faculty')).requests.find(x=>x.id===id).canAct,true);assert.equal((await post('student','switch',{role:'admin'})).status,403)});
 await t.test('Registered phone access, mandatory manual outcomes and no duplicate outpass call',async()=>{
  const student=(await state('student')).user;
  await act('admin','assignCohort',{id:'new-student',dept:student.dept,year:student.year,group:student.group});
  await act('office','guardianContact',{student:'new-student',guardianName:'Example guardian',phone:'+12025550147'});
  await uploadPhoto('new-student');
  const make=async service=>(await act('new-student','request',{service,title:'Manual contact test',body:'Test request',start:'2027-01-01T09:00',end:'2027-01-02T09:00'})).requests.at(-1).id;
  const id=await make('Leave');
  assert.equal((await state('faculty')).requests.find(r=>r.id===id).callContact.phone,'+12025550147');
  assert.equal((await state('new-student')).requests.find(r=>r.id===id).callContact,null);
  await act('faculty','decision',{id,index:0,choice:'approve',note:'Skip call'},409);
  await act('warden','manualCall',{id,index:0,outcome:'confirmed',verified:true},403);
  await act('faculty','manualCall',{id,index:0,outcome:'confirmed'},400);
  for(const outcome of ['unanswered','unverified']){
   await act('faculty','manualCall',{id,index:0,outcome});
   assert.equal((await state('new-student')).requests.find(r=>r.id===id).index,0)
  }
  await act('faculty','manualCall',{id,index:0,outcome:'declined',verified:true});
  assert.equal((await state('new-student')).requests.find(r=>r.id===id).status,'Declined');
  const pass=await make('Hostel gate pass');
  await act('faculty','manualCall',{id:pass,index:0,outcome:'confirmed',verified:true},403);
  for(const [index,role] of ['faculty','hod','principal'].entries())await act(role,'decision',{id:pass,index,choice:'approve',note:'Checked'});
  assert.equal((await state('warden')).requests.find(r=>r.id===pass).callContact.phone,'+12025550147');
  await act('guardian','decision',{id:pass,index:3,choice:'approve',note:'Cannot bypass'},403);
  await act('warden','manualCall',{id:pass,index:3,outcome:'confirmed',verified:true});
  const updated=(await state('warden')).requests.find(r=>r.id===pass);
  assert.equal(updated.status,'Warden approval');assert.equal(updated.callContact,null);
  assert.equal(updated.history.filter(h=>h.label==='Manual guardian call · Permission given').length,1);
 });

});


test('Email queue, retries and provider receipt tracking with a simulated provider',async()=>{
 await import('./build.mjs');
 const {deliverMail,refreshDelivery,mailSchema}=await import('./dist/server/index.js');
 const {DatabaseSync}=await import('node:sqlite'),db=new DatabaseSync(':memory:');
 try{
  db.exec('CREATE TABLE campus(id INTEGER PRIMARY KEY,body TEXT);'+mailSchema);
  const address='student@example.invalid',d={users:[{id:'s',email:address}],alerts:[]};
  const event=(id,kind)=>({uid:id,to:'s',kind,destination:address,message:'Private campus record'});
  d.alerts.push(event('registration-1','welcome'));
  const write=()=>db.prepare('INSERT OR REPLACE INTO campus VALUES (1,?)').run(JSON.stringify(d));write();
  function prepare(sql,params=[]){return {bind:(...values)=>prepare(sql,values),first:async()=>db.prepare(sql).get(...params),run:async()=>({meta:db.prepare(sql).run(...params)})}}
  const env={DB:{prepare},RESEND_API_KEY:'fixture',SECCAMPUS_EMAIL_FROM:'campus@example.invalid',SECCAMPUS_PUBLIC_ORIGIN:'https://campus.example.invalid'};
  const status=id=>db.prepare('SELECT status FROM email_delivery WHERE id=?').get(id)?.status;
  const sends=[];const accepted=async(url,opts)=>{sends.push(opts);return Response.json({id:'receipt-1'})};
  await Promise.all([deliverMail(env,accepted),deliverMail(env,accepted)]);assert.equal(sends.length,1);
  const payload=JSON.parse(sends[0].body);assert.equal(payload.to[0],address);assert.match(payload.text,/view=inbox/);assert.doesNotMatch(payload.text,/Private campus record/);
  assert.equal(status('registration-1'),'Provider accepted');
  await refreshDelivery(env,'registration-1',async()=>Response.json({last_event:'delivered'}));assert.equal(status('registration-1'),'Delivered');
  d.alerts.push(event('registration-2','activity'));write();
  let initialKey;await deliverMail(env,async(url,opts)=>{initialKey=opts.headers['Idempotency-Key'];return new Response('',{status:429})});
  assert.equal(status('registration-2'),'Retry pending');db.exec("UPDATE email_delivery SET due=0 WHERE id='registration-2'");
  await deliverMail(env,accepted);assert.equal(sends.at(-1).headers['Idempotency-Key'],initialKey);
  d.alerts.push(event('registration-3','activity'));d.users[0].emailNotifications=false;write();
  await deliverMail(env,accepted);assert.equal(status('registration-3'),'Cancelled');assert.equal(sends.length,2);
 }finally{db.close()}
});
