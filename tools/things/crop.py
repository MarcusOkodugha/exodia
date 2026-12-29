# A picture of ren.py or tank.py (sprite=1) cut to its thing: name, file, its log, how deep it stands (m), flip
import json,sys,numpy as np
from PIL import Image
n,f,log,deep,flip,out=sys.argv[1:7]; m=json.loads([l for l in open(log) if l.startswith('SPR')][0][4:]); p=Image.open(f); fx,fy=m['foot']
if int(flip): p=p.transpose(Image.FLIP_LEFT_RIGHT); fx=p.width-fx
a=np.array(p); solid=(a[...,3]>235)&(a[...,:3].max(2)>=14); xs=np.nonzero(solid.sum(0)>1)[0]; ys=np.nonzero(solid.sum(1)>1)[0]; l,r,t,b=xs[0],xs[-1]+1,ys[0],ys[-1]+1; w=r-l
L=max(0,l-int(w*.05)); R=min(p.width,r+int(w*.05)); T=max(0,t-int(w*.03)); B=min(p.height,b+int(w*.05)); q=p.crop((L,T,R,B)); q.save(f'{out}/{n}.png'); k=m['mpp']
print('META',json.dumps(dict(n=n,sprite=round((R-L)*k,2),wide=round(w*k,2),deep=float(deep),high=round((b-t)*k,2),up=0,foot=[round((fx-L)/(R-L),4),round((fy-T)/(B-T),4)])))
