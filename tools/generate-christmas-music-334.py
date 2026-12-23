"""Original Christmas music box: Snow Lantern Waltz. No recordings or samples."""
import numpy as np, wave, subprocess, tempfile
from pathlib import Path
SR=22050
BPM=78
beat=60/BPM
bars=24
size=round(SR*beat*3*bars)
out=np.zeros(size,dtype=np.float64)
# MIDI melody (pitch, beat offset, emphasis). Original composition, G major.
melody=[
 [(74,0,1),(79,1,.81),(81,2,.86)],[(83,0,1),(81,1.5,.72),(79,2,.8)],
 [(76,0,1),(79,1,.82),(83,2,.8)],[(81,0,.95),(78,1.5,.7)],
 [(79,0,1),(74,1,.78),(76,2,.8)],[(81,0,.94),(79,1.5,.76),(76,2.25,.68)],
 [(74,0,1),(71,1,.8),(74,2,.9)],[(79,0,1)],
 [(83,0,1),(86,1,.8),(88,2,.84)],[(86,0,1),(83,1.5,.7)],
 [(81,0,1),(84,1,.8),(83,2,.85)],[(79,0,1),(76,1.5,.75),(78,2.25,.72)],
 [(81,0,1),(86,1,.85),(84,2,.79)],[(83,0,1),(79,1,.8),(76,2,.74)],
 [(78,0,.95),(81,1,.82),(74,2,.8)],[(76,0,.85),(79,1.5,.8)],
 [(74,0,1),(79,1,.81),(81,1.75,.75),(83,2.5,.72)],[(86,0,1),(83,1.5,.8)],
 [(88,0,.9),(86,1,.82),(83,2,.82)],[(81,0,.9),(78,1.5,.75)],
 [(79,0,1),(74,1,.76),(76,2,.84)],[(83,0,.92),(81,1.5,.75),(79,2.25,.72)],
 [(78,0,.9),(74,1,.8),(71,2,.65)],[(79,0,.94),(74,1.5,.65)]
]
chords=[(55,62,67),(52,59,64),(48,55,64),(50,57,66),(55,62,67),(52,59,64),(50,57,66),(55,62,67),
(52,59,64),(53,60,69),(48,55,67),(55,62,67),(50,57,66),(48,55,64),(50,57,66),(52,59,67),
(55,62,67),(52,59,64),(48,55,64),(50,57,66),(55,62,67),(48,55,64),(50,57,66),(55,62,67)]
def bell(pitch,at,amp,tail):
    f=440*2**((pitch-69)/12)
    n=round(SR*tail)
    t=np.arange(n)/SR
    y=np.zeros(n)
    for ratio,gain,decay in [(1,1,.64),(2.006,.32,.29),(3.003,.13,.17),(4.18,.07,.12),(6.14,.028,.07)]:
        if f*ratio<SR*.44:y+=gain*np.sin(2*np.pi*f*ratio*t)*np.exp(-t/decay)
    y*=np.minimum(1,t/.004)*np.minimum(1,(tail-t)/.055)*amp
    start=round(at*SR)
    np.add.at(out,(np.arange(n)+start)%size,y)
for i,(notes,chord) in enumerate(zip(melody,chords)):
    for p,b,a in notes:bell(p,(i*3+b)*beat,.21*a,2.15)
    for j,p in enumerate(chord):
        bell(p,(i*3+j)*beat,.064 if j else .09,2.0)
    if i in (3,7,11,15,19,23):bell(chord[2]+12,(i*3+2.5)*beat,.034,1.5)
# Low-amplitude circular echoes, loop tail wraps naturally.
out=out+np.roll(out,round(SR*.105))*.10+np.roll(out,round(SR*.23))*.045
out*=.79/max(abs(out))
base=Path(__file__).resolve().parent.parent
with tempfile.TemporaryDirectory() as tmp:
    wav=Path(tmp)/'original.wav'
    with wave.open(str(wav),'wb') as f:
        f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes((out*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-ac','1','-ar','22050','-codec:a','libmp3lame','-b:a','32k','-metadata','title=Snow Lantern Waltz (original Christmas music box)','-metadata','artist=KANACHIN Ranking original music','-metadata','comment=Original synthesized composition, no external samples',str(base/'assets/christmas-music-334.mp3')],check=True)
