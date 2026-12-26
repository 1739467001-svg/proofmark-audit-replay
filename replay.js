'use strict';
// Both the web inspector and the terminal checker use the same pure comparison.
const Replay = (() => {
 const p = typeof module === 'object' ? require('./engine') : Proof;
 const tools = typeof module === 'object' ? require('./tools') : Tools;
 function flatten(items) {
   const rows = new Map();
   for (const it of items) for (const src of it.sources) {
     rows.set(src.line, {account:it.account,note:src.note});
   }
   return rows;
 }
 function audit(file, original) {
   const self = tools.replay(file);
   const records = file.results;
   const stored = flatten(records);
   const source = original == null ? null : p.analyze(original);
   const ref = source && flatten(source.items);
   const changes = [], decisions = [], traces=[];
   const rows = new Map((source?.items||[]).map(it=>[it.account.toLowerCase(),it]));
   if(ref) {
     const keys = new Set([...stored.keys(), ...ref.keys()]);
     for(const line of [...keys].sort((a,b)=>a-b)){
       const a=stored.get(line), b=ref.get(line);
       if(a?.account!==b?.account || a?.note!==b?.note)
         changes.push({line,stored:a,source:b});
     }
   }
   const rebuilt = p.analyze(Array.from({length:Math.max(...stored.keys())},(_,i)=>{
     const q=stored.get(i+1);
     return q ? q.account+'|'+q.note : '';
   }).join('\n'));
   records.forEach((r,i)=>{
     const item=rebuilt.items[i], before=rows.get(r.account.toLowerCase());
     const after=p.actions[item.suggestion];
     if (source && (!before || before.suggestion!==item.suggestion))
       decisions.push({account:r.account,before:before?p.actions[before.suggestion]:'No account',after});
     rows.delete(r.account.toLowerCase());
     const c=r.cited;
     const candidates=item.evidence.filter(q=>q.quote===c?.quote);
     const target=candidates.length===1 ? candidates[0].line : null;
     traces.push({row:i+1,account:r.account,cited:c?.line,claim:c?.quote,target,
       actual:stored.get(c?.line),reconstructed:after,decision:r.decision,override:r.override,
       fields:self.errors.filter(e=>e.row===i+1).map(e=>e.field)});
   });
   for (const item of rows.values()) decisions.push({account:item.account,before:p.actions[item.suggestion],after:'No account'});
   return {self,changes,decisions,traces,compared:!!source,ok:self.ok&&!changes.length&&!decisions.length};
 }
 // The CLI and downloaded report intentionally omit aliases and quote text.
 function summary(r) {
   return {consistent:r.ok,internal:r.self.ok,reference:r.compared?(r.changes.length?'different':'same'):'unchecked',
     records:r.self.records,sourceLines:r.self.lines,distinctQuotes:r.self.quotes,fields:r.self.errors,
     changedLines:r.changes.map(c=>c.line),changedRecommendations:r.compared?r.decisions.length:null};
 }
 return {audit,summary};
})();
if(typeof module==='object') module.exports=Replay;
