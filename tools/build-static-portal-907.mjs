import fs from 'node:fs';import path from 'node:path';import {legacyNotice622} from '../rankings/legacy-retirement-622.mjs';
export function buildStaticPortal907(html,worker,now=Date.now()){
 if(html.includes('data-static-portal-907="true"'))return html;
 const rev=worker.match(/\bconst SITE_REVISION="([0-9.r-]+)";/)?.[1];if(!rev)throw Error('site revision missing');
 if(!html.includes('/assets/ranking-failover-907.js')||!html.includes('__SITE_REVISION__'))throw Error('portal anchors missing');
 return legacyNotice622(html.replaceAll('__SITE_REVISION__',rev),{mode:'top',url:new URL('https://kanachin-app-collection.kanenao0224.workers.dev/'),now}).replace('<body>','<body data-static-portal-907="true">');
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(import.meta.filename)){const root=path.resolve(import.meta.dirname,'..'),file=path.join(root,'index.html'),worker=fs.readFileSync(path.join(root,'worker.js'),'utf8'),out=buildStaticPortal907(fs.readFileSync(file,'utf8'),worker);fs.writeFileSync(file,out);const header=path.join(root,'_headers'),rev=worker.match(/\bconst SITE_REVISION="([0-9.r-]+)";/)?.[1];fs.writeFileSync(header,fs.readFileSync(header,'utf8').replaceAll('__SITE_REVISION__',rev));console.log('static portal generated with existing legacy/revision behavior');}
