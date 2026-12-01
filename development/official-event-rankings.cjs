'use strict';
function parseRankingPage(raw,limit=24){
 const v=typeof raw==='string'?JSON.parse(raw):raw,d=v?.data;
 if(v?.meta?.status!==200||!Array.isArray(d?.entry_items)||!Number.isSafeInteger(d.total_count)||d.total_count<0||d.total_count>3000||d.entry_items.length>limit)throw Error('ranking schema');
 const rows=[],ids=new Set();
 const image=(u,hosts)=>typeof u==='string'&&u.length<2048&&hosts.some(h=>u.startsWith('https://'+h+'/')||u.startsWith('https://'+h+'?'))&&!/[\\\s]/.test(u)?u:null;
 for(const x of d.entry_items){
  if(x?.item_type!=='user'||x.status!=='enable')continue;
  const userId=String(x.item_id??'');
  if(!/^[1-9]\d{0,14}$/.test(userId)||ids.has(userId)||typeof x.name!=='string'||!x.name.trim()||!Number.isSafeInteger(x.rank)||x.rank<1||x.rank>d.total_count||!Number.isSafeInteger(x.total_score)||x.total_score<0)throw Error('invalid or duplicate entry');
  ids.add(userId);
  const live=(Array.isArray(x.related_items?.owned_contents)?x.related_items.owned_contents:[]).filter(c=>c?.content_type==='live'&&/^lv\d+$/.test(c.content_id||'')&&['onair','reserved','timeshift','past'].includes(c.live_status)).map(c=>({id:c.content_id,title:typeof c.title==='string'?c.title.slice(0,300):'',status:c.live_status,startTime:Number.isFinite(Date.parse(c.start_time))?c.start_time:null,thumbnail:image(c.thumbnail_url,['asset1.dlive.nicovideo.jp','asset2.dlive.nicovideo.jp','listing-thumbnail.live.nicovideo.jp','nicolive.cdn.nimg.jp'])}));
  rows.push({userId,name:x.name.trim().slice(0,150),rank:x.rank,points:x.total_score,icon:image(x.thumbnail_url,['img.nicoprofile.nimg.jp']),live:live.find(c=>c.status==='onair')||live[0]||null});
 }
 return {total:d.total_count,rawCount:d.entry_items.length,rows};
}

async function collectRanking(event,readPage,clock=Date.now){
 if(!event?.listed||event.status!=='open'||!['gift','advertising'].includes(event.metric)||!/^(\d{6}-(nicoadevent-|giftevent-)[a-z0-9_-]+|\d{6}-kohaku-(aka|shiro))$/.test(event.key||''))throw Error('event not eligible');
 let total=null,rawCount=0;const rows=[],ids=new Set();
 for(let page=1;page<=125;page++){
  const url='https://audition.nicovideo.jp/capi/v1/auditions/'+event.key+'/rankings?limit=24&page='+page+'&related_items=owned_contents';
  const p=parseRankingPage(await readPage(url));
  if(total===null)total=p.total;
  if(total!==p.total||p.rawCount!==Math.min(24,total-rawCount))throw Error('pagination changed');
  rawCount+=p.rawCount;
  for(const r of p.rows){if(ids.has(r.userId))throw Error('duplicate across pages');ids.add(r.userId);rows.push(r);}
  if(rawCount===total)return {key:event.key,metric:event.metric,checkedAt:clock(),totalCount:total,rows:rows.sort((a,b)=>a.rank-b.rank),complete:true};
 }
 throw Error('pagination limit');
}

function compareRankings(previous,current){
 if(!current?.complete)throw Error('incomplete snapshot');
 const comparable=previous?.complete&&previous.key===current.key&&previous.metric===current.metric&&previous.checkedAt<current.checkedAt&&current.checkedAt-previous.checkedAt<=900000;
 const old=new Map((comparable?previous.rows:[]).map(r=>[r.userId,r]));
 return current.rows.map(r=>{const p=old.get(r.userId);return {...r,movement:!comparable?'WAIT':!p?'NEW':p.rank>r.rank?'UP':p.rank<r.rank?'DOWN':'KEEP',previousRank:p?.rank??null,deltaPoints:p?r.points-p.points:null};});
}
module.exports={parseRankingPage,collectRanking,compareRankings};
