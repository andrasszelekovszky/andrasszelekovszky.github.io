"""mistakes of the cut, mended on the painting itself (all places in its units)"""
import numpy as np,cv2
from scipy import ndimage as nd
def _m(sh,P,soft=0):
    z=np.zeros((sh[0]*2,sh[1]*2),np.uint8); cv2.fillPoly(z,[(np.array(P,float)*4).round().astype(np.int32)],255); z=cv2.resize(z,(sh[1],sh[0]),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    return nd.gaussian_filter(z,soft) if soft else z
def near(T,ok): i=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); return T[i[0],i[1],:3]
def fill(T,P):
    m=_m(T.shape[:2],P); on=nd.binary_erosion(T[...,3]>200,iterations=3); c=near(T,on); add=m*(1-T[...,3]/255); T[...,:3]=T[...,:3]*(1-m[...,None])+np.where((T[...,3:]>200),T[...,:3],c)*m[...,None]; T[...,3]=np.maximum(T[...,3],m*255)
def cut(T,P): T[...,3]*=1-_m(T.shape[:2],P)
def heal(T,P,r=5,dark=1):
    m=_m(T.shape[:2],P); y,x=np.where(m>0); s=(slice(max(0,y.min()-24),y.max()+25),slice(max(0,x.min()-24),x.max()+25)); t=T[s]; on=nd.binary_erosion(t[...,3]>200,iterations=2)&(m[s]==0); c=near(t,on) if on.any() else t[...,:3]; c=np.where(t[...,3:]>200,t[...,:3],c).clip(0,255).astype(np.uint8)
    q=cv2.inpaint(c,(m[s]>0).astype(np.uint8)*255,r,cv2.INPAINT_TELEA).astype(np.float32)*dark; w=nd.gaussian_filter((m[s]>0).astype(np.float32),1)[...,None]; T[s][...,:3]=t[...,:3]*(1-w)+q*w
def clone(T,P,dx,dy,soft=3,k=1):
    """what stands dx,dy away, laid here; only colour, the contour stays"""
    m=_m(T.shape[:2],P,soft); on=T[...,3]>200; c=near(T,nd.binary_erosion(on,iterations=3)); M=np.float32([[1,0,-2*dx],[0,1,-2*dy]]); s=cv2.warpAffine(c.astype(np.float32),M,(T.shape[1],T.shape[0]),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)*k; m=m[...,None]; T[...,:3]=T[...,:3]*(1-m)+s*m
def graft(T,P,dx,dy):
    """what stands dx,dy away grown in here: its lines, the light of this place"""
    m=(_m(T.shape[:2],P)>.5).astype(np.uint8)*255; on=T[...,3]>200; y,x=np.where(m); s=(slice(y.min()-30,y.max()+31),slice(x.min()-30,x.max()+31)); c=near(T,nd.binary_erosion(on,iterations=2)).clip(0,255).astype(np.uint8); q=np.roll(c,(-int(2*dy),-int(2*dx)),(0,1))[s].copy(); d=c[s].copy(); q,d=q.astype(np.float32),d.astype(np.float32); i=(m[s]>0)|(green(T[s],3)>.05); e=np.where(i[...,None],0,d-q).astype(np.float32)
    for _ in range(900): z=cv2.blur(e,(3,3)); e[i]=z[i]
    r=(q+e).clip(0,255); w=(m[s]>0)[...,None]; T[s][...,:3]=np.where(w,r,T[s][...,:3])
def tint(T,P,k=.82):
    """grey becomes bark, light and dark stay"""
    m=(_m(T.shape[:2],P,1.5)*(1-green(T)))[...,None]; l=T[...,:3].mean(2,keepdims=True); T[...,:3]=T[...,:3]*(1-m)+l*np.array((1.24,.90,.60))*k*m
def green(T,r=2.5):
    h=cv2.cvtColor(T[...,:3].clip(0,255).astype(np.uint8),cv2.COLOR_RGB2HSV); g=(h[...,0]>27)&(h[...,0]<92)&(h[...,1]>80)&(T[...,3]>120); return nd.gaussian_filter(nd.binary_dilation(nd.binary_opening(g,iterations=1),iterations=int(r*2)).astype(np.float32),.8)
def bark(T,Ub,path,ws,seed=4,src=((300,560),(296,600),(300,640)),sw=14,root=.22,end=.22,soft=2.2,k=1,keep=True):
    """one stroke of fresh bark along a line on the trunk, soft at its sides; the contour and what is green stay"""
    from limb import limb
    L=limb(T.shape[:2],Ub,path,ws,list(src),sw,ink=0,root=root,end=end,seed=seed); g=green(T) if keep else 0; a=nd.gaussian_filter(L[...,3]/255,soft); full=L[...,3:]>1; i=nd.distance_transform_edt(~full[...,0],return_distances=False,return_indices=True); c=L[i[0],i[1],:3]; a=(a*(1-g)*k)[...,None]; T[...,:3]=T[...,:3]*(1-a)+c*a
