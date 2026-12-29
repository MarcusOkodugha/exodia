# The temple, stone by stone: every block is a solid of its own (signed distances on a grid), so its weight is its real volume in marble
import numpy as np, sys, zlib
from skimage.measure import marching_cubes
from scipy.ndimage import zoom
from multiprocessing import Pool
R0=np.random.default_rng(7); VOX=BASE=float(sys.argv[1]) if len(sys.argv)>1 else .02
def noise(sh,scale,rng):
    n=[max(4,int(np.ceil(s*VOX/scale))+4) for s in sh]; g=rng.normal(size=n)
    z=zoom(g,[(s+0.0)/(k-3)*1.0 for s,k in zip(sh,n)],order=3,mode='nearest')
    o=z[tuple(slice(0,s) for s in sh)]
    if o.shape!=tuple(sh): o=np.pad(o,[(0,s-t) for s,t in zip(sh,o.shape)],mode='edge')
    return o/(o.std()+1e-9)
def wear(d,edge,sh,rng,amt):
    """edge: how far a point is from the nearest edge (0 at it). Chips where the noise says so, rounding everywhere, faces a little uneven."""
    a=noise(sh,.16,rng); b=noise(sh,.045,rng); c=noise(sh,.6,rng)
    chip=np.clip(a*.6+c*.75+b*.25-1.5,0,3)*.06*amt
    round_=.004+.002*np.clip(b,-1,2)
    d=np.maximum(d,(round_+chip)-edge*.9)
    return d+.0009*b+.0012*a*amt
def grid(lo,hi):
    ax=[np.arange(l-2.5*VOX,h+2.5*VOX,VOX,dtype=np.float32) for l,h in zip(lo,hi)]
    return ax,np.meshgrid(*ax,indexing='ij')
def box(P,c,h):
    q=[np.abs(p-ci)-hi for p,ci,hi in zip(P,c,h)]
    s=np.sort(np.stack(q),0); d=s[2]; e=-(s[1]+s[2])/2*1.0
    return d,e
