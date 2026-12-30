import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {watchHomeImageSources747,watchHomeAvatar731} from '../rankings/watch-home-731.mjs';
const nicoId='lv352123001',kickId='fixturelive',nicoImage='https://asset2.dlive.nicovideo.jp/abcd/abcd/screenshot/123/thumbnail-352x198/screenshot.jpg',kickAvatar='https://files.kick.com/images/user/123/profile_image/conversion/example-medium.webp';
assert.deepEqual(watchHomeImageSources747({p:'nico',id:nicoId,home:true,thumbnail:nicoImage}),[nicoImage,'/api/home-ranking-thumbnail?service=nico&id='+nicoId]);
assert.deepEqual(watchHomeImageSources747({p:'nico',id:nicoId,home:true,thumbnail:'https://evil.test/image.jpg'}),['/api/home-ranking-thumbnail?service=nico&id='+nicoId]);
assert.equal(watchHomeAvatar731({p:'nico',kind:'channel',channelId:'2613458'}),'https://secure-dcdn.cdn.nimg.jp/comch/channel-icon/64x64/ch2613458.jpg');
assert.equal(watchHomeAvatar731({p:'kick',kickOfficialId:123,kickIdConflict:true,avatar:kickAvatar}),null);
const b=await build({entryPoints:['rankings/watch-home-731.mjs'],bundle:true,keepNames:true,format:'esm',platform:'browser',write:false});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const html=m.watchHomeHtml731(),png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aFmsAAAAASUVORK5CYII=','base64');
assert.doesNotMatch(html,/\b__name\(/);new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
const browser=await chromium.launch({headless:true});try{for(const width of [1480,390,320]){
 const now=Date.now();let at=now,directFails=false,relayFails=false,rankRequests=0;const errors=[],media=[],images=[];
 const page=await browser.newPage({viewport:{width,height:900}});page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:new Date(now)});
 await page.route('**/*',route=>{const u=new URL(route.request().url());if(route.request().resourceType()==='image'){images.push(u.href);const fail=u.href===nicoImage&&directFails||u.pathname==='/api/home-ranking-thumbnail'&&relayFails;return route.fulfill(fail?{status:404,body:''}:{status:200,contentType:'image/png',body:png});}if(route.request().resourceType()==='media'||u.pathname.includes('comments')){media.push(u.href);return route.abort();}
 if(u.pathname==='/KANACHINTV')return route.fulfill({contentType:'text/html',body:html});
 if(u.pathname==='/api/home-ranking-data'){rankRequests++;const p=u.searchParams.get('lite');return route.fulfill({json:{frames:{[p]:{status:'ok',home:true,fetchedAt:new Date(at).toISOString(),entries:p==='nico'?[{id:nicoId,providerKind:'channel',channelId:'2613458',name:'放送者',title:'番組',startedAt:now-60000}]:[{id:kickId,name:'Kick fixture',title:'Kick番組',viewerBroadcasterId288:123,profilePicture:kickAvatar,startedAt:now-60000}]}}}});}
 if(u.pathname==='/api/nico-epg')return route.fulfill({json:{status:'ok',page:0,checkedAt:at,total:1,more:false,rows:[{id:nicoId,status:'live',kind:'channel',channel:'ch2613458',name:'放送者',title:'番組',start:now-60000,thumbnail:nicoImage}]}});
 return route.fulfill({status:404,body:''});});
 await page.goto('https://fixture.test/KANACHINTV');
 const n=page.locator('[data-program731="'+nicoId+'"] .thumb > img');await n.waitFor();await page.waitForFunction(src=>[...document.querySelectorAll('.thumb > img')].some(i=>i.src===src&&i.naturalWidth>0),nicoImage);
 const first=await n.elementHandle();at+=30000;await page.clock.runFor(30000);await page.waitForFunction(()=>document.querySelector('#refresh731')!==null);await page.waitForTimeout(120);assert.equal(await page.evaluate(el=>el.isConnected,first),true);
 await page.locator('button[data-p=kick]').click();const k=page.locator('[data-program731="'+kickId+'"] .thumb > img');await k.waitFor();await page.waitForFunction(()=>document.querySelector('.thumb > img')?.naturalWidth>0);
 assert.match(await k.getAttribute('src'),/home-ranking-thumbnail/);
 relayFails=true;await page.reload();const fallback=page.locator('.creator-fallback747');await fallback.waitFor();assert.match(await fallback.innerText(),/番組画像未取得/);await page.waitForFunction(()=>document.querySelector('.creator-fallback747 img')?.naturalWidth>0);
 directFails=true;relayFails=false;await page.locator('button[data-p=nico]').click();await page.waitForFunction(()=>document.querySelector('.thumb > img')?.src.includes('home-ranking-thumbnail')&&document.querySelector('.thumb > img')?.naturalWidth>0);
 assert.equal(await page.locator('iframe').count(),0);assert.equal(media.length,0);assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(rankRequests<=7);console.log('PASS thumbnails',width,'image requests',images.length);await page.close();
}}finally{await browser.close();}
