"""a limb painted along a curve: bark taken from the trunk, light from above, a dark line round it"""
import numpy as np
from scipy import ndimage as nd
from vines import curve,over,K
import cv2
def limb(shape,Ub,path,ws,src,sw,ink=.9,seed=3,root=0,end=0):
    """path in units; ws: thickness along it; src: the centre line of the strip of bark in the painting, sw: its half width"""
    H,W=shape; c=curve(path,600); t=np.linspace(0,1,len(c)); th=np.interp(t,np.linspace(0,1,len(ws)),ws)/2; rng=np.random.default_rng(seed)
    wob=lambda s:nd.gaussian_filter1d(rng.normal(0,1,len(c)),s)*np.sqrt(s)*1.2
    up=th*(1+.05*wob(16)); dn=th*(1+.06*wob(20))
    S=2*3; x0,y0=np.floor(c.min(0)-26).astype(int); x1,y1=np.ceil(c.max(0)+26).astype(int); h,w=(y1-y0)*S,(x1-x0)*S
    g=np.ones((h,w),bool); ii=np.full((h,w),-1); N=9000; q=np.round((np.stack([np.interp(np.linspace(0,1,N),t,c[:,i]) for i in (0,1)],1)-[x0,y0])*S).astype(int).clip(0,[w-1,h-1]); ii[q[:,1],q[:,0]]=np.arange(N); g[q[:,1],q[:,0]]=False
    dist,idx=nd.distance_transform_edt(g,return_indices=True); k=ii[idx[0],idx[1]]; dist/=S; tt=nd.gaussian_filter(k/(N-1.),2); tg=np.gradient(c,axis=0); tg/=np.hypot(*tg.T)[:,None]
    Y,X=np.mgrid[:h,:w]; nx,ny=-np.interp(tt,t,tg[:,1]),np.interp(tt,t,tg[:,0]); d=(X/S+x0-np.interp(tt,t,c[:,0]))*nx+(Y/S+y0-np.interp(tt,t,c[:,1]))*ny; T=np.where(d<0,np.interp(tt,t,up),np.interp(tt,t,dn)); n=d/np.maximum(T,.1)
    sc=curve(src,600); stg=np.gradient(sc,axis=0); stg/=np.hypot(*stg.T)[:,None]; m=n.clip(-1.1,1.1)*sw; sx=np.interp(tt,t,sc[:,0])-np.interp(tt,t,stg[:,1])*m; sy=np.interp(tt,t,sc[:,1])+np.interp(tt,t,stg[:,0])*m
    lum=Ub.mean(2); flat=Ub*(112/np.maximum(nd.gaussian_filter(lum,22),20))[...,None]; tex=cv2.remap(flat.astype(np.float32),(sx*2).astype(np.float32),(sy*2).astype(np.float32),cv2.INTER_LINEAR)
    base=np.array((132,97,58.)); tex=tex*.55+base*.45*(tex.mean(2)/112)[...,None]
    li=np.interp(n,[-1,-.72,-.3,.25,.7,1],[1.0,1.18,1.1,.88,.66,.54]); col=tex*li[...,None]*np.array([1,.985,.95]); lines=np.sin(n*7.5+np.interp(tt,t,wob(40))*1.5+tt*3); col=col*(1-.16*np.clip((lines-.86)/.14,0,1))[...,None]
    al=(X/S+x0-np.interp(tt,t,c[:,0]))*np.interp(tt,t,tg[:,0])+(Y/S+y0-np.interp(tt,t,c[:,1]))*np.interp(tt,t,tg[:,1]); on=(np.abs(d)<=T)&(np.hypot(np.where(np.abs(al)>.8,al,0),d)<=T+.5)   # both ends are round
    a=on.astype(float)*(np.clip((tt-.03)/root,0,1)**1.5 if root else 1)*(np.clip((1-tt)/end,0,1)**1.5 if end else 1); e=np.clip((np.abs(d)-(T-ink))/.5,0,1)*(1 if not end else np.clip((1-tt)/end,0,1)); col=col*(1-e[...,None])+np.array((38,24,14))*e[...,None]
    r=np.dstack([col.clip(0,255)*a[...,None],a*255]).reshape(h//3,3,w//3,3,4).mean((1,3)); al=r[...,3:]/255; r[...,:3]/=np.maximum(al,1e-4)
    o=np.zeros((H,W,4)); X0,Y0=2*x0,2*y0; ys=slice(max(0,-Y0),min(r.shape[0],H-Y0)); xs=slice(max(0,-X0),min(r.shape[1],W-X0)); o[ys.start+Y0:ys.stop+Y0,xs.start+X0:xs.stop+X0]=r[ys,xs]; return o
if __name__=='__main__':
    from PIL import Image
    U=np.asarray(Image.open('Ub.png').convert('RGB')).astype(np.float32); sh=U.shape[:2]; out=[]
    for src,sw in (([(340,650),(352,700),(368,770)],17),([(300,560),(296,600),(300,640)],20),([(318,655),(326,700),(338,770)],16),([(336,300),(330,350),(338,400)],20)):
        L=limb(sh,U,[(338,198),(356,168),(384,143),(422,128),(471,125)],[34,31,26,21,17],src,sw); T=np.asarray(Image.open('out/top.webp').convert('RGBA')).astype(np.float32); Z=np.zeros((*sh,4),np.float32); Z[2*84:2*84+len(T)]=T; Z=over(L,Z); b=np.zeros_like(Z); b[:]=(226,240,214,255); out.append(Image.fromarray(over(Z,b)[...,:3].clip(0,255).astype(np.uint8)).crop((400,140,1000,560)))
    W=Image.new('RGB',(1210,850)); [W.paste(x,((i%2)*610,(i//2)*430)) for i,x in enumerate(out)]; W.save('q.png')
