"""Optional unattended input from the broadcaster's own loopback MPEG-TS feed only."""
import argparse
import base64
from datetime import datetime
import io
import json
import os
import re
import shutil
import socket
import subprocess
import time
import urllib.error
import urllib.request
import wave

ORIGIN = 'https://kanachin-app-collection.kanenao0224.workers.dev'
PUBLIC = ('/api/home-ranking-data', '/api/live-ai-desk')
SOURCE = '/api/ai-broadcast-source'


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *_):
        return None


http = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())


def millis():
    return time.time_ns() // 1000000


def config(raw):
    feeds = {}
    for entry in raw.split(','):
        owner, sep, port = entry.strip().partition('=')
        if (not sep or not re.fullmatch(r'nico:[1-9][0-9]{0,14}|kick:[a-z0-9_-]{1,40}', owner)
                or not re.fullmatch('[0-9]{4,5}', port) or not 1024 <= int(port) <= 65535
                or owner in feeds or int(port) in feeds.values()):
            raise ValueError('feed')
        feeds[owner] = int(port)
    return feeds


def exchange(path, data=None, token=None):
    if not ((path in PUBLIC and data is None and token is None) or
            (path == SOURCE and data and re.fullmatch('[a-f0-9]{64}', token or ''))):
        raise ValueError('endpoint')
    headers = {'Accept': 'application/json', 'User-Agent': 'KANACHIN-Newsroom-729'}
    body = None
    if data:
        headers.update({'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'})
        body = json.dumps(data, separators=(',', ':')).encode()
    with http.open(urllib.request.Request(ORIGIN + path, body, headers), timeout=55 if data else 12) as response:
        size = 8192 if data else 8388608
        value = response.read(size + 1)
        if len(value) > size:
            raise ValueError('response size')
        return json.loads(value)


def stamp(value):
    if type(value) is int:
        return value
    dt = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if not dt.tzinfo:
        raise ValueError('clock')
    return round(dt.timestamp() * 1000)


def signature(title):
    sig = 0
    for char in title.encode('utf-16-le')[:500].decode('utf-16-le', 'surrogatepass'):
        sig = (31 * sig + ord(char)) & 0xffffffff
    return sig


def eligible(feeds, ranking, desk, now):
    edition = desk.get('autoNews729', {})
    if not -5000 <= now - edition.get('at', 0) <= 420000:
        return []
    rows = []
    for platform, pattern in [('nico', r'lv[0-9]{5,15}'), ('kick', r'[a-z0-9_-]{1,40}')]:
        frame = ranking.get('frames', {}).get(platform) or {}
        if frame.get('status') != 'ok' or frame.get('stale') or frame.get('simple316'):
            continue
        at = stamp(frame['fetchedAt'])
        if not -5000 <= now - at <= (180000 if frame.get('home') else 120000):
            continue
        entries = frame.get('entries', [])
        for r in entries:
            ident = r.get('id', '')
            owner = platform + ':' + (str(r.get('userId', '')) if platform == 'nico' else ident)
            if owner not in feeds or not re.fullmatch(pattern, ident):
                continue
            if sum(x.get('id') == ident for x in entries) != 1:
                continue
            if platform == 'nico' and (r.get('providerKind') != 'user' or
                    r.get('programKind') in ('official', 'channel') or r.get('channelId') not in (None, 0, '0', '')):
                continue
            if r.get('live') is False or any(r.get(k) for k in ('held', 'stale', 'membersOnly', 'isMemberOnly', 'private', 'isPrivate')):
                continue
            title = r.get('title', '')
            if not title or re.search('歌枠|音楽|カラオケ|同時視聴|弾き語り|music|karaoke', title, re.I):
                continue
            start = stamp(r['startedAt'])
            if not 0 < start <= at:
                continue
            sig = signature(title)
            if sum(x.get('p') == platform and x.get('id') == ident and x.get('start') == start and x.get('sig') == sig
                   and -5000 <= now - x.get('at', 0) <= 420000 for x in edition.get('items', [])) == 1:
                rows.append((owner, ident, start, sig))
    # A second simultaneous broadcast for one owner cannot be paired to one port.
    return [r for r in rows if sum(x[0] == r[0] for x in rows) == 1]


def sessions(feeds):
    return eligible(feeds, exchange(PUBLIC[0]), exchange(PUBLIC[1]), millis())


