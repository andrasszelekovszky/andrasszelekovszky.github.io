# flags.py [ids…]: the image model draws hanging flags wrong (stripes across, crosses turned). Every flag is painted again here with the right geometry, over the old one.
# SPEC[id] = (country, [T, H, BH, BT] corners in raw pixels: tip end of the pole, inner end of the hoist, and the two lower corners below them, light). fixes run first.
import sys,os,shutil,numpy as np
from PIL import Image, ImageDraw, ImageFilter
C=dict(blue=(44,62,132),white=(244,238,226),red=(196,44,46),green=(38,112,66),black=(44,40,44),gold=(236,176,52),swiss=(206,38,40),sky=(122,174,222))
def bands(cols,axis): return lambda u,v: C[cols[min(len(cols)-1,int((u if axis=='u' else v)*len(cols)))]]
def swiss(u,v):
    x,y=abs(u-.5),abs(v-.5); return C['white'] if (x<.095 and y<.31) or (y<.095 and x<.31) else C['swiss']
def argentina(u,v):
    if (u-.5)**2*1.9+(v-.5)**2<.085**2*1.6: return C['gold']
    return C['white'] if 1/3<v<2/3 else C['sky']
F=dict(fr=bands(['blue','white','red'],'u'),it=bands(['green','white','red'],'u'),de=bands(['black','red','gold'],'v'),at=bands(['red','white','red'],'v'),ch=swiss,ar=argentina,hu=bands(['red','white','green'],'v'),pl=bands(['white','red'],'v'),nl=bands(['red','white','blue'],'v'),ro=bands(['blue','gold','red'],'u'))
def paint(im,cc,q,light=(1,1,1),waves=1.6,seed=0,flat=False):
    S=4; q=np.array(q,float); x0,y0=(q.min(0)-14).astype(int); x1,y1=(q.max(0)+16).astype(int); W,H=x1-x0,y1-y0
    L=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); d=ImageDraw.Draw(L); T,Hh,BH,BT=q
    def P(u,v):
        a=T+(Hh-T)*v; b=BT+(BH-BT)*v; p=a+(b-a)*u; fall=(b-a)
        w=.030*np.sin(2*np.pi*(waves*v+.18))*u                      # the lower edge hangs in soft folds
        side=(Hh-T)*.035*np.sin(np.pi*2*u*1.1)*(max(u,0)**.6)
        r=p+fall*w+side-(x0,y0); return (r[0]*S,r[1]*S)
    N=200
    for i in range(N):
        for j in range(N):
            u,v=(i+.5)/N,(j+.5)/N; c=np.array(F[cc](u,v),float)
            sh=1-.17*max(0,np.sin(2*np.pi*(waves*v+.62*u*.35+.05)))*(.35+.65*u)-.05*u
            c=np.clip(c*sh*light,0,255).astype(int); e=.6/N
            d.polygon([P(u-.5/N-e,v-.5/N-e),P(u+.5/N+e,v-.5/N-e),P(u+.5/N+e,v+.5/N+e),P(u-.5/N-e,v+.5/N+e)],fill=(*map(int,c),255))
    ink=tuple(int(k*l) for k,l in zip((58,40,34),light)); K=60; edge=[P(k/K,0) for k in range(K+1)]+[P(1,k/K) for k in range(K+1)]+[P(1-k/K,1) for k in range(K+1)]+[P(0,1-k/K) for k in range(K+1)]
    d.line(edge+edge[:2],fill=(*ink,235),width=int(2.3*S),joint='curve')
    L=L.resize((W,H),Image.LANCZOS); a=np.asarray(L).astype(float); rs=np.random.RandomState(seed); g=rs.normal(0,1,(H,W)); g=np.asarray(Image.fromarray((g*40+128).clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.1))).astype(float)-128
    a[...,:3]=np.clip(a[...,:3]+g[...,None]*.35,0,255); im.paste(Image.fromarray(a.astype('uint8'),'RGBA').convert('RGB'),(int(x0),int(y0)),L.split()[3])
