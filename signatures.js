// Signing keys stay in the server database. Only the corresponding public keys leave it.
const signingSchema='CREATE TABLE IF NOT EXISTS signing_keys (id TEXT PRIMARY KEY, material TEXT NOT NULL)';
const ecSpec={name:'ECDSA',namedCurve:'P-256'};
const ecSign={name:'ECDSA',hash:'SHA-256'};
const rsaSpec={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
const bytes64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const as64=b=>btoa(Array.from(new Uint8Array(b),c=>String.fromCharCode(c)).join(''));
const concatBytes=(...parts)=>{const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const p of parts){out.set(p,at);at+=p.length}return out};
async function signingKey(db,id,seal=false){
 const select=db.prepare('SELECT material FROM signing_keys WHERE id=?').bind(id);
 let row=await select.first();
 if(!row){
  const spec=seal?{...rsaSpec,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])}:ecSpec;
  const pair=await crypto.subtle.generateKey(spec,true,['sign','verify']);
  const key={priv:await crypto.subtle.exportKey('jwk',pair.privateKey),pub:as64(await crypto.subtle.exportKey('spki',pair.publicKey))};
  if(seal){key.serial=Array.from(crypto.getRandomValues(new Uint8Array(16)));key.serial[0]=(key.serial[0]&63)+1;key.created=new Date().toISOString();key.cert=as64(await issueSealCertificate(key,pair.privateKey))}
  await db.prepare('INSERT OR IGNORE INTO signing_keys VALUES(?,?)').bind(id,JSON.stringify(key)).run();
  row=await select.first()
 }
 const k=JSON.parse(row.material);
 return {...k,privateKey:await crypto.subtle.importKey('jwk',k.priv,seal?rsaSpec:ecSpec,false,['sign'])}
}
async function letterSubject(r){
 return {id:r.id,service:r.service,owner:r.owner,studentClass:r.studentClass||null,title:r.title,body:r.body,answers:r.answers||{},resource:r.resource||'',start:r.start||'',end:r.end||'',route:r.steps,attachmentSHA256:r.file?await digest(r.file):null}
}
async function signEvents(db,u,r,from,p){
 const events=r.history.slice(from);if(!events.length)return;
 const key=await signingKey(db,'account/'+u.id),fingerprint=hex(await crypto.subtle.digest('SHA-256',bytes64(key.pub)));
 const requestHash=await digest(JSON.stringify(await letterSubject(r)));
 for(const [offset,h] of events.entries()){
  const payload=JSON.stringify({version:1,request:r.id,requestHash,sequence:from+offset+1,name:u.name,account:u.id,role:catalog.roles[u.role]||u.role,action:h.label,time:h.time,noteHash:await digest(h.note||''),amount:p.amount??null,demo:!!u.demo});
  h.signature={payload,publicKey:key.pub,keySHA256:fingerprint,algorithm:'ECDSA P-256 / SHA-256',value:as64(await crypto.subtle.sign(ecSign,key.privateKey,encoder.encode(payload)))}
 }
}
async function letterRecord(db,d,r){
 const subject=await letterSubject(r),requestHash=await digest(JSON.stringify(subject));
 const start=r.history.map(h=>h.label).lastIndexOf('Resubmitted');
 const entries=[];
 for(const [i,h] of r.history.entries()){
  const superseded=i<Math.max(0,start);
  const s=h.signature;
  if(!s){const who=d.users.find(x=>x.id===h.by);entries.push({superseded,demo:!!who?.demo,name:who?.name||h.by,account:h.by,role:catalog.roles[h.role||who?.role]||'Participant',action:h.label,time:h.time,legacy:true});continue}
  const a=JSON.parse(s.payload),stored=await db.prepare('SELECT material FROM signing_keys WHERE id=?').bind('account/'+h.by).first();
  const key=await crypto.subtle.importKey('spki',bytes64(s.publicKey),ecSpec,false,['verify']);
  requireThat(stored&&JSON.parse(stored.material).pub===s.publicKey&&a.sequence===i+1&&a.account===h.by&&a.action===h.label&&a.time===h.time&&a.request===r.id&&(superseded||a.requestHash===requestHash)&&a.noteHash===await digest(h.note||'')&&await crypto.subtle.verify(ecSign,key,bytes64(s.value),encoder.encode(s.payload)),'Signature verification failed.',409);
  entries.push({...a,superseded,signature:s})
 }
 return {issuer:college.name,subject,completed:r.history.at(-1).time,entries}
}
// DER encoding of a self-issued X.509 seal and detached CMS SignedData (RFC 5652).
function der(tag,...parts){
 const body=concatBytes(...parts),len=[];
 for(let n=body.length;n;n=Math.floor(n/256))len.unshift(n%256);
 return concatBytes(Uint8Array.from([tag,...(body.length<128?[body.length]:[128+len.length,...len])]),body)
}
const seq=(...args)=>der(48,...args),oid=(...body)=>der(6,Uint8Array.from(body));
const pkcsOID=n=>oid(42,134,72,134,247,13,1,1,n),cmsOID=n=>oid(42,134,72,134,247,13,1,7,n);
const algorithm=id=>seq(id,der(5)),integer=b=>der(2,Uint8Array.from(b));
const sealName=()=>seq(der(49,seq(oid(85,4,3),der(12,encoder.encode('SECCAMPUS Document Seal')))));
async function issueSealCertificate(k,privateKey){
 const first=new Date(k.created),last=new Date(first);first.setUTCDate(first.getUTCDate()-1);last.setUTCFullYear(last.getUTCFullYear()+10);
 const utc=d=>der(23,encoder.encode(d.toISOString().replace(/[-:T]/g,'').slice(2,14)+'Z'));
 const alg=algorithm(pkcsOID(11)),name=sealName(),tbs=seq(integer(k.serial),alg,name,seq(utc(first),utc(last)),name,bytes64(k.pub));
 return seq(tbs,alg,der(3,Uint8Array.of(0),new Uint8Array(await crypto.subtle.sign(rsaSpec,privateKey,tbs))))
}
async function sealPdf(db,bytes){
 const k=await signingKey(db,'institution/seal',true);
 const marker=encoder.encode('/ByteRange [ 0 1111111111 2222222222 3333333333 ]');
 const find=(needle,from=0)=>{for(let i=from;i<=bytes.length-needle.length;i++){if(needle.every((b,j)=>b===bytes[i+j]))return i}throw Error('Missing PDF signature placeholder')};
 const pos=find(marker),left=find(encoder.encode('<'+'0'.repeat(8192)+'>'),pos),right=left+8194;
 const range='/ByteRange [ 0 '+left+' '+right+' '+(bytes.length-right)+' ]';
 bytes.set(encoder.encode(range.padEnd(marker.length,' ')),pos);
 const digestAlg=algorithm(oid(96,134,72,1,101,3,4,2,1)),v=integer([1]);
 const signed=await crypto.subtle.sign(rsaSpec,k.privateKey,concatBytes(bytes.subarray(0,left),bytes.subarray(right)));
 const signer=seq(v,seq(sealName(),integer(k.serial)),digestAlg,algorithm(pkcsOID(1)),der(4,new Uint8Array(signed)));
 const cms=seq(cmsOID(2),der(160,seq(v,der(49,digestAlg),seq(cmsOID(1)),der(160,bytes64(k.cert)),der(49,signer))));
 const encoded=hex(cms);if(encoded.length>8192)throw Error('PDF seal exceeds reserved space');
 bytes.set(encoder.encode(encoded),left+1);return bytes
}
