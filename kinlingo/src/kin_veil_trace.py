import cv2, numpy as np, json, sys
im=cv2.imread('/mnt/user-data/uploads/e1bc7ece-image.jpg')
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); H,S,V=[hsv[:,:,i].astype(int) for i in range(3)]
yy,xx=np.mgrid[0:1024,0:1024]
body=cv2.imread('body.png',0)
brown=((H>=4)&(H<=22)&(S>60)&(V>60)&(V<215))
body[(brown)&(xx>640)&(xx<800)&(yy>635)&(yy<672)]=0
body=cv2.morphologyEx(body,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
labm=np.load('labm.npy')
# ---- closed mouth: the lower jaw comes up under the lip line; tongue, teeth and gape go
lip=[(136,452),(160,459),(200,466),(250,470),(300,465),(322,452),(332,440)]
chin=[(336,470),(330,520),(318,549),(290,550),(250,546),(212,535),(180,514),(158,492),(144,472),(136,458)]
cut=np.zeros_like(body); cv2.fillPoly(cut,[np.array([(120,445),(322,436),(318,556),(205,560),(150,540),(110,500)],np.int32)],255)
jaw=np.zeros_like(body); cv2.fillPoly(jaw,[np.array(lip+chin,np.int32)],255)
jaw=((cv2.GaussianBlur(jaw,(9,9),0)>127)*255).astype(np.uint8)
upper=np.zeros_like(body); cv2.fillPoly(upper,[np.array([(110,300),(345,300),(345,445)]+lip[::-1][1:],np.int32)],255)
keep=(cut>0)&((upper>0)|(yy>544)&(xx>334))   # keep the head above the lip and the throat scales below
body[(cut>0)&~keep]=0
under=np.zeros_like(body); cv2.fillPoly(under,[np.array([(196,530),(334,548),(334,610),(196,610)],np.int32)],255)
body[(under>0)&~(jaw>0)]=0
body[jaw>0]=255
body=((cv2.GaussianBlur(body,(5,5),0)>127)*255).astype(np.uint8)
inj=(jaw>0)&~(upper>0)
red=((H<12)|(H>160))&(S>50)&(V>60)
labm[inj&((xx<300)|red|np.isin(labm,[1,7]))]=0
# a soft shade along the underside of the jaw, for volume
und=np.zeros_like(body); cv2.polylines(und,[np.array(chin[1:-1],np.int32)],False,255,14)
labm[(und>0)&inj&(jaw>0)]=4

# the far eye is drawn live by the app, behind the head: cut the traced one off along the snout ridge
far=np.zeros_like(body); cv2.fillPoly(far,[np.array([(182,346),(178,360),(172,372),(165,385),(157,395),(148,406),(128,406),(128,336),(182,336)],np.int32)],255)
body[far>0]=0
labm[(cv2.dilate(far,np.ones((9,9),np.uint8))>0)&np.isin(labm,[2,7])]=0

# the gap between hind leg and tail is see-through: the traced background (and a bit of vine) goes
gap=np.zeros_like(body); cv2.fillPoly(gap,[np.array([(676,603),(697,602),(718,605),(735,611),(749,622),(761,638),(769,653),(774,669),(676,669)],np.int32)],255)
coil=(yy>664)&((xx-722)**2+(yy-728)**2<58**2)
body[(gap>0)&~coil]=0
# a pinhole left by the traced twig in the curl of the tail
pin=((xx-682)**2+(yy-749)**2<10**2)|((xx-699)**2+(yy-769)**2<9**2)
body[pin]=255; labm[pin]=0

ins=body>0
s=114/850
T=lambda x,y:(round(((x-85)*s+3)*10),round(((y-230)*s+27)*10))
def j(vals):
    o=''
    for v in vals:
        t=str(v); o+= t if (t[0]=='-' or not o) else ' '+t
    return o
def paths(m, eps=1.4, minarea=60):
    cs,_=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    out=[]
    for c in cs:
        if cv2.contourArea(c)<minarea: continue
        ap=cv2.approxPolyDP(c,eps,True)[:,0,:]
        if len(ap)<3: continue
        P=[T(x,y) for x,y in ap]; n=len(P)
        d='M'+j(P[0]); cur=P[0]; seg=[]
        for i in range(n):
            p0,p1,p2,p3=P[i-1],P[i],P[(i+1)%n],P[(i+2)%n]
            c1=(round(p1[0]+(p2[0]-p0[0])/6), round(p1[1]+(p2[1]-p0[1])/6)); c2=(round(p2[0]-(p3[0]-p1[0])/6), round(p2[1]-(p3[1]-p1[1])/6))
            seg+= [c1[0]-cur[0],c1[1]-cur[1],c2[0]-cur[0],c2[1]-cur[1],p2[0]-cur[0],p2[1]-cur[1]]
            cur=p2
        out.append(d+'c'+j(seg)+'z')
    return ''.join(out)
def layer(vals,k=3,eps=1.4,ma=60):
    m=(np.isin(labm,vals)&ins).astype(np.uint8)*255
    m=((cv2.GaussianBlur(m,(k,k),0)>127)*255).astype(np.uint8)
    return paths(m,eps,ma)
L={}
L['body']=paths(body,1.3,500)
L['shade']=layer([4],5,1.8,140)
L['light']=layer([6],3,1.5,70)
L['yellow']=layer([8],3,1.5,60)
L['orange']=layer([1],3,1.5,60)
L['bellysh']=layer([5],5,1.8,120)
L['cream']=layer([3],3,1.5,70)
L['outline']=layer([2,7],3,1.3,35)
leaf=((H>=33)&(H<=78)&(S>70)).astype(np.uint8)*255
br=cv2.morphologyEx(brown.astype(np.uint8)*255,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))
L['branch']=paths(br,2.0,600)
L['leaf']=paths(cv2.morphologyEx(leaf,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)),2.0,250)

