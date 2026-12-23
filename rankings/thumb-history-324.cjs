'use strict';
// The immutable v193 server required a live row even when a before
// parameter was available. Patch the generated runtime for archived sessions.
function patchThumbHistory324(source,patch){
 const from="if(p==='/api/thumb-history'||p==='/api/thumb-history-image'){const kind=u.searchParams.get('platform'),id=u.searchParams.get('id');if(!['niconico','kick'].includes(kind)||!validId(kind,id))return send(req,res,{},400);const row=snapshot[kind+'Stale']===false?snapshot[kind].find(r=>r.id===id):null;if(!row)return send(req,res,{},404);const history=require('./image-relay.cjs').thumbHistory175;if(p==='/api/thumb-history')return send(req,res,history.list(kind,row,Number(u.searchParams.get('before'))));const frame=u.searchParams.get('frame');";
 const to="if(p==='/api/thumb-history'||p==='/api/thumb-history-image'){const kind=u.searchParams.get('platform'),id=u.searchParams.get('id'),startRaw=u.searchParams.get('start'),beforeRaw=u.searchParams.get('before'),afterRaw=u.searchParams.get('after'),order=u.searchParams.get('order'),image=p==='/api/thumb-history-image',stamp=s=>/^\\d{13}$/.test(s||'')&&Number.isSafeInteger(Number(s))&&Number(s)>0,validStart=s=>stamp(s)&&Number(s)<=Date.now();if(!['niconico','kick'].includes(kind)||!validId(kind,id)||startRaw!==null&&!validStart(startRaw)||beforeRaw!==null&&(!stamp(beforeRaw)||image)||afterRaw!==null&&(!stamp(afterRaw)||image)||beforeRaw!==null&&afterRaw!==null||order!==null&&(!['asc','desc'].includes(order)||image||beforeRaw!==null||afterRaw!==null))return send(req,res,{},400);const row=startRaw!==null?{id,startedAt:Number(startRaw)}:snapshot[kind+'Stale']===false?snapshot[kind].find(r=>r.id===id):null;if(!row)return send(req,res,{},404);const history=require('./image-relay.cjs').thumbHistory175;if(!image){const previous=beforeRaw===null?null:Number(beforeRaw),next=afterRaw===null?null:Number(afterRaw);return send(req,res,history.list(kind,row,previous,next,order==='asc'));}const frame=u.searchParams.get('frame');";
 patch(from,to);
}
// Keep the SQLite write/retention/compression logic exactly as before.
// Existing callers still receive the latest 120 when no cursor is specified.
function patchThumbDetails324(s){
 const start=s.indexOf(' function list(kind,row,before){const k=key(kind,row),startedAt=k?Number(k.split(\'|\')[2]):null,empty=');
 const end=s.indexOf(' function get(kind,row,id){',start);
 if(start<0||end<=start)throw Error('thumbnail list anchor');
 const list=` function list(kind,row,before,after,first=false){
  const k=key(kind,row),startedAt=k?Number(k.split('|')[2]):null,empty={schema:1,startedAt,frames:[],total:0,olderBefore:null,newerAfter:null,firstAt:null,lastAt:null,unlimited:true,storageError:error};if(!k)return empty;
  try{const x=open(),bounds=x.prepare('SELECT COUNT(*) AS n,MIN(at) AS firstAt,MAX(at) AS lastAt FROM frames WHERE session=?').get(k),asc=first||Number.isSafeInteger(after)&&after>0,b=Number.isSafeInteger(before)&&before>0?before:Number.MAX_SAFE_INTEGER,a=Number.isSafeInteger(after)&&after>0?after:0;
   const data=x.prepare('SELECT id,at FROM frames WHERE session=? AND at<? AND at>? ORDER BY at '+(asc?'ASC':'DESC')+' LIMIT 120').all(k,b,a);if(!asc)data.reverse();
   return {...empty,total:bounds.n,firstAt:bounds.firstAt,lastAt:bounds.lastAt,olderBefore:data.length&&data[0].at>bounds.firstAt?data[0].at:null,newerAfter:data.length&&data[data.length-1].at<bounds.lastAt?data[data.length-1].at:null,storageError:error,frames:data.map(f=>({...f,elapsed:Math.floor((f.at-startedAt)/1000)}))};
  }catch{error='storage-error';return {...empty,storageError:error};}
 }\n`;
 return s.slice(0,start)+list+s.slice(end);
}
module.exports={patchThumbHistory324,patchThumbDetails324};
