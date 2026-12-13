const DEPT='AI & Data Science';
const names = {
 student: 'Sridhar', student2: 'Rithika', faculty: 'Vetrivel S',
 director:'Mr. R. Ranjith Kumar', special_officer:'Mr. A. E. Srripathi',
 principal: 'Dr. P. Marimuthu', chairman: 'V. S. Revathi Elangovan'
};
function applyDemoNames(users) {
 if(users.some(user=>user.id==='chairman'&&user.demo)){
  for(const role of ['director','special_officer']){
   if(!users.some(user=>user.id===role))users.push({id:role,role,roles:[role],name:names[role],dept:'College',group:'',email:'',demo:true});
  }
 }
 for (const user of users) {
  if(user.demo&&user.role==='student'&&user.academicYear===undefined)Object.assign(user,{academicYear:'2026',semester:'5'});
  if(user.demo&&['faculty','hod','student'].includes(user.role)&&user.year===undefined)user.year='3';
  if (user.demo && (Object.hasOwn(names, user.id) || Object.hasOwn(catalog.roles, user.id))) {
   user.name = names[user.id] || catalog.roles[user.id];
  }
 }
}
const uid=()=>crypto.randomUUID();
const today=()=>new Date().toISOString().slice(0,10);
const now=()=>new Date().toISOString();
function requireThat(test,message,status=400){if(!test)throw Object.assign(new Error(message),{status});}
function words(v,max=300){return String(v??'').trim().slice(0,max)}
function value(v,min,max){const n=Number(v);requireThat(v!==''&&v!=null&&Number.isFinite(n)&&n>=min&&n<=max,'Enter a number within the allowed range.');return n}
function canonicalDepartment(name){return name===DEPT?'Artificial Intelligence and Data Science':name}
const academicRoles=['student','faculty','hod'];
function collegeDepartment(value,previous){
 const dept=canonicalDepartment(words(value));
 requireThat(dept&&(dept===previous||college.directory.some(g=>g.source.endsWith('.pdf')&&g.team===dept)),'Select a listed college department.');
 return dept
}
function accountRecord(s){
 const row={};for(const k of ['id','role','name','email','dept','year','group','registerNumber','academicYear','semester','guardian','guardianName','phone'])row[k]=s[k]||'';
 return row
}
function seed(){
 const users=Object.keys(catalog.roles).map(role=>({id:role,role,roles:role==='hod'?['hod','faculty']:[role],name:names[role]||catalog.roles[role],dept:DEPT,group:'ADS-A',email:'',guardian:role==='student'?'guardian':'',demo:true}));
 users.push({id:'student2',name:names.student2,role:'student',dept:DEPT,group:'ADS-A',demo:true,email:''});
 const pubs=Object.entries({'Class schedule':[['Machine Learning','09:00 – 10:00 · B-204'],['Data Engineering','11:00 – 12:00 · Lab 3']],Notice:[['Semester assessment schedule','Check your exam schedule and apply for your hall ticket.']],Room:[['Seminar hall A','Capacity 80']],Event:[['Campus research showcase','Present a project or attend the student showcase.']],Club:[['Data Science Society','Student-led projects and research discussions.']],Placement:[['Graduate data analyst','Final-year students · Minimum average 60%']],Internship:[['Applied ML internship','Research internship · Minimum average 65%']], 'Library book':[['Introduction to Statistical Learning','Library · Copy L-104']], 'Lab equipment':[['Embedded systems kit','Lab 3 · KIT-03']], 'Exam schedule':[['Machine Learning internal','10:00 · Hall B']], 'Official form':[['No-dues clearance','Apply through the no-dues service for library, accounts and department clearance.']]}).flatMap(([type,rows])=>rows.map(([title,body])=>({id:uid(),type,title,body,date:today(),dept:DEPT,group:'ADS-A',year:type==='Class schedule'?'3':'',min:type==='Placement'?60:type==='Internship'?65:0})));
 const marks=[],attendance=[];
 for(const u of users.filter(u=>u.role==='student'))for(let i=0;i<6;i++){let date=new Date(Date.now()-(6-i)*86400000).toISOString().slice(0,10);let topic=['Supervised learning','Model evaluation','Overfitting'][i%3];attendance.push({student:u.id,subject:'Machine Learning',topic,date,session:'Period 1',present:i!==2,by:'faculty'});marks.push({id:uid(),student:u.id,subject:'Machine Learning',topic,assessment:'Cycle Test '+(i+1),semester:'5',academicYear:String(new Date().getFullYear()),reviewStatus:'Approved',reviewedBy:'hod',score:[17,15,10,18,16,12][i],max:20,published:true,by:'faculty',date})}
 return {users,pubs,marks,attendance,ledger:[{id:uid(),student:'student',type:'Charge',amount:15000,title:'Semester tuition',ref:'TUITION-01',date:today()}],requests:[],audit:[],routes:{},alerts:[],actions:[]}
}
function registeredTerm(row){
 const academicYear=words(row.academicYear),semester=words(row.semester);
 requireThat(/^20\d{2}$/.test(academicYear)&&/^[1-8]$/.test(semester),'Register the academic year and semester (1–8) in the student profile.');
 return {academicYear,semester}
}
const publicUser=({hash,salt,phone,guardianName,pinHash,...rest})=>rest;
function checkClassSlot(pubs, slot) {
 const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
 requireThat(time.test(slot.startTime)&&time.test(slot.endTime)&&slot.startTime<slot.endTime,'Enter a valid start and later end time.');
 requireThat(slot.lecturer&&slot.room,'Enter the lecturer and room.');
 const norm=s=>String(s||'').trim().toLowerCase();
 for(const other of pubs.filter(x=>x.type==='Class schedule'&&x.date===slot.date)){
  const old=other.body?.match(/(\d{2}:\d{2})\s*[–-]\s*(\d{2}:\d{2})\s*[·,]\s*(.+)/);
  const start=other.startTime||old?.[1],end=other.endTime||old?.[2];
  if(!start||!end||slot.startTime>=end||slot.endTime<=start)continue;
  const cohort=norm(canonicalDepartment(other.dept))===norm(canonicalDepartment(slot.dept))&&(!other.year||other.year===slot.year)&&(!other.group||!slot.group||norm(other.group)===norm(slot.group));
  const conflict=norm(other.room||old?.[3])===norm(slot.room)?'Room':norm(other.lecturer)===norm(slot.lecturer)?'Lecturer':cohort?'Section':'';
  requireThat(!conflict,conflict+' already booked during this time.',409)
 }
}
const sameDepartment=(u,s)=>Boolean(u.dept&&canonicalDepartment(u.dept)===canonicalDepartment(s.dept));
const sameGroup=(u,s)=>sameDepartment(u,s)&&Boolean(u.year)&&u.year===s.year&&(u.group||'')===(s.group||'');
function cohortYear(v){const year=words(v);requireThat(['','2','3','4'].includes(year),'Choose second, third, or final year.');return year}
function subjectScope(u,owner){
 if(u.role==='faculty')return sameGroup(u,owner);
 if(u.role==='hod')return sameDepartment(u,owner);
 return true
}
function classKey(person){return JSON.stringify([canonicalDepartment(person.dept),person.year,person.group||''])}
function advisorAssignments(d){
 if(!d.advisors){
  d.advisors={};
  if(d.users.some(u=>u.id==='faculty'&&u.demo))d.advisors[classKey({dept:DEPT,year:'3',group:'ADS-A'})]='faculty';
 }
 return d.advisors
}
function advisorFor(d,cohort){
 const assigned=advisorAssignments(d)[classKey(cohort)];
 return d.users.find(u=>u.id===assigned&&sameDepartment(u,cohort)&&(u.roles||[u.role]).includes('faculty'))
}
function advisorView(d,u){
 const students=d.users.filter(s=>s.role==='student'&&s.year&&sameDepartment(u,s));
 const classes=new Map();
 for(const student of students){
  const advisor=advisorFor(d,student),key=classKey(student);
  if(u.role!=='hod'&&!(u.role==='faculty'&&advisor?.id===u.id)&&!(u.role==='student'&&student.id===u.id))continue;
  if(!classes.has(key))classes.set(key,{key,year:student.year,group:student.group,advisor:advisor?.name||'',students:[]});
  classes.get(key).students.push({id:student.id,name:student.name,academicYear:student.academicYear,semester:student.semester})
 }
 return {classes:[...classes.values()],faculty:u.role==='hod'?d.users.filter(s=>sameDepartment(u,s)&&(s.roles||[s.role]).includes('faculty')).map(s=>({id:s.id,name:s.name})):[]}
}
function studentRoute(d,u,service,serviceSteps){
 requireThat(u.year&&advisorFor(d,u),'Your HOD must assign a class advisor before you can submit this request.',409);
 const academic=[['Class advisor review','faculty'],['HOD approval','hod'],['Principal approval','principal']];
 const remaining=service==='Supervisor review'?[]:serviceSteps.filter(([label,role])=>!((role==='hod'&&label==='Department approval')||(role==='faculty'&&label==='Faculty review')));
 if(['Attendance correction','Mark review'].includes(service)&&serviceSteps.some(([label,role])=>label==='Faculty review'&&role==='faculty')){
  remaining.unshift([service==='Mark review'?'Verify assessment record':'Verify attendance record','faculty'])
 }
 return [...academic,...remaining]
}
function handlesChartReview(u,r,owner){
 return catalog.reportsTo[r.ownerRole]===u.role&&subjectScope(u,owner)
}
function studentsFor(d,u){
 return d.users.filter(s=>s.role==='student'&&(u.role==='student'?s.id===u.id:u.role==='faculty'?sameGroup(u,s):u.role==='hod'?sameDepartment(u,s):['accounts','office','principal','admin'].includes(u.role)))
}
function manualStage(r){
 if(r.closed)return false;
 if(r.service==='Hostel gate pass')return r.steps[r.index]?.[0]==='Warden guardian call';
 return Boolean(r.studentClass&&r.index===0)
}
function registeredContact(d,student){
 const guardian=d.users.find(u=>u.id===student.guardian&&u.role==='guardian');
 return {name:student.guardianName||guardian?.name||'Registered guardian',phone:student.phone||guardian?.phone||'',demo:Boolean(student.demo)}
}
function upgradeGuardianStep(r){
 if(r.service!=='Hostel gate pass')return false;
 const i=r.steps.findIndex(([label,role])=>label==='Guardian permission'&&role==='guardian');
 if(i<0||r.index>i)return false;
 r.steps[i]=['Warden guardian call','warden'];
 if(r.index===i&&!r.closed)r.status=r.steps[i][0];
 return true
}
function step(r){return r.closed?null:r.steps[r.index]}
function canAct(d,u,r){const s=step(r);if(!s||s[1]!==u.role)return false;const owner=d.users.find(v=>v.id===r.owner);if(!owner||owner.id===u.id)return false;if(r.studentClass&&r.index===0)return advisorFor(d,r.studentClass)?.id===u.id;if(r.studentClass&&r.index===1)return sameDepartment(u,r.studentClass);if(!r.studentClass&&r.service==='Supervisor review')return handlesChartReview(u,r,owner);if(u.role==='guardian')return owner.guardian===u.id;return subjectScope(u,owner)}
function seesRequest(d,u,r){
 if(r.studentClass)return r.owner===u.id||canAct(d,u,r)||r.history.some(h=>h.by===u.id&&h.role===u.role)||(u.role==='warden'&&r.service==='Hostel gate pass'&&step(r)?.[1]==='guardian');
 if(r.service==='Supervisor review'){const owner=d.users.find(s=>s.id===r.owner);return r.owner===u.id||Boolean(owner&&handlesChartReview(u,r,owner))}
 return r.owner===u.id||(u.role==='warden'&&r.service==='Hostel gate pass')||canAct(d,u,r)||(r.history.some(h=>h.by===u.id&&(!h.role||h.role===u.role))&&subjectScope(u,d.users.find(s=>s.id===r.owner)))||u.role==='principal'}
