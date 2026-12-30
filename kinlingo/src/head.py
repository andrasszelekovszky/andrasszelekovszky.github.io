# Cuts Kin's head free of his body so that it can turn, aim and open its mouth.
# Runs the tracing (gen.py), splits the picture along the neck and the lips, gives every point of the
# head a depth, and writes the torso art (art.txt) and the head as points (head.json) for js/kinhead.js.
exec(open('gen.py').read())
import cv2, numpy as np, json
def poly(pts,shape=body.shape):
    m=np.zeros(shape,np.uint8); cv2.fillPoly(m,[np.array(pts,np.int32)],255); return m
# neck seam, from the back of the casque down to the throat
SEAM=[(410,225),(407,268),(400,295),(396,320),(396,342),(402,360),(406,385),(404,405),(395,425),(386,442),(388,455),(386,470),(381,485),(373,500),(362,514),(348,527),(338,541),(334,562)]
HEADM=(poly([(90,200)]+SEAM+[(90,562)])>0)&(body>0)
LIP=[(120,449),(136,452),(160,459),(200,466),(250,470),(300,465),(322,452),(333,444)]
low=poly([(90,449)]+LIP+[(362,446),(392,450),(420,450),(420,580),(90,580)])>0
Um=(HEADM&~low).astype(np.uint8)*255; Jm=(HEADM&low).astype(np.uint8)*255
Hm=HEADM.astype(np.uint8)*255
def biggest(m):
    n,c,st_,_=cv2.connectedComponentsWithStats(m); return (c==1+np.argmax(st_[1:,4])).astype(np.uint8)*255
Um,Jm=biggest(Um),biggest(Jm)
# behind the corner of the mouth the two halves are one skin: the lower one runs a little under the upper
_yy,_xx=np.mgrid[0:1024,0:1024]
Jm=Jm|(((cv2.dilate(Jm,np.ones((13,3),np.uint8))>0)&HEADM&(_xx>338)).astype(np.uint8)*255)
# ---- depth: half the width of the head at each point
ext=Hm.copy(); ext=ext|(poly([(330,344),(396,344),(560,344),(560,551),(330,551)])&~cv2.bitwise_and(poly([(330,344),(330,551),(331,551),(331,344)]),0))
ext=((cv2.GaussianBlur(ext,(0,0),7)>127)*255).astype(np.uint8)
D=cv2.GaussianBlur(cv2.distanceTransform(ext,cv2.DIST_L2,5),(0,0),3)
WX=[125,140,165,200,240,280,320,360,420]; WY=[14,26,38,48,57,64,69,72,74]
RX=[125,170,230,300,420]; RY=[30,46,66,84,92]
def Z(x,y):
    xi,yi=int(np.clip(round(x),0,1023)),int(np.clip(round(y),0,1023))
    r=np.interp(x,RX,RY); u=min(1,D[yi,xi]/r); thin=np.interp(y,[235,300,345,375],[.22,.36,.62,1]) if x>225 else 1
    if 200<x<=225: pass
    return np.interp(x,WX,WY)*(1-(1-u)**2.3)**.55*thin
def rings(m,eps,ma,k=3):
    if k: m=((cv2.GaussianBlur(m,(k,k),0)>127)*255).astype(np.uint8)
    cs,_=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); out=[]
    for c in cs:
        if cv2.contourArea(c)<ma: continue
        a=cv2.approxPolyDP(c,eps,True)[:,0,:]
        if len(a)>=3: out.append([(int(x),int(y)) for x,y in a])
    return out
def pack(ring): return [v for x,y in ring for v in (*T(x,y),round(Z(x,y)*s*10))]
lab2=labm.copy(); lab2[(xx-272)**2+(yy-392)**2<56**2]=0
# the contour he already has, kept apart: it is only right in profile
dist=cv2.distanceTransform(cv2.copyMakeBorder(body,1,1,1,1,cv2.BORDER_CONSTANT),cv2.DIST_L2,5)[1:-1,1:-1]
dark=np.isin(lab2,[2,7])&HEADM; contour=(dark&(dist<11))|(HEADM&(dist<3.4)&(dist>0))
def lay(sel,reg,eps=1.4,ma=45,k=3): return [pack(r) for r in rings((sel&(reg>0)).astype(np.uint8)*255,eps,ma,k)]
H={'layers':[]}
for reg,rm in (('J',Jm),('U',Um)):
    for name,sel,eps,ma in (('shade',np.isin(lab2,[4]),1.7,90),('bellysh',np.isin(lab2,[5]),1.7,90),('cream',np.isin(lab2,[3]),1.4,50),('light',np.isin(lab2,[6]),1.4,50),('yellow',np.isin(lab2,[8]),1.4,45),('orange',np.isin(lab2,[1]),1.4,45),('dark',dark&~contour,1.2,20),('contour',contour,1.2,40)):
        r=lay(sel,rm,eps,ma)
        if r: H['layers'].append([reg,name,r])
