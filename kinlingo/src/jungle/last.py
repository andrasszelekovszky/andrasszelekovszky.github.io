"""the sheets of the app, from what build.py left in fin/ (python3 last.py wood|plants|rest)"""
import sys; from finish import *; import leafy as F; from mend import fill
OUT=os.environ.get('OUT','fin/web/'); os.makedirs(OUT,exist_ok=True); C=120
def elbow(A):  # the trunk of the piece above ends wider than this one begins: the right edge runs on in one line
    fill(A,[(320,-1),(348.8,-1),(348.6,6),(347.4,22),(345,42),(342,63),(320,63)]); return A
def on_paint(P,S,x,y,z=3):  # a sheet of leaves (4 to the unit) laid on a piece (z to the unit) at x,y
    L=S.out(); L[...,:3]*=L[...,3:]/255; L=cv2.resize(L,(int(S.w*z),int(S.h*z)),interpolation=cv2.INTER_AREA); al=L[...,3:]/255; X,Y=int(x*z),int(y*z); d=P[Y:Y+L.shape[0],X:X+L.shape[1]]; da=d[...,3:]/255; oa=al+da*(1-al); d[...,:3]=np.where(oa>.003,(L[...,:3]+d[...,:3]*da*(1-al))/np.maximum(oa,.003),0); d[...,3:]=oa*255
def fern():
    S=F.Sheet(130,170); x,y=28,82; g=(60,132,76)
    for p,n,L in (([(x,y),(x+14,y+34),(x+16,y+74)],8,16),([(x,y),(x+34,y+22),(x+56,y+68)],9,19),([(x,y),(x+44,y-6),(x+84,y+22)],10,21),([(x,y),(x+16,y-34),(x+42,y-60)],9,19),([(x,y),(x+34,y-26),(x+74,y-34)],9,20)): F.frond(S,p,n,L,g)
    return S