function insights(marks,attendance){
 const topics=[...new Set([...marks,...attendance].map(x=>x.topic))];
 return topics.map(topic=>{const a=attendance.filter(x=>x.topic===topic),m=marks.filter(x=>x.topic===topic&&x.published),total=m.reduce((s,x)=>s+x.max,0);
 const score=total?Math.round(100*m.reduce((s,x)=>s+(x.score??0),0)/total):null;
 const rate=a.length?Math.round(100*a.filter(x=>x.present).length/a.length):null;
 return {topic,score,rate,count:m.length,advice:score===null?'Awaiting published results':score>=70?'Continue practice':rate===null?'Review assessed work':rate<75?'Review missed sessions':'Review questions and reteach topic'}
 })
}
function publicationVisible(u,x){
 if(x.type==='Class schedule'&&u.role==='principal')return true;
 if(x.dept&&!sameDepartment(u,x))return false;
 if(u.role==='hod')return true;
 if(x.cohortOnly?x.group!==u.group:x.group&&x.group!==u.group)return false;
 return !['student','faculty'].includes(u.role)||!x.year||x.year===u.year
}
const resultLeaders=['principal','director','special_officer','chairman'];
function assessmentFiles(d,u){
 const files=new Map(),students=new Map(d.users.filter(s=>s.role==='student').map(s=>[s.id,s]));
 for(const m of d.marks){
  const owner=students.get(m.student),c=m.resultClass||owner;
  if(!owner||!c||u.role==='hod'&&!sameDepartment(u,c))continue;
  const key=JSON.stringify([classKey(c),m.academicYear||'',m.semester||'',m.subject.trim().toLowerCase(),m.assessment]);
  if(!files.has(key))files.set(key,{key,dept:c.dept,year:c.year,group:c.group,classKey:classKey(c),academicYear:m.academicYear,semester:m.semester,subject:m.subject,assessment:m.assessment,marks:[]});
  files.get(key).marks.push(m)
 }
 return [...files.values()]
}
const needsMarkReview=m=>m.reviewStatus==='Pending HOD review'||!m.published&&!m.reviewStatus;
function classScore(rows){
 const possible=rows.reduce((n,m)=>n+m.max,0),earned=rows.reduce((n,m)=>n+(m.score??0),0);
 return {count:rows.length,absent:rows.filter(m=>m.score===null).length,earned,possible,percent:possible?Math.round(10000*earned/possible)/100:null}
}
function teaching(d){
 if(!d.teaching){
  d.teaching=[];
  const demo=d.users.find(s=>s.id==='student'&&s.demo);
  if(demo&&d.users.some(s=>s.id==='faculty'&&s.demo))d.teaching.push({id:'demo-ml',classKey:classKey(demo),faculty:'faculty',subject:'Machine Learning',dept:demo.dept})
 }
 return d.teaching
}
function teaches(d,u,key,subject){
 return teaching(d).some(t=>t.faculty===u.id&&t.classKey===key&&(!subject||t.subject.toLowerCase()===subject.toLowerCase()))
}
function rollClasses(d,u){
 const classes=new Map();
 for(const s of d.users.filter(x=>x.role==='student')){
  if(u.role==='faculty'&&!teaches(d,u,classKey(s)))continue;
  if(u.role==='hod'&&!sameDepartment(u,s))continue;
  if(!['faculty','hod','principal'].includes(u.role))continue;
  const key=classKey(s);
  if(!classes.has(key))classes.set(key,{key,dept:s.dept,year:s.year,group:s.group,students:[]});
  classes.get(key).students.push({id:s.id,name:s.name,registerNumber:s.registerNumber||s.id,academicYear:s.academicYear,semester:s.semester})
 }
 return [...classes.values()]
}
function updateRegisterNumber(d,student,value){
 const n=String(value||'').trim();requireThat(n.length<=64,'Register number must be at most 64 characters.');
 const effective=(n||student.id).toLowerCase();
 requireThat(!d.users.some(s=>s.id!==student.id&&s.role==='student'&&[s.id,s.registerNumber].some(v=>v?.toLowerCase()===effective)),'Register number is already in use.',409);
 student.registerNumber=n
}
function view(d,u){
 const students=studentsFor(d,u),ids=new Set(students.map(s=>s.id));
 const academic=['student','faculty','hod','principal'].includes(u.role);
 const advising=advisorView(d,u);
 const rolls=rollClasses(d,u),people=new Map(d.users.map(s=>[s.id,s]));
 const markIds=u.role==='faculty'?new Set(rolls.flatMap(c=>c.students.map(s=>s.id))):ids;
 const marks=academic?d.marks.filter(x=>markIds.has(x.student)&&(u.role!=='faculty'||teaches(d,u,classKey(x.resultClass||people.get(x.student)),x.subject))&&(u.role!=='student'||x.published)).map(m=>{
  if(u.role!=='student')return m;
  const {proposed,reviewNote,reviewStatus,revision,...visible}=m;
  return visible
 }):[];
 const rollIds=new Set(rolls.flatMap(c=>c.students.map(s=>s.id)));
 const attendance=academic?d.attendance.filter(a=>u.role==='faculty'?rollIds.has(a.student)&&teaches(d,u,a.rosterKey||classKey(people.get(a.student)),a.subject):u.role==='student'?a.student===u.id:a.rosterKey?u.role==='principal'||rolls.some(c=>c.key===a.rosterKey):rollIds.has(a.student)).map(a=>{
  const person=people.get(a.student);return {...a,rosterKey:a.rosterKey||classKey(person),studentName:person.name}
 }):[];
 const requests=d.requests.filter(r=>seesRequest(d,u,r)).map(r=>({...r,callContact:manualStage(r)&&canAct(d,u,r)?registeredContact(d,d.users.find(s=>s.id===r.owner)):null,canAct:canAct(d,u,r),ownerName:people.get(r.owner)?.name,ownerPhoto:people.get(r.owner)?.photoKey,ownerRegister:people.get(r.owner)?.registerNumber||r.owner,ownerTerm:people.get(r.owner)?.semester}));
 const ledger=['student','accounts'].includes(u.role)?d.ledger.filter(x=>ids.has(x.student)):[];
 const pubs=d.pubs.filter(x=>publicationVisible(u,x));
 const reports=['chairman','principal','manager','hod'].includes(u.role)?report(d,u):null;
 const files=(u.role==='hod'||resultLeaders.includes(u.role))?assessmentFiles(d,u):[];
 const leadershipChart=resultLeaders.includes(u.role)?files.flatMap(({dept,year,group,subject,assessment,marks})=>{
  const days=new Map();for(const m of marks.filter(m=>m.published)){if(!days.has(m.date))days.set(m.date,[]);days.get(m.date).push(m)}
  return [...days].map(([date,rows])=>({dept,year,group,subject,assessment,date,...classScore(rows)}))
 }):[];
 const classResults=files.flatMap(({marks,...file})=>{const approved=marks.filter(m=>m.published);return approved.length?[{...file,...classScore(approved)}]:[]});
 const reviewFiles=u.role==='hod'?files.map(({marks,...file})=>({...file,rows:marks.map(m=>({id:m.id,revision:m.revision||0,date:(m.proposed||m).date,student:m.student,name:d.users.find(s=>s.id===m.student)?.name,score:(m.proposed||m).score,max:(m.proposed||m).max,status:m.reviewStatus||(m.published?'Published':'Pending HOD review')}))})): [];
 const model=academicModel(marks,attendance);
 const followups=(d.followups||[]).filter(x=>u.role==='faculty'?sameGroup(u,x)||(!x.year&&x.by===u.id&&sameDepartment(u,x)&&x.group===u.group):u.role==='hod'?x.dept===u.dept:u.role==='principal');
 return {leadershipChart,teaching:teaching(d).filter(t=>u.role==='faculty'?t.faculty===u.id:u.role==='hod'&&sameDepartment(u,t)),rolls,advising,classResults,reviewFiles,forms:d.forms||{},forecast:model.forecast,evaluation:model.evaluation,followups,user:publicUser(u),students:students.map(publicUser),users:u.role==='admin'?d.users.map(publicUser):[],requests:requests.map(r=>({...r,related:['manager','maintenance','principal'].includes(u.role)?(r.related||[]).filter(id=>requests.some(v=>v.id===id)):[]})),ledger,marks,attendance,insights:insights(marks,attendance),pubs,reports,routes:u.role==='admin'?d.routes:{},audit:u.role==='admin'?d.audit.slice(-100).reverse():u.role==='principal'?d.audit.filter(e=>['marks','attendance','returnMark','correctMark','publishMark','followup'].includes(e.action)||requests.some(r=>r.id===e.target)).slice(-100).reverse():[],alerts:d.alerts.filter(x=>x.to===u.id).slice(-60).reverse()}
}
function report(d,u){
 let groups=[...new Set(d.users.filter(s=>s.role==='student').map(s=>s.dept))].filter(v=>u.role!=='hod'||v===u.dept);
 return groups.map(dept=>{let ids=new Set(d.users.filter(s=>s.dept===dept&&s.role==='student').map(s=>s.id)),a=d.attendance.filter(x=>ids.has(x.student)),r=d.requests.filter(x=>ids.has(x.owner)),m=d.marks.filter(x=>ids.has(x.student)&&x.published),closed=r.filter(x=>x.closed);
 return {department:dept,students:ids.size,attendance:a.length?Math.round(100*a.filter(x=>x.present).length/a.length):null,marks:m.length?Math.round(100*m.reduce((s,x)=>s+(x.score||0),0)/m.reduce((s,x)=>s+x.max,0)):null,collected:d.ledger.filter(x=>ids.has(x.student)&&['Payment','Reversal'].includes(x.type)).reduce((s,x)=>s+(x.type==='Payment'?x.amount:-x.amount),0),open:r.length-closed.length,closed:closed.length,averageHours:closed.length?Math.round(closed.reduce((s,x)=>s+(Date.parse(x.history.at(-1).time)-Date.parse(x.created))/3600000,0)/closed.length):null}})}
