export function validKickChatPattern567(x,start,now){
 const cnt=n=>Number.isSafeInteger(n)&&n>=0&&n<=1200;
 if(x?.model!=='group-pattern-567'||x.source!=='signed-webhook'||x.start!==start||!Number.isSafeInteger(start)||start<=0||!Number.isSafeInteger(x.at)||x.at<start+60000||x.at>now||now-x.at>60000||x.seconds!==60||![x.total,x.eligible,x.repeatMessages,x.crossMessages,x.burstMessages].every(cnt)||x.total<20||x.eligible<12||x.eligible>x.total||x.repeatMessages>x.eligible||x.crossMessages>x.repeatMessages||x.burstMessages>x.total||typeof x.combined!=='boolean')return null;
 if(x.combined&&!(x.repeatMessages>=8&&x.repeatMessages/x.eligible>=.3&&(x.burstMessages>=8&&x.burstMessages/x.total>=.2||x.crossMessages>=8&&x.crossMessages/x.eligible>=.25)))return null;
 return {model:x.model,source:x.source,start:x.start,at:x.at,seconds:60,total:x.total,eligible:x.eligible,repeatMessages:x.repeatMessages,crossMessages:x.crossMessages,burstMessages:x.burstMessages,combined:x.combined};
}

export function validKickChatCoverage588(x,start,now){
 const pending=['session-unconfirmed','warming','capacity','few-messages','few-participants','filter-time','filter-anonymity','filter-id','filter-mixed','receipt-path-insufficient'],observed=['pattern','no-pattern','limited'];
 if(x?.model!=='group-coverage-588'||x.source!=='signed-webhook'||x.start!==start||!Number.isSafeInteger(start)||start<=0||!Number.isSafeInteger(x.at)||x.at<start||x.at>now||now-x.at>60000||x.seconds!==60)return null;
 if(pending.includes(x.reason)){if(x.repeat!=='unknown'||x.burst!=='unknown')return null;}
 else if(x.at<start+60000||!observed.includes(x.burst)||!(x.reason==='ready'&&observed.includes(x.repeat)||x.reason==='partial-text'&&x.repeat==='short-text-insufficient'))return null;
 return {model:x.model,source:x.source,start:x.start,at:x.at,seconds:60,reason:x.reason,repeat:x.repeat,burst:x.burst};
}
