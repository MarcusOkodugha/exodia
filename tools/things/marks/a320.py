exec(open('/tmp/ob/fix/lib.py').read())
def f(a):
    X,Y=2000,2000
    navy=np.array([.012,.013,.055]);
    lum=a[...,:3].max(-1)
    for x0,y0,x1,y1 in [(0,1240,112,1510),(543,1235,625,1505),(212,1625,268,1690),(405,1625,462,1690),(715,1450,775,1510),(940,1445,1005,1515),(0,1085,14,1125)]:
        r=box(a,x0/X,y0/Y,x1/X,y1/Y); d=(np.abs(r-np.array([.84,.918,1.]))).sum(-1)>.12; g=np.abs(r-.5).sum(-1)<.1; r[d&~g]=(.84,.918,1.)
    for x0,y0,x1,y1 in [(1060,175,1215,360),(1060,585,1215,765)]:
        r=box(a,x0/X,y0/Y,x1/X,y1/Y); m=r.min(-1); r[(m>.2)&(np.ptp(r,axis=-1)<.35)&(np.abs(r-.5).sum(-1)>.12)]=(.04,.05,.21)
    p=a[...,:3]; red=(p[...,0]>.25)&(p[...,1]<.2)&(p[...,2]<.3); p[red]=(.47,.51,.58)
    pale=(p[...,0]>.72)&(p[...,2]>p[...,0]+.05)&(p[...,2]>.88); p[pale]=(.84,.918,1.)
    light=np.abs(p-np.array([.84,.918,1.])).sum(-1)<.12; p[light]=(.90,.91,.92)
tex(bpy.data.images['Image_0'],f)
def g(a): a[...,:3]=(.04,.05,.21)
tex(bpy.data.images['Image_8'],g)
mats('white',(.80,.81,.82),.3); mats('fuselarge',None,.28,0); mats('tail',None,.28,0)

for q in ('material',): mats(q,(.8,.8,.8))