def receive(port):
    # Bind only to IPv4 loopback. Never follow a media URL from the network or the ranking.
    buf = bytearray()
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        sock.bind(('127.0.0.1', port))
        sock.settimeout(3)
        peer = None
        while True:
            data, remote = sock.recvfrom(65536)
            if remote[0] != '127.0.0.1' or (peer and remote != peer):
                raise ValueError('sender')
            if not peer:
                start, clock, peer = millis(), time.monotonic(), remote
            if len(buf) + len(data) > 24 * 1024 * 1024:
                raise ValueError('source too large')
            buf.extend(data)
            if time.monotonic() - clock >= 14:
                return start, buf


def decode(buf):
    args = ['ffmpeg', '-nostdin', '-loglevel', 'quiet', '-protocol_whitelist', 'pipe',
            '-f', 'mpegts', '-i', 'pipe:0', '-map', '0:v:0', '-t', '12', '-an',
            '-vf', 'fps=1/4,scale=512:288:force_original_aspect_ratio=decrease,pad=512:288:(ow-iw)/2:(oh-ih)/2,tile=1x3',
            '-frames:v', '1', '-c:v', 'mjpeg', '-f', 'image2pipe', 'pipe:1',
            '-map', '0:a:0', '-vn', '-t', '12', '-ac', '1', '-ar', '16000', '-f', 's16le', 'pipe:2']
    result = subprocess.run(args, input=buf, capture_output=True, timeout=15,
                            env={k: v for k, v in os.environ.items() if k not in ('NEWSROOM_SOURCE_KEY', 'FFREPORT')})
    image, audio = result.stdout, result.stderr
    if (result.returncode or not image.startswith(b'\xff\xd8\xff') or not image.endswith(b'\xff\xd9')
            or not 300 <= len(image) <= 315000 or len(audio) != 384000):
        raise ValueError('sample unavailable')
    wav = io.BytesIO()
    with wave.open(wav, 'wb') as writer:
        writer.setparams((1, 2, 16000, 0, 'NONE', ''))
        writer.writeframes(audio)
    return base64.b64encode(image).decode(), base64.b64encode(wav.getvalue()).decode()


def run_once(feeds, token, seen):
    current = sessions(feeds)
    for k in list(seen):
        if k not in current:
            del seen[k]
    ready = [r for r in current if seen.get(r, 0) <= millis()]
    if not ready:
        print('配信または次の取材時刻を待っています', flush=True)
        return 60
    row = min(ready, key=lambda k: seen.get(k, 0))
    owner, ident, start, sig = row
    seen[row] = millis() + 90000
    begin, buf = receive(feeds[owner])
    jpeg, wav = decode(buf)
    end = begin + 12000
    if row not in sessions(feeds) or not 0 <= millis() - end <= 30000 or begin < start:
        print('番組の変更または時間切れのため破棄しました', flush=True)
        return 30
    data = dict(p=owner.split(':')[0], id=ident, start=start, sig=sig, to=end, jpeg=jpeg, wav=wav,
                authorized=True, speechOnly=True)
    data['from'] = begin
    seen[row] = millis() + 330000
    result = exchange(SOURCE, data, token)
    print('分析結果　' + '　'.join(label + ('あり' if result.get(k) is True else 'なし')
          for k, label in [('scene', '場面'), ('voice', '発話'), ('comment', 'コメント分類')]), flush=True)
    return 130


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--authorized-speech-only', action='store_true', required=True,
                        help='許可済みの自分の配信映像と音楽を含まないマイク音声だけを送信')
    parser.add_argument('--once', action='store_true')
    opt = parser.parse_args()
    token = os.environ.pop('NEWSROOM_SOURCE_KEY', '')
    if not re.fullmatch('[a-f0-9]{64}', token) or not shutil.which('ffmpeg'):
        parser.error('送信用の鍵と FFmpeg の設定を確認してください')
    try:
        feeds = config(os.environ.get('NEWSROOM_FEEDS', ''))
    except ValueError:
        parser.error('NEWSROOM_FEEDS の配信元とポート番号を確認してください')
    seen = {}
    while True:
        try:
            delay = run_once(feeds, token, seen)
        except (OSError, ValueError, TypeError, KeyError, ArithmeticError, AttributeError, subprocess.SubprocessError) as exc:
            code = exc.code if isinstance(exc, urllib.error.HTTPError) else 0
            print('送信できませんでした　' + ('HTTP ' + str(code) if code else '入力または接続を確認'), flush=True)
            if opt.once or code == 403:
                return 1
            delay = 130 if code in (409, 429) else 60
        if opt.once:
            return 0
        time.sleep(delay)


if __name__ == '__main__':
    raise SystemExit(main())
