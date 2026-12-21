import numpy as np, cv2 as cv, subprocess as sp, glob, math, sys
from PIL import Image,ImageFont,ImageDraw
from pathlib import Path
ff=glob.glob('/tmp/scs-film-tools/imageio_ffmpeg/binaries/ffmpeg-*')[0]
D=Path('/tmp/scs-film')
W,H,F=720,1280,24
cv.setNumThreads(3)
rng=np.random.default_rng(26)
dust=rng.random((64,4))
fontdir='/System/Library/Fonts/Supplemental/'
def txt(lines,size,y,title=False):
 f=ImageFont.truetype(fontdir+('Georgia.ttf' if title else 'Arial.ttf'),size)
 im=Image.new('RGBA',(W,len(lines)*(size+10)+25));d=ImageDraw.Draw(im)
 for i,line in enumerate(lines):
  assert d.textlength(line,font=f)<W-32,line
  d.text((W//2,10+(size+10)*i),line,font=f,anchor='mt',fill=('#ffdf9a' if title else '#fff9ed'),stroke_width=1,stroke_fill='#1a0d04')
 return np.asarray(im)[:,:,[2,1,0,3]],y
def asset(name,width,y):
 a=cv.imread('app/images/collectie/'+name+'.png',-1)
 return cv.resize(a,(width,round(a.shape[0]*width/a.shape[1])),interpolation=cv.INTER_AREA),y
def paste(frame,item,amount):
 if amount<=0:return
 im,y=item;h,w=im.shape[:2];x=(W-w)//2
 area=frame[y:y+h,x:x+w]
 alpha=im[:,:,3:4].astype('f')*(min(1,amount)/255)
 area[:]=area+(im[:,:,:3].astype('f')-area)*alpha
def rangefade(t,a,b):return max(0,min(1,(t-a)*3,(b-t)*3))
lines=[
 [('Zie je dat licht,','tussen de bomen?'),('Kom dichterbij.',),('Die deur gaat maar één keer','per jaar open.',)],
 [('Welkom bij het geheime','kerstgenootschap.',),('Vannacht is de Noordster','in drie stukken gebroken.'),('En jij hebt een uitnodiging','gekregen.',)],
 [('Vijftien teamleden.','Vijf teams.'),('Kies een teamnaam en zoek','twee teamleden'),('waarmee je de opdrachten','uit gaat voeren.',)],
 [('Elke dag wacht er iets nieuws.',),('Open het missieboek','in de bibliotheek.'),('En houd je post in de gaten.',)],
 [('Op tweede kerstdag gaan jullie','vanaf 11.00 uur op pad.'),('Waarheen? Dat blijft geheim.',),('Wat neem je mee?',),('Volg de aanwijzingen,','laat niemand achter'),('en volg de opdrachten.',)],
 [('Herstellen jullie de Noordster','voordat het feest begint?'),('Pak je persoonlijke code.',),('Operatie Noordpool begint…','nu!',)]]
times=[[1.4,3.8,5.1,7.95],[.6,3.5,6.6,9.3],[1,3.8,6.25,8.65],[.75,2.85,5,7.3],[.2,3.65,5.6,6.83,9.27,10.95],[.97,4.27,5.87,9.32]]
durations=[10,10,10,8.5,11.5,10]
subs=[[txt(a,35,1025) for a in b] for b in lines]
labels=['DE UITNODIGING','HET GENOOTSCHAP','DE SALON','DE BIBLIOTHEEK','DE REIS','DE NOORDSTER']
badges=['noordster','icoon-berichten','icoon-team','icoon-missies','icoon-navigatie','icoon-toegang']
marks=[asset(n,98,72) for n in badges]
titles=[txt([n],25,180,True) for n in labels]
seal=asset('noordster',295,280)
brand=txt(['The Secret','Christmas Society'],62,616,True)
subtitle=txt(['O P E R A T I E   N O O R D P O O L'],22,790,True)
desk=asset('uitnodiging',366,476)
yy,xx=np.mgrid[0:H,0:W].astype('f')
shade=(1-.64*np.clip((330-yy)/220,0,1)-.78*np.clip((yy-820)/250,0,1))*(1-.18*((xx-W/2)/(W/2))**2)
shade=cv.merge([shade]*3)
rays=[]
for f in [385,445,490]:
 rays.append((np.arctan((xx-W/2)/f)/(2*np.pi),np.arctan((yy-H/2)/np.hypot(xx-W/2,f))/np.pi+.5))
shots=[None,('hal',.47,.52,-.035,.051),('salon',.335,.519,-.01,.018),('bibliotheek',.534,.502,.01,.129),('kaart',.47,.525,-.06,.044),('schat',.47,.5,0,-.045)]
def render(i):
 proc=sp.Popen([ff,'-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','720x1280','-r','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p',str(D/f'part{i}.mp4')],stdin=sp.PIPE)
 if i==0:
  cap=cv.VideoCapture(str(D/'outside.mp4'))
  assert cap.isOpened()
  rate=cap.get(cv.CAP_PROP_FPS);pos=-1
 else:
  room,u1,u2,v1,v2=shots[i]
  img=cv.imread('app/images/kamers/'+room+'.png');h,w=img.shape[:2]
  x,y=rays[i%3];mx=x*w;my=y*h
  if i==4:road=cv.imread('app/images/collectie/winterrit.png')
 duration=durations[i]
 for k in range(round(duration*F)):
  t=k/F;p=t/duration;b=.5-.5*math.cos(math.pi*p)
  if i==0:
   while pos<round(t*rate):
    ok,raw=cap.read();pos+=1
    if ok:outside=cv.resize(raw,(W,H))
   im=outside.copy()
  else:
   im=cv.remap(img,mx+w*(u1+(u2-u1)*b),my+h*(v1+(v2-v1)*b),cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT)
   if i==4 and t>4.5:
    a=(t-4.5)/(duration-4.5);size=int(road.shape[0]*(1-.18*a));width=round(size*W/H)
    x0=int(.49*road.shape[1]-width/2);y0=(road.shape[0]-size)//2
    new=cv.resize(road[y0:y0+size,x0:x0+width],(W,H))
    m=min(1,a*8);im=cv.addWeighted(im,1-m,new,m,0)
   if i==5 and t>4.1:
    a=min(1,(t-4.1)*1.3)
    im=cv.addWeighted(im,1-.93*a,np.full_like(im,(28,40,13)),a,0)
   for x0,y0,r,s in dust:
    x1=int((x0*W+13*math.sin(1.7*t+9*s))%W);y1=int((y0*H-t*(14+38*s))%H)
    cv.circle(im,(x1,y1),int(1+r*1.65),(82,149+int(70*s),236),-1,cv.LINE_AA)
  im=cv.multiply(im,shade,dtype=cv.CV_8U)
  a=rangefade(t,.05,4.4 if i==5 else duration-.05)
  paste(im,marks[i],a);paste(im,titles[i],a)
  if i==1:paste(im,desk,rangefade(t,6.4,9.6))
  if i==5:
   for item in [seal,brand,subtitle]:paste(im,item,rangefade(t,4.5,10))
  for j,sub in enumerate(subs[i]):paste(im,sub,rangefade(t,times[i][j]-.12,times[i][j+1]+.12))
  fade=rangefade(t,0,duration)
  if fade<1:im=cv.convertScaleAbs(im,alpha=fade)
  proc.stdin.write(im.tobytes())
 proc.stdin.close();assert proc.wait()==0
 print(i,flush=True)
for i in map(int,sys.argv[1:]):render(i)
