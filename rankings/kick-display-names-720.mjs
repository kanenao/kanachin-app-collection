// Presentation-only: exact Kick slug + numeric account identity, no guessing or writes.
// Sources: 2026-12-30 walking profile verification, user corrections, official self-introductions.
// A published alias is a reference, not a current official display-name assertion.
const checkedAt=Date.parse('2026-12-30T18:10:00+09:00');
const previous720=[["shimitchan2525","57830692","しみっちゃん","public-team-profile"],["minaminomao","56791489","みなみの魔王","user-corrected-profile"],["hashimotokun78","12926647","はしもと","public-team-profile"],["zingisukan2525","57435527","ジンギスカン","public-team-profile"],["hoshishibuya","59801563","ホッシー","public-team-profile"],["220ninimaru","9201758","かつき","public-team-profile"],["kurosawa2525","57143254","黒澤","public-profile"],["orehareowakiga","83926653","レオ","public-team-profile"],["sinyacho","58157738","しんやっちょ","public-team-profile"],["sinzi_jimny","119712976","シンジ","public-team-profile"],["koiwaiking","131890019","小岩井","public-team-profile"],["neji_kouchou","80784156","ネジコーチョー","public-team-profile"],["akane_kick","59011932","あかね","public-team-profile"],["ikesuka","84507101","イケスカ","public-team-profile"],["nodazourip","57844209","野田草履","public-profile"],["doku_m","57834074","どくＭ","public-team-profile"],["nobuheadchef","57502260","のぶ料理長","public-profile"],["annonkun","124829353","あんのん","public-profile"],["sisiku","58266681","449","user-corrected-profile"],["kofunaba_kent","56810108","こふなば","public-team-profile"],["himawari_sunflower","58259129","ひまわり","public-team-profile"],["kimono_chan","58345476","kimonoちゃん","public-self-name"],["ririka-kannagi","74727868","大天使りりか","public-self-name"],["tsubanyan","59196485","にゃんつば","public-self-name"]].map(([slug,id,name,source])=>Object.freeze({slug,id,name,source,checkedAt}));
// 2026-12-31 JST: public live account identity + linked public profile / self-introduction.
// The original Kick account name remains separately available. No phonetic guesses.
const new750=[["korekore_ch","58166499","コレコレ","public-own-site","https://www.koretan.com/"],["hidonna","59386947","ヒドンナ","public-linked-sns","https://www.youtube.com/@HIDONNA"],["oechan","43248051","おおえのたかゆき","public-linked-sns","https://www.youtube.com/channel/UCFJ5pUuEB2g0RkeFPqvSD_A"],["matiasu","79469166","マティアス","public-linked-sns","https://twitcasting.tv/swh_toto"],["una_0_0","63878617","うなぁ","public-linked-sns","https://twitcasting.tv/una_0_0_"],["simoyaka","46074862","しもやか","public-linked-sns","https://www.youtube.com/channel/UCSkoGxbNiGnv0QUFLih2KnA"],["moonymanv","57531550","ムーニーマン","public-linked-sns","https://www.youtube.com/@MoonyManv"],["kajitetuegg","57774938","カジテツ玉子","public-self-name","https://kick.com/kajitetuegg"],["kagawapro","57870258","ティロ・フィナーレ加川","public-linked-sns","https://twitcasting.tv/chara2shinai"],["minaharu0903","103829603","みなはる","public-self-name","https://kick.com/minaharu0903"],["chiko_sapporo","122037290","chiko極SAPPOROちゃんねる。","public-linked-sns","https://www.youtube.com/channel/UCt4-_bPb1T4bkyhZLhRCKxQ"],["ssawada","92938633","問題の沢田","public-linked-sns","https://www.youtube.com/@%E6%B2%A2%E7%94%B0%E5%B0%9A%E8%BC%9D-y5d"]].map(([slug,id,name,source,evidenceUrl])=>Object.freeze({slug,id,name,source,evidenceUrl,checkedAt:1798644002317}));
export const KICK_NAMES720=Object.freeze([...previous720,...new750]);
const bySlug=new Map(KICK_NAMES720.map(x=>[x.slug,x]));
const numeric=x=>typeof x==='number'&&Number.isSafeInteger(x)&&x>0?String(x):typeof x==='string'&&/^[1-9]\d{0,14}$/.test(x)?x:null;
const validSlug=x=>typeof x==='string'&&/^[a-z0-9_-]{1,40}$/.test(x);
const jp=x=>typeof x==='string'&&/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(x);
const labels={'public-team-profile':'公開チーム名簿・Kickプロフィール照合済み（参考）','public-profile':'公開Kickプロフィール照合済み（参考）','public-self-name':'本人公開Kick自己紹介の表記','public-own-site':'本人公式サイトのKickリンク・公開アカウント照合済み（参考）','public-linked-sns':'本人公開SNS・Kickアカウント照合済み（参考）','user-corrected-profile':'利用者提供・本人公開Kickプロフィール照合済み（参考）'};
export function verifiedKickName720(row){
 if(!row||row.platform&&row.platform!=='kick')return null;
 const slug=validSlug(row.slug)?row.slug:validSlug(row.id)&&bySlug.has(row.id)?row.id:null;
 if(!slug)return null;const v=bySlug.get(slug);if(!v)return null;
 // ID supplied by ranking observations, official API, or saved directory identity.
 const fields=[row.viewerBroadcasterId288,row.kickOfficialId,row.kickBroadcasterId,row.accountId,row.broadcasterId].filter(x=>x!==null&&x!==undefined&&x!=='');
 if(typeof row.id==='string'&&/^u[1-9]\d{0,14}$/.test(row.id))fields.push(row.id.slice(1));
 if(typeof row.creator==='string'&&/^u[1-9]\d{0,14}$/.test(row.creator))fields.push(row.creator.slice(1));
 if(row.slug&&numeric(row.id))fields.push(row.id);
 if(!fields.length||fields.some(x=>numeric(x)!==v.id))return null;
 // Conflicting explicit account slug or official avatar account is not accepted.
 if(typeof row.id==='string'&&validSlug(row.id)&&row.id!==slug&&row.id!=='u'+v.id&&row.id!=='s'+slug&&row.id!==v.id)return null;
 const image=row.profilePicture||row.avatar;if(typeof image==='string'){const m=/^https:\/\/files\.kick\.com\/images\/user\/([1-9]\d{0,14})\//.exec(image);if(m&&m[1]!==v.id)return null;}
 return v;
}
export function kickNameRow720(row){
 const v=verifiedKickName720(row);if(!v)return row;
 const original=typeof row.name==='string'&&row.name?row.name:v.slug;
 const name=jp(original)&&v.source!=='user-corrected-profile'?original:v.name;
 return {...row,name,kickOriginalName:row.kickOriginalName||original,kickNameReference720:{name:v.name,slug:v.slug,source:labels[v.source],checkedAt:v.checkedAt,url:'https://kick.com/'+v.slug,...(v.evidenceUrl?{evidenceUrl:v.evidenceUrl}:{})}};
}
export function kickFrameNames720(data){
 const f=data?.frames?.kick;if(!Array.isArray(f?.entries))return data;
 return {...data,frames:{...data.frames,kick:{...f,entries:f.entries.map(kickNameRow720)}}};
}
export function kickDirectoryNames720(data,p,id=null){
 if(p!=='kick'||!data||data.status!=='ok')return data;
 const profile=data.profile?kickNameRow720({...data.profile,id:data.profile.id||id,platform:'kick'}):null;
 return {...data,...(Array.isArray(data.rows)&&data.platform==='kick'?{rows:data.rows.map(kickNameRow720)}:{}),...(profile?.kickNameReference720?{profile}:{})};
}
export function exactKickAlias720(q){
 if(typeof q!=='string'||!q.trim())return null;
 const norm=x=>x.normalize('NFKC').trim().toLowerCase(),matches=KICK_NAMES720.filter(x=>norm(x.name)===norm(q));
 return matches.length===1?matches[0]:null;
}

export function kickGiftNames720(d,news){
 const key=news?'events':'rows';if(!Array.isArray(d?.[key]))return d;
 return {...d,[key]:d[key].map(r=>{const named=kickNameRow720({id:r.slug,viewerBroadcasterId288:news?r.channelId:r.id,name:r.slug});return named.kickNameReference720?{...r,name:named.name,kickNameReference720:named.kickNameReference720}:r;})};
}