def solid(job):
    global VOX
    kind,a,seed,amt,M=job; far=M[0][3]>1.2 and M[1][3]>-3; small=kind=='box' and max(a['h'])<.13; VOX=BASE*(2. if far else 1.)*(.85 if kind!='box' or a.get('cut')=='trig' else 1.35); VOX=.006 if small and 'broken' in a else VOX; rng=np.random.default_rng(seed)
    if kind=='box':
        h=a['h']; ax,P=grid([-x for x in h],h); d,e=box(P,(0,0,0),h); f=a.get('cut')
        if f=='trig':   # three upright bars, V grooves between them, open at the bottom, closed on top; both long faces
            w=h[0]*2; u=(P[0]/w+.5)*3; v=np.abs((u%1)-0)  ; v=np.minimum(u%1,1-u%1)*w/3
            g=np.where(P[2]<h[2]-.09,.045-v*.95,-1); face=h[1]-np.abs(P[1]); d=np.maximum(d,g-face)
        if f=='pan': d=np.maximum(d,-np.maximum(np.abs(P[0])-(h[0]-.035),-(P[2]-(-h[2]+.03))))
        if f=='tent': d=np.maximum(d,(np.abs(P[0])/h[0]*.6*h[2]*2+P[2]-h[2]*1.0)*.8)
        if f=='drip': d=np.maximum(d,-np.maximum(-(P[2]+h[2]-.05),np.abs(np.abs(P[1])-(h[1]-.09))-.02*0-.03+.0*P[0]))
        if f=='tri':
            hh=h[2]*2; d=np.maximum(d,(P[2]+h[2]-(1-np.abs(P[0]-a['x0'])/a['W'])*a['H']+a['z0'])*.95)
    if kind=='drum':
        r0,r1,z0,z1,H=a['r0'],a['r1'],a['z0'],a['z1'],a['H']; r=max(r0,r1); hz=(z1-z0)/2
        ax,P=grid((-r,-r,-hz),(r,r,hz)); z=P[2]+(z0+z1)/2; t=np.clip(z/H,0,1); rad=r0+(r1-r0)*(t**1.25); rho=np.hypot(P[0],P[1]); th=np.arctan2(P[1],P[0])
        f=(th/(2*np.pi)*20)%1; deep=.085*rad*(1-(2*f-1)**2); near=np.minimum(f,1-f)*rad*2*np.pi/20
        side=rho-rad+deep; cap=np.abs(P[2])-hz; d=np.maximum(side,cap); e=np.minimum(-(side+cap)/2,near*.8+np.maximum(-side,0)*.9+.0025)
    if kind=='echin':
        rt,rb,hz=a['rt'],a['rb'],a['h']/2; ax,P=grid((-rt,-rt,-hz),(rt,rt,hz)); t=np.clip((P[2]+hz)/(2*hz),0,1); rad=rb+(rt-rb)*(np.sin(np.minimum(t/.86,1)*np.pi/2)**.85)*np.where(t>.86,1-((t-.86)/.14)**2*.06,1)
        rad=rad-.012*(np.abs(t-.07)<.025)-.012*(np.abs(t-.15)<.025); side=(np.hypot(P[0],P[1])-rad)*.75; cap=np.abs(P[2])-hz; d=np.maximum(side,cap); e=-(side+cap)/2
    if kind=='cyl':
        r,hz=a['r'],a['h']/2; ax,P=grid((-r,-r,-hz),(r,r,hz)); side=np.hypot(P[0],P[1])-r*(1-.15*(P[2]/hz)); cap=np.abs(P[2])-hz; d=np.maximum(side,cap); e=-(side+cap)/2
    d=wear(d,e,d.shape,rng,amt)
    if a.get('broken'):    # a corner or an end gone, along a rough plane
        n,o=a['broken']; n=np.array(n,float); n/=np.linalg.norm(n); pl=sum(p*k for p,k in zip(P,n))-o; pl=pl+.05*noise(d.shape,.3,rng)+.016*noise(d.shape,.07,rng); d=np.maximum(d,pl)
    d=np.pad(d,1,constant_values=1.)
    if d.min()>=0: return None
    v,f,_,_=marching_cubes(d,0,spacing=(VOX,)*3); v=v-VOX+np.array([x[0] for x in ax]); f=f[:,::-1]
    T=v[f]; vol=abs(np.einsum('ij,ij->i',T[:,0],np.cross(T[:,1],T[:,2])).sum()/6)
    M=np.array(M); v=v@M[:3,:3].T+M[:3,3]
    if np.linalg.det(M[:3,:3])<0: f=f[:,::-1]
    return v.astype(np.float32),f.astype(np.int32),vol,a.get('tag',0)
J=[]
def rot(ax,g):
    c,s=np.cos(g),np.sin(g); return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
def put(kind,at,amt=1,m=None,loose=.0015,tag=0,**a):
    w=rot('x',R0.normal()*loose)@rot('y',R0.normal()*loose)@rot('z',R0.normal()*loose*1.5); m=(m if m is not None else np.eye(3))@w; M=np.eye(4); M[:3,:3]=m; M[:3,3]=np.array(at)+R0.normal(size=3)*np.array([.002,.002,.0008]); a['tag']=tag
    J.append((kind,a,len(J)+100,amt,M.tolist()))
g_=.0014 # joint
def course(x0,x1,y,z,h,d,along,n,amt=1,**k):
    """a row of n blocks from x0 to x1 (along x or y), d deep, h high, standing on z"""
    e=np.linspace(x0,x1,n+1); e[1:-1]+=R0.uniform(-.06,.06,n-1)*(0 if k.get('even') else 1); ev=k.pop('even',0)
    for i in range(n):
        c=(e[i]+e[i+1])/2; hh=((e[i+1]-e[i])/2-g_,d/2,h/2-.0008); m=None if along=='x' else rot('z',np.pi/2); at=(c,y,z+h/2) if along=='x' else (y,c,z+h/2); kk=dict(k); 
        if 'brk' in kk:
            b=kk.pop('brk'); 
            if i in b: kk['broken']=b[i]
        put('box',at,amt,m,h=hh,**kk)
