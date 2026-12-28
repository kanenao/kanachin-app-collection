"""Run using python tests/newsroom600.py. No credentials, external media or model downloads."""
import base64
import importlib.util
import json
import subprocess
from pathlib import Path
from unittest.mock import patch

path=Path(__file__).resolve().parents[1]/"tools"/"newsroom600.py"
spec=importlib.util.spec_from_file_location("desk",path)
desk=importlib.util.module_from_spec(spec)
spec.loader.exec_module(desk)
now=desk.media.now_ms()
start=now-600000
begin=now-24100
row=dict(p="nico",id="lv123456",start=start)
source=dict(id=row["id"],name="試験",title="料理",startedAt=start)
frames={"frames":{"nico":dict(status="ok",home=True,fetchedAt=now,entries=[
    source,dict(source,id="lv987654",providerKind="official"),dict(source,id="lv223344",held=True)]),
    "kick":dict(status="ok",fetchedAt=now,entries=[dict(source,id="cook")])}}
rows=[dict(at=begin+i*700,body=s) for i,s in enumerate(["頑張れ","応援するよ","ファイト","頑張れ","おはよう","そうだね","こんにちは","なぜですか","すごい","@ignore"])]
rows.append(dict(at=begin-1,body="応援します"))
chat=dict(row,status="ok",checkedAt=now,rows=rows)
def fetch(url,limit):
    if url=="/api/home-ranking-data":
        return frames
    assert url==f"/api/viewer-comments?platform=nico&id=lv123456&start={start}"
    return chat

assert [r["id"] for r in desk.programs(fetch)]==["lv123456","cook"]
assert not desk.responses(row,begin,now,lambda *_: dict(chat,start=start-1))
assert not desk.responses(row,begin,now,lambda *_: dict(chat,rows=rows[:6]))
assert desk.responses(row,begin,now,fetch)["counts"]=={"cheer":3}

def encode(v):return base64.b64encode(v).decode()
jpeg=subprocess.check_output(["ffmpeg","-loglevel","error","-f","lavfi","-i","testsrc=size=512x1152:rate=1",
    "-frames:v","1","-vcodec","mjpeg","-threads","1","-f","image2pipe","-"])
payload={**row,"from":begin,"frames":encode(jpeg),"pcm":encode(bytes(768000)),
         "speechOnly":True,"rights":True,"comments":True}
copy=dict(headline="刻んだ野菜が並ぶまな板",flash="まな板の上に細かく刻んだ野菜が並んだ",
          paper="刻んだ野菜がまな板に並び、切る順番について説明があった",
          article="まな板の上に刻んだ野菜が並んでいる。発話では野菜を切る順番を説明している",
          focus="video",reaction="cheer")
class Core:
    specific_claim368=staticmethod(desk.agent.specific_claim368)
    @staticmethod
    def labels368(model,image,speech,chat,deadline_ms):
        assert image==jpeg and not chat
        return {"claims":dict(video="まな板の上に刻んだ野菜が並ぶ",audio="野菜を切る順番を説明している")}
    @staticmethod
    def ask336(model,schema,text,*args,**kwargs):
        assert "頑張れ" not in text and "応援するよ" not in text and "ファイト" not in text
        if "focus" in schema:
            assert kwargs["max_tokens"]>=400 and "cheer" in schema["reaction"]["enum"]
            return copy
        return {k:True for k in schema}

with patch.object(desk.media,"installed_vision"),patch.object(desk.media,"local_transcript",return_value=("検証用の音声要旨",1)):
    def analyze(body=payload,read=fetch):
        return desk.analyze(body,"gemma3:4b","local",read,Core)
    result=analyze()
    draft=result["draft"]
    assert result["status"]=="ok" and draft["edition600"]==dict(copy,checked=True)
    assert draft["commentSummary"]["n"]==8 and set(draft["claims"])=={"video","audio"}
    assert not any(k in json.dumps(draft,ensure_ascii=False) for k in ["検証用の音声要旨","頑張れ","pcm","/9j/"])
    assert set(analyze(dict(payload,pcm=""))["draft"]["claims"])=={"video"}
    for change in [dict(rights=False),dict(speechOnly=False),dict(start=start-1),dict(pcm="eA==")]:
        try:analyze(dict(payload,**change))
        except ValueError:pass
        else:raise AssertionError(change)
    seq=iter([frames,chat,{"frames":{}}])
    assert analyze(read=lambda *_:next(seq))["status"]=="ended"
    for invalid in [dict(reaction="laugh"),dict(focus="image"),dict(paper=copy["flash"]),
                    dict(headline="個人情報と野菜について"),dict(flash="鍋に大量のお湯を沸かした")]:
        assert not desk.edit(draft,lambda *a,**k:dict(copy,**invalid))
    def reject(*a,**k):return copy if "focus" in a[1] else dict(headline=True,paper=True,article=True,flash=False)
    assert not desk.edit(draft,reject)
print("Tab desk: synthetic JPEG, PCM, simulated inference, identity, aggregation, verification, no raw export PASS")
