"""the plants: the ones of the painting finished, the broken ones painted new; writes web sheets and their roots (python3 plants.py)"""
import warnings; warnings.filterwarnings('ignore')
import json; from finish import *; import leafy as F
OUT=os.environ.get('OUT','fin/web/'); os.makedirs(OUT,exist_ok=True); META={}
def add(n,P,root,q=86):
    """crops to what is there; root in units on P"""
    a=P[...,3]>3; ys=np.where(a.any(1))[0]; xs=np.where(a.any(0))[0]; y0,y1,x0,x1=max(0,ys[0]-4),min(P.shape[0],ys[-1]+5),max(0,xs[0]-4),min(P.shape[1],xs[-1]+5); C=P[y0:y1,x0:x1]; C=C[:C.shape[0]//2*2,:C.shape[1]//2*2]
    w,h=C.shape[1]/4,C.shape[0]/4; META[n]=[w,h,round((root[0]-x0/4)/w,3),round((root[1]-y0/4)/h,3)]; save(C,OUT+n+'.webp',q); np.save(f'fin/_{n}.npy',C)
def over(A,B):  # A over B
    a,b=A[...,3:]/255,B[...,3:]/255; o=a+b*(1-a); return np.dstack([np.where(o>.003,(A[...,:3]*a+B[...,:3]*b*(1-a))/np.maximum(o,.003),0),o*255])
def old(n,pad=20,**kw):
    """a plant of the painting, finished, on a sheet with `pad` units free around it"""
    A=np.load(f'fin/{n}.npy'); return finish(np.pad(A,((2*pad,2*pad),(2*pad,2*pad),(0,0))),4,**{**dict(ink=.6,smooth=(.95,.95),wood=False,dark=.82),**kw})
def paint(P,fn,under=False):
    S=F.Sheet(P.shape[1]/4,P.shape[0]/4); fn(S); L=S.out(); L=L[:P.shape[0],:P.shape[1]]; return over(P,L) if under else over(L,P)
def erase(P,poly): m=Image.new('L',(P.shape[1],P.shape[0]),0); ImageDraw.Draw(m).polygon([(x*4,y*4) for x,y in poly],fill=255); P[...,3]*=1-np.asarray(m.resize(m.size)).astype(float)/255; return P
def plug(P,r=14):  # small holes between leaves: filled with the dark behind them
    on=P[...,3]>128; lab,n=nd.label(~on); sz=nd.sum(~on,lab,range(1,n+1)); m=np.isin(lab,[i+1 for i,v in enumerate(sz) if v<2600]); m=nd.binary_dilation(m,iterations=4); ok=(P[...,3]>200)&~m; i=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); c=P[i[0],i[1],:3]; c=np.dstack([nd.gaussian_filter(c[...,k],3) for k in range(3)])*.9; w=nd.gaussian_filter(m.astype(float),1)[...,None]; P[...,:3]=P[...,:3]*(1-w)+c*w; P[...,3]=np.where(m,255,P[...,3]); return P
def pale(P,polys):  # slivers of the old sky
    for q in polys:
        m=Image.new('L',(P.shape[1],P.shape[0]),0); ImageDraw.Draw(m).polygon([(x*4,y*4) for x,y in q],fill=255); m=np.asarray(m)>0; ys,xs=np.where(m); s=(slice(ys.min()-40,ys.max()+40),slice(xs.min()-40,xs.max()+40)); t=P[s]; ok=(t[...,3]>200)&~m[s]; i=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); c=t[i[0],i[1],:3]; c=cv2.inpaint(c.clip(0,255).astype(np.uint8),m[s].astype(np.uint8)*255,6,cv2.INPAINT_TELEA).astype(float); w=nd.gaussian_filter(m[s].astype(float),1.2)[...,None]; P[s][...,:3]=t[...,:3]*(1-w)+c*w; P[s][...,3]=np.where(m[s],255,t[...,3])
    return P
