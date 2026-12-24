from pathlib import Path
from urllib.error import HTTPError
from email.message import Message
ns={'__name__':'agent_test'}
exec(compile(Path('tools/live-report-agent.py').read_text(),'agent','exec'),ns)
now=ns['millis']();ns['capture']=lambda s:(b'fake-image',b'fake-audio',now)
ns['labels368']=lambda *a,**kw:{'scene':'talk','voice':'explain','chat':'cheer','precision':'local-v2','frames':4,'claims':{'audio':'野菜を切る手順について説明'}} if a[2] else {'scene':'unknown','voice':'unknown','chat':'unknown'}
session={'p':'nico','id':'lv123456','start':now-100000}
for texts, expected in [([], 'unknown'),(['fixture'], 'cheer')]:
 calls=[]
 def api(d):
  calls.append(d)
  return {'texts':texts} if d['action']=='comments' else {'published':True}
 status,message=ns['report'](session,api,lambda _: 'fixture speech','gemma3:4b')
 assert status=='published' and calls[0]['window']=='adjacent' and calls[1]['codes']['chat']==expected
 assert ('コメント未分析' in message)==(expected=='unknown')
calls=[]
def api_empty(d):
 calls.append(d);return {'texts':[]}
assert ns['report'](session,api_empty,lambda _: '', 'gemma3:4b')[0]=='model-unavailable'
assert len(calls)==1
h=Message();h['Retry-After']='85';e=HTTPError(ns['API'],429,'test',h,None)
assert ns['retry_delay'](e,1)==85 and ns['retry_delay'](e,3)==120
assert ns['http_problem'](e)[0]=='rate-limited'
print('Adjacent comment observation, partial classifications, missing audio and HTTP429 backoff pass.')
