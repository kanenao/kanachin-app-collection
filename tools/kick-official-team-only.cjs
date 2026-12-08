'use strict';
// v0.5.172 legacy server candidate. Offline generator, not an installer.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function officialOnlyRuntime(source){
 function edit(a,b){if(source.split(a).length!==2)throw Error('official team anchor: '+a.slice(0,90));source=source.replace(a,()=>b);}
 // No third-party team polling, including previously cached seeds.
 edit("schedule('kick-team-reference',updateKickTeam164,5400000);","");
 edit("kickTeams:kickTeams152(id),kickTeamSource:'参考所属：ショボンKICKランキング掲載情報（実際の所属・脱退は未確定）'","kickTeams:[],kickTeamSource:'公式名簿取得待ち'");
 edit("officialRosterApply166(kickTeams152(row.kickBroadcasterId),row.id,officialRosterState166())","officialRosterApply166([],row.id,officialRosterState166())");
 edit("affiliation.verified.length?'チーム公式名簿＋参考情報':'参考掲載情報（公式未確認）'","affiliation.verified.length?'チーム公式名簿':'公式名簿未確認'");
 const a=source.indexOf('function officialRosterApply166('),b=source.indexOf('async function updateOfficialRoster166()',a);
 if(a<0||b<0)throw Error('official roster apply anchor');
 source=source.slice(0,a)+`function officialRosterApply166(reference,slug,state,now=Date.now()){
 const verified=[];if(typeof slug!=='string'||!/^[a-z0-9_-]{1,40}$/i.test(slug))return {teams:[],verified};slug=slug.toLowerCase();
 for(const source of officialRosterSources166)for(const name of source.teams){const v=state?.teams?.[name];if(v&&Number.isFinite(v.checkedAt)&&v.checkedAt<=now&&now-v.checkedAt<=7*86400000&&Array.isArray(v.active)&&v.active.includes(slug))verified.push(name);}
 return {teams:[...new Set(verified)],verified:[...new Set(verified)]};
}
`+source.slice(b);
 // Decouple official team sync from the retired third-party setting.
 edit("const delay=3*3600000;if(process.env.RANKING_OFFLINE_TEST==='1'||process.env.KICK_TEAM_REFERENCE_SYNC==='0')return delay;","const delay=8*3600000;if(process.env.RANKING_OFFLINE_TEST==='1'||process.env.KICK_TEAM_OFFICIAL_SYNC==='0')return delay;");
 edit("if(raw.cursor===0||raw.cursor===1)state.cursor=raw.cursor;","if(Number.isInteger(raw.cursor)&&raw.cursor>=0&&raw.cursor<officialRosterSources166.length)state.cursor=raw.cursor;");
 edit("{url:'https://www.ufkkjp.com/skippers',kind:'skippers',teams:['スキッパーズ','スキッパーズ2']}","{url:'https://www.ufkkjp.com/skippers',kind:'skippers',teams:['スキッパーズ','スキッパーズ2']},\n {url:'https://asukkers.vercel.app/members',kind:'asukkers',teams:['アスッカーズ']}");
 // Only links explicitly labeled Kick in member-heading sections; never infer from bios.
 edit("if(kind==='rhap'&&title.includes('ラプッカーズ'))",`if(kind==='asukkers'&&title.includes('メンバー紹介')&&title.includes('アスッカーズ')){
  const main=clean.match(/<main\\b[^>]*>([\\s\\S]*?)<\\/main\\s*>/i)?.[1];if(!main)return null;
  const hs=[...main.matchAll(/<h3\\b[^>]*>[\\s\\S]*?<\\/h3\\s*>/gi)],ids=new Set();
  for(let i=0;i<hs.length;i++){const body=main.slice(hs[i].index+hs[i][0].length,hs[i+1]?.index??main.length),links=new Set();
   for(const m of body.matchAll(/<a\\b[^>]*\\bhref\\s*=\\s*["']([^"']+)["'][^>]*>([\\s\\S]*?)<\\/a\\s*>/gi)){if(officialRosterText166(m[2]).toLowerCase()!=='kick')continue;try{const u=new URL(m[1].replace(/&amp;/g,'&'));if(u.origin==='https://kick.com'&&!u.username&&!u.password&&/^\\/[a-z0-9_-]{1,40}\\/?$/i.test(u.pathname)&&!['privacy','terms','categories','login','register'].includes(u.pathname.split('/')[1].toLowerCase()))links.add(u.pathname.split('/')[1].toLowerCase());}catch{}}
   if(links.size>1)return null;for(const id of links)ids.add(id);
  }return ids.size>=3&&ids.size<=50?{'アスッカーズ':[...ids].sort()}:null;
 }
 if(kind==='rhap'&&title.includes('ラプッカーズ'))`);
 // Avoid rapid retry after permission or rate-limit responses; keep cache.
 edit("if(!r.ok)throw Error('HTTP '+r.status);const reader=r.body?.getReader();","if(!r.ok){if([403,429].includes(r.status)){await r.body?.cancel();const ra=r.headers.get('retry-after'),n=ra&&/^\\d+$/.test(ra)?Number(ra)*1000:ra?Date.parse(ra)-Date.now():0;return Math.max(24*3600000,Number.isFinite(n)?n:0);}throw Error('HTTP '+r.status);}const reader=r.body?.getReader();");
 return source;
}
function patchBundleServer(source){
 const anchor='module._compile(source0,__filename);';
 if(source.split(anchor).length!==2)throw Error('bundle compile anchor');
 return source.replace(anchor,()=>`source0=(${officialOnlyRuntime.toString()})(source0);\n`+anchor);
}
module.exports={officialOnlyRuntime,patchBundleServer};
if(require.main===module){const [input,output]=process.argv.slice(2);if(!input||!output||path.resolve(input)===path.resolve(output))throw Error('Usage: node kick-official-team-only.cjs <v0.5.172.json> <new-server.cjs>');const bundle=JSON.parse(fs.readFileSync(input,'utf8'));if(bundle.version!=='0.5.172')throw Error('unsupported version');const patched=patchBundleServer(bundle.files['server.cjs']);new vm.Script(patched);fs.writeFileSync(output,patched,{flag:'wx'});console.log('Candidate server.cjs written; not installed.');}
