# takes the broken creepers off the wood, so that whole ones can be drawn
from PIL import Image,ImageDraw
from lama import lama
im=Image.open('bare1.png').convert('RGB'); W,H=im.size
N=lambda pts:[(150+x/6,580+y/6) for x,y in pts]
m=Image.new('L',(W,H)); d=ImageDraw.Draw(m)
B=[(485,520),(495,620),(520,710),(560,790),(615,855),(680,900),(750,915),(820,895),(890,850),(960,790),(1030,725),(1085,665),(1130,590),(1160,500),(1178,420),(1190,320)]
d.line(N(B),fill=255,width=15,joint='curve')
d.polygon(N([(1090,560),(1200,540),(1235,440),(1270,470),(1325,660),(1345,760),(1240,745),(1100,665)]),fill=255); d.polygon(N([(1165,260),(1235,260),(1255,420),(1165,420)]),fill=255)
d.polygon(N([(950,500),(1000,520),(1040,680),(1000,690),(940,560)]),fill=255)
d.line(N([(445,375),(442,440),(425,520),(400,590),(330,660),(260,650),(200,590),(150,480)]),fill=255,width=11)
d.polygon(N([(470,330),(590,360),(600,480),(580,720),(530,720),(535,520),(470,430)]),fill=255)
d.polygon(N([(520,690),(630,690),(630,1080),(520,1080)]),fill=255)
r=lama(im,m); r.save('bare2.png')
