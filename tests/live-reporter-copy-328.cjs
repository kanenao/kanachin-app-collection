'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const s=fs.readFileSync('rankings/live-reporter.html','utf8');
const part=s.slice(s.indexOf('async function device('),s.indexOf("by('refresh').onclick"));
let api,copy,legacy=false,selection=0;
const elements=new Map(),by=name=>{if(!elements.has(name))elements.set(name,{type:'password',value:'',setAttribute(){},focus(){},select(){selection++;},setSelectionRange(a,b){assert.equal(a,0);assert.equal(b,this.value.length);}});return elements.get(name);};
vm.runInNewContext(part,{by,confirm:()=>true,api:d=>api(d),navigator:{clipboard:{writeText:v=>copy(v)}},document:{execCommand:v=>{assert.equal(v,'copy');return legacy;}},errors:{}});
(async()=>{
 api=async()=>({token:'fixture-only-token'}); await by('issue').onclick();
 assert.equal(by('deviceToken').type,'password');assert.equal(by('showToken').hidden,false);
 copy=async()=>{throw Error('denied');};await by('copyToken').onclick();assert.match(by('deviceMsg').textContent,/自動コピーできません/);assert.equal(by('deviceToken').type,'password');
 by('showToken').onclick();assert.equal(by('deviceToken').type,'text');assert.ok(selection>0);by('showToken').onclick();assert.equal(by('deviceToken').type,'password');
 legacy=true;await by('copyToken').onclick();assert.match(by('deviceMsg').textContent,/コピーしました/);
 copy=async(v)=>assert.equal(v,'fixture-only-token');await by('copyToken').onclick();assert.match(by('deviceMsg').textContent,/コピーしました/);
 api=async()=>({token:''});await by('revoke').onclick();assert.equal(by('deviceToken').value,'');assert.equal(by('showToken').hidden,true);assert.equal(by('copyToken').hidden,true);
 console.log('Clipboard denied, manual reveal/select, legacy fallback, normal copy, conceal and revoke pass.');
})().catch(e=>{console.error(e);process.exitCode=1});
