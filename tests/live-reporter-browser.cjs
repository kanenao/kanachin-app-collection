'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async function checkReporter(browser){
 const {reportRoute}=await import('../rankings/live-reporter.mjs');
 const html=fs.readFileSync('rankings/live-reporter.html','utf8');
 const origin='https://live-test.example',path=origin+'/admin/live-reporter';
 const response=await reportRoute(new Request(path),{html,authorized:async()=>true,reply:(body,status,headers)=>new Response(body,{status,headers})});
 const page=await browser.newPage({viewport:{width:1300,height:920}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const session={p:'nico',id:'lv123456',name:'検証チャンネル',title:'取材確認',start:Date.now()-180000};
 let sample=null,deviceError=503,homeKeySent=null;
 try{
  await page.addInitScript(()=>{
   Object.defineProperty(navigator.mediaDevices,'getDisplayMedia',{value:async()=>{
    const canvas=document.createElement('canvas');canvas.width=480;canvas.height=270;
    const ctx=canvas.getContext('2d');
    let i=0;setInterval(()=>{ctx.fillStyle=i++%2?'#165':'#467';ctx.fillRect(0,0,480,270);},80);
    const stream=canvas.captureStream(20),video=stream.getVideoTracks()[0];
    Object.defineProperty(video,'getSettings',{value:()=>({displaySurface:'browser'})});
    const ac=new AudioContext({sampleRate:16000}),out=ac.createMediaStreamDestination(),osc=ac.createOscillator();
    osc.connect(out);osc.start();await ac.resume();stream.addTrack(out.stream.getAudioTracks()[0]);
    return stream;
   }});
  });
  await page.route('**/*',route=>{
   const r=route.request();
   if(r.url()===path+'/list')return route.fulfill({json:{sessions:[session]}});
   if(r.url()!==path)return route.abort();
   if(r.method()==='GET')return route.fulfill({headers:Object.fromEntries(response.headers),body:html});
   sample=r.postDataJSON();
   if(sample.action==='agent-issue'){sample=null;homeKeySent=r.headers()['x-home-reporter-key'];return route.fulfill({status:deviceError,json:deviceError===200?{token:'v2.test'}:{error:deviceError===401?'auth':deviceError===502?'homekey':'storage'}});}
   return route.fulfill({json:{left:47,draft:{headline:'テスト見出し',news:'テスト速報',paper:'テスト記事'},labels:{scene:'ゲーム画面',voice:'説明',chat:'応援'},meta:{at:sample.to,coverage:['video','audio','comments']},published:true,commentCount:2,speech:'音声を確認'}});
  });
  await page.goto(path);
  page.on('dialog',d=>d.accept());
  await page.locator('#issue').click();
  await page.waitForFunction(()=>document.querySelector('#deviceMsg').textContent.includes('取材保存に接続できません'));
  deviceError=401;await page.locator('#issue').click();
  await page.waitForFunction(()=>document.querySelector('#deviceMsg').textContent.includes('ログイン期限が切れました'));
  deviceError=502;await page.locator('#issue').click();
  await page.waitForFunction(()=>document.querySelector('#deviceMsg').textContent.includes('認証キーが一致しません'));
  await page.locator('summary').filter({hasText:'自宅接続キー（認証エラー時のみ）'}).click();
  await page.locator('#homeKey321').fill('a'.repeat(64));deviceError=200;await page.locator('#issue').click();
  await page.waitForFunction(()=>document.querySelector('#deviceToken').value==='v2.test');assert.equal(homeKeySent,'a'.repeat(64));
  await page.locator('#share').click({timeout:5000});
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('照合してください'),null,{timeout:6000});
  assert.equal(sample,null);
  assert.equal(await page.locator('#start').isEnabled(),false);
  await page.locator('#consent').check();await page.locator('#automatic').check();await page.locator('#start').click();
  try{await page.waitForFunction(()=>document.getElementById('headline').value==='テスト見出し',null,{timeout:24000});}
  catch(e){console.log('report status',await page.locator('#status').innerText(),errors);throw e;}
  assert.ok(sample.automatic&&sample.consent);
  assert.equal(sample.id,session.id);assert.ok(sample.to-sample.from>=9000);
  const pcm=Buffer.from(sample.wav,'base64');
  assert.equal(pcm.length,384044);assert.ok(pcm.subarray(44).some(b=>b));
  assert.match(sample.jpeg,/^\/9j\//);
  await page.locator('#stop').click();
  assert.equal(await page.locator('#phase').innerText(),'待機中');
  await page.setViewportSize({width:360,height:840});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  console.log('Reporter UI passed: explicit preview, 12 s synthetic audio/video, stop, mobile');
 }finally{await page.close();}
};
