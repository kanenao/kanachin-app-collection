'use strict';
// Official event list discovery; independent of the deployed update bundle.
function parseOfficialEventList(html) {
  if (typeof html !== 'string' || html.length > 4000000) throw Error('event list size or type');
  const list=html.match(/<ul\b[^>]*\bid\s*=\s*["']event-list["'][^>]*>([\s\S]*?)<\/ul\s*>/i);
  if(!list)throw Error('event list missing');
  const attr=(tag,key)=>tag?.match(new RegExp('\\s'+key+'\\s*=\\s*(["\\\'])(.*?)\\1','i'))?.[2]??'';
  const decode=s=>s.replace(/&(?:amp|quot|apos|lt|gt|nbsp|#\d+|#x[0-9a-f]+);/gi,m=>{
    const t=m.slice(1,-1).toLowerCase(),n=t.startsWith('#x')?parseInt(t.slice(2),16):t.startsWith('#')?Number(t.slice(1)):null;
    return n!==null?(Number.isInteger(n)&&n>=0&&n<=0x10ffff?String.fromCodePoint(n):m):({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '}[t]||m);
  });
  const rows=[],seen=new Set();
  for(const m of list[1].matchAll(/(<li\b[^>]*>)([\s\S]*?)<\/li\s*>/gi)){
    if(!attr(m[1],'class').split(/\s+/).includes('event-EventList_Item'))continue;
    const status=attr(m[1],'data-status');
    if(!['open','entry','preparing','ended'].includes(status))throw Error('unknown event status');
    const a=[...m[2].matchAll(/<a\b[^>]*>/gi)].map(x=>x[0]).find(x=>attr(x,'class').split(/\s+/).includes('event-Card'));
    const t=m[2].match(/<span\b[^>]*\bclass\s*=\s*["'][^"']*\bevent-Card_Title\b[^"']*["'][^>]*>([\s\S]*?)<\/span\s*>/i);
    const title=decode((t?.[1]||'').replace(/<[^>]*>/g,'')).trim();
    if(!a||!title)throw Error('incomplete event card');
    const url=decode(attr(a,'href'));
    const u=url.match(/^https:\/\/([a-z0-9.-]+)(\/[^?#\\\s]*)(?:\?[^#\\\s]*)?(?:#[^\\\s]*)?$/);
    if(!u||!['koken.nicovideo.jp','blog.nicovideo.jp','ch.nicovideo.jp','site.creator-support.nicovideo.jp','site.live.nicovideo.jp','audition.nicovideo.jp'].includes(u[1]))continue;
    const key=u[1]==='koken.nicovideo.jp'?u[2].match(/^\/campaign\/event\/([a-z0-9][a-z0-9_-]{1,100})\/?$/)?.[1]||null:null;
    const metric=key&&/^\d{6}-nicoadevent-/.test(key)?'advertising':key&&(/^\d{6}-giftevent-/.test(key)||/^\d{6}-kohaku-(aka|shiro)$/.test(key))?'gift':null;
    const id=key||'https://'+u[1]+u[2];
    if(seen.has(id))throw Error('duplicate event card');seen.add(id);
    rows.push({id,key,title,status,metric,url,rankingCandidate:metric?'https://audition.nicovideo.jp/capi/v1/auditions/'+key+'/rankings?limit=24&page=1&related_items=owned_contents':null});
  }
  if(!rows.length)throw Error('no usable event cards; retain last good');
  return rows;
}

function mergeOfficialEventList(previous,discovered,now){
  if(!Array.isArray(discovered)||!discovered.length||!Number.isFinite(now))throw Error('invalid discovery snapshot');
  const map=new Map((previous||[]).map(r=>[r.id,{...r,listed:false}]));
  for(const row of discovered){const old=map.get(row.id);map.set(row.id,{...old,...row,listed:true,firstSeenAt:old?.firstSeenAt??now,lastSeenAt:now});}
  return [...map.values()];
}

module.exports={parseOfficialEventList,mergeOfficialEventList};
