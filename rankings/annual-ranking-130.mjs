const OFFSET=32400000;
const specs={nico:{ad:['points'],programGift:['points'],giftTypes:['points','count'],followers:['increase','latest']},kick:{received:['kicks','giftSubs'],giftTypes:['count'],followers:['increase','latest']}};
const count=x=>Number.isSafeInteger(x)&&x>=0,positive=x=>Number.isSafeInteger(x)&&x>0;
const label=(x,limit=150)=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,limit):'';
const uid=x=>/^u[1-9]\d{0,14}$/.test(x||''),owner=x=>/^(?:user|ch):[1-9]\d{0,14}$/.test(x||'');
export function annualRankingQuery130(params,now=Date.now()){
 const platform=params.get('platform'),kind=params.get('kind'),mode=params.get('mode'),raw=params.get('year'),pageRaw=params.get('page')||'1';
 if(!Object.hasOwn(specs,platform)||!Object.hasOwn(specs[platform],kind)||!specs[platform][kind].includes(mode)||!/^\d{4}$/.test(raw||'')||! /^[1-9]\d{0,3}$/.test(pageRaw))return null;
 for(const key of ['platform','kind','mode','year','page'])if(params.getAll(key).length>1)return null;
 const year=Number(raw),page=Number(pageRaw),current=new Date(now+OFFSET).getUTCFullYear();if(year<2007||year>current||kind==='followers'&&page>2)return null;return {platform,kind,mode,year,page};
}
const fields=['recordCount','receiptCount','totalPoints','programCount','conflictReceipts','insufficient','conflicts','total'];
export function annualRankingPublic130(d,q,now=Date.now()){
 const from=Date.UTC(q.year,0,1)-OFFSET,to=Date.UTC(q.year+1,0,1)-OFFSET,base={...q,from,to,partial:true,featureReady:false,status:'waiting',checkedAt:null,rows:[],total:null,totalPoints:null,recordCount:null,receiptCount:null,programCount:null,firstAt:null,lastAt:null,nextPage:null};
 if(!d||d.featureReady!==true||!['ok','waiting'].includes(d.status)||Object.keys(q).some(k=>d[k]!==q[k])||d.from!==from||d.to!==to||!positive(d.checkedAt)||d.checkedAt>now+30000||now-d.checkedAt>300000||!Array.isArray(d.rows)||d.rows.length>100)return base;
 const within=x=>positive(x)&&x>=from&&x<to&&x<=now;
 const pair=r=>within(r.firstAt)&&within(r.lastAt)&&r.firstAt<=r.lastAt;
 const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00+09:00'))&&new Date(Date.parse(x+'T00:00:00+09:00')+OFFSET).toISOString().slice(0,10)===x&&Date.parse(x+'T00:00:00+09:00')>=from&&Date.parse(x+'T00:00:00+09:00')<to&&Date.parse(x+'T00:00:00+09:00')<=now;
 const name=r=>({name:label(r.name)||null});
 const slug=r=>q.platform==='kick'&&/^[a-z0-9_-]{1,40}$/.test(r.slug||'')?r.slug:null;
 const unit=r=>r.kind==='kicks'&&r.unit==='Kicks'||r.kind==='giftSubs'&&r.unit==='件';
 const rows=[];for(const r of d.rows){if(!r||typeof r!=='object')return {...base,featureReady:true,checkedAt:d.checkedAt};
  let out=null;
  if(q.kind==='followers'&&uid(r.id)&&positive(r.rank)&&pair(r)&&count(r.firstValue)&&count(r.lastValue)&&Number.isSafeInteger(r.change)&&r.change===r.lastValue-r.firstValue&&positive(r.days)&&(q.mode==='latest'||r.days>=2)){out={id:r.id,...name(r),slug:slug(r),rank:r.rank,firstValue:r.firstValue,lastValue:r.lastValue,change:r.change,firstAt:r.firstAt,lastAt:r.lastAt,days:r.days};}
  if(q.platform==='nico'&&q.kind==='ad'&&owner(r.owner)&&positive(r.rank)&&pair(r)&&r.firstAt<r.lastAt&&count(r.points)&&positive(r.intervals)&&positive(r.programCount))out={owner:r.owner,...name(r),rank:r.rank,points:r.points,intervals:r.intervals,programCount:r.programCount,firstAt:r.firstAt,lastAt:r.lastAt};
  if(q.platform==='nico'&&q.kind==='programGift'&&/^lv\d{5,15}$/.test(r.program||'')&&(r.owner===null||/^[uc][1-9]\d{0,14}$/.test(r.owner))&&positive(r.rank)&&pair(r)&&count(r.points)&&positive(r.receiptCount)){const start=positive(r.startedAt)&&r.startedAt<=r.firstAt?r.startedAt:null;out={program:r.program,owner:r.owner,...name(r),title:label(r.title)||'番組名未取得',rank:r.rank,points:r.points,receiptCount:r.receiptCount,firstAt:r.firstAt,lastAt:r.lastAt,startedAt:start,crossYearStart:start===null?null:start<from};}
  if(q.platform==='nico'&&q.kind==='giftTypes'&&label(r.name,100)&&positive(r.rank)&&pair(r)&&count(r.points)&&positive(r.count)&&count(r.creatorCount)&&positive(r.programCount))out={name:label(r.name,100),rank:r.rank,points:r.points,count:r.count,creatorCount:r.creatorCount,programCount:r.programCount,firstAt:r.firstAt,lastAt:r.lastAt};
  if(q.platform==='kick'&&q.kind==='received'&&r.kind===q.mode&&unit(r)&&uid(r.id)&&positive(r.rank)&&count(r.amount)&&positive(r.count)&&day(r.firstDay)&&day(r.lastDay)&&r.firstDay<=r.lastDay)out={id:r.id,...name(r),slug:slug(r),kind:r.kind,unit:r.unit,rank:r.rank,amount:r.amount,count:r.count,firstDay:r.firstDay,lastDay:r.lastDay};
  if(q.platform==='kick'&&q.kind==='giftTypes'&&unit(r)&&count(r.amount)&&positive(r.count)&&positive(r.receiverCount)&&day(r.firstDay)&&day(r.lastDay)&&r.firstDay<=r.lastDay)out={kind:r.kind,unit:r.unit,amount:r.amount,count:r.count,receiverCount:r.receiverCount,firstDay:r.firstDay,lastDay:r.lastDay};
  if(!out)return {...base,featureReady:true,checkedAt:d.checkedAt};rows.push(out);
 }
 const status=d.status==='ok'&&rows.length?'ok':'waiting',out={...base,featureReady:true,status,checkedAt:d.checkedAt,rows:status==='ok'?rows:[],nextPage:d.nextPage===q.page+1&&(q.kind!=='followers'||q.page<2)?d.nextPage:null};
 for(const k of fields)if(count(d[k]))out[k]=d[k];
 if(pair(d)){out.firstAt=d.firstAt;out.lastAt=d.lastAt;}
 if(day(d.firstDay)&&day(d.lastDay)&&d.firstDay<=d.lastDay){out.firstDay=d.firstDay;out.lastDay=d.lastDay;}
 return out;
}
