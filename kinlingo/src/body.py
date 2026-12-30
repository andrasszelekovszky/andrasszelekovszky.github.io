# Cuts Kin's body into a torso, four legs and a tail that can each move, with the skin hidden behind
# every leg filled in, and writes them as points (body.json) for js/kinbody.js.
exec(open('head.py').read())
L_=labT.copy(); B=(tb>0).copy()
# pinholes in the tracing
_n,_c,_s,_=cv2.connectedComponentsWithStats((~B).astype(np.uint8))
for _i in range(1,_n):
    if _s[_i,cv2.CC_STAT_AREA]<400: B[_c==_i]=True; L_[_c==_i]=0
L_[(xx-655)**2+(yy-692)**2<13**2]=0
def fill(pts,v=None,mask=None):
    m=poly(pts)>0
    if mask is not None: m&=mask
    if v is not None: L_[m]=v
    return m
def ink(pts,th=6,v=2):
    m=np.zeros(B.shape,np.uint8); cv2.polylines(m,[np.array(pts,np.int32)],False,255,th,cv2.LINE_AA); m=m>110; L_[m]=v; return m
# ---- the tail without the twig he holds: close the gap it leaves across the coil
g=fill([(716,712),(738,716),(742,732),(704,775),(694,790),(672,790),(664,762),(690,750)],0,((xx-738)**2+(yy-740)**2<72**2)); B|=g
g=fill([(664,744),(712,744),(712,798),(690,800),(672,784)],0,((xx-739)**2+(yy-738)**2<72.5**2)); B|=g
B|=ink([(668,742),(669,757),(674,771),(683,784),(696,795),(710,802)],8)
ink([(703,728),(704,741),(710,752),(720,760),(735,764)],7)
MASK={
 'NF':poly([(384,524),(390,500),(424,484),(470,506),(507,538),(517,562),(507,592),(474,640),(455,668),(453,700),(430,728),(370,728),(366,640),(384,620),(414,630),(438,592),(454,572),(430,561),(396,547)])>0,
 'NH':poly([(602,560),(604,530),(620,511),(655,505),(700,508),(742,528),(754,560),(747,588),(716,599),(684,601),(682,640),(682,664),(676,690),(666,712),(655,728),(592,728),(592,700),(611,690),(612,664),(588,652),(594,626),(622,632),(609,595)])>0,
 'FF':poly([(334,556),(352,560),(402,582),(400,602),(362,657),(336,684),(298,684),(296,652),(276,652),(286,630),(322,618),(344,586)])>0,
 'FH':poly([(536,611),(596,611),(592,640),(596,657),(574,662),(574,674),(545,680),(533,662),(506,657),(518,633),(538,630)])>0,
 'TL':(poly([(772,578),(802,560),(838,546),(880,560),(880,830),(640,830),(640,735),(664,735),(664,664),(786,664),(778,620)])>0)&~(poly([(560,600),(682,600),(682,664),(672,700),(660,728),(560,728)])>0),
}
parts_={}
rest_=B.copy()
for k in ('NF','NH','FF','FH','TL'):
    m=MASK[k]&B
    if k in('FF','FH'): m&=~(MASK['NF']|MASK['NH'])
    parts_[k]=biggest((m*255).astype(np.uint8))>0; rest_&=~MASK[k]
LP={k:L_.copy() for k in parts_}
# far legs run up behind the belly; the tail runs a little under the back
def grow(k,pts,v): m=poly(pts)>0; m&=~parts_[k]; LP[k][m]=v; parts_[k]=parts_[k]|m
grow('FF',[(342,545),(372,545),(404,566),(404,590),(350,566)],4)
grow('FH',[(540,580),(592,580),(594,616),(538,616)],4)
t=(poly([(760,560),(790,540),(836,528),(846,560),(800,590),(776,592)])>0)&B&~parts_['TL']; parts_['TL']|=t
# ---- the torso, with the skin the legs hide
T_=rest_.copy(); LT_=L_.copy()
def patch(pts,v):
    m=(poly(pts)>0)&~T_; LT_[m]=v; T_[m]=True
patch([(380,480),(524,480),(524,602),(482,600),(440,592),(394,579),(380,545)],0)
patch([(598,500),(756,500),(778,560),(756,600),(700,599),(598,607)],0)
m=(poly([(760,540),(836,520),(840,560),(822,600),(790,606),(770,585)])>0)&~T_&(cv2.erode((B*255).astype(np.uint8),np.ones((9,9),np.uint8))>0); LT_[m]=0; T_[m]=True
m=(poly([(380,532),(455,572),(524,551),(524,606),(482,604),(440,596),(394,583)])>0)&(MASK['NF']); LT_[m]=5
m=(poly([(598,555),(660,583),(700,596),(700,602),(598,611)])>0)&(MASK['NH']); LT_[m]=5
def ink2(pts,th=5):
    m=np.zeros(B.shape,np.uint8); cv2.polylines(m,[np.array(pts,np.int32)],False,255,th); m=m>0; LT_[m]=2; T_[m]=True
ink2([(394,579),(440,592),(482,600),(524,603)]); ink2([(598,607),(650,604),(702,598),(738,596)])
T_=biggest((T_*255).astype(np.uint8))>0
LP['T']=LT_; parts_['T']=T_
# seen through the gap between the head and the breast, the stump of the neck stays part of the torso
OUT={}
def ringsxy(sel,eps,ma,k=3): return [[v for x,y in r for v in T(x,y)] for r in rings((sel*255).astype(np.uint8),eps,ma,k)]
seams=[]
for k,m in parts_.items():
    lb=LP[k]; ls=[]
    d=cv2.distanceTransform((m*255).astype(np.uint8),cv2.DIST_L2,5)
    # an edge of ink only where the part meets the air, not where it joins the body
    air=cv2.distanceTransform(((B|(T_ if k=='T' else m))*255).astype(np.uint8),cv2.DIST_L2,5)
    for name,sel,eps,ma in (('shade',lb==4,1.8,120),('bars',None,1.8,90),('bellysh',lb==5,1.8,110),('cream',lb==3,1.5,60),('light',lb==6,1.5,60),('yellow',lb==8,1.5,62),('orange',lb==1,1.5,72),('dark',np.isin(lb,[2,7])|((air<3.2)&(air>0)),1.3,32 if k not in('NF','NH') else 62)):
        if sel is None: continue
        r=ringsxy(sel&m,eps,ma)
        if name=='shade' and k in('T','TL'):
            # bars on the back and tail keep their own colour; holes stay with their outline
            sh=[];br=[]
            for q in r:
                X0=q[0::2];Y0=q[1::2]; c=((min(X0)+max(X0))/2,(min(Y0)+max(Y0))/2)
                on=_back.contains_point(c) and not (abs(c[0]-895)<70 and abs(c[1]-930)<70); (br if on else sh).append(q)
            if sh: ls.append(['shade',sh])
            if br: ls.append(['bars',br])
        elif r: ls.append([name,r])
    OUT[k]={'skin':ringsxy(m,1.3,400),'layers':ls}
json.dump(OUT,open('body.json','w'),separators=(',',':'))
print('body',len(json.dumps(OUT,separators=(',',':'))),{k:sum(len(r)//2 for l in v['layers'] for r in l[1])+sum(len(r)//2 for r in v['skin']) for k,v in OUT.items()})
