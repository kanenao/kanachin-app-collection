'use strict';
// Review artifact builder: validates pre-signed fixed-feed candidates in RAM.
// No cryptographic key generation, private keys, network, filesystem writes or publishing.
const crypto=require('node:crypto'),{BASE,inspect,canonical}=require('../board-modular/feeds/signed-feeds.cjs'),{sha,fingerprint}=require('./verify-readiness.cjs');
function verifyBatch({approvedPins,core,board,states,approvedDigests}){
 if(!approvedPins||!approvedDigests||approvedPins.core===approvedPins.board)throw Error('independent approved role pins required');
 const result=[];
 for(const [service,x] of Object.entries({core,board})){
  if(!x)continue;
  if(fingerprint(x.publicKey)!==approvedPins[service])throw Error('unapproved role key');
  if(!Number.isSafeInteger(states?.[service]?.floor)||states[service].floor<1||!Number.isSafeInteger(states[service].seen)||states[service].seen<states[service].floor)throw Error('reviewed floor and seen required');
  const m=x.manifest,c=inspect(m,service,crypto.createPublicKey(x.publicKey),states[service]);
  if(!c||m.sequence<=states[service].seen||!Buffer.isBuffer(x.bytes)||!x.bytes.length||x.bytes.length>c.limit||sha(x.bytes)!==m.sha256||approvedDigests[service]!==m.sha256)throw Error('unsigned, stale or mismatched package');
  result.push({service,manifestName:service+'-manifest.json',packageName:c.package,manifest:Buffer.from(JSON.stringify(m)+'\n'),package:x.bytes,origin:BASE});
 }
 if(!result.length)throw Error('empty release');
 return result;
}
module.exports={verifyBatch,canonical,BASE};
