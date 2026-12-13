// Nearest-neighbour regression on chronological pairs of published assessments.
function academicModel(marks,attendance){
 const series=new Map(),examples=[],latest=[];
 for(const m of marks.filter(m=>m.published)){const key=JSON.stringify([m.student,m.subject]);if(!series.has(key))series.set(key,[]);series.get(key).push(m)}
 for(const rows of series.values()){
  rows.sort((a,b)=>a.date.localeCompare(b.date));
  for(let i=0;i<rows.length;i++){
   const m=rows[i],a=attendance.filter(x=>x.student===m.student&&x.subject===m.subject&&x.date<=m.date),vector=[(m.score||0)/m.max,a.length?a.filter(x=>x.present).length/a.length:0.5];
   if(i+1<rows.length&&rows[i+1].date>m.date){const next=rows[i+1];examples.push({student:m.student,subject:m.subject,vector,origin:m.date,outcome:(next.score||0)/next.max,date:next.date})}
   if(i===rows.length-1)latest.push({student:m.student,subject:m.subject,vector,date:m.date})
  }
 }
 function predict(x,cutoff){
  const nearest=examples.filter(v=>v.subject===x.subject&&v.date<=cutoff).map(v=>({...v,distance:Math.hypot(v.vector[0]-x.vector[0],v.vector[1]-x.vector[1])})).sort((a,b)=>a.distance-b.distance).slice(0,3);
  const weight=p=>1/(.05+p.distance);
  return {count:nearest.length,prediction:nearest.length<3?null:Math.round(100*nearest.reduce((s,n)=>s+weight(n)*n.outcome,0)/nearest.reduce((s,n)=>s+weight(n),0))}
 }
 const forecast=latest.map(x=>({student:x.student,subject:x.subject,...predict(x,x.date)}));
 const results=new Map();
 for(const x of examples){
  const {prediction}=predict(x,x.origin);if(prediction===null)continue;
  const result=results.get(x.subject)||{subject:x.subject,count:0,modelError:0,baselineError:0};
  result.count++;result.modelError+=Math.abs(prediction-100*x.outcome);result.baselineError+=100*Math.abs(x.vector[0]-x.outcome);
  results.set(x.subject,result)
 }
 const evaluation=[...results.values()].map(r=>({subject:r.subject,count:r.count,modelMAE:r.modelError/r.count,baselineMAE:r.baselineError/r.count}));
 return {forecast,evaluation}
}
function terms(t){return new Set(t.toLowerCase().match(/[a-z0-9]{3,}/g)?.filter(x=>!['the','for','and','that','this','with','from'].includes(x))||[])}
function relatedRequests(r,records){const a=terms(r.title+' '+r.body);return records.filter(x=>['Maintenance','Complaint'].includes(x.service)&&!x.closed).map(x=>{const b=terms(x.title+' '+x.body),common=[...a].filter(t=>b.has(t)).length;return {id:x.id,score:common/(new Set([...a,...b]).size||1)}}).filter(x=>x.score>=.25).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.id)}

