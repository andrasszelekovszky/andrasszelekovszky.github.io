import cv2,numpy as np,json
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
from vines import vine,leaf,lay,over
rng=np.random.default_rng(7)
def rd(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
import os; os.makedirs('fin',exist_ok=True)
def save(a,p,q=86): np.save('fin/'+os.path.basename(p)[:-5]+'.npy',a.clip(0,255).astype(np.float32)) # last.py draws the sheets of the app from these
U=rd('U.png'); Ub=rd('Ub.png'); H,W=U.shape[:2]
def matte(rgb,m,er=1.2):
    """soft edge, and the colours of the edge taken from inside, so no pale fringe"""
    b=m>127; inner=nd.binary_erosion(b,iterations=2); inner=inner if inner.sum()>50 else b; idx=nd.distance_transform_edt(~inner,return_distances=False,return_indices=True); c=rgb[idx[0],idx[1]]; a=nd.gaussian_filter(nd.binary_erosion(b,iterations=1).astype(np.float32),.8)*255
    return np.dstack([c,a])
# ---------- wood
m=cv2.imread('m_wood.png',0); hsv=cv2.cvtColor(Ub.astype(np.uint8),cv2.COLOR_RGB2HSV); m[(hsv[...,2]>180)&(hsv[...,1]<85)]=0
m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(m); m[l!=l[1200,660]]=0
# the fern stays: it grows at the foot from the start
fx,fy=json.load(open('cuts.json'))['fern']; f=cv2.imread('m_fern.png',0); m[fy:fy+f.shape[0],fx:fx+f.shape[1]]=np.maximum(m[fy:fy+f.shape[0],fx:fx+f.shape[1]],f)
T=matte(Ub,m)
m2=m.copy(); cv2.fillPoly(m2,[(np.array([(150,150),(284,150),(286,200),(283,222),(281,250),(282,268),(284,283),(230,290),(150,262)])*2).astype(np.int32)],0); cv2.fillPoly(m2,[(np.array([(349,190),(400,190),(400,236),(341.5,236),(345,220)])*2).astype(np.int32)],0); m2=cv2.medianBlur(m2,5); T2=matte(Ub,m2)
sh=(H,W); NB=[(150+x/6,580+y/6) for x,y in ((478,430),(484,520),(495,620),(520,710),(560,790),(615,855),(680,900),(750,915),(820,895),(890,850),(960,790),(1030,725),(1085,665),(1130,590),(1160,500),(1178,420),(1186,340),(1202,262))]
def band(y0,y1,x0,x1): z=np.zeros(sh,np.float32); z[int(2*y0):int(2*y1),int(2*x0):int(2*x1)]=1; return z
def dress(T,crown):
    # a loop over his left limb, its two ends round the limb
    v,c=vine(sh,[(170,650),(173,664),(180,679),(192,688),(205,686),(215,675),(222,661),(226,648),(225,639),(219,634)],3.1,2.7,ends=(0,.05)); T=lay(T,v,band(630,667,160,184))
    for i,an,L in ((120,118,12),(176,75,14),(238,40,12),(300,20,9)): T=lay(T,leaf(sh,*c[i],an,L))
    # where a creeper goes round the trunk: a tuft at the edge
    for x,y,l in ((366,517,((60,12),(5,10),(115,9))),)+(() if crown else ((288,268,((165,12),(205,10),(125,10))),))+((322,403,((175,10),(125,11))),):
        for an,L in l: T=lay(T,leaf(sh,x,y,an,L))
    return T
def big(T,path,cut=None):
    v,c=vine(sh,path,4.4,3.6,ends=(0,.04)); T=lay(T,v,band(*(cut or (600,672,222,246)))); 
    for i,an,L in ((112,165,13),(150,75,10),(196,118,16),(204,62,11),(268,84,15),(300,205,9),(338,62,13),(384,20,10)): T=lay(T,leaf(sh,*c[i],an,L))
    return T
from mend import mend,cut
T=mend(T,Ub=Ub); T2=mend(T2,Ub=Ub)
T=dress(T,True)
# his left bough goes on to where its leaves hang
from limb import limb
def longer(T):
    e=[limb(sh,Ub,[(172,651),(154,650),(136,645),(118,637),(96,626),(76,612)],[19,17,13,9.5,6.5,3],[(300,560),(296,600),(300,640)],14,root=r,seed=5) for r in (0,.3)]; on=np.clip(nd.gaussian_filter(nd.grey_erosion(T[...,3]/255,size=7),3),0,1); e[0][...,3]=e[0][...,3]*(1-on)+e[1][...,3]*on; T=lay(T,e[0],shade=.1).astype(np.float32); cut(T,[(214,630),(230,630),(230,640.6),(222,639.6),(214,637)]); return T   # where the loop goes round the bough it ends behind it
T=longer(T)
# the right arm of the crown: in the painting it stops short, here it goes on to carry its leaves
stub=np.zeros(sh,np.uint8); cv2.fillPoly(stub,[(np.array([(347,206),(353,193),(361,181),(369,170),(371,152),(377,116),(402,116),(402,206)])*2).astype(np.int32)],255); T[...,3]*=1-cv2.GaussianBlur(stub,(3,3),0)/255.
def grow(T,path,ws,src,sw,root=.16,shade=.2,seed=3):
    e=[limb(sh,Ub,path,ws,src,sw,root=r,seed=seed) for r in (0,root)]; on=np.clip(nd.gaussian_filter(nd.grey_erosion(T[...,3]/255,size=13),4),0,1); e[0][...,3]=e[0][...,3]*(1-on)+e[1][...,3]*on; return lay(T,e[0],shade=shade).astype(np.float32)
B1=[(300,560),(296,600),(300,640)]
for q,w in (([(452,143),(470,124),(496,108),(512,92)],[11,8,5,2.6]),([(508,151),(530,137),(556,130),(574,116)],[10,7,4.5,2.6]),([(486,147),(506,160),(526,170)],[7,4,2.6])): T=grow(T,q,w,B1,14,.02,.1)
T=grow(T,[(321,228),(343,186),(377,153),(422,139),(466,144),(510,150),(552,145),(580,131),(600,113)],[37,35,28,21.5,18.5,15,11,7.5,3],B1,20)
for q,w in (([(178,189),(156,172),(140,150)],[9,6,2.6]),([(138,194),(118,204),(98,206)],[7,4.5,2.6])): T=grow(T,q,w,B1,14,.02,.1)
T=grow(T,[(244,199),(208,191.5),(172,189),(138,194),(104,190),(82,178),(68,162)],[20,17,15,12,9,6.5,3],[(318,655),(326,700),(338,770)],15,.12,seed=9)
# the thin creeper on the left bough: over it, down in a loop and round the trunk, drawn in one line, its end behind the bough
LP=[(233.2,210.5),(237,202.6),(242,195.4),(248.6,189),(256.6,186.6),(262.6,191),(264,203),(263,220),(262.2,238),(263.6,253),(269,264.6),(278,271.6),(289,272.4),(299,268.6),(304.6,266.4)]
cut(T,[(244,210.4),(251,212.2),(259.6,221),(265.6,228.4),(270,232),(276,244),(279.5,256),(281.4,266),(281.6,275),(272,276),(256,266),(247,252),(244,230)]); wood_=nd.gaussian_filter((T[...,3]>127).astype(np.float32),.6)
v,_=vine(sh,[(249.4,207),(248.4,222),(249.6,236),(253.6,248),(260.6,258.6),(269,265.4)],3,3.2); T=lay(T,v,np.ones(sh,np.float32),shade=0)
v,_=vine(sh,LP,4.3,3.9); off=np.zeros(sh,np.float32); off[:,:2*241]=1; v[...,3]*=1-off*(1-wood_); T=lay(T,v,shade=.22)
for x,y,an,L in ((250.4,240,160,11),(263,243,20,12),(272.6,268.6,98,13),(249,221,196,10)): T=lay(T,leaf(sh,x,y,an,L))
T2=longer(dress(T2,False)); Tn=big(T,NB); Tn2=big(T2,NB)
fade=np.ones(H,np.float32); fade[2*960:2*1006]=np.linspace(1,0,2*46); fade[2*1006:]=0; T0=Tn2.copy(); T0[...,3]*=fade[:,None]
Y0=200
# ---------- a section that joins to itself: rows 200..690, the trunk as wide below as above
P=490; ov=22
def span(y):
    r=m[2*y-2:2*y+3].max(0)>127; cx=2*(312 if y<260 else 342); 
    a=cx
    while r[a-1]: a-=1
    b=cx
    while r[b+1]: b+=1
    return a/2,b/2
(a0,b0),(a1,b1)=(286,350),(263,370); print('trunk at top',a0,b0,'at foot',a1,b1); c0,h0,c1,h1=(a0+b0)/2,(b0-a0)/2,(a1+b1)/2,(b1-a1)/2
def section(v0,v1):
    v=np.arange(v0*2,v1*2)/2; t=v/P; src=Y0+v; c=np.interp(src,[200,260,330,400,470,540,610,690],[c0,325,337,350,330,306,310,c1]); C=c-(c1-c0)*t; s=1+(h0/h1-1)*t; h=np.interp(src,[200,690],[h0,h1])*1.05
    X=np.arange(W)/2; o=np.zeros((len(v),W,2),np.float32)
    for i in range(len(v)):
        d=X-C[i]; ad=np.abs(d); Hh=h[i]*s[i]; edge=h[i]-Hh; far=np.clip(1-(ad-Hh)/190,0,1); k=far*far*(3-2*far); sd=np.where(ad<Hh,ad/s[i],ad+edge*k); back=(c[i]-C[i])*np.where(ad<Hh,1,k); o[i,:,0]=(X+back-d+np.sign(d)*sd)*2; o[i,:,1]=src[i]*2
    pre=T2.copy(); pre[...,:3]*=pre[...,3:]/255; r=cv2.remap(pre,o[...,0],o[...,1],cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_CONSTANT); A=r[...,3:].clip(0,255); rgb=np.where(A>1,r[...,:3]*255/np.maximum(A,1),0); return np.dstack([rgb,A])
S=section(0,P+ov) # its last rows run on under the next one's first
np.save('S.npy',S)
R=S[:2*P].copy()
def blend(tail,top):
    '''the foot of the piece above into the head of this one; what stands out beside the trunk tapers off'''
    w=np.linspace(1,0,2*ov)[:,None,None]; t=tail.copy(); dist=nd.distance_transform_edt(top[...,3]<128); r=np.linspace(9,0,2*ov)[:,None]; t[...,3]*=np.clip(r-dist+1,0,1); u=np.maximum(t[...,3],top[...,3]); a=t[...,3:]*w/255; b=top[...,3:]*(1-w)/255; tot=np.maximum(a+b,1e-4); return np.dstack([(t[...,:3]*a+top[...,:3]*b)/tot,u])
R[:2*ov]=blend(S[2*P:2*(P+ov)],S[:2*ov])
# the great creeper lies across the joint: what comes under it is drawn at the head of the next piece
SB=[(249,644),(251,668),(257,690),(267,708),(281,720),(296,723),(310,715),(322,701),(331,684),(337,664),(341,644),(343,624)]
below=section(P,P+52); below[:,2*252:]=0 # the end of the small loop, beside the trunk
def foot(A):
    '''the end of a piece, with the first half of the creeper'''
    Z=np.zeros((H,W,4)); Z[2*Y0:2*Y0+len(A)]=A; return big(Z,SB,(600,690,222,262))[2*Y0:2*Y0+len(A)]
def head(A):
    '''the start of a piece, with what comes down from the one above'''
    A=A.copy(); A[:len(below)]=over(below,A[:len(below)]); Z=np.zeros((H,W,4)); y=2*(Y0+P); Z[y:y+400]=A[:400]; A[:400]=big(Z,SB,(0,1,0,1))[y:y+400]; return A
R=head(foot(R))
save(R,'out/section.webp')
w=np.linspace(1,0,2*ov)[:,None,None]; T0[2*Y0:2*(Y0+ov)]=blend(S[2*P:2*(P+ov)],T0[2*Y0:2*(Y0+ov)]); q=head(T0[2*Y0:2*Y0+980]); T0[2*Y0:2*Y0+980]=q; save(T0[2*Y0:2*1010],'out/trunk.webp')
# ---------- the top of the tree, limbs and all, in one piece with the section under it
CR=116
keep=T2; T2=T; low=foot(section(0,P)); T2=keep; up_=T[2*(Y0-CR):2*Y0].copy(); up_[:44,:,3]*=np.linspace(0,1,44)[:,None]
save(np.vstack([up_,low]),'out/top.webp')
low=T0[2*Y0:].copy(); n0=Tn[2*Y0:2*1010].copy(); n0[...,3]*=fade[2*Y0:2*1010,None]; save(np.vstack([up_,n0]),'out/small.webp')
# ---------- the ground
B=rd('board.png'); g=U.copy(); al=np.zeros((H,W),np.float32); yy=np.arange(H)/2; al[:]=np.clip((yy-800)/150,0,1)[:,None]; xx=np.abs(np.arange(W)/2-336)/336; al=np.maximum(al,np.clip((yy[:,None]-640-150*(1-xx[None])**.7)/120,0,1)); al=al*al*(3-2*al)
# in the fade the trunk is drawn by its own sheet: here only what is around it
save(np.dstack([g,al*255])[2*640:],'out/ground.webp',84)
# ---------- the forest behind: far trunks, leaves of light, rays; joins to itself top to bottom
TH=980; k=2; I=np.zeros((TH,672,3),np.float32); I[:]=(214,234,212); X=np.arange(672); Y=np.arange(TH)
glow=np.exp(-((X-330)/190.)**2)[None,:,None]; I+=glow*np.array([16,10,2]); 
wave=(np.sin(Y/TH*2*np.pi)*.5+.5)[:,None,None]; I+=wave*np.array([6,3,-6])
def trunks(col,op,items,blur):
    global I
    L=Image.new('L',(672*2,TH*2)); d=ImageDraw.Draw(L)
    for x,w,amp,ph,lean in items:
        l=[];r=[]
        for y in range(0,TH*2+8,8):
            u=y/(TH*2)*2*np.pi; cx=x+amp*np.sin(u+ph)+lean*np.sin(2*u+ph*2); ww=w*(1+.12*np.sin(u*2+x)); l.append(((cx-ww/2)*2,y)); r.append(((cx+ww/2)*2,y))
        d.polygon(l+r[::-1],fill=255)
    a=np.asarray(L.resize((672,TH),3).filter(ImageFilter.GaussianBlur(blur))).astype(np.float32)[...,None]/255*op; I=I*(1-a)+np.array(col,np.float32)*a
trunks((184,214,198),.55,[(70,26,8,.3,3),(150,16,6,2,2),(238,12,5,4,2),(452,14,6,1,2),(540,22,8,3,3),(618,15,5,5,2)],2.2)
trunks((150,190,172),.5,[(22,34,7,1.2,3),(108,18,9,3.4,3),(590,30,9,.6,4),(660,30,6,2.2,3)],1.2)
def leaves(col,op,blobs,blur):
    global I
    L=Image.new('L',(672*2,TH*2)); d=ImageDraw.Draw(L)
    for cx,cy,rx,ry in blobs:
        for _ in range(int(rx*ry/26)):
            a=rng.uniform(0,2*np.pi); q=np.sqrt(rng.uniform(0,1)); x=cx+np.cos(a)*q*rx; y=cy+np.sin(a)*q*ry; s=rng.uniform(5,10); an=rng.uniform(-.9,.9)+(0 if x>cx else np.pi)+.5*np.sign(x-cx)
            for dy in (-TH,0,TH):
                p=[]
                for t in np.linspace(0,1,7): p.append((x+np.cos(an)*t*s*2-np.sin(an)*np.sin(t*np.pi)*s*.45,y+dy+np.sin(an)*t*s*2+np.cos(an)*np.sin(t*np.pi)*s*.45))
                for t in np.linspace(1,0,7): p.append((x+np.cos(an)*t*s*2+np.sin(an)*np.sin(t*np.pi)*s*.45,y+dy+np.sin(an)*t*s*2-np.cos(an)*np.sin(t*np.pi)*s*.45))
                d.polygon([(u*2,v*2) for u,v in p],fill=255)
            for dy in (-TH,0,TH): d.ellipse(((x-s*.7)*2,(y+dy-s*.5)*2,(x+s*.7)*2,(y+dy+s*.5)*2),fill=255)
    a=np.asarray(L.resize((672,TH),3).filter(ImageFilter.GaussianBlur(blur))).astype(np.float32)[...,None]/255*op; I=I*(1-a)+np.array(col,np.float32)*a
leaves((178,211,184),.6,[(60,120,95,44),(610,300,100,46),(80,520,90,40),(600,720,105,48),(40,880,80,36)],1.6)
leaves((140,186,156),.5,[(5,200,60,34),(668,130,58,34),(672,470,62,36),(0,640,60,34),(668,860,54,32)],.9)
rays=Image.new('L',(672,TH)); d=ImageDraw.Draw(rays)
for x,w in ((120,26),(205,44),(330,30),(430,52)):
    for dy in (-TH,0): d.polygon([(x-90,dy+60),(x-90+w*.5,dy+60),(x+170+w*1.6,dy+TH*.72),(x+170,dy+TH*.72)],fill=150)
ra=np.asarray(rays.filter(ImageFilter.GaussianBlur(11))).astype(np.float32)/255; env=np.sin(np.clip((Y-60)/(TH*.66),0,1)*np.pi)[:,None]; I+= (ra*env)[...,None]*np.array([40,34,14])
I+=rng.normal(0,1.1,(TH,672,1)); save(I,'out/mist.webp',80); np.save('I.npy',I)
# ---------- the board
b=cv2.imread('board.png'); x0,y0,x1,y1=258,1148,416,1222; q=cv2.resize(b[y0:y1,x0:x1],None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC); g=np.full(q.shape[:2],cv2.GC_BGD,np.uint8); poly=np.array([(266,1160),(270,1156),(404,1154),(408,1158),(407,1168),(409,1176),(406,1186),(408,1192),(405,1212),(372,1213),(268,1212),(265,1194),(268,1184),(265,1174)]); mm=np.zeros(q.shape[:2],np.uint8); cv2.fillPoly(mm,[((poly-[x0,y0])*3).astype(np.int32)],255)
save(matte(cv2.cvtColor(q,cv2.COLOR_BGR2RGB).astype(np.float32),mm),'out/board.webp',88)

# ---------- the plants, each with the point it grows from
A={'clumpA':(190,632),'clumpB':(206,346),'clumpC':(516,566),'orchid':(96,632),'mossA':(158,636),'mossB':(238,354),'star':(262,548),'bromPink':(287,366),'bromRed':(410,424),'mossC':(472,412),'airB':(549,424),'coral':(594,416),'pine':(380,752),'leavesA':(486,608),'leavesB':(526,606),'airA':(226,636),'leaf':(527,605)}
cuts=json.load(open('cuts.json')); meta={}
hs=cv2.cvtColor(U.astype(np.uint8),cv2.COLOR_RGB2HSV)
def poly_cut(p,cond):
    q=np.array(p); a0,b0=q.min(0)-4; a1,b1=q.max(0)+4; z=np.zeros((2*(b1-b0),2*(a1-a0)),np.uint8); cv2.fillPoly(z,[((q-[a0,b0])*2).astype(np.int32)],255); c=hs[2*b0:2*b1,2*a0:2*a1]; z[~cond(c)]=0; z=cv2.morphologyEx(z,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(z); 
    for i in range(1,n):
        if st[i,4]<60: z[l==i]=0
    return int(2*a0),int(2*b0),z
green=lambda c:((c[...,0]>24)&(c[...,0]<75)&(c[...,1]>95)&(c[...,2]<225))|(c[...,2]<62)
more={'airA':poly_cut([(199,630),(206,618),(214,612),(222,606),(230,606),(240,612),(247,620),(249,640),(247,662),(241,662),(236,646),(230,642),(222,642),(212,652),(205,664),(200,660)],green),'leaf':poly_cut([(524,603),(532,602),(546,622),(544,626),(530,619)],green)}
for k,(ax,ay) in A.items():
    if k in more: x,y,mm=more[k]
    else: x,y=cuts[k]; mm=cv2.imread(f'm_{k}.png',0)
    ys,xs=np.nonzero(mm); y0,y1,x0,x1=max(0,ys.min()-3),ys.max()+4,max(0,xs.min()-3),xs.max()+4; mm=mm[y0:y1,x0:x1]; X,Y_=x+x0,y+y0; pad=cv2.copyMakeBorder(mm,4,4,4,4,cv2.BORDER_CONSTANT); src=U[max(0,Y_-4):Y_-4+pad.shape[0],max(0,X-4):X-4+pad.shape[1]]
    if src.shape[:2]!=pad.shape: src=cv2.copyMakeBorder(U[Y_:Y_+mm.shape[0],X:X+mm.shape[1]],4,4,4,4,cv2.BORDER_REPLICATE)
    o=matte(src,pad)
    if k=='clumpB':
        h=cv2.cvtColor(o[...,:3].clip(0,255).astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.float32); h[...,1]*=1.12; h[...,2]=h[...,2]**1.06/1.38; o[...,:3]=cv2.cvtColor(h.clip(0,255).astype(np.uint8),cv2.COLOR_HSV2RGB)
    save(o,f'out/{k}.webp',84); X0,Y0_=(X-4)/2,(Y_-4)/2; w,h_=pad.shape[1]/2,pad.shape[0]/2; meta[k]=[round(X0,1),round(Y0_,1),round(w,1),round(h_,1),round((ax-X0)/w,3),round((ay-Y0_)/h_,3)]
# a bough to lengthen the limbs of the crown: the right one of the painting, from its first third on
x0,y0,x1,y1=432,362,648,480; bo=T2[2*y0:2*y1,2*x0:2*x1].copy(); bo[...,3]*=np.clip(np.arange(bo.shape[1])/10,0,1)[None]; save(bo,'out/bough.webp',86); meta['bough']=[x0,y0,x1-x0,y1-y0,round((436-x0)/(x1-x0),3),round((428-y0)/(y1-y0),3)]
json.dump(meta,open('out/meta.json','w')); print(json.dumps(meta))
S2=Image.new('RGB',(1100,420),(214,234,212)); x=y=h=0
for k in A:
    c=Image.open(f'out/{k}.webp').convert('RGBA'); 
    if x+c.width>1100: x=0;y+=h+4;h=0
    S2.paste(c,(x,y),c); x+=c.width+6; h=max(h,c.height)
S2.save('sheet2.png')
