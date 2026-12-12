import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from nicodb_monthly import HEADERS, parse_monthly

def fixture(owner='123', ad='185,000', month='12', rowid='monthly-streaming-1', extra=''):
    headers = ''.join('<th>'+x+'</th>' for x in HEADERS)
    values = ['2026', month, '1', '<a href="https://nicodb.net/streamer/'+owner+'">A &amp; B</a>', '24,400', ad, '10', '20', '05:43:31', '1'] + ['0']*8
    row = '<tr id="'+rowid+'">'+''.join('<td>'+x+'</td>' for x in values)+'</tr>'
    return '<table id="myTable"><thead><tr>'+headers+'</tr></thead><tbody>'+row+extra+'</tbody></table>'

class TestMonthly(unittest.TestCase):
    def test_reference_only(self):
        j = parse_monthly(fixture())
        self.assertEqual(j['kind'], 'monthly-reference-only')
        self.assertFalse(j['ledgerImportAllowed'])
        self.assertFalse(j['complete'])
        self.assertEqual(j['periods'], ['2026-12'])
        r = j['rows'][0]
        self.assertEqual((r['owner'], r['name'], r['gift'], r['advertising']), ('user:123', 'A & B', 24400, 185000))
        self.assertNotIn('id', r)
        self.assertEqual(parse_monthly(fixture(ad='0'))['rows'][0]['advertising'], 0)
    def test_reject_unsafe_or_changed(self):
        for html in [fixture(owner='abc'), fixture(ad='1,00'), fixture(ad='-1'), fixture(month='13'), fixture(rowid='lv123456'), fixture().replace('広告ポイント</th>', '別項目</th>', 1), fixture().replace('https://nicodb.net/', 'https://other.example/'), fixture().replace('</table>', ''), fixture().replace('A &amp; B','<script>1</script>')]:
            with self.subTest(html=html[:100]), self.assertRaises(ValueError):
                parse_monthly(html)
        row = fixture().split('<tbody>')[1].split('</tbody>')[0]
        with self.assertRaises(ValueError):
            parse_monthly(fixture(extra=row))

if __name__ == '__main__':
    unittest.main()
