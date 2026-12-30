# Kin's branch, drawn by hand: a round, lit piece of wood with bark, a sawn end and knots, that
# thins out to a leafy tip; leaves with a lit half, a shaded half, a rib and veins.
import numpy as np, random
INK='#3a2114'; WOOD='#9a653c'; LIT='#c08a55'; LIT2='#d9aa74'; DARK='#6f4427'; DEEP='#4f2e1a'
# centre line and half thickness, left to right (1200-unit canvas)
CX=[20,  90, 180, 300, 450, 600, 760, 900,1000,1080,1150]
CY=[896, 888, 880, 872, 874, 878, 874, 864, 850, 830, 802]
HX=[20,  90, 140, 180, 230, 300, 450, 600, 680, 760, 900,1000,1080,1150]
HH=[46,  43,  46,  50,  45,  43,  42,  41,  42,  39,  33,  25,  16,   8]
def pchip(X,Y,x):
    X=np.array(X,float);Y=np.array(Y,float);h=np.diff(X);d=np.diff(Y)/h
    m=np.zeros(len(X));m[0]=d[0];m[-1]=d[-1]
    for i in range(1,len(X)-1): m[i]=0 if d[i-1]*d[i]<=0 else 2*d[i-1]*d[i]/(d[i-1]+d[i])
    i=int(np.clip(np.searchsorted(X,x)-1,0,len(h)-1));t=(x-X[i])/h[i]
    return (1+2*t)*(1-t)**2*Y[i]+t*(1-t)**2*h[i]*m[i]+t*t*(3-2*t)*Y[i+1]+t*t*(t-1)*h[i]*m[i+1]
def cen(x):
    e=6; return pchip(CX,CY,x),(pchip(CX,CY,min(x+e,1150))-pchip(CX,CY,max(x-e,20)))/(min(x+e,1150)-max(x-e,20))
def wob(x,f): return 2.6*np.sin(x*.031+(1.3 if f<0 else 4))+1.6*np.sin(x*.083+(2 if f<0 else .5))
def P(x,f):
    y,m=cen(x); h=pchip(HX,HH,x); n=np.array([-m,1])/np.hypot(m,1)
    return (x+n[0]*f*h, y+n[1]*(f*h+ (wob(x,f)*abs(f)**3*min(1,h/36))))
def smooth(p,closed=False):
    n=len(p); g=lambda i: p[i%n] if closed else p[min(max(i,0),n-1)]
    d=f'M{p[0][0]:.0f} {p[0][1]:.0f}'
    for i in range(n if closed else n-1):
        a,b,c,e=g(i-1),g(i),g(i+1),g(i+2)
        d+=f'C{b[0]+(c[0]-a[0])/6:.0f} {b[1]+(c[1]-a[1])/6:.0f} {c[0]-(e[0]-b[0])/6:.0f} {c[1]-(e[1]-b[1])/6:.0f} {c[0]:.0f} {c[1]:.0f}'
    return d+('Z' if closed else '')
def band(x0,x1,f0,f1,n=14,taper=True):
    """a stroke of paint lying along the wood, between two heights on its round, thinning at both ends"""
    xs=np.linspace(x0,x1,n); up=[];dn=[]
    for i,x in enumerate(xs):
        k=max(0,np.sin(np.pi*i/(n-1)))**.55 if taper else 1
        mid=(f0+f1)/2; up.append(P(x,mid+(f0-mid)*k)); dn.append(P(x,mid+(f1-mid)*k))
    return smooth(up+dn[::-1],True)
fill=lambda d,c,o=None: f'<path d="{d}" fill="{c}"'+(f' opacity="{o}"' if o else '')+'/>'
line=lambda d,c,w,o=None: f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"'+(f' opacity="{o}"' if o else '')+'/>'
def tube(pts,ws):
    """outline of a tapering shoot"""
    p=np.array(pts,float); t=np.gradient(p,axis=0); t/=np.hypot(t[:,0],t[:,1])[:,None]; n=np.c_[-t[:,1],t[:,0]]; w=np.array(ws)[:,None]
    return [tuple(v) for v in p-n*w],[tuple(v) for v in p+n*w]
