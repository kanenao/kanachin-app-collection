'use strict';
const status=require('./service-status.cjs');
// Single real-clock operational cycle in a disposable fixture. No default
// network transport or production activation. State reports actual activation
// separately from signed feed availability/pending.
class OperationalRuntimeProof {
 constructor({coordinator,feeds,readBoardStatus,data}){
  if(process.env.RANKING_OFFLINE_TEST!=='1'||!coordinator||!feeds||typeof readBoardStatus!=='function')throw Error('offline runtime fixture only');
  this.c=coordinator;this.feeds=feeds;this.readBoardStatus=readBoardStatus;this.data=data;this.timer=null;this.firstTimer=null;this.busy=false;this.stopped=false;
 }
 async publish(override=null){
  let core,board;try{core=this.c.statusState()}catch{core={state:'unknown'}}
  try{const b=await this.readBoardStatus();board={state:b.state,activeSequence:b.sequence,activationFloor:b.floor,seenSequence:b.seen,pendingSequence:b.pending,rejectedSequence:b.rejected,retainedPackages:b.retainedDirs,externalOpen:b.externalBoardOpen}}catch{board={state:'unknown',externalOpen:null}}
  if(override)core.state=override;
  for(const [service,target] of [['core',core],['board',board]]){target.feedState=this.feeds.latest[service]?.state;target.lastFeedCheck=this.feeds.latest[service]?.checkedAt;target.nextFeedCheck=this.feeds.next[service]}
  status.write(this.data,{schema:1,checkedAt:Date.now(),core,board});
 }
 async tick(){
  if(this.stopped||this.busy)return {state:'busy'};this.busy=true;
  try{await this.publish();const result=await this.c.cycle(this.feeds,{beforeApply:()=>this.publish('updating')});await this.publish();return result}
  catch(e){try{await this.publish()}catch{}throw e}
  finally{this.busy=false}
 }
 start(){if(this.timer||this.firstTimer||this.stopped)return;const cycle=()=>{void this.tick().catch(()=>{})};cycle();const repeat=()=>{this.timer=setInterval(cycle,30000);this.timer.unref()};if(this.feeds.compatPolicy){this.firstTimer=setTimeout(()=>{this.firstTimer=null;if(!this.stopped){cycle();repeat()}},this.feeds.compatPolicy.coreFirstDelayMs);this.firstTimer.unref()}else repeat()}
 async stop(){this.stopped=true;clearInterval(this.timer);clearTimeout(this.firstTimer);this.timer=null;this.firstTimer=null;const until=Date.now()+30000;while(this.busy&&Date.now()<until)await new Promise(r=>setTimeout(r,50));if(this.busy)throw Error('runtime cycle still busy')}
}
module.exports={OperationalRuntimeProof};
