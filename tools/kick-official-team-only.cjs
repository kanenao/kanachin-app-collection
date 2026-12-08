'use strict';
// v0.5.172 legacy server candidate. Offline generator, not an installer.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function officialOnlyRuntime(source){
 function edit(a,b){if(source.split(a).length!==2)throw Error('official team anchor: '+a.slice(0,90));source=source.replace(a,()=>b);}

 // Muhouchitai official member page: JSON-LD and noscript roster must match; check cards when present.
 edit("function officialRosterParse166(html,kind){","function parseMuhouchitai(html){\n if(typeof html!=='string'||html.length>6000000||!/<\\/html\\s*>/i.test(html))return null;\n const canonical=[...html.matchAll(/<link\\b[^>]*>/gi)].filter(m=>/\\brel=[\"']canonical[\"']/i.test(m[0])).map(m=>/\\bhref=[\"']([^\"']+)[\"']/i.exec(m[0])?.[1]);\n if(canonical.length!==1||canonical[0]!=='https://muhouchitai.com/members')return null;\n const slug=v=>{const m=typeof v==='string'&&/^https:\\/\\/kick\\.com\\/([a-z0-9_-]{1,40})\\/?$/i.exec(v);const s=m?m[1].toLowerCase():'';return ['privacy','terms','categories','login','register'].includes(s)?'':s;};\n const lists=[];for(const m of html.matchAll(/<script\\b[^>]*\\btype=[\"']application\\/ld\\+json[\"'][^>]*>([\\s\\S]*?)<\\/script\\s*>/gi)){try{const d=JSON.parse(m[1]);if(d?.['@type']==='ItemList'&&d.name==='無法地帯 メンバー')lists.push(d);}catch{}}\n if(lists.length!==1)return null;const rows=lists[0].itemListElement;if(!Array.isArray(rows)||rows.length<3||rows.length>50)return null;\n const ids=rows.map((r,i)=>r?.['@type']==='ListItem'&&r.position===i+1&&r.item?.['@type']==='Person'&&r.item?.memberOf?.['@id']==='https://muhouchitai.com/#org'?slug(r.item.url):'');\n if(ids.some(x=>!x)||new Set(ids).size!==ids.length)return null;\n const ns=html.match(/<noscript\\b[^>]*>([\\s\\S]*?)<\\/noscript\\s*>/i)?.[1];if(!ns||!ns.includes('無法地帯 メンバー'))return null;\n const linked=[...ns.matchAll(/<a\\b[^>]*\\bhref=[\"']([^\"']+)[\"']/gi)].map(m=>slug(m[1])).filter(Boolean);\n if(linked.length!==ids.length||[...linked].sort().join(',')!==[...ids].sort().join(','))return null;\n const cards=[...html.matchAll(/<article\\b[^>]*\\bdata-k=[\"']([^\"']+)[\"'][^>]*>([\\s\\S]*?)<\\/article\\s*>/gi)];\n if(cards.length){const values=cards.map(m=>{const id=slug('https://kick.com/'+m[1]);const href=/<a\\b[^>]*\\bclass=[\"'][^\"']*\\bw-link\\b[^\"']*[\"'][^>]*\\bhref=[\"']([^\"']+)[\"']/i.exec(m[2])?.[1];return href&&slug(href)===id?id:'';});if(values.length!==ids.length||values.some(x=>!x)||values.sort().join(',')!==[...ids].sort().join(','))return null;}\n return {'無法地帯':ids.sort()};\n}\nfunction officialRosterParse166(html,kind){\n if(kind==='muhouchitai')return parseMuhouchitai(html);");

 // Honryu: check organization roster against rendered member cards, excluding footer and SNS.
 edit("function parseMuhouchitai(html){","function parseHonryu(html){\n if(typeof html!=='string'||html.length>6000000||!/<\\/html\\s*>/i.test(html))return null;\n const canonical=[...html.matchAll(/<link\\b[^>]*>/gi)].filter(m=>/\\brel=[\"']canonical[\"']/i.test(m[0])).map(m=>/\\bhref=[\"']([^\"']+)[\"']/i.exec(m[0])?.[1]);\n if(canonical.length!==1||canonical[0]!=='https://honryukirakkers.com/members')return null;\n const orgs=[];for(const m of html.matchAll(/<script\\b[^>]*\\btype=[\"']application\\/ld\\+json[\"'][^>]*>([\\s\\S]*?)<\\/script\\s*>/gi)){try{const d=JSON.parse(m[1]);for(const o of Array.isArray(d['@graph'])?d['@graph']: [d])if(o?.['@type']==='Organization'&&o['@id']==='https://honryukirakkers.com/#team'&&o.name==='本流キラッカーズ')orgs.push(o);}catch{}}\n if(orgs.length!==1||!Array.isArray(orgs[0].member)||orgs[0].member.length<3||orgs[0].member.length>50)return null;\n const members=orgs[0].member,expected=new Set();for(const p of members){const id=/^https:\\/\\/honryukirakkers\\.com\\/members\\/([a-z0-9_-]{1,60})$/.exec(p?.url||'')?.[1];if(p?.['@type']!=='Person'||!id||expected.has(id))return null;expected.add(id);}\n const main=/<main\\b[^>]*>([\\s\\S]*?)<\\/main\\s*>/i.exec(html)?.[1];if(!main)return null;\n const list=/<ul\\b[^>]*\\bdata-member-order-list=[\"']members[\"'][^>]*>/i.exec(main);if(!list)return null;\n const section=main.slice(list.index+list[0].length);const cards=[...section.matchAll(/<li\\b[^>]*\\bdata-member-order-slug=[\"']([a-z0-9_-]{1,60})[\"'][^>]*>/gi)];if(cards.length!==expected.size)return null;\n const ids=new Set(),seen=new Set();for(let i=0;i<cards.length;i++){const c=cards[i],key=c[1];if(!expected.has(key)||seen.has(key))return null;seen.add(key);const block=section.slice(c.index+c[0].length,cards[i+1]?.index??section.length);const href=/<a\\b[^>]*\\bhref=[\"']\\/members\\/([a-z0-9_-]{1,60})[\"']/i.exec(block)?.[1];if(href!==key)return null;const values=[...block.matchAll(/<p\\b[^>]*>\\s*kick\\.com\\/([a-z0-9_-]{1,40})\\s*<\\/p\\s*>/gi)].map(m=>m[1].toLowerCase());if(values.length!==1||ids.has(values[0])||['privacy','terms','categories','login','register'].includes(values[0]))return null;ids.add(values[0]);}\n return {'本流キラッカーズ':[...ids].sort()};\n}\nfunction parseMuhouchitai(html){");
 edit("if(kind==='muhouchitai')return parseMuhouchitai(html);","if(kind==='honryu')return parseHonryu(html);\n if(kind==='muhouchitai')return parseMuhouchitai(html);");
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
 edit("{url:'https://www.ufkkjp.com/skippers',kind:'skippers',teams:['スキッパーズ','スキッパーズ2']}","{url:'https://www.ufkkjp.com/skippers',kind:'skippers',teams:['スキッパーズ','スキッパーズ2']},\n {url:'https://asukkers.vercel.app/members',kind:'asukkers',teams:['アスッカーズ']} ,\n {url:'https://muhouchitai.com/members',kind:'muhouchitai',teams:['無法地帯']},\n {url:'https://honryukirakkers.com/members',kind:'honryu',teams:['本流キラッカーズ']}");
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
