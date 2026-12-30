"""leaves, blades and moss, painted: two halves in different light, a midrib, an ink line; 4 pixels to the unit"""
import numpy as np
from scipy.spatial import cKDTree
from scipy import ndimage as nd
SC=4; SS=3; K=SC*SS
INK=np.array((18,40,20.)); BINK=np.array((40,25,15.))
class Sheet:
    def __init__(s,w,h): s.w,s.h=w,h; s.a=np.zeros((int(h*K),int(w*K),4),np.float32)
    def put(s,x0,y0,col,m,under=False):
        H,W=m.shape; X=int(round(x0*K)); Y=int(round(y0*K)); ys=slice(max(0,-Y),min(H,s.a.shape[0]-Y)); xs=slice(max(0,-X),min(W,s.a.shape[1]-X))
        if ys.stop<=ys.start or xs.stop<=xs.start: return
        d=s.a[ys.start+Y:ys.stop+Y,xs.start+X:xs.stop+X]; m=m[ys,xs][...,None]; c=col[ys,xs]; da=d[...,3:]
        if under: m=m*(1-da); d[...,:3]=np.where(da+m>0,(d[...,:3]*da+c*m)/np.maximum(da+m,1e-5),0); d[...,3:]=da+m
        else: oa=m+da*(1-m); d[...,:3]=np.where(oa>0,(c*m+d[...,:3]*da*(1-m))/np.maximum(oa,1e-5),0); d[...,3:]=oa
    def out(s):
        a=s.a; H,W=a.shape[0]//SS,a.shape[1]//SS; p=a[:H*SS,:W*SS].copy(); p[...,:3]*=p[...,3:]; p=p.reshape(H,SS,W,SS,4).mean((1,3)); al=p[...,3:]; p[...,:3]=np.where(al>.003,p[...,:3]/np.maximum(al,.003),0); p[...,3:]*=255; return p
def grid(x0,y0,x1,y1): x=np.arange(int((x1-x0)*K)+1)/K+x0; y=np.arange(int((y1-y0)*K)+1)/K+y0; return np.meshgrid(x,y)
def leaf(S,x,y,ang,L,W=None,col=(78,150,52),bend=0,ink=.75,under=False,lit=1,rib=True,full=.42,soft=0):
    """grows from x,y towards ang (degrees, 0 is right, 90 is down)"""
    W=W or L*.36; col=np.array(col,float); r=np.radians(ang); c,s=np.cos(r),np.sin(r); m=L+4; X,Y=grid(x-m,y-m,x+m,y+m); u=(X-x)*c+(Y-y)*s; v=-(X-x)*s+(Y-y)*c; t=u/L; q=t.clip(0,1)
    B=bend*4*q*(1-q)*.5; v=v-B; p=np.where(q<full,np.sin(q/full*np.pi/2)**.85,np.cos((q-full)/(1-full)*np.pi/2)**1.05*(1-.12*((q-full)/(1-full)))); hw=W/2*p; d=hw-np.abs(v); mask=((t>0)&(t<1)&(d>0)).astype(np.float32)
    up=(v*c<0) if abs(c)>.25 else (v*np.sign(s)>0); k=(np.where(up,1.13,.86)*(1-soft)+soft*np.where(up,1.04,.95))*(.80+.30*q)*lit; g=(1+.10*np.where(up,1-np.abs(v)/np.maximum(hw,.1),0)); C=col[None,None]*(k*g)[...,None]; C[...,0]+=16*q*up; C[...,1]+=8*q*up
    ve=np.abs(((q*L-np.abs(v)*.85)/(L/5.2))%1-.5); C*=(1-.10*(1-soft)*np.clip((.09-ve)/.05,0,1)*(np.abs(v)<hw*.82)*(q<.9))[...,None]
    if rib: a=np.clip((ink*.62*(1-.75*q)-np.abs(v))/.18+.5,0,1)*(q<.9); C=C*(1-(.8-.35*soft)*a[...,None])+INK*(.8-.35*soft)*a[...,None]
    e=np.clip((ink-d)/.2+.5,0,1)*.88; C=C*(1-e[...,None])+INK*e[...,None]; S.put(x-m,y-m,C.astype(np.float32),mask,under)
def curve(p,n=240):
    p=np.array(p,float)
    if len(p)==3: t=np.linspace(0,1,n)[:,None]; return (1-t)**2*p[0]+2*t*(1-t)*p[1]+t*t*p[2]
    from scipy.interpolate import splprep,splev
    tck,_=splprep(p.T,s=0,k=min(3,len(p)-1)); return np.array(splev(np.linspace(0,1,n),tck)).T
