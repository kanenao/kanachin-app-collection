"""Read a saved nicodb monthly HTML page; never fetch or import points into ledgers."""
import argparse
import json
import re
from html.parser import HTMLParser
from pathlib import Path

HEADERS = ['年', '月', '順位', '配信者名', 'ギフトポイント', '広告ポイント', '来場者数', 'コメント数', '配信時間', '配信回数', 'ギフトポイント/時間', '広告ポイント/時間', '来場者数/時間', 'コメント数/時間', 'ギフトポイント/配信', '広告ポイント/配信', '来場者数/配信', 'コメント数/配信']
MAX_BYTES = 2 * 1024 * 1024

class MonthlyTable(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.inside = False
        self.found = 0
        self.closed = False
        self.row = None
        self.cell = None
        self.headers = []
        self.rows = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'table':
            if self.inside:
                raise ValueError('nested table')
            if a.get('id') == 'myTable':
                self.found += 1
                self.inside = True
        if not self.inside:
            return
        if tag in ('script', 'style', 'iframe', 'object'):
            raise ValueError('unexpected active content in table')
        if tag == 'tr':
            if self.row is not None:
                raise ValueError('nested row')
            self.row = (a.get('id', ''), [])
        elif tag in ('td', 'th') and self.row is not None:
            if self.cell is not None:
                raise ValueError('nested cell')
            self.cell = [tag, [], []]
        elif tag == 'a' and self.cell is not None:
            self.cell[2].append(a.get('href', ''))

    def handle_data(self, data):
        if self.cell is not None:
            self.cell[1].append(data)

    def handle_endtag(self, tag):
        if not self.inside:
            return
        if tag in ('td', 'th') and self.cell is not None:
            if tag != self.cell[0]:
                raise ValueError('mismatched cell')
            self.row[1].append((tag, ''.join(self.cell[1]).strip(), self.cell[2]))
            self.cell = None
        elif tag == 'tr' and self.row is not None:
            if self.cell is not None:
                raise ValueError('unclosed cell')
            rid, cells = self.row
            if cells and all(c[0] == 'th' for c in cells):
                self.headers.append([c[1] for c in cells])
            elif cells and all(c[0] == 'td' for c in cells):
                self.rows.append((rid, cells))
            else:
                raise ValueError('invalid row')
            self.row = None
        elif tag == 'table':
            if self.row is not None or self.cell is not None:
                raise ValueError('unclosed row')
            self.inside = False
            self.closed = True

def integer(value):
    if not re.fullmatch(r'(?:0|[1-9][0-9]*|[1-9][0-9]{0,2}(?:,[0-9]{3})+)', value):
        raise ValueError('invalid integer')
    n = int(value.replace(',', ''))
    if n > 2**53 - 1:
        raise ValueError('integer too large')
    return n

def parse_monthly(html):
    if len(html.encode('utf-8')) > MAX_BYTES:
        raise ValueError('HTML too large')
    p = MonthlyTable()
    p.feed(html)
    p.close()
    if p.found != 1 or not p.closed or p.inside or p.headers != [HEADERS] or len(p.rows) > 100:
        raise ValueError('unknown monthly table layout')
    rows, seen, periods = [], set(), set()
    for rid, cells in p.rows:
        if not re.fullmatch(r'monthly-streaming-[0-9]+', rid) or len(cells) != len(HEADERS):
            raise ValueError('not a monthly aggregate row')
        v = [c[1] for c in cells]
        year, month = integer(v[0]), integer(v[1])
        if not 2008 <= year <= 2100 or not 1 <= month <= 12:
            raise ValueError('invalid period')
        period = f'{year:04d}-{month:02d}'
        links = cells[3][2]
        m = re.fullmatch(r'https://nicodb\.net/streamer/([1-9][0-9]{0,14})', links[0]) if len(links) == 1 else None
        if not m or not v[3] or len(v[3]) > 100 or any(ord(c) < 32 for c in v[3]):
            raise ValueError('invalid streamer')
        owner = 'user:' + m[1]
        key = (period, owner)
        if key in seen:
            raise ValueError('duplicate month and owner')
        seen.add(key)
        periods.add(period)
        rank, gift, ad, count = map(integer, (v[2], v[4], v[5], v[9]))
        if rank < 1 or count < 1:
            raise ValueError('invalid rank or count')
        rows.append({'period': period, 'owner': owner, 'name': v[3], 'rank': rank, 'gift': gift, 'advertising': ad, 'programCount': count, 'source': links[0]})
    return {'schema': 1, 'source': 'nicodb.net', 'kind': 'monthly-reference-only', 'complete': False, 'ledgerImportAllowed': False, 'periods': sorted(periods), 'rows': rows}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('html', type=Path)
    args = parser.parse_args()
    if args.html.stat().st_size > MAX_BYTES:
        raise ValueError('HTML too large')
    print(json.dumps(parse_monthly(args.html.read_text(encoding='utf-8')), ensure_ascii=True, indent=2))

if __name__ == '__main__':
    main()
