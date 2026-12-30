from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from up import load,run
im=Image.open('clean2.png').convert('RGB'); W,H=im.size
def feather(poly,r,kind='poly'):
    m=Image.new('L',(W,H)); d=ImageDraw.Draw(m); (d.polygon if kind=='poly' else d.rectangle)(poly,fill=255); return m.filter(ImageFilter.GaussianBlur(r))
def heal(poly,dx,dy,blur=0,r=2):
    global im
    src=im.transform(im.size,Image.AFFINE,(1,0,dx,0,1,dy)); src=src.filter(ImageFilter.GaussianBlur(blur)) if blur else src; im=Image.composite(src,im,feather(poly,r))
# mist where the cards were: soft again, no scratches
def mist(box,r=9,f=7):
    global im
    im=Image.composite(im.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(r)),im,feather(box,f,'rect'))
mist((20,392,208,496)); mist((56,470,215,502),6,4); mist((455,650,660,846),12); mist((30,884,226,1008),10); mist((226,398,262,470),6,4)
# the limb's upper edge, where his feet were
heal([(404,560),(462,560),(462,591),(436,592.5),(404,592)],0,-34,2,1.2); heal([(366,560),(406,560),(406,591),(384,594),(366,597)],22,-34,2,1.2)
# the trunk's right edge under the limb
edge=[(352,628),(355,645),(360,668),(367,692),(373,716),(376,730)]
heal([(x+1,y) for x,y in edge]+[(x+26,y) for x,y in edge[::-1]],34,0,3,1)
heal([(345,632),(353,634),(357,652),(362,672),(369,696),(373,714),(360,706),(350,676)],-17,4,0,1)
S=4; L=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); ImageDraw.Draw(L).line([(x*S,y*S) for x,y in edge],fill=(43,27,18,235),width=7,joint='curve'); L=L.resize((W,H),3); im=im.convert('RGBA'); im.alpha_composite(L); im=im.convert('RGB')
im.save('clean3.png'); m=load('esr_anime.pth'); u=run(m,im); u=u.resize((W*2,H*2),3); u.save('U.png'); u.crop((500,1000,1344,1700)).save('z1.png'); print(u.size)
