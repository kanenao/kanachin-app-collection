'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),assert=require('node:assert/strict');
const files=['/tmp/safe-gift-home184.html','rankings/index.html','index.html'];
for(const file of files){
 const html=fs.readFileSync(file,'utf8');
 const modern=html.includes("gn-extra-events187 gn-event-always229");
 const test=modern?'nico-compact-229.cjs':'nico-compact-187-legacy.cjs';
 const result=spawnSync(process.execPath,[path.join(__dirname,test),file],{stdio:'inherit'});
 assert.equal(result.status,0,file+' '+test);
}
