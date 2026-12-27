// Reuse only a session-verified sample already fetched by the public comment viewer.
// Return fixed expression counts. No raw messages, user IDs, quotes or free text.
const LABELS={hello:'あいさつ',cheer:'応援',laugh:'笑い',question:'質問',thanks:'感謝'};
const session=(p,id)=>p==='nico'?/^lv\d{5,15}$/.test(id):p==='kick'&&/^[a-z0-9_-]{1,40}$/.test(id);
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
export function editorialCommentSample551(d,now=Date.now()){
 if(d?.status!=='ok'||!session(d.p,d.id)||!int(d.start,1,now)||!int(d.checkedAt,d.start,now+5000)||now-d.checkedAt>15000||!Array.isArray(d.rows)||d.rows.length>30)return null;
 const rows=[],seen=new Set();for(const r of d.rows){if(!int(r?.at,Math.max(d.start,d.checkedAt-95000),d.checkedAt)||typeof r.body!=='string'||r.body.length>64)return null;const body=r.body.normalize('NFKC').trim();if(!body)continue;const k=r.at+'|'+body;if(seen.has(k))continue;seen.add(k);rows.push({at:r.at,body});}
 if(rows.length<8)return null;
 const counts={hello:0,cheer:0,laugh:0,question:0,thanks:0};
 for(const r of rows){const t=r.body.toLowerCase();
  // No inferred subject, allegation, identity, sensitive topic or event.
  if(/^(?:こんにちは|こんばんは|おはよう(?:ございます)?|こん(?:ばんは|にちは)?|hello|hi)[ー〜!！。\s]*$/u.test(t))counts.hello++;
  if(/^(?:がんばれ|頑張れ|がんばって|頑張って|応援してる|応援しています|ファイト)[ー〜!！。\s]*$/u.test(t))counts.cheer++;
  if(/^(?:w{2,}|草{1,}|笑{1,}|ｗ{2,}|lol)[!！。\s]*$/u.test(t))counts.laugh++;
  if(/[?？]$/u.test(t))counts.question++;
  if(/^(?:ありがとう(?:ございます)?|感謝|thanks|thank you)[ー〜!！。\s]*$/u.test(t))counts.thanks++;
 }
 const safe=Object.fromEntries(Object.entries(counts).filter(([,n])=>n>=3));
 return {p:d.p,id:d.id,start:d.start,n:rows.length,from:Math.min(...rows.map(x=>x.at)),to:Math.max(...rows.map(x=>x.at)),at:d.checkedAt,counts:safe,source:'public-comment-expression-sample-v1'};
}
export function validateEditorialComment551(x,now=Date.now()){
 const webhook=x?.source==='official-kick-webhook-expression-v1';
 if(!x||(!webhook&&x.source!=='public-comment-expression-sample-v1')||(webhook&&x.p!=='kick')||!session(x.p,x.id)||!int(x.start,1,now)||!int(x.n,8,webhook?100:30)||!int(x.from,x.start,now)||!int(x.to,x.from,now)||!int(x.at,x.to,now+5000)||now-x.at>180000||x.at-x.from>(webhook?90000:95000)||!x.counts||Array.isArray(x.counts)||typeof x.counts!=='object'||Object.keys(x.counts).some(k=>!Object.hasOwn(LABELS,k)||!int(x.counts[k],3,x.n)))return null;
 return {p:x.p,id:x.id,start:x.start,n:x.n,from:x.from,to:x.to,at:x.at,counts:Object.fromEntries(Object.entries(x.counts)),source:x.source};
}
export function editorialCommentMemory551(clock=Date.now){
 const map=new Map();
 const trim=now=>{for(const [k,v] of map)if(!validateEditorialComment551(v,now))map.delete(k);while(map.size>150)map.delete(map.keys().next().value);};
 return {record(raw){const now=clock(),x=validateEditorialComment551(raw,now);if(!x||x.source!=='public-comment-expression-sample-v1')return false;trim(now);const key=x.p+'|'+x.id+'|'+x.start,old=map.get(key);if(old&&old.at>=x.at)return false;map.delete(key);map.set(key,x);trim(now);return true;},read(){trim(clock());return [...map.values()];}};
}
export function safeEditorialThumb551(raw,start,now=Date.now()){
 if(!raw||raw.source!=='official-saved-static-v1'||raw.start!==start||!int(start,1,now)||!int(raw.at,start,now+5000)||now-raw.at>180000||!int(raw.count,0,1000000))return null;
 if(raw.count===0){if(raw.firstAt!==null||raw.lastAt!==null)return null;}
 else if(!int(raw.firstAt,start,raw.at)||!int(raw.lastAt,raw.firstAt,raw.at)||raw.count>1&&raw.firstAt===raw.lastAt)return null;
 return {start,at:raw.at,count:raw.count,firstAt:raw.firstAt,lastAt:raw.lastAt,source:raw.source};
}
