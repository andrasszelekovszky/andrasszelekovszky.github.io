import numpy as np
from PIL import Image,ImageFilter
from up import load,run
im=Image.open('clean4.png'); box=(190,1040,480,1150); up=run(load('esr_anime.pth'),im.crop(box)).resize((580,220),3)
U=Image.open('U.png').convert('RGB'); U.save('U_shroom.png') if not __import__('os').path.exists('U_shroom.png') else None
U=Image.open('U_shroom.png').convert('RGB'); m=Image.open('m_shroom.png').resize(U.size,3).filter(ImageFilter.GaussianBlur(1.6)).point(lambda v:min(255,int(v*1.7)))
L=U.copy(); L.paste(up,(380,2080)); Image.composite(L,U,m).save('U.png'); Image.open('U.png').crop((300,2000,1040,2300)).resize((1480,600),3).save('q.png')
# what is left of their red turns into bark
import cv2
from scipy import ndimage as nd
a=np.asarray(Image.open('U.png').convert('RGB')); w=nd.gaussian_filter(nd.binary_dilation(np.asarray(m)>60,iterations=24).astype(np.float32),6)
h=cv2.cvtColor(a,cv2.COLOR_RGB2HSV).astype(np.float32); hue=np.where(h[...,0]>150,h[...,0]-180,h[...,0]); red=np.clip((10.5-hue)/2.5,0,1)*w
h[...,0]=hue*(1-red)+12*red; h[...,1]*=1-.42*red; h[...,0]%=180; b=cv2.cvtColor(h.clip(0,255).astype(np.uint8),cv2.COLOR_HSV2RGB).astype(np.float32); k=(red>0.01)[...,None]
Image.fromarray(np.where(k,b,a).astype(np.uint8)).save('U.png'); Image.open('U.png').crop((300,2000,1040,2300)).resize((1480,600),3).save('q.png')
