'use strict';
// Runs only in the deployment checkout. No GitHub API or ranking-server queries.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const marker=/<!-- DEVELOPMENT_AUTO_START -->[\s\S]*?<!-- DEVELOPMENT_AUTO_END -->/;
const base='https://github.com/kanenao/kanachin-app-collection/';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function formatDate(value){
 const date=new Date(value);
 if(!Number.isFinite(date.getTime())) return '';
 const jst=new Date(date.getTime()+9*3600000).toISOString().slice(0,16).replace('T',' ');
 return jst.replaceAll('-','/');
}
function render(html,log,version){
 if(!marker.test(html)) throw new Error('development history marker missing');
 // Ignore previously generated markup so rebuilding is idempotent.
 const saved=html.replace(marker,'');
 const archived=new Set([...saved.matchAll(/data-development-sha="([a-f0-9]{40})"/g)].map(m=>m[1]));
 const rows=[];
 for(const line of String(log).split(/\r?\n/)){
  const [sha,at,...parts]=line.split('\t');
  if(!/^[a-f0-9]{40}$/.test(sha)||archived.has(sha)||!formatDate(at))continue;
  const subject=parts.join(' ').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,300);
  if(!subject)continue;
  archived.add(sha);
  const pr=/\(#(\d{1,8})\)$/.exec(subject);
  const label=pr?'PR #'+pr[1]:sha.slice(0,7);
  const href=base+(pr?'pull/'+pr[1]:'commit/'+sha);
  rows.push('<li data-development-sha="'+sha+'"><time datetime="'+escape(at)+'">'+formatDate(at)+'</time> <a href="'+href+'" target="_blank" rel="noopener noreferrer">'+label+'</a><span>'+escape(subject)+'</span></li>');
 }
 let rendered=html.replace(marker,'<!-- DEVELOPMENT_AUTO_START -->'+rows.join('\n')+'<!-- DEVELOPMENT_AUTO_END -->');
 if(/^\d+\.\d+\.\d+$/.test(version))rendered=rendered.replace(/(<b id="developmentStable397">)v\d+\.\d+\.\d+(<\/b>)/,'$1v'+version+'$2');
 return rendered;
}
if(require.main===module){
 const file=path.join(root,'rankings/v23.html'),original=fs.readFileSync(file,'utf8');
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'live-ranking-updates/manifest.json'),'utf8'));
 let log='';
 try {
  log=execFileSync('git',['log','--first-parent','--max-count=100','--since=2026-12-26T08:46:46Z','--format=%H%x09%cI%x09%s','HEAD','--','rankings','worker.js','live-ranking-updates/manifest.json','tools','wrangler.jsonc'],{cwd:root,encoding:'utf8',timeout:10000,stdio:['ignore','pipe','pipe']});
 } catch(e) {
  console.warn('Git履歴を取得できないため保存済みの履歴を使用します。');
 }
 const updated=render(original,log,manifest.channel==='stable'?manifest.version:'');
 if(updated!==original)fs.writeFileSync(file,updated);
 console.log('Development history prepared from checkout; stable '+manifest.version);
}
module.exports={render};
