'use strict';
// Offline parser for publicly posted Kickers news. Never mutate roster membership from headlines alone.
function parseKickersNews(html){
 if(typeof html!=="string"||html.length>6000000||!/<\/html\s*>/i.test(html)||!/<title>\s*ニュース\s*\|\s*キッカーズ公式サイト\s*<\/title>/i.test(html))return null;
 const links=[...html.matchAll(/<link\b[^>]*>/gi)].filter(m=>/\brel=["']canonical["']/i.test(m[0])).map(m=>/\bhref=["']([^"']+)["']/i.exec(m[0])?.[1]);
 if(links.length!==1||links[0]!=="https://kickers.tokyo/news")return null;
 const main=/<main\b[^>]*>([\s\S]*?)<\/main\s*>/i.exec(html)?.[1];if(!main||!main.includes("最新のニュース"))return null;
 const clean=main.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,"").replace(/<!--[\s\S]*?-->/g,"");
 const decode=s=>s.replace(/<[^>]*>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&nbsp;/g," ").trim();
 const rows=[],seen=new Set();
 for(const m of clean.matchAll(/<a\b[^>]*\bhref=["']\/news\/([1-9]\d{0,8})["'][^>]*>([\s\S]*?)<\/a\s*>/gi)){
  const id=m[1],body=m[2],title=decode(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i.exec(body)?.[1]||"");
  const date=/<span\b[^>]*>\s*(\d{4})\.(\d{2})\.(\d{2})\s*<\/span>/i.exec(body),category=/<span\b[^>]*>\s*(MEMBER|INFO|EVENT)\s*<\/span>/i.exec(body)?.[1];
  const alt=decode(/<img\b[^>]*\balt=["']([^"']+)["']/i.exec(body)?.[1]||"");
  if(!title||title.length>300||title!==alt||!date||!category||seen.has(id))return null;
  const day=date.slice(1).join("-"),ms=Date.parse(day+"T00:00:00Z");if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==day)return null;
  seen.add(id);rows.push({id,date:day,category,title,url:"https://kickers.tokyo/news/"+id,membershipNotice:category==="MEMBER"||/脱退|降格|昇格|加入|就任|罷免|移籍/.test(title)});
 }
 if(rows.length<1||rows.length>30)return null;
 return rows.sort((a,b)=>b.date.localeCompare(a.date)||Number(b.id)-Number(a.id));
}
module.exports={parseKickersNews};
if(require.main===module){const assert=require('node:assert/strict');const sample="<html><head><title>ニュース | キッカーズ公式サイト</title><link rel=\"canonical\" href=\"https://kickers.tokyo/news\"></head><body><main><h2>最新のニュース</h2><a href=\"/news/114\"><img alt=\"横山緑・かつき・はしもとくん 配信者格付けチェック出演のお知らせ\"><span>2026.12.07</span><span>EVENT</span><h3>横山緑・かつき・はしもとくん 配信者格付けチェック出演のお知らせ</h3></a><a href=\"/news/113\"><img alt=\"めじろう・スティーブ 脱退 / ハライタ 4軍（非公式）降格のお知らせ\"><span>2026.12.01</span><span>MEMBER</span><h3>めじろう・スティーブ 脱退 / ハライタ 4軍（非公式）降格のお知らせ</h3></a><a href=\"/news/112\"><img alt=\"キッカーズ3軍 100人チャレンジ始動\"><span>2026.12.01</span><span>INFO</span><h3>キッカーズ3軍 100人チャレンジ始動</h3></a><a href=\"/news/111\"><img alt=\"キッカーズ2軍 黒澤 自主脱退のお知らせ\"><span>2026.11.26</span><span>INFO</span><h3>キッカーズ2軍 黒澤 自主脱退のお知らせ</h3></a><a href=\"/news/110\"><img alt=\"キッカーズ1軍 黒澤 2軍降格および3軍監督罷免のお知らせ\"><span>2026.11.22</span><span>MEMBER</span><h3>キッカーズ1軍 黒澤 2軍降格および3軍監督罷免のお知らせ</h3></a><a href=\"/news/109\"><img alt=\"キッカーズ3軍 ロバーツ 脱退のお知らせ\"><span>2026.11.20</span><span>MEMBER</span><h3>キッカーズ3軍 ロバーツ 脱退のお知らせ</h3></a><a href=\"/news/108\"><img alt=\"ハニー大木 BreakingDownオーディション出演のお知らせ\"><span>2026.11.20</span><span>INFO</span><h3>ハニー大木 BreakingDownオーディション出演のお知らせ</h3></a><a href=\"/news/107\"><img alt=\"キッカーズ2軍 ハニー大木 スパイ就任のお知らせ\"><span>2026.11.20</span><span>MEMBER</span><h3>キッカーズ2軍 ハニー大木 スパイ就任のお知らせ</h3></a></main></body></html>";const result=parseKickersNews(sample);assert.equal(result.length,8);assert.equal(result.filter(x=>x.membershipNotice).length,5);assert.equal(result.filter(x=>x.membershipNotice&&x.title.includes('黒澤'))[0].id,'111');assert.equal(parseKickersNews(sample.replace('2026.12.07','2026.02.30')),null);assert.equal(parseKickersNews(sample.replace('href="/news/114"','href="/news/113"')),null);assert.equal(parseKickersNews(sample.replace('alt="横山緑','alt="別人')),null);assert.equal(parseKickersNews(sample.replace('https://kickers.tokyo/news','https://example.com/news')),null);console.log('7 Kickers news fixture checks passed');}
