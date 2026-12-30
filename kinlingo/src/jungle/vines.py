"""creepers drawn whole, in the manner of the painting: dark line, light on one side, shade on the other, pointed or tucked-away ends"""
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import CubicSpline
K=4 # drawn four times larger, then reduced
INK=np.array((27,42,20.)); 
def curve(p,n=420):
    p=np.array(p,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T)**.5)]; t=np.linspace(0,d[-1],n); return CubicSpline(d,p)(t)
def over(a,b):
    """a on b, both rgba 0..255"""
    x=a[...,3:]/255; y=b[...,3:]/255*(1-x); o=x+y; return np.dstack([(a[...,:3]*x+b[...,:3]*y)/np.maximum(o,1e-4),o[...,0]*255])
def vine(shape,path,w=3.4,w1=None,ends=(0,0),hue=0,line=.75):
    """shape: (H,W) at 2px a unit; path in units; w: thickness in units; ends: how far each end thins to a point, as a share of the length"""
    H,W=shape; c=curve(path); w1=w1 or w; t=np.linspace(0,1,len(c)); th=(w+(w1-w)*t)/2*(1+.07*np.sin(t*21)+.05*np.sin(t*47+1))
    for e,u in ((ends[0],t),(ends[1],1-t)):
        if e: th=th*np.clip(u/e,.0,1)**.6
    x0,y0=np.floor(c.min(0)-6).astype(int); x1,y1=np.ceil(c.max(0)+6).astype(int); S=2*K; h,wd=(y1-y0)*S,(x1-x0)*S
    g=np.ones((h,wd),bool); ii=np.full((h,wd),-1); q=np.round((np.stack([np.interp(np.linspace(0,1,9000),t,c[:,i]) for i in (0,1)],1)-[x0,y0])*S).astype(int); q=q.clip(0,[wd-1,h-1]); ii[q[:,1],q[:,0]]=np.arange(9000); g[q[:,1],q[:,0]]=False
    dist,idx=nd.distance_transform_edt(g,return_indices=True); k=ii[idx[0],idx[1]]; dist/=S; tt=k/8999.; tg=np.gradient(c,axis=0); tg/=np.hypot(*tg.T)[:,None]
    Y,X=np.mgrid[:h,:wd]; qx,qy=idx[1],idx[0]; nx,ny=-np.interp(tt,t,tg[:,1]),np.interp(tt,t,tg[:,0]); side=np.sign((X-qx)*nx+(Y-qy)*ny); T=np.interp(tt,t,th); n=np.clip(dist/np.maximum(T,.05),0,1.2)*side
    lit=n*np.clip(-(nx*.45+ny*.9)*3,-1,1) # + where the light falls: from above, a little from the left
    lo,mid,hi=[np.array(v,float)+np.array((hue*1.1,hue*.35,0)) for v in ((60,86,36),(110,142,52),(166,192,86))]
    u=np.clip((lit+1)/2,0,1)[...,None]; col=np.where(u<.5,lo+(mid-lo)*(u/.5),mid+(hi-mid)*((u-.5)/.5)); 
    fib=(np.sin(lit*9+np.interp(tt,t,np.sin(t*13))*2)*.5+.5)[...,None]; col=col*(1-.07*fib); line2=np.abs(lit-.42)<.09; col=np.where(line2[...,None],col*.35+np.array((194,214,118.))*.65,col); col=np.where((np.abs(lit+.38)<.07)[...,None],col*.72,col)
    lw=line*(.55+.45*np.clip(T/1.2,0,1)); body=dist<=T; ink=(dist<=T+lw)&(T>.02); col=np.where(body[...,None],col,INK)
    a=ink.astype(float); r=np.dstack([col*a[...,None],a*255]).reshape(h//K,K,wd//K,K,4).mean((1,3)); al=r[...,3:]/255; r[...,:3]=np.where(al>0,r[...,:3]/np.maximum(al,1e-4),0)
    o=np.zeros((H,W,4)); X0,Y0=2*x0,2*y0; sy=slice(max(0,-Y0),min(r.shape[0],H-Y0)); sx=slice(max(0,-X0),min(r.shape[1],W-X0)); o[sy.start+Y0:sy.stop+Y0,sx.start+X0:sx.stop+X0]=r[sy,sx]; return o,c
def leaf(shape,x,y,ang,L,wid=.37,hue=0,bend=.18):
    """a leaf with its stalk at x,y, pointing to ang (degrees, 0 to the right, 90 down)"""
    H,W=shape; S=2*K; R=int(L*1.3+4); im=Image.new('RGBA',(2*R*S,2*R*S)); d=ImageDraw.Draw(im); a=np.radians(ang); ca,sa=np.cos(a),np.sin(a)
    def P(u,v): v=v+bend*np.sin(u*np.pi)*.5; return ((R+(u*ca-v*sa)*L)*S,(R+(u*sa+v*ca)*L)*S)
    u=np.linspace(0,1,30); prof=wid*np.sin(np.pi*u**.72)**.9*(1-.25*u); st=.16; f=lambda v:st+(1-st)*v; up=[P(f(a_),-b_) for a_,b_ in zip(u,prof)]; dn=[P(f(a_),b_) for a_,b_ in zip(u,prof)]; mid=[P(f(a_),0) for a_ in u]
    ink=tuple(INK.astype(int))+(255,); g=lambda c:tuple(int(np.clip(c[i]+(hue*1.1,hue*.4,0)[i],0,255)) for i in range(3))+(255,)
    d.line([P(0,0),P(st+.05,0)],fill=ink,width=int(1.5*S)); d.line(up+dn[::-1]+up[:1],fill=ink,width=int(1.35*S),joint='curve')
    A,B=(g((146,176,70)),g((98,134,48))) ; 
    if ca*1-sa*.0<0: A,B=B,A
    d.polygon(up+mid[::-1],fill=A); d.polygon(dn+mid[::-1],fill=B); d.line(mid[1:-3],fill=g((60,90,36)),width=int(.45*S)); d.line([P(0,0),P(st+.05,0)],fill=g((110,142,52)),width=int(.7*S))
    for q in (.3,.48,.66): 
        for s_ in (-1,1): d.line([P(f(q),0),P(f(q+.13),s_*wid*.62*np.sin(np.pi*(q+.13)**.72))],fill=g((78,112,42)),width=int(.28*S))
    r=np.asarray(im).astype(float); al=r[...,3:]/255; pm=np.dstack([r[...,:3]*al,r[...,3]]).reshape(2*R*2,K,2*R*2,K,4).mean((1,3)); al=pm[...,3:]/255; pm[...,:3]=pm[...,:3]/np.maximum(al,1e-4)
    o=np.zeros((H,W,4)); fx,fy=2*x-2*R,2*y-2*R; X0,Y0=int(round(fx)),int(round(fy)); sy=slice(max(0,-Y0),min(pm.shape[0],H-Y0)); sx=slice(max(0,-X0),min(pm.shape[1],W-X0)); o[sy.start+Y0:sy.stop+Y0,sx.start+X0:sx.stop+X0]=pm[sy,sx]; return o
def lay(base,layer,behind=None,shade=.34):
    """puts a layer on the wood, with its shadow; where `behind` is set it passes behind the wood"""
    L=layer.copy(); 
    if behind is not None: L[...,3]*=1-behind*base[...,3]/255
    s=nd.gaussian_filter(np.roll(L[...,3],(3,2),(0,1)),1.6)/255*shade; b=base.copy(); b[...,:3]*=(1-s)[...,None]; return over(L,b)
