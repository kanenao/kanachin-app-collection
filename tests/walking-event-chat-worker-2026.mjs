import {walkingChatRoute,walkingChatInternal,walkingChatAlarm} from '../rankings/walking-event-chat-2026.mjs';
const now=Date.parse('2026-12-31T12:00:00+09:00');
export class ChatFixture{constructor(ctx){this.ctx=ctx}async fetch(r){return walkingChatInternal(r,this.ctx.storage,now)}async alarm(){await walkingChatAlarm(this.ctx.storage,Date.now())}}
export default {fetch(r,env){return walkingChatRoute(r,{exports:{RankingLiveHub:env.CHAT}},caches.default,now)}};
