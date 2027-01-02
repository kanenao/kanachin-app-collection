import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import { authorizedNicoSource934, nicoNativeHtml934, nicoNativeRoute934, authorizedHlsRequest936, NICO_HLS_ASSET936, NICO_HLS_INTEGRITY936 } from '../rankings/nico-native-player-934.mjs';
assert.deepEqual(authorizedNicoSource934('https://media.example/live.m3u8'),{href:'https://media.example/live.m3u8',hls:true});
assert.equal(authorizedNicoSource934('https://media.example/live.mp4').hls,false);
for(const url of ['http://media.example/live.mp4','https://a:b@media.example/live.mp4','https://media.example:8443/live.mp4','https://live.nicovideo.jp/watch/lv123456','https://x.nimg.jp/live.m3u8','https://live.nicovideo.jp./live.m3u8','https://kick.com/live.m3u8','https://media.example/live.mp4#fragment','javascript:alert(1)'])assert.equal(authorizedNicoSource934(url),null,url);
const req=(q='',method='GET')=>new Request('https://fixture.test/KANACHINTV/nico-player'+q,{method});
let response=nicoNativeRoute934(req('?program=lv123456'));assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');assert.match(response.headers.get('content-security-policy'),/connect-src https:/);
const html=await response.text();assert.match(html,/lv123456/);assert.match(html,/<video[^>]*preload="none"/);assert.doesNotMatch(html,/<video[^>]*\ssrc=/);assert.match(html,/id="consent"[^>]*required/);new Function(html.split('<script>')[1].split('</script>')[0]);
assert.equal(nicoNativeRoute934(req('?program=bad')).status,400);assert.equal(nicoNativeRoute934(req('?url=https://media.example/live.mp4')).status,400);assert.equal(nicoNativeRoute934(req('?program=lv123456&program=lv123457')).status,400);assert.equal(nicoNativeRoute934(req('','POST')).status,405);assert.equal(await nicoNativeRoute934(req('','HEAD')).text(),'');assert.doesNotMatch(nicoNativeHtml934('<script>alert(1)</script>'),/<script>alert/);
console.log('Authorized browser player and route checks PASS');

const embedded=nicoNativeRoute934(req('?program=lv123456&embed=1'));assert.equal(embedded.status,200);assert.match(embedded.headers.get('content-security-policy'),/frame-ancestors 'self'/);assert.match(await embedded.text(),/data-embedded="true"/);
assert.match(nicoNativeRoute934(req('?program=lv123456')).headers.get('content-security-policy'),/frame-ancestors 'none'/);
for(const q of ['?embed=1','?program=lv123456&embed=0','?program=lv123456&embed=1&embed=1'])assert.equal(nicoNativeRoute934(req(q)).status,400);

const file=fs.readFileSync('.'+NICO_HLS_ASSET936);assert.equal('sha256-'+createHash('sha256').update(file).digest('base64'),NICO_HLS_INTEGRITY936);assert.ok(fs.readFileSync('wrangler.jsonc','utf8').includes('!'+NICO_HLS_ASSET936));assert.ok(fs.readFileSync('.assetsignore','utf8').includes('!'+NICO_HLS_ASSET936));
const src='https://media.example/live.m3u8',r=await authorizedHlsRequest936({url:'https://media.example/sub/segment.m4s'},{credentials:'include',redirect:'follow'},src);assert.equal(r.credentials,'omit');assert.equal(r.redirect,'error');assert.equal(r.referrerPolicy,'no-referrer');
for(const context of [{url:'https://other.example/segment.m4s'},{url:'https://live.nicovideo.jp/live.m3u8'},{url:'http://media.example/segment.m4s'},{url:'https://media.example/key',type:'key'},{url:'https://media.example/key',keyInfo:{}},{url:'https://user:pass@media.example/segment.m4s'}])await assert.rejects(authorizedHlsRequest936(context,{},src));
console.log('Pinned HLS library and authorized request policy PASS');