function change(d,u,p,classReview=false){
 const allow=(...roles)=>requireThat(roles.includes(u.role),'Your account cannot perform this action.',403);
 const student=()=>{const s=studentsFor(d,u).find(s=>s.id===p.student);requireThat(s,'Choose an assigned student.',403);return s};
 const needed=(key,max)=>{const v=words(p[key],max);requireThat(v,'Missing '+key+'.');return v};
 const notify=(to,message,id,kind)=>makeNotification(d,to,message,id,kind);
 const inform=r=>{const role=step(r)?.[1];if(!role)return;
  for(const person of d.users)if((person.roles||[person.role]).includes(role)&&canAct(d,{...person,role},r))notify(person.id,r.service+' · '+step(r)[0],r.id)
 };
 const date=()=>{let v=needed('date');requireThat(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v)),'Enter a valid date.');return v};
 let target='';
 switch(p.action){
 case 'teach':case 'unteach':{
  allow('hod');const list=teaching(d);
  if(p.action==='unteach'){const i=list.findIndex(t=>t.id===p.id&&sameDepartment(t,u));requireThat(i>=0,'Unknown department assignment.',403);list.splice(i,1);break}
  const cls=rollClasses(d,u).find(c=>c.key===p.classKey),faculty=d.users.find(s=>s.id===p.faculty&&(s.roles||[s.role]).includes('faculty'));
  requireThat(cls&&faculty&&sameDepartment(u,faculty),'Choose a class and faculty member in your department.',403);
  const subject=needed('subject',100);
  requireThat(!list.some(t=>t.classKey===cls.key&&t.faculty===faculty.id&&t.subject.toLowerCase()===subject.toLowerCase()),'This teaching assignment already exists.',409);
  list.push({id:uid(),classKey:cls.key,dept:cls.dept,subject,faculty:faculty.id});break
 }
 case 'assignAdvisor':{
  allow('hod');const cohort=d.users.find(s=>s.role==='student'&&s.year&&sameDepartment(u,s)&&classKey(s)===p.classKey);
  requireThat(cohort,'Choose a class in your department.',403);
  const faculty=d.users.find(s=>s.id===p.faculty&&sameDepartment(s,u)&&(s.roles||[s.role]).includes('faculty'));
  requireThat(faculty,'Choose a faculty member from your department.',403);
  const assignments=advisorAssignments(d),key=classKey(cohort);
  if(assignments[key]===faculty.id)break;
  assignments[key]=faculty.id;target=key;
  notify(faculty.id,'Class advisor assignment · '+cohort.dept+' · Year '+cohort.year+' '+cohort.group,key,'advisor');
  for(const r of d.requests.filter(r=>!r.closed&&r.index===0&&r.studentClass&&classKey(r.studentClass)===key))inform(r);
  break}
 case 'request':{
  requireThat(!d.users.some(s=>s.id===u.id&&s.role==='student'&&!s.photoKey),'Add your student profile photo before submitting a request.',409);
  const def=Object.hasOwn(catalog.services,p.service)?catalog.services[p.service]:d.forms?.[p.service]?.definition;requireThat(def&&def[1].split(' ').includes(u.role),'Unavailable service.',403);
  const title=needed('title'),body=needed('body',4000),link=catalog.linked[p.service],item=link&&d.pubs.find(v=>v.id===p.item&&v.type===link&&publicationVisible(u,v));requireThat(!link||item,'Choose a listed resource.');
  if(item?.min){const m=d.marks.filter(x=>x.student===u.id&&x.published);requireThat(m.length&&100*m.reduce((t,x)=>t+(x.score||0),0)/m.reduce((t,x)=>t+x.max,0)>=item.min,'Your published marks do not meet the listed eligibility threshold.')}
  const timed=['Room booking','Hostel gate pass','Leave','On-duty permission'].includes(p.service);
  if(timed)requireThat(Number.isFinite(Date.parse(p.start))&&Date.parse(p.end)>Date.parse(p.start),'Enter a valid departure/start and later return/end.');
  if(d.forms?.[p.service])requireThat(d.forms[p.service].fields.every(k=>words(p.answers?.[k])),'Complete every form field.');

  if(item&&['Book reservation','Equipment loan','Room booking'].includes(p.service))requireThat(!d.requests.some(r=>r.item===item.id&&!r.closed&&(p.service!=='Room booking'||r.start<p.end&&p.start<r.end))&&!d.requests.some(r=>p.service==='Room booking'&&r.item===item.id&&r.status==='Completed'&&r.start<p.end&&p.start<r.end),'Resource already reserved for this period.',409);
  if(item)requireThat(!d.requests.some(r=>r.item===item.id&&r.owner===u.id&&!r.closed),'You already have an open request for this item.',409);
  let steps=structuredClone(d.routes[p.service]||def[2]);
  if(u.role==='student')steps=studentRoute(d,u,p.service,steps);else if(p.service==='Supervisor review'){
   const superior=catalog.reportsTo[u.role];requireThat(superior,'This role has no listed superior.',403);
   requireThat(d.users.some(person=>person.id!==u.id&&(person.roles||[person.role]).includes(superior)&&subjectScope({...person,role:superior},u)),'No supervisor is assigned for this reporting line. Check the role and academic assignment.');
   steps=[[catalog.roles[superior]+' review',superior]]
  }
  let r={id:uid(),owner:u.id,ownerRole:u.role,studentClass:u.role==='student'?{dept:u.dept,year:u.year,group:u.group}:null,service:p.service,title,body,answers:d.forms?.[p.service]?Object.fromEntries(d.forms[p.service].fields.map(k=>[k,words(p.answers[k],500)])):{},item:item?.id||'',resource:item?.title||'',start:timed?p.start:'',end:timed?p.end:'',steps,index:0,status:steps[0][0],created:now(),history:[{by:u.id,label:'Submitted',time:now(),note:''}]};
  if(['Complaint','Maintenance'].includes(r.service))r.related=relatedRequests(r,d.requests);
  if(p.file){requireThat(/^data:(application\/pdf|image\/(png|jpeg));base64,[a-zA-Z0-9+/=]+$/.test(p.file)&&p.file.length<350000,'Attach a PDF, PNG or JPEG under 250 KB.');r.file=p.file}
  d.requests.push(r);notify(u.id,r.service+' submitted',r.id,'registration');inform(r);target=r.id;break}
 case 'manualCall':
 case 'gateMovement':
 case 'decision':{
  if(p.action==='gateMovement'){
   allow('gate');
   const pass=d.requests.find(r=>r.id===p.id&&r.service==='Hostel gate pass');
   requireThat(pass,'Unknown gate pass.',404);
   const index=pass.steps.findIndex(([label])=>label===(p.movement==='checkout'?'Ready for checkout':p.movement==='return'?'Awaiting return':''));
   requireThat(index>=2,'Choose checkout or return.');
   requireThat(!pass.closed&&pass.index===index,'This movement has already been recorded or the pass is not ready.',409);
   p={...p,index,choice:'approve',note:p.movement==='checkout'?'Gate verified checkout':'Gate verified return'};
  }
  let r=d.requests.find(x=>x.id===p.id);requireThat(r&&canAct(d,u,r),'This step belongs to another user or has finished.',403);requireThat(p.index===r.index,'This request changed. Refresh it.',409);
  if(p.action==='manualCall'){
   requireThat(manualStage(r),'A call is not assigned at this step.',403);
   const contact=registeredContact(d,d.users.find(s=>s.id===r.owner));
   requireThat(contact.phone||contact.demo,'The academic office must enter the registered guardian phone number first.',409);
   const outcomes={confirmed:'Permission given',declined:'Permission declined',unanswered:'No answer',unverified:'Identity unverified'};
   requireThat(Object.hasOwn(outcomes,p.outcome),'Select a valid call outcome.');
   requireThat(!['confirmed','declined'].includes(p.outcome)||p.verified===true,'Confirm that you verified the guardian’s identity.');
   const outcome=outcomes[p.outcome];
   r.history.push({by:u.id,role:u.role,guardianVerified:p.verified===true,label:(contact.demo?'Demo call':'Manual guardian call')+' · '+outcome,time:now(),note:words(p.note,1000)});
   target=r.id;
   if(['unanswered','unverified'].includes(p.outcome))break;
   p={...p,choice:p.outcome==='confirmed'?'approve':'decline',note:words(p.note,1000)||outcome}
  }else if(manualStage(r))requireThat(p.choice==='return','Record the guardian call outcome before making a decision.',409);
  let note=needed('note',1000);requireThat(['approve','decline','return'].includes(p.choice),'Invalid decision.');
  if(r.service==='Hostel gate pass'&&step(r)[0]==='Ready for checkout'&&p.choice==='approve'){
   const asCampusTime=v=>Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/.test(v)?v:v+'+05:30');
   requireThat(Date.now()>=asCampusTime(r.start),'Departure window has not opened.',409);
   requireThat(Date.now()<=asCampusTime(r.end),'Gate pass expired before checkout.',409);
  }
  if(r.service==='Hostel gate pass'&&step(r)[0]==='Awaiting return')requireThat(p.choice==='approve','Record the student’s return to close this outing.');
  let label=step(r)[0];r.history.push({by:u.id,role:u.role,label:label+' · '+p.choice,time:now(),note});
  if(p.choice==='approve'){r.index++;if(r.index===r.steps.length){r.closed=true;r.status='Completed'}else r.status=step(r)[0]}
  else{r.closed=true;r.status=p.choice==='return'?'Returned for changes':'Declined'}
  if(r.closed&&r.status==='Completed'&&r.service==='Fee concession'){let amount=value(p.amount,0.01,10000000);d.ledger.push({id:uid(),student:r.owner,type:'Concession',amount,title:r.title,ref:r.id,date:today()})}
  notify(r.owner,r.service+' · '+r.status,r.id,'registration');inform(r);target=r.id;break}
 case 'resubmit':{requireThat(!d.users.some(s=>s.id===u.id&&s.role==='student'&&!s.photoKey),'Add your student profile photo before resubmitting.',409);let r=d.requests.find(x=>x.id===p.id&&x.owner===u.id&&x.status==='Returned for changes');requireThat(r,'Request cannot be resubmitted.');if(u.role==='student'){
   const base=r.service==='Supervisor review'?[]:r.studentClass?r.steps.slice(3):r.steps;
   r.steps=studentRoute(d,u,r.service,base);r.index=0;upgradeGuardianStep(r);r.studentClass={dept:u.dept,year:u.year,group:u.group}
  }r.body=needed('body',4000);r.index=0;r.closed=false;r.status=r.steps[0][0];r.history.push({by:u.id,label:'Resubmitted',time:now(),note:r.body});inform(r);target=r.id;break}
 case 'followup':{
  allow('faculty');
  const subject=needed('subject'),topic=needed('topic'),ids=new Set(studentsFor(d,u).map(s=>s.id));
  requireThat(d.marks.some(m=>ids.has(m.student)&&m.published&&m.subject===subject&&m.topic===topic)||d.attendance.some(a=>ids.has(a.student)&&a.subject===subject&&a.topic===topic),'Choose a topic from your class.');
  const taught=date();requireThat(taught<=today(),'Record a follow-up after it has taken place.');
  d.followups??=[];d.followups.push({id:uid(),subject,topic,date:taught,note:needed('note',1000),by:u.id,dept:u.dept,year:u.year,group:u.group});break}
 case 'attendance':{
  allow('faculty');
  const roster=rollClasses(d,u).find(c=>c.key===p.classKey);
  requireThat(roster,'Choose an assigned class.',403);
  const day=date(),subject=needed('subject'),topic=words(p.topic)||subject,session=needed('session');
  requireThat(teaches(d,u,roster.key,subject),'This subject is not assigned to you for this class.',403);
  requireThat(day<=today()&&new Date(day).toISOString().slice(0,10)===day,'Choose a valid class date up to today.');
  requireThat(Array.isArray(p.rows)&&p.rows.length===roster.students.length,'Mark every student in the class.');
  const rows=new Map(p.rows.map(r=>[r.student,r.status]));
  requireThat(roster.students.every(s=>['Present','Absent'].includes(rows.get(s.id))),'Choose Present or Absent for every assigned student.');
  const current=d.attendance.filter(a=>rows.has(a.student)&&(!a.rosterKey||a.rosterKey===roster.key)&&a.date===day&&a.session===session&&a.subject.toLowerCase()===subject.toLowerCase());
  const revision=current.reduce((max,r)=>Math.max(max,r.revision||1),0);
  requireThat(Number(p.revision)===revision,'This session already exists or has changed. Reopen it from session history.',409);
  const old=new Map(current.map(r=>[r.student,r]));
  for(const s of roster.students){
   const row={student:s.id,rosterKey:roster.key,date:day,subject,session,topic,by:u.id,present:rows.get(s.id)==='Present',revision:revision+1};
   if(old.has(s.id))Object.assign(old.get(s.id),row);else d.attendance.push(row)
  }
  target=roster.key;break
 }
 case 'batchMarks':{
  allow('faculty');
  const roster=rollClasses(d,u).find(c=>c.key===p.classKey);
  requireThat(roster,'Choose a class assigned to you.',403);
  requireThat(Array.isArray(p.rows)&&p.rows.length>0&&p.rows.length<=500,'Submit between 1 and 500 completed rows.');
  const students=new Map(roster.students.map(s=>[s.id,s])),seen=new Set();
  for(const row of p.rows){
   const who=students.get(row?.student),label='Row '+(Number.isInteger(row?.line)?row.line:seen.size+2);
   requireThat(who,label+' is outside the assigned class.',403);
   requireThat(!seen.has(who.id),label+' repeats student '+who.id+'.');
   requireThat(row.name===who.name&&row.academicYear===who.academicYear&&row.semester===who.semester,label+' has different profile details. Download a fresh roster.',409);
   requireThat(row.absent===true?row.score==null:typeof row.score==='number'&&Number.isFinite(row.score),label+' needs a numeric score or AB.');
   seen.add(who.id);
   try{change(d,u,{action:'marks',student:who.id,subject:p.subject,assessment:p.assessment,topic:p.topic,date:p.date,max:p.max,score:row.score,absent:row.absent===true})}
   catch(e){if(e.status)e.message=label+' ('+who.id+'): '+e.message;throw e}
  }
  break
 }
 case 'marks':{
  allow('faculty');
  const owner=d.users.find(s=>s.role==='student'&&s.id===p.student);
  requireThat(owner,'Unknown student.',403);
  const existing=p.id&&d.marks.find(m=>m.id===p.id&&m.student===owner.id);
  if(p.id)requireThat(existing,'Unknown mark.',404);
  const subject=existing?.subject||needed('subject'),assessment=existing?.assessment||needed('assessment');
  requireThat(teaches(d,u,classKey(existing?.resultClass||owner),subject),'This subject is not assigned to you for this class.',403);
  const {semester,academicYear}=existing||registeredTerm(owner);
  if(!existing){
   requireThat(catalog.assessments.includes(assessment),'Choose a listed college assessment.');
   requireThat((p.semester==null||p.semester===semester)&&(p.academicYear==null||p.academicYear===academicYear),'The registered student term differs. Refresh the marks form.',409);
   requireThat(!d.marks.some(m=>m.student===owner.id&&m.subject.trim().toLowerCase()===subject.toLowerCase()&&m.semester===semester&&m.academicYear===academicYear&&m.assessment===assessment),'This result already exists. Open it in the register.',409)
  }else requireThat(existing.reviewStatus==='Returned'&&Number(p.revision)===(existing.revision||0),'This mark is no longer awaiting correction.',409);
  const max=value(p.max,1,1000),score=(p.absent===true||p.absent==='on')?null:value(p.score,0,max);
  const entry={topic:words(p.topic)||subject,date:p.date?date():today(),max,score,by:u.id};
  const m=existing||{id:uid(),student:owner.id,resultClass:{dept:owner.dept,year:owner.year,group:owner.group},subject,assessment,semester,academicYear,published:false};
  if(m.published)m.proposed=entry;else Object.assign(m,entry);
  m.reviewStatus='Pending HOD review';m.revision=(m.revision||0)+1;
  if(!existing)d.marks.push(m);
  for(const hod of d.users.filter(h=>(h.roles||[h.role]).includes('hod')&&sameDepartment(h,owner)))notify(hod.id,'Review marks · '+assessment,m.id);
  target=m.id;break
 }
 case 'reviewClass':{
  allow('hod');const file=assessmentFiles(d,u).find(f=>f.key===p.file);
  requireThat(file,'Choose a class assessment in your department.',403);
  requireThat(JSON.stringify(file.marks.map(m=>[m.id,m.revision||0]))===p.version,'This class file changed. Reopen it to review the latest results.',409);
  const pending=file.marks.filter(needsMarkReview);
  const approve=p.decision==='approve';
  requireThat(approve||p.decision==='return','Choose a class review decision.');
  if(approve)requireThat(pending.length&&!file.marks.some(m=>m.reviewStatus==='Returned'),'All returned rows must be resubmitted before class approval.',409);
  const rows=approve?pending:file.marks.filter(m=>m.reviewStatus!=='Returned');
  requireThat(rows.length,'There are no rows to review.',409);
  for(const m of rows)change(d,u,{action:approve?'publishMark':'returnMark',id:m.id,revision:m.revision||0,note:p.note},true);
  if(approve){
   const summary=classScore(file.marks),message=file.dept+' · Year '+file.year+' / '+(file.group||'Unsectioned')+' · '+file.subject+' · '+file.assessment+' · '+summary.percent+'% ('+summary.count+' results, '+summary.absent+' absent)';
   for(const person of d.users.filter(s=>(s.roles||[s.role]).some(r=>resultLeaders.includes(r))))notify(person.id,message,file.key,'classResult')
  }
  target=file.key;break
 }
 case 'publishMark':case 'returnMark':{
  requireThat(classReview,'Review the complete class assessment file.',403);
  allow('hod');const m=d.marks.find(x=>x.id===p.id),owner=m&&d.users.find(s=>s.id===m.student&&sameDepartment(u,m.resultClass||s));
  requireThat(owner,'Choose a mark in your department.',403);
  requireThat(p.revision!=null&&Number(p.revision)===(m.revision||0),'This mark changed. Refresh the register.',409);
  const pending=m.reviewStatus==='Pending HOD review'||(!m.published&&!m.reviewStatus);
  if(p.action==='publishMark'){
   requireThat(pending,'This mark is not pending review.',409);
   requireThat((m.proposed||m).by!==u.id,'Another department reviewer must review your entry.',403);
   if(m.proposed){Object.assign(m,m.proposed);delete m.proposed}
   Object.assign(m,{published:true,reviewStatus:'Approved',reviewedBy:u.id,reviewedAt:now(),reviewNote:''});
   notify(m.student,'Published result · '+m.assessment,m.id)
  }else{
   requireThat(pending||m.published&&m.reviewStatus!=='Returned','This mark has already been returned.',409);
   m.reviewNote=needed('note',500);m.reviewStatus='Returned';
   for(const t of teaching(d).filter(t=>t.classKey===classKey(m.resultClass||owner)&&t.subject.toLowerCase()===m.subject.toLowerCase()))notify(t.faculty,'Revise marks · '+m.assessment,m.id)
  }
  m.revision=(m.revision||0)+1;target=m.id;break
 }
 case 'finance':{allow('accounts');let s=student(),ref=needed('ref'),type=needed('type');requireThat(['Payment','Charge'].includes(type),'Invalid transaction.');requireThat(!d.ledger.some(x=>x.ref===ref),'This reference has already been recorded.',409);let row={id:uid(),student:s.id,type,ref,amount:value(p.amount,0.01,10000000),title:needed('title'),date:today()};d.ledger.push(row);notify(s.id,type+' recorded · '+row.title,row.id);target=row.id;break}
 case 'reverse':{allow('manager');let row=d.ledger.find(x=>x.ref===p.ref&&x.type==='Payment');requireThat(row&&!d.ledger.some(x=>x.ref==='REV-'+p.ref),'No reversible payment with that reference.');d.ledger.push({...row,id:uid(),type:'Reversal',ref:'REV-'+p.ref,title:needed('note'),date:today()});break}
 case 'publication':{requireThat(catalog.publications[p.type]?.split(' ').includes(u.role),'Publication type unavailable.',403);let dept=u.dept,year='';
 if(p.type==='Class schedule'){
  year=words(p.year);requireThat(['1','2','3','4'].includes(year),'Choose a study year.');
  if(u.role==='office'&&p.dept)dept=words(p.dept);
 }
 let group=words(p.group);
 if(u.role==='faculty'){
  requireThat(u.year,'Assign a teaching year before publishing.',403);
  requireThat(!group||group===u.group,'Faculty can publish only to their assigned section.',403);
  year=u.year;group=u.group
 }
 const publication={id:uid(),type:p.type,title:needed('title'),date:date(),dept,year,cohortOnly:u.role==='faculty',group,min:p.min?value(p.min,0,100):0};
 if(p.type==='Class schedule'){
  Object.assign(publication,{startTime:words(p.startTime),endTime:words(p.endTime),lecturer:words(d.users.find(person=>person.id===p.lecturer&&(person.role==="faculty"||person.roles?.includes("faculty")))?.name||p.lecturer),room:words(p.room)});
  checkClassSlot(d.pubs,publication);
  publication.body=publication.startTime+' – '+publication.endTime+' · '+publication.room+' · '+publication.lecturer;
 }else publication.body=needed('body',3000);
 d.pubs.unshift(publication);break}
 case 'readNotification':{
  if(p.all){for(const alert of d.alerts)if(alert.to===u.id)alert.read=true}
  else{const alert=d.alerts.find(x=>x.uid===p.uid&&x.to===u.id);requireThat(alert,'Notification unavailable.',404);alert.read=true}
  break}
 case 'profile':{u.email=words(p.email);requireThat(!u.email||/^\S+@\S+\.\S+$/.test(u.email),'Invalid email address.');u.notifications=p.notifications!==false;if(typeof p.emailNotifications==="boolean")u.emailNotifications=p.emailNotifications;break}
 case 'guardianContact':{
  allow('admin','office');
  const student=d.users.find(s=>s.role==='student'&&s.id===p.student);
  requireThat(student,'Choose a student.');
  const phone=needed('phone');requireThat(/^\+[1-9]\d{7,14}$/.test(phone),'Enter a valid international phone number.');
  student.phone=phone;student.guardianName=needed('guardianName');target=student.id;break}
 case 'accounts':{allow('admin','office');requireThat(Array.isArray(p.rows)&&p.rows.length>0&&p.rows.length<=100,'Import 1–100 accounts at once.');for(let row of p.rows){let id=words(row.id,40).toLowerCase(),role=row.role||'student';requireThat(/^[a-z0-9_-]{2,40}$/.test(id)&&!d.users.some(x=>x.id===id),'Invalid or duplicate college ID: '+id);requireThat(Object.hasOwn(catalog.roles,role)&&(u.role==='admin'||role==='student'),'Invalid role.',403);requireThat(words(row.name)&&words(row.dept)&&row.hash&&row.salt,'Complete every required account field.');if(row.guardian)requireThat(d.users.some(x=>x.id===row.guardian&&x.role==='guardian'),'Unknown guardian.');const email=words(row.email,254).toLowerCase();requireThat(email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Enter a valid registration email for '+id+'.');
 if(academicRoles.includes(role))row.dept=collegeDepartment(row.dept);
 if(row.phone)requireThat(/^\+[1-9]\d{7,14}$/.test(row.phone),'Enter a valid international guardian number.');
 d.users.push({id,role,...(role==='student'&&(row.academicYear||row.semester)?registeredTerm(row):{}),guardianName:words(row.guardianName),name:words(row.name),dept:words(row.dept),year:cohortYear(row.year),group:words(row.group),guardian:words(row.guardian),phone:words(row.phone),pinHash:row.pinHash||'',email,emailNotifications:true,hash:row.hash,salt:row.salt});if(role==='student')updateRegisterNumber(d,d.users.at(-1),row.registerNumber);notify(id,'Welcome to SEC CAMPUS. Your account is registered.',id,'welcome')}break}
 case 'formTemplate':{allow('manager','office','admin');const title=needed('title',80);requireThat(!Object.hasOwn(catalog.services,title)&&!Object.hasOwn(d.forms||{},title)&&!['__proto__','constructor','prototype'].includes(title),'Choose a unique form name.');const fields=[...new Set(needed('fields',1500).split('\n').map(s=>s.trim()).filter(Boolean))];requireThat(fields.length&&fields.length<=20&&fields.every(k=>k.length<=100&&!['__proto__','constructor','prototype'].includes(k)),'Use 1–20 distinct, short field labels.');let roles=needed('roles').split(',').map(s=>s.trim());requireThat(roles.length<=8&&roles.every(k=>Object.hasOwn(catalog.roles,k)&&!['student','guardian','chairman','director','special_officer'].includes(k)),'Use valid staff role IDs.');d.forms??={};d.forms[title]={fields,definition:['College forms','student',roles.map(k=>[catalog.roles[k]+' approval',k])]};break}
 case 'editAccount':{
  allow('office','admin');const s=d.users.find(x=>x.id===p.id);
  requireThat(s&&(s.role==='student'||u.role==='admin'),'Account unavailable.',403);
  requireThat(p.original===JSON.stringify(accountRecord(s)),'This account changed. Reopen it before saving.',409);
  const email=words(p.email,254).toLowerCase();requireThat((s.demo&&!email)||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Enter a valid registration email.');
  const dept=academicRoles.includes(s.role)?collegeDepartment(p.dept,s.dept):s.dept;
  if((s.roles||[s.role]).includes('faculty')&&canonicalDepartment(s.dept)!==dept){
   d.teaching=teaching(d).filter(t=>t.faculty!==s.id);
   for(const [key,id] of Object.entries(advisorAssignments(d)))if(id===s.id)delete d.advisors[key]
  }
  if(s.role==='student'){
   requireThat(!p.phone||/^\+[1-9]\d{7,14}$/.test(p.phone),'Enter a valid international guardian phone number.');
   requireThat(!p.guardian||d.users.some(g=>g.id===p.guardian&&g.role==='guardian'),'Unknown guardian account.');
   const term=registeredTerm(p);updateRegisterNumber(d,s,p.registerNumber);
   Object.assign(s,term,{year:cohortYear(p.year),group:words(p.group),phone:words(p.phone),guardianName:words(p.guardianName),guardian:words(p.guardian)})
  }
  Object.assign(s,{dept,name:needed('name'),email});target=s.id;break
 }
 case 'registerNumber':{
  allow('office','admin');const s=d.users.find(s=>s.role==='student'&&s.id===p.id);
  requireThat(s,'Choose a registered student.');updateRegisterNumber(d,s,needed('registerNumber',64));target=s.id;break
 }
 case 'registerTerm':{
  allow('office','admin');const owner=d.users.find(s=>s.id===p.id&&s.role==='student');
  requireThat(owner,'Choose a registered student.');Object.assign(owner,registeredTerm(p));target=owner.id;break
 }
 case 'assignCohort':{
  allow('admin');const account=d.users.find(s=>s.id===p.id&&[s.role,...(s.roles||[])].some(r=>['student','faculty','hod'].includes(r)));
  requireThat(account,'Choose an academic account.');
  const year=cohortYear(p.year);requireThat(year,'Choose a year.');
  account.dept=needed('dept');account.year=year;account.group=words(p.group);target=account.id;break}
 case 'assignRoles':{allow('admin');let account=d.users.find(x=>x.id===p.id);requireThat(account&&!account.demo,'Choose an imported account.');let roles=needed('roles').split(',').map(x=>x.trim());requireThat(roles.includes(account.role)&&roles.every(x=>Object.hasOwn(catalog.roles,x)),'Include the primary role and use valid role IDs.');account.roles=[...new Set(roles)];break}
 case 'route':{allow('admin');requireThat(catalog.services[p.service]&&!['Supervisor review','Hostel gate pass','Fee concession'].includes(p.service),'That service uses a fixed permission sequence.');let roles=needed('roles').split(',').map(x=>x.trim());requireThat(roles.length<=8&&roles.every(x=>Object.hasOwn(catalog.roles,x)&&!['student','guardian','chairman','director','special_officer'].includes(x)),'Enter valid staff role IDs.');d.routes[p.service]=roles.map(x=>[catalog.roles[x]+' review',x]);break}
 default:requireThat(false,'Unknown operation.');
 }
 d.audit.push({time:now(),by:u.id,action:p.action,target,note:words(p.note||p.title||p.subject)});return target
}
