# The plates' sound since 29 Dec (Marcus, 29 Dec: "get real plate clanging sound from an actual gym, clean and satisfying"): eight single hits, each ONE
# recording of iron weights hitting each other, not six laid over each other as before: only the rumble under it and the hiss over it taken off, all equally loud,
# a little lower where the weight was smaller than 20 kg. Under each a short body from a barbell dropped in a gym. The two heavy landings are the ones
# from before (cut out of the last landing.mp3).   python3 snd.py <folder with the previews as <id>.mp3> <old landing.mp3> <out.mp3>
import subprocess,sys,numpy as np
R=44100; src,old,to=sys.argv[1:4]
def rd(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
def filt(x,lo=None,hi=None,o=2):
    n=len(x)+4000; X=np.fft.rfft(x,n); f=np.fft.rfftfreq(n,1/R)
    if lo: X*=1/np.sqrt(1+(lo/np.maximum(f,1))**(2*o))
    if hi: X*=1/np.sqrt(1+(f/hi)**(2*o))
    return np.fft.irfft(X,n)[:len(x)]
def shelf(x,at,gain): return x+(gain-1)*filt(x,at*.7,at*1.5,1)
def cut(name,t,speed,d=.95,dec=.42):
    a=rd(f'{src}/{name}.mp3'); i=int(t*R); w=np.abs(a[max(0,i-int(.03*R)):i+int(.07*R)]); j=max(0,i-int(.03*R))+int(np.argmax(w>.3*w.max()))-int(.0012*R); j=max(0,j)
    x=a[j:j+int(d*speed*R)+10]; x=np.pad(x,(0,int(d*speed*R)+10-len(x))); y=np.interp(np.arange(int(d*R))*speed,np.arange(len(x)),x); k=np.arange(len(y))/R
    y=filt(y,140,11000); y*=np.minimum(1,k/.0006)*np.minimum(1,(d-k)/.15)*np.where(k<.16,1,np.exp(-(k-.16)/dec)); return y
HITS=[('377969',1.29,.94),('766862',1.99,.95),('755838',5.79,.74),('377969',.31,.92),('766862',3.88,1.0),('755838',7.93,.72),('655899',2.39,.84),('755838',11.33,.77)]
drop=filt(rd(f'{src}/610741.mp3'),70,900); i=int(np.argmax(np.abs(drop))); drop=drop[max(0,i-60):i+int(.3*R)]; k=np.arange(len(drop))/R; drop=drop*np.exp(-k/.05)*np.minimum(1,k/.001); drop/=np.abs(drop).max()
P=[]
for name,t,speed in HITS:
    x=shelf(cut(name,t,speed),700,1.5); x/=np.sqrt((x[:int(.12*R)]**2).mean()); m=min(len(x),len(drop)); x[:m]+=1.3*drop[:m]
    x=np.tanh(x/np.abs(x).max()*1.5); x*=.92/np.abs(x).max(); P.append(x)
rms=[np.sqrt((x[:int(.12*R)]**2).mean()) for x in P]; aim=np.median(rms); P=[x*min(.96/np.abs(x).max(),aim/r) for x,r in zip(P,rms)]
o=rd(old); H=[o[int(6*R):int(8.33*R)],o[int(8.35*R):]] if len(sys.argv)<5 else []
out=[]; at=[]
for x in P: at.append(sum(map(len,out))/R); out+=[np.zeros(int(.05*R)),x]
for x in H: at.append(sum(map(len,out))/R); out.append(x)
y=np.concatenate(out); print('slots',[round(a,2) for a in at],len(y)/R)
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(R),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','128k',to],input=(np.clip(y,-1,1)*32767).astype(np.int16).tobytes())
for (n,t,s),x in zip(HITS,P):
    F=np.abs(np.fft.rfft(x))**2; f=np.fft.rfftfreq(len(x),1/R); e=lambda a:np.sqrt((x[int(a*R):int((a+.03)*R)]**2).mean()); l=lambda a:20*np.log10(e(a)/e(0)+1e-9)
    print(n,'<300 %.2f 300-2k %.2f 2-5k %.2f >5k %.2f | rms %.2f | .1 %.0f .3 %.0f .6 %.0f'%(F[f<300].sum()/F.sum(),F[(f>=300)&(f<2000)].sum()/F.sum(),F[(f>=2000)&(f<5000)].sum()/F.sum(),F[f>=5000].sum()/F.sum(),np.sqrt((x[:int(.12*R)]**2).mean()),l(.1),l(.3),l(.6)))
