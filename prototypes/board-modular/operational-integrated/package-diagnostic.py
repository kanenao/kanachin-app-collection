"""Deterministic, read-only Windows diagnostic draft. Not an installer."""
from pathlib import Path
import zipfile,hashlib,sys
here=Path(__file__).resolve().parent
files={
 'migration-diagnostic.cmd':here/'migration-diagnostic.cmd',
 'migration-diagnostic-launch.ps1':here/'migration-diagnostic-launch.ps1',
 'migration-preflight.ps1':here.parent/'operational/migration-preflight.ps1',
 'preflight-readonly.ps1':here.parent/'bootstrap/preflight-readonly.ps1',
 'README.txt':here/'diagnostic-readme.txt'
}
out=Path(sys.argv[1]); assert not out.exists()
with zipfile.ZipFile(out,'x',compression=zipfile.ZIP_STORED) as z:
 for name,p in files.items():
  raw=p.read_bytes().replace(b'\r\n',b'\n')
  if name.endswith('.cmd'):raw=raw.replace(b'\n',b'\r\n')
  i=zipfile.ZipInfo(name,(2020,1,1,0,0,0));i.create_system=3;i.external_attr=0o600<<16;z.writestr(i,raw)
print('read-only diagnostic draft SHA256',hashlib.sha256(out.read_bytes()).hexdigest())
