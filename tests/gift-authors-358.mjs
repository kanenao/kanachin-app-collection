import assert from 'node:assert/strict';
import {giftAuthorImage358,giftAuthorsFromHistory358,giftAuthorProfile358,giftAuthorProfilePage359,giftAuthorRoute358} from '../rankings/gift-authors-358.mjs';
const image='https://ir.cdn.nimg.jp/res/nage/thumbnail/user138114005_13.png?updatedAt=1786694756',creator={nickname:'りて',userPageUrl:'https://www.nicovideo.jp/user/138114005'},item={name:'ちょき',thumbnailUrl:image,giftCreator:creator};
assert.deepEqual(giftAuthorImage358(image),{asset:'user138114005_13.png',id:'138114005'});
assert.equal(giftAuthorImage358('https://ir.cdn.nimg.jp.evil.invalid/res/nage/thumbnail/user138114005_13.png'),null);
assert.equal(giftAuthorImage358('https://ir.cdn.nimg.jp/res/nage/thumbnail/santa.png'),null);
const data={meta:{status:200},data:{histories:[{advertiserName:'送信者は公開しない',userId:999,item},{item:{...item,giftCreator:{...creator,userPageUrl:'https://www.nicovideo.jp/user/999'}}},{item:{...item,giftCreator:null}}]}};
const expected={name:'ちょき',asset:'user138114005_13.png',id:'138114005',nickname:'りて',thumbnail:image,source:'official-gift-history'};
assert.deepEqual(giftAuthorsFromHistory358(data),[expected]);assert.doesNotMatch(JSON.stringify(giftAuthorsFromHistory358(data)),/送信者|999/);
assert.deepEqual(giftAuthorProfile358({meta:{status:200},data:{user:{id:123,nickname:'公式プロフィール'}}},'123'),{id:'123',nickname:'公式プロフィール',source:'official-user-profile'});
assert.equal(giftAuthorProfile358({meta:{status:200},data:{user:{id:456,nickname:'別人'}}},'123'),null);
let calls=0;const cache=new Map(),io={cache:{match:async k=>cache.get(k.url)?.clone(),put:async(k,v)=>cache.set(k.url,v.clone())},history:async()=>{calls++;return data;},profile:async id=>({meta:{status:200},data:{user:{id:Number(id),nickname:'プロフィール'}}})};
const request=new Request('https://fixture.local/api/gift-author-metadata?users=138114005,123&programs=lv123456');
const r=await(await giftAuthorRoute358(request,io)).json();assert.deepEqual(r.authors,[expected]);assert.equal(r.profiles[0].id,'123');assert.equal(calls,1);await giftAuthorRoute358(request,io);assert.equal(calls,1);assert.equal((await giftAuthorRoute358(new Request(request.url.replace('lv123456','../evil')),io)).status,400);
assert.equal((await giftAuthorRoute358(new Request(request.url,{headers:{'sec-fetch-site':'cross-site'}}),io)).status,400);
console.log('Gift author official history exact identity, public profile separate, sender privacy, cache, bad input passed');

const html='<div id="js-initial-userpage-data" data-initial-data="'+JSON.stringify({state:{userDetails:{userDetails:{type:'user',user:{id:123,nickname:'A&B',description:'不公開対象外'}}}}}).replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"></div>';
const page=giftAuthorProfilePage359(html,'123');assert.equal(page.data.user.nickname,'A&B');assert.equal(giftAuthorProfilePage359(html,'456'),null);assert.doesNotMatch(JSON.stringify(page),/description|不公開対象外/);
