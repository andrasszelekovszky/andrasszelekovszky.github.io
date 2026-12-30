# prep.py [ids…]: raw painting -> the app's picture (1062 x 456, webp). Trims 10 px all round and reports any edge that looks like a frame or a stray line.
import sys,os,glob,numpy as np
from PIL import Image
# a slightly closer crop where one of the fixed branch leaves would sit on somebody's face: part of the width cut at the left, right (0..1); height follows, cut (share) at the top
CROP={'munich':(.075,0,.5),'london':(.10,0,0),'venice':(.06,0,0),'bucharest':(0,.06,0)}
OUT='/home/claude/andrasszelekovszky.github.io/kinlingo/img/cities/'
def edge(a): # rows from the edge that are one flat colour, or a hard step within the first 24 rows
    a=a.astype(float); flat=0
    for i in range(24):
        if a[i].std(0).max()<6: flat=i+1
    d=np.abs(np.diff(a[:26],axis=0)).mean((1,2)); return flat, round(float(d.max()/(np.median(np.abs(np.diff(a[30:80],axis=0)).mean((1,2)))+1e-6)),1)
def run(k):
    im=Image.open(f'raw/{k}.png').convert('RGB'); a=np.asarray(im); e={'top':edge(a),'bottom':edge(a[::-1]),'left':edge(a.transpose(1,0,2)),'right':edge(a[:,::-1].transpose(1,0,2))}
    bad={n:v for n,v in e.items() if (v[0] and n!='top') or v[1]>4}
    im=im.crop((10,10,im.width-10,im.height-10)); W,H=im.size; T=1062/456
    if W/H>T: d=int(W-H*T); im=im.crop((d,0,W,H)) if d<40 else im.crop((d//2,0,W-d+d//2,H))
    else: d=int(H-W/T); im=im.crop((0,d//2,W,H-d+d//2))
    if k in CROP:
        l,r,t=CROP[k]; W,H=im.size; h=H*(1-l-r); y=(H-h)*t; im=im.crop((int(W*l),int(y),int(W*(1-r)),int(y+h)))
    im.resize((1062,456),Image.LANCZOS).save(OUT+k+'.webp',quality=86,method=6); print(k,os.path.getsize(OUT+k+'.webp')//1024,'KB','CHECK '+str(bad) if bad else 'edges clean')
if __name__=='__main__':
    for k in sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob('raw/*.png')): run(k)
