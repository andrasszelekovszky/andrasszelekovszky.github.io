import torch,numpy as np
from PIL import Image
_m=None
def lama(im,mask):
    global _m
    if _m is None: _m=torch.jit.load('big-lama.pt',map_location='cpu').eval()
    a=np.asarray(im.convert('RGB')).astype(np.float32)/255; m=(np.asarray(mask.convert('L'))>127).astype(np.float32); H,W=m.shape; h,w=-(-H//8)*8,-(-W//8)*8
    a=np.pad(a,((0,h-H),(0,w-W),(0,0)),'symmetric'); m=np.pad(m,((0,h-H),(0,w-W)),'symmetric')
    with torch.inference_mode(): r=_m(torch.from_numpy(a).permute(2,0,1)[None],torch.from_numpy(m)[None,None])
    r=(r[0].permute(1,2,0).numpy().clip(0,1)[:H,:W]*255).round().astype(np.uint8); o=np.asarray(im.convert('RGB')).copy(); k=m[:H,:W]>0; o[k]=r[k]; return Image.fromarray(o)
