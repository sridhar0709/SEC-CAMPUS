const root=document.querySelector('#app'),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let C,S,page='Overview',filter='',typeFilter='',busy=false,flash='',selected='',activeRequest='';
const day=()=>new Date().toISOString().slice(0,10);
const fmt=v=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(v);
const icon=(i)=>({Overview:'◧',Academics:'▤',Finance:'₹',Services:'▦',Directory:'▥',Reports:'▥',Accounts:'⚙',Profile:'◎',Inbox:'◫'}[i]||'·');
const brand='<div class="brand"><img src="/college-logo.png" alt="Shreenivasa Engineering College"><span>SEC CAMPUS</span></div>';
const pretty=s=>s.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,x=>x.toUpperCase());
const option=(v,label=v)=>'<option value="'+esc(v)+'">'+esc(label)+'</option>';
const btn=(label,act='',id='',cls='')=>'<button class="'+cls+'" data-act="'+act+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
const field=(label,name,type='text',extra='required')=>'<label>'+label+'<input type="'+type+'" name="'+name+'" '+extra+'></label>';
const select=(label,name,options)=>'<label>'+label+'<select required name="'+name+'">'+options+'</select></label>';
const area=(label,name)=>'<label class="wide">'+label+'<textarea required name="'+name+'" rows="3" maxlength="4000"></textarea></label>';
const form=(action,body,save='Save',hidden='',disabled=false)=>'<form data-form="'+action+'">'+hidden+'<div class="fields">'+body+'</div><div class="actions"><button class="primary"'+(disabled?' disabled':'')+'>'+save+'</button></div></form>';
const hidden=(k,v)=>'<input type="hidden" name="'+k+'" value="'+esc(v)+'">';
const badge=(t)=>'<span class="pill">'+esc(t)+'</span>';
const panel=(title,body)=>'<section class="panel"><h2>'+esc(title)+'</h2>'+body+'</section>';
const empty=t=>'<p class="empty">'+esc(t)+'</p>';
const table=(heads,rows)=>rows.length?'<div class="scroll"><table><thead><tr>'+heads.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((c,i)=>'<td data-label="'+esc(heads[i])+'">'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':empty('No records to show.');
const name=id=>S.students.find(s=>s.id===id)?.name||id;
const balance=()=>S.ledger.reduce((a,x)=>a+(['Charge','Reversal'].includes(x.type)?x.amount:-x.amount),0);
async function api(path,p){const res=await fetch('/api/'+path,p?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)}:{});const data=await res.json();if(!res.ok)throw new Error(data.error);return data}
async function start(){try{C=await api('catalog');try{S=await api('state')}catch{}render();openScannedPass()}catch(e){root.textContent='Unable to open SEC CAMPUS. '+e.message}}
function login(){return '<main class="login"><aside>'+brand+'<div class="loginart"><div class="arch"></div><div class="arch"></div><div class="arch"></div></div><div><p class="eyebrow">CAMPUS WORKSPACE</p><h1>'+esc(C.college.name)+'</h1></div></aside><section><p class="eyebrow">ACCOUNT ACCESS</p><h1>Sign in</h1>'+form('login',field('College ID','id','text','required autocomplete="username"')+field('Password','password','password','required autocomplete="current-password"'),'Sign in')+(C.demo.length?'<hr><h3>Explore a demo workspace</h3>'+form('demo',select('Demo account','id',C.demo.map(x=>option(x.id,C.roles[x.role]+' · '+x.name)).join('')),'Open demo workspace'):'')+'</section></main>'}
function advisingPanel(){
 const {classes,faculty}=S.advising;
 if(!['student','faculty','hod'].includes(S.user.role))return '';
 if(S.user.role==='student')return panel('My class advisor','<p>'+esc(classes[0]?.advisor||'Awaiting HOD assignment')+'</p><p>Student requests go to your class advisor, HOD and Principal before the service team.</p>');
 const summary=table(['Year','Section','Advisor','Students'],classes.map(c=>[esc(c.year),esc(c.group||'Unsectioned'),esc(c.advisor||'Unassigned'),esc(c.students.map(s=>s.name+' ('+s.id+')').join(', '))]));
 const assignment=S.user.role==='hod'&&classes.length&&faculty.length?form('assignAdvisor',select('Class','classKey',classes.map(c=>option(c.key,'Year '+c.year+' · '+(c.group||'Unsectioned'))).join(''))+select('Department faculty','faculty',faculty.map(f=>option(f.id,f.name+' · '+f.id)).join('')),'Assign class advisor'):'';
 return panel('Class advisors',summary+assignment)
}
function pages(){let role=S.user.role;return ['Overview',...(hasServices()?['Services']:[]),'Directory',...(['student','faculty','hod','principal'].includes(role)?['Academics']:[]),...(['student','accounts','manager'].includes(role)?['Finance']:[]),...(S.reports||['director','special_officer'].includes(role)?['Reports']:[]),...(['office','admin'].includes(role)?['Accounts']:[]),'Inbox','Profile']}
function render(){if(!S){const d=document.querySelector('dialog');d.close();d.replaceChildren();document.querySelector('#error').hidden=true;root.innerHTML=login();return}let u=S.user,nav=pages();if(!nav.includes(page))page='Overview';
 const primary=['Overview',...nav.filter(n=>['Academics','Services','Accounts','Reports','Finance'].includes(n)).sort((a,b)=>priority(a)-priority(b)).slice(0,2),'Inbox'];
 function priority(n){const list=['student','faculty','hod','principal'].includes(u.role)?['Academics','Services','Reports','Finance']:['Accounts','Reports','Services','Finance'];return list.indexOf(n)}
 const link=n=>'<button data-nav="'+n+'" '+(n===page?'aria-current="page"':'')+'><span class="navicon" aria-hidden="true">'+icon(n)+'</span>'+n+'</button>';
 root.innerHTML='<div class="workspace"><aside class="sidebar" id="workspace-sidebar">'+brand+'<nav aria-label="Workspace">'+nav.map(link).join('')+'</nav><div class="identity">'+btn(u.name,'nav','Profile')+btn('Sign out','logout')+'</div></aside><main class="workspace-main"><div class="mast"><button type="button" data-act="toggleSidebar" aria-label="Workspace menu" aria-controls="workspace-sidebar">☰</button>'+brand+'<span class="role-name">'+esc(C.roles[u.role])+'</span>'+btn('Inbox ('+S.unread+')','nav','Inbox')+'</div><div class="content" id="screen">'+(flash?'<div role="status" class="feedback">'+esc(flash)+'</div>':'')+({Overview:overview,Services:services,Directory:directory,Academics:academics,Finance:finance,Reports:reports,Accounts:accounts,Inbox:inbox,Profile:profile}[page])()+'</div></main><nav class="dock" aria-label="Quick navigation">'+primary.map(link).join('')+'<button data-act="appMenu"><span class="navicon" aria-hidden="true">☰</span>More</button></nav></div>'}