def blade(S,path,w,col=(96,150,58),ink=.7,taper=.8,under=False,ribs=0,lit=1,line=INK,grad=.34,base=.75):
    c=curve(path); x0,y0=c.min(0)-w-2; x1,y1=c.max(0)+w+2; X,Y=grid(x0,y0,x1,y1); d,i=cKDTree(c).query(np.stack([X.ravel(),Y.ravel()],1)); d=d.reshape(X.shape); i=i.reshape(X.shape); t=i/(len(c)-1.); g=np.gradient(c,axis=0); g/=np.maximum(np.hypot(*g.T),1e-6)[:,None]
    side=(X-c[i,0])*-g[i,1]+(Y-c[i,1])*g[i,0]; hw=w/2*np.where(t<.18,base+(1-base)*t/.18,1)*np.clip(1-t,0,1)**taper+.02; m=((d<hw)&(hw>.17)&((i>0)|(d<hw*.9))).astype(np.float32)
    nx=-g[i,1]*np.sign(side+1e-9); ny=g[i,0]*np.sign(side+1e-9); up=np.clip(-ny*.8-nx*.35,-1,1); n=side/np.maximum(hw,.05); C=np.array(col,float)[None,None]*((1+.16*up*np.abs(n)**.5)*(1-grad/2+grad*t)*lit)[...,None]; C[...,0]+=14*t
    if ribs: C*=(1-.22*np.clip((.13-np.abs(n))/.1,0,1)*(t<.85))[...,None]
    if ink: e=np.clip((ink-(hw-d))/.2+.5,0,1)*.88; e=np.where(hw<ink*1.1,.8,e); C=C*(1-e[...,None])+np.array(line)*e[...,None]
    S.put(x0,y0,C.astype(np.float32),m,under)
def spray(S,x,y,n,L,a0,a1,col,W=.4,rng=None,under=False,lit=1):
    rng=rng or np.random.default_rng(int(x*7+y*13)); an=np.linspace(a0,a1,n); od=sorted(range(n),key=lambda k:-abs(k-(n-1)/2))
    for k in od: l=L*rng.uniform(.82,1.08); leaf(S,x,y,an[k]+rng.uniform(-5,5),l,l*W*rng.uniform(.9,1.1),np.array(col)*rng.uniform(.9,1.1),bend=rng.uniform(-2,2),under=under,lit=lit)
def frond(S,path,n,L,col=(62,134,76),w=1.8,ink=.6,sweep=56,lit=1):
    c=curve(path,400); g=np.gradient(c,axis=0); an=np.degrees(np.arctan2(g[:,1],g[:,0]))
    for k in range(n):
        t=.12+.80*k/(n-1.); i=int(t*399); l=L*np.interp(t,[0,.12,.34,.7,1],[.5,.62,1,.72,.34])
        for sg in (-1,1): leaf(S,*c[i],an[i]+sg*(sweep-20*t),l,l*.40,np.array(col)*(1.08 if sg<0 else .92),ink=ink,rib=False,lit=lit,full=.38)
    leaf(S,*c[372],an[380],L*.42,L*.17,col,ink=ink,rib=False,lit=lit); blade(S,path,w,np.array(col)*.55,ink=0,taper=.35)
def moss(S,x,y,w,h,seed=1,col=(128,146,58),cap=6,long=1.75):
    """a shaggy curtain of fine strands thrown over a branch whose top is at y; w wide, about h long, longest off the middle"""
    rng=np.random.default_rng(seed); n=int(w*1.05); u=np.linspace(-1,1,n); top=u[rng.integers(int(n*.3),int(n*.72))]; P=[]
    for q in u:
        e=(1-abs(q)**2.4*.62)*rng.uniform(.5,1.0); l=h*e*(1+(long-1)*np.exp(-((q-top)/.17)**2)); X=x+q*w/2; T=y+abs(q)**2.2*cap*.9+rng.uniform(-.5,.5); dx=(top-q)*w*.10*(l/h)+rng.uniform(-1.6,1.6); k=rng.uniform(-1.5,1.5)
        P.append((T,[(X-q*1.2,T+1.4),(X+k*.5,T+l*.30),(X+dx*.55-k,T+l*.64),(X+dx+k*.8,T+l)],rng.uniform(2.3,3.7),np.array(col)*rng.uniform(.74,1.16)+np.array((10,4,0))*rng.uniform(-1,1)))
    od=list(range(n)); rng.shuffle(od); L=np.array((40,50,18.))
    for T,p,ww,c in P: blade(S,p,ww+1.5,L,ink=0,taper=.62,base=1)
    for i in od: T,p,ww,c=P[i]; blade(S,p,ww,c,ink=.26,taper=.72,base=1,line=c*.52,grad=-.34)
    for i in od[:n//3]: T,p,ww,c=P[i]; blade(S,[(a+.3,b+.6) for a,b in p[:3]],ww*.5,np.array(col)*1.34,ink=0,taper=.7)
