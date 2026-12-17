'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
function reserveExternal174(key,period,now=Date.now(),dir=process.env.RANKING_DATA_DIR||require('node:path').resolve(__dirname,'../..','data')){
 const fs=require('node:fs'),path=require('node:path');
 if(!/^[a-z0-9-]{1,50}$/.test(key)||!Number.isSafeInteger(period)||period<86400000||!Number.isSafeInteger(now)||now<0)return false;
 const file=path.join(dir,'external-roster-174-'+key+'.json'),lock=file+'.lock';
 try{fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(lock);}catch{return false;}
 try{let last=null;try{if(fs.statSync(file).size>1024)return false;const data=JSON.parse(fs.readFileSync(file,'utf8'));if(data.schema!==1||!Number.isSafeInteger(data.at)||data.at<0)return false;last=data.at;}catch(e){if(e.code!=='ENOENT')return false;}
 if(last!==null&&(now<last||now-last<period))return false;
 fs.writeFileSync(file+'.tmp',JSON.stringify({schema:1,at:now}),{mode:0o600});fs.renameSync(file+'.tmp',file);return true;
 }catch{return false;}finally{try{fs.rmdirSync(lock);}catch{}}
}
function patchExternal174(source){
 function once(a,b){if(source.split(a).length!==2)throw Error('external gate anchor: '+a.slice(0,100));source=source.replace(a,()=>b);}
 const old="const interval=90*60000;if(process.env.RANKING_OFFLINE_TEST==='1'||process.env.KICK_TEAM_REFERENCE_SYNC==='0')return interval;";
 once(old,"const interval=90*60000;if(process.env.RANKING_OFFLINE_TEST==='1'||process.env.KICK_TEAM_REFERENCE_SYNC!=='1')return interval;");
 const marker="const state=kickTeamState164(),team=KICK_TEAM_CATALOG_163[state.cursor],now=Date.now(),{month}=kickTeamMonth164(now);";
 once(marker,"if(!require('./details.cjs').reserveExternal174('shobon-team',7*86400000))return interval;"+marker);
 const off="const state=officialRosterState166(),source=officialRosterSources166[state.cursor];state.cursor=(state.cursor+1)%officialRosterSources166.length;";
 once(off,off+"\n if(!require('./details.cjs').reserveExternal174('official-'+source.kind,7*86400000))return delay;");
 return source;
}
function buildEmergency174(bundle){
 if(bundle.schema!==1||bundle.version!=='0.5.172')throw Error('wrong stable base');
 const files={...bundle.files};
 function once(s,a,b){if(s.split(a).length!==2)throw Error('anchor mismatch: '+a.slice(0,100));return s.replace(a,()=>b);}
 // Insert a production-only persistent site-wide request gate; retain existing parser/test factory.
 const d='function runKickReference161(rows,events){\n if(process.env.RANKING_OFFLINE_TEST===\'1\'||process.env.KICK_REFERENCE_SYNC===\'0\')return 15000;';
 files['details.cjs']=once(files['details.cjs'],d,reserveExternal174.toString()+"\nfunction runKickReference161(rows,events){\n if(process.env.RANKING_OFFLINE_TEST==='1'||process.env.KICK_REFERENCE_SYNC!=='1')return 3600000;\n if(!reserveExternal174('kicktrends',30*86400000))return 3600000;");
 files['details.cjs']+="\nmodule.exports.reserveExternal174=reserveExternal174;\n";
 files['details.cjs']+="\n"+patchExternal174.toString()+"\nmodule.exports.patchExternal174=patchExternal174;\n";
 let s=files['server.cjs'];
 s=once(s,"module._compile(source0,__filename);","source0=require('./details.cjs').patchExternal174(source0);module._compile(source0,__filename);");
 // Existing switch still disables all team sources when set to 0.
 s=s.replaceAll('0.5.172','0.5.174');
 files['server.cjs']=s;
 files['dashboard.html']=files['dashboard.html'].replaceAll('0.5.172','0.5.174');
 return {schema:1,version:'0.5.174',files};
}
module.exports={reserveExternal174,buildEmergency174};
if(require.main===module){const assert=require('node:assert/strict'),os=require('node:os');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gate174-'));try{const t=1800000000000,p=30*86400000;assert.equal(reserveExternal174('kicktrends',p,t,dir),true);assert.equal(reserveExternal174('kicktrends',p,t+1,dir),false);assert.equal(reserveExternal174('kicktrends',p,t+p-1,dir),false);assert.equal(reserveExternal174('kicktrends',p,t+p,dir),true);assert.equal(reserveExternal174('kicktrends',p,t,dir),false);assert.equal(reserveExternal174('official-test',7*86400000,t,dir),true);assert.equal(reserveExternal174('official-test',7*86400000,t+86400000,dir),false);fs.writeFileSync(path.join(dir,'external-roster-174-bad.json'),'bad');assert.equal(reserveExternal174('bad',p,t,dir),false);}finally{fs.rmSync(dir,{recursive:true,force:true});}const input=process.argv[2]||'live-ranking-updates/v0.5.172.json',output=process.argv[3]||'live-ranking-updates/v0.5.174-candidate.json';const raw=fs.readFileSync(input);assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),'1af0d2351db3b4277830a4b90819f79eca97a61213a90efe40010b6402b6a07d');const result=buildEmergency174(JSON.parse(raw));let total=0;for(const [name,s] of Object.entries(result.files)){const n=Buffer.byteLength(s);assert.ok(n<=512*1024,name+' exceeds limit');total+=n;if(name.endsWith('.cjs'))new vm.Script(s,{filename:name});}assert.ok(total<=2*1024*1024);fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log('Candidate generated; 8 gate tests, syntax and size checks passed. Stable not changed.');}