function heading(title,sub=''){return '<div class="heading"><div><p class="eyebrow">'+esc(C.roles[S.user.role])+' WORKSPACE</p><h1>'+esc(title)+'</h1>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div>'+btn('Refresh','refresh','','subtle')+'</div>'}
const timetableFilters={dept:'',year:'',section:''};
let weekDate=day();
const departmentName=value=>value==='AI & Data Science'?'Artificial Intelligence and Data Science':value;
function departments(){return [...new Set([...C.college.directory.filter(g=>g.source.endsWith('.pdf')).map(g=>g.team),...S.pubs.filter(x=>x.type==='Class schedule').map(x=>departmentName(x.dept)),departmentName(S.user.dept)].filter(Boolean))].sort()}
function timetableSelect(key,label,values){
 const items=[['','All '+label.toLowerCase()],...values.map(v=>[v,v])];
 return '<label>'+label+'<select data-timetable="'+key+'">'+items.map(([v,t])=>'<option value="'+esc(v)+'" '+(timetableFilters[key]===v?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>'
}
function principalTimetable(){
 const f=timetableFilters,all=S.pubs.filter(x=>x.type==='Class schedule');
 const departmental=all.filter(x=>!f.dept||departmentName(x.dept)===f.dept);
 const inYear=departmental.filter(x=>!f.year||(x.year||'Unspecified')===f.year);
 const visible=inYear.filter(x=>!f.section||!x.group||x.group===f.section).sort((a,b)=>a.date.localeCompare(b.date)||a.body.localeCompare(b.body));
 const controls=timetableSelect('dept','Departments',departments())+timetableSelect('year','Years',['1','2','3','4',...(departmental.some(x=>!x.year)?['Unspecified']:[])])+timetableSelect('section','Sections',[...new Set(inYear.map(x=>x.group).filter(Boolean))].sort());
 return panel('Weekly department timetable',controlsForWeek()+ '<div class="timetable-filters">'+controls+'</div>'+weekGrid(visible))
}
function offsetDay(date,delta){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+delta);return d.toISOString().slice(0,10)}
function monday(date){return offsetDay(date,-((new Date(date+'T12:00:00Z').getUTCDay()+6)%7))}
function controlsForWeek(){return '<div class="week-controls">'+btn('Previous week','week','-7')+'<label>Week containing<input id="weekDate" type="date" value="'+esc(weekDate)+'"></label>'+btn('Next week','week','7')+'</div>'}
function weekGrid(rows){
 const first=monday(weekDate),last=offsetDay(first,6);
 const inWeek=rows.filter(x=>x.date>=first&&x.date<=last);
 const n=inWeek.some(x=>x.date===last)?7:6;
 const days=Array.from({length:n},(_,i)=>offsetDay(first,i));
 return (inWeek.length?'':empty('No classes have been published for this selection.'))+'<div class="week-grid">'+days.map(date=>{
  const sessions=inWeek.filter(x=>x.date===date).sort((a,b)=>(a.startTime||a.body).localeCompare(b.startTime||b.body));
  const label=new Date(date+'T12:00:00Z').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
  return '<section><h3>'+esc(label)+'</h3>'+sessions.map(x=>'<article><div><strong>'+esc(x.title)+'</strong><p>'+esc(x.body)+'</p><small>'+esc(departmentName(x.dept))+' · Year '+esc(x.year||'unspecified')+' · '+esc(x.group||'All sections')+'</small></div></article>').join('')+(sessions.length?'':'<small>No classes</small>')+'</section>'
 }).join('')+'</div>'
}
function scheduleFields(){
 const dept=S.user.role==='office'?select('Teaching department','dept',departments().map(k=>option(k)).join('')):'';
 return '<div class="wide fields" id="scheduleFields" hidden>'+dept+select('Study year','year',['1','2','3','4'].map(y=>option(y,'Year '+y)).join(''))+field('Start time','startTime','time','')+field('End time','endTime','time','')+field('Room','room','text','')+field('Lecturer name or college ID','lecturer','text','')+'</div>'
}
function roleShortcuts(){
 const role=S.user.role,academic=['faculty','hod','student','principal'].includes(role);
 const quick=academic?[[role==='hod'?'Review class files':role==='student'?'My results':'Assessment results','academicTab',role==='hod'?'Class reviews':'Results'],[role==='faculty'?'Take attendance':'View attendance','academicTab','Attendance']]:
 pages().filter(n=>['Reports','Accounts','Services','Finance'].includes(n)).slice(0,3).map(n=>[n,'nav',n]);
 return quick.length?'<div class="shortcuts">'+quick.map(([title,a,id])=>btn(title+'  ›',a,id,'shortcut')).join('')+'</div>':''
}
function overview(){let queue=S.requests.filter(x=>x.canAct),open=S.requests.filter(x=>!x.closed),today=S.pubs.filter(x=>x.type==='Class schedule'&&x.date===day()),notices=S.pubs.filter(x=>x.type==='Notice');
 let cards=[['Open requests',open.length,'Services'],['Awaiting your action',queue.length,'Services'],['Campus notices',notices.length,'Directory']];
 return heading('Campus overview',new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'}))+'<div class="hero"><div><p class="eyebrow">YOUR DASHBOARD</p><h2>Welcome, '+esc(S.user.name)+'</h2><p>'+esc(S.user.role==='principal'?C.college.name:S.user.dept)+' · '+esc(C.roles[S.user.role])+'</p></div><div class="architecture" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div><div class="stats">'+cards.filter(([, ,dest])=>dest!=='Services'||hasServices()).map(([label,v,dest])=>'<button data-nav="'+dest+'"><span>'+label+'</span><strong>'+v+'</strong></button>').join('')+ '</div>'+roleShortcuts()+gateConsole()+'<div class="columns">'+(S.user.notifications!==false&&S.alerts.length?panel('Latest update',esc(S.alerts[0].message)+btn('Open inbox','nav','Inbox','subtle')):'')+(S.requests.length?panel('Service activity',requestList((queue.length?queue:S.requests).slice(-5).reverse())+btn('Open service desk','nav','Services','subtle')):'')+panel('Campus notices',pubList(notices.slice(0,3)))+'</div>'+(S.user.role==="principal"?principalTimetable():(['student','faculty','hod'].includes(S.user.role)?panel('Weekly class timetable',controlsForWeek()+weekGrid(S.pubs.filter(x=>x.type==='Class schedule'))):panel("Today’s classes",pubList(today))))}
function pubList(rows){return rows.length?rows.map(x=>'<article><div>'+badge(x.type)+'<h3>'+esc(x.title)+'</h3><p>'+esc(x.body)+'</p></div><small>'+esc(x.date)+'</small></article>').join(''):empty('No entries for this view.')}
function avatar(id,full,key){return key?'<img class="avatar" src="/photo/'+encodeURIComponent(id)+'?v='+encodeURIComponent(key)+'" alt="">':'<span class="avatar initials" aria-hidden="true">'+esc(String(full||id).trim().split(/\s+/).slice(0,2).map(w=>w[0]).join(''))+'</span>'}
function requestDates(r){
 const format=v=>{if(!v)return '';const dt=new Date(/Z$|[+-]\\d{2}:\\d{2}$/.test(v)?v:v.slice(0,10)+'T12:00:00+05:30');return Number.isNaN(dt.getTime())?'':dt.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})};
 const created=format(r.created||r.history?.[0]?.time),start=format(r.start),end=format(r.end);
 return '<p class="request-dates">'+esc([created&&'Submitted '+created,start&&'For '+start+(end&&end!==start?' – '+end:'')].filter(Boolean).join(' · '))+'</p>'
}
function requestList(rows){return rows.length?rows.map(r=>'<article class="request-row">'+avatar(r.owner,r.ownerName,r.ownerPhoto)+'<div><strong>'+esc(r.ownerName||r.owner)+'</strong> <small>'+esc(r.ownerRegister||r.owner)+'</small><br><small>'+esc(r.studentClass?classLabel(r.studentClass)+' · ':'')+esc(r.service)+'</small><h3>'+esc(r.title)+'</h3>'+requestDates(r)+badge(r.status)+'</div>'+btn('View','requestDetail',r.id,'subtle')+'</article>').join(''):empty('No requests in this queue.')}
function availableServices(){return Object.entries({...C.services,...Object.fromEntries(Object.entries(S.forms).map(([k,v])=>[k,v.definition]))}).filter(([k,v])=>v[1].split(' ').includes(S.user.role))}
function hasServices(){return S.requests.length>0||availableServices().length>0}
function services(){const defs=availableServices();return heading('Service desk')+gateConsole()+panel('Requests',searchBar('Search requests')+requestList(S.requests.filter(r=>matches(r.title,r.service,r.status,r.ownerName,r.owner,r.ownerRegister,r.studentClass?.group||'')).slice().reverse()))+(defs.length?panel('Start a request','<div class="tiles">'+defs.map(([k,v])=>'<button data-act="newRequest" data-id="'+esc(k)+'"><small>'+esc(v[0])+'</small><strong>'+esc(k)+'</strong></button>').join('')+'</div>'):'')}
function searchBar(label){return '<form class="search" data-form="search"><label>'+label+'<input name="query" value="'+esc(filter)+'" type="search"></label><button>Search</button></form>'}
const matches=(...strings)=>strings.join(' ').toLowerCase().includes(filter.toLowerCase());
function photoPrompt(){modal('Student photo required','<p>Add a clear photo of yourself so the staff reviewing your request can recognize you.</p>'+btn('Add profile photo','nav','Profile','primary'))}
function newRequest(service){if(S.user.role==='student'&&!S.user.photoKey){photoPrompt();return}let link=C.linked[service],items=S.pubs.filter(x=>x.type===link),timed=['Room booking','Hostel gate pass','Leave','On-duty permission'].includes(service);
 const student=S.user.role==='student',advisor=S.advising.classes[0]?.advisor;
 if(student&&!advisor){modal(service,empty('Your class is awaiting an advisor assignment from the HOD.'));return}
 const route=student?'<p>First reviewer: <strong>'+esc(advisor)+'</strong> · Class advisor → HOD → Principal</p><p>'+(service==='Hostel gate pass'?'The warden calls your guardian after Principal approval.':'Your class advisor calls your guardian during the first review.')+'</p>':'';
 modal(service,route+form('request',field('Subject','title')+(link?select(link,'item',items.map(x=>option(x.id,x.title)).join('')):'')+(timed?field('Starts','start','datetime-local')+field('Ends','end','datetime-local'):'')+area('Details','body')+(S.forms[service]?.fields||[]).map((k,i)=>field(esc(k),'custom'+i)).join('')+field('Supporting document (optional, 250 KB)','attachment','file','accept=".pdf,.png,.jpg,.jpeg"'),'Sign and submit request',hidden('service',service)))}
let cameraSession=0,cameraStream=null;
function stopGateCamera(){
 cameraSession++;
 if(cameraStream){for(const track of cameraStream.getTracks())track.stop();cameraStream=null}
}
async function scanGateCamera(){
 if(!window.BarcodeDetector||!navigator.mediaDevices?.getUserMedia){modal('Scan a hostel pass',empty('Use your phone camera to open the QR link, or enter the pass ID in the gate console.'));return}
 stopGateCamera();const session=cameraSession;
 modal('Scan a hostel pass','<video id="gateVideo" autoplay muted playsinline aria-label="Gate pass scanner"></video><p>Point the camera at the student’s QR code.</p>');
 document.querySelector('dialog').addEventListener('close',stopGateCamera,{once:true});
 try{
  const detector=new BarcodeDetector({formats:['qr_code']});
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  if(session!==cameraSession){stream.getTracks().forEach(t=>t.stop());return}
  cameraStream=stream;const video=document.querySelector('#gateVideo');video.srcObject=stream;await video.play();
  while(session===cameraSession){
   const found=await detector.detect(video);
   if(session!==cameraSession)return;
   if(found.length){stopGateCamera();S=await api('state');gateLookup(found[0].rawValue);return}
   await new Promise(done=>setTimeout(done,180))
  }
 }catch(error){if(session===cameraSession){stopGateCamera();modal('Scanner unavailable',empty('Use the phone camera or enter the pass ID. '+error.message))}else if(document.querySelector('dialog').open)problem(error)}
}
function gateConsole(){
 if(S.user.role!=='gate')return '';
 return panel('Scan a hostel pass',btn('Use camera','gateCamera','','subtle')+form('gateLookup',field('Pass ID or scanned QR link','pass'),'Verify pass')+'<p>Scan the student’s QR with a phone camera or a USB scanner. Confirm the student and movement before recording it.</p>')
}
function gateLookup(raw){
 let id=raw.trim();if(id.includes('://')){const url=new URL(id);if(url.origin!==location.origin)throw Error('This QR belongs to another site.');id=url.searchParams.get('gatePass')||''}
 const pass=S.requests.find(x=>x.id===id&&x.service==='Hostel gate pass');
 if(!pass||pass.closed||pass.steps[pass.index]?.[1]!=='gate')throw Error('No active approved pass found. Check the reference or return status.');
 detail(id)
}
function openScannedPass(){
 if(S&&new URL(location.href).searchParams.get('view')==='inbox'){history.replaceState(null,'',location.pathname);navigate('Inbox');return}
 if(S?.user.role!=='gate')return;const url=new URL(location.href),id=url.searchParams.get('gatePass');if(!id)return;
 url.searchParams.delete('gatePass');history.replaceState(null,'',url);try{gateLookup(id)}catch(e){problem(e)}
}
function manualCallPanel(r){
 const contact=r.callContact;
 if(!contact)return '';
 const number=contact.demo?'<p>Demo contact · simulate the call outcome below.</p>':contact.phone?'<p>'+esc(contact.name)+' · <a href="tel:'+esc(contact.phone)+'">'+esc(contact.phone)+'</a></p>':empty('Ask the academic office to add the registered guardian phone number.');
 const action=r.service==='Hostel gate pass'?'Continue to pass issuance':'Approve and forward to HOD';
 const fields=select('Guardian response','outcome',option('','Select response')+option('confirmed','Permission given · '+action)+option('declined','Permission declined · close request')+option('unanswered','No answer · retry later')+option('unverified','Identity unverified · retry later'))+'<label class="check"><input name="verified" type="checkbox">I verified the guardian’s identity</label><label class="wide">Call note (optional)<textarea name="note" maxlength="1000"></textarea></label>';
 const callForm=contact.phone||contact.demo?form('manualCall',fields,'Sign and record call outcome',hidden('id',r.id)+hidden('index',r.index)):'';
 return panel('Manual guardian call',number+callForm)+form('decision',area('Reason for returning this request','note'),'Return for changes',hidden('choice','return')+hidden('id',r.id)+hidden('index',r.index))
}
function letterLinks(r){
 if(r.status!=='Completed')return '';
 const url='/letters/'+encodeURIComponent(r.id)+'.pdf';
 return '<section class="panel"><h3>Service approval letter</h3><p>Includes the approval record and digital signature details.</p><a href="'+url+'" target="_blank" rel="noopener">Open PDF to print</a> · <a href="'+url+'?download" download>Download signed PDF</a></section>'
}
function detail(id){const r=S.requests.find(x=>x.id===id);if(!r)return;let history=r.history.map(h=>'<li><strong>'+esc(h.label)+'</strong><p>'+esc(h.note)+'</p><small>'+esc(h.by)+' · '+esc(new Date(h.time).toLocaleString())+'</small></li>').join('');
 const gateStage=r.service==='Hostel gate pass'&&!r.closed&&r.steps[r.index]?.[1]==='gate';
 const qr=gateStage&&(r.owner===S.user.id||S.user.role==='warden')?'<p><img width="180" height="180" src="/gate-qr/'+esc(id)+'" alt="Hostel gate pass QR"></p>':'';
 const movement=gateStage&&S.user.role==='gate'?form('gateMovement',select('Movement to record','movement',option('','Select movement')+option('checkout','Checkout')+option('return','Return')),'Sign and confirm movement',hidden('id',id)):'';
 const end=/Z$|[+-]\d{2}:\d{2}$/.test(r.end)?r.end:r.end+'+05:30';
 const timing=gateStage&&Date.now()>Date.parse(end)?badge(r.status==='Ready for checkout'?'Expired for checkout':'Return overdue'):'';
 modal(r.service,(r.ownerRole==='student'||r.studentClass?'<section class="request-person">'+avatar(r.owner,r.ownerName,r.ownerPhoto)+'<div><h3>'+esc(r.ownerName)+'</h3><p>Register number · '+esc(r.ownerRegister||r.owner)+'</p><p>'+esc(r.studentClass?classLabel(r.studentClass):'')+(r.ownerTerm?' · Semester '+esc(r.ownerTerm):'')+'</p></div></section>':'')+qr+timing+badge(r.status)+(r.studentClass?'<p>Approval route: '+r.steps.map(([label])=>esc(label)).join(' → ')+'</p>':'')+'<h2>'+esc(r.title)+'</h2><p>'+esc(r.body)+'</p>'+Object.entries(r.answers||{}).map(([k,v])=>'<p><strong>'+esc(k)+'</strong> · '+esc(v)+'</p>').join('')+'<p>'+esc(r.ownerName)+' · '+esc(r.resource)+'</p>'+(r.start?'<p>'+esc(r.start.replace('T',' '))+' — '+esc(r.end.replace('T',' '))+'</p>':'')+(r.file?'<a download="attachment" href="'+esc(r.file)+'">Download attachment</a>':'')+'<small>Reference '+esc(r.id)+'</small><ol>'+history+'</ol>'+((r.related||[]).length?'<h3>Possible related reports</h3>'+r.related.map(id=>btn('Review '+id.slice(0,8),'requestDetail',id)).join(''):'')+(manualCallPanel(r)||movement|| (r.canAct?form('decision',select('Decision','choice',option('approve',r.service==='Hostel gate pass'?({'Guardian permission':'Give permission','Warden approval':'Issue pass','Ready for checkout':'Record checkout','Awaiting return':'Record return'}[r.status]||'Approve and forward'):'Approve / complete step')+option('return','Return for changes')+option('decline','Decline'))+area('Decision note','note')+(r.service==='Fee concession'&&S.user.role==='accounts'?field('Concession amount (₹)','amount','number','min="0.01" step=".01"'):'') ,'Sign and record decision',hidden('id',id)+hidden('index',r.index)):''))+(r.owner===S.user.id&&r.status==='Returned for changes'?form('resubmit',area('Revised details','body'),'Sign and resubmit',hidden('id',id)):'')+letterLinks(r)+(r.status==='Completed'&&['Hall ticket','Bonafide certificate','No-dues clearance'].includes(r.service)?btn('Print document','printDoc',id):''))}
function collegeDirectory(){
 const groups=C.college.directory.map(group=>{
  const rows=group.members.filter(([person,role])=>matches(person,role,group.team));
  if(!rows.length)return '';
  return '<details '+(filter?'open':'')+'><summary>'+esc(group.team)+' ('+rows.length+')</summary>'+table(['Name','Role'],rows.map(row=>row.map(esc)))+'<a href="'+esc(group.source)+'" target="_blank" rel="noopener">Official college listing</a></details>';
 }).join('');
 return panel('College staff directory',searchBar('Search by staff name or department')+(groups||empty('No matching staff members.')));
}
function directory(){let types=Object.entries(C.publications).filter(([k,v])=>v.split(' ').includes(S.user.role));return heading('Campus directory',C.college.name)+collegeDirectory()+panel('Ask the notices',form('askNotice',field('Question about an official announcement','question'),'Find answer'))+(['office','admin','manager'].includes(S.user.role)?panel('Digitize a college form','<p>Upload a scan in the Windows edition, or enter the fields and approval order.</p>'+btn('Create service from form','newForm','','subtle')):'')+panel('Publications and resources',searchBar('Find a resource')+'<label>Category<select id="typeFilter">'+option('','All categories')+Object.keys(C.publications).map(k=>option(k)).join('')+'</select></label>'+pubList(S.pubs.filter(x=>(!typeFilter||x.type===typeFilter)&&matches(x.title,x.body,x.type))))+(types.length?panel('Publish a resource',form('publication',select('Category','type',types.map(([k])=>option(k)).join(''))+field('Title','title')+field('Effective date','date','date','required value="'+day()+'"')+scheduleFields()+field('Section (blank for department)','group','text','')+field('Minimum average for careers (%)','min','number','min="0" max="100"')+area('Information, time and location','body'),'Publish')):'')}
const studentSelect=()=>select('Student','student',S.students.map(s=>option(s.id,s.name+' · '+s.id)).join(''));
function topicGroups(){
 const keys=new Set([...S.marks.filter(m=>m.published),...S.attendance].map(x=>JSON.stringify([x.subject,x.topic])));
 return [...keys].sort()
}
function topicReview(key){
 const [subject,topic]=JSON.parse(key),matches=x=>x.subject===subject&&x.topic===topic;
 const marks=S.marks.filter(x=>x.published&&matches(x)),attendance=S.attendance.filter(matches);
 const percent=rows=>rows.length?Math.round(100*rows.reduce((n,x)=>n+(x.score||0),0)/rows.reduce((n,x)=>n+x.max,0))+'%':'Awaiting assessment';
 const followups=S.followups.filter(x=>matches(x));
 const comparison=followups.map(f=>{
  const ids=new Set(S.students.filter(s=>s.dept===f.dept&&s.group===f.group&&(!f.year||s.year===f.year)).map(s=>s.id));
  const cohort=marks.filter(m=>ids.has(m.student));
  const before=cohort.filter(m=>m.date<f.date),after=cohort.filter(m=>m.date>f.date);
  return [esc(f.date),esc(f.group),esc(f.note),percent(before),percent(after)]
 });
 modal(subject+' · '+topic,panel('Assessment evidence',table(['Date','Student','Assessment','Score'],marks.map(m=>[esc(m.date),esc(name(m.student)),esc(m.assessment),m.score===null?'Absent':m.score+' / '+m.max])))+panel('Session evidence',table(['Date','Student','Session','Attendance'],attendance.map(a=>[esc(a.date),esc(name(a.student)),esc(a.session),a.present?'Present':'Absent'])))+panel('Teaching follow-ups',table(['Taught on','Section','Action','Before','After'],comparison)+'<p>Percentages use published marks for the same section and topic, before and after the teaching date.</p>')+(S.user.role==='faculty'?form('followup',field('Teaching date','date','date','required max="'+day()+'" value="'+day()+'"')+area('What did you reteach or review?','note'),'Record follow-up',hidden('subject',subject)+hidden('topic',topic)):''))
}
function markStudentName(id){return S.rolls.flatMap(c=>c.students).find(s=>s.id===id)?.name||name(id)}
function subjectsFor(key){return S.teaching.filter(t=>t.classKey===key).map(t=>option(t.subject)).join('')}
function subjectField(key){return select('Assigned subject','subject',subjectsFor(key))}
function studentClassKey(id){return S.rolls.find(c=>c.students.some(s=>s.id===id))?.key}
function teachingPanel(){
 const label=key=>{const c=S.rolls.find(c=>c.key===key);return c?classLabel(c):'Former class'};
 return panel('Subject teaching assignments',form('teach',select('Class','classKey',S.rolls.map(c=>option(c.key,classLabel(c))).join(''))+
 select('Faculty member','faculty',S.advising.faculty.map(f=>option(f.id,f.name+' · '+f.id)).join(''))+field('Subject name','subject'),'Assign subject')+
 table(['Class','Subject','Faculty',''],S.teaching.map(t=>[esc(label(t.classKey)),esc(t.subject),esc(S.advising.faculty.find(f=>f.id===t.faculty)?.name||t.faculty),btn('Remove','unteach',t.id,'subtle')])))
}
function assessmentLabel(a){return a.startsWith('Cycle Test ')?a+' (Week '+a.slice(10)+')':a}
function scoreFields(m={}){
 return field('Topic (optional)','topic','text','value="'+esc(m.topic||'')+'"')+field('Assessment date','date','date','required value="'+esc(m.date||day())+'"')+
 field('Maximum marks','max','number','required min="1" max="1000" step=".01" value="'+esc(m.max??'')+'"')+field('Marks obtained','score','number','min="0" step=".01" value="'+esc(m.score??'')+'"')+
 '<label class="check"><input type="checkbox" name="absent" '+(m.score===null?'checked':'')+'>Absent</label>'
}
function markTermFields(student){
 const year=student?.academicYear,semester=student?.semester;
 return field('Registered academic year','academicYear','text','readonly value="'+esc(year||'')+'"')+
 field('Registered semester','semester','text','readonly value="'+esc(semester||'')+'"')+
 (year&&semester?'':'<p class="wide">The academic office must register this student’s term before marks can be submitted.</p>')
}

function openClassFile(key){
 const f=S.reviewFiles.find(f=>f.key===key);if(!f)return;
 const version=JSON.stringify(f.rows.map(r=>[r.id,r.revision]));
 const pending=f.rows.filter(r=>r.status==='Pending HOD review').length,returned=f.rows.filter(r=>r.status==='Returned').length;
 const fields=hidden('file',key)+hidden('version',version);
 modal('Class assessment review','<p>'+esc(f.dept+' · Year '+f.year+' / '+(f.group||'Unsectioned')+' · '+f.subject+' · '+f.assessment)+'</p>'+
 table(['Student','Marks','Status'],f.rows.map(r=>[esc(r.name||r.student),r.score===null?'Absent':esc(r.score+' / '+r.max),esc(r.status)]))+
 (returned?'<p>Awaiting revised marks from the class advisor.</p>':'')+
 (pending&&!returned?form('reviewClass','', 'Approve class and share percentage',fields+hidden('decision','approve')):'')+
 (returned<f.rows.length?form('reviewClass',area('Reason for returning the file','note'),'Return class file to advisor',fields+hidden('decision','return')):''))
}
function classPercentages(){
 return panel('Published class percentages',table(['Department / class','Term','Subject / assessment','Marks','Class average','Results / absent'],S.classResults.map(f=>[esc(f.dept+' · Year '+(f.year||'—')+' / '+(f.group||'Unsectioned')),esc(f.semester?f.academicYear+' · Sem '+f.semester:'Earlier record'),esc(f.subject+' · '+f.assessment),esc(f.earned+' / '+f.possible),esc(f.percent+'%'),esc(f.count+' / '+f.absent)]))+'<p>Class average = total marks earned ÷ total possible marks for reported results. Absences count as zero. Students without a reported result are excluded.</p>')
}
function classStudents(c){return c.students.map(s=>option(s.id,s.name+' · '+s.id)).join('')}
function markRegister(){
 const first=S.rolls[0];if(!first)return empty('Your HOD can assign subjects under Academics → Teaching.');
 return panel('Enter assessment marks',form('marks',select('Class','markClass',S.rolls.map(c=>option(c.key,classLabel(c))).join(''))+select('Assigned subject','subject',subjectsFor(first.key))+select('Student','student',classStudents(first))+
 '<div class="wide fields" data-mark-term aria-live="polite">'+markTermFields(first.students[0])+'</div>'+
 select('Assessment','assessment',option('','Choose assessment')+C.assessments.map(a=>option(a,assessmentLabel(a))).join(''))+scoreFields(),'Submit to HOD','',!first.students[0]?.semester))
}
let academicTab='',rollFilter='';
function academics(){
 const role=S.user.role,first=role==='hod'?'Class reviews':'Results';
 const tabs=[first,'Attendance','Insights',...(role==='hod'?['Teaching']:[])];
 const markTab=['Enter a mark','Import Excel'].includes(academicTab)&&role==='faculty';
 const current=markTab?first:tabs.includes(academicTab)?academicTab:first;
 const body=academicTab==='Import Excel'&&role==='faculty'?excelMarksPanel():current==='Attendance'?attendanceDesk():current==='Insights'?academicInsights():current==='Teaching'?teachingPanel()+advisingPanel():academicTab==='Enter a mark'?markRegister():resultBrowser();
 return heading('Academics')+'<nav class="academic-nav" aria-label="Academic sections">'+tabs.map(t=>'<button data-act="academicTab" data-id="'+t+'" '+(t===current?'aria-current="page"':'')+'>'+t+'</button>').join('')+'</nav>'+
 (markTab?btn('‹ Back to results','academicTab',first,'back-link'):'')+'<div class="academic-body">'+body+'</div>'
}
const rollKey=a=>JSON.stringify([a.rosterKey,a.date,a.subject.toLowerCase(),a.session]);
const classLabel=c=>c.dept+' · Year '+(c.year||'unassigned')+' / '+(c.group||'Unsectioned');
function attendanceDesk(){
 const role=S.user.role,classes=S.rolls||[],selected=classes.find(c=>c.key===rollFilter);
 const rows=S.attendance.filter(a=>(!selected||a.rosterKey===selected.key)&&dayMatches(a.date)&&classMatches(classes.find(c=>c.key===a.rosterKey)||S.user)),present=rows.filter(a=>a.present).length;
 const sessions=new Map();for(const r of rows){const key=rollKey(r);if(!sessions.has(key))sessions.set(key,[]);sessions.get(key).push(r)}
 const filter=role==='student'?'':'<label class="roll-filter">Class<select id="rollFilter">'+option('','All visible classes')+classes.map(c=>'<option value="'+esc(c.key)+'" '+(selected===c?'selected':'')+'>'+esc(classLabel(c))+'</option>').join('')+'</select></label>';
 const actions=role==='faculty'&&classes.length?btn('Take attendance','openRoll','','primary'):role==='student'&&C.services['Attendance correction']?btn('Request a correction','newRequest','Attendance correction','subtle'):'';
 const stats=[['Attendance',rows.length?Math.round(100*present/rows.length)+'%':'—'],['Present',present],['Absent',rows.length-present]];
 const history=[...sessions.entries()].sort((a,b)=>b[1][0].date.localeCompare(a[1][0].date)).map(([key,list])=>{
  const a=list[0],c=classes.find(c=>c.key===a.rosterKey),count=list.filter(r=>r.present).length;
  return '<article class="session-row"><div><small>'+esc(a.date)+' · '+esc(a.session)+'</small><h3>'+esc(a.subject)+'</h3>'+(c?'<small>'+esc(classLabel(c))+'</small>':'')+'</div><div>'+badge(role==='student'?(a.present?'Present':'Absent'):count+' / '+list.length+' present')+(role!=='student'?btn('View session','openRoll',key,'subtle'):'')+'</div></article>'
 }).join('');
 return '<section class="panel"><div class="section-title"><h2>'+({student:'My attendance',faculty:'Class attendance',hod:'Department attendance',principal:'Campus attendance'}[role])+'</h2>'+actions+'</div>'+browseTools(classes,true)+'<div class="roll-stats">'+stats.map(([label,val])=>'<div><small>'+label+'</small><strong>'+val+'</strong></div>').join('')+'</div></section>'+panel('Session history',history||empty('No attendance has been recorded for this selection.'))
}
function openRoll(key){
 const matches=key?S.attendance.filter(a=>rollKey(a)===key):[],first=matches[0];
 if(key&&!first)return;
 const classes=S.rolls,roster=first?classes.find(c=>c.key===first.rosterKey):classes.find(c=>classMatches(c))||classes[0];
 if(first&&(S.user.role!=='faculty'||!roster||matches.some(a=>!roster.students.some(s=>s.id===a.student)))){
  modal(first.subject,'<p>'+esc(first.date+' · '+first.session)+'</p>'+table(['Student','Attendance'],matches.map(a=>[esc(a.studentName),badge(a.present?'Present':'Absent')])));return
 }
 if(!roster)return;
 const fixed=first?' readonly':'';
 const info=(first?field('Subject','subject','text','readonly value="'+esc(first.subject)+'"'):subjectField(roster.key))+field('Date','date','date','required'+fixed+' max="'+day()+'" value="'+esc(first?.date||day())+'"')+
 field('Period','session','text','required'+fixed+' value="'+esc(first?.session||'Period 1')+'"')+field('Topic (optional)','topic','text','value="'+esc(first?.topic||'')+'"');
 const choose=first?hidden('classKey',roster.key)+'<p class="wide">'+esc(classLabel(roster))+'</p>':'<label class="wide">Class<select name="classKey" data-roll-class>'+classes.map(c=>'<option value="'+esc(c.key)+'" '+(c===roster?'selected':'')+'>'+esc(classLabel(c))+'</option>').join('')+'</select></label>';
 modal(first?'Review attendance':'Take attendance',form('attendance',choose+info+'<div class="wide"><button type="button" data-act="markRoster">Mark all present</button><div data-roster>'+rollInputs(roster,matches)+'</div></div>','Save attendance',hidden('revision',Math.max(0,...matches.map(r=>r.revision||1))))) 
}
function rollInputs(c,rows){
 return c.students.map(s=>{const old=rows.find(r=>r.student===s.id);return '<fieldset class="roll-person" data-roll-student="'+esc(s.id)+'"><legend>'+esc(s.name)+'</legend>'+['Present','Absent'].map(v=>'<label><input required type="radio" name="status-'+esc(s.id)+'" value="'+v+'" '+(old&&old.present===(v==='Present')?'checked':'')+'>'+v+'</label>').join('')+'</fieldset>'}).join('')
}
const browse={dept:'',year:'',group:'',date:'',folder:'',studentQuery:''};
const folderOf=a=>/^Cycle Test/i.test(a)?'Cycle tests':/^Assignment/i.test(a)?'Assignments':/continuous assessment|internal assessment|^IAT/i.test(a)?'IAT / continuous assessment':/model/i.test(a)?'Model exams':/semester/i.test(a)?'Semester results':'Earlier assessments';
function browseTools(classes,attendance=false){
 const choices=(key,title,list)=>'<label>'+title+'<select data-browse="'+key+'">'+option('','All')+[...new Set(list.filter(Boolean))].sort().map(v=>'<option value="'+esc(v)+'" '+(browse[key]===v?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
 const hierarchy=S.user.role==='student'?'':choices('dept','Department',classes.map(c=>c.dept))+choices('year','Year',classes.filter(c=>!browse.dept||c.dept===browse.dept).map(c=>c.year))+choices('group','Section',classes.filter(c=>(!browse.dept||c.dept===browse.dept)&&(!browse.year||c.year===browse.year)).map(c=>c.group));
 return '<div class="browse-tools">'+hierarchy+'<label>'+ (attendance?'Attendance date':'Assessment date')+'<input type="date" data-browse="date" value="'+esc(browse.date)+'"></label>'+btn('Clear filters','clearBrowse','','subtle')+'</div>'
}
function classMatches(c){return (!browse.dept||browse.dept===c?.dept)&&(!browse.year||browse.year===c?.year)&&(!browse.group||browse.group===c?.group)}
const dayMatches=d=>!browse.date||browse.date===d;
function markClass(m){return m.resultClass||S.rolls.find(c=>c.students.some(s=>s.id===m.student))||S.user}
function resultBrowser(){
 const hod=S.user.role==='hod';
 const term=browse.studentQuery.trim().toLowerCase();
 const number=id=>(S.user.id===id?S.user.registerNumber:S.rolls.flatMap(c=>c.students).find(s=>s.id===id)?.registerNumber)||id;
 const found=(id,n)=>[n||markStudentName(id),number(id),id].some(v=>String(v||'').toLowerCase().includes(term));
 const items=hod?S.reviewFiles.filter(f=>classMatches(f)&&f.rows.some(r=>dayMatches(r.date)&&found(r.student,r.name))):S.marks.filter(m=>found(m.student)&&classMatches(markClass(m))&&dayMatches((m.proposed||m).date));
 const counts=new Map();for(const m of items){const group=folderOf(m.assessment);counts.set(group,(counts.get(group)||0)+1)}
 const tools=browseTools([...S.rolls,...(hod?S.reviewFiles:S.marks.map(markClass))])+form('studentResultSearch',field('Find student by name or register number','query','search','value="'+esc(browse.studentQuery)+'" autocomplete="off"'),'Search');
 const entry=S.user.role==='faculty'&&S.rolls.length?'<div class="actions register-actions">'+btn('Import Excel roster','academicExcel')+btn('Enter a mark','academicMark')+'</div>':'';
 if(!browse.folder)return tools+entry+(S.user.role==='faculty'&&!S.rolls.length?empty('Your HOD has not assigned a class and subject yet.'):'')+panel('Assessment folders',counts.size?'<div class="folder-grid">'+[...counts].map(([k,n])=>btn(k+' · '+n,'folder',k,'folder')).join('')+'</div>':empty('No results match these filters.'));
 return tools+btn('‹ Assessment folders','folder','','back-link')+panel(browse.folder,hod?table(['Class','Subject','Assessment','Review'],items.filter(m=>folderOf(m.assessment)===browse.folder).map(f=>[esc(classLabel(f)),esc(f.subject),esc(f.assessment),btn('Open full class file','classFile',f.key)])):
 table(['Student','Subject','Assessment','Date','Marks','Status'],items.filter(m=>folderOf(m.assessment)===browse.folder).sort((a,b)=>b.date.localeCompare(a.date)).map(m=>{
 const x=m.proposed||m;return [esc(markStudentName(m.student))+'<br><small>'+esc(number(m.student))+'</small>',esc(m.subject),esc(m.assessment),esc(x.date),x.score===null?'Absent':esc(x.score+' / '+x.max),S.user.role==='faculty'&&m.reviewStatus==='Returned'?esc(m.reviewNote)+' '+btn('Revise','reviseMark',m.id):badge(m.reviewStatus||(m.published?'Published':'Pending review'))]})))
}
function leadershipInsights(){
 const rows=S.leadershipChart.filter(f=>classMatches(f)&&dayMatches(f.date)),groups=new Map();
 for(const r of rows){const k=classLabel(r);const g=groups.get(k)||{earned:0,possible:0,count:0};for(const v of ['earned','possible','count'])g[v]+=r[v];groups.set(k,g)}
 return browseTools(S.leadershipChart)+panel('Class performance',groups.size?[...groups].map(([k,g])=>{const pct=Math.round(1000*g.earned/g.possible)/10;return '<div class="graph-row"><strong>'+esc(k)+'</strong><span>'+pct+'% · '+g.count+' results</span><meter min="0" max="100" value="'+pct+'">'+pct+'%</meter></div>'}).join('')+'<p>Percentage of possible marks earned in published results. An absence counts as zero.</p>':empty('No published results match these filters.'))
}
function academicInsights(){
 if(['principal','director','special_officer','chairman'].includes(S.user.role))return leadershipInsights();
 return panel('Progress by topic',table(['Topic','Attendance','Average mark'],S.insights.map(x=>[esc(x.topic),x.rate==null?'No sessions':x.rate+'%',x.score==null?'No marks':x.score+'%'])))+
 panel('Estimated next score',table(['Student','Subject','Estimate'],S.forecast.map(x=>[esc(markStudentName(x.student)),esc(x.subject),x.prediction===null?'More results needed':x.prediction+'%']))+'<p>These estimates use past marks and attendance.</p>')+
 panel('How close were the estimates?',S.evaluation.length?S.evaluation.map(x=>'<p><strong>'+esc(x.subject)+'</strong> · Across '+x.count+' past estimates, the predicted score differed from the actual score by '+x.modelMAE.toFixed(1)+' percentage points on average.</p>').join(''):empty('More completed assessments are needed to check the estimates.'))+
 (S.user.role==='faculty'||S.user.role==='hod'?panel('Explore a topic',topicGroups().map(k=>btn(JSON.parse(k).join(' · '),'topicReview',k,'subtle')).join(' ')):'')
}
function finance(){return heading('Fees and accounts')+(S.user.role==='manager'?panel('Review a payment reversal',form('reverse',field('Original payment reference','ref')+area('Reversal reason','note'),'Approve reversal')):panel('Account ledger','<p class="big">'+fmt(balance())+'</p><p>Outstanding balance across visible records</p>'+table(['Date','Student','Entry','Amount','Reference',''],S.ledger.slice().reverse().map(x=>[esc(x.date),esc(name(x.student)),esc(x.type+' · '+x.title),fmt(x.amount),esc(x.ref),x.type==='Payment'?btn('Receipt','receipt',x.id,'subtle'):''])))+(S.user.role==='accounts'?panel('Record a transaction',form('finance',studentSelect()+select('Entry type','type',option('Payment')+option('Charge'))+field('Description','title')+field('Amount (₹)','amount','number','required min=".01" step=".01"')+field('Unique payment or charge reference','ref'),'Record transaction')):''))}
function reports(){if(['director','special_officer','chairman','principal'].includes(S.user.role))return heading('Leadership reports')+leadershipInsights()+(S.reports?'<details class="panel"><summary>Department reports</summary>'+departmentReports()+'</details>':'');return departmentReports()}
function departmentReports(){if(!S.reports)return heading('Class results')+classPercentages();return heading('Management reports')+(['principal','hod','chairman'].includes(S.user.role)?classPercentages():'')+panel('Department performance',btn('Download CSV','export','','subtle')+table(['Department','Students','Attendance','Marks','Fees collected','Open','Closed','Mean turnaround'],S.reports.map(x=>[esc(x.department),x.students,(x.attendance??'—')+'%',(x.marks??'—')+'%',fmt(x.collected),x.open,x.closed,x.averageHours===null?'—':x.averageHours+' h'])))+audit()}
function audit(){return S.audit.length?panel('Audit history',table(['When','Account','Operation','Reference / note'],S.audit.map(x=>[esc(new Date(x.time).toLocaleString()),esc(x.by),esc(pretty(x.action)),esc(x.note||x.target)]))):''}
function mailAdmin(){
 const m=S.mailAdmin;if(!m)return '';
 const lookup=['Provider accepted','Delivery delayed','Provider rejected'];
 return panel('Email delivery','<p>'+esc(m.configured?'Email sender configured.':'Awaiting sender setup. New emails are queued.')+'</p>'+btn('Process due emails','processMail','','subtle')+table(['Account','Notification','Status','Action'],m.queue.map(x=>[esc(x.owner),esc(x.kind),esc(x.status),lookup.includes(x.status)?btn(x.status==='Provider rejected'?'Retry':'Check delivery','mailStatus',x.id,'subtle'):''])))
}
function recordFields(role,row={}){
 const text=(label,key,required=false,type='text')=>field(label,key,type,(required?'required ':'')+'value="'+esc(row[key]||'')+'"');
 const choice=(label,key,options,value)=>'<label>'+label+'<select required name="'+key+'">'+option('','Choose '+label.toLowerCase())+options.map(v=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
 const academic=['student','faculty','hod'].includes(role),dept=departmentName(row.dept||'');
 const departments=C.college.directory.filter(g=>g.source.endsWith('.pdf')).map(g=>g.team);
 if(dept&&!departments.includes(dept))departments.push(dept);
 let fields=academic?'<h3 class="wide account-section">'+(role==='student'?'Academic details':'Department assignment')+'</h3>'+choice('Department','dept',departments,dept):hidden('dept',row.dept||C.roles[role]);
 if(role==='student')fields+=text('Register number (if different from college ID)','registerNumber')+choice('Study year','year',['2','3','4'],row.year)+text('Section','group')+
 field('Academic year starting in','academicYear','number','required min="2000" max="2099" value="'+esc(row.academicYear||'')+'"')+choice('Semester','semester',['1','2','3','4','5','6','7','8'],row.semester)+
 '<h3 class="wide account-section">Guardian contact</h3>'+text('Guardian name','guardianName')+text('Guardian phone (international)','phone',false,'tel')+text('Guardian account ID (if registered)','guardian');
 return fields
}
function accounts(){
 const admin=S.user.role==='admin',roles=Object.entries(C.roles).filter(([k])=>admin||k==='student').sort(([a],[b])=>Number(b==='student')-Number(a==='student'));
 const create=panel('Create account',form('newAccount',select('Account role','role',roles.map(([k,v])=>option(k,v)).join(''))+field('College ID','id')+field('Full name','name')+field('Registration email','email','email')+
 '<div class="wide fields" data-role-fields>'+recordFields('student')+'</div>'+field('Initial password','password','password','required minlength="12" autocomplete="new-password"'),'Create account'));
 const records=admin?S.users:S.students;
 const manage=panel('Edit an account',form('openRecord',select('Registered account','record',option('','Choose account')+records.map(s=>option(s.id,s.name+' · '+s.id+' · '+C.roles[s.role])).join('')),'Open details'));
 return heading('Accounts and onboarding')+create+manage+mailAdmin()+panel('Import student records','<p>Use the template in Excel and export as CSV. Review the rows before importing.</p>'+btn('Download CSV template','template','','subtle')+form('import',field('Student CSV','upload','file','required accept=".csv"'),'Preview records'))+(admin?panel('Service approval settings',form('route',select('Service','service',Object.keys(C.services).filter(k=>!['Supervisor review','Hostel gate pass','Fee concession'].includes(k)).map(k=>option(k)).join(''))+field('Staff role IDs, in approval order','roles')+'<p class="wide">'+esc(Object.keys(C.roles).join(', '))+'</p>','Save approval order'))+panel('Assign additional roles',form('assignRoles',field('College ID','id')+field('Assigned roles, comma-separated','roles'),'Save roles'))+panel('Account directory',table(['ID','Name','Role','Section'],S.users.map(x=>[esc(x.id),esc(x.name),esc(C.roles[x.role]),esc(x.group)])))+audit():'')}
function inbox(){
 const rows=S.alerts.map(x=>'<article><div>'+badge(x.read?'Read':'Unread')+'<h3>'+esc(x.message)+'</h3><small>'+esc(new Date(x.time).toLocaleString())+' · '+esc(x.emailStatus)+'</small></div>'+btn('Open','alert',x.uid,'subtle')+'</article>').join('');
 return heading('Inbox')+panel('Updates',(S.unread?btn('Mark all as read','readAll','','subtle'):'')+(rows||empty('You are up to date.')))
}
async function portraitData(file){
 if(file.size>8*1024*1024)throw Error('Choose a photo under 8 MB.');
 const img=await createImageBitmap(file),canvas=document.createElement('canvas');canvas.width=canvas.height=192;
 const side=Math.min(img.width,img.height),ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,192,192);ctx.drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,192,192);img.close();
 return canvas.toDataURL('image/jpeg',.8).split(',')[1]
}
function profile(){return heading('My profile')+((S.user.roles||[]).length>1?panel('Switch workspace',form('switch',select('Assigned role','role',S.user.roles.map(k=>option(k,C.roles[k])).join('')),'Switch role')):'')+panel(S.user.name,avatar(S.user.id,S.user.name,S.user.photoKey)+table(['College ID','Role','Department','Year','Section'],[[esc(S.user.id),esc(C.roles[S.user.role]),esc(S.user.dept),esc(S.user.year||'Unassigned'),esc(S.user.group||'Unsectioned')]])+(S.user.role==='student'?table(['Register number','Academic year starting in','Semester'],[[esc(S.user.registerNumber||S.user.id),esc(S.user.academicYear||'Unregistered'),esc(S.user.semester||'Unregistered')]]):'')+form('profile',field(S.user.role==='student'?'Student profile photo (required for requests)':'Profile photo','portrait','file',(S.user.role==='student'&&!S.user.photoKey?'required ':'')+'accept="image/jpeg,image/png,image/webp"')+field('Contact email','email','email','value="'+esc(S.user.email)+'"')+'<label class="check"><input name="notifications" type="checkbox" '+(S.user.notifications===false?'':'checked')+'>Show new activity on overview</label><label class="check"><input name="emailNotifications" type="checkbox" '+(S.user.emailNotifications===false?'':'checked')+'>Email me about campus activity</label>','Save profile'))}
function modal(title,html){let el=document.querySelector('dialog');el.innerHTML='<div class="dialogHead"><h2>'+esc(title)+'</h2>'+btn('Close','close','','subtle')+'</div>'+html+'<p class="error" role="alert"></p>';if(!el.open)el.showModal()}
function navigate(v){document.querySelector('dialog')?.close();Object.keys(browse).forEach(k=>browse[k]='');academicTab='';rollFilter='';if(v==='Overview')Object.assign(timetableFilters,{dept:'',year:'',section:''});page=v;filter='';typeFilter='';flash='';render();window.scrollTo(0,0)}
function download(file,content,type='text/csv'){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
const csvCell=x=>'"'+String(x??'').replace(/^([=+@-])/,"'$1").replaceAll('"','""')+'"';
function parseCSV(text){let rows=[],row=[],cell='',quoted=false;for(let i=0;i<text.length;i++){let c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}else if(c===','&&!quoted){row.push(cell);cell=''}else if(c==='\n'&&!quoted){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell=''}else cell+=c}if(quoted)throw Error('Unclosed quote in CSV.');row.push(cell.replace(/\r$/,''));rows.push(row);let head=rows.shift().map(x=>x.trim().replace(/^\uFEFF/,''));for(const k of ['id','name','email','dept','group','password'])if(!head.includes(k))throw Error('Missing CSV column: '+k);return rows.filter(r=>r.some(v=>v.trim())).map(r=>Object.fromEntries(head.map((k,i)=>[k,r[i]?.trim()||''])))}
let pendingRows=[],pendingMarks=null;
let excelLoading;
function excelLibrary(){
 if(!excelLoading)excelLoading=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='/excel.js';
  script.onload=()=>resolve(window.ExcelJS);script.onerror=()=>{excelLoading=null;reject(Error('Could not load Excel support. Try again.'))};document.head.append(script)
 });
 return excelLoading
}
const markHeaders=['College ID','Student name','Academic year','Semester','Score or AB'];
function excelMarksPanel(){
 const classes=S.rolls.map(c=>option(c.key,'Year '+c.year+' / '+(c.group||'Unsectioned'))).join('');
 return panel('Class marks from Excel',form('previewExcel',select('Assigned class','classKey',classes)+
 '<div><button type="button" data-act="excelTemplate">Download class roster (.xlsx)</button></div>'+
 '<p class="wide">Enter each score in the last column, or AB for absent. Leave a score blank to skip that student.</p>'+
 subjectField(S.rolls[0]?.key)+select('Assessment','assessment',option('','Choose assessment')+C.assessments.map(a=>option(a,assessmentLabel(a))).join(''))+
 field('Assessment date','date','date','required value="'+day()+'"')+field('Maximum marks','max','number','required min="1" max="1000" step=".01"')+
 field('Topic (optional)','topic','text','')+field('Completed roster','upload','file','required accept=".xlsx"')+'<p class="wide" tabindex="-1" data-preview-status role="status"></p>','Preview class marks'))
}
async function downloadExcelRoster(key){
 const cohort=S.rolls.find(c=>c.key===key),Excel=await excelLibrary(),book=new Excel.Workbook();
 const sheet=book.addWorksheet('Class marks',{views:[{state:'frozen',ySplit:1}]});
 sheet.columns=markHeaders.map((header,i)=>({header,width:[23,34,20,14,19][i]}));
 const header=sheet.getRow(1);header.height=24;header.font={bold:true,color:{argb:'FFFFFFFF'}};header.eachCell(c=>c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF142968'}});
 for(const s of cohort.students){const row=sheet.addRow([s.id,s.name,s.academicYear||'',s.semester||'','']);row.getCell(1).numFmt='@';row.getCell(5).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFE8F3FF'}}}
 download('SEC CAMPUS-Year-'+cohort.year+'-'+(cohort.group||'class')+'.xlsx',await book.xlsx.writeBuffer(),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
}
function extractMarks(book){
 const sheet=book.getWorksheet('Class marks');if(!sheet||!markHeaders.every((h,i)=>sheet.getCell(1,i+1).value===h))throw Error('Use the SEC CAMPUS class roster with its original headers.');
 if(sheet.rowCount>2001)throw Error('Use a roster with at most 2,000 students.');
 const rows=[];
 sheet.eachRow((row,line)=>{
  if(line===1)return;
  const val=row.getCell(5).value;if(val==null||typeof val==='string'&&!val.trim())return;
  const absent=typeof val==='string'&&val.trim().toUpperCase()==='AB';
  if(!absent&&typeof val!=='number'&&!(typeof val==='string'&&/^\d+(\.\d+)?$/.test(val.trim())))throw Error('Row '+line+' needs a numeric score or AB.');
  const [student,name,academicYear,semester]=[1,2,3,4].map(i=>String(row.getCell(i).value??'').trim());
  rows.push({line,student,name,academicYear,semester,score:absent?null:Number(val),absent})
 });return rows
}
async function previewExcelMarks(p){
 pendingMarks=null;
 if(!/\.xlsx$/i.test(p.upload.name)||p.upload.size>2*1024*1024)throw Error('Choose an .xlsx roster under 2 MB.');
 const Excel=await excelLibrary(),book=new Excel.Workbook();
 try{await book.xlsx.load(await p.upload.arrayBuffer())}catch{throw Error('Could not read the Excel workbook. Open it in Excel and save it as .xlsx.')}
 const {upload,...settings}=p,rows=extractMarks(book);
 if(!rows.length)throw Error('The roster has no scores. Enter a score or AB in the last column, save the workbook, then select it again.');
 await api('preview-marks',{...settings,rows});
 pendingMarks={...settings,rows};
 modal('Review class marks','<p>'+esc(p.subject)+' · '+esc(p.assessment)+' · '+esc(p.date)+'</p>'+
 table(['Excel row','Student','Semester','Marks'],rows.map(r=>[r.line,esc(r.name+' · '+r.student),esc(r.semester),r.absent?'Absent':esc(r.score+' / '+p.max)]))+
 btn('Submit '+rows.length+' results to HOD','commitExcel','','primary'))
}
async function save(p){S=await api('action',{...p,key:crypto.randomUUID()});document.querySelector('dialog').close();flash=p.action==='accounts'?'Registration complete. Welcome notifications were added to the new accounts’ inboxes and queued for email.':'Changes saved.';render()}
function problem(e){let d=document.querySelector('dialog');if(d.open){d.querySelector('.error').textContent=e.message}else{let el=document.querySelector('#error');el.textContent=e.message;el.hidden=false}}
document.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;let f=e.target,fd=new FormData(f),p=Object.fromEntries(fd),action=f.dataset.form;document.querySelector('#error').hidden=true;
 try{if(action==='login'||action==='demo'){await api('login',{id:p.id,password:action==='demo'?'OneCampus-Demo':p.password});S=await api('state');navigate('Overview');openScannedPass()}
 else if(action==='gateLookup'){S=await api('state');gateLookup(p.pass)}
 else if(action==='askNotice'){const tokens=p.question.toLowerCase().match(/[a-z0-9]{3,}/g)?.filter(x=>!['what','when','where','the','are','how','for','and','does','can','from','about'].includes(x))||[];const found=S.pubs.filter(x=>x.type==='Notice').map(n=>({n,score:tokens.filter(t=>(n.title+' '+n.body).toLowerCase().includes(t)).length})).filter(x=>x.score).sort((a,b)=>b.score-a.score||b.n.date.localeCompare(a.n.date));modal('Official notice answer',found.length?pubList([found[0].n]):empty('No matching official notice. Try a subject or deadline keyword.'))}
 else if(action==='resubmit'&&S.user.role==='student'&&!S.user.photoKey){photoPrompt()}
 else if(action==='openRecord'){
  const row=await api('account-record/'+encodeURIComponent(p.record));
  modal('Edit '+C.roles[row.role]+' account',form('editAccount','<p class="wide">'+esc(row.id)+' · '+esc(C.roles[row.role])+'</p>'+field('Full name','name','text','required value="'+esc(row.name)+'"')+
  field('Registration email','email','email','value="'+esc(row.email)+'"')+recordFields(row.role,row),'Save account details',hidden('id',row.id)+hidden('original',JSON.stringify(row))))
 }
 else if(action==='studentResultSearch'){browse.studentQuery=p.query;render()}
 else if(action==='previewExcel'){
  const button=f.querySelector('button.primary'),status=f.querySelector('[data-preview-status]');
  status.textContent='Reading the workbook and checking the marks…';button.disabled=true;
  try{await previewExcelMarks(p);status.textContent='Preview ready. Review the class marks before submitting.'}
  catch(error){status.textContent=error.message||'Preview failed. Please try again.';status.focus()}
  finally{button.disabled=false}
 }
 else if(action==='scan'){if(p.scan.size>250000)throw Error('Choose an image under 250 KB.');const image=await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(p.scan)});let result=await api('scan',{image});document.querySelector('dialog textarea[name=fields]').value=result.text.split(/\r?\n/).map(x=>x.trim().replace(/[:_]+$/,'')).filter(Boolean).slice(0,20).join('\n')}
 else if(action==='switch'){await api('switch',{role:p.role});S=await api('state');navigate('Overview')}else if(action==='search'){filter=p.query;render()}else if(action==='import'){pendingRows=parseCSV(await p.upload.text());modal('Review import',table(['College ID','Name','Email','Department','Year','Section'],pendingRows.map(r=>[esc(r.id),esc(r.name),esc(r.email),esc(r.dept),esc(r.year||'Unassigned'),esc(r.group)]))+btn('Import '+pendingRows.length+' accounts','commitImport','','primary'))}
 else{p.action=action;if(action==='request'&&S.forms[p.service])p.answers=Object.fromEntries(S.forms[p.service].fields.map((k,i)=>[k,p['custom'+i]]));if(action==='request'&&p.attachment.size){if(p.attachment.size>250000)throw Error('Maximum attachment size is 250 KB.');p.file=await new Promise((ok,no)=>{let reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(p.attachment)})}delete p.attachment;
 if(action==='newAccount')p={action:'accounts',rows:[p]};if(['decision','manualCall'].includes(action))p.index=Number(p.index);if(action==='manualCall')p.verified=fd.has('verified');if(action==='attendance'){p.rows=Array.from(f.querySelectorAll('[data-roll-student]'),el=>({student:el.dataset.rollStudent,status:el.querySelector(':checked')?.value}));}if(action==='profile'){if(p.portrait?.size)p.photo=await portraitData(p.portrait);delete p.portrait;p.notifications=fd.has('notifications');p.emailNotifications=fd.has('emailNotifications')}await save(p)}
 }catch(err){problem(err)}finally{busy=false}})
