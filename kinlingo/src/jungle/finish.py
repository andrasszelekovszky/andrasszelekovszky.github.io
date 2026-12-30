"""The last pass over every sheet of the tree: mistakes of the cut repaired, contours made smooth, an ink line round them, and drawn again at a higher resolution (wood 3, plants 4 pixels to the unit)."""
import numpy as np, cv2, sys, os
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import up
_M=None
def esr(rgb,need=None):
    """rgb float HxWx3 -> 4 times as large, lines drawn crisp"""
    global _M
    if _M is None: _M=up.load('esr_anime.pth')
    H,W=rgb.shape[:2]; im=rgb.clip(0,255).round().astype(np.uint8); o=cv2.resize(im,(W*4,H*4),interpolation=cv2.INTER_CUBIC); T,p=224,16
    for y in range(0,H,T):
        for x in range(0,W,T):
            if need is not None and not need[y:y+T,x:x+T].any(): continue
            y0,x0,y1,x1=max(0,y-p),max(0,x-p),min(H,y+T+p),min(W,x+T+p); r=np.asarray(up.run(_M,Image.fromarray(im[y0:y1,x0:x1]),tile=999)); h,w=min(H,y+T)-y,min(W,x+T)-x
            o[y*4:(y+h)*4,x*4:(x+w)*4]=r[(y-y0)*4:(y-y0+h)*4,(x-x0)*4:(x-x0+w)*4]
    return o.astype(np.float32)
def grow(rgb,ok):
    i=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); return rgb[i[0],i[1]]
hsv=lambda c:cv2.cvtColor(c.clip(0,255).round().astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.float32)
def finish(A,scale,step=400,pad=80,**kw):
    """in strips, so that it fits in memory"""
    H=len(A); o=[]
    for y in range(0,H,step):
        a,b=max(0,y-pad),min(H,y+step+pad); e=min(H,y+step); z=scale/2; P=_finish(A[a:b],scale,**kw); o.append(P[int(round((y-a)*z)):int(round((e-a)*z))].copy()); del P
    return np.vstack(o)
def _finish(A,scale,ink=1.1,smooth=(1.9,.8),wood=True,inkc=((40,25,15),(20,44,20)),dark=.86,need=None):
    """A: HxWx4 at 2 pixels to the unit; scale: pixels to the unit of the result; ink: width of the line in units; smooth: how far wood and leaves are evened out"""
    a=A[...,3]/255; rgb=A[...,:3].astype(np.float32); on=a>.5; ok=nd.binary_erosion(on,iterations=2); ok=ok if ok.sum()>20 else on; h=hsv(rgb)
    if wood:   # what is left of the old background along the edge: grey or nearly white
        near=nd.distance_transform_edt(on)<20; gr=near&(h[...,1]<80)&(h[...,2]>55)&(h[...,2]<165); w=nd.gaussian_filter(nd.binary_opening(gr,iterations=1).astype(np.float32),1.2)[...,None]; rgb=rgb*(1-w)+rgb.mean(2,keepdims=True)*np.array((1.2,.90,.64),np.float32)*.86*w; bark=(h[...,0]>6)&(h[...,0]<25)&(h[...,1]>78); bad=near&~bark&(((h[...,2]>196)&(h[...,1]<150))|((h[...,2]>228)&(h[...,1]<190))); bad=nd.binary_dilation(nd.binary_opening(bad,iterations=1),iterations=2); ok=ok&~bad
    c=grow(rgb,ok); m=nd.gaussian_filter((~ok).astype(np.float32),1.2)[...,None]; s=np.dstack([nd.gaussian_filter(c[...,i],1.6) for i in range(3)]); c=np.where(ok[...,None],rgb,c*.55+s*.45)
    k=4; big=esr(c,nd.binary_dilation(on,iterations=8) if need is None else need); H,W=a.shape
    g=((hsv(c)[...,0]>27)&(hsv(c)[...,0]<92)&(hsv(c)[...,1]>70)&on).astype(np.float32); g=nd.gaussian_filter(g,2.5); g=np.clip((g-.25)/.4,0,1)
    A4=cv2.resize(a.astype(np.float32),(W*k,H*k),interpolation=cv2.INTER_CUBIC); G4=cv2.resize(g,(W*k,H*k),interpolation=cv2.INTER_LINEAR)
    w=nd.gaussian_filter(A4,smooth[0]*k/1.); l=nd.gaussian_filter(A4,smooth[1]*k/1.); S=w*(1-G4)+l*G4
    inside=S>.5; d=nd.distance_transform_edt(inside)-nd.distance_transform_edt(~inside); d=nd.gaussian_filter(d,1.2)
    px=2*k; al=np.clip(d/2+.5,0,1); wi=ink*px*(1-.45*G4); e=np.clip((wi-d)/3+.5,0,1)*dark
    I=np.array(inkc[0],np.float32)*(1-G4[...,None])+np.array(inkc[1],np.float32)*G4[...,None]; big=big*(1-e[...,None])+I*e[...,None]
    soft=cv2.resize(nd.gaussian_filter(a,.1).astype(np.float32),(W*k,H*k),interpolation=cv2.INTER_LINEAR)
    P=np.dstack([big*al[...,None],al*255]); n=(int(round(W*scale/2)),int(round(H*scale/2))); P=cv2.resize(P,n,interpolation=cv2.INTER_AREA); x=P[...,3:]/255; P[...,:3]=np.where(x>.004,P[...,:3]/np.maximum(x,.004),0); return P
def flat(P,bg=(226,240,214)): al=P[...,3:]/255; return Image.fromarray((P[...,:3]*al+np.array(bg)*(1-al)).clip(0,255).astype(np.uint8))
def save(P,f,q=88): Image.fromarray(P.clip(0,255).round().astype(np.uint8)).save(f,quality=q,method=6,alpha_quality=95)
