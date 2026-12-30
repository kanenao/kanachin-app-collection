'use strict';
// Immutable offline-only composition; never changes a deployed core or stable manifest.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [input,boardPath,out,dependencyRoot,derivedRoot]=process.argv.slice(2),raw=fs.readFileSync(input),board=fs.readFileSync(boardPath),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(sha(raw),'54c9c36f6871b1c96ea5f2dae18d17daaf010e6a697fb53e8d2604cb52dda16a');
assert.equal(crypto.createHash('sha1').update('blob '+board.length+'\0').update(board).digest('hex'),'c4a04b107596fd44ba7a59227de8c8804fd7fb26');
const j=JSON.parse(raw);assert.equal(j.version,'1.4.5');j.version='1.4.3';for(const k of Object.keys(j.files))j.files[k]=j.files[k].replaceAll('1.4.5','1.4.3');
const outer=`
function finalOuterCommitted(data,scope){
 try{
  if(typeof scope!=='string'||!/^[a-f0-9]{64}$/.test(scope))return false;
  const fs=require('node:fs'),p=require('node:path'),root=p.dirname(data);
  const read=f=>{const st=fs.lstatSync(f);if(!st.isFile()||st.size>65536)throw Error('fixture journal rejected');return JSON.parse(fs.readFileSync(f,'utf8'))};
  const marker=read(p.join(root,'offline-bootstrap-fixture.json')),j=read(p.join(root,'.final-install-fixture','journal.json'));
  return marker.schema===1&&/^[a-f0-9]{32}$/.test(marker.token)&&j.schema===1&&j.token===marker.token&&j.scopeDigest===scope&&j.phase==='committed';
 }catch{return false}
}
`;
const rep=(s,a,b)=>{assert.equal(s.split(a).length,2,'anchor '+a.slice(0,80));return s.replace(a,()=>b)};
let s=j.files['live-stats.cjs'];
const a=s.indexOf('const bootCode=')+'const bootCode='.length,b=s.indexOf(',childCode=',a),e=s.indexOf(';\n',b);assert.ok(a>14&&b>a&&e>b);let child=JSON.parse(s.slice(b+',childCode='.length,e));JSON.parse(s.slice(a,b));
child=rep(child,'boardSeq,coreSeq,parentPid]=','boardSeq,coreSeq,parentPid,outerScope]=');
child=rep(child,'function committedWriter(){',outer+'\nfunction committedWriter(){');
child=rep(child,'Number(boardSeq)<2','Number(boardSeq)<1');
child=rep(child,"if(path.resolve(lockPath)!==path.join(data,'board-modular','writer.sqlite'))return false;","if(path.resolve(lockPath)!==path.join(data,'board-modular','writer.sqlite')||!finalOuterCommitted(data,outerScope))return false;");
s=s.slice(0,a)+JSON.stringify(board.toString('utf8'))+',childCode='+JSON.stringify(child)+s.slice(e);
s=rep(s,'String(process.pid)],{env:','String(process.pid),String(process.env.RANKING_FINAL_SCOPE||\'\')],{env:');
s=rep(s,'function coreTrialBoardOpen(){',outer+'\nfunction coreTrialBoardOpen(){');
s=rep(s,"if(!Number.isSafeInteger(seq)||seq<1||typeof data!=='string'||!p0.isAbsolute(data))return false;","if(!Number.isSafeInteger(seq)||seq<1||typeof data!=='string'||!p0.isAbsolute(data)||!finalOuterCommitted(data,process.env.RANKING_FINAL_SCOPE))return false;");
const start=s.indexOf('const homeArchiveModules308=')+'const homeArchiveModules308='.length,end=s.indexOf(';\n',start),mods=JSON.parse(s.slice(start,end));let ban=mods['./ban-integration-fixture.cjs'];assert.equal(typeof ban,'string');ban=rep(ban,'function committed(){',outer+'\nfunction committed(){');ban=rep(ban,"if(process.env.RANKING_CORE_BOOTSTRAP_TRIAL==='1')return false;","if(process.env.RANKING_CORE_BOOTSTRAP_TRIAL==='1'||!finalOuterCommitted(data,process.env.RANKING_FINAL_SCOPE))return false;");mods['./ban-integration-fixture.cjs']=ban;s=s.slice(0,start)+JSON.stringify(mods)+s.slice(end);j.files['live-stats.cjs']=s;
const bytes=Buffer.from(JSON.stringify(j)+'\n'),digest=sha(bytes);assert.equal(digest,'35d86d851760b0fd8678b99f0cc8f9cf9ddcd9b5866ce9db7c444129db792ee0');assert.equal(Object.keys(j.files).length,12);assert.ok(bytes.length<=2097152);for(const [k,v] of Object.entries(j.files))assert.ok(Buffer.byteLength(v)<=524288,k);fs.writeFileSync(out,bytes,{flag:'wx'});
// Copy only the reviewed fixture modules into a fresh isolated derived tree;
// each hash anchor is exact and only the baseline digest is changed.
const names=['bootstrap/bootstrap.cjs','staged/supervisor-guard.cjs','feeds/signed-feeds.cjs','operational/runtime-config.cjs','operational/runtime-controller.cjs','operational/service-status.cjs','compatibility/contract.cjs','compatibility/public-async-adapter.cjs','compatibility/reviewed-input-contract.cjs','activation/core-activation.cjs','operational-integrated/installer.cjs','operational-integrated/launcher.cjs'];
for(const n of names){const src=fs.readFileSync(path.join(dependencyRoot,n),'utf8').replace(/\r\n/g,'\n');let next=src;if(['activation/core-activation.cjs','operational-integrated/installer.cjs','operational-integrated/launcher.cjs'].includes(n))next=rep(src,'75dfe6bc39011d97629548c7ab83d6b27741e16c9fc781deb385376bebbe5dae',digest);if(n.endsWith('launcher.cjs'))next=rep(next,"(await boardHealth()).boardModule?.externalBoardOpen!==(mode==='installed')","(await boardHealth()).boardModule?.externalBoardOpen!==(mode==='installed'&&finalJournalCommitted())");if(n.endsWith('launcher.cjs'))next=rep(next,'function send(m){',`function finalJournalCommitted(){try{const j=JSON.parse(fs.readFileSync(path.join(root,'.final-install-fixture','journal.json'),'utf8'));return j.phase==='committed'&&j.scopeDigest===process.env.RANKING_FINAL_SCOPE&&j.token===marker.token}catch{return false}}\nfunction send(m){`);
 const dest=path.join(derivedRoot,n);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,next,{flag:'wx'});
}
console.log('FINAL OFFLINE baseline',digest,'files',Object.keys(j.files).length,'bytes',bytes.length,'live-stats',Buffer.byteLength(s));
