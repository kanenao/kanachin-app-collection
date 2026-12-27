import assert from 'node:assert/strict';
import {decodeFestivalPoll430,initialPoll430,advanceFestivalPoll430,readFestivalSegment430,SEED430} from '../rankings/nico-festival-polls-430.mjs';
const bytes=s=>new Uint8Array(Buffer.from(s)), maps=new Map(),token=(data)=>{const t=new Uint8Array([maps.size+1]);maps.set(t,data);return t;},fields=(b,repeated,cb)=>{const map=maps.get(b);if(!map)throw Error('not fixture');if(repeated&&map.has(repeated)){for(const x of map.get(repeated))cb(x);}return map;};
const at=SEED430+2000,stamp=token(new Map([[1,BigInt(Math.floor(at/1000))],[2,0n]])),meta=token(new Map([[2,stamp]])),choice=(label,p)=>token(new Map([[1,bytes(label)],[3,BigInt(p)]])),enq=(status,red,white,question='どちらの歌唱が良かったですか？')=>token(new Map([[1,bytes(question)],[2,[choice('紅組',red),choice('白組',white)]],[3,BigInt(status)]])),chunk=(status,red,white,q)=>new Map([[1,meta],[4,token(new Map([[2,enq(status,red,white,q)]]))]]);
assert.equal(decodeFestivalPoll430(chunk(2,431,569),fields).whitePercent,56.9);assert.equal(decodeFestivalPoll430(chunk(2,700,400),fields),null);assert.equal(decodeFestivalPoll430(chunk(2,431,569,'不明な質問'),fields),null);assert.equal(decodeFestivalPoll430(new Map([[1,meta],[2,token(new Map())]]),fields),null);
const p=initialPoll430(),now=at+50000,open={kind:'open',at:SEED430+1000,round:null},result={kind:'result',at:SEED430+2000,round:null,redPercent:43.1,whitePercent:56.9,winner:'white'},seg={start:SEED430-1000,end:SEED430+16000,events:[open,result],complete:true};
const x=advanceFestivalPoll430(p,[seg],[],now);assert.equal(x.lastRound,3);assert.equal(x.rounds[0].points,1);assert.equal(x.rounds[0].whitePercent,56.9);assert.equal(x.cursor,seg.end);
const gap=advanceFestivalPoll430(p,[{...seg,start:SEED430+1000}],[],now);assert.equal(gap.rounds.length,0);assert.equal(gap.cursor,SEED430);
const incomplete=advanceFestivalPoll430(p,[{...seg,complete:false}],[],now);assert.equal(incomplete.rounds.length,0);
const noOpen=advanceFestivalPoll430(p,[{...seg,events:[result]}],[],now);assert.equal(noOpen.rounds.length,0);assert.equal(noOpen.pending.whitePercent,56.9);assert.equal(noOpen.blocked,true);
const explicit=advanceFestivalPoll430(p,[{...seg,events:[{...result,round:3}]}],[],now);assert.equal(explicit.rounds[0].round,3);
console.log('Official NDGR enquete decoder, tenths, open/result, contiguous segment, explicit ID, incomplete/gap and unknown-round guard PASS');

const streamIO={activityFields:fields,async *activityFrames(){yield new Map([[5,0n]]);yield chunk(1,0,0);yield chunk(2,431,569);}};
const full=await readFestivalSegment430(streamIO,{url:'fixture',start:SEED430,end:SEED430+16000},AbortSignal.timeout(1000));assert.equal(full.complete,true);assert.equal(full.events.length,2);assert.equal(full.events[1].whitePercent,56.9);
const broken=await readFestivalSegment430({...streamIO,async *activityFrames(){yield new Map([[5,0n]]);yield chunk(1,0,0);throw Error('truncated');}},{url:'fixture'},AbortSignal.timeout(1000));assert.equal(broken.complete,false);console.log('Flushed can precede results: whole segment must complete before advancing PASS');
