'use strict';
// One-shot local processing. Caller supplies trusted consent and capture timestamps.
const fs=require('node:fs'),path=require('node:path'),{execFile}=require('node:child_process');
const {prepare}=require('./local-ai-summary.cjs');
const {buildReviewEdition}=require('./live-review-edition.cjs');
const {liveEvidence}=require('./live-evidence.cjs');
const integer=n=>Number.isSafeInteger(n)&&n>=0;
function toTranscript(pair,clip,result,now){
 const c=pair?.current;
 if(pair?.editorialAllowed!==true||clip?.transcriptAllowed!==true||!c||clip.platform!==c.platform||clip.channelId!==c.channelId||clip.streamId!==c.streamId||clip.startedAt!==c.startedAt||clip.observedAt!==c.at||!integer(clip.captureStart)||!integer(clip.captureEnd)||clip.captureStart<c.startedAt||clip.captureEnd>c.at||clip.captureStart>=clip.captureEnd||clip.captureEnd-clip.captureStart>60000||c.at-clip.captureStart>300000)return null;
 if(result?.schema!==1||!integer(result.durationMs)||result.durationMs!==clip.captureEnd-clip.captureStart||!Array.isArray(result.segments)||result.segments.length<1||result.segments.length>30)return null;
 const segments=[];
 for(const s of result.segments){
  if(!integer(s?.startMs)||!integer(s.endMs)||s.startMs>=s.endMs||s.endMs>result.durationMs)return null;
  segments.push({id:s.id,from:clip.captureStart+s.startMs,to:clip.captureStart+s.endMs,text:s.text});
 }
 const x={platform:c.platform,channelId:c.channelId,streamId:c.streamId,startedAt:c.startedAt,observedAt:c.at,editorialAllowed:true,transcriptAllowed:true,segments};
 return prepare(x,now)?x:null;
}
function createWhisperReader({python,modelDirectory}){
 if(typeof python!=='string'||!path.isAbsolute(python)||!fs.statSync(python).isFile()||typeof modelDirectory!=='string'||!path.isAbsolute(modelDirectory)||!fs.statSync(modelDirectory).isDirectory())throw Error('absolute local executable and model directory required');
 return async function read(audio){
  if(typeof audio!=='string'||!path.isAbsolute(audio)||!/\.wav$/i.test(audio))throw Error('local WAV required');
  const stat=fs.statSync(audio);if(!stat.isFile()||stat.size>5*1024*1024)throw Error('invalid audio file');
  return new Promise((resolve,reject)=>execFile(python,[path.join(__dirname,'whisper-local.py'),audio,modelDirectory],{shell:false,windowsHide:true,timeout:75000,maxBuffer:65536,encoding:'utf8'},(err,stdout)=>{if(err)return reject(Error('transcription failed'));try{resolve(JSON.parse(stdout));}catch{reject(Error('invalid transcription'));}}));
 };
}
async function analyzeAudioEdition({observations,clip,selection},{transcribe,analyze,clock=Date.now}={}){
 if(!Array.isArray(observations)||observations.length>1000||typeof transcribe!=='function'||typeof analyze!=='function')throw Error('invalid audio edition');
 const rows=observations.filter(p=>p?.current?.platform===selection?.platform&&p.current.channelId===selection?.channelId).sort((a,b)=>b.current.at-a.current.at);
 const p=rows[0],c=p?.current,now=clock();
 const empty=()=>buildReviewEdition({observations,transcripts:[],selection},{analyze,clock});
 if(!p||p.editorialAllowed!==true||rows.filter(r=>r.current.at===c.at).length!==1)return empty();
 try{if(liveEvidence(c,p.previous,now).status!=='ok')return empty();}catch{return empty();}
 // Validate consent and timestamps before reading any audio.
 if(!toTranscript(p,clip,{schema:1,durationMs:clip?.captureEnd-clip?.captureStart,segments:[{id:'preflight',startMs:0,endMs:1,text:'preflight'}]},now))return empty();
 let x=null;
 try{x=toTranscript(p,clip,await transcribe(clip.audioPath),clock());}catch{}
 return buildReviewEdition({observations,transcripts:x?[x]:[],selection},{analyze,clock});
}
module.exports={createWhisperReader,toTranscript,analyzeAudioEdition};
