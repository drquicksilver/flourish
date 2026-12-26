from PIL import Image,ImageDraw,ImageFont,ImageFilter
from math import *
from pathlib import Path
S=3
root=Path(".");line="#ccc4b6";gold="#a04228";cream="#f6f2e9";plum="#203832"
def p(*a):return tuple(round(q*S) for q in a)
def box(x,y,w,h,c,r=0,b=None):d.rounded_rectangle(p(x,y,x+w,y+h),r*S,c,b,S)
def ln(a,c=line,w=1):d.line(p(*a),c,round(w*S),joint='curve')
def dot(x,y,r,c):d.ellipse(p(x-r,y-r,x+r,y+r),c)
def txt(x,y,s,n=17,c=None,f='s',a='m'):
 font=ImageFont.truetype('/usr/share/fonts/truetype/liberation/Liberation'+('Serif' if f in 'ri' else 'Sans')+'-'+dict(s='Regular',b='Bold',r='Regular',i='Italic')[f]+'.ttf',round(n*S))
 d.text(p(x,y),s,c or fg,font,anchor=a+'m')
def star(x,y,r,c=gold):
 d.polygon([p(x+r*cos(i*pi/4)*(1 if i%2==0 else .3),y+r*sin(i*pi/4)*(1 if i%2==0 else .3)) for i in range(8)],c)
def art(name,x,y,w,ang=0,crop=None):
 im=Image.open(root/(name+'.png')).convert('RGBA')
 if crop:im=im.crop(crop)
 im=im.resize(p(w,w*im.height/im.width),Image.Resampling.LANCZOS)
 if ang:im=im.rotate(ang,Image.Resampling.BICUBIC,expand=True)
 left=int(x*S-im.width/2);top=int(y*S-im.height/2)
 mask=Image.new('L',I.size);mask.paste(im.getchannel('A'),(left,top+21))
 I.paste('#110614',(0,0,*I.size),mask.filter(ImageFilter.GaussianBlur(30)).point(lambda v:int(v*.17)))
 I.paste(im,(left,top),im)
def base(bg=plum,c=cream):
 global I,d,fg
 fg=c;I=Image.new('RGB',p(402,874),bg);d=ImageDraw.Draw(I)
 txt(55,31,'9:41',16,c,'b');box(139,11,124,37,'black',20)
 for i in range(4):box(289+i*4.7,36-4-i*2.5,3.4,4+i*2.5,c,1)
 for r in (4,7,10):d.arc(p(322-r,37-r,322+r,37+r),225,315,c,6)
 dot(322,36,1.5,c);box(338,25,24,12,None,4,c);box(340,27,19,8,c,2);box(363,29,2,4,c,1)
 box(135,860,132,5,c,3)
def start(dark=False):
 global bg,sub,accent,rule,white
 bg,sub,accent,rule,white=('#19221f','#c0c6bf','#ffac8f','#43514a','#29332f') if dark else (cream,'#61645d','#9b3e26','#cdc9bd','#fffdf8')
 base(bg,cream if dark else plum)
def save(n):
 box(135,860,132,5,fg,3);I.save('screens/'+n+'.png')
def l(y,s,n=17,c=None,f='s',x=23):txt(x,y,s,n,c,f,'l')
def r(y,s,n=17,c=None,f='s',x=379):txt(x,y,s,n,c,f,'r')
def button(s,y=763):
 box(22,y,358,55,fg,28);txt(201,y+27,s,18,bg,'b')
def nav(t='Studio',back='Pieces',action=''):
 ln([31,80,23,88,31,96],accent,2);l(88,back,17,accent,x=40);txt(201,88,t,17,fg,'b');r(88,action,17,accent)
def check(x,y):
 dot(x,y,11,accent);ln([x-5,y,x-1,y+4,x+6,y-4],white,2)
