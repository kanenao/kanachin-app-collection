'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const w=fs.readFileSync('worker.js','utf8'),h=fs.readFileSync('rankings/v23.html','utf8');
const extract=(text,start,end)=>text.slice(text.indexOf(start),text.indexOf(end,text.indexOf(start)));
const parse=vm.runInNewContext(extract(w,'function eventImage257(','function eventCards257(')+extract(w,'function safeOfficialEventCards257(','async function publicEventCards257(')+';safeOfficialEventCards257',{URL,clean:(v,n)=>v.slice(0,n)});
const now=Date.parse('2026-12-23T22:28:00+09:00'),iso=x=>new Date(now+x).toISOString(),image='https://nicolive-img.cdn.nimg.jp/banner.png';
function card(id,state,options={}){
 return {id,displayName:'イベント '+id,currentStatus:state,links:{url:'https://blog.nicovideo.jp/niconews/'+id},schedule:{activeTime:iso(state==='ACTIVE'?-10000:10000),endTime:iso(30000)},images:[{imageType:'WIDE',url:image}],...options};
}
const fixture={meta:{status:200},data:{eventBanners:[card(1,'ACTIVE',{canEntry:true}),card(2,'PREPARING'),card(3,'OPEN'),card(4,'WAITING'),card(5,'ENDED'),card(6,'ACTIVE',{schedule:{activeTime:iso(-20000),endTime:iso(-1)}}),card(7,'UNKNOWN'),card(8,'ACTIVE',{schedule:{activeTime:iso(10000),endTime:iso(30000)}}),card(9,'PREPARING',{images:[{imageType:'WIDE',url:'https://evil.example/banner.png'},{imageType:'STANDARD',url:image}]}),card(10,'OPEN',{images:[]})]}};
const cards=parse(fixture,now);
const phase=Object.fromEntries(cards.map(c=>[c.id,c.period]));
assert.deepEqual(phase,{1:'active',2:'entry',3:'upcoming',4:'upcoming',8:'upcoming',9:'entry',10:'upcoming'});
assert.equal(cards.find(c=>c.id===1).canEntry,true);assert.equal(cards.find(c=>c.id===9).bannerUrl,image);
assert.equal(cards.find(c=>c.id===10).bannerUrl,null);
const render=vm.runInNewContext(extract(h,'function officialBannerRows(','function extraData(')+';officialBannerRows',{URL,safeText:(v,n)=>typeof v==='string'?v.slice(0,n):''});
const rendered=render({status:'ok',events:cards},now);
assert.equal(rendered.length,cards.length);assert.equal(rendered.filter(x=>x.period==='entry').length,2);
assert.equal(rendered.filter(x=>x.period==='active').length,1);
assert.equal(rendered.find(x=>x.url.endsWith('/10')).image,null);
assert.equal(render({status:'ok',events:[{...cards[0],period:'ended'},{...cards[0],end:now-1}]},now).length,0);
assert.ok(h.includes("['active','entry','upcoming'].includes(c.period)"));
if(process.env.NICO_EVENT_ACTUAL){const raw=JSON.parse(fs.readFileSync(process.env.NICO_EVENT_ACTUAL,'utf8')),actual=parse(raw,now),states=actual.reduce((m,c)=>(m[c.period]=(m[c.period]||0)+1,m),{});console.log('Official snapshot replay',states,'images',actual.filter(c=>c.bannerUrl).length,'canEntry',actual.filter(c=>c.canEntry).length);assert.deepEqual(states,{active:6,entry:2});assert.equal(actual.filter(c=>c.bannerUrl).length,8);assert.equal(actual.filter(c=>c.canEntry).length,3);assert.equal(render({status:'ok',events:actual},now).length,8);}
console.log('Official event state mapping, date guards, banner sources and UI statuses passed');
