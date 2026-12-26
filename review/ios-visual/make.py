from PIL import Image,ImageDraw,ImageFont,ImageFilter
from math import *
from pathlib import Path
import numpy as np
S=3
root=Path('../../design-review')
out=Path('outputs')
cream='#fff5ed'; rose='#ffb6af'; gold='#eabd83'; muted='#d7bfc9'; plum='#301629'; line='#654657'; panel='#45293c'
def p(*a):return tuple(round(q*S) for q in a)
def box(x,y,w,h,c,r=0,b=None):d.rounded_rectangle(p(x,y,x+w,y+h),r*S,c,b,S)
def ln(a,c=line,w=1):d.line(p(*a),c,round(w*S),joint='curve')
def dot(x,y,r,c):d.ellipse(p(x-r,y-r,x+r,y+r),c)
def txt(x,y,s,n=17,c=None,f='s',a='m'):
 font=ImageFont.truetype('/usr/share/fonts/truetype/liberation/Liberation'+('Serif' if f in 'ri' else 'Sans')+'-'+dict(s='Regular',b='Bold',r='Regular',i='Italic')[f]+'.ttf',round(n*S))
 d.text(p(x,y),s,c or fg,font,anchor=a+'m')
def star(x,y,r,c=gold):
 d.polygon([p(x+r*cos(i*pi/4)*(1 if i%2==0 else .3),y+r*sin(i*pi/4)*(1 if i%2==0 else .3)) for i in range(8)],c)
def spray(x,y,k=1):
 for side in [-1,1]:
  for j in range(3):
   pts=[]
   for t in np.linspace(0,1,100):
    xx=13+75*t+j*9; yy=sin(t*pi)*(10+j*7)-t*8
    if j==2: yy=-yy*.68
    pts.extend([x+side*xx*k,y+yy*k])
   ln(pts,gold,.7);dot(*pts[-2:],1.7,gold)
  for i in range(4):
   xx=x+side*(41+11*i)*k; yy=y-(19-i*2)*k
   d.polygon([p(xx,yy),p(xx+side*3*k,yy-7*k),p(xx+side*11*k,yy-10*k),p(xx+side*7*k,yy-3*k)],rose)
 star(x,y,10*k);star(x,y-17*k,3*k)
def art(name,x,y,w,ang=0,crop=None):
 im=Image.open(root/(name+'.png')).convert('RGBA')
 if crop:im=im.crop(crop)
 im=im.resize(p(w,w*im.height/im.width),Image.Resampling.LANCZOS)
 if ang:im=im.rotate(ang,Image.Resampling.BICUBIC,expand=True)
 left=int(x*S-im.width/2);top=int(y*S-im.height/2)
 mask=Image.new('L',I.size);mask.paste(im.getchannel('A'),(left,top+21))
 I.paste('#110614',(0,0,*I.size),mask.filter(ImageFilter.GaussianBlur(30)).point(lambda v:int(v*.32)))
 I.paste(im,(left,top),im)
def base(bg=plum,c=cream):
 global I,d,fg
 fg=c;I=Image.new('RGB',p(402,874),bg);d=ImageDraw.Draw(I)
 if bg==plum:
  a=np.asarray(I).copy();Y,X=np.ogrid[:2622,:1206];v=np.exp(-((Y-1050)/745)**2-((X-455)/895)**2)*1.0
  I=Image.fromarray(np.clip(a+v[:,:,None]*[47,23,26]+np.random.default_rng(3).normal(0,1.45,v.shape)[:,:,None],0,255).astype('uint8'));d=ImageDraw.Draw(I)
 txt(55,31,'9:41',16,c,'b');box(139,11,124,37,'black',20)
 for i in range(4):box(289+i*4.7,36-4-i*2.5,3.4,4+i*2.5,c,1)
 for r in (4,7,10):d.arc(p(322-r,37-r,322+r,37+r),225,315,c,6)
 dot(322,36,1.5,c);box(338,25,24,12,None,4,c);box(340,27,19,8,c,2);box(363,29,2,4,c,1)
 box(135,860,132,5,c,3)
