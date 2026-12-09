'use strict';
// Offline candidate. Source URL is not known; never schedule requests until explicitly confirmed.
function parseOugonsuiRoster(html){
 if(typeof html!=='string'||html.length>6000000||!/<\/html\s*>/i.test(html)||!/<title>\s*チーム黄金水\s*\|\s*Angel Neon Streaming Team\s*<\/title>/i.test(html))return null;
 const section=/<section\b[^>]*\bid=["']members["'][^>]*>([\s\S]*?)<\/section\s*>/i.exec(html)?.[1];
 if(!section||!section.includes('配信者プロフィール'))return null;
 const clean=section.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'').replace(/<!--[\s\S]*?-->/g,'');
 const cards=[...clean.matchAll(/<article\b([^>]*\bdata-kick-slug=["'][^"']*["'][^>]*)>([\s\S]*?)<\/article\s*>/gi)];
 if(cards.length<3||cards.length>50)return null;
 const members=[],review=[],seen=new Set();
 for(const [,attrs,body] of cards){
  const id=/\bdata-kick-slug=["']([a-z0-9_-]{1,40})["']/i.exec(attrs)?.[1]?.toLowerCase();
  const name=/<h3\b[^>]*>([\s\S]*?)<\/h3>/i.exec(body)?.[1]?.replace(/<[^>]*>/g,'').trim();
  if(!id||!name||name.length>100||seen.has(id)||!/\bclass=["'][^"']*\bkick-member\b[^"']*["']/i.test(attrs))return null;seen.add(id);
  const links=[...body.matchAll(/<a\b[^>]*\bhref=["']https:\/\/kick\.com\/([a-z0-9_-]{1,40})\/?["'][^>]*>([\s\S]*?)<\/a\s*>/gi)].map(m=>m[1].toLowerCase());
  if(links.length===1&&links[0]===id&&!['privacy','terms','categories','login','register'].includes(id))members.push({id,name});
  else review.push({id,name,reason:links.length?'channel-link-mismatch':'no-direct-kick-link'});
 }
 if(members.length<3)return null;
 return {team:'チーム黄金水',members,review};
}
const snapshot={
  "sourceUrl": null,
  "automaticSync": false,
  "source": "user-supplied roster HTML",
  "team": "チーム黄金水",
  "members": [
    {
      "id": "nekomakaguya",
      "name": "ねこま"
    },
    {
      "id": "miyabikun_reachout",
      "name": "みやびくん"
    },
    {
      "id": "akzbroadcasting",
      "name": "あかず"
    },
    {
      "id": "mizunyannyan",
      "name": "みずにゃん"
    },
    {
      "id": "kaihou777",
      "name": "かいほう"
    },
    {
      "id": "kana08kana",
      "name": "かなかーな"
    },
    {
      "id": "kyary1026",
      "name": "きゃりー"
    },
    {
      "id": "hmdhrys",
      "name": "HMDHRYS（ハマダ）"
    },
    {
      "id": "endynomikamado",
      "name": "横須賀エンディー"
    },
    {
      "id": "aiko1919",
      "name": "愛子"
    },
    {
      "id": "mygero",
      "name": "マイゲロ"
    }
  ],
  "review": [
    {
      "id": "panko3fx",
      "name": "パン粉3",
      "reason": "no-direct-kick-link"
    },
    {
      "id": "tokishizuka",
      "name": "土岐しずか",
      "reason": "channel-link-mismatch"
    },
    {
      "id": "wadowado",
      "name": "ねこまのヒモ・和道神人",
      "reason": "no-direct-kick-link"
    }
  ]
};
module.exports={parseOugonsuiRoster,snapshot};
if(require.main===module){const a=require('node:assert/strict');const html="<html><head><title>チーム黄金水 | Angel Neon Streaming Team</title></head><body><section id=\"members\"><h2>配信者プロフィール</h2><article class=\"member kick-member\" data-kick-slug=\"nekomakaguya\"><h3>ねこま</h3><a href=\"https://kick.com/nekomakaguya\">KICKで見る</a></article><article class=\"member kick-member\" data-kick-slug=\"miyabikun_reachout\"><h3>みやびくん</h3><a href=\"https://kick.com/miyabikun_reachout\">KICKで見る</a></article><article class=\"member kick-member\" data-kick-slug=\"panko3fx\"><h3>パン粉3</h3></article><article class=\"member kick-member\" data-kick-slug=\"akzbroadcasting\"><h3>あかず</h3><a href=\"https://kick.com/akzbroadcasting\">KICKで見る</a></article><article class=\"member kick-member\" data-kick-slug=\"tokishizuka\"><h3>土岐しずか</h3><a href=\"https://kick.com/mizunyannyan\">KICKで見る</a></article><article class=\"member kick-member\" data-kick-slug=\"mizunyannyan\"><h3>みずにゃん</h3><a href=\"https://kick.com/mizunyannyan\">KICKで見る</a></article><article class=\"member kick-member\" data-kick-slug=\"kaihou777\"><h3>かいほう</h3><a href=\"https://kick.com/kaihou777\">KICKで見る</a></article><article class=\"member kick-member\" data-kick-slug=\"kana08kana\"><h3>かなかーな</h3><a href=\"https://kick.com/kana08kana\">KICKで見る</a></article><article class=\"member kick-member\" data-kick-slug=\"kyary1026\"><h3>きゃりー</h3><a href=\"https://kick.com/kyary1026\">KICKで見る</a></article><article class=\"member kick-member\" data-kick-slug=\"hmdhrys\"><h3>HMDHRYS（ハマダ）</h3><a href=\"https://kick.com/hmdhrys\">KICKで見る</a></article><article class=\"member kick-member\" data-kick-slug=\"endynomikamado\"><h3>横須賀エンディー</h3><a href=\"https://kick.com/endynomikamado\">KICKで見る</a></article><article class=\"member kick-member\" data-kick-slug=\"aiko1919\"><h3>愛子</h3><a href=\"https://kick.com/aiko1919\">KICKで見る</a></article><article class=\"member kick-member\" data-kick-slug=\"mygero\"><h3>マイゲロ</h3><a href=\"https://kick.com/mygero\">KICKで見る</a></article><article class=\"member kick-member\" data-kick-slug=\"wadowado\"><h3>ねこまのヒモ・和道神人</h3></article></section></body></html>";const r=parseOugonsuiRoster(html);a.equal(r.members.length,11);a.equal(r.review.length,3);a.equal(r.review.find(x=>x.id==='tokishizuka').reason,'channel-link-mismatch');a.equal(parseOugonsuiRoster(html.replace('data-kick-slug="wadowado"','data-kick-slug="nekomakaguya"')),null);a.equal(parseOugonsuiRoster(html.replace('Angel Neon Streaming Team','other')),null);console.log('5 offline roster checks passed');}
