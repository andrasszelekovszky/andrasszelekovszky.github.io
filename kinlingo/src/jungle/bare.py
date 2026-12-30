import cv2,numpy as np,json
from PIL import Image,ImageDraw,ImageFilter
from lama import lama
im=Image.open('clean3.png').convert('RGB'); W,H=im.size; cuts=json.load(open('cuts.json')); a=np.asarray(im); hsv=cv2.cvtColor(a,cv2.COLOR_RGB2HSV)
M=np.zeros((H,W),np.uint8)
def add(k,grow):
    global M
    x,y=cuts[k]; m=cv2.imread(f'm_{k}.png',0); F=np.zeros((H*2,W*2),np.uint8); F[y:y+m.shape[0],x:x+m.shape[1]]=m; F=cv2.resize(F,(W,H),interpolation=cv2.INTER_AREA); M|=cv2.dilate((F>40).astype(np.uint8)*255,np.ones((grow,grow),np.uint8))
wood=((hsv[...,0]<=15)|(hsv[...,0]>=172))&(hsv[...,1]>55)&(hsv[...,2]<165)
wood=cv2.morphologyEx(wood.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(wood)
for i in range(1,n):
    if st[i,4]<60: wood[l==i]=0
wood=cv2.dilate(wood,np.ones((3,3),np.uint8))
for k in ('clumpA','clumpB','clumpC'): add(k,9)
# the big right-hand crown, under which a card stood
p=Image.new('L',(W,H)); ImageDraw.Draw(p).polygon([(388,330),(396,306),(412,286),(432,262),(430,170),(660,166),(672,166),(672,446),(636,446),(616,424),(598,408),(580,402),(562,404),(540,390),(520,392),(500,392),(470,372),(444,392),(430,380),(414,362),(398,350)],fill=255); M|=np.asarray(p)
M[wood>0]=0
for k in ('orchid','mossA','mossB','bromPink','bromRed','mossC','airB','coral','star','pine'): add(k,7)
# the air plant on the lower left limb, the violet spike and the hand-drawn leftovers
p=Image.new('L',(W,H)); d=ImageDraw.Draw(p); d.polygon([(198,628),(212,610),(230,608),(250,618),(254,640),(250,676),(240,664),(232,650),(220,652),(206,672),(196,650)],fill=255); d.polygon([(336,308),(352,300),(362,282),(378,282),(378,304),(394,310),(392,332),(368,344),(348,342),(336,332)],fill=255); M|=np.asarray(p)
Image.fromarray(M).save('m_bare.png'); r=im; 
r=lama(r,Image.fromarray(M)); r.save('bare1.png')
v=Image.new('RGB',(W*2,820)); v.paste(im.crop((0,120,W,940)),(0,0)); v.paste(r.crop((0,120,W,940)),(W,0)); v.save('v2.png')
