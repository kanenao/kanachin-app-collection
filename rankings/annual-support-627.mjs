// Public aggregate only. No receipt IDs, donor identity, messages or raw data.
export const annualYear627=at=>new Date(at+9*3600000).getUTCFullYear();
export function annualBounds627(year,now=Date.now()){
 if(!Number.isSafeInteger(year)||year<2007||year>annualYear627(now))return null;
 return {year,from:Date.UTC(year,0,1)-9*3600000,to:Date.UTC(year+1,0,1)-9*3600000};
}
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const publicName=n=>typeof n==='string'?n.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,100):'';
export function annualSupportPublic627(d,year,now=Date.now()){
 const b=annualBounds627(year,now);if(!b)return null;
 const waiting={status:'waiting',featureReady:false,source:'home-saved-gift-receipts',...b,checkedAt:null,years:[],partial:true,stale:false,rows:[],receiptCount:null,totalPoints:null,firstAt:null,lastAt:null,ownerCount:null,programCount:null,rankedReceipts:null,rankedPoints:null,unknownOwnerReceipts:null,unknownOwnerPoints:null,conflictReceipts:null};
 if(!d||!['ok','waiting'].includes(d.status)||d.source!==waiting.source||d.year!==year||d.from!==b.from||d.to!==b.to||d.partial!==true||!Array.isArray(d.years)||d.years.length>Math.min(100,annualYear627(now)-2006)||d.years.some(y=>!annualBounds627(y,now))||new Set(d.years).size!==d.years.length||!(d.checkedAt===null||integer(d.checkedAt)&&d.checkedAt>0&&d.checkedAt<=now+30000&&now-d.checkedAt<=900000)||!Array.isArray(d.rows)||d.rows.length>100)return waiting;
 const years=d.years.slice().sort((a,b)=>b-a),checkedAt=d.checkedAt,stale=d.stale===true||checkedAt!==null&&now-checkedAt>120000;
 if(d.status==='waiting')return {...waiting,featureReady:true,years:checkedAt===null?[]:years,checkedAt,stale};
 if(checkedAt===null||!years.includes(year))return waiting;
 const fields=['receiptCount','totalPoints','firstAt','lastAt','ownerCount','programCount','rankedReceipts','rankedPoints','unknownOwnerReceipts','unknownOwnerPoints','conflictReceipts'];
 if(fields.some(k=>!integer(d[k]))||d.receiptCount<1||d.programCount<1||d.ownerCount>d.rankedReceipts||d.rankedReceipts+d.unknownOwnerReceipts!==d.receiptCount||d.rankedPoints+d.unknownOwnerPoints!==d.totalPoints||d.firstAt<b.from||d.lastAt>=b.to||d.firstAt>d.lastAt||d.lastAt>checkedAt||d.rows.length!==Math.min(100,d.ownerCount))return waiting;
 let lastPoints=null,lastRank=0;const owners=new Set(),rows=[];
 for(const [i,r] of d.rows.entries()){
  if(!r||!/^(?:user|ch):[1-9]\d{0,14}$/.test(r.owner||'')||owners.has(r.owner)||!publicName(r.name)||!['rank','points','receiptCount','programCount','firstAt','lastAt'].every(k=>integer(r[k]))||r.receiptCount<1||r.programCount<1||r.programCount>r.receiptCount||r.points>d.rankedPoints||r.firstAt<d.firstAt||r.lastAt>d.lastAt||r.lastAt<r.firstAt||lastPoints!==null&&r.points>lastPoints||r.rank!==(lastPoints===r.points?lastRank:i+1))return waiting;
  owners.add(r.owner);lastPoints=r.points;lastRank=r.rank;
  rows.push({owner:r.owner,name:publicName(r.name),rank:r.rank,points:r.points,receiptCount:r.receiptCount,programCount:r.programCount,firstAt:r.firstAt,lastAt:r.lastAt});
 }
 return {...waiting,status:'ok',featureReady:true,checkedAt,years,stale,rows,...Object.fromEntries(fields.map(k=>[k,d[k]]))};
}
