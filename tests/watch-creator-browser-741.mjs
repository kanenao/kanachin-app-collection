import fs from 'node:fs';import assert from 'node:assert/strict';import {chromium} from 'playwright';import {watchStandaloneHtml721} from '../rankings/watch-721.mjs';import {watchHomeHtml731} from '../rankings/watch-home-731.mjs';
const html=watchStandaloneHtml721(fs.readFileSync('rankings/v23.html','utf8')),now=Date.now(),start=now-600000;
const browser=await chromium.launch({headless:true});
try{for(const width of [1480,390,320]){
 const page=await browser.newPage({viewport:{width,height:850}}),calls=[],poll=[],media=[],errors=[];let phase=0,p='nico',status='live';page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date(now)});
 const row=(id,st=start)=>({id,name:'Fixture',title:'番組 '+id,startedAt:new Date(st).toISOString(),live:true,...(p==='nico'?{providerKind:'user',userId:'123',scheduledEndAt:new Date(now+1800000).toISOString()}:{kickOfficialId:'12',viewerBroadcasterId288:12})});
 await page.route('**/*',async r=>{const url=new URL(r.request().url());
 if(url.hostname==='fixture.test'&&url.pathname.startsWith('/KANACHINTV/creator/'))return r.fulfill({contentType:'text/html',body:html});
 if(url.pathname==='/api/watch-creator-live'){const expected=p==='nico'?'u123':'sample';assert.equal(url.searchParams.get('id'),expected);assert.equal(url.searchParams.get('platform'),p);calls.push(p);const checkedAt=await page.evaluate(()=>Date.now());const rows=status==='live'?[row(p==='nico'?(phase===0?'lv123456':'lv123457'):'sample',phase===0?start:start+30000)]:[];return r.fulfill({json:{p,id:expected,name:'Fixture',status,checkedAt,rows,...(p==='kick'?{uid:'12'}:{})}});}
 if(url.pathname==='/api/viewer-comments'){poll.push(url.searchParams.get('id'));const checkedAt=await page.evaluate(()=>Date.now());return r.fulfill({json:{status:'ok',p,id:url.searchParams.get('id'),start:phase===0?start:start+30000,checkedAt,servedAt:checkedAt,rows:[],refreshMs:8000}});}
 if(url.pathname==='/api/viewer-embed-status')return r.fulfill({json:{id:url.searchParams.get('id'),status:'offered'}});
 if(['ext.live.nicovideo.jp','player.kick.com'].includes(url.hostname)){media.push(url.href);return r.fulfill({contentType:'text/html',body:'<title>fixture, no media</title>'});}
 if(r.request().resourceType()==='image')return r.abort();throw Error('unexpected '+url.pathname);
 });
 for(const platform of ['nico','kick']){
 p=platform;phase=0;status='live';const path='/KANACHINTV/creator/'+p+'/'+(p==='nico'?'u123':'sample'),base='https://fixture.test'+path;await page.goto(base);
 await page.locator('.creator-fixed741 h1').filter({hasText:'Fixture'}).waitFor();await page.locator('#siteWatchPanel347').waitFor({state:'visible'});assert.equal(page.url(),base);assert.equal(await page.locator('#siteWatchFrame347').count(),0);
 await page.locator('#siteWatchPanel347').getByRole('button',{name:'公式プレイヤーを開く'}).click();await page.locator('#siteWatchFrame347').waitFor();assert.equal(page.url(),base);
 phase=1;await page.clock.fastForward(31000);
 // Both platforms reset the selected player when the exact session start changes.
 await page.waitForFunction(v=>typeof creatorKey741==='string'&&creatorKey741.endsWith(v),new Date(start+30000).toISOString());assert.equal(await page.locator('#siteWatchFrame347').count(),0);assert.equal(page.url(),base);
 status=p==='kick'?'offline':'not-found';await page.getByRole('button',{name:'放送状況を更新'}).click();await page.locator('.creator-fixed741 [role=status]').filter({hasText:/オフライン|放送中の番組なし/}).waitFor();assert.equal(await page.locator('#siteWatchPanel347').isVisible(),false);assert.equal(page.url(),base);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
 }
 await page.close();console.log('PASS fixed creator pages, session rollover, offline, selected player and stable URL',width);
}}finally{await browser.close();}
