'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]),raw=fs.readFileSync(process.argv[3]),u=require(path.join(root,'updater.cjs'));
const m={schema:1,channel:'stable',version:'1.4.3',bundle:'v1.4.3.json',sha256:u.sha(raw)};
const files=u.unpack(raw,m),dir=path.join(root,'.updates','v1.4.3');fs.mkdirSync(dir,{recursive:true});for(const [f,s] of Object.entries(files))fs.writeFileSync(path.join(dir,f),s,{flag:'wx'});u.testFiles(dir);console.log('Original updater exact derived offline suite PASS');
