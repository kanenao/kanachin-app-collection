'use strict';const a=require('node:assert/strict'),{kickDetail}=require('./thumbnails.cjs');
const row={id:'fixture',startedAt:'2026-11-29T00:00:00Z',kickStreamId:'12345678'},img='https://images.kick.com/video_thumbnails/fixture/abc/thumbnail.webp';
const data={slug:'fixture',livestream:{id:12345678,is_live:true,thumbnail:{url:img}}};
a.ok(kickDetail(data,row).includes(img),'matching stream ID permits missing date');
a.deepEqual(kickDetail({...data,livestream:{...data.livestream,id:12345679}},row),[]);
a.deepEqual(kickDetail({...data,livestream:{...data.livestream,is_live:false}},row),[]);
a.deepEqual(kickDetail({...data,slug:'other'},row),[]);
a.deepEqual(kickDetail({...data,livestream:{...data.livestream,started_at:'2026-11-29T00:10:00Z'}},row),[]);
console.log('Kick stream identity fallback passed');
