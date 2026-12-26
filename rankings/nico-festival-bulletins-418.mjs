// Fast read-only extraction of explicit results from official text. Ambiguous prose goes to later AI review, never guesses.
import {AWARD_CATEGORIES412,AWARD_NOMINATIONS389} from './award-nominations.mjs';
import {FESTIVAL_ID416,FESTIVAL_WATCH416,FESTIVAL_START416,FESTIVAL_END416,festivalSetlist416} from './nico-festival-results-416.mjs';
export const FESTIVAL_NEWS418='https://blog.nicovideo.jp/niconews/18418';
const decode=v=>String(v??'').replace(/&(?:quot|amp|lt|gt|apos|#39|#34|nbsp|#\d{1,6}|#x[0-9a-fA-F]{1,6});/g,x=>{const fixed={'&quot;':'"','&amp;':'&','&lt;':'<','&gt;':'>','&apos;':"'",'&#39;':"'",'&#34;':'"','&nbsp;':' '};if(x in fixed)return fixed[x];const n=x.startsWith('&#x')?parseInt(x.slice(3,-1),16):parseInt(x.slice(2,-1),10);return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):'';});
const normalize=v=>String(v||'').normalize('NFKC').replace(/\s+/g,' ').trim();
const cleanLines=raw=>decode(String(raw||'').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<br\s*\/?>|<\/(?:p|div|li|h[1-6]|tr|section)>/gi,'\n').replace(/<[^>]*>/g,'')).split(/\r?\n/).map(normalize).filter(x=>x&&x.length<=200);
export function officialFestivalLines418(html,source){
 if(typeof html!=='string'||html.length>1800000)return null;
 if(source===FESTIVAL_WATCH416){try{const raw=/<script\b[^>]*\bid=["']embedded-data["'][^>]*>/i.exec(html)?.[0],props=raw&&/\bdata-props=["']([^"']*)["']/i.exec(raw)?.[1],p=JSON.parse(decode(props)).program;if(p?.nicoliveProgramId!==FESTIVAL_ID416)return null;return cleanLines(typeof p.description==='string'?p.description:p.description?.value);}catch{return null;}}
 if(source===FESTIVAL_NEWS418){const article=/<article\b[^>]*class=["'][^"']*article-wrap[^"']*["'][^>]*>([\s\S]*?)<\/article>/i.exec(html)?.[1];return article?cleanLines(article):null;}
 return null;
}
const side=v=>v==='紅組'?'red':v==='白組'?'white':'draw',knownCategories=new Map(AWARD_CATEGORIES412.map(([name])=>[normalize(name),name]));
const allowedNominees=new Map(AWARD_NOMINATIONS389.find(x=>x.year===2026).nominees.map(n=>[normalize(n.name),n.name]));
const point=v=>/^\d{1,3}$/.test(v||'')?Number(v):undefined;
export function parseFestivalBulletins418(lines,source,setlist,now=Date.now()){
 const out={rounds:[],awards:[],current:null,final:null};
 if(![FESTIVAL_WATCH416,FESTIVAL_NEWS418].includes(source)||!Array.isArray(lines)||now<FESTIVAL_START416||now>FESTIVAL_END416+10800000)return out;
 const fixtures=festivalSetlist416(setlist),performers=fixtures.flatMap(r=>['red','white'].map(team=>({...r[team],round:r.round,team})));
 for(let i=0;i<lines.length;i++){const raw=lines[i];let l=normalize(raw).replace(/^(?:\[速報\]|【速報】|\[結果\]|【結果】)\s*/,'');
  let m=/^第\s*(\d{1,2})\s*回戦\s*(?:(?:結果|勝敗)\s*:\s*)?(紅組|白組|引き分け|引分)\s*(?:の)?\s*(勝利|勝ち|引き分け)?\s*(?:[、, ]*\(?\s*(\d{1,3})\s*(?:pt|ポイント)\s*\)?)?\s*[。!]?$/i.exec(l);
  if(m&&Number(m[1])>=1&&Number(m[1])<=25&&(m[3]||m[2]==='引き分け'||m[2]==='引分')){const winner=side(m[2]);const row={round:Number(m[1]),winner,source,confirmedAt:now};if(winner!=='draw'&&point(m[4])!==undefined)row.points=point(m[4]);out.rounds.push(row);continue;}
  m=/^紅白(?:歌枠合戦)?\s*最終結果\s*:\s*紅組\s*(\d{1,3})\s*(?:pt|ポイント)\s*[、,/ ]+\s*白組\s*(\d{1,3})\s*(?:pt|ポイント)\s*[、,/ ]+\s*(紅組|白組|引き分け|引分)\s*(?:優勝|勝利)?\s*[。!]?$/i.exec(l);
  if(m){const redPoints=point(m[1]),whitePoints=point(m[2]),winner=side(m[3]);if(winner==='red'?redPoints>whitePoints:winner==='white'?whitePoints>redPoints:redPoints===whitePoints)out.final={winner,redPoints,whitePoints,source,confirmedAt:now};continue;}
  m=/^(.{2,45}?)\s*[: ]\s*(?:受賞者|受賞)\s*:\s*(.{1,100})$/.exec(l);if(!m&&knownCategories.has(l)&&i+1<lines.length){const next=/^(?:受賞者|受賞)\s*:\s*(.{1,100})$/.exec(normalize(lines[i+1]));if(next)m=[null,l,next[1]];}
  if(m){const category=knownCategories.get(normalize(m[1])),name=allowedNominees.get(normalize(m[2]));if(category&&name)out.awards.push({category,name,source,confirmedAt:now});continue;}
  if(source!==FESTIVAL_WATCH416)continue;
  m=/^(?:現在の歌唱者|現在歌唱中|歌唱中の出演者)\s*:\s*(.{1,100})$/.exec(l);
  if(m){const name=normalize(m[1]),matches=performers.filter(r=>normalize(r.name)===name);if(matches.length===1){const r=matches[0];out.current={kind:'singing',round:r.round,team:r.team,performer:r.name,source,confirmedAt:now};}continue;}
  m=/^(?:現在発表中の賞|現在の発表部門)\s*:\s*(.{1,45})$/.exec(l);
  if(m){const category=knownCategories.get(normalize(m[1]));if(category)out.current={kind:'award',category,source,confirmedAt:now};}
 }
 // Duplicate contradictory round results in the same source are not auto-published.
 out.rounds=out.rounds.filter((r,i,a)=>a.filter(x=>x.round===r.round).every(x=>x.winner===r.winner&&x.points===r.points)&&a.findIndex(x=>x.round===r.round)===i);
 out.awards=out.awards.filter((r,i,a)=>a.findIndex(x=>x.category===r.category&&x.name===r.name)===i);return out;
}
export function mergeFestivalBulletins418(prior,items,now){
 const rounds=new Map((prior?.rounds||[]).map(r=>[r.round,r])),awards=new Map((prior?.awards||[]).map(r=>[r.category+'|'+r.name,r]));let final=prior?.final||null,current=prior?.current||null,checkedAt=prior?.checkedAt||null;const conflicts=new Set(prior?.conflicts||[]);let finalConflict=prior?.finalConflict===true;
 for(const parsed of items){if(!parsed)continue;checkedAt=now;for(const r of parsed.rounds){if(conflicts.has(r.round))continue;const old=rounds.get(r.round);if(old&&(old.winner!==r.winner||old.points!==undefined&&r.points!==undefined&&old.points!==r.points)){rounds.delete(r.round);conflicts.add(r.round);continue;}if(!old||old.points===undefined&&r.points!==undefined)rounds.set(r.round,r);}for(const a of parsed.awards){const key=a.category+'|'+a.name;if(!awards.has(key))awards.set(key,a);}if(parsed.final&&!finalConflict){if(final&&(final.winner!==parsed.final.winner||final.redPoints!==parsed.final.redPoints||final.whitePoints!==parsed.final.whitePoints)){final=null;finalConflict=true;}else if(!final)final=parsed.final;}if(parsed.current){const key=x=>JSON.stringify([x.kind,x.round,x.team,x.performer,x.song,x.category,x.recipient,x.source]);if(!current||key(parsed.current)!==key(current))current=parsed.current;}}
 return {checkedAt,lastAttempt:now,rounds:[...rounds.values()],awards:[...awards.values()],final,current,conflicts:[...conflicts],finalConflict};
}