# plan: 4 by 6 columns, 1.72 m between them
S=1.72; NX,NY=4,6; AX=(NX-1)*S/2; AY=(NY-1)*S/2; r0,r1=.335,.255; HC=3.75
z=0
for i,(o,h) in enumerate([(1.10,.29),(.79,.29),(.48,.29)]):
    X,Y=AX+o,AY+o; w=.75 if i<2 else .95
    for s in(-1,1): course(-X,X,s*(Y-w/2),z,h,w-g_,'x',[6,5,6][i],1.25); course(-(Y-w),Y-w,s*(X-w/2),z,h,w-g_,'y',[9,8,8][i],1.25)
    if i<2: put('box',(0,0,z+h/2),.3,h=(X-w-.01,Y-w-.01,h/2),loose=0)
    else:
        for k,x in enumerate(np.arange(-(X-w)+.36,X-w,.72)): course(-(Y-w)+.0,Y-w,x,z-.004,h,.72-g_,'y',6,.8)
    z+=h
ZS=z; cols=[(x,y) for x in range(NX) for y in range(NY) if x in(0,NX-1) or y in(0,NY-1)]
for (i,j) in cols:
    x,y=-AX+i*S,-AY+j*S; cut=np.sort(np.array([0,.27,.53,.78,1])+np.r_[0,R0.uniform(-.03,.03,3),0])*HC; turn=rot('z',R0.uniform(0,6.28)*0+np.pi/20)
    for a,b in zip(cut[:-1],cut[1:]): put('drum',(x,y,ZS+(a+b)/2),1.15,turn,.002,r0=r0,r1=r1,z0=a,z1=b-.001,H=HC)
    put('echin',(x,y,ZS+HC+.105),.8,rt=.43,rb=r1,h=.21); put('box',(x,y,ZS+HC+.21+.085),1.1,h=(.45,.45,.085))
z=ZS+HC+.21+.17; ZA=z; AR=.47; aw=.62
# architrave: a beam from column to column, two deep; its band and the pegs
for s in(-1,1):
    e=[-AX-aw/2]+[-AX+k*S for k in range(1,NX-1)]+[AX+aw/2]
    for a,b in zip(e[:-1],e[1:]): put('box',((a+b)/2,s*AY,z+AR/2),1.1,h=((b-a)/2-g_,aw/2,AR/2-.001))
    e=[-AY+aw/2]+[-AY+k*S for k in range(1,NY-1)]+[AY-aw/2]
    for a,b in zip(e[:-1],e[1:]): put('box',(s*AX,(a+b)/2,z+AR/2),1.1,rot('z',np.pi/2),h=((b-a)/2-g_,aw/2,AR/2-.001))
z+=AR; FR=.5; tw=.345; out=aw/2
def side(n,L,along,s,off):
    m=rot('z',0) if along=='x' else rot('z',np.pi/2)
    P=lambda u,v,zz:(u,s*(off+v),zz) if along=='x' else (s*(off+v),u,zz)
    put('box',P(0,out+.012,z-.03),1.2,m,h=(L+out+.02,.022,.028),loose=0)
    T=[k*S/2-L for k in range(2*(n-1)+1)]; T[0]-=out-tw/2; T[-1]+=out-tw/2
    for t in T:
        put('box',P(t,out-.10+.028,z+FR/2),1.1,m,h=(tw/2,.10,FR/2-.001),cut='trig'); put('box',P(t,out+.014,z-.075),1,m,h=(tw/2,.02,.017))
        for q in range(6): put('cyl',P(t-tw/2+tw*(q+.5)/6,out+.014,z-.108),.8,r=.019,h=.036)
    for a,b in zip(T[:-1],T[1:]): put('box',P((a+b)/2,out-.13,z+FR/2),.9,m,h=((b-a-tw)/2-g_,.075,FR/2-.001))
    # behind
    put('box',P(0,-out/2-.03,z+FR/2),.6,m,h=(L-out if along=='y' else L+out-.25,.13,FR/2-.002),loose=0)
    # what hangs under the cornice, one over each triglyph and each metope
    M=sorted(T+[(a+b)/2 for a,b in zip(T[:-1],T[1:])])
    for t in M:
        put('box',P(t,out+.16,z+FR+.016),1,m@(rot('x',-.0)),h=(tw/2,.115,.017))
        for q in range(6):
            for qq in(0,1): put('cyl',P(t-tw/2+tw*(q+.5)/6,out+.10+qq*.11,z+FR-.008),.6,r=.016,h=.018)
