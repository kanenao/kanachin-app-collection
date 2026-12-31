// Exact user-requested public Kick identity. This is a profile reference,
// not a ranking observation or archive record. Keep it independent of event rosters.
const id='u58266681',slug='sisiku',name='449';
const profileCheckedAt838=1798694837036; // verified existing official channel response
const avatar='https://files.kick.com/images/user/58266681/profile_image/conversion/7fc9eef3-5b77-4343-981a-d477b83978ff-fullsize.webp';
const official='https://kick.com/sisiku';
export function exactSisikuQuery838(q){
 if(typeof q!=='string'||q.length>120)return null;
 const v=q.normalize('NFKC').trim().toLowerCase();
 return ['sisiku','@sisiku','449','58266681',id,official,official+'/'].includes(v)?id:null;
}
function compatible(row){
 if(!row||row.platform!=='kick'||row.id!==id||row.slug&&row.slug!==slug)return false;
 const fields=[row.viewerBroadcasterId288,row.kickOfficialId,row.kickBroadcasterId,row.accountId,row.broadcasterId].filter(x=>x!=null&&x!=='');
 if(fields.some(x=>String(x)!==id.slice(1)))return false;
 const m=typeof row.avatar==='string'&&/^https:\/\/files\.kick\.com\/images\/user\/(\d+)\//.exec(row.avatar);
 return !m||m[1]===id.slice(1);
}
const reference=()=>({platform:'kick',id,slug,name,avatar,official,profileOnly838:true,profileCheckedAt838,source838:'official-public-profile-reference',lastSeen:null,lastStream:null,lastEvent:null,streamTitle:''});
export function sisikuSearchResult838(d){
 if(d?.status!=='ok'||d.platform!=='kick'||!Array.isArray(d.rows))return d;
 // Exact canonical lookup must never expose substring matches for another person.
 const matched=d.rows.filter(compatible).map(r=>({...r,slug:r.slug||slug,avatar:r.avatar||avatar}));
 // Identity search is not a browse list: do not offer unrelated cursor pages.
 if(matched.length)return {...d,rows:matched,nextCursor:null};
 return {...d,rows:[reference()],nextCursor:null,profileReference838:true};
}
export function sisikuRecordsResult838(d,idParam){
 if(idParam!==id||d?.status!=='ok'||!Array.isArray(d.rows)||d.rows.length||d.profile)return d;
 // Empty archive stays empty; only the independently verified profile is supplied.
 return {...d,profile:reference(),profileReference838:true};
}