def nav(t,right=''):
 box(18,65,44,44,panel,22);ln([44,79,36,87,44,95],cream,2)
 txt(201,87,t,17,cream,'b');txt(379,87,right,16,rose,'b','r')
def tag(s,y):txt(201,y,s,12,gold,'b')
def btn(s,y=751,b=rose,c=plum):
 box(23,y,356,56,b,28);txt(201,y+28,s,18,c,'b')
def save(n):I.save(out/(n+'.png'))
base();txt(25,87,'Flourish',34,cream,'r','l');txt(374,87,'My pieces',17,rose,'b','r')
spray(201,201,1.35)
art('fiesta-ink',209,351,301,-11);art('folio-ink',179,363,298,9);art('briar-ink',202,395,327,-3)
txt(201,595,'In your words',42,cream,'r');txt(201,643,'A name, a wish, a little ink.',18,muted)
btn('New piece');save('01-Start')
base();nav('New piece','Done');txt(24,170,'Your words',37,cream,'r','l')
box(22,217,358,117,panel,16,line);txt(42,257,'Rose',29,cream,'s','l');ln([112,239,112,275],rose,2)
txt(25,368,'Frame',17,cream,'b','l');txt(376,368,'Landscape   19 × 11   ›',17,rose,'s','r');ln([25,398,377,398])
btn('Choose a style',451)
box(0,537,402,340,'#211c25',13)
for i,s in enumerate(['“Rose”','Roses','Rosemary']):txt(67+i*134,560,s,16)
for j,row in enumerate(['qwertyuiop','asdfghjkl','zxcvbnm']):
 for i,s in enumerate(row):
  x=201+(i-len(row)/2+.5)*40;box(x-17,584+j*54,34,45,'#59535e',6);txt(x,605+j*54,s,24)
for x,s in [(30,'⇧'),(372,'⌫')]:box(x-24,692,48,45,panel,6);d.text(p(x,714),s,cream,ImageFont.truetype('DejaVuSans.ttf',54),anchor='mm')
for x,w,s in [(5,90,'123'),(101,200,'space'),(307,90,'return')]:box(x,746,w,45,'#59535e',6);txt(x+w/2,768,s,16)
save('02-Words')
base();nav('Style','Help');tag('P R E V I E W    /    R O S E',166);art('jewel-phone',201,310,358)
txt(201,472,'Jewel',39,cream,'r');txt(201,514,'Uncial  ·  A gilded initial',17,muted)
txt(23,569,'Style samples',16,cream,'b','l')
for j,n in enumerate(['jewel','briar','fiesta','folio']):
 x=81+127*j
 if j==0:box(x-61,593,122,76,None,4,rose)
 art(n+'-phone',x,631,112);txt(x,693,n.title(),16,rose if j==0 else cream,'b' if j==0 else 's')
