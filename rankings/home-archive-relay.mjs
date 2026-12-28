// Home server is the durable ranking archive. Cloud edge is a read-only relay.
// This list is deliberately restricted to public ranking records; no secrets,
// private reports, comments, account settings or administrative records.
export const ARCHIVE_SCOPES308=Object.freeze({
 'nico-records':['creator-records-292-nico','creator-record-292:nico:',50],
 'kick-records':['creator-records-292-kick','creator-record-292:kick:',50],
 'nico-directory':['creator-records-292-nico','creator-directory-307:nico:',50],
 'kick-directory':['creator-records-292-kick','creator-directory-307:kick:',50],
 'nico-daily':['creator-daily-293-nico','creator-daily-293:nico:',30],
 'kick-daily':['creator-daily-293-kick','creator-daily-293:kick:',30],
 'event-meta':['creator-gifts-302-nico','creator-gift-meta-302:',50],
 'event-results':['creator-gifts-302-nico','creator-gift-event-302:',50],
 'support':['creator-gifts-302-nico','creator-gift-support-302:',50],
 'gift-details':['creator-gifts-302-nico','creator-gift-detail-304:',50],
 'kick-viewer':['kick-observations-v1','kick-viewer-ranks-297:',8],
 'kick-raid':['kick-observations-v1','kick-raid-archive-288:',30],
 'kick-growth':['kick-observations-v1','kick-growth-archive-289:',30]
});
export function validLegacyCursor308(scope,c){const s=Object.hasOwn(ARCHIVE_SCOPES308,scope)?ARCHIVE_SCOPES308[scope]:null;return !!s&&(c===null||typeof c==='string'&&c.length<=300&&c.startsWith(s[1])&&/^[a-zA-Z0-9:_-]+$/.test(c));}
export async function legacyArchivePage308(storage,scope,cursor=null){
 if(!validLegacyCursor308(scope,cursor))throw Error('archive scope');const [,prefix,limit]=ARCHIVE_SCOPES308[scope],all=[...await storage.list({prefix,limit:limit+1,...(cursor?{startAfter:cursor}:{})})],page=all.slice(0,limit);
 return {status:'ok',scope,rows:page.map(([k,v])=>{if(scope==='kick-raid'){const {reference,departureCheck,...publicRecord}=v;if(reference)publicRecord.reference={kind:reference.kind,sender:reference.sender,senderName:reference.senderName,reportedAt:reference.reportedAt,reportedCount:reference.reportedCount,confirmed:false};return [k,publicRecord];}return [k,v];}),nextCursor:all.length>limit?page.at(-1)[0]:null};
}
const PATHS=new Set(['annual-ranking','nico-annual-support','listener-gifts','listener-gifts-detail','gift-usage','gift-usage-detail','creator-achievements','creator-official-recovery','creator-records','creator-daily','creator-gifts','creator-search','creator-insights','creator-official-ranks','kick-raid-archive','kick-raid-commands','kick-growth-archive','kick-viewer-rank-archive','kick-viewer-observations']);
export function homeArchiveUrl308(origin,path,params){if(!PATHS.has(path))throw Error('archive path');const target=new URL('/api/home-archive/'+path,origin);for(const [k,v] of params)target.searchParams.append(k,v);return target;}
