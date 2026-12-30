# In the first Zurich painting everything stands right, but the Fraumuenster is behind Kin's head. Slide the left bank to the right (sky, hill and houses only; bridge, tram and boats stay).
import numpy as np, cv2
from scipy.interpolate import PchipInterpolator
a=cv2.imread('old2/zurich.png'); H,W=a.shape[:2]
f=PchipInterpolator([0,150,640,850,905,1120,1350,1500,W],[0,60,440,632,687,1015,1330,1500,W]); X=np.arange(W,dtype=float); D=X-f(X)
yy=np.arange(H)[:,None]; mx=np.repeat(f(X)[None],H,0).astype('float32'); my=np.repeat(yy,W,1).astype('float32')
w=cv2.remap(a,mx,my,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REFLECT).astype(float)
line=np.interp(X,[0,440,640,800,925,1330,W],[604,606,588,574,562,562,562]); t=np.clip((yy-line[None])/16,0,1); t=(t*t*(3-2*t))[...,None]   # below the quay: the water as it was painted
o=w*(1-t)+a*t
cv2.imwrite('raw/zurich.png',np.clip(o,0,255).astype('uint8'))