btn('Use Jewel');save('03-Style')
base();nav('Finishing touches','Help');tag('P R E V I E W',150);art('jewel-phone',201,292,358)
txt(24,470,'Pen speed',28,cream,'r','l');box(23,510,356,48,'#241322',14);box(26,513,174,42,'#765267',12)
for x,s in [(113,'Slow'),(290,'Regular')]:txt(x,535,s,17,cream,'b')
txt(24,595,'A slower stroke changes how ink settles.',17,cream,'s','l');txt(24,624,'You’ll see the difference after drying.',17,muted,'s','l')
spray(201,692,.65);btn('Write in ink');save('04-Pen')
base();nav('Making Rose');tag('P R E V I E W',205);art('jewel-phone',201,351,358)
for j in range(12):dot(201+13*cos(j*pi/6),545+13*sin(j*pi/6),2.3,tuple(int(v*(.35+.055*j)) for v in [255,190,165]))
txt(201,606,'Drying the ink',34,cream,'r');txt(201,653,'This may take a few minutes.',17,muted)
btn('Cancel and keep draft',751,panel,rose);save('05-Drying')
base();nav('Rose','Done');spray(201,207,1.12);art('jewel-slow-ink',201,383,378)
txt(201,566,'Saved to My pieces',18,cream,'b');txt(201,600,'Jewel   ·   Slow pen   ·   Dry ink',16,muted)
txt(201,702,'Edit a copy',17,rose,'b');btn('Share image');save('06-Finished')
base();nav('Making Rose');art('jewel-phone',201,312,358);tag('P R E V I E W',453)
txt(201,541,'Ink didn’t finish',33,cream,'r');txt(201,588,'Your draft is safe. No image was saved.',17,muted)
txt(201,702,'Return to draft',17,rose,'b');btn('Try again');save('07-Retry')
ink='#1f3431';red='#9f3c29'
base('#f5eee1',ink);txt(24,94,'Flourish',41,ink,'r','l');txt(374,96,'My pieces',16,red,'b','r')
ln([23,132,379,132],ink);txt(24,165,'THE SPECIMEN BOOK',13,red,'b','l');txt(378,165,'01 / 12',14,ink,'s','r')
txt(23,237,'A thank you',44,ink,'i','l');art('crest-ink',201,388,355)
txt(24,508,'I.   Crest',23,ink,'r','l');txt(377,508,'Personalize   ›',17,red,'b','r')
ln([23,546,379,546],ink);art('meadow-ink',201,641,352)
txt(24,745,'II.   Meadow',23,ink,'r','l');txt(377,745,'Personalize   ›',17,red,'b','r')
ln([23,778,379,778],ink);txt(201,811,'Browse occasions',17,red,'b');save('08-Book')
blue='#172555';yellow='#ffda63'
base('#c4d5fc',blue);txt(24,94,'Flourish',27,blue,'b','l');txt(377,94,'My pieces',17,blue,'b','r')
txt(201,181,'Make a little',37,blue,'b');txt(201,234,'noise!',60,blue,'b')
for x,y,r in [(56,226,16),(329,248,21),(312,144,10),(61,490,25),(347,485,11)]:star(x,y,r,'#ec502f')
art('fiesta-ink',201,374,342,6)
for i in range(5):dot(165+i*18,533,5 if i==1 else 3,blue if i==1 else '#798bb8')
txt(201,594,'Fiesta',26,blue,'b');txt(201,632,'Try a different mood',17,blue)
btn('Shuffle styles',682,yellow,blue);btn('Add my words',751,blue,cream);save('09-Party')
def board(ids,n,title,subs):
 global I,d,fg
 h=1140 if len(ids)==3 else 2160
 I=Image.new('RGB',p(1342,h),'#eee8df');d=ImageDraw.Draw(I);fg=plum
 txt(38,63,title,47,plum,'r','l');txt(1303,65,'F L O U R I S H     /     i P H O N E',15,plum,'b','r')
 for j,i in enumerate(ids):
  x=38+432*(j%3);y=121+1010*(j//3)
  im=Image.open(next(out.glob('%02d-*'%i)));m=Image.new('L',im.size);ImageDraw.Draw(m).rounded_rectangle((0,0,1205,2621),140,255)
  I.paste(im,p(x,y),m);txt(x,y+913,subs[j][0],25,plum,'b','l');txt(x,y+951,subs[j][1],19,plum,'s','l')
 I.resize((2684,2*h),Image.Resampling.LANCZOS).save(out/(n+'.jpg'),quality=94)
board([1,8,9],'Directions','Three ways in',[('Velvet   /   Words first','Begin with the person. Recommended.'),('Specimen book   /   Occasion first','Browse a collection of finished work.'),('Confetti   /   Play first','Shuffle until something feels right.')])
board(range(1,7),'Storyboard','Velvet    /    A piece for Rose',[('01    Begin','A small fan of finished pieces.'),('02    Compose','Keep the wording and frame intact.'),('03    Browse','Your proof above, samples below.'),('04    Tune','One decision about the pen.'),('05    Wait or cancel','Keep the proof until real ink settles.'),('06    Give','Share the dry image. Keep the original.')])
