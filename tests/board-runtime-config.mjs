import assert from 'node:assert/strict';
import fs from 'node:fs';
import {boardDeployment643} from '../rankings/board-deployment-643.mjs';
const config=JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'));
assert.equal(config.keep_vars,true);
assert.deepEqual(config.vars,{BOARD_ENABLED:'1'});
assert.ok(!Object.keys(config.vars).some(k=>/SECRET|PASSWORD|TOKEN/i.test(k)));
const opts={env:config.vars,adminReady:true,adminAuthorized:()=>false,homeOrigin:'https://home.test',html:'<html>board</html>',fetcher:()=>{throw Error('must not reach home without dedicated key')}};
for(const [path,status] of [['/api/board/health',503],['/rankings/board',503],['/rankings/board/admin',404],['/api/board/admin',503]]){
 const response=await boardDeployment643(new Request('https://test.invalid'+path),opts);assert.equal(response.status,status);
}
console.log('Configured board remains fail-closed without dedicated key; other runtime variables preserved');
