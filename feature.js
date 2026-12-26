'use strict';
const lab=document.createElement('dialog');
lab.id='lab';lab.setAttribute('aria-labelledby','labtitle');document.body.appendChild(lab);
function demoFile(mode) {
 const rawText=mode==='rewrite'?sample.replace('Our security review is still pending.','We approved the pilot contract.'):sample;
 const b=Proof.analyze(rawText);
 const answers=b.items.map((v,i)=>({cite:i?0:1,action:i?v.suggestion:'hold',reason:'Sample decision for replay.'}));
 const file={version:'1.0',duplicateCount:b.duplicates,results:Proof.exportReview(b,answers)};
 if(mode==='corrupt')file.results[0].cited={...file.results[0].cited,line:1};
 return file;
}
function inspect(current,notes){
 lab.innerHTML=`<header class="row"><div class="eyebrow"><span class="swatch"></span> Proofmark &nbsp; / &nbsp; Audit Replay</div><button class="ghost" id="dismiss">Close ×</button></header>
 <div class="row examples">
 <div class="switch" aria-label="Synthetic cases">${current?'<button id="mine">My brief</button>':''}<button id="valid">Clean sample</button><button id="corrupt">Alter a citation</button><button id="rewrite">Rewrite a note</button></div>
 <button class="ghost" id="loadFiles">Open files ↑</button></div>
 <div id="files" hidden><label>Audit JSON<input id="upload" type="file" accept=".json,application/json"></label><label>Original notes · optional TXT<input id="reference" type="file" accept=".txt,text/plain"></label><button class="primary" id="run">Compare</button></div>
 <div id="check" aria-live="polite"></div>
 <div class="row bottom"><span>Local comparison only. Verify authorship and human judgment separately.</span><button class="link" id="report">Download check ↓</button></div>`;
 $('#dismiss').onclick=()=>lab.close();
 let revision=0;
 const mark=id=>{
   revision++;
   lab.querySelectorAll('.switch button,#loadFiles').forEach(b=>b.setAttribute('aria-pressed',String(b.id===id)));
   $('#files').hidden=id!=='loadFiles';
 };
 function error(message){
   $('#report').disabled=true;
   $('#check').textContent=message;
 }
 function show(file,ref,label){
   const a=Replay.audit(file,ref), c=a.changes[0], bad=a.traces.find(t=>t.fields.includes('cited'));
   const strip=(status,name,value)=>`<div class="test ${status}"><span class="dot"></span><span>${name}</span><strong>${esc(value)}</strong></div>`;
   const card=(label,line,text,cls='')=>`<section class="quote ${cls}"><div class="row"><span>${label}</span><b>${line?'L'+esc(line):'—'}</b></div><p>${esc(text||'Line missing')}</p></section>`;
   let heading='The citations line up.',caption='Every saved citation matches the reconstructed evidence.',pair='',tail='';
   const first=a.traces[0];
   if(bad){
     heading='This citation points to the wrong line.';
     caption=bad.account+' · '+(bad.target&&bad.target!==bad.cited?
       'The quoted words occur on line '+bad.target+'. Review the source before using this brief.':
       'Check the wording and classification against the source.');
     if(bad.target===bad.cited)heading='The citation details have changed.';
     if(!bad.target)heading='The citation could not be matched.';
     pair=card('Saved citation',bad.cited,bad.claim,'red')+card('Text at cited line',bad.cited,bad.actual?.note);
     if(bad.target && bad.target!==bad.cited)tail='<div class="delta">Matching text <b>L'+bad.target+'</b> '+esc(bad.claim)+'</div>';
   }else if(c){
     heading='The source changed on line '+c.line+'.';
     caption=(a.self.ok?'The audit agrees with itself. ':'')+'The separate notes tell a different story.';
     const lineText=v=>v?v.account+'  /  '+v.note:'Line missing';
     pair=card('Original notes',c.line,lineText(c.source))+card('Saved audit',c.line,lineText(c.stored),'red');
   }else{
     if(!a.self.ok){heading='The saved fields disagree.';caption='Review the flagged fields before relying on this brief.'}
     pair=card('Saved citation',first.cited,first.claim)+card('Source line',first.cited,first.actual?.note);
     if(a.ok)tail='<div class="delta">'+esc(first.account)+' · Suggested <b>'+esc(first.reconstructed)+'</b> → Reviewer chose <b>'+esc(first.decision)+'</b></div>';
   }
   if(a.decisions.length)tail+='<div class="delta">'+esc(a.decisions[0].account)+' · Suggested <b>'+esc(a.decisions[0].before)+'</b> → <b>'+esc(a.decisions[0].after)+'</b></div>';
   const rows=a.traces.map(t=>`<div class="trace"><strong>${esc(t.account)}</strong><span>L${esc(t.cited??'—')} · ${esc(t.decision)}</span><span>${esc(t.fields.join(', ')||'Internally consistent')}</span></div>`).join('');
   const extra=a.changes.map(d=>`<p>L${d.line} · ${esc(d.source?.account||'—')} / ${esc(d.source?.note||'Missing')} → ${esc(d.stored?.account||'—')} / ${esc(d.stored?.note||'Missing')}</p>`).join('');
   $('#check').innerHTML=`<div class="eyebrow">${label} &nbsp; / &nbsp; ${a.self.records} decisions · ${a.self.lines} lines · ${a.self.quotes} quotes</div>
     <h2 id="labtitle">${heading}</h2><p>${esc(caption)}</p>
     <div class="compare ${a.ok?'':'issue'}">${pair}<span class="join" aria-hidden="true">${a.ok?'=':'≠'}</span></div>${tail}
     <div class="tests">${strip(a.self.ok?'ok':'bad','Internal replay',a.self.ok?'Pass':a.self.errors.length+' flagged')}${strip(!a.compared?'na':c?'bad':'ok','Original notes',!a.compared?'Unchecked':c?a.changes.length+' changed':'Match')}${strip(!a.compared?'na':a.decisions.length?'bad':'ok','Suggestions',!a.compared?'Unchecked':a.decisions.length+' changed')}</div>
     <details><summary>Inspect all decisions and differences</summary>${rows}${extra}${a.self.errors.filter(x=>x.row==='All').map(x=>'<p>'+esc(x.field)+' differs</p>').join('')}${a.decisions.map(d=>'<p>'+esc(d.account)+' · '+esc(d.before)+' → '+esc(d.after)+'</p>').join('')}</details>`;
   $('#report').disabled=false;
   $('#report').onclick=()=>{
      const b=new Blob([JSON.stringify(Replay.summary(a),null,2)],{type:'application/json'});
      const link=document.createElement('a');link.href=URL.createObjectURL(b);link.download='proofmark-check.json';link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),3000);
   };
 }
 for (const mode of ['valid','corrupt','rewrite']) $('#'+mode).onclick=()=>{mark(mode);show(demoFile(mode),sample,'Synthetic example')};
 if(current)$('#mine').onclick=()=>{mark('mine');show(current,notes,'Current brief')};
 $('#loadFiles').onclick=()=>{mark('loadFiles');error('Select an Audit JSON from your brief. Add a separate text file in the same Account | Quote format to compare against the original notes.')};
 for(const id of ['upload','reference'])$('#'+id).onchange=()=>{revision++;error('Click Compare to check these files locally.')};
 $('#run').onclick=async()=>{
   const token=++revision, file=$('#upload').files[0],ref=$('#reference').files[0];
   if(!file)return error('Choose the Audit JSON file first.');
   if(file.size>2000000 || ref?.size>100000)return error('Use an audit up to 2 MB and notes up to 100 KB.');
   try{
     const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
     const original=ref?await ref.text():null;
     if(token===revision)show(data,original,'Local files');
   }catch(e){if(token===revision)error(e instanceof SyntaxError?'Invalid JSON. Choose the Audit JSON download.':'Cannot replay. '+e.message)}
 };
 lab.onclose=()=>{revision++;lab.innerHTML=''};
 if(!lab.open)lab.showModal();
 $('#'+(current?'mine':'corrupt')).click();
 lab.scrollTop=0;
}
