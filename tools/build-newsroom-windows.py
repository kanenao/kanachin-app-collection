"""Build or verify the portable local desk. Run from any working directory."""
from pathlib import Path
import argparse
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root=Path(__file__).resolve().parent
out=root/"dist"/"AI-Newsroom-600-Windows.zip"
files=["start-newsroom600.cmd","newsroom600.py","newsroom600.html",
       "authorized-local-reporter-530.py","live-report-agent.py"]
contents={}
for name in files:
    source=(root/name).read_bytes().replace(b"\r\n",b"\n")
    contents[name]=source.replace(b"\n",b"\r\n") if name.endswith(".cmd") else source
guide=(root.parent/"docs"/"live-reporter.md").read_text(encoding="utf-8")
guide=guide.split("## 放送中のニコニコ・Kickを取材する")[1].split("## Windows")[0].strip()
guide=guide.replace("[tools フォルダー](../tools) の ","")
guide=guide.replace("を同じフォルダーに置きます。","をすべて同じフォルダーに展開します。")
contents["README-JA.txt"]=("AI取材室　Windows版\n\n"+guide.replace(chr(96),"")+"\n").replace("\n","\r\n").encode("utf-8-sig")
parser=argparse.ArgumentParser()
parser.add_argument("--verify",action="store_true")
if not parser.parse_args().verify:
    out.parent.mkdir(exist_ok=True)
    with ZipFile(out,"w") as z:
        for name,data in contents.items():
            info=ZipInfo(name)
            info.create_system=0
            z.writestr(info,data,compress_type=ZIP_DEFLATED)
with ZipFile(out,"r") as z:
    if z.namelist()!=list(contents) or any(z.read(k)!=v for k,v in contents.items()):
        raise ValueError("Archive contents differ from the reviewed source")
print("Windows newsroom package matches reviewed source")
