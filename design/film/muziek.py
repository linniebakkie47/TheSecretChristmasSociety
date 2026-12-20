import numpy as np,subprocess as sp,glob
ff=glob.glob('/tmp/scs-film-tools/imageio_ffmpeg/binaries/ffmpeg-*')[0]
R=44100
rng=np.random.default_rng(26)
a=np.zeros((R*60,2))
beat=.625
def note(t,n,d,g,pan=0,kind='bell'):
 x=np.arange(int(R*d))/R
 w=2*np.pi*440*2**((n-69)/12)*x
 if kind=='bell': y=(np.sin(w)+.29*np.sin(w*2.003)+.16*np.sin(w*4.15)*np.exp(-8*x))*np.exp(-3.8*x)
 if kind=='pluck': y=(np.sin(w)+.26*np.sin(2*w)+.15*np.sin(3*w))*np.exp(-7*x)
 if kind=='pad': y=(np.sin(w)+np.sin(w*1.003))*.5*np.sin(np.pi*x/d)**2
 if kind=='bells': y=(np.sin(w*3.13)+np.sin(w*4.81)+rng.normal(size=x.size)*.9)*np.exp(-21*x)
 y*=np.minimum(1,x*180)*np.minimum(1,(d-x)*20)
 i=int(t*R);ix=np.arange(i,i+len(x))%len(a)
 a[ix]+=g*y[:,None]*np.array([1-pan,1+pan])
chords=[[50,54,57,61],[47,50,54,57],[43,47,50,54],[45,49,52,55],[42,45,50,54],[43,47,50,54],[45,50,52,57],[50,54,57,62]]
mel=[[78,81,83,81],[78,76,74],[71,74,78,79],[76,73],[74,78,81,85],[83,81,79,78],[76,73,69],[74,81]]
for bar in range(32):
 t=bar*3*beat;c=chords[bar%8];phrase=bar//8
 note(t,c[0]-12,1.35,.17,0,'pluck')
 for j,n in enumerate(c):
  note(t,n+12,2.1,.033,(-1)**j*.4,'pad')
  if j:
   for b in [1,2]:note(t+b*beat+.009*j,n+12,.64,.053,(-1)**b*.25,'pluck')
 for j,n in enumerate(mel[bar%8]):
  f=[0,1,1.5,2][j] if len(mel[bar%8])==4 else j
  if phrase==1 and j>1:continue
  note(t+f*beat,n-12*(phrase==1),1.6,.094 if j else .13,.16*(-1)**j)
 if phrase in (2,3) and bar%2==0:
  for j,n in enumerate(c):note(t+j*beat/2,n+24,1,.047,-.4)
 for f in [0,1,1.5,2,2.5]:
  note(t+beat*f,82+rng.integers(0,4),.27,.022 if f%1 else .034,.35,'bells')
for sec,mix in [(.073,.135),(.174,.089),(.375,.07)]: a+=mix*np.roll(a[:,::-1],int(sec*R),axis=0)
a*=.82/np.max(abs(a))
def encode(path,x):
 sp.run([ff,'-v','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-b:a','160k',path],input=x.astype('<f4').tobytes(),check=True)
encode('app/media/noordster.m4a',a)
# Kies een privéopname als eerste argument. De bron blijft buiten Git.
import sys
if len(sys.argv)>1:
 buf=sp.check_output([ff,'-v','error','-i',sys.argv[1],'-af','highpass=f=70,acompressor=threshold=0.1:ratio=2:attack=10:release=100','-f','f32le','-ar',str(R),'-ac','1','-'])
 voice=np.frombuffer(buf,dtype='<f4')
 v=np.zeros(len(a))
 bounds=[0,5.91,14.24,21.36,27.1,37.64,len(voice)/R]
 for i,start in enumerate([1.66,10.66,21.14,30.77,38.8,51.15]):
  y=voice[round(bounds[i]*R):round(bounds[i+1]*R)]
  j=round(start*R)
  v[j:j+len(y)]=y
 # De slotvraag is nu een titelkaart met alleen muziek.
 v[round(51.15*R):round(54.12*R)]=0
 v*=.88/np.max(abs(v))
 t=np.arange(len(v))/R
 vol=np.interp(t,[0,1.3,1.65,7.6,8.6,9.6,10.6,19,19.7,21,28.3,29,30.6,36.6,37.4,38.7,49.5,50,54.1,58.4,59.15,60],[0,.36,.19,.19,.4,.4,.19,.19,.36,.19,.19,.33,.19,.19,.35,.19,.19,.33,.19,.19,.35,0])
 encode('/tmp/scs-film/mix.m4a',np.tanh(a*vol[:,None]+v[:,None]))
