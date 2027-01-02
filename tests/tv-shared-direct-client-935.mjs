import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
const code=fs.readFileSync(new URL('../assets/tv-shared-chat-916.js',import.meta.url),'utf8');
async function simulate(direct,active,down=false){
 let at=Date.parse('2027-01-03T00:00:00Z'),end=at+86400000,next=0,count=0,sessions=0,reads=0,cloud=0,home=0;const timers=new Map();
 class El{constructor(tag){this.tag=tag;this.children=[];this.disabled=false;this.textContent='';}append(...c){this.children.push(...c);}replaceChildren(...c){this.children=c;}setAttribute(){}getClientRects(){return [1];}querySelector(q){if(q==='#'+this.id)return this;for(const c of this.children){const v=c.querySelector(q);if(v)return v;}return null;}remove(){}}
 const root=new El('root'),listeners={},document={hidden:false,createElement:t=>new El(t),addEventListener:(type,f)=>listeners[type]=f,removeEventListener(){}},window={addEventListener(){},removeEventListener(){}};
 const math=Object.create(Math);math.random=()=>0;class SimDate extends Date{static now(){return at;}}
 const fetch=async(url,opt)=>{
  count++;if(url.startsWith('https://kane-nao.tail7d733c.ts.net/api/tv-shared-direct-v1/')){home++;assert.equal(opt.credentials,'omit');assert.equal(opt.mode,'cors');assert.equal(opt.redirect,'error');assert.equal(opt.method,'POST');assert.equal(typeof opt.body,'string');}else{cloud++;assert.ok(url.startsWith('/api/tv-shared-chat/'));}
  if(down)return {status:503,headers:new Headers(),json:async()=>({status:'unavailable'})};
  if(url.endsWith('/session')){sessions++;return {status:200,headers:new Headers(),json:async()=>({status:'ok',ticket:'a'.repeat(direct?500:40),expiresAt:at+1800000})};}
  assert.ok(url.endsWith('/read'));if(direct)assert.deepEqual(JSON.parse(opt.body),{});else assert.equal(opt.method,'GET');
  reads++;return {status:200,headers:new Headers(),json:async()=>({status:'ok',rows:active?[{id:reads.toString(16).padStart(32,'0'),at,alias:'視聴者 12345678',body:'fixture'}]:[]})};};
 const ctx=vm.createContext({document,window,root,Math:math,Date:SimDate,setTimeout:(fn,ms)=>{const id=++next;timers.set(id,{fn,at:at+Math.max(0,ms)});return id;},clearTimeout:id=>timers.delete(id),AbortController,AbortSignal,Headers,fetch,confirm:()=>true});
 vm.runInContext(code+'\nmountSharedChat770(root,{p:"kick",id:"fixture",directHome935:'+direct+'},true);',ctx);
 for(;;){const item=[...timers].filter(([,t])=>t.at<end).sort((a,b)=>a[1].at-b[1].at)[0];if(!item)break;const [id,t]=item;timers.delete(id);at=t.at;t.fn();for(let i=0;i<24;i++)await Promise.resolve();assert.ok(count<9000);}
 assert.equal(cloud,direct?0:count);assert.equal(home,direct?count:0);
 if(down)assert.equal(count,4);
 document.hidden=true;listeners.visibilitychange();assert.equal(timers.size,0);
 return {count,home,cloud,reads,sessions};
}
const idle=await simulate(true,false),busy=await simulate(true,true),old=await simulate(false,true),down=await simulate(true,true,true);
assert.ok(busy.home>6900&&busy.home<7350&&idle.home<1600&&idle.home>=1400);assert.equal(busy.cloud,0);assert.equal(old.home,0);assert.equal(down.cloud,0);
console.log('PASS actual frontend virtual day; direct mode no Worker polling, legacy unchanged, failure no fallback:',{idle,busy,old,down});
