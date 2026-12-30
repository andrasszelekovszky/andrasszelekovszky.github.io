# The painter put the Campanile between St Mark's and the Doge's Palace. It stands on the other side, behind the library: move it there and paint what it hid.
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
SRC=Image.open('orig/venice.png').convert('RGB') if __import__('os').path.exists('orig/venice.png') else Image.open('raw/venice.png').convert('RGB')
if not __import__('os').path.exists('orig/venice.png'): SRC.save('orig/venice.png')
im=SRC.copy(); W,H=im.size
v=lambda P:[(x/2+690,y/2+360) for x,y in P]            # points read off the 2x crop
def mask(polys,soft=.7,S=4):
    x0=int(min(p[0] for q in polys for p in q))-12; y0=int(min(p[1] for q in polys for p in q))-12; x1=int(max(p[0] for q in polys for p in q))+12; y1=int(max(p[1] for q in polys for p in q))+12
    t=Image.new('L',((x1-x0)*S,(y1-y0)*S),0); d=ImageDraw.Draw(t)
    for q in polys: d.polygon([((x-x0)*S,(y-y0)*S) for x,y in q],fill=255)
    m=Image.new('L',(W,H),0); m.paste(t.resize((x1-x0,y1-y0),Image.LANCZOS),(x0,y0)); return m.filter(ImageFilter.GaussianBlur(soft)) if soft else m
def shifted(src,dx,dy=0): o=Image.new('RGB',(W,H)); o.paste(src,(dx,dy)); return o
# 1 the tower, cut out along its ink line
t=[(1292,2),(1312,2),(1311,36),(1352,150),(1361,154),(1355,163),(1355,202),(1363,205),(1363,214),(1372,219),(1365,233),(1365,270),(1371,281),(1364,291),(1365,316),(1366,560),(1244,560),(1244,316),(1244,291),(1237,281),(1244,270),(1244,233),(1236,219),(1245,213),(1246,204),(1253,201),(1253,163),(1246,156),(1256,150),(1296,36)]
tower=mask([t],.5)
# 2 sky behind the old place: the tones on either side, joined, with the brushwork of the sky further left
A=np.asarray(SRC).astype(float); f=A.copy(); med=lambda y,x0,x1: np.median(A[max(0,y-6):y+7,x0:x1].reshape(-1,3),0)
Y=np.arange(0,520); L=np.array([med(min(y,372),1188,1226) for y in Y]); R=np.array([med(min(y,455),1376,1402) if y>150 else med(y,1384,1424) for y in Y])
k=np.exp(-.5*(np.arange(-24,25)/9)**2); k/=k.sum(); sm=lambda q:np.stack([np.convolve(np.pad(q[:,c],24,'edge'),k,'valid') for c in range(3)],1); L,R=sm(L),sm(R)
X=np.arange(1196,1410); t0=np.clip((X-1226)/(1378-1226),0,1)[None,:,None]; base=L[:,None]*(1-t0)+R[:,None]*t0
tex=A[0:460,1000-214:1000]; tex=np.concatenate([tex,tex[::-1][:60]]); tex=tex-cv2.GaussianBlur(tex,(0,0),34); tex*=np.clip((400-np.arange(520))/70,0,1)[:,None,None]
f[0:520,1196:1410]=base+tex*.8
near=np.asarray(tower.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(5))).astype(float)/255; near=np.clip(near*1.15,0,1); near[520:]=0; near=np.maximum(near,np.asarray(tower).astype(float)/255); near[520:]=0
im=Image.fromarray(np.clip(A*(1-near[...,None])+f*near[...,None],0,255).astype('uint8')); im.paste(SRC.crop((1196,392,1243,640)),(1196,392))
# 3 the right half of the small dome, mirrored
d=SRC.crop((1210,395,1233,500)).transpose(Image.FLIP_LEFT_RIGHT); im.paste(d,(1233,395),Image.eval(mask([v([(1086,75),(1092,80),(1100,130),(1108,160),(1128,190),(1137,225),(1140,290),(1086,290)])],.6).crop((1233,395,1256,500)),lambda p:p))
# 4 the front of the basilica goes on behind the square
up=v([(853,422),(853,215),(857,203),(861,215),(864,288),(884,266),(897,232),(901,212),(905,232),(918,266),(937,288),(940,300),(940,422)]); lo=v([(819,414),(905,414),(905,582),(819,582)])
for i in (3,2,1,0):
    dx=int(round((1058+i*86-853)/2)); im.paste(shifted(SRC,dx),(0,0),mask([[(x+dx,y) for x,y in up]],.5))
for i in (0,1,2,3):
    dx=int(round((1076+i*86-819)/2)); im.paste(shifted(SRC,dx),(0,0),mask([[(x+dx,y) for x,y in lo]],1.2))
# 5 what stands in front: the second column with its statue, the building beside the palace, the mooring posts
keep=[v([(1378,214),(1392,214),(1400,262),(1412,268),(1440,285),(1440,600),(1340,600),(1344,330),(1330,322),(1312,312),(1318,300),(1348,292),(1345,250),(1362,240)]),v([(1092,615),(1096,590),(1118,570),(1134,548),(1143,514),(1152,548),(1160,556),(1172,545),(1182,514),(1191,545),(1208,570),(1222,592),(1222,615)])]
im.paste(SRC,(0,0),mask(keep,.5))
# 6 the tower on its real side, behind the roof of the library
DX=-383; roof=v([(330,-800),(620,-800),(620,358),(520,356),(436,354),(405,349),(392,349),(352,346),(330,346)])
m=np.minimum(np.asarray(shifted(tower.convert('RGB'),DX))[:,:,0],np.asarray(mask([roof],.6))); T=SRC.copy(); T.paste(SRC.crop((1236,400,1376,470)),(1236,470)); T.paste(SRC.crop((1236,400,1376,470)),(1236,540)); im.paste(shifted(T,DX),(0,0),Image.fromarray(m))
im.save('raw/venice.png')
