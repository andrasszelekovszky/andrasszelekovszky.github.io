"""the branch of Kin's tree that reaches into every city: 1062 x 456, see-through.
It runs exactly where Kin's hands close (kinVeilBranch in js/fx.js), so he grips it: bough behind him, a twig in front for his tail."""
import sys; sys.path.insert(0,'/home/claude/paint')
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from limb import limb
from vines import leaf,over,curve
J='/home/claude/andrasszelekovszky.github.io/kinlingo/img/jungle/'; OUT='/home/claude/andrasszelekovszky.github.io/kinlingo/img/cities/'
Ub=np.asarray(Image.open('/home/claude/paint/Ub.png').convert('RGB')).astype(np.float32); sh=(456,1062); src=[(300,560),(296,600),(300,640)]
LX,TY,KW=95,57,265; S=KW/1200 # Kin's box in the picture; he looks right, so his drawing is mirrored
A=lambda x,y:(LX+(1200-x)*S,TY+y*S) # a point of his drawing, in the picture
def bough(pts,sw,seed,ink=.85,w0=17):
    """pts: (x,y,thickness) in picture pixels; the thickness is kept at its own place along the way"""
    p=np.array(pts,float); c=curve(p[:,:2]/2,600); d=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; d/=d[-1]; at=[d[np.argmin(np.hypot(*(c-q[:2]/2).T))] for q in p]; o=limb(sh,Ub,[tuple(q) for q in p[:,:2]/2],list(np.interp(np.linspace(0,1,80),at,p[:,2]/2)),src,w0,ink=ink,seed=seed)
    # nothing is painted beyond the two ends, nor further from the middle line than the wood is thick
    yy,xx=np.nonzero(o[...,3]>0); C=c*2; D,I=cKDTree(C).query(np.c_[xx,yy]); th=np.interp(d,at,p[:,2])[I]/2; bad=D>th*1.12+1.6
    for e,u in ((0,C[0]-C[6]),(len(C)-1,C[-1]-C[-7])): u=u/np.hypot(*u); bad|=(np.abs(I-e)<4)&(((np.c_[xx,yy]-C[e])@u)>.4)
    o[yy[bad],xx[bad],3]=0; return o
def spr(n,k,x,y,rot=0):
    im=Image.open(J+n+'.webp').convert('RGBA'); im=im.resize((int(im.width*k),int(im.height*k)),Image.LANCZOS); im=im.rotate(rot,Image.BICUBIC,expand=True) if rot else im
    c=Image.new('RGBA',(sh[1]+800,sh[0]+800)); c.paste(im,(x+400,y+400)); return np.asarray(c.crop((400,400,400+sh[1],400+sh[0]))).astype(np.float32)
def lv(Z,items):
    for x,y,a,l in items:
        q=leaf(sh,x/2,y/2,a,l); Z=over(q[0] if isinstance(q,tuple) else q,Z)
    return Z
# --- behind Kin
B=spr('clumpA',.74,-84,-104)
B=over(bough([(292,250,0),(318,262,9),(344,276,6.5),(362,298,0)],12,8,.7,12),B); B=over(bough([(330,244,0),(362,246,8),(392,243,5.5),(420,249,0)],12,9,.7,12),B)
feet=[A(x,y) for x,y in ((770,880),(460,880),(668,853),(340,850))]
B=over(spr('mossA',.30,40,268),B); B=over(spr('mossC',.24,70,266),B)
main=bough([(-70,268,47),(10,266,43),(80,260,33),(130,253,27),(*A(870,870),23),(*A(760,873),21.5),(*A(660,877),21.5),(*A(480,875),21.5),(*A(340,872),21),(*A(230,867),19.5),(346,240,15),(382,221,9.5),(408,194,0)],17,5)
# the soft shadow his hands and tail throw on the bark
Y,X=np.mgrid[:sh[0],:sh[1]]; s=np.zeros(sh)
for (x,y),rx in zip(feet+[A(930,880)],(17,17,13,14,20)): s=np.maximum(s,np.exp(-(((X-x+4)/rx)**2+((Y-y)/16)**2)))
main[...,:3]*=(1-.42*s)[...,None]; B=over(main,B)
B=lv(B,[(404,200,-68,20),(402,206,-14,18),(400,212,-128,16),(418,248,-24,20),(419,250,34,18),(400,244,74,14),(360,296,40,20),(359,294,98,18),(346,280,-8,15)])
B=over(spr('bromRed',.50,-12,172),B)
# --- in front of Kin: the twig his tail is coiled around
F=np.zeros((*sh,4),np.float32); tw=[(505,880,0),(520,893,40),(560,915,42),(620,985,40),(690,1030,38),(770,1012,34),(836,966,31),(872,934,27),(893,912,0)]
F=lv(F,[(*A(600,980),128,15),(*A(700,1040),84,16)]); F=over(bough([(*A(x,y),t*S*1.05) for x,y,t in tw],12,11,.7,12),F)
def save(Z,name,box): im=Image.fromarray(np.dstack([Z[...,:3].clip(0,255),Z[...,3].clip(0,255)]).astype(np.uint8),'RGBA').crop(box); im.save(OUT+name+'.webp',quality=92,method=6); return im
print(save(B,'branch',(0,0,480,360)).size, save(F,'twig',(0,0,480,360)).size)
