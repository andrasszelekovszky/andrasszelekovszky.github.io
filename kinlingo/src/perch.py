# A branch of the grammar tree, for Kin to hold on to: the wood of branch.py, but growing out of a
# trunk on the left instead of sawn off, level under his feet, with a leafy tip.
import branch as b, numpy as np, random
b.CX=[-20,  60, 180, 300, 450, 600, 760, 900,1000,1080,1150]
b.CY=[912, 896, 880, 874, 874, 876, 874, 868, 856, 838, 812]
b.HX=[-20,  40, 110, 200, 300, 450, 600, 760, 900,1000,1080,1150]
b.HH=[ 92,  66,  52,  46,  44,  43,  42,  40,  33,  25,  16,   8]
P,smooth,band,fill,line=b.P,b.smooth,b.band,b.fill,b.line
def perch():
    xs=np.linspace(-14,1150,34); top=[P(x,-1) for x in xs]; bot=[P(x,1) for x in xs]; tip=(1166,b.cen(1150)[0]-7)
    # leaves behind, wood, leaves in front
    s=b.leaf((1088,832),(1090,728),27,8,2)+b.leaf((1060,850),(1108,954),29,-8,2)
    s+=b.shoot([(232,905),(214,942),(190,972)],[20,13,7])
    o=smooth(top+[tip]+bot[::-1],False)
    s+=f'<path d="{o}" fill="{b.WOOD}" stroke="{b.INK}" stroke-width="10" stroke-linejoin="round"/>'
    s+=fill(band(-14,1130,.28,.97,26,False),b.DARK)+fill(band(0,1000,.7,.95,24,False),b.DEEP,.55)
    for a,c,f0,f1 in ((-10,330,-.84,-.5),(352,700,-.86,-.52),(715,980,-.84,-.5)): s+=fill(band(a,c,f0,f1),b.LIT)
    for a,c in ((60,200),(560,650),(830,930)): s+=fill(band(a,c,-.8,-.64,8),b.LIT2)
    rnd=random.Random(4); g=''
    for f in (-.3,.05,.45):
        x=20+rnd.random()*60
        while x<1000:
            l=70+rnd.random()*110; g+=smooth([P(u,f+.05*np.sin(u*.05+f*9)) for u in np.linspace(x,min(x+l,1080),4)]); x+=l+60+rnd.random()*90
    s+=line(g,b.DEEP,3.6,.8)
    c=P(655,.02); s+=f'<ellipse cx="{c[0]:.0f}" cy="{c[1]:.0f}" rx="19" ry="12" fill="{b.WOOD}" stroke="{b.DEEP}" stroke-width="4"/><ellipse cx="{c[0]:.0f}" cy="{c[1]:.0f}" rx="9" ry="5" fill="{b.DEEP}"/>'
    s+=b.leaf((1098,836),(1182,900),26,8,1)+b.leaf((1150,804),(1172,694),28,-8,0)
    s+=b.leaf((192,970),(268,1040),27,8,1)+b.leaf((188,970),(120,1046),26,-8,0)
    return s
if __name__=='__main__':
    o=perch(); open('perch.txt','w').write(o); print(len(o))
