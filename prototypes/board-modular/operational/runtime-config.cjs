'use strict';
const crypto=require('node:crypto'),{BASE,INTERVAL,SignedFeedsProof}=require('../feeds/signed-feeds.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
// Production-shaped config is intentionally fixture-only until operator trust
// provisioning/authorized release publishing and installation are complete.
function validate(config,keys){
 if(!config||config.schema!==1||config.origin!==BASE||config.intervalMs!==INTERVAL||config.boardKeySha!==sha(keys.board)||config.coreKeySha!==sha(keys.core)||config.boardKeySha===config.coreKeySha)throw Error('invalid signed feed configuration');
 for(const k of ['board','core'])if(crypto.createPublicKey(keys[k]).asymmetricKeyType!=='ed25519')throw Error('invalid public key');
 if(Object.keys(config).length!==5)throw Error('unexpected configuration field');
 return {origin:BASE,intervalMs:INTERVAL};
}
function realClockFeed({config,keys,fetcher,readBoardState,readCoreState,stageBoard,stageCore}){
 if(process.env.RANKING_OFFLINE_TEST!=='1')throw Error('operational fixture only');
 validate(config,keys);
 // No alternate URL/provider, no fallback credential, and no default network
 // fetcher: the reviewed installer must eventually authorize the fixed feed.
 return new SignedFeedsProof({fetcher,boardKey:keys.board,coreKey:keys.core,readBoardState,readCoreState,stageBoard,stageCore,now:Date.now});
}
module.exports={validate,realClockFeed};
