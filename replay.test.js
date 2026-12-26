'use strict';
const p=require('./engine'), {audit,summary}=require('./replay'),assert=require('node:assert/strict');
const text='Northline | Please send a pilot agreement on Friday.\nOther | Great.\n\nNorthline | Our security review is still pending.';
const make=t=>{
 const b=p.analyze(t);
 return {version:'1.0',duplicateCount:b.duplicates,results:p.exportReview(b,b.items.map((it,i)=>({cite:i?0:1,action:'hold',reason:'The review needs a follow-up.'})))};
};
const a=make(text), copy=JSON.stringify(a);
assert.equal(audit(a,text).ok,true);
assert.equal(summary(audit(a)).reference,'unchecked');
const clip=make(text);clip.results[0].cited={...clip.results[0].cited,line:1};
const x=audit(clip,text); assert.equal(x.ok,false);assert.equal(x.traces[0].target,4);assert.equal(x.changes.length,0);
const rewrite=make(text.replace('Our security review is still pending.','We approved the pilot contract.'));
assert.equal(audit(rewrite).ok,true);
const y=audit(rewrite,text);
assert.equal(y.ok,false);assert.deepEqual(summary(y).changedLines,[4]);assert.deepEqual(y.decisions,[{account:'Northline',before:'Ask a question',after:'Propose a pilot'}]);
assert(!JSON.stringify(summary(y)).includes('Northline'));
assert.equal(audit(a,text+'\nNew | Hi.').changes.length,1);
assert.equal(audit(a,text.replace('Other | Great.','')).changes.length,1);
assert.equal(audit(a,text.replaceAll('\n','\r\n')).ok,true);
assert.throws(()=>audit(a,''));assert.throws(()=>audit({}));
assert.equal(JSON.stringify(a),copy);
let clean=0,stale=0,drift=0;
for(let i=0;i<100;i++){
 const source=text.replace('Other','Test '+i).replace('Friday','day '+i);
 const cleanFile=make(source);
 if(audit(cleanFile,source).ok)clean++;
 const broken=make(source);broken.results[0].cited={...broken.results[0].cited,line:1};
 if(!audit(broken,source).self.ok)stale++;
 const reword=make(source.replace('still pending','pending for '+i+' days'));
 if(audit(reword).ok&&!audit(reword,source).ok)drift++;
}
assert.deepEqual([clean,stale,drift],[100,100,100]);
console.log({clean,stale,drift});
