from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from lama import lama
im=Image.open('clean1.png'); W,H=im.size
# wood where Kin stood: a shaded limb between the two stubs, then let the model blend its ends
S=4; L=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); d=ImageDraw.Draw(L)
def pt(t):
    p=[(362,611),(392,602),(420,598.5),(452,601)]; w=1-t; return tuple(w**3*p[0][i]+3*w*w*t*p[1][i]+3*w*t*t*p[2][i]+t**3*p[3][i] for i in (0,1))
def band(off0,off1,h0,h1,c):
    up=[];lo=[]
    for i in range(41):
        t=i/40; x,y=pt(t); h=h0+(h1-h0)*t; up.append((x*S,(y+off0*h)*S)); lo.append((x*S,(y+off1*h)*S))
    d.polygon(up+lo[::-1],fill=c)
band(-1.08,1.08,11.5,6.6,(52,33,22,255)); band(-.9,.9,11.5,6.6,(98,64,38,255)); band(-.86,.1,11.5,6.6,(139,96,58,255)); band(-.72,-.3,11.5,6.6,(171,124,78,255)); band(.45,.9,11.5,6.6,(74,47,30,255))
for o in (-.2,.25,.6):
    d.line([(pt(i/40)[0]*S,(pt(i/40)[1]+o*(11.5-4.9*i/40)+np.sin(i*.7+o*9)*.7)*S) for i in range(41)],fill=(70,44,27,200),width=3)
L=L.resize((W,H),3); out=im.convert('RGBA'); out.alpha_composite(L); out=out.convert('RGB')
m=Image.new('L',(W,H)); d=ImageDraw.Draw(m)
for b in ((366,518,470,584),(204,798,246,848),(406,560,440,586),(352,625,384,720),(356,590,366,632),(446,590,456,612)): d.rounded_rectangle(b,5,fill=255)
out=lama(out,m); out.save('clean2.png')
def crop(b,n,k=3): out.crop(b).resize(((b[2]-b[0])*k,(b[3]-b[1])*k),3).save(n)
crop((0,230,336,700),'c1.png'); crop((336,230,672,700),'c2.png'); crop((120,690,560,1100),'c3.png')