def shelf(done=False):
 start();l(96,'Flourish',42,fg,'r');r(96,'Select',17,accent)
 ln([23,135,379,135],fg)
 box(22,156,358,43,'#e9e5da',13)
 d.ellipse(p(37,168,50,181),None,sub,5);ln([49,180,55,186],sub,2);l(177,'Search pieces',17,sub,x=65)
 l(239,'My pieces',27,fg,'r');r(239,'Recent',16,accent,x=360);ln([368,237,373,242,378,237],accent,1.7)
 items=[('dry','Thank you · Alice','Just now'),('../../../design-review/briar-ink','With love','Yesterday'),('../../../design-review/fiesta-ink','Hooray','Monday'),('../../../design-review/jewel-ink','Rose','Friday'),('../../../design-review/fizz-ink','Cheers','12 May')]
 for j,(file,title,date) in enumerate(items[0 if done else 1:][:4]):
  x=22+186*(j%2);y=342+216*(j//2)
  art(file,x+86,y,172);l(y+91,title,17,fg,'b',x);l(y+116,date,15,sub,'s',x)
 button('+   New piece');save('10-Pieces' if done else '01-Home')
def proof():
 nav(action='Undo');l(139,'Flat preview',15,sub);r(139,'7 × 5 in',15,sub)
 art('folio-proof',201,307,358)
def studio(dark=False):
 start(dark);proof()
 l(486,'Your words',15,sub,'b');r(486,'Edit',17,accent)
 l(526,'Thank you',24,fg,'r');l(554,'Alice',24,fg,'r')
 ln([22,592,380,592],rule)
 for j,(t,v) in enumerate([('Style','Folio'),('Ink','Navy + rust'),('Frame','7 × 5 in')]):
  x=82+j*119
  if j==0:txt(x,635,'Aa',30,accent,'i')
  if j==1:dot(x-6,636,11,'#284576');dot(x+7,636,10,'#ca5728')
  if j==2:box(x-15,625,30,21,None,1,accent);box(x-12,628,24,15,None,1,accent)
  if j:ln([x-60,620,x-60,706],rule)
  txt(x,674,t,17,fg,'b');txt(x,699,v,15,sub)
 button('Write in ink');save('12-Dark' if dark else '03-Studio')
def sheet(t):
 start();proof();box(0,478,402,450,white,26);box(181,487,40,5,rule,3)
 l(522,'Cancel',17,accent);txt(201,522,t,18,fg,'b');r(522,'Done',17,accent,'b')
 ln([0,554,402,554],rule)
def rows(labels):
 for j,(a,b) in enumerate(labels):
  y=605+90*j;l(y-11,a,18,fg,'b',129);l(y+13,b,15,sub,'s',129)
  if j==0:check(361,y)
  if j<2:ln([129,y+45,402,y+45],rule)
shelf()
start();nav('Your words','Pieces','Done')
art('folio-proof',201,222,249);txt(201,336,'Flat preview   ·   Folio   ·   7 × 5 in',15,sub)
box(21,376,360,117,white,15,rule);l(409,'Thank you',23,fg,'s',38);l(439,'Alice',23,fg,'s',38);ln([90,425,90,452],accent,2)
box(0,536,402,360,'#d6d9df',12)
for i,s in enumerate(['“Alice”','Alice','Alice’s']):txt(67+i*134,560,s,16)
for j,row in enumerate(['qwertyuiop','asdfghjkl','zxcvbnm']):
 for i,s in enumerate(row):
  x=201+(i-len(row)/2+.5)*40;box(x-17,584+j*54,34,45,white,6);txt(x,605+j*54,s,24)
for x,s in [(30,'⇧'),(372,'⌫')]:box(x-24,692,48,45,rule,6);d.text(p(x,714),s,fg,ImageFont.truetype('DejaVuSans.ttf',54),anchor='mm')
for x,w,s in [(5,90,'123'),(101,200,'space'),(307,90,'return')]:box(x,746,w,45,white,6);txt(x+w/2,768,s,16)
save('02-Words')
studio()
sheet('Style');rows([('Folio','Chancery'),('Pair','Italic'),('Crest','Deco')])
for j,n in enumerate(['folio','pair','crest']):art(n+'-proof',67,605+j*90,84)
save('04-Style')
sheet('Ink');rows([('Navy + rust','Two inks'),('Walnut','One ink'),('Crimson + gold','Two inks')])
for j,colors in enumerate([['#254372','#c85b29'],['#704025'],['#942837','#c59a36']]):
 for i,c in enumerate(colors):dot(67+(i-(len(colors)-1)/2)*29,605+90*j,19,c)
save('05-Ink')
sheet('Frame');rows([('7 × 5 in','Landscape'),('5 × 7 in','Portrait'),('Square','1 : 1   ·   Share')])
for j,(w,h) in enumerate([(56,40),(40,56),(46,46)]):
 x=67-w/2;y=605+90*j-h/2;box(x,y,w,h,cream,1,fg);box(x+4,y+4,w-8,h-8,None,0,rule)
save('06-Frame')
for phase in ['Writing','Drying','Finished','Retry']:
 start()
 if phase=='Finished':nav('','Pieces','Done')
 else:l(88,'Cancel' if phase!='Retry' else 'Studio',17,accent)
 txt(201,175,{'Writing':'Writing','Drying':'Drying','Finished':'Thank you · Alice','Retry':'Ink didn’t finish'}[phase],37,fg,'r')
 txt(201,221,'Flat preview' if phase=='Retry' else 'Folio   ·   Navy + rust   ·   7 × 5 in',16,sub)
 art(dict(Writing='writing',Drying='folio-proof',Finished='dry',Retry='folio-proof')[phase],201,419,378)
 if phase in ['Writing','Drying']:
  for j in range(10):
   x=201+12*cos(j*pi/5);y=617+12*sin(j*pi/5);dot(x,y,2.3,tuple(int(v*(1-j/12)+k*j/12) for v,k in zip([218,210,196],[38,59,48])))
  txt(201,665,'Writing Alice…' if phase=='Writing' else 'Showing the flat preview',18,fg,'b')
  txt(201,696,'This can take a few minutes.',17,sub)
  txt(201,790,'Hide animation' if phase=='Writing' else 'Cancel and keep draft',18,accent,'b')
 elif phase=='Finished':
  check(123,627);txt(215,627,'Saved to My pieces',17,fg,'b')
  txt(201,716,'Edit a copy',17,accent,'b');button('Share image')
 else:
  txt(201,629,'Your draft is safe.',19,fg,'b');txt(201,663,'No finished image was saved.',17,sub);txt(201,718,'Return to studio',17,accent);button('Try again')
 save(dict(Writing='07-Writing',Drying='08-Drying',Finished='09-Finished',Retry='11-Retry')[phase])
shelf(True);studio(True)
# Reading order is the short route first. Sheet states are independent.
I=Image.new('RGB',p(1814,3280),'#e6e1d7');d=ImageDraw.Draw(I);fg=plum
l(69,'Flourish    /    The paper studio',52,fg,'r',52)
r(74,'i P H O N E     •     S T U D Y   0 2',17,gold,'b',1758)
for j,(heading,group) in enumerate([
 ('From the shelf to the pen',[(1,'New or saved'),(2,'Enter two lines'),(3,'Edit in place'),(7,'Watch the pen')]),
 ('Finish and return',[(8,'Wait with motion hidden'),(9,'Share the dry image'),(10,'Find the saved piece'),(11,'If rendering fails')]),
 ('Optional studio views',[(4,'Choose a hand'),(5,'Try another ink'),(6,'Change the frame'),(12,'System dark appearance')])]):
 y=132+1042*j
 ln([53,y,1761,y],fg)
 l(y+41,heading,32,fg,'i',53)
 for k,(i,label) in enumerate(group):
  x=52+436*k;im=Image.open(next(Path('screens').glob('%02d-*'%i)));assert im.size==p(402,874)
  mask=Image.new('L',im.size);ImageDraw.Draw(mask).rounded_rectangle((0,0,1205,2621),144,255)
  I.paste(im,p(x,y+86),mask)
  l(y+997,label,21,fg,'b',x+4)
I.resize((3628,6560),Image.Resampling.LANCZOS).save('Studio.jpg',quality=95)
