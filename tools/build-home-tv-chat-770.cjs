'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const BASE_SHA='c88672a040fdc3020d2665134e6973910bbb9d207428003ecad2c40636e66f8b';
const OUT='live-ranking-updates/candidates/v1.4.3-tv-shared-chat.json';
function buildHomeTvChat770(raw,home){
 assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),BASE_SHA,'exact stable home predecessor');
 const b=JSON.parse(raw);assert.equal(b.version,'1.4.2');assert.equal(b.schema,1);assert.equal(Object.keys(b.files).length,12);
 home=home.replace(/\r\n/g,'\n');assert.ok(!b.files['live-stats.cjs'].includes('tv-shared-chat-v1.sqlite'));
 const embed='\n// Dedicated home shared chat candidate; retained original bundle file list.\nconst tvHomeModule770=(()=>{const module={exports:{}};\n'+home+'\nreturn module.exports;})();\nmodule.exports.homeTvChatHttp770=tvHomeModule770.homeTvChatHttp770;module.exports.startTvChatCleanup770=tvHomeModule770.startTvChatCleanup770;\nconst priorTvChatSource770=module.exports.activeGiftSource193;\nmodule.exports.activeGiftSource193=function(source){const s=priorTvChatSource770(source),anchor="if(p===\\\'/api/internal/board-v1\\\')";if(s.split(anchor).length!==2)throw Error("tv chat route anchor changed");return s.replace(anchor,"if(p===\\\'/api/internal/tv-shared-chat-v1\\\'){require(\\\'./live-stats.cjs\\\').homeTvChatHttp770(req,res);return;}"+anchor)+"\\nif(require.main===module)require(\\\'./live-stats.cjs\\\').startTvChatCleanup770();\\n";};\n';
 b.files['live-stats.cjs']+=embed;
 b.version='1.4.3';for(const k of Object.keys(b.files)){b.files[k]=b.files[k].replaceAll('1.4.2','1.4.3');assert.ok(Buffer.byteLength(b.files[k])<=512*1024,k);}
 const out=JSON.stringify(b);assert.ok(Buffer.byteLength(out)<=2*1024*1024);return out;
}
if(require.main===module){const root=path.resolve(__dirname,'..'),out=process.argv[2]||path.join(root,OUT),raw=fs.readFileSync(path.join(root,'live-ranking-updates/v1.4.2.json')),home=fs.readFileSync(path.join(root,'rankings/tv-shared-chat-home-770.cjs'),'utf8'),candidate=buildHomeTvChat770(raw,home);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,candidate);console.log('candidate only',crypto.createHash('sha256').update(candidate).digest('hex'),Buffer.byteLength(candidate));}
module.exports={buildHomeTvChat770,BASE_SHA,OUT};