for s in(-1,1): side(NX,AX,'x',s,AY); side(NY,AY,'y',s,AX)
z+=FR; GE=.17; go=.36
Xg,Yg=AX+out+go,AY+out+go
for s in(-1,1):
    course(-Xg,Xg,s*(Yg-.45),z+.033,GE,.9,'x',5,1.5,**({'brk':{4:((1,-.55,.25),.38)}} if s<0 else {}))
    course(-(Yg-.9),Yg-.9,s*(Xg-.45),z+.033,GE,.9,'y',9,1.5,**({'brk':{3:((.2,-1,.3),.33)}} if s>0 else {}))
z+=GE+.033; ZR=z; sl=.235; HP=(AX+out)*sl*1.02
for s in(-1,1):   # the gable: upright slabs under the slope, then the slope's own cornice
    W=AX+out+.02; e=np.linspace(-W,W,8)
    for a,b in zip(e[:-1],e[1:]):
        c=(a+b)/2; hh=HP/2; put('box',(c,s*(AY+out-.16),ZR+hh),.8,h=((b-a)/2-g_,.13,hh),cut='tri',x0=-c,W=W,H=HP,z0=0)
    L=Xg/np.cos(np.arctan(sl)); g=np.arctan(sl)
    for q in(-1,1):
        k=4; e=np.linspace(0,L,k+1)
        for i in range(k):
            u=(e[i]+e[i+1])/2; m=rot('y',q*g); p=np.array([q*u*np.cos(g),s*(Yg-.42),ZR+(Xg-0)*sl-u*np.sin(g)+.075])
            br={}
            if s<0 and q>0 and i==3: continue
            if s<0 and q>0 and i==2: br=dict(broken=((1,.35,.5),.30))
            put('box',p,1.4,m,h=((e[i+1]-e[i])/2-g_,.42,.075),**br)
            if not(s<0 and q>0 and i>=2): put('box',p+m@np.array([0,s*.36,.075+.05]),1.4,m,h=((e[i+1]-e[i])/2-g_,.085,.05))
# beams and the marble tiles
g=np.arctan(sl); top=ZR+Xg*sl
for y in np.arange(-AY+.1,AY,.98):
    for q in(-1,1): u=Xg*.46/np.cos(g); put('box',(q*u*np.cos(g),y,top-u*np.sin(g)-.05),.8,rot('y',q*g),h=(u*.98,.10,.07))
