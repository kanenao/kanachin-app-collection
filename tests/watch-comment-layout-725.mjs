import fs from 'node:fs';import assert from 'node:assert/strict';import {chromium} from 'playwright';import {watchStandaloneHtml721} from '../rankings/watch-721.mjs';
const ranking=fs.readFileSync('rankings/v23.html','utf8'),standalone=watchStandaloneHtml721(ranking),now=Date.now(),start=now-600000;
const kick={status:'ok',home:true,stale:false,fetchedAt:new Date(now).toISOString(),entries:[{id:'fixture_kick',name:'Fixture',title:'通常配信',live:true,startedAt:new Date(start).toISOString(),viewerBroadcasterId288:123,viewers:23,viewerObservedAt287:now,viewerObservationVerified287:true}]},nico={...kick,entries:[]};
const browser=await chromium.launch({headless:true});
try{for(const [width,height] of [[1399,757],[1480,620],[390,844],[320,568]]){for(const mode of ['standalone','legacy']){
 const page=await browser.newPage({viewport:{width,height}});let batch=0,polled=[],errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date(now)});
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='fixture.test'&&u.pathname==='/KANACHINTV')return r.fulfill({contentType:'text/html',body:standalone});
 if(u.hostname==='fixture.test'&&u.pathname==='/rankings/next')return r.fulfill({contentType:'text/html',body:ranking});
 if(u.hostname==='player.kick.com')return r.fulfill({contentType:'text/html',body:'<title>公式映像なしテスト</title>'});
 if(u.pathname==='/api/home-ranking-data'){const p=u.searchParams.get('lite');return r.fulfill({json:{status:'ok',frames:p?{[p]:p==='nico'?nico:kick}:{nico,kick}}});}
 if(u.pathname==='/api/viewer-comments'){assert.equal(r.request().method(),'GET');assert.equal(u.searchParams.get('platform'),'kick');assert.equal(u.searchParams.get('id'),'fixture_kick');polled.push('fixture_kick');const n=batch++,at=now+n*3000;return r.fulfill({json:{status:'ok',p:'kick',id:'fixture_kick',start,checkedAt:at,servedAt:at,refreshMs:3000,rows:Array.from({length:60},(_,i)=>({at:at-800+i,body:'長文'+n+'-'+i+' '+('あいうえおABCDEFGHIJKLMNOPQRSTUVWXYZ'.repeat(3))}))}});}
 if(r.request().resourceType()==='image'||r.request().resourceType()==='media')return r.abort();return r.fulfill({json:{status:'unavailable',rows:[]}});
 });
 try{
  const path=mode==='standalone'?'/KANACHINTV?platform=kick&id=fixture_kick':'/rankings/next?watchOnly=1&watchPlatform=kick&watchId=fixture_kick';await page.goto('https://fixture.test'+path);await page.locator('#siteWatchFrame347').waitFor();await page.waitForFunction(()=>document.querySelectorAll('#watchChatList353 li[data-kind353=source]').length===60);
  await page.clock.fastForward(4100);await page.waitForFunction(()=>document.querySelectorAll('#watchChatList353 li[data-kind353=source]').length===120);
  const g=await page.evaluate(()=>{
   const list=document.querySelector('#watchChatList353'),chat=document.querySelector('#watchChat353'),post=chat.querySelector('.watch-chat-post355'),name=post.querySelector(':scope>input'),form=post.querySelector('form'),input=form.querySelector('input'),button=form.querySelector('button'),opts=post.querySelector('.watch-post-options355'),note=chat.lastElementChild,stage=document.querySelector('.site-watch-stage347'),flow=stage.querySelector('.watch-chat-flow353'),c=n=>{const r=n.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}};return {list:c(list),post:c(post),name:c(name),form:c(form),input:c(input),button:c(button),opts:c(opts),note:c(note),stage:c(stage),overflow:getComputedStyle(list).overflowY,overflowX:getComputedStyle(list).overflowX,padding:getComputedStyle(list).paddingTop,rows:list.children.length,scrollHeight:list.scrollHeight,clientHeight:list.clientHeight,flowPosition:getComputedStyle(flow).position,flowPointer:getComputedStyle(flow).pointerEvents,formDisplay:getComputedStyle(form).display,moving:stage.querySelector('.watch-chat-moving353')?getComputedStyle(stage.querySelector('.watch-chat-moving353')).animationName:null,bodyWidth:document.documentElement.scrollWidth,window:innerWidth}
  });
  assert.equal(g.overflow,'auto',JSON.stringify(g));assert.equal(g.overflowX,'hidden');assert.equal(g.padding,'0px');assert.ok(g.scrollHeight>g.clientHeight+100);assert.equal(g.rows,120);
  assert.ok(g.list.bottom<=g.post.top+1&&g.name.bottom<=g.form.top+1&&g.form.bottom<=g.opts.top+1&&g.post.bottom<=g.note.top+1,JSON.stringify(g));
  assert.ok(g.input.right<=g.button.left+1&&g.button.right<=g.post.right+1,JSON.stringify(g));assert.equal(g.formDisplay,'flex');
  assert.equal(g.flowPosition,'absolute');assert.equal(g.flowPointer,'none');if(g.moving)assert.equal(g.moving,'watchChatMove353');assert.ok(Math.abs(g.stage.width/g.stage.height-16/9)<.04,JSON.stringify(g.stage));assert.ok(g.bodyWidth<=g.window+1,JSON.stringify(g));
  // Preserve manual scrolling, then auto-follow only when requested.
  const list=page.locator('#watchChatList353'),auto=page.getByLabel('自動スクロール',{exact:true});await auto.uncheck();await list.evaluate(x=>x.scrollTop=210);const manualBefore=await list.evaluate(x=>x.scrollTop);await page.clock.fastForward(4100);await list.getByText(/長文2-59/).waitFor({state:'attached'});const manual=await list.evaluate(x=>({top:x.scrollTop,bottom:x.scrollHeight-x.clientHeight}));assert.ok(Math.abs(manual.top-manualBefore)<30&&manual.top<manual.bottom-50,JSON.stringify(manual));
  await auto.check();await list.evaluate(x=>x.scrollTop=x.scrollHeight);await page.clock.fastForward(4100);await list.getByText(/長文3-59/).waitFor({state:'attached'});assert.ok(await list.evaluate(x=>x.scrollHeight-x.clientHeight-x.scrollTop<5));
  if(mode==='standalone'){await page.locator('#watchChatFlow353').uncheck();await page.locator('#watchChatFlow353').check();}
  await page.locator('#watchChatInput353').fill('独自テスト');await page.getByRole('button',{name:'投稿',exact:true}).click();assert.ok(await list.locator('[data-kind353=own]').count());
  if(mode==='standalone'){
   const moving=page.locator('.watch-chat-moving353[data-kind353="own"]').first();await moving.waitFor({state:'attached'});
   const typography=await moving.evaluate(n=>{const flow=n.parentElement,c=getComputedStyle(n),source=n.cloneNode(true);source.dataset.kind353='source';flow.append(source);const sourceColor=getComputedStyle(source).color;source.remove();return {size:parseFloat(c.fontSize),expected:Math.min(40,Math.max(20,Math.round(flow.clientWidth*.05))),weight:c.fontWeight,color:c.color,sourceColor,stroke:parseFloat(c.webkitTextStrokeWidth),strokeColor:c.webkitTextStrokeColor,spacing:c.letterSpacing,shadow:c.textShadow,text:n.textContent};});
   assert.equal(typography.size,typography.expected);assert.equal(typography.weight,'800');assert.equal(typography.color,'rgb(255, 255, 255)');assert.equal(typography.sourceColor,'rgb(255, 255, 255)');assert.ok(Math.abs(typography.stroke-typography.size*.035)<.1);assert.equal(typography.strokeColor,'rgb(23, 23, 23)');assert.ok(['normal','0px'].includes(typography.spacing));assert.notEqual(typography.shadow,'none');assert.equal(typography.text,'独自テスト');console.log('KANACHINTV outlined white text',width,typography.size,'px');
   const speed=await moving.evaluate(n=>({actual:parseFloat(n.style.getPropertyValue('--chat-travel353'))/(parseFloat(getComputedStyle(n).animationDuration)*1000),expected:Math.max(.095,Math.min(.235,n.parentElement.clientWidth/6000))}));assert.ok(Math.abs(speed.actual-speed.expected)<.0002,JSON.stringify(speed));
   // Exercise dense short/long comments on the same stage. All lengths use
   // the same pixel speed, so a lane can be reused only after the tail/gap.
   const burst=await page.evaluate(()=>{
    watchChatClearFlow353();const flow=document.querySelector('.watch-chat-flow353');
    const size=Math.min(40,Math.max(20,Math.round(flow.clientWidth*.05))),pitch=Math.ceil(size*1.1)+5,reserve=Math.max(28,Math.min(74,Math.ceil(flow.clientHeight*.15))),count=Math.max(1,Math.min(14,Math.floor((flow.clientHeight-reserve-10)/pitch))),gap=Math.max(16,Math.ceil(size*.65));
    const row={type:'own',body:'テスト',at:Date.now()};
    for(let i=0;i<count;i++)if(!watchChatFlowOne353(row))throw Error('free lane not used '+i);
    const tops=[...flow.children].map(n=>parseFloat(n.style.top));return {count,tops,bottom:tops.at(-1)+size*1.1,height:flow.clientHeight,reserve,wait:Math.ceil(Math.max(...watchChatLanes353.map(x=>(x.width+gap)/x.velocity)))+100,full:!watchChatFlowOne353(row)};
   });
   assert.equal(new Set(burst.tops).size,burst.count);assert.ok(burst.bottom<=burst.height-burst.reserve);assert.ok(burst.full);
   await page.clock.runFor(burst.wait);
   const reuse=await page.evaluate(()=>{const flow=document.querySelector('.watch-chat-flow353'),n=flow.children.length;const long=!!watchChatFlowOne353({type:'own',body:'長いコメント'.repeat(12)});const short=!!watchChatFlowOne353({type:'own',body:'あ'});const added=[...flow.children].slice(n),velocity=added.map(x=>parseFloat(x.style.getPropertyValue('--chat-travel353'))/(parseFloat(getComputedStyle(x).animationDuration)*1000));return {long,short,added:added.length,velocity,tops:added.map(x=>x.style.top)};});
   assert.ok(reuse.long&&reuse.added===Math.min(2,burst.count),JSON.stringify(reuse));if(burst.count>1){assert.ok(reuse.short);assert.equal(new Set(reuse.tops).size,2);assert.ok(Math.abs(reuse.velocity[0]-reuse.velocity[1])<.0002,JSON.stringify(reuse));}
   await page.locator('#watchChatFlow353').uncheck();assert.equal(await page.locator('.watch-chat-moving353').count(),0);await page.locator('#watchChatFlow353').check();

  }assert.ok(polled.every(x=>x==='fixture_kick'));assert.deepEqual(errors,[]);
  console.log('PASS comment geometry/120/independent scroll/manual/auto/overlay',mode,width,height,'list',Math.round(g.list.height),'post',Math.round(g.post.height),'overflow',g.overflow);
 }finally{await page.close();}
 }}}finally{await browser.close();}