def wood():
    R=elbow(np.load('fin/section.npy')); T=np.load('fin/trunk.npy'); U=np.load('fin/top.npy'); M=np.load('fin/small.npy'); T=elbow(T)
    def unfade(A,r0):
        f=np.linspace(1,0,92); H=len(A); A[r0:r0+90,:,3]=np.minimum(A[r0:r0+90,:,3]/np.maximum(f[:90,None],.02),255); A[r0+86:]=A[r0+85:r0+86]; return np.vstack([A,np.repeat(A[-1:],60,0)])
    def refade(P,r0): f=np.clip(1-(np.arange(len(P))-r0*1.5)/138,0,1); P[...,3]*=f[:,None]; return P
    def nofern(A,y0):  # the blue fronds of the painting are in pieces: off, new ones instead (y0: the unit its first row stands for)
        z=2; q=lambda P:[(x*z,(y-y0)*z) for x,y in P]; m=np.zeros(A.shape[:2],np.uint8); cv2.fillPoly(m,[np.array(q([(401,772),(480,772),(480,1030),(411,1030),(411.5,985),(410,969),(404,958),(402,930),(403,880),(402,830)])).astype(np.int32)],1); A[...,3]*=1-m; return A
    which=sys.argv[2:] or ['section','trunk','top','small']
    for n in which:
        if n=='section': P=finish(np.vstack([R[-C:],R,R[:C]]),3)[C*3//2:-C*3//2]
        if n=='top': P=finish(np.vstack([U,R[:C]]),3)[:-C*3//2]
        if n=='trunk': A=nofern(unfade(T.copy(),1520),200); P=finish(np.vstack([R[-C:],A]),3)[C*3//2:-90]; on_paint(P,fern(),392-28,858-82-200); P=refade(P,1520)
        if n=='small': A=nofern(unfade(M.copy(),1520+232),84); P=finish(A,3)[:-90]; on_paint(P,fern(),392-28,858-82-84); P=refade(P,1520+232)
        np.save(f'fin/_{n}.npy',P); save(P,OUT+n+'.webp',86); print(n,P.shape,os.path.getsize(OUT+n+'.webp')//1024,'KB',flush=True)
def tidy(G):
    """the ground: an orchid that the trunk's sheet has of its own, specks of white, marks that look like writing"""
    G=G.astype(np.float32).copy(); px=lambda P:np.array([(x*2,(y-640)*2) for x,y in P])
    def mask(P): m=np.zeros(G.shape[:2],np.uint8); cv2.fillPoly(m,[px(P).round().astype(np.int32)],1); return m>0
    def smooth(P):  # an even place: what is round it runs together
        m=mask(P); ys,xs=np.where(m); s=(slice(max(0,ys.min()-6),ys.max()+7),slice(max(0,xs.min()-6),xs.max()+7)); i=m[s]; t=G[s][...,:3].copy(); f=nd.distance_transform_edt(i,return_distances=False,return_indices=True); t=t[f[0],f[1]]
        for k in (61,31,15,7,3):
            for _ in range(200): z=cv2.blur(t,(k,k),borderType=cv2.BORDER_REPLICATE); t[i]=z[i]
        G[s][...,:3]=np.where(i[...,None],t,G[s][...,:3])
    def spot(P):  m=mask(P); ys,xs=np.where(m); s=(slice(max(0,ys.min()-20),ys.max()+21),slice(max(0,xs.min()-20),xs.max()+21)); G[s][...,:3]=np.where(m[s][...,None],cv2.inpaint(G[s][...,:3].clip(0,255).astype(np.uint8),m[s].astype(np.uint8)*255,4,cv2.INPAINT_TELEA),G[s][...,:3])
    def wash(P,lo,sg=7):  # the light colour round it, nothing of the dark leaves
        m=mask(P); l=G[...,:3].mean(2); w=((l>lo)).astype(np.float32); ys,xs=np.where(m); s=(slice(ys.min()-40,ys.max()+41),slice(max(0,xs.min()-40),xs.max()+41)); a=nd.gaussian_filter(w[s],sg); c=np.dstack([nd.gaussian_filter(G[s][...,k]*w[s],sg)/np.maximum(a,1e-3) for k in range(3)]); q=nd.gaussian_filter(m[s].astype(np.float32),.7)[...,None]*m[s][...,None]; G[s][...,:3]=G[s][...,:3]*(1-q)+c*q
    smooth([(70,640),(114,640),(114,702),(109,718),(106,732),(99,742),(87,742),(81,730),(73,714)])
    for x0,y0,x1,y1 in ((72.6,826.6,78.6,833),(74.6,834.6,78.6,839),(67,839.4,78,848.4),(88.4,834,93.6,839),(95.6,844.6,99.4,848.6),(79,835,81,839),(654.6,850.6,659,856.2),(661.6,860.4,664.6,864.4),(656,841,663,843.6),(26,1140.6,30,1144.4),(524.6,1152.4,528.4,1162.4),(626,1215.6,633,1222.6),(559,1179.6,568,1185.4),(629,1159.6,641,1164.8)): spot([(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
    smooth([(31,1132.6),(58,1132),(58,1145.4),(31,1147)])
    wash([(51.2,1195.6),(54.2,1195.6),(54.2,1199.2),(50.6,1199.2)],78); wash([(49,1201),(53,1200.6),(57.4,1204.2),(55.4,1206.6),(50.6,1212.4),(47.2,1217.4),(44,1222.4),(39.6,1221),(41.4,1217),(43.8,1211),(46.8,1205)],62)
    wash([(481.6,1150),(500,1151.6),(512,1150.6),(527.6,1149.8),(528,1152.6),(512,1155),(497,1156.6),(481.6,1157)],100)
    # beside the trunk, left: halves of plants that have their own sheets now; the mist from further out goes on to the trunk
    y0,y1,x0,x1=int((776-640)*2),int((945-640)*2),2*254,2*332; v=np.median(G[y0:y1,x0-24:x0,:3],1); ok=(v[:,2]>v[:,0]+8); t=np.arange(len(v)); v=np.dstack([nd.gaussian_filter1d(np.interp(t,t[ok],v[ok,k]),9) for k in range(3)])[0]; w=np.clip(np.minimum((np.arange(x1-x0)/26.)[None],np.minimum(t/20.,(len(t)-t)/26.)[:,None]),0,1); w=(w*w*(3-2*w))[...,None]; G[y0:y1,x0:x1,:3]=G[y0:y1,x0:x1,:3]*(1-w)+v[:,None]*w
    spot([(240,820),(255,820),(255,836),(240,836)])
    return G
def rest():
    B=np.load('fin/board.npy'); P=finish(np.pad(B,((8,8),(8,8),(0,0))),3,ink=.9,smooth=(1.4,1.4),wood=False,inkc=((52,28,14),(52,28,14)),dark=.8); P=P[8:-8,8:-8]; save(P,OUT+'board.webp',88); print('board',P.shape)
    G=tidy(np.load('fin/ground.npy')); H=len(G); o=[]
    for y in range(0,H,320): a,b=max(0,y-16),min(H,y+336); r=esr(G[a:b,:,:3]); r=r[(y-a)*4:(min(H,y+320)-a)*4]; o.append(cv2.resize(r,(2016,(min(H,y+320)-y)*3//2),interpolation=cv2.INTER_AREA))
    g=np.vstack(o); a=cv2.resize(G[...,3],(g.shape[1],g.shape[0]),interpolation=cv2.INTER_LINEAR); P=np.dstack([g,a]); np.save('fin/_ground.npy',P); save(P,OUT+'ground.webp',80); print('ground',P.shape,os.path.getsize(OUT+'ground.webp')//1024)
if __name__=='__main__': {'wood':wood,'rest':rest}.get(sys.argv[1])()