H['U']=[pack(rings(Um,1.2,400,5)[0])]; H['J']=[pack(rings(Jm,1.2,400,5)[0])]
# silhouette without the neck, for the outline; and the neck line itself
def openline(m,neck):
    r=rings(m,1.2,400,5)[0]; seam=np.array(SEAM,float)
    def near(p):
        d=1e9
        for a,b in zip(seam,seam[1:]):
            ab=b-a; t=np.clip(((p-a)@ab)/(ab@ab),0,1); d=min(d,np.hypot(*(p-a-ab*t)))
        return d<5 and p[1]>338
    lipd=lambda p: abs(np.interp(p[0],[q[0] for q in LIP]+[362,392],[q[1] for q in LIP]+[446,450])-p[1])<5 and p[0]>140
    f=[(near(np.array(p,float)) if neck else (not near(np.array(p,float)) and not lipd(p))) for p in r]
    n=len(r)
    if all(f): return [r]
    st0=next(i for i in range(n) if f[i] and not f[i-1]); runs=[];cur=[]
    for i in range(n):
        q=(st0+i)%n
        if f[q]: cur.append(r[q])
        elif cur: runs.append(cur);cur=[]
    if cur: runs.append(cur)
    return [q for q in runs if len(q)>1]
H['Usil']=[pack(q) for q in openline(Um,False)]; H['Jsil']=[pack(q) for q in openline(Jm,False)]
H['Uneck']=[pack(q) for q in openline(Um,True)]; H['Jneck']=[pack(q) for q in openline(Jm,True)]
lipc=[(131,452),(138,455),(160,460),(200,467),(250,471),(300,466),(318,456),(328,444)]
H['lip']=pack(lipc); H['lip'][2]=0
# throat scales, as closed rings of points
crest=[]
for i,x0 in enumerate(np.linspace(232,322,6)):
    w=16; h=20+2*np.sin(i*1.9)-(5 if i==0 else 0)-(3 if i==5 else 0)
    crest.append([v for px,py in ((x0-w/2,jy(x0-w/2)-6),(x0-w/2+1,jy(x0)+h*.45),(x0-1,jy(x0)+h*.93),(x0+4,jy(x0)+h*.93),(x0+w/2+1,jy(x0)+h*.45),(x0+w/2,jy(x0+w/2)-6)) for v in (*T(px,py),0)])
H['crest']=crest
# the far cheek, as rows of points across it: from any angle its edge is where each row reaches furthest
def row(y,reg,xs=None):
    c=np.where(reg[int(y)]>0)[0]; x0=c[0]; pts=[]
    for u in (0,.03,.08,.15,.24,.35,.48,.62,.8,1): x=x0+(max(x0+30,392)-x0)*u; pts.append((x,y))
    return pts
liprow=[(131,452),(138,455),(150,457),(165,460),(182,463),(200,467),(225,469),(250,471),(275,469),(300,466),(328,444)]
H['farU']=[pack(row(y,Um)) for y in (233,240,250,262,276,291,307,322,336,350,365,380,395,410,424,437,447)]+[pack(liprow)]
H['farJ']=[pack(liprow)]+[pack(row(y,Jm)) for y in (476,486,497,508,519,529,538,545,549)]
H['farJ'][0][2]=0; H['farU'][-1][2]=0
json.dump(H,open('head.json','w'),separators=(',',':'))
print('head',len(json.dumps(H,separators=(',',':'))),'points',sum(len(r)//3 for l in H['layers'] for r in l[2]))
# ---- the torso, with a stump of neck under the head
stump=(poly([(352,352),(372,330),(396,336),(410,350),(410,450),(392,500),(360,545),(344,556),(338,540),(340,470)])>0)
tb=((body>0)&~HEADM)|stump|((cv2.dilate(Hm,np.ones((3,3),np.uint8))>0)&(body>0)&~HEADM)
tb=(tb*255).astype(np.uint8); tb=biggest(tb)
labT=labm.copy(); labT[stump&HEADM]=4
ins=tb>0; labm=labT
L2={}
L2['body']=paths(tb,1.3,500); L2['shade']=layer([4],5,1.8,140); L2['light']=layer([6],3,1.5,70); L2['yellow']=layer([8],3,1.5,60); L2['orange']=layer([1],3,1.5,60)
L2['bellysh']=layer([5],5,1.8,120); L2['cream']=layer([3],3,1.5,70); L2['outline']=layer([2,7],3,1.3,35)
L2['bars']='';sh=''
for d in _re.findall(r'M[^M]*z',L2['shade']):
    mx,my,ar=_mid(d); on=_back.contains_point((mx,my)) and not (abs(mx-895)<70 and abs(my-930)<70)
    if on: L2['bars']+=d
    else: sh+=d
L2['shade']=sh
tor=''.join(f'<path d="{L2[k]}" {st(c)}/>' for k,c in parts)+f'<path d="{L2["body"]}" fill="none" stroke-width="8" style="stroke:{ol}"/>'
art=f'<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute"><defs><symbol id="kinVeilBranch" viewBox="0 0 1200 1200">{branchS}</symbol><symbol id="kinVeilBody" viewBox="0 0 1200 1200">{tor}</symbol><symbol id="kinVeilTwig" viewBox="0 0 1200 1200">{twig()}</symbol><symbol id="kinVeilLeafL" viewBox="0 0 1200 1200">{leavesL()}</symbol><symbol id="kinVeilLeafR" viewBox="0 0 1200 1200">{leavesR()}</symbol></defs></svg>'
open('art_torso.txt','w').write(art); print('torso',len(art))