def rim(P,seed=1,L=25,skip=(),step=24,ink=.42):
    """leaves of its own colours all round a clump: single ones under its edge, and rosettes over it"""
    rng=np.random.default_rng(seed); q=P[::4,::4]; a=q[...,3]>128; a=nd.binary_fill_holes(a); h=hsv(q[...,:3]); g=a&(h[...,0]>24)&(h[...,0]<95)&(h[...,1]>60); w=nd.gaussian_filter(g.astype(float),4); col=np.dstack([nd.gaussian_filter(q[...,k]*g,4)/np.maximum(w,1e-3) for k in range(3)])
    s=nd.gaussian_filter(a.astype(float),6); gy,gx=np.gradient(s); cs,_=cv2.findContours((s>.5).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=max(cs,key=len)[:,0].astype(float); n=len(c)
    def at(i,deep):
        x,y=c[int(i)%n]; yi,xi=int(y),int(x); nx,ny=-gx[yi,xi],-gy[yi,xi]; m=np.hypot(nx,ny)+1e-6; nx/=m; ny/=m; bx,by=x-nx*deep,y-ny*deep; C=col[min(max(int(by),0),col.shape[0]-1),min(max(int(bx),0),col.shape[1]-1)]; an=np.degrees(np.arctan2(ny,nx)); return x,y,bx,by,C,an,any(np.hypot(x-u,y-v)<r for u,v,r in skip)
    def lf(S,bx,by,an,l,C,k,under): F.leaf(S,bx,by,an,l,l*rng.uniform(.40,.47),(C*k*rng.uniform(.95,1.06)).clip(0,232),bend=rng.uniform(-4,4),ink=ink,under=under,soft=.62)
    def low(S):
        for i in np.arange(0,n,7.5):
            x,y,bx,by,C,an,no=at(i,9)
            if not no: lf(S,bx,by,an+rng.uniform(-30,30),L*rng.uniform(.85,1.1),C,.84,True)
    P=paint(P,low,True); k=max(5,int(round(n/step))); od=[(i+rng.uniform(-.25,.25))*n/k for i in range(k)]; rng.shuffle(od)
    def ros(S):
        for i in od:
            x,y,bx,by,C,an,no=at(i,L*.42)
            if no: continue
            m=rng.integers(4,6); fan=np.linspace(-66,66,m); q=sorted(range(m),key=lambda t:-abs(fan[t])); l=L*rng.uniform(.82,1.02)
            for t in q: lf(S,bx,by,an+fan[t]+rng.uniform(-7,7),l*(1-.0022*abs(fan[t])),C,1.0+.05*(abs(fan[t])<30),False)
    return paint(P,ros)
def tuft(S,x,y,col,L=22,seed=None):
    rng=np.random.default_rng(seed or int(x*3+y)); fan=[-62,62,-34,34,0]
    for f in fan: l=L*rng.uniform(.85,1.05); F.leaf(S,x,y,90+f+rng.uniform(-6,6),l,l*.44,np.array(col)*rng.uniform(.95,1.08),bend=rng.uniform(-3,3),ink=.42,soft=.6)
def clumps():
    A=np.load('fin/o_clumpA.npy'); A=plug(A); A=pale(A,[[(172,57),(188,57),(189,64),(178,62),(172,60)],[(63,156),(70,156),(71,165),(66,165)],[(24,64),(32,64),(32,74),(26,74)],[(150,118),(160,117),(161,135),(154,136)],[(56,140),(66,140),(66,150),(56,150)],[(226,107),(234,107),(234,117),(226,117)]]); A=erase(A,[(180,24),(232,24),(232,82),(212,79),(199,75),(186,66),(180,46)]); A=rim(A,3)
    A=paint(A,lambda S:[tuft(S,121,139,(42,92,70)),tuft(S,149,124,(44,96,72)),tuft(S,190,127,(48,102,72),20),tuft(S,58,140,(36,84,72),19)]); add('clumpA',A,(20+226*.85-1,20+158*.81))
    B=np.load('fin/o_clumpB.npy'); B=plug(B); B=pale(B,[[(142,98),(152,98),(152,108),(142,108)],[(184,95),(198,95),(198,109),(190,107),(184,103)],[(202,42),(210,42),(210,51),(202,51)],[(55,123),(62,123),(61,134),(55,134)],[(108,140),(118,140),(118,150),(108,150)]]); B=rim(B,5)
    B=paint(B,lambda S:[tuft(S,150,108,(74,118,64)),tuft(S,196,107,(66,110,64)),tuft(S,131,119,(60,100,56)),tuft(S,90,114,(74,112,46),20)]); add('clumpB',B,(20+236.5*.782,20+138*.717))
    C=np.load('fin/o_clumpC.npy'); C=plug(C); C=pale(C,[[(58,66),(74,66),(76,80),(58,80)],[(128,91),(135,91),(135,99),(128,99)],[(75,86),(86,86),(86,95),(75,95)]]); C=rim(C,9,L=21,step=20)
    C=paint(C,lambda S:[tuft(S,64,69,(62,108,58),18),tuft(S,82,84,(42,94,70),18)]); add('clumpC',C,(20+141.5*.219,20+92*.723))
def rosette(S,x,y,arms,w,col,seed=1,ribs=1,ink=.5):
    """arms: (angle, length, droop); the ones behind first"""
    rng=np.random.default_rng(seed)
    for an,l,dr in arms:
        r=np.radians(an); ex,ey=x+np.cos(r)*l,y+np.sin(r)*l+dr; mx,my=x+np.cos(r)*l*.62,y+np.sin(r)*l*.82-abs(dr)*.18; F.blade(S,[(x+np.cos(r)*1.2,y+np.sin(r)*.8),(mx,my),(ex,ey)],w*rng.uniform(.88,1.1),np.array(col)*rng.uniform(.86,1.14),ribs=ribs,ink=ink,base=.7,taper=.62)
def blank(w,h): return np.zeros((h*4,w*4,4))
def cover(S,x,y,col,L=17):
    rng=np.random.default_rng(int(x*5+y))
    for f in (-150,-30,150,30,-90,90,-118,62): l=L*rng.uniform(.85,1.08)*(1.12 if abs(f) in (150,30) else 1); F.leaf(S,x-np.cos(np.radians(f))*2,y-np.sin(np.radians(f))*2,f+rng.uniform(-8,8),l,l*.46,np.array(col)*rng.uniform(.95,1.07),bend=rng.uniform(-3,3),ink=.42,soft=.6)
def crown():
    """for the crown, where one clump covers another: the same two without flowers, and the flower by itself"""
    B=np.load('fin/_clumpB.npy'); w,h,ax,ay=META['clumpB']; o=np.load('fin/o_clumpB.npy'); X,Y=168,70; c=o[(Y-14)*4:(Y+14)*4,(X-14)*4:(X+14)*4].copy(); q=c[...,:3]; yy,xx=np.mgrid[:112,:112]; r=np.hypot(xx-56,yy-56)/4; m=(r<12.6)&(q[...,0]>198)&(q[...,0]-q[...,2]>22)&(q[...,1]<q[...,0]+4); m=nd.binary_closing(m,iterations=2); l,k=nd.label(m); m=l==np.argmax(nd.sum(m,l,range(1,k+1)))+1; m=nd.binary_dilation(nd.binary_fill_holes(m),iterations=2); al=nd.gaussian_filter(m.astype(float),1.1); al=np.clip((al-.5)*3+.5,0,1); d=nd.distance_transform_edt(m); e=np.clip(1-d/2.4,0,1)[...,None]*.75; c[...,:3]=q*(1-e)+np.array((92,62,24))*e; c[...,3]=al*255; add('flower',np.pad(c,((8,8),(8,8),(0,0))),(16,16))
    ox,oy=20+236.5*.782-w*ax,20+138*.717-h*ay          # where the cropped sheet begins on the old one
    rd=lambda x,y,r=14.5: [(x+r*np.cos(t),y+r*np.sin(t)) for t in np.linspace(0,6.28,20)]; B=pale(B,[rd(168-ox,70-oy),rd(110-ox,90-oy)]); B=paint(B,lambda S:(cover(S,168-ox,70-oy,(150,172,52),19),cover(S,110-ox,90-oy,(158,178,48),18))); add('clumpBn',B,(w*ax,h*ay))
    C=np.load('fin/_clumpC.npy'); w,h,ax,ay=META['clumpC']; ox,oy=20+141.5*.219-w*ax,20+92*.723-h*ay; C=pale(C,[rd(98-ox,65-oy,13)]); C=paint(C,lambda S:cover(S,98-ox,65-oy,(112,152,54),17)); add('clumpCn',C,(w*ax,h*ay))
def small():
    P=np.load('fin/o_orchid.npy'); G=(70,122,52)
    P=paint(P,lambda S:[F.blade(S,[(48,8),(49,20),(46,32),(45,46)],2.6,G,ink=.5,taper=.1),F.blade(S,[(45,84),(44.5,91),(42,95),(39.5,98)],2,G,ink=.45,taper=.2),F.blade(S,[(45,86),(46,92),(48.5,96),(51,99)],2,G,ink=.45,taper=.2)],True)
    P=paint(P,lambda S:[F.leaf(S,48,9,20,17,6.5,(82,146,62),bend=4,ink=.5,soft=.4),F.leaf(S,48,9,160,17,6.5,(74,136,58),bend=-4,ink=.5,soft=.4)]); add('orchid',P,(48,8))
    P=np.load('fin/o_coral.npy'); R=(122,62,52); P=paint(P,lambda S:[F.blade(S,[(33.5,15),(33,20),(33.5,26),(35.5,34)],2.2,R,ink=.45,taper=.05),F.blade(S,[(41,78),(40.5,82),(39,87),(38,92)],1.6,R,ink=.4,taper=.1)],True); add('coral',P,(33.5,16))
    add('bromRed',np.load('fin/o_bromRed.npy'),(20+90.5*.525,20+91*.709))
    # painted new
    P=paint(blank(90,90),lambda S:(rosette(S,45,48,[(-90,30,2),(-122,29,2),(-58,29,2),(-150,30,5),(-30,30,5),(178,27,9),(2,27,9),(-106,22,1),(-74,22,1)],9,(150,176,62),4),[F.leaf(S,45,49,a,l,9,(162,184,66),bend=b,ink=.5,soft=.4) for a,l,b in ((142,25,3),(38,25,-3),(112,20,2),(70,20,-2))])); add('star',P,(45,50))
    def pink(S):
        rosette(S,45,52,[(-128,27,4),(-52,27,4),(-155,29,9),(-25,29,9),(178,27,13),(2,27,13)],7.5,(112,152,66),7)
        for a,l in ((-112,24),(-68,24),(-101,28),(-79,28),(-90,31)): F.leaf(S,45,50,a,l,7,(232,132,142),ink=.45,soft=.5)
        for a,l in ((-104,17),(-76,17),(-90,20)): F.leaf(S,45,50,a,l,6,(246,168,150),ink=.4,soft=.5)
        rosette(S,45,53,[(150,22,9),(30,22,9),(122,16,8),(58,16,8)],7,(126,164,72),8)
    add('bromPink',paint(blank(90,90),pink),(45,55))
    def pine(S):
        rosette(S,45,34,[(-140,24,5),(-40,24,5),(-115,25,1),(-65,25,1),(-90,27,0),(-160,20,8),(-20,20,8)],6,(70,136,66),3)
        X,Y=F.grid(28,30,62,78); dx=(X-45)/14.5; dy=(Y-54)/20; r=np.hypot(dx,dy*np.where(dy<0,1,1)); m=(np.abs(dx)**2.3+np.abs(dy)**2.3<1).astype(np.float32); d=1-(np.abs(dx)**2.3+np.abs(dy)**2.3)**(1/2.3); bul=dx+.12*dx**3
        a=(bul*2.6+dy*2.3); b=(bul*2.6-dy*2.3); fa,fb=np.abs(a%1-.5),np.abs(b%1-.5); ln=np.clip((np.maximum(fa,fb)-.42)/.05,0,1); cell=np.hypot(a%1-.42,b%1-.58); C=np.array((222,150,44.))[None,None]*(1.02-.30*np.clip(dx,0,1)-.22*np.clip(dy,0,1)+.10*np.clip(-dx,0,1))[...,None]; C+=np.clip(.22-cell,0,1)[...,None]*np.array((150,120,40)); C=C*(1-.6*ln[...,None])+np.array((92,52,18))*.6*ln[...,None]; e=np.clip((.6-d*14)/.2+.5,0,1)*.88; C=C*(1-e[...,None])+np.array((58,32,12))*e[...,None]; S.put(28,30,C.astype(np.float32),m)
        rosette(S,45,36,[(-128,15,2),(-52,15,2),(-100,17,0),(-78,17,0),(172,13,5),(8,13,5)],5.5,(88,156,74),5)
    add('pine',paint(blank(90,90),pine),(45,20))
    def airA(S): rosette(S,50,40,[(-90,26,1),(-112,27,2),(-68,27,2),(-134,27,5),(-46,27,5),(-155,27,13),(-25,27,13),(178,26,26),(2,26,26),(-100,18,0),(-80,18,0),(160,17,26),(20,17,26),(140,10,20),(40,10,20)],4.6,(134,160,82),6)
    add('airA',paint(blank(100,90),airA),(50,42))
    def airB(S):
        rosette(S,60,38,[(-90,34,1),(-114,33,3),(-66,33,3),(-138,34,9),(-42,34,9),(-160,34,20),(-20,34,20),(176,32,36),(4,32,36),(158,26,52),(22,26,52),(136,18,62),(44,18,62),(-102,20,1),(-78,20,1),(112,10,72),(74,9,56)],6.6,(82,140,66),9)
    add('airB',paint(blank(120,130),airB),(60,36))
    for n,w,h,sd,lg in (('mossA',38,44,2,2.15),('mossB',36,24,5,1.6),('mossC',30,40,8,2.2)): add(n,paint(blank(80,120),lambda S:F.moss(S,40,10,w,h,sd,long=lg)),(40,14))
    L=(72,146,52)
    # the young leaves carry their own bit of twig, so that they sit on a branch and do not float beside it
    T=lambda S,x,y,p,q: F.blade(S,[(x,y),((x+p)/2+.4,(y+q)/2),(p,q)],2.2,(112,78,46),ink=.45,taper=.12,line=F.BINK)
    add('leavesA',paint(blank(70,70),lambda S:(T(S,20,14,22.5,19.5),F.leaf(S,22,19,96,23,9.5,L,bend=-2,ink=.55,soft=.25),F.leaf(S,22.4,19,33,30,11.5,(80,154,56),bend=3,ink=.55,soft=.25))),(20,14))
    add('leavesB',paint(blank(80,70),lambda S:(T(S,16,34,23,34),F.leaf(S,22.5,34,-28,25,9.5,L,bend=-2,ink=.55,soft=.25),F.leaf(S,22.5,34,46,25,10,(80,154,56),bend=2,ink=.55,soft=.25))),(16,34))
    add('leavesC',paint(blank(90,80),lambda S:(T(S,16,40,25,40),F.leaf(S,24,40,-58,20,8.5,(66,138,50),bend=-1,ink=.55,soft=.25),F.leaf(S,24,40,58,21,8.5,(66,138,50),bend=1,ink=.55,soft=.25),F.leaf(S,24.5,40,-4,27,10.5,(84,158,58),bend=2,ink=.55,soft=.25))),(16,40))
    add('leaf',paint(blank(50,40),lambda S:F.leaf(S,8,8,48,26,10.5,L,bend=2,ink=.6,soft=.25)),(9,9))
if __name__=='__main__': clumps(); crown(); small(); json.dump({k:[float(x) for x in v] for k,v in META.items()},open('fin/art.json','w')); print(META)
