from pathlib import Path
import json
# Only synthetic text and opaque image fixture bytes. Never acquire or play media.
ns={'__name__':'test'}
exec(compile(Path('tools/live-report-agent.py').read_text(),'agent','exec'),ns)
speech='野菜を小さく切るのは火が通りやすくなるからです。次に鍋を温めます。'
claim='野菜を小さく切る理由を説明'
parts=ns['speech_parts336'](speech)
assert ns['support_claim368'](claim,parts[0],parts,0)
assert not ns['support_claim368'](claim,'海岸を自動車で走る理由の説明',parts,0)
assert not ns['specific_claim368']('おそらく犬の映像を映している')
assert not ns['specific_claim368']('何かの話題について会話している')
seen=[]
def ask(model,schema,prompt,deadline,limit=42,image=None):
    seen.append((schema,image))
    if 'evidence' in schema:return {'claim':claim,'evidence':parts[0],'index':0}
    if 'voice' in schema:return {'supported':True,'voice':'explain'}
    if 'scene' in schema:return {'supported':True,'scene':'food'}
    return {'claim':'まな板で野菜を小さく刻む'}
ns['ask336']=ask
out=ns['labels368']('test',b'opaque-fixture',speech,['がんばれ'],ns['millis']()+155000)
assert out['precision']=='local-v2' and out['claims']=={'audio':claim,'video':'まな板で野菜を小さく刻む'}
assert out['scene']=='food' and out['voice']=='explain' and out['chat']=='cheer'
assert seen[0][1] is None and seen[1][1] is None and seen[2][1]==b'opaque-fixture'
assert not any(k in json.dumps(out,ensure_ascii=False) for k in ['evidence','source',speech])
# Reject the error shown in the screenshot: a forced animal label without an
# independently supported non-human animal. Also reject fabricated evidence.
def erroneous(model,schema,prompt,deadline,limit=42,image=None):
    if 'evidence' in schema:return {'claim':claim,'evidence':'海岸を自動車で走る理由の説明','index':0}
    if 'scene' in schema:return {'supported':True,'scene':'animal'}
    if 'voice' in schema:return {'supported':True,'voice':'explain'}
    return {'claim':'まな板で野菜を小さく刻む'}
ns['ask336']=erroneous
out=ns['labels368']('test',b'opaque-fixture',speech,[],ns['millis']()+155000)
assert out['scene']=='unknown' and out['voice']=='unknown' and 'precision' not in out
# A missing/unclear categorical label cannot block an independently supported
# spoken topic: publish it as conversation rather than invent a subtype.
def topic(model,schema,prompt,deadline,limit=42,image=None):
    if 'evidence' in schema:return {'claim':claim,'evidence':parts[0],'index':0}
    if 'voice' in schema:return {'supported':True,'voice':'unknown'}
    return None
ns['ask336']=topic
out=ns['labels368']('test',None,speech,[],ns['millis']()+155000)
assert out['precision']=='local-v2' and out['voice']=='conversation' and out['claims']=={'audio':claim}
print('v7 concrete evidence first, independent review, animal false-positive rejection, verified speech fallback, no raw transcript uploaded PASS')