def shoot(pts,ws,open_root=True):
    a,b=tube(pts,ws); out=smooth(a+b[::-1],True)
    s=line(out,INK,9)+fill(out,WOOD)
    lo=a if a[len(a)//2][1]>b[len(b)//2][1] else b; hi=b if lo is a else a
    c=[((u[0]*.72+v[0]*.28),(u[1]*.72+v[1]*.28)) for u,v in zip(lo,hi)]
    s+=fill(smooth(lo+c[::-1],True),DARK)
    l=[((u[0]*.3+v[0]*.7),(u[1]*.3+v[1]*.7)) for u,v in zip(lo,hi)]
    return s+line(smooth(l[1:-1]),LIT,4)
# ---- leaves
GREENS=[('#7cc64a','#4f9f36','#b4e377','#1f4a1f'),('#5fb244','#3b8534','#95d267','#1b4320'),('#4a9c45','#2f7337','#7fc466','#183d20')]
def leaf(base,tip,w,bend=0,g=1,stem=None):
    """base and tip, half width, sideways bend; one half in the light, one in the shade"""
    L,D,H,K=GREENS[g]; b=np.array(base,float); t=np.array(tip,float); v=t-b; n=np.array([v[1],-v[0]])/np.hypot(*v)
    if n[1]>0: n=-n                                                   # n points to the lit, upper side
    rib=lambda u: b+v*u+n*bend*4*u*(1-u)
    prof=lambda u: w*(np.sin(np.pi*u**.8)**.9)*(1-.18*u)
    us=np.linspace(0,1,10)
    up=[tuple(rib(u)+n*prof(u)) for u in us]; dn=[tuple(rib(u)-n*prof(u)*.94) for u in us]; mid=[tuple(rib(u)) for u in us]
    o=smooth(up[:-1])+'L'+smooth(dn[::-1])[1:]+'Z'
    s=''
    if stem is not None: s+=line(f'M{stem[0]} {stem[1]}Q{(stem[0]+b[0])/2+n[0]*6:.0f} {(stem[1]+b[1])/2+n[1]*6:.0f} {b[0]:.0f} {b[1]:.0f}',K,9)
    s+=f'<path d="{o}" fill="{L}" stroke="{K}" stroke-width="9" stroke-linejoin="round"/>'
    s+=fill(smooth(mid)+'L'+smooth(dn[::-1])[1:]+'Z',D)
    # a glint along the lit edge
    s+=line(smooth([tuple(rib(u)+n*prof(u)*.62) for u in (.3,.42,.54,.66)]),H,5)
    vs=''
    for u in (.24,.42,.6):
        r=rib(u); f=v/np.hypot(*v)*w*.55
        q=r+n*prof(u+.13)*.62+f; q2=r-n*prof(u+.13)*.62+f
        vs+=f'M{q[0]:.0f} {q[1]:.0f}L{r[0]:.0f} {r[1]:.0f}L{q2[0]:.0f} {q2[1]:.0f}'
    return s+line(vs,K,2.6,.55)+line(smooth(mid[:-1]),K,4)
# ---- the pieces
def branch():
    xs=np.r_[np.linspace(34,1150,34)]
    top=[P(x,-1) for x in xs]; bot=[P(x,1) for x in xs]
    tip=(1166,cen(1150)[0]-7)
    o=smooth(top+[tip]+bot[::-1],True)
    s=shoot([(205,858),(165,826),(128,800),(98,772)],[24,17,13,9])     # broken side shoot, top left
    s+=shoot([(232,905),(206,934),(176,958),(140,976)],[22,15,10,6])  # and one below
    s+=f'<path d="{o}" fill="{WOOD}" stroke="{INK}" stroke-width="10" stroke-linejoin="round"/>'
    # round: shade underneath, reflected light on the very edge, light on top
    s+=fill(band(40,1130,.28,.97,26,False),DARK)+fill(band(40,1000,.7,.95,24,False),DEEP,.55)
    for a,b_,f0,f1 in ((52,330,-.86,-.5),(352,520,-.84,-.52),(545,700,-.86,-.52),(715,980,-.84,-.5),(1000,1120,-.75,-.35)): s+=fill(band(a,b_,f0,f1),LIT)
    for a,b_ in ((70,170),(210,290),(560,650),(830,930)): s+=fill(band(a,b_,-.8,-.64,8),LIT2)
    # bark: long broken grain that follows the wood
    rnd=random.Random(7); g1=g2=''
    for f in (-.36,-.12,.14,.4,.62):
        x=60+rnd.random()*50
        while x<1040:
            l=50+rnd.random()*95; pts=[P(u,f+.05*np.sin(u*.05+f*9)) for u in np.linspace(x,min(x+l,1090),5)]
            if f<.3: g1+=smooth(pts)
            else: g2+=smooth(pts)
            x+=l+28+rnd.random()*60
    s+=line(g1,DARK,3.6)+line(g2,DEEP,3.6)
    # knots
    for x,f,r in ((268,-.02,15),(622,.02,13),(985,-.05,9)):
        c=P(x,f); s+=f'<ellipse cx="{c[0]:.0f}" cy="{c[1]:.0f}" rx="{r*1.5:.0f}" ry="{r}" fill="{WOOD}" stroke="{DEEP}" stroke-width="4"/><ellipse cx="{c[0]:.0f}" cy="{c[1]:.0f}" rx="{r*.75:.0f}" ry="{r*.45:.0f}" fill="{DEEP}"/>'
    # shade Kin throws on the wood, right by each foot
    for x0,x1 in ((330,425),(470,560),(618,700),(765,850)): s+=fill(band(x0,x1,-.9,.8,8),DEEP,.38)
    # sawn end with its rings
    c=(36,cen(36)[0]); h=pchip(HX,HH,36)
    s+=f'<ellipse cx="{c[0]}" cy="{c[1]:.0f}" rx="17" ry="{h:.0f}" fill="#e3bd86" stroke="{INK}" stroke-width="9"/>'
    s+=f'<g fill="none" stroke="#b07c48" stroke-width="3.5"><ellipse cx="{c[0]}" cy="{c[1]:.0f}" rx="10.5" ry="{h*.66:.0f}"/><ellipse cx="{c[0]}" cy="{c[1]:.0f}" rx="5" ry="{h*.32:.0f}"/></g>'
    return s
def leavesL():
    return (leaf((118,790),(30,748),26,8,2)+leaf((100,772),(190,716),27,8,1)+leaf((98,774),(66,688),26,-8,0)
      +leaf((176,958),(244,1036),28,8,2)+leaf((150,972),(168,1068),27,-8,1)+leaf((144,974),(38,1022),31,10,0))
def leavesR():
    return (leaf((1088,826),(1092,722),27,8,2)+leaf((1098,836),(1178,900),26,8,1)+leaf((1060,846),(1112,950),29,-8,2)+leaf((1150,800),(1168,690),29,-8,0))
def twig():
    # the shoot he holds with his tail: it leaves the branch like a fork, breaks its line at each leaf
    pts=[(536,893),(566,902),(600,928),(638,968),(676,1004),(716,1019),(757,1027),(799,1013),(838,983),(867,955),(895,925)]
    s=leaf((676,1008),(600,1052),24,6,1)+leaf((757,1028),(786,1108),24,-6,0)+leaf((700,1010),(716,942),18,5,2)
    s+=shoot(pts,[1.5,11,17,14,14.5,11.5,14,12,13.5,12.5,8])
    return s+line('M668 1000L686 995M748 1034L764 1019',DEEP,3.5)
