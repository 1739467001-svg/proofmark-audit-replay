#!/usr/bin/env node
'use strict';
const fs=require('node:fs'), replay=require('./replay');
function read(name,limit){
  const file=fs.statSync(name);
  if(!file.isFile()||file.size>limit) throw Error('Unsupported input size or type.');
  return fs.readFileSync(name,'utf8').replace(/^\uFEFF/,'');
}
try{
 if(process.argv.length<3||process.argv.length>4)throw Error('Usage: node check.cjs audit.json [notes.txt]');
 const data=JSON.parse(read(process.argv[2],2000000));
 const report=replay.audit(data,process.argv[3]?read(process.argv[3],100000):null);
 console.log(JSON.stringify(replay.summary(report),null,2));
 process.exitCode=report.ok?0:1;
}catch(e){
 console.error('Cannot replay. Check the input format. Usage: node check.cjs audit.json [notes.txt]');
 process.exitCode=2;
}
