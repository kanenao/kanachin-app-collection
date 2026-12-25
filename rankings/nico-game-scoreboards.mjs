// Official game-score results are published as images, not donation-point standings.
// Read only the explicitly identified official article and matching result headings.
export const GAME_SCORE_ARTICLE395='https://blog.nicovideo.jp/niconews/17825';
const labels395={total:'全体累計獲得pt',broadcast:'放送者スコアランキング',viewer:'視聴者スコアランキング'};
function plain395(v){return String(v).replace(/<[^>]*>/g,'').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/g,'&').trim();}
function image395(v){
 try{const u=new URL(v);return u.protocol==='https:'&&u.hostname==='blog.nicovideo.jp'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/(?:niconews\/)?wp-content\/uploads\/20\d{2}\/\d{2}\/[a-z0-9_-]+\.(png|jpe?g|webp)$/i.test(u.pathname)?u.href:null;}catch{return null;}
}
function day395(s,card,now){
 const m=/※?\s*(?:(\d{1,2})月)?(\d{1,2})日\s*(?:時点|更新|現在)/.exec(s);if(!m)return null;
 const jst=t=>new Date(t+9*3600000).toISOString().slice(0,10);
 const start=card.start,end=card.end;if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end-start>45*86400000)return null;
 const first=Date.parse(jst(start)+'T00:00:00Z'),last=Date.parse(jst(Math.min(now,end))+'T00:00:00Z'),matches=[];
 for(let t=first;t<=last;t+=86400000){const d=new Date(t);if(d.getUTCDate()===Number(m[2])&&(!m[1]||d.getUTCMonth()+1===Number(m[1])))matches.push(d.toISOString().slice(0,10));}
 return matches.length===1?matches[0]:null;
}
export function parseOfficialGameScores395(card,html,now=Date.now()){
 if(card?.url!==GAME_SCORE_ARTICLE395||card.source!=='ニコニコ公式イベント一覧'||card.period!=='active'||typeof html!=='string')return null;
 const findings=new Map(),duplicates=new Set();
 for(const m of html.slice(0,2097152).matchAll(/<h3\b[^>]*>([\s\S]{1,600}?)<\/h3\s*>\s*(<img\b[^>]{1,4096}>)/gi)){
  const title=plain395(m[1]),kind=Object.keys(labels395).find(k=>title.startsWith(labels395[k]));if(!kind)continue;
  if(kind!=='total'&&!/【(?:中間結果|最終結果|結果)】/.test(title))continue;
  const url=image395(/\bsrc\s*=\s*["']([^"']+)["']/i.exec(m[2])?.[1]),date=day395(title,card,now);if(!url||!date)continue;
  if(findings.has(kind))duplicates.add(kind);else findings.set(kind,{kind,date,imageUrl:url,stage:kind==='total'?'aggregate':title.includes('中間結果')?'interim':'final'});
 }
 for(const k of duplicates)findings.delete(k);
 if(!findings.size)return null;
 return {url:card.url,source:'ニコニコ公式記事・ゲームスコア',checkedAt:now,entries:[...findings.values()]};
}
