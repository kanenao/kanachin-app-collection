// One small shared snapshot of Nico's official ranking. No media or chat text, no home-server writes.
export const NICO_COUNTS_SOURCE417='https://live.nicovideo.jp/ranking';
const decode=v=>v.replace(/&quot;|&#34;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const count=v=>Number.isSafeInteger(v)&&v>=0?v:null;
export function parseNicoLiveCounts417(html,now=Date.now()){
 const tag=/<script\b[^>]*\bid=["']embedded-data["'][^>]*>/i.exec(String(html))?.[0],raw=tag&&/\bdata-props=["']([^"']*)["']/i.exec(tag)?.[1];if(!raw)return null;
 try{
  const d=JSON.parse(decode(raw)),r=d?.ranking;if(r?.statusCategory!=='onair'||!Array.isArray(r.userPrograms)||!Array.isArray(r.officialAndChannelPrograms))return null;
  const sourceAt=d.site?.serverTime;if(!Number.isSafeInteger(sourceAt)||sourceAt>now+30000||now-sourceAt>90000)return null;
  const rows=new Map(),conflicts=new Set();for(const x of [...r.userPrograms,...r.officialAndChannelPrograms].slice(0,150)){
   const p=x?.value;if(x?.type!=='seed'||p?.status!=='ON_AIR'||!/^lv\d{5,15}$/.test(p.nicoliveProgramId||''))continue;const begin=p.beginTime;
   if(!Number.isSafeInteger(begin)||begin<=0||begin*1000>sourceAt+30000)continue;
   const visitors=count(p.statistics?.watchCount),comments=count(p.statistics?.commentCount);if(visitors===null&&comments===null)continue;
   const row={id:p.nicoliveProgramId,startedAt:begin*1000,visitors,comments,observedAt:sourceAt},old=rows.get(row.id);if(old&&(old.startedAt!==row.startedAt||old.visitors!==row.visitors||old.comments!==row.comments)){conflicts.add(row.id);continue;}rows.set(row.id,row);
  }
  const entries=[...rows.values()].filter(r=>!conflicts.has(r.id));if(!entries.length)return null;return {status:'ok',source:NICO_COUNTS_SOURCE417,observedAt:sourceAt,checkedAt:now,entries};
 }catch{return null;}
}