# throat crest: a row of pale pointed scales hanging under the jaw, as in the picture
import numpy as _np
cx=[212,250,290,318,340]; cy=[535,546,550,549,546]
def jy(x): return float(_np.interp(x,cx,cy))
sc=[]
xs=_np.linspace(232,322,6)
F=lambda x,y:"%d %d"%T(x,y)
for i,x0 in enumerate(xs):
    w=16; h=20+2*_np.sin(i*1.9)-(5 if i==0 else 0)-(3 if i==5 else 0)
    A=(x0-w/2, jy(x0-w/2)-6); B=(x0+w/2, jy(x0+w/2)-6); P_=(x0+2, jy(x0)+h)
    sc.append("M"+F(*A)+"C"+F(A[0]+1,A[1]+h*0.7)+" "+F(P_[0]-8,P_[1])+" "+F(*P_)+"C"+F(P_[0]+7,P_[1]-1)+" "+F(B[0]+1,B[1]+h*0.65)+" "+F(*B)+"Z")
L['crest']=''.join(sc)
X=lambda x:((x-85)*s+3)*10; Y=lambda y:((y-230)*s+27)*10
P=lambda x,y:f"{X(x):.0f} {Y(y):.0f}"
# lip line: from the snout along the closed mouth to a small upturned corner
L['mouthline']=f"M{P(140,455)}C{P(185,465)} {P(250,474)} {P(300,466)}C{P(314,462)} {P(322,454)} {P(328,444)}"
L['corner']=f"M{P(318,458)}C{P(324,456)} {P(330,451)} {P(333,444)}"
st=lambda c:f'style="fill:{c}"'
parts=[('body','var(--kc)'),('shade','color-mix(in srgb, var(--kc) 70%, #000)'),('bars','var(--kbar)'),('bellysh','color-mix(in srgb, var(--kbelly) 55%, var(--kc))'),('cream','var(--kbelly)'),('light','color-mix(in srgb, var(--kc) 55%, #fff)'),('yellow','var(--kstripe)'),('orange','var(--kband)'),('outline','color-mix(in srgb, var(--kc) 32%, #000)')]
ol='color-mix(in srgb, var(--kc) 32%, #000)'
# the dark cross bars on his back and tail have a colour of their own (--kbar): real chameleons do
import re as _re
from matplotlib.path import Path as _P
_subs=_re.findall(r'M[^M]*z',L['shade']); _back=_P([(455,320),(700,280),(960,400),(1110,700),(1110,1070),(810,1070),(960,900),(985,740),(900,630),(860,635),(780,660),(680,690),(610,690),(530,600),(470,470)])
def _mid(d):
    n=[int(v) for v in _re.findall(r'-?\d+',d)]; x,y=n[0],n[1]; X0=[x];Y0=[y]
    for i in range(2,len(n)-5,6): x+=n[i+4]; y+=n[i+5]; X0.append(x); Y0.append(y)
    return ((min(X0)+max(X0))/2,(min(Y0)+max(Y0))/2,(max(X0)-min(X0))*(max(Y0)-min(Y0)))
L['bars']=''; L['shade']=''
for d in _subs:
    mx,my,ar=_mid(d); on=_back.contains_point((mx,my)) and not (abs(mx-895)<70 and abs(my-930)<70)
    L['bars' if on else 'shade']+=d
bodyS=f'<path d="{L["crest"]}" stroke-width="4.5" stroke-linejoin="round" style="fill:color-mix(in srgb, var(--kbelly) 50%, var(--kc));stroke:color-mix(in srgb, var(--kc) 45%, #000)"/>'+''.join(f'<path d="{L[k]}" {st(c)}/>' for k,c in parts)
bodyS+=f'<path d="{L["body"]}" fill="none" stroke-width="8" style="stroke:{ol}"/><path d="{L["mouthline"]}" fill="none" stroke-width="12" stroke-linecap="round" style="stroke:{ol}"/>'
from branch import branch, twig, leavesL, leavesR
branchS=branch()
art=f'<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute"><defs><symbol id="kinVeilBranch" viewBox="0 0 1200 1200">{branchS}</symbol><symbol id="kinVeilBody" viewBox="0 0 1200 1200">{bodyS}</symbol><symbol id="kinVeilTwig" viewBox="0 0 1200 1200">{twig()}</symbol><symbol id="kinVeilLeafL" viewBox="0 0 1200 1200">{leavesL()}</symbol><symbol id="kinVeilLeafR" viewBox="0 0 1200 1200">{leavesR()}</symbol></defs></svg>'
open('art.txt','w').write(art); json.dump(L,open('layers.json','w')); print(len(art))
eye=f'<g transform="translate(28.1 48.7)"><circle r="7.3" style="fill:color-mix(in srgb, var(--kc) 32%, #000)"/><circle r="6.5" style="fill:color-mix(in srgb, var(--kc) 80%, #000)"/><circle r="5.1" fill="#fbf6e2"/><circle r="2.7" fill="#0d0f12"/><circle cx="-.9" cy="-1" r=".95" fill="#fff"/></g>'
prev=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="720" height="720" style="--kc:#3fb9a6;--kband:#e78b70;--kstripe:#eccd5d;--kbelly:#d9e0c2">{art.replace("width=\"0\" height=\"0\" style=\"position:absolute\"","")}<use href="#kinVeilBranch" width="120" height="120"/><use href="#kinVeilBody" width="120" height="120"/>{eye}</svg>'
open('prev2.html','w').write('<body style="margin:0;background:#fff">'+prev)