SPEC={}; PRE={}; POLE={}
def clone(im,box,dx,dy,soft=4):  # copy a neighbouring patch over a mistake
    x0,y0,x1,y1=box; m=Image.new('L',im.size,0); ImageDraw.Draw(m).rounded_rectangle(box,6,fill=255); m=m.filter(ImageFilter.GaussianBlur(soft)); src=Image.new('RGB',im.size); src.paste(im,(-dx,-dy)); im.paste(src,(0,0),m)
def inpaint(im,polys,r=5,w=9):
    import cv2; a=np.asarray(im)[:,:,::-1].copy(); m=Image.new('L',im.size,0); d=ImageDraw.Draw(m)
    for p in polys: d.line(p,fill=255,width=w) if len(p)<9 and p[0]!=p[-1] else d.polygon(p,fill=255)
    im.paste(Image.fromarray(cv2.inpaint(a,np.asarray(m),r,cv2.INPAINT_TELEA)[:,:,::-1]))
def seam(im,line,reach=120,ymax=236):  # two washes of sky that do not match along a line: move both towards each other
    a=np.asarray(im).astype(float); H,W=a.shape[:2]; ys=np.arange(0,ymax); xs=np.interp(ys,[p[1] for p in line],[p[0] for p in line]); D=np.zeros((ymax,3))
    for y in ys:
        x=int(xs[y]); D[y]=np.median(a[max(0,y-3):y+4,x+7:x+34].reshape(-1,3),0)-np.median(a[max(0,y-3):y+4,x-34:x-7].reshape(-1,3),0)
    k=np.exp(-.5*(np.arange(-30,31)/12)**2); k/=k.sum(); D=np.stack([np.convolve(np.pad(D[:,c],30,'edge'),k,'valid') for c in range(3)],1)
    X=np.arange(W)[None,:]-xs[:,None]; w=.5*np.exp(-(np.abs(X)/reach)**1.3)*np.where(X<0,1,-1)*np.clip((ymax-ys)/16,0,1)[:,None]
    a[:ymax]+=w[...,None]*D[:,None,:]; im.paste(Image.fromarray(np.clip(a,0,255).astype('uint8')))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes.py')).read())
def run(k):
    os.makedirs('orig',exist_ok=True)
    if not os.path.exists(f'orig/{k}.png') or os.path.getmtime(f'raw/{k}.png')>os.path.getmtime(f'orig/{k}.png')+1 and not os.path.exists(f'orig/{k}.done'): shutil.copy2(f'raw/{k}.png',f'orig/{k}.png')
    im=Image.open(f'orig/{k}.png').convert('RGB')
    if k in PRE: PRE[k](im)
    for s in SPEC.get(k,[]): paint(im,*s)
    if k in POLE:
        S=4; (x0,y0),(x1,y1)=POLE[k]; L=Image.new('RGBA',(im.width,im.height),(0,0,0,0)); b=(int(min(x0,x1))-10,int(min(y0,y1))-10,int(max(x0,x1))+10,int(max(y0,y1))+10); t=Image.new('RGBA',((b[2]-b[0])*S,(b[3]-b[1])*S),(0,0,0,0)); d=ImageDraw.Draw(t); p=[((x0-b[0])*S,(y0-b[1])*S),((x1-b[0])*S,(y1-b[1])*S)]; d.line(p,fill=(52,38,34,255),width=int(4.2*S)); d.ellipse([p[0][0]-3.4*S,p[0][1]-3.4*S,p[0][0]+3.4*S,p[0][1]+3.4*S],fill=(52,38,34,255)); t=t.resize((b[2]-b[0],b[3]-b[1]),Image.LANCZOS); im.paste(t.convert('RGB'),b[:2],t.split()[3])
    im.save(f'raw/{k}.png'); open(f'orig/{k}.done','w').write('1')
if __name__=='__main__':
    for k in sys.argv[1:] or sorted(set(SPEC)|set(PRE)): run(k); print('flag',k)
