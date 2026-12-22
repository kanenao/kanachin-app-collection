import os
import runpy
import subprocess as sp
from pathlib import Path

runner = runpy.run_path(str(Path(__file__).parent.parent / 'tools' / 'live-report-agent.py'))
shows = [{'p': p, 'id': prefix+str(100000+i), 'start': 100}
         for p, prefix, n in [('nico','lv',100),('kick','channel',50)] for i in range(n)]
seen = {}
order = [runner['select'](shows,seen,100000+15000*i) for i in range(150)]
assert len({x['id'] for x in order}) == 150
assert [x['p'] for x in order[:6]] == ['nico','kick']*3
assert runner['select']([],seen,10000000) is None and not seen
assert runner['watch'](shows[0])=='https://live.nicovideo.jp/watch/lv100000'
assert runner['watch'](shows[-1])=='https://kick.com/channel100049'
try:
    runner['watch']({'p':'kick','id':'/../../../'})
    raise AssertionError()
except ValueError:
    pass
with sp.Popen(['ffmpeg','-loglevel','error','-f','lavfi','-i','testsrc2=size=320x180:rate=12',
               '-f','lavfi','-i','sine=frequency=440','-t','14','-c:v','mpeg2video','-c:a','mp2',
               '-f','mpegts','-'],stdout=sp.PIPE,stderr=sp.DEVNULL) as proc:
    img, pcm=runner['decode'](proc.stdout)
    assert img.startswith(b'\xff\xd8') and len(pcm)==384000 and any(pcm)
print('Local reporting: rotation of 150 unique live sessions, URLs, real FFmpeg JPEG and 12 s audio passed')
