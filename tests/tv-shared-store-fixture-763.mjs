import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
export function fixtureDb763(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tv-shared-fixture-')),filename=path.join(dir,'fixture.sqlite');let sql=new DatabaseSync(filename);
 const db={prepare(statement){let args=[];return {bind(...values){args=values;return this;},async run(){const r=sql.prepare(statement).run(...args);return {meta:{changes:Number(r.changes)}};},async first(){return sql.prepare(statement).get(...args)||null;},async all(){return {results:sql.prepare(statement).all(...args)};}};},async batch(items){sql.exec('BEGIN IMMEDIATE');try{const out=[];for(const q of items)out.push(await q.run());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}},reopen(){sql.close();sql=new DatabaseSync(filename);},count(table){if(!['tv_chat_messages763','tv_chat_reports763','tv_chat_blocks763'].includes(table))throw Error('fixture table');return Number(sql.prepare('SELECT COUNT(*) n FROM '+table).get().n);},close(){sql.close();fs.rmSync(dir,{recursive:true,force:true});}};
 return db;
}
export function fixtureProof763(t,now,live=false,uid='987'){
 if(t.p==='kick')return {p:t.p,id:t.id,uid,source:'Kick公式公開チャンネル',checkedAt:now,status:live?'live':'offline',rows:live?[{id:t.id,kickOfficialId:uid,live:true,name:'Fixture',title:'Fixture live',startedAt:new Date(now-60000).toISOString()}]:[]};
 return {p:t.p,id:t.id,source:'ニコニコ公式公開番組履歴',checkedAt:now,status:live?'live':'not-found',partial:false,rows:live?[{id:'lv123456',providerKind:t.id[0]==='u'?'user':'channel',...(t.id[0]==='u'?{userId:t.id.slice(1)}:{channelId:'ch'+t.id.slice(1)}),live:true,name:'Fixture',title:'Fixture live',startedAt:new Date(now-60000).toISOString()}]:[]};
}
