import torch,sys,numpy as np
from PIL import Image
from spandrel import ModelLoader
def load(p): return ModelLoader(device='cpu').load_from_file(p).eval()
def run(m,im,tile=224,pad=16):
    a=torch.from_numpy(np.asarray(im.convert('RGB')).astype(np.float32)/255).permute(2,0,1)[None]; s=m.scale; _,_,H,W=a.shape; o=torch.zeros(1,3,H*s,W*s)
    for y in range(0,H,tile):
        for x in range(0,W,tile):
            y0,x0=max(0,y-pad),max(0,x-pad); y1,x1=min(H,y+tile+pad),min(W,x+tile+pad); h,w=min(H,y+tile)-y,min(W,x+tile)-x
            with torch.inference_mode(): r=m(a[:,:,y0:y1,x0:x1])
            o[:,:,y*s:(y+h)*s,x*s:(x+w)*s]=r[:,:,(y-y0)*s:(y-y0+h)*s,(x-x0)*s:(x-x0+w)*s]
    return Image.fromarray((o[0].clamp(0,1).permute(1,2,0).numpy()*255).round().astype(np.uint8))
if __name__=='__main__':
    import time
    im=Image.open('ref.jpg').crop((0,480,380,800))
    for f in ('esr_anime.pth','esr_x2.pth'):
        t=time.time(); r=run(load(f),im); print(f,r.size,round(time.time()-t),'s'); r.resize((760*1,640),3).save(f+'.png')
    a=im.resize((760,640),3); W=Image.new('RGB',(760*3,640)); [W.paste(x,(i*760,0)) for i,x in enumerate((a,Image.open('esr_anime.pth.png'),Image.open('esr_x2.pth.png')))]; W.save('cmp.png')
