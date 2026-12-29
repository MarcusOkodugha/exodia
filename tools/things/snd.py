import subprocess,numpy as np
R=44100
def rd(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','/tmp/snd/'+f+'.mp3','-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
S={k:np.r_[np.zeros(0 if k!='iron' else 2205),rd(f)] for k,f in dict(gym='766862_15681094-hq',lay='418551',drop='197899',imp='397596',thud='640204_12131847-hq',met='726486',wei='593108',iron='371353').items()}
def filt(x,lo=None,hi=None,o=2):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/R)
    if lo: X*=1/np.sqrt(1+(lo/np.maximum(f,1))**(2*o))
    if hi: X*=1/np.sqrt(1+(f/hi)**(2*o))
    return np.fft.irfft(X,len(x))
def cut(k,t,d,speed=1.0,lo=None,hi=None,dec=None):
    a=S[k]; i=int(t*R); w=a[i-int(.02*R):i+int(.09*R)]; e=np.abs(w); j=i-int(.02*R)+int(np.argmax(e>.35*e.max()))-int(.0015*R)
    n=int(d*speed*R)+10; x=a[j:j+n]; x=np.pad(x,(0,n-len(x))); y=np.interp(np.arange(int(d*R))*speed,np.arange(n),x)
    y=filt(np.pad(y,(0,2000)),lo,hi)[:len(y)]; t_=np.arange(len(y))/R
    if dec: y=y*np.exp(-t_/dec)
    y*=np.minimum(1,t_/.0008); y*=np.minimum(1,(d-t_)/.12); return y/np.sqrt((y[:int(.08*R)]**2).mean())
def mix(d,*L):
    o=np.zeros(int(d*R))
    for g,x,at in L: i=int(at*R); m=min(len(x),len(o)-i); o[i:i+m]+=g*x[:m]
    return o
def soft(x,p): x=x/np.abs(x).max()*1.7; x=np.tanh(x); return x/np.abs(x).max()*p
P=[]
# bare machined steel, so it rings longer than a coated plate (since v1075). Steel on steel (Marcus, 29 Dec: "Can't even hear the sound"; the first ones were a dull thump at 850 Hz, gone in a seventh of a second): the crack of
# iron hits, the ring of real plates laid down, a body under it. Nothing above is cut off any more.
hit=[.06,.64,1.27,1.87,2.43,2.94]; sp=[1.0,.95,1.05,.91,1.08,.98]; clack=[.062,.071,.055,.078,.066,.05]
for i in range(6):
    d=.95
    k=cut('iron',hit[i],.55,sp[i]*.86,300,None,.24); r=cut('lay',.95,d,sp[i],150,None,.62); g=cut('gym',[.73,1.98,3.86][i%3],.42,.96+.03*(i%3),160,7000,.13); b=cut('imp',[.3,3.06,7.81,9.63,6.36,.3][i],.5,.9,50,300,.08); w=cut('wei',[3.59,22.33][i%2],.9,sp[i],250,None,.4); m=cut('met',[.13,.88][i%2],.9,sp[i]*1.5,700,None,.26); c=cut('iron',hit[(i+2)%6],.4,sp[i]*.93,500,None,.07)
    P.append(soft(mix(d,(.8,k,0),(.6,r,0),(.55,w,0),(.3,m,.003),(.3,g,0),(.42,b,0),(.28,c,clack[i])),.92))   # the other edge comes down a moment later
H=[]
for i,(t1,t2) in enumerate([(9.63,.3),(.3,3.06)]):
    d=2.3
    b=cut('imp',t1,1.2,.55,24,220,.34); t=cut('thud',.18,1.1,.62,24,400,.4); g=cut('gym',1.98 if i else 3.86,.5,.62,90,2200,.18); b2=cut('imp',t2,.9,.6,24,200,.25); r=cut('gym',.73,.45,.75,250,3000,.15)
    k=cut('iron',1.87 if i else .64,1.1,.42,120,None,.3); x=mix(d,(.4,b,0),(.3,t,.004),(1.0,g,0),(1.1,k,0),(.2,b2,.19),(.45,r,.19))  # a phone's speaker gives nothing under some 200 Hz: most of it lies above
    rng=np.random.default_rng(i); n=int(1.9*R); tl=filt(rng.standard_normal(n),40,240); tl*=np.exp(-np.arange(n)/R/.55)*np.minimum(1,np.arange(n)/R/.05); x=mix(d,(1,x,0),(.10/tl.std()*.35,tl,.02)); x*=np.minimum(1,np.arange(len(x))[::-1]/R/.3); H.append(soft(x,.95))
gap=int(.05*R); out=[]; at=[]
for x in P+H: out+= [np.zeros(gap)]; at.append(sum(map(len,out))/R); out.append(x)
out.append(np.zeros(gap)); y=np.concatenate(out); print([round(a,3) for a in at],len(y)/R)
(y*32767).astype(np.int16).tofile('/tmp/snd/o.raw')
subprocess.run('ffmpeg -v error -y -f s16le -ar 44100 -ac 1 -i /tmp/snd/o.raw -c:a libmp3lame -b:a 112k /home/user/exodia/public/things/landing.mp3; ffmpeg -v error -y -i /home/user/exodia/public/things/landing.mp3 -lavfi showspectrumpic=s=1300x300:legend=0:scale=log:stop=8000 /tmp/snd/o.png',shell=True)
for x in P+H:
    F=np.abs(np.fft.rfft(x))**2; f=np.fft.rfftfreq(len(x),1/R); print('low<150 %.2f mid %.2f high>2k %.2f rms %.2f'%tuple([F[f<150].sum()/F.sum(),F[(f>=150)&(f<2000)].sum()/F.sum(),F[f>=2000].sum()/F.sum(),x[:int(.3*R)].std()]))
