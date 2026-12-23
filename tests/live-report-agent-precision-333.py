import json
from pathlib import Path
ns={'__name__':'agent_test'}
exec(compile(Path('tools/live-report-agent.py').read_text(),'agent','exec'),ns)
speech='野菜を小さく切るのは火を通しやすくするためだと説明しました'
assert ns['safe_claim']('まな板で野菜を小さく刻む')
assert not ns['safe_claim']('電話番号を伝える映像が流れた')
assert not ns['safe_claim']('ゲーム内でAliceさんと話している')
assert not ns['safe_claim']('ゲーム画面が映っている')
assert ns['grounded_audio']('野菜を小さく切る理由を説明','野菜を小さく切るのは火を通しやすくするため',speech)
assert not ns['grounded_audio']('野菜を小さく切る理由を説明','存在しない根拠の文章です',speech)
assert not ns['grounded_audio']('野菜を小さく切るのは火を通しやすくするため','野菜を小さく切るのは火を通しやすくするため',speech)
calls=[]
def post(url,data,**kwargs):
 calls.append(data)
 if len(calls)==1:return {'message':{'content':json.dumps({'scene':'food','voice':'explain','chat':'unknown','videoClaim':'まな板で野菜を小さく刻む','audioClaim':'野菜を小さく切る理由を説明','audioEvidence':'野菜を小さく切るのは火を通しやすくするため'},ensure_ascii=False)}}
 return {'message':{'content':'{"video":true,"audio":true}'}}
ns['post']=post
codes=ns['labels']('synthetic',b'jpeg',speech,[])
assert codes['precision']=='local-v1' and codes['claims']['audio']=='野菜を小さく切る理由を説明'
assert 'audioEvidence' not in codes and 'transcript' not in codes and len(calls)==2
calls.clear()
def reject(url,data,**kwargs):
 r=post(url,data,**kwargs)
 if len(calls)>1:r['message']['content']='{"video":false,"audio":false}'
 return r
ns['post']=reject
codes=ns['labels']('synthetic',b'jpeg',speech,[])
assert 'precision' not in codes and len(calls)==2 and codes['frames']==3
print('Local synthetic: sensitive content rejected, exact source evidence, nonverbatim audio overlap, second modality verification, safe fallback, raw evidence never sent')
