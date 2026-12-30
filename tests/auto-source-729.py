"""Loopback-only integration test. Do not use network services, keys or live broadcasts."""
import base64
import importlib.util
from pathlib import Path
import socket
import subprocess as sp
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('news', Path(__file__).resolve().parents[1] / 'tools/auto-source-729.py')
news = importlib.util.module_from_spec(spec)
spec.loader.exec_module(news)
for bad in ['', '/tmp/test', 'kick:user1=10', 'kick:xxx=65536', 'nico:lv23456=7000',
            'kick:xxx=7000,nico:2=7000', 'kick:xxx=7000,kick:xxx=7001', 'nico:42=http://host/path']:
    try:
        news.config(bad)
        raise AssertionError('unvalidated source')
    except ValueError:
        pass
with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]
feeds = news.config(f'kick:user1={port},nico:1={port-1}')
now = news.millis()
start = now-60000
title = '雑談🎤'
stream = dict(id='user1', title=title, startedAt=start)
frame = dict(entries=[stream], status='ok', fetchedAt=now)
item = dict(id='user1', p='kick', sig=news.signature(title), start=start, at=now)
ranking = {'frames': {'kick': frame}}
desk = {'autoNews729': {'at': now, 'items': [item]}}
row = ('kick:user1', 'user1', start, item['sig'])
assert news.eligible(feeds, ranking, desk, now) == [row]
assert news.eligible(feeds, ranking, desk, now+600000) == []
for change in [dict(title='番組変更'), dict(startedAt=start+1), dict(live=False), dict(held=True),
               dict(stale=True), dict(membersOnly=True), dict(id='user2'), dict(private=True)]:
    assert news.eligible(feeds, {'frames': {'kick':dict(frame, entries=[dict(stream, **change)])}}, desk, now) == []
nico = dict(stream, id='lv111111', userId='1', providerKind='user')
nico_desk = {'autoNews729': {'at':now,'items':[dict(item,p='nico',id=nico['id'])]}}
def nico_rows(**kw):
    return news.eligible(feeds, {'frames':{'nico':dict(frame, entries=[dict(nico, **kw)])}}, nico_desk, now)
assert nico_rows() == [('nico:1','lv111111',start,item['sig'])]
assert not nico_rows(providerKind='channel') and not nico_rows(userId='2')
with patch.object(news, 'sessions', side_effect=[[row], []]), patch.object(news, 'exchange') as sent, \
        patch.object(news, 'receive', return_value=(now-12000,b'')), patch.object(news, 'decode', return_value=('pic','pcm')):
    assert news.run_once(feeds, 'd'*64, {}) == 30
    sent.assert_not_called()

# Real MPEG transport, three frames, mono silence. ONLY the server response is simulated.
cmd = ['ffmpeg','-nostdin','-v','error','-re','-f','lavfi','-i','testsrc=size=256x144:rate=10',
       '-f','lavfi','-i','anullsrc=r=16000:cl=mono','-t','19','-c:v','mpeg2video','-g','5',
       '-c:a','mp2','-f','mpegts',f'udp://127.0.0.1:{port}?pkt_size=1316']
with sp.Popen(cmd) as process:
    try:
        with patch.object(news, 'sessions', return_value=[row]), patch.object(news, 'exchange', return_value={}) as sent:
            seen = {}
            assert news.run_once(feeds, 'd'*64, seen) == 130
            assert news.run_once(feeds, 'd'*64, seen) == 60
            sent.assert_called_once()
            path, data, token = sent.call_args.args
            assert path == news.SOURCE and token == 'd'*64
            assert data['to'] - data['from'] == 12000 and data['sig'] == item['sig']
            assert data['speechOnly'] and data['authorized']
            assert len(base64.b64decode(data['wav'])) == 384044 and data['jpeg'].startswith('/9j/')
    finally:
        process.terminate()
        process.wait(timeout=5)
print('Local encoder to automatic sender, per-owner opt-in, revalidation and cooldown PASS')
