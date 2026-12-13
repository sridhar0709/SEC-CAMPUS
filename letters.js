async function approvalLetter(db,record){
 const {PDFDocument,PDFName,PDFHexString,PDFString,StandardFonts,rgb}=loadPdfLibrary();
 const pdf=await PDFDocument.create(),normal=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 const {subject,entries}=record,owner=entries.find(e=>e.account===subject.owner)?.name||subject.owner;
 const demo=entries.some(e=>e.demo),issued=new Date(record.completed);
 pdf.setTitle(subject.service+' - approval letter');pdf.setAuthor(record.issuer);pdf.setCreationDate(issued);pdf.setModificationDate(issued);
 const when=s=>new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date(s))+' IST';
 const ascii=normal.getCharacterSet(),canPrint=new Set(ascii);
 let unicode;
 const ink=rgb(.09,.15,.23),blue=rgb(.08,.22,.39),grey=rgb(.29,.34,.4);
 const logo=await pdf.embedPng(bytes64(LOGO));let page,y;
 function newPage(){
  page=pdf.addPage([595,842]);const mark=logo.scaleToFit(99,42);page.drawImage(logo,{x:45,y:776-mark.height/2,...mark});
  page.drawText('SHREENIVASA ENGINEERING COLLEGE',{x:156,y:786,size:16,font:bold,color:blue});
  page.drawText('(Autonomous)  |  SEC CAMPUS',{x:156,y:766,size:11,font:normal,color:grey});
  page.drawLine({start:{x:45,y:746},end:{x:550,y:746},color:blue,thickness:1.3});y=722
 }
 function room(n){if(y-n<62)newPage()}
 async function paragraph(value,{size=11,strong=false,color=ink,after=5}={}){
  const str=String(value).replace(/[\u0000-\u0008\u000b-\u001f]/g,' ');
  let font=strong?bold:normal;
  if([...str].some(c=>c!=='\n'&&!canPrint.has(c.codePointAt(0)))){
   if(!unicode){pdf.registerFontkit(loadLetterFontkit());unicode=await pdf.embedFont(bytes64(LETTER_FONT),{subset:true})}font=unicode
  }
  const fits=s=>font.widthOfTextAtSize(s,size)<=502;
  function line(s){room(size+6);page.drawText(s,{x:46,y,size,font,color});y-=size+5}
  for(const block of str.split('\n')){
   let row='';
   for(const word of block.split(/\s+/)){
    if(row&&!fits(row+' '+word)){line(row);row=''}
    if(!fits(word)){for(const c of word){if(row&&!fits(row+c)){line(row);row=''}row+=c}}else row+=(row?' ':'')+word
   }
   line(row)
  }
  y-=after
 }
 newPage();
 await paragraph(demo?'DEMONSTRATION  /  SERVICE APPROVAL LETTER':'SERVICE APPROVAL LETTER',{strong:true,size:16,color:blue});
 await paragraph('Reference  '+subject.id+'     |     Issued  '+when(record.completed),{size:9,color:grey,after:14});
 await paragraph('To '+owner,{strong:true});
 if(subject.studentClass){const c=subject.studentClass;await paragraph([c.dept,'Year '+c.year,'Section '+c.group].join('  |  '))}
 await paragraph('Subject: '+subject.service+' - '+subject.title,{strong:true,after:10});
 await paragraph('Dear '+owner+',');
 await paragraph('The college has completed the approval process for your '+subject.service+' request. The approved request and the record of the people who handled it are set out below.');
 await paragraph(subject.body);
 for(const [key,value] of Object.entries(subject.answers))await paragraph(key+': '+value);
 if(subject.resource)await paragraph('Resource: '+subject.resource);
 const period=s=>/Z$|[+-]\d\d:\d\d$/.test(s)?when(s):s.replace('T',' ')+' IST';
 if(subject.start&&subject.end)await paragraph('Period: '+period(subject.start)+' to '+period(subject.end));
 const amount=entries.find(e=>!e.superseded&&e.amount!=null)?.amount;if(amount!=null&&subject.service==='Fee concession')await paragraph('Approved concession: INR '+amount);
 await paragraph('Issued through SEC CAMPUS, '+record.issuer+'.',{after:16});
 room(100);await paragraph('Signatures and workflow record',{strong:true,size:14,color:blue});
 await paragraph('Times are shown in India Standard Time. Each signed entry uses the named campus account.'+(entries.some(e=>e.action.toLowerCase().includes('call'))?' A guardian call is attested by the staff member who recorded it.':''),{size:9,color:grey});
 for(const e of entries){
  room(88);await paragraph(e.name+'  |  '+e.role,{strong:true,after:1});
  await paragraph((e.superseded?'Earlier revision - ':'')+e.action+'  |  '+when(e.time)+'  |  ID '+e.account,{size:10,after:1});
  if(e.legacy){await paragraph('Historical workflow entry. An individual digital signature was not captured.',{size:9,color:grey});continue}
  await paragraph('ECDSA P-256 / SHA-256  |  Managed account key fingerprint (SHA-256)',{size:9,color:grey,after:0});
  await paragraph(e.signature.keySHA256,{size:9,color:grey,after:1});
  await paragraph('Signature: '+e.signature.value,{size:8,color:grey,after:8})
 }
 room(48);await paragraph('PDF authenticity',{size:10,strong:true});
 await paragraph('This PDF carries a self-issued SEC CAMPUS document seal. The attached verification.json contains the signed entries and their public keys. Printing produces a paper copy of the record.',{size:9,color:grey});
 const pages=pdf.getPages();
 for(const [i,p] of pages.entries())p.drawText('SEC CAMPUS    /    '+subject.id+'                                       '+(i+1)+' / '+pages.length,{x:46,y:32,size:8,font:normal,color:grey});
 await pdf.attach(encoder.encode(JSON.stringify(record,null,2)),'verification.json',{mimeType:'application/json',description:'Signed approval evidence'});
 const ctx=pdf.context,sig=ctx.register(ctx.obj({Type:'Sig',Filter:'Adobe.PPKLite',SubFilter:'adbe.pkcs7.detached',ByteRange:[0,1111111111,2222222222,3333333333],Contents:PDFHexString.of('0'.repeat(8192)),Name:PDFString.of('SEC CAMPUS Document Seal')}));
 const widget=ctx.register(ctx.obj({Type:'Annot',Subtype:'Widget',FT:'Sig',T:PDFString.of('Campus document seal'),Rect:[0,0,0,0],F:4,V:sig,P:pages[0].ref}));
 pages[0].node.addAnnot(widget);pdf.catalog.set(PDFName.of('AcroForm'),ctx.obj({Fields:[widget],SigFlags:3}));
 return sealPdf(db,await pdf.save({useObjectStreams:false,objectsPerTick:Infinity}))
}
