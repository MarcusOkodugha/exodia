exec(open('/tmp/ob/fix/lib.py').read())
def f(a):
    h,w=a.shape[:2]; white=np.array([.988,.988,.988])
    for b in [(.155,.228,.39,.312),(.03,.145,.065,.2)]: r=box(a,*b); r[:]=white
    X=[];Y=[]
    for y in range(int(.02*h),int(.36*h)):
        row=a[y,:,:3]; xs=np.where((row[int(.6*w):,2]>row[int(.6*w):,0]+.18)&(row[int(.6*w):,2]>.28)&(row[int(.6*w):,0]<.2))[0]+int(.6*w)
        if len(xs)>20: X.append(xs.min()); Y.append(y)
    m,c=np.polyfit(Y,X,1); print('EDGE',m,c,w,h)
    for y in range(h):
        x0=int(m*y+c); row=a[y,:,:3]
        if y/h>.40: row[max(0,x0):]=(.03,.07,.30)
        else:
            z=row[x0:]; z[(z[:,2]>z[:,0]+.12)]=(.03,.07,.30)
for q in ('Image_3','Image_4'): tex(bpy.data.images[q],f)
def g(a):
    p=a[...,:3]; s=np.ptp(p,axis=-1)>.12; p[s]=.97
for q in ('Image_7','Image_8'): tex(bpy.data.images[q],g)