document.addEventListener('change',e=>{if(e.target.matches('form[data-form=newAccount] select[name=role]')){e.target.form.querySelector('[data-role-fields]').innerHTML=recordFields(e.target.value);return}if(e.target.dataset.browse){const k=e.target.dataset.browse;browse[k]=e.target.value;if(k==='dept')browse.year='';if(k==='dept'||k==='year')browse.group='';render();return}if(e.target.name==='markClass'){const c=S.rolls.find(c=>c.key===e.target.value),f=e.target.form;f.elements.subject.innerHTML=subjectsFor(c.key);f.elements.student.innerHTML=classStudents(c);f.elements.student.dispatchEvent(new Event('change',{bubbles:true}));return}if(e.target.matches('form[data-form=previewExcel] [name=classKey]'))e.target.form.elements.subject.innerHTML=subjectsFor(e.target.value);if(e.target.matches('[data-roll-class]')){e.target.form.elements.subject.innerHTML=subjectsFor(e.target.value);e.target.form.querySelector('[data-roster]').innerHTML=rollInputs(S.rolls.find(c=>c.key===e.target.value),[]);return}if(e.target.id==='rollFilter'){rollFilter=e.target.value;render();document.getElementById('rollFilter')?.focus();return}
 if(e.target.matches('form[data-form="marks"] select[name="student"]')){
  const student=S.rolls.flatMap(c=>c.students).find(s=>s.id===e.target.value);
  e.target.form.querySelector('[data-mark-term]').innerHTML=markTermFields(student);
  e.target.form.querySelector('button.primary').disabled=!(student?.academicYear&&student?.semester)
 }
 if(e.target.matches('form[data-form="publication"] [name="type"]')){const scheduled=e.target.value==='Class schedule';document.querySelector('#scheduleFields').hidden=!scheduled;
  for(const field of document.querySelectorAll('#scheduleFields input'))field.required=scheduled;
  const details=e.target.form.elements.body;details.required=!scheduled;details.closest('label').hidden=scheduled}
 if(e.target.id==='weekDate'&&e.target.value){weekDate=e.target.value;render();return}
 const key=e.target.dataset.timetable;
 if(key){timetableFilters[key]=e.target.value;if(key==='dept')timetableFilters.year='';if(key!=='section')timetableFilters.section='';render();document.querySelector('[data-timetable="'+key+'"]').focus();return}
 if(e.target.id==='typeFilter'){typeFilter=e.target.value;render();document.querySelector('#typeFilter').value=typeFilter}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-nav],[data-act]');if(!b||busy)return;e.preventDefault();let a=b.dataset.act,id=b.dataset.id;if(b.dataset.nav||a==='nav')return navigate(b.dataset.nav||id);
 busy=true;try{switch(a){case 'gateCamera':void scanGateCamera().catch(problem);break;case 'week':weekDate=offsetDay(weekDate,Number(id));render();break;case 'topicReview':topicReview(id);break;case 'newForm':modal('Create a college service',form('scan',field('Paper form image','scan','file','required accept="image/png,image/jpeg"'),'Extract text')+'<hr>'+form('formTemplate',field('Service name','title')+area('Field labels, one per line','fields')+field('Approvers in order (e.g. office,principal)','roles'),'Publish service'));break;
 case 'folder':browse.folder=id;render();break;case 'clearBrowse':Object.keys(browse).forEach(k=>browse[k]='');render();break;case 'toggleSidebar':if(matchMedia('(max-width:760px)').matches){modal('Workspace navigation',pages().map(n=>btn(n,'nav',n,'menu-item')).join('')+btn('Sign out','logout','','menu-item'))}else{document.body.classList.toggle('nav-collapsed');b.setAttribute('aria-expanded',String(!document.body.classList.contains('nav-collapsed')))}break;case 'appMenu':modal('Workspace',pages().map(n=>btn(n,'nav',n,'menu-item')).join('')+btn('Sign out','logout','','menu-item'));break;case 'academicTab':if(page!=='Academics')navigate('Academics');academicTab=id;render();break;case 'academicExcel':academicTab='Import Excel';render();break;case 'academicMark':academicTab='Enter a mark';render();break;case 'openRoll':openRoll(id);break;case 'markRoster':for(const el of b.form.querySelectorAll('input[type=radio]'))el.checked=el.value==='Present';break;case 'unteach':await save({action:'unteach',id});break;case 'classFile':openClassFile(id);break;case 'refresh':S=await api('state');render();break;case 'logout':await api('logout',{});S=null;page='Overview';flash='';pendingRows=[];pendingMarks=null;activeRequest='';filter='';typeFilter='';academicTab='';rollFilter='';Object.keys(browse).forEach(k=>browse[k]='');render();break;case 'close':document.querySelector('dialog').close();break;case 'newRequest':newRequest(id);break;case 'requestDetail':detail(id);break;case 'allPresent':document.querySelectorAll('[name=present]').forEach(x=>x.checked=true);break;case 'reviseMark':{const m=S.marks.find(x=>x.id===id);modal('Revise '+m.assessment,'<p>'+esc(markStudentName(m.student)+' · '+m.subject)+'</p><p>'+esc(m.reviewNote)+'</p>'+form('marks',scoreFields(m.proposed||m),'Resubmit to HOD',hidden('id',id)+hidden('student',m.student)+hidden('revision',m.revision)));break}
 case 'excelTemplate':await downloadExcelRoster(e.target.closest('form').elements.classKey.value);break;
 case 'commitExcel':if(pendingMarks){await save({...pendingMarks,action:'batchMarks'});pendingMarks=null}break;
 case 'commitImport':await save({action:'accounts',rows:pendingRows});pendingRows=[];break;case 'template':download('students.csv','id,name,email,dept,year,group,academicYear,semester,registerNumber,password,guardian,guardianName,phone\r\n');break;case 'export':download('department-report.csv',[Object.keys(S.reports[0]||{}),...S.reports.map(Object.values)].map(row=>row.map(csvCell).join(',')).join('\r\n'));break;
 case 'processMail':case 'mailStatus':S=await api('mail-admin',id?{id}:{});flash='Email delivery status refreshed.';render();break;
 case 'readAll':await save({action:'readNotification',all:true});break;
 case 'alert':{const alert=S.alerts.find(x=>x.uid===id);if(!alert)break;
 if(!alert.read){S=await api('action',{action:'readNotification',uid:id,key:crypto.randomUUID()});render()}
 if(alert.kind==='classResult'&&pages().includes('Reports'))navigate('Reports');else if(alert.kind==='welcome')navigate('Profile');else if(S.requests.some(r=>r.id===alert.id))detail(alert.id);else if(S.marks.some(m=>m.id===alert.id))navigate('Academics');else if(S.ledger.some(l=>l.id===alert.id))navigate('Finance');else modal('Notification','<p>'+esc(alert.message)+'</p>');break}
 case 'receipt':{let x=S.ledger.find(v=>v.id===id);modal('Payment receipt','<p class="eyebrow">SEC CAMPUS · ACCOUNTS</p><h2>'+fmt(x.amount)+'</h2><p>'+esc(name(x.student))+'</p><p>'+esc(x.title)+'</p><p>Reference '+esc(x.ref)+' · '+esc(x.date)+'</p>'+btn('Print / save PDF','print'));break}
 case 'printDoc':{let r=S.requests.find(x=>x.id===id);modal(r.service,'<p class="eyebrow">SEC CAMPUS · ACADEMIC OFFICE</p><h2>'+esc(r.ownerName)+'</h2><p>'+esc(r.service==='Bonafide certificate'?'This certifies that the named student is enrolled at the college.':r.service==='Hall ticket'?'Authorized for '+r.resource:'All required offices have confirmed clearance.')+'</p><p>Issued '+esc(r.history.at(-1).time.slice(0,10))+'</p><img width="140" height="140" alt="Verification QR code" src="/qr/'+r.id+'"><br><a href="/verify/'+r.id+'" target="_blank">Verify document '+r.id+'</a><p>'+btn('Print / save PDF','print')+'</p>');break}case 'print':window.print();break}
 }catch(err){problem(err)}finally{busy=false}});
start();
