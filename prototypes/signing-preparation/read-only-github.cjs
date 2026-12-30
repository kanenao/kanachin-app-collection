'use strict';
// Review candidate only. This is a read-only preflight, not permission to write.
// No auth login/token command, no secret value reads, no output of GH responses.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const REPO='kanenao/kanachin-app-collection',REPO_ID=1472851372,OWNER='kanenao',BASE='repos/'+REPO;
const ENVS=Object.freeze({core:'ranking-core-signing-v1',board:'ranking-board-signing-v1',publish:'ranking-feed-publish-v1'});
const SECRETS=Object.freeze({core:'RANKING_CORE_SIGNING_ED25519_PKCS8',board:'RANKING_BOARD_SIGNING_ED25519_PKCS8'});
const forbiddenNames=new Set([...Object.values(SECRETS),'RANKING_REVIEW_SIGNING_ED25519_PKCS8','RANKING_BOOTSTRAP_SIGNING_ED25519_PKCS8']);
const allowed=new Set(['user',BASE,BASE+'/branches/main',BASE+'/branches/main/protection',BASE+'/actions/secrets?per_page=100',...Object.values(ENVS).flatMap(e=>[BASE+'/environments/'+e,BASE+'/environments/'+e+'/deployment-branch-policies?per_page=100',BASE+'/environments/'+e+'/secrets?per_page=100'])]);
class Stop extends Error{constructor(code){super(code);this.code=code}}
const need=(ok,code)=>{if(!ok)throw new Stop(code)};
function list(x,k){need(x&&Number.isSafeInteger(x.total_count)&&x.total_count>=0&&x.total_count<=100&&Array.isArray(x[k])&&x[k].length===x.total_count,'INCOMPLETE_LIST');return x[k]}
function preflight(get){
 const blockers=[],record=(fn,scope)=>{try{fn()}catch(e){blockers.push((e instanceof Stop?e.code:'READONLY_CHECK_UNAVAILABLE')+(scope?'_'+scope:''));}};
 const result=()=>Object.freeze({ok:blockers.length===0,code:blockers.length?'STOP_READONLY_PREREQUISITES':'READONLY_PREREQUISITES_VERIFIED_WRITE_PERMISSION_UNPROVEN',blockers:Object.freeze(blockers),permissionToGenerateKeys:false,permissionToSetSecrets:false,permissionToPublish:false,permissionToStop:false});
 let user,repo;
 record(()=>{user=get('user');need(user?.login===OWNER&&Number.isSafeInteger(user.id)&&user.id>0,'WRONG_OR_NO_AUTH')},'AUTH');if(blockers.length)return result();
 record(()=>{repo=get(BASE);need(repo?.id===REPO_ID&&repo?.full_name===REPO&&repo?.owner?.id===user.id&&repo?.owner?.login===OWNER&&repo?.default_branch==='main'&&repo?.permissions?.admin===true&&!repo.archived&&!repo.disabled,'WRONG_REPOSITORY_OR_ADMIN_PERMISSION')},'REPO');if(blockers.length)return result();
 record(()=>{const branch=get(BASE+'/branches/main');need(branch?.name==='main'&&branch.protected===true,'MAIN_NOT_PROTECTED')},'MAIN');
 record(()=>{const bp=get(BASE+'/branches/main/protection');need(bp?.enforce_admins?.enabled===true&&bp?.required_pull_request_reviews?.required_approving_review_count>=1&&bp.required_pull_request_reviews.dismiss_stale_reviews===true&&bp.required_pull_request_reviews.require_last_push_approval===true&&Array.isArray(bp?.required_status_checks?.contexts)&&bp.required_status_checks.contexts.length>0,'MAIN_POLICY_UNVERIFIED')},'MAIN');
 record(()=>{const secrets=list(get(BASE+'/actions/secrets?per_page=100'),'secrets');need(!secrets.some(s=>forbiddenNames.has(s?.name)),'ROLE_SECRET_AT_REPO_SCOPE')},'REPO');
 const ids=new Set();
 for(const [role,name] of Object.entries(ENVS)){
  const tag=role.toUpperCase(),stem=BASE+'/environments/'+name;let e;
  record(()=>{e=get(stem);need(e?.name===name&&Number.isSafeInteger(e.id)&&e.id>0&&!ids.has(e.id),'ENVIRONMENT_MISSING_OR_COLLISION');ids.add(e.id)},tag);
  if(!e||e.name!==name)continue;
  // REST may not return admin-bypass evidence on some plans. Do not assume.
  record(()=>need(e.can_admins_bypass===false,'ENV_ADMIN_BYPASS_UNVERIFIED'),tag);
  record(()=>{const reviewers=e.protection_rules?.filter(r=>r?.type==='required_reviewers')||[];need(reviewers.length===1&&reviewers[0].prevent_self_review===true&&Array.isArray(reviewers[0].reviewers)&&reviewers[0].reviewers.some(r=>r?.type==='User'&&Number.isSafeInteger(r.reviewer?.id)&&r.reviewer.id>0&&r.reviewer.id!==user.id),'INDEPENDENT_REVIEWER_UNVERIFIED')},tag);
  record(()=>need(e.deployment_branch_policy?.protected_branches===false&&e.deployment_branch_policy?.custom_branch_policies===true,'ENV_BRANCH_POLICY_UNVERIFIED'),tag);
  record(()=>{const policies=list(get(stem+'/deployment-branch-policies?per_page=100'),'branch_policies');need(policies.length===1&&policies[0]?.name==='main'&&policies[0]?.type==='branch','ENV_NOT_MAIN_ONLY')},tag);
  // First preparation only: never overwrite a secret, even a partial setup.
  record(()=>need(list(get(stem+'/secrets?per_page=100'),'secrets').length===0,'ENV_ALREADY_HAS_SECRETS'),tag);
 }
 return result();
}
function makeGet(run,gh,env){
 return endpoint=>{
  need(allowed.has(endpoint),'UNAPPROVED_ENDPOINT');
  const result=run(gh,['api','--hostname','github.com','--method','GET','-H','Accept: application/vnd.github+json','-H','X-GitHub-Api-Version: 2022-11-28',endpoint],{env,encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:1048576,stdio:['ignore','pipe','pipe'],shell:false});
  need(result?.status===0&&typeof result.stdout==='string'&&result.stdout.length<=1048576,'GH_READ_FAILED');
  try{return JSON.parse(result.stdout)}catch{throw new Stop('GH_RESPONSE_INVALID')}
 };
}
function trustedExe(p){try{const st=fs.lstatSync(p);return st.isFile()&&!st.isSymbolicLink()&&fs.realpathSync.native(p).toLowerCase()===path.resolve(p).toLowerCase()}catch{return false}}
function cli(){
 // No execution in fixture CI. A future owner-approved, hash-verified copy
 // can run this explicit read-only mode; all potential writes stay absent.
 if(process.platform!=='win32'||process.versions.node.split('.')[0]!=='24'||process.argv.length!==3||process.argv[2]!=='--readonly'){console.log('STOP_REVIEW_ONLY');process.exitCode=2;return}
 const inherited=process.env;if(['GH_TOKEN','GITHUB_TOKEN','GH_ENTERPRISE_TOKEN','GITHUB_ENTERPRISE_TOKEN','GH_CONFIG_DIR','GH_DEBUG','NODE_OPTIONS'].some(k=>!!inherited[k])||inherited.GH_HOST&&inherited.GH_HOST!=='github.com'){console.log('STOP_AMBIENT_CREDENTIAL_OR_CONFIG');process.exitCode=2;return}
 const gh=path.join(inherited.ProgramFiles||'','GitHub CLI','gh.exe');
 if(!path.isAbsolute(gh)||!trustedExe(gh)){console.log('STOP_GH_CLI_NOT_FOUND');process.exitCode=2;return}
 // Fixed existing GH credential store. Never run auth login, token, or config.
 const env={...inherited,GH_HOST:'github.com',GH_PROMPT_DISABLED:'1',GH_NO_UPDATE_NOTIFIER:'1',GH_NO_EXTENSION_UPDATE_NOTIFIER:'1',GH_PAGER:'',NO_COLOR:'1'};
 const result=preflight(makeGet(cp.spawnSync,gh,env));console.log(result.code);for(const code of result.blockers)console.log(code);if(!result.ok)process.exitCode=2;
}
if(require.main===module)cli();
module.exports={REPO,REPO_ID,OWNER,BASE,ENVS,SECRETS,preflight,makeGet};
