import cv2,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from lama import lama
# --- the mist: the painting without tree or plants
im=Image.open('bare1.png').convert('RGB'); W,H=im.size
m=cv2.imread('m_wood.png',0); m=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA); M=cv2.dilate((m>10).astype(np.uint8)*255,np.ones((25,25),np.uint8))
b=cv2.imread('m_bare.png',0); M|=cv2.dilate(b,np.ones((13,13),np.uint8)); p=Image.new('L',(W,H)); d=ImageDraw.Draw(p); d.rectangle((0,0,W,206),fill=255); d.rectangle((224,150,480,1000),fill=255); d.rectangle((120,780,300,1000),fill=255); d.rectangle((470,575,630,650),fill=255); M|=np.asarray(p); M[1010:]=0
r=lama(im,Image.fromarray(M)); soft=r.filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(9)); k=Image.fromarray(M).filter(ImageFilter.GaussianBlur(8)); r=Image.composite(soft,r,k); r.save('bg1.png')
# --- the start board without its word, to write other words on it
c=Image.open('clean3.png').convert('RGB'); t=Image.new('L',(W,H)); ImageDraw.Draw(t).rectangle((299,1166,373,1202),fill=255); lama(c,t).save('board.png')
