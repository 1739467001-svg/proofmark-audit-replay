const assert=require('node:assert/strict'),p=require('./engine'),tools=require('./tools');
const batch=p.analyze('One | Please send the pilot contract.\nTwo | Love the design.\nOne | Our security review is pending.');
const a=batch.items[0],original=JSON.stringify(batch);
assert.equal(a.suggestion,'verify');
assert.equal(tools.impact(a,[1]).action,p.actions.invite);
assert.equal(tools.impact(a,[0]).action,p.actions.hold);
assert.equal(tools.impact(a,[1,0]).kept,0);
assert.equal(JSON.stringify(batch),original);
assert.equal(tools.probe('We are paying through the nose for support.').raw,'Question');
assert.throws(()=>tools.probe(' ')); assert.throws(()=>tools.probe('x'.repeat(401)));
const d={version:'1.0',duplicateCount:0,results:p.exportReview(batch,[{action:'hold',cite:1,reason:'Needs review'},{action:'hold',cite:0,reason:'Only praise.'}])};
const audit=JSON.stringify(d);
assert.equal(tools.replay(d).ok,true);
for(const f of ['signal','suggestion','evidence','reason','decision','override','cited']){
 const cp=JSON.parse(audit);cp.results[0][f]=null;
 assert(tools.replay(cp).errors.some(e=>e.field===f));
}
const copy=JSON.parse(audit);copy.results[0].cited.line=1;
assert.deepEqual(tools.replay(copy).errors,[{row:1,field:'cited'}]);
copy.results[0].sources[0].line=3;assert.throws(()=>tools.replay(copy));
assert.throws(()=>tools.replay({}));assert.equal(JSON.stringify(d),audit);
console.log('PASS: non-mutating simulations, live classification, clean replay and tampering checks');
