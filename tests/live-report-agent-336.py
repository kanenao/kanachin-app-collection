import runpy,json,subprocess as sp
from pathlib import Path
ns={'__name__':'test'}
exec(compile(Path('tools/live-report-agent.py').read_text(),'agent','exec'),ns)
# Real 24-second ffmpeg sample; no network or private content.
with sp.Popen(['ffmpeg','-loglevel','error','-f','lavfi','-i','testsrc2=size=320x180:rate=12','-f','lavfi','-i','sine=frequency=440','-t','26','-c:v','mpeg2video','-c:a','mp2','-f','mpegts','-'],stdout=sp.PIPE,stderr=sp.DEVNULL) as proc:
 img,pcm=ns['decode'](proc.stdout,seconds=24)
 assert img.startswith(b'\xff\xd8') and len(pcm)==768000
speech='野菜を小さく切るのは火が通りやすくなるからです。次に鍋を温めます。'
a='野菜を小さく切る理由を説明'
assert ns['grounded_part336'](a,ns['speech_parts336'](speech)[0])
assert not ns['grounded_part336']('海岸を走る自動車について説明',speech)
parts=['最初に器具を用意します。','野菜を小さく切るのは火が通りやすくなるからです。']
assert ns['support_window337'](a,parts,0)==parts[0]+' '+parts[1]
assert not ns['support_window337']('海岸を走る自動車について説明',parts,1)
seen=[]
def ask(model,schema,prompt,deadline,limit=42,image=None):
 seen.append((schema,image))
 if 'voice' in schema:return {'voice':'explain','claim':a,'index':0}
 if not image:return {'supported':True}
 if 'scene' in schema:return {'scene':'food','claim':'まな板で野菜を小さく刻む'}
 return {'supported':True}
ns['ask336']=ask
x=ns['labels336']('test',b'jpeg',speech,['がんばれ'],ns['millis']()+155000)
assert x['precision']=='local-v2' and x['claims']=={'audio':a,'video':'まな板で野菜を小さく刻む'} and x['chat']=='cheer'
assert seen[0][1] is None and seen[1][1] is None and seen[2][1]==b'jpeg'
assert speech not in json.dumps(x,ensure_ascii=False)
def unsupported(model,schema,prompt,deadline,limit=42,image=None):
 if 'voice' in schema:return {'voice':'explain','claim':a,'index':0}
 if 'scene' in schema:return {'scene':'food','claim':'まな板で野菜を小さく刻む'}
 return {'supported':False}
ns['ask336']=unsupported
assert 'precision' not in ns['labels336']('test',b'jpeg',speech,[],ns['millis']()+155000)
print('v5: actual 24s PCM, independent audio/vision checks, grounded content, no transcript upload, declined unverified claims PASS')
