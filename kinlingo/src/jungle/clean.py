from PIL import Image,ImageDraw,ImageFilter
from lama import lama
im=Image.open('ref.jpg').convert('RGB').crop((0,0,672,1268)); W,H=im.size
m=Image.new('L',(W,H)); d=ImageDraw.Draw(m)
for b in ((31,-20,231,132),(441,177,641,345),(31,390,231,500),(441,645,641,842),(31,887,231,1024)): d.rounded_rectangle((b[0]-9,b[1]-7,b[2]+9,b[3]+13),24,fill=255)
for x,y,r in ((395,210,39),(277,424,40),(395,679,50),(277,923,42)): d.ellipse((x-r,y-r,x+r,y+r),fill=255)
for b in ((390,158,400,185),(271,370,283,395),(238,382,275,404),(388,596,402,640),(271,858,283,890)): d.rectangle(b,fill=255)
kin=[(356,560),(372,546),(392,538),(412,530),(430,522),(450,524),(466,528),(482,540),(484,566),(470,580),(452,592),(448,604),(420,604),(398,606),(392,628),(372,630),(358,614),(356,588)]
d.polygon(kin,fill=255); d.line(kin+[kin[0]],fill=255,width=9)
bird=[(208,874),(222,838),(228,812),(246,800),(268,804),(280,816),(268,824),(270,846),(258,858),(236,860),(222,880)]
d.polygon(bird,fill=255); d.line(bird+[bird[0]],fill=255,width=8)
m.save('m_ui.png'); r=lama(im,m); r.save('clean1.png')
v=Image.new('RGB',(W*2,H)); v.paste(Image.composite(Image.new('RGB',(W,H),'#ff00aa'),im,m.point(lambda v:v*.55)),(0,0)); v.paste(r,(W,0)); v.save('v.png')
