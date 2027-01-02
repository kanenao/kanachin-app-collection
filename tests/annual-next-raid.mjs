import assert from 'node:assert/strict';import fs from 'node:fs';import {chromium} from 'playwright';
const html=fs.readFileSync('rankings/v23.html','utf8'),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote']}: {})});
try{for(const width of [1480,390,320]){
 const page=await browser.newPage({viewport:{width,height:900}}),now=Date.parse('2026-12-29T06:00:00+09:00'),start=now-600000,errors=[],old={id:'a'.repeat(64),at:Date.parse('2025-12-31T23:59:59+09:00'),from:'senderold',to:'oldtarget',kind:'raid',targetVerified:true,confirmed:false},fresh={id:'b'.repeat(64),at:now-20000,from:'caster',to:'freshroute',kind:'raid',targetVerified:true,confirmed:false};
 const manual={...fresh,id:'c'.repeat(64),to:'manualroute',at:now-1000};
 const noise={id:'unknown',name:'unknown',start,at:now-10000,beforeAt:now-30000,before:100,after:200,delta:100,confirmed:false,kind:'viewer-surge',sourceStatus:'unknown'};
 const entry={id:'caster',name:'caster',title:'fixture',viewers:42,startedAt:new Date(start).toISOString(),chatSubscriptionVerified:true,webhookChatReceived:5,webhookChatWindowSeconds:30,webhookChatSampledAt:new Date(now).toISOString()},live={status:'ok',home:true,fetchedAt:new Date(now).toISOString(),stale:false,entries:[entry]};
 let direct=0,archives=0;page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:new Date(now)});await page.route('**/*',async route=>{const u=new URL(route.request().url());
 if(u.pathname==='/rankings/next/kick')return route.fulfill({contentType:'text/html',body:html});
 if(u.pathname==='/api/home-ranking-data')return route.fulfill({json:{status:'ok',frames:{nico:{...live,entries:[]},kick:live}}});
 if(u.pathname==='/api/kick-raid-archive'){archives++;return route.fulfill({json:{status:'ok',rows:[noise],retention:'no-expiry',checkedAt:now-1000,commands319:{status:'ok',rows:[old],retention:'no-expiry',checkedAt:now-1000}}});}
 if(u.pathname==='/api/kick-raid-commands'){direct++;return route.fulfill({json:{status:'ok',rows:direct===1?[fresh,old]:[manual,fresh,old],retention:'no-expiry',checkedAt:now+direct}});}
 if(u.pathname==='/api/kick-growth-archive')return route.fulfill({json:{status:'ok',rows:[],retention:'no-expiry'}});
 return route.fulfill({json:{status:'unavailable'}});
 });
 await page.goto('https://fixture.local/rankings/next/kick');
 const rail=page.locator('.raid-compact543'),status=rail.locator('.raid-live-status559'),feed=rail.locator('.raid-compact-feed543');
 await status.getByText('照合済み経路を取得',{exact:true}).waitFor({timeout:15000});
 await status.getByText(/^チャット購読 1\/1番組/).waitFor({timeout:15000});
 assert.match(await status.innerText(),/本人コマンドの最新照会：.*JST/s);assert.match(await status.innerText(),/最後の本人・宛先照合：.*JST/s);
 assert.equal(direct,1,'independent current command API is polled even with bundled archive');await feed.getByText('freshroute',{exact:true}).waitFor({timeout:15000});assert.equal(await feed.getByText('unknown',{exact:true}).count(),0);assert.equal(await feed.getByText('oldtarget',{exact:true}).count(),0,'default 24h view excludes a previous-year route');await rail.getByRole('button',{name:'全読込分',exact:true}).click();await feed.getByText('oldtarget',{exact:true}).waitFor();assert.equal(await feed.getByText('oldtarget',{exact:true}).count(),1);
 await rail.getByRole('button',{name:'速報を更新',exact:true}).click();
 await feed.getByText('manualroute',{exact:true}).waitFor({timeout:15000});await status.getByText('照合済み経路を取得',{exact:true}).waitFor({timeout:15000});
 assert.equal(direct,2,'manual update checks independent command API');assert.ok(archives>=2);assert.equal(await feed.getByText('unknown',{exact:true}).count(),0);assert.equal(await feed.getByText('oldtarget',{exact:true}).count(),1);
 await rail.getByRole('button',{name:'全履歴・グラフ',exact:true}).click();const sel=page.locator('#raidSavedYearNext');await sel.waitFor();assert.equal(await sel.inputValue(),'2026');const hist=page.locator('main .raid-filter-section398');assert.equal(await hist.getByText('oldtarget',{exact:true}).count(),0);await hist.getByText('manualroute',{exact:true}).waitFor();await sel.selectOption('2025');await hist.getByText('oldtarget',{exact:true}).waitFor();assert.equal(await hist.getByText('manualroute',{exact:true}).count(),0);assert.equal(await feed.getByText('manualroute',{exact:true}).count(),1);await sel.selectOption('all');await hist.getByText('manualroute',{exact:true}).waitFor();assert.equal(await hist.getByText('oldtarget',{exact:true}).count(),1);assert.match(await feed.innerText(),/実行・移動人数は未確認/);assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 console.log('Actual Kick route',width,'fresh check vs old event, direct refresh, stale bundle, preserved route and no unknown source PASS');await page.close();
}}finally{await browser.close()}