rows=7; L=(Xg+.03)/np.cos(g); tl=L/rows; ty=np.linspace(-(Yg-.80),Yg-.80,15); tyw=ty[1]-ty[0]
for q in(-1,1):
    for r in range(rows):
        for t in range(len(ty)-1):
            miss=(q>0 and ((t-1.0)**2/7+(r-5.6)**2/5<1.0)) or (q>0 and (t,r) in {(8,3),(9,3),(9,4)})
            u=(r+.5)*tl; m=rot('y',q*g)@rot('z',np.pi/2); lift=.045+.012; p=np.array([q*u*np.cos(g),(ty[t]+ty[t+1])/2,top-u*np.sin(g)+lift])
            if not miss: put('box',p,1.1,m@rot('x',q*.02),.006,h=(tyw/2-.004,tl/2+.02,.022))
            gone=miss and (q>0)
            if not gone and t>0: put('box',np.array([q*u*np.cos(g),ty[t],top-u*np.sin(g)+lift+.055]),1.1,m@rot('x',q*.02),.006,h=(.095,tl/2+.012,.045),cut='tent')
            if r==rows-1 and not gone and t>0: put('box',np.array([q*(L-.0)*np.cos(g),ty[t],top-L*np.sin(g)+lift+.05]),1.2,rot('z',np.pi/2),h=(.09,.03,.085),cut='tent')
for t in range(len(ty)-1): put('box',(0,(ty[t]+ty[t+1])/2,top+.10),1.1,rot('z',np.pi/2),h=(tyw/2-.003,.13,.055),cut=None)
# the room inside
CX,CY=1.18,2.75; wt=.42; hb=.43; n=int(round((ZR-ZS)/hb)); hb=(ZR-.05-ZS)/n
for k in range(n):
    zz=ZS+k*hb; o=k%2
    for s in(-1,1): course(-CY,CY,s*(CX-wt/2),zz,hb,wt,'y',5+o,.9)
    course(-CX+wt,CX-wt,CY-wt/2,zz,hb,wt,'x',2+o,.9)
    if zz<ZS+2.7:
        for s in(-1,1): course(min(s*.55,s*(CX-wt)),max(s*.55,s*(CX-wt)),-CY+wt/2,zz,hb,wt,'x',1,.9)
    else: course(-CX+wt,CX-wt,-CY+wt/2,zz,hb,wt,'x',1,.9)
# what fell from the open corner, and the crumbs of two thousand years at its foot
R1=R0
put('box',(AX+1.55,-AY-1.75,.15),1.8,rot('z',.7)@rot('x',.12),0,h=(.36,.30,.15),broken=((1,.3,.2),.16)); put('box',(AX+.35,-AY-1.95,.12),1.8,rot('z',-.4)@rot('y',.2),0,h=(.24,.2,.13),broken=((-1,.5,.3),.12)); put('box',(AX+.75,-AY-.95,.29+.10),1.6,rot('z',1.9)@rot('x',-.1),0,h=(.2,.16,.1),broken=((.6,1,.4),.1))
for k in range(150):
    t=R1.random(); side_=R1.random()
    if k<70: x=AX+.6+R1.normal()*.9; y=-AY-1.25-abs(R1.normal())*.5
    elif side_<.6: x=-AX-1.13-abs(R1.normal())*.22; y=R1.uniform(-AY-1,AY+1)
    else: x=R1.uniform(-AX-1,AX+1); y=-AY-1.13-abs(R1.normal())*.22
    r=.018+.05*R1.random()**3
    if abs(x)<AX+1.12 and abs(y)<AY+1.12: continue
    put('box',(x,y,r*.6),2,rot('z',R1.uniform(0,6))@rot('x',R1.uniform(0,6)),0,h=(r,r*R1.uniform(.6,1),r*R1.uniform(.5,.9)),broken=((R1.normal(),R1.normal(),1),r*.4))
if __name__=='__main__':
    with Pool(4) as p: O=[o for o in p.imap(solid,J,chunksize=8) if o]
    vol=sum(o[2] for o in O); n=0; V=[];F=[];B=[]
    for i,o in enumerate(O): V.append(o[0]);F.append(o[1]+n);n+=len(o[0]);B.append(np.full(len(o[0]),i,np.int32))
    np.savez('/tmp/tp/temple.npz',v=np.concatenate(V),f=np.concatenate(F),b=np.concatenate(B)); v=np.concatenate(V)
    print('blocks',len(O),'verts',len(v),'m3',round(vol,1),'tonnes',round(vol*2.71,1),'size',(v.max(0)-v.min(0)).round(2))