def mend(T,sh=None,Ub=None):
    from limb import limb; from vines import lay
    T=T.astype(np.float32).copy()
    fill(T,[(248,355),(262,352.6),(280,350.6),(301,348.6),(303,358),(248,358)])
    for P in ([(236,362),(253,356.5),(256,359),(238,365.5)],[(260,366),(263,360),(267,361),(264,367)]): heal(T,P)
    clone(T,[(296,327),(316,326),(317,351),(297,351)],15,-2,2,.93); clone(T,[(297,361),(316,361),(320,388),(309,389),(297,378)],17,6,2,.86)
    clone(T,[(331,302),(341,302),(350,315),(341,319)],-9,-4,1.5,.8); heal(T,[(351,304),(357,304),(364,320),(360,324)],dark=.7); clone(T,[(259,535),(278,535),(279,566),(258,566)],13,10,2,.9)
    tint(T,[(329,218),(348,218),(348,263),(341,258),(335,250),(330,238)])          # grey: the old sky on the edge of the trunk
    cut(T,[(348.4,585),(369,585),(369,598.4),(360,598.8),(353,600.4),(348.4,603)]); fill(T,[(343,597.2),(352,597.6),(371,598.4),(371,604),(343,607)]); heal(T,[(436,590),(454,590),(454,597),(436,597)])
    # splinters of leaves without a stalk, a pen mark, smoky and bluish places on the trunk
    for P in ([(306.4,234.4),(310.6,232.6),(311.2,236),(309.6,241.8),(306.4,241.4)],[(306.4,261.8),(311.2,261.8),(310.6,269.6),(306.6,270)],[(330.5,301),(338.4,301),(337.8,309.5),(330.5,307)],[(341.6,308.4),(351,312.6),(351,316.8),(342,313.6)]): heal(T,P,4)
    clone(T,[(337,466.6),(340.8,463.4),(343.4,462.8),(343.2,465),(340.4,467.4),(337.4,468.8)],-2.5,5.5,.8)
    bark(T,Ub,[(343,205),(341,222),(338.6,240),(341,262),(346,278)],[22,28,29,28,18],4); bark(T,Ub,[(336,296),(343,312),(350,330),(358,350)],[13,16,16,12],6,k=.7)
    bark(T,Ub,[(288,246),(289.5,262),(292,276),(298,292)],[11,13,13,9],8,sw=9)
    old=T.copy(); graft(T,[(304.5,533),(305.5,522),(311,515.6),(322,514.4),(324,527),(316,533.6),(309.5,537)],8,-21); graft(T,[(291.4,554),(295.4,536),(302,526),(308.6,536),(310,554)],14,-28)
    z=np.ones(T.shape[:2],np.uint8); cv2.polylines(z,[(np.array([(297,502),(297.4,508),(298.8,516.7),(302.5,529.2),(308.3,540),(315,550),(321.7,559)])*2).round().astype(np.int32)],False,0); w=np.clip(3.1-nd.distance_transform_edt(z)/2,0,1)[...,None]; T[...,:3]=T[...,:3]*(1-w)+old[...,:3]*w   # the creeper itself stays
    tint(T,[(378,384),(388,384),(398,404),(413,411.5),(398,420),(384,430),(377,412)],.92); tint(T,[(330,655),(346,663),(370,703),(376,724),(352,714),(335,692)],1.12); tint(T,[(350,620),(363,619),(363,626),(352,632)],.8); tint(T,[(386,488),(377,505),(366,530),(354,552),(353,600),(337,600),(334.6,540),(340,520),(356,500),(372,484)],.95)
    cut(T,[(390.3,467.3),(397,466.6),(392,480),(384.5,488.6),(382.6,487),(387.2,477)])
    # the right limb, from the trunk to its fork, in one stroke of bark: a strap leaf and a tuft of moss had left holes in it
    fill(T,[(393,401),(405,403),(406,412),(394,410)]); clone(T,[(395,401),(405,403),(415,414),(422,432),(423,458),(411,458),(405,440),(399,422),(392,410)],27,3,1.5); heal(T,[(390,398),(408,400),(412,414),(392,414)],dark=.8); L=[limb(T.shape[:2],Ub,[(376,462),(398,443),(420,433),(446,428),(476,427),(508,435),(530,443)],[50,46,38,28.5,23.5,21,20],[(300,560),(296,600),(300,640)],20,root=r,end=.2,seed=11) for r in (.17,)][0]
    L[...,3]=np.where((T[...,3]>180)|(L[...,3]>240),L[...,3],0); T=lay(T,L,shade=0).astype(np.float32)
    for q in ([(384,372),(389,390),(396.3,402.8),(405,409.6),(416,413.2),(428,414.2),(428,396),(400,372)],[(390,468),(395,463.8),(402,458.8),(410,454.4),(418,450.6),(426,447.4),(435,444.6),(446,441.9),(460,439.4),(476,438.1),(492,438.7),(500,439.9),(509,441.9),(509,468)]): cut(T,q)
    return T
