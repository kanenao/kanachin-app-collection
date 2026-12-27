import importlib.util
from pathlib import Path
import json
import tempfile
import subprocess
import time
from types import SimpleNamespace
spec=importlib.util.spec_from_file_location('local530',Path('tools/authorized-local-reporter-530.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
now=round(time.time()*1000);start=now-600000
class FakeAgent:
    def specific_claim368(self,x):return x
    def labels368(self,model,image,speech,chat,deadline_ms):
        assert image and not speech and chat==[]
        return {'claims':{'video':'まな板の上に刻んだ野菜が並ぶ'}}
    def ask336(self,model,schema,prompt,deadline,limit,image):
        assert image
        return {'claim':'まな板の上に刻んだ野菜が並ぶ'} if 'claim' in schema else {'supported':True}
def rejected(fn):
    try:fn()
    except (ValueError,OSError):return
    raise AssertionError('expected rejection')
with tempfile.TemporaryDirectory() as tmp:
    base=Path(tmp);video=base/'fixture.mp4';still=base/'fixture.jpg';comments=base/'comments.json'
    subprocess.run(['ffmpeg','-nostdin','-v','error','-f','lavfi','-i','color=red:s=128x72:r=2','-t','25','-c:v','mpeg4',str(video)],check=True)
    subprocess.run(['ffmpeg','-nostdin','-v','error','-i',str(video),'-frames:v','1',str(still)],check=True)
    texts=['応援してます','応援です','応援します','質問ですか','なぜですか','どうやって','ありがとう','こんばんは','電話123456789','応援してます']
    comments.write_text(json.dumps([{'at':now-30000+i,'body':t,'id':'private'} for i,t in enumerate(texts)],ensure_ascii=False),encoding='utf-8')
    rejected(lambda:m.local_path('https://example.invalid/watch',m.FORMATS,100000))
    bad=base/'stream.m3u8';bad.write_text('#EXTM3U');rejected(lambda:m.local_path(str(bad),m.FORMATS,100000))
    summary=m.comment_summary(comments,start,now-1000);assert summary['n']==8 and summary['counts']['cheer']==3 and summary['counts']['question']==3
    assert 'private' not in json.dumps(summary) and '応援してます' not in json.dumps(summary,ensure_ascii=False)
    args=SimpleNamespace(confirm_rights=False,vision='gemma3:4b',platform='nico',program='lv123456',file=str(video),start=str(start),observed_from=str(now-25000),offset=0,speech_only=False,whisper_model=None,comments=str(comments))
    rejected(lambda:m.analyze(args,agent=FakeAgent(),clock=lambda:now,check_model=lambda *_:None))
    args.confirm_rights=True
    draft=m.analyze(args,agent=FakeAgent(),clock=lambda:now,check_model=lambda *_:None)
    assert draft['materialKind']=='video' and draft['analysis']['frames']==4 and draft['commentSummary']['n']==8 and draft['analysis']['audioSeconds']==0
    assert 'rawAudio' not in draft and 'private' not in json.dumps(draft)
    args.file=str(still);args.observed_from=str(now-1000);args.comments=None
    pic=m.analyze(args,agent=FakeAgent(),clock=lambda:now,check_model=lambda *_:None)
    assert pic['materialKind']=='still-image' and pic['analysis']['frames']==1 and pic['from']==pic['to'] and 'image' in pic['claims']
    assert video.is_file() and still.is_file()
print('Local-only FFmpeg clip/still, rights gate and anonymous bounded expression aggregation PASS')
