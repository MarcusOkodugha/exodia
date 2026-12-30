# The car's rear lights on: what only its lamps give (car.py only=1) laid over the picture, with the soft bloom a camera sees. python glow.py car.png lamps.png out.png [how much]
import sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
A,B,out=sys.argv[1:4]; much=float(sys.argv[4]) if len(sys.argv)>4 else 1
a=np.asarray(Image.open(A).convert('RGBA')).astype(np.float32)/255; l=np.asarray(Image.open(B).convert('RGB')).astype(np.float32)[...,0]/255; w=a.shape[1]
blur=lambda m,r: gaussian_filter(m,r)
core=np.clip((l-.55)/.35,0,1); near=blur(core,w*.0022); mid=blur(core,w*.009); wide=blur(core,w*.03)
halo=np.clip(near*.34+mid*.46+wide*.62,0,1)*much; heart=np.clip(blur(core,w*.0008)*1.6-.75,0,1)
add=np.stack([halo*1.0,halo*.07,halo*.04],-1)+heart[...,None]*np.array([.25,.17,.12])*much
rgb=a[...,:3]*a[...,3:]; rgb=1-(1-rgb)*(1-np.clip(add,0,1)); al=np.maximum(a[...,3],np.clip(halo,0,1)); al=1-(1-a[...,3])*(1-np.clip(halo,0,1)); o=np.concatenate([np.clip(rgb/np.maximum(al,1e-4)[...,None],0,1),al[...,None]],-1); Image.fromarray((o*255+.5).astype(np.uint8)).save(out)
