import assert from 'node:assert/strict';
import {featurePeople,featurePerson,selectFeatureVideos,webVideoFeature} from '../rankings/web-tv-video-feature.mjs';
import {webStationSchedule,webStationState} from '../rankings/web-tv-station.mjs';
const now=Date.parse('2026-12-14T12:12:00+09:00'),stamp='2026-12-13T00:00:00+09:00';
const people=featurePeople(JSON.stringify([{id:'example',name:'テスト太郎',nicoUserId:'123',youtubeChannelId:'UC'+'A'.repeat(22)},{id:'second',name:'テスト花子'}]));
assert.equal(people.length,2);assert.equal(featurePerson(people,now+900000).id,featurePerson(people,now).id==='example'?'second':'example');
assert.equal(featurePeople('[{"id":"bad id","name":"X"}]').length,0);
const person=people[0],nico=[{contentId:'sm123',title:'本人の投稿',userId:123,startTime:stamp},{contentId:'sm456',title:'テスト太郎 特集',userId:456,startTime:stamp},{contentId:'sm789',title:'無関係',startTime:stamp},{contentId:'javascript:bad',title:'テスト太郎',startTime:stamp}];
const youtube=[{id:{videoId:'abcdefghijk'},snippet:{title:'テスト太郎 動画',channelId:'UC'+'B'.repeat(22),publishedAt:stamp,liveBroadcastContent:'none'}},{id:{videoId:'abcdefghij2'},snippet:{title:'テスト太郎 生放送',publishedAt:stamp,liveBroadcastContent:'live'}}];
const rows=selectFeatureVideos(person,nico,youtube,now);
assert.deepEqual(rows.map(x=>x.id),['sm123','abcdefghijk','sm456']);
assert.equal(rows[0].relation,'registered-account');assert.equal(rows[1].relation,'name-match');
assert.equal(rows[0].watchUrl,'https://www.nicovideo.jp/watch/sm123');
assert.equal(webStationSchedule(now).schedule.some(x=>x.kind==='video-feature'),false);
const sched=webStationSchedule(now,true);assert.equal(sched.current.kind,'video-feature');assert.ok(sched.schedule.length<=16);
for(let i=1;i<sched.schedule.length;i++)assert.equal(sched.schedule[i].from,sched.schedule[i-1].to);
const env={WEB_TV_FEATURE_ENABLED:'1',WEB_TV_FEATURE_PEOPLE:JSON.stringify([person]),YOUTUBE_DATA_API_KEY:'A'.repeat(30)};
let calls=0;const fetcher=async url=>{calls++;const u=new URL(url);if(u.hostname==='snapshot.search.nicovideo.jp')return Response.json({meta:{status:200},data:nico});if(u.hostname==='www.googleapis.com'){assert.equal(u.searchParams.get('channelId'),person.youtubeChannelId);assert.equal(u.searchParams.has('q'),false);assert.equal(u.searchParams.get('videoEmbeddable'),'true');return Response.json({items:youtube});}throw Error('unexpected');};
const result=await webVideoFeature({env,clock:()=>now,fetcher});
assert.equal(result.status,'ok');assert.equal(result.items.length,3);assert.equal(calls,2);
assert.equal(JSON.stringify(result).includes(env.YOUTUBE_DATA_API_KEY),false);
await webVideoFeature({env,clock:()=>now+1000,fetcher});assert.equal(calls,2);
assert.equal((await webVideoFeature({env:{},clock:()=>now,fetcher})).status,'disabled');
const station=await webStationState({env,clock:()=>now,fetcher:async u=>String(u).includes('jma.go.jp')?Response.json([]):fetcher(u)});
assert.equal(station.videoFeature.items.length,3);
const unsafe=await webStationState({env,clock:()=>now,fetcher:async u=>{if(String(u).includes('jma.go.jp'))throw Error('quake unavailable');return fetcher(u);}});
assert.equal(unsafe.videoFeature,null);
console.log('KANACHIN TV video feature: matching, source separation, bounded selection, caching, schedule and disaster fallback passed');

const [selected]=featurePeople(JSON.stringify([{id:'focus',name:'AI',aliases:['人物甲'],selection:'balanced',exclusions:['転載禁止']}]));
const candidates=[{contentId:'sm1',title:'AI 新着',startTime:'2026-12-13T00:00:00Z',viewCounter:10},{contentId:'sm2',title:'人物甲 人気動画',startTime:'2026-12-01T00:00:00Z',viewCounter:900},{contentId:'sm3',title:'PAINT',startTime:stamp,viewCounter:1000},{contentId:'sm4',title:'人物甲 転載禁止',startTime:stamp,viewCounter:1000}];
assert.deepEqual(selectFeatureVideos(selected,candidates,[],now).map(v=>v.id),['sm2','sm1']);
assert.deepEqual(selectFeatureVideos({...selected,selection:'recent'},candidates,[],now).map(v=>v.id),['sm1','sm2']);
assert.deepEqual(selectFeatureVideos({...selected,selection:'official'},candidates,[],now),[]);
const yPopular=[{id:{videoId:'abcdefghij3'},snippet:{title:'AI 人気',publishedAt:'2026-12-01T00:00:00Z',liveBroadcastContent:'none'}},{id:{videoId:'abcdefghij4'},snippet:{title:'AI 新着',publishedAt:stamp,liveBroadcastContent:'none'}}];
assert.deepEqual(selectFeatureVideos({...selected,selection:'popular'},[],yPopular,now).map(v=>v.id),['abcdefghij3','abcdefghij4']);
assert.equal(selectFeatureVideos(selected,candidates,[],now)[0].selectionReason,'タイトル・タグ等の名称一致（関連候補）');
console.log('Person video curation: popular/recent/registered modes, false match and exclusions passed');

const autoEnv={WEB_TV_FEATURE_ENABLED:'1',WEB_TV_FEATURE_AUTO_DETAILS:'1',WEB_TV_FEATURE_PEOPLE:'人物甲',YOUTUBE_DATA_API_KEY:'B'.repeat(30)};
const autoResult=await webVideoFeature({env:autoEnv,clock:()=>now,fetcher:async raw=>{
 const u=new URL(raw);if(u.hostname==='snapshot.search.nicovideo.jp'){assert.match(u.searchParams.get('fields'),/lengthSeconds/);return Response.json({meta:{status:200},data:[{contentId:'sm10',title:'人物甲 動画',startTime:stamp,lengthSeconds:90},{contentId:'sm11',title:'人物甲 不明',startTime:stamp}]});}
 if(u.pathname.endsWith('/search'))return Response.json({items:['abcdefghij5','abcdefghij6'].map(videoId=>({id:{videoId},snippet:{title:'人物甲 動画',publishedAt:stamp,liveBroadcastContent:'none'}}))});
 if(u.pathname.endsWith('/videos'))return Response.json({items:['abcdefghij5','abcdefghij6'].map((id,i)=>({id,status:{privacyStatus:'public',embeddable:i===0,uploadStatus:'processed'},snippet:{liveBroadcastContent:'none'},contentDetails:{duration:'PT2M30S'}}))});
 throw Error('unexpected URL');
}});
assert.deepEqual(autoResult.items.map(x=>[x.id,x.durationSeconds]),[['sm10',90],['abcdefghij5',150]]);
assert.equal(autoResult.items[0].eligibility,'public-search-embed-unverified');assert.equal(autoResult.items[1].eligibility,'public-embeddable');
console.log('Name-only auto discovery uses real duration and rejects non-embeddable YouTube videos');
