'use strict';
const Tools = (() => {
 const engine = typeof module==='object' ? require('./engine.js') : Proof;
 const {actions,names,decision,analyze,exportReview}=engine;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function impact(item,exclude){
   const retained=item.evidence.filter((q,i)=>!exclude.includes(i));
   if(!retained.length)return {action:'No evidence left',signal:'Empty',kept:0,why:'Restore a quote before drawing a conclusion.'};
   const [key,signal,why]=decision(retained);
   return {action:actions[key],signal,why,kept:retained.length};
 }
 function probe(text){
   if(!text.trim()||text.length>400||/[\n\r]/.test(text))throw Error('Enter one short quote (1–400 characters).');
   const out=engine.classify(text.trim());
   return {...out,changed:out.model!==out.tag,raw:names[out.model]||'Unknown',label:names[out.tag]};
 }
 // Compare exports against a fresh pass over all source lines. Local consistency only.
 function replay(data){
   if(!data||!['1.0','1.1'].includes(data.version)||!Array.isArray(data.results)||!data.results.length||data.results.length>40)throw Error('Select a Proofmark audit with 1–40 decisions.');
   const lines=new Map(), answers=[], errors=[],results=data.results;
   const fail=(i,field)=>errors.push({row:i+1,field});
   results.forEach((r,i)=>{
    if(!r||typeof r.account!=='string'||!r.account.trim()||/[|\r\n]/.test(r.account)||r.account.length>48||!Array.isArray(r.sources)||!r.sources.length)throw Error('Invalid account or missing sources on record '+(i+1)+'.');
    for(const entry of r.sources){
     const {line,note}=entry||{};
     if(!Number.isInteger(line)||line<1||line>24000||lines.has(line)||typeof note!=='string'||!note.trim()||/[\r\n]/.test(note))throw Error('Invalid or repeated source line on record '+(i+1)+'.');
     lines.set(line,r.account+'|'+note);
    }
   });
   const raw=Array.from({length:Math.max(...lines.keys())},(_,i)=>lines.get(i+1)||'').join('\n');
   const batch=analyze(raw);
   if(results.length!==batch.items.length)throw Error('Source accounts merge. Check for repeated aliases.');
   if(batch.duplicates!==data.duplicateCount)errors.push({row:'All',field:'duplicateCount'});
   const match=(x,y)=>x&&['line','quote','tag','why','model','margin'].every(k=>same(x[k],y[k]));
   results.forEach((r,i)=>{
    const it=batch.items[i];
    const cite=it.evidence.findIndex(q=>match(r.cited,q));
    if(cite<0)fail(i,'cited');
    if(it.account!==r.account)fail(i,'account');
    if(!Array.isArray(r.evidence)||r.evidence.length!==it.evidence.length||!it.evidence.every((q,k)=>match(r.evidence[k],q)))fail(i,'evidence');
    if(it.sources.length!==r.sources.length||!it.sources.every((q,k)=>q.line===r.sources[k]?.line && q.note===r.sources[k].note))fail(i,'sources');
    if(typeof r.reason!=='string'||r.reason.trim().length<8)fail(i,'reason');
    if(!Object.values(actions).includes(r.decision))fail(i,'decision');
    if(r.suggestion!==actions[it.suggestion])fail(i,'suggestion');
    if(r.signal!==it.signal)fail(i,'signal');
    if(r.override!==(r.decision!==actions[it.suggestion]))fail(i,'override');
   });
   return {ok:!errors.length,errors,records:results.length,lines:lines.size,quotes:batch.spans};
 }
 return {impact,probe,replay};
})();
if(typeof module!=='undefined')module.exports=Tools;
