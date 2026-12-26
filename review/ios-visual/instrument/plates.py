from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json,math
recipes=json.load(open('recipes.json'))
bounds=json.load(open('bounds.json'))
ink='#17382f';red='#963723';sub='#585e53'
def text(x,y,s,n=29,f='Sans-Regular',c=ink):
 font=ImageFont.truetype('/usr/share/fonts/truetype/liberation/Liberation'+f+'.ttf',n)
 assert x+d.textlength(s,font)<I.width
 d.text((x,y),s,c,font,'lt')
def start(w,h,title,desc,n):
 global I,d
 I=Image.new('RGB',(w,h),'#ede9df');d=ImageDraw.Draw(I)
 text(56,49,'F L O U R I S H     /     '+n+'      •      F L A T   P R O O F S',24,'Sans-Bold',red)
 text(54,106,title,74,'Serif-Regular')
 text(56,205,desc,31,'Sans-Regular',sub)
def art(i,x,y,w):
 im=Image.open('proofs/%02d.png'%i)
 I.paste(im.resize((w,round(w*5/7)),Image.Resampling.LANCZOS),(x,y))
def save(name):
 I.save(name+'.jpg',quality=95,subsampling=0)
labels=['Name first','A tall opening','A crown of daisies','A shared left edge','A formal enclosure','Across the diagonal','Three measured beats','The greeting leads','A low garden','A return to the left','One decorated margin','A single breath']
for startid in [0,6]:
 start(1660,2260,'One message, many shapes','Thank you Alice   /   Same paper, same two roles, different decisions.',str(1+startid//6).zfill(2))
 for j in range(6):
  i=startid+j;x=56+785*(j%2);y=289+655*(j//2)
  art(i+1,x,y,758);text(x,y+572,'%02d    '%(i+1)+labels[i],35,'Serif-Regular')
 save('Range-'+str(startid//6+1))
 if startid==0:top=I
 else:
  wide=Image.new('RGB',(3320,2260));wide.paste(top);wide.paste(I,(1660,0));wide.save('Range.jpg',quality=95)
pairs=[(1,13,'Page fill','85% to 56%'),(15,14,'Alignment','Centre to right'),(1,15,'Name size','1.55× to 0.63×'),(1,16,'Accent','Name to greeting'),(1,17,'Placement','Corners to border'),(1,18,'Density','Three stems to one'),(1,24,'Name hand','Chancery to Book'),(1,23,'Accent','Name to neither')]
for n in range(2):
 start(1450,2610,'Change one thing','Each row keeps every other input fixed. The text refits as needed.','0'+str(3+n))
 for j,(a,b,title,change) in enumerate(pairs[n*4:n*4+4]):
  delta=set(k for k in recipes['%02d'%a]|recipes['%02d'%b] if recipes['%02d'%a].get(k)!=recipes['%02d'%b].get(k))
  assert len(delta)==1
  y=280+574*j
  text(54,y,title,39,'Serif-Regular');text(720,y+4,change,29,'Sans-Regular',red)
  art(a,54,y+62,660);art(b,736,y+62,660)
 save('Pairs-'+str(n+1))
start(1450,2210,'Where the rules bend','Left is the original setting. Right is a proposed adjustment.','05')
for j,(a,b,title,caption,caption2) in enumerate([(19,21,'Jo   /   Raise the name','A short name leaves room around it. Keep that air or increase emphasis.','Here the name grows from 1.55× to 2.2×. The hand stays intact.'),(20,22,'Alexandria   /   Return space to the words','The greeting falls to 66 units. Offer to remove flowers and use more paper.','At 1.1× emphasis and full fill, the greeting reaches 163 units.'),(1,25,'Alice   /   A weak adjustment','Two lines of similar width barely move when aligned right.','Deprioritize this suggestion. Keep it available for deliberate edits.')]):
 y=280+j*640;text(54,y,title,37,'Serif-Regular');art(a,54,y+56,630);art(b,740,y+56,630);text(54,y+528,caption);text(54,y+571,caption2,28,'Sans-Regular',sub)
save('Limits')
start(1890,1380,'Choose what can change','Touch prototype   /   Pinned choices survive a variation. The physical fit may move.','06')
for j,name in enumerate(['Layout','Ink','Ornament','Vary']):
 im=Image.open(name+'.png');assert im.size==(1206,2622)
 x=50+j*451;I.paste(im.resize((432,939),Image.Resampling.LANCZOS),(x,295));text(x,1280,['01   Set hierarchy','02   Move the accent','03   Add a border','04   Vary free choices'][j],30)
save('Instrument')
for key,report in bounds.items():
 boxes=report['boxes']
 assert ' '.join(b['text'] for b in boxes)=='Thank you '+recipes[key].get('name','Alice')
 for i,a in enumerate(boxes):
  assert 0<a['X']<a['X']+a['w']<1000 and 0<a['Y']<a['Y']+a['h']<715
  for b in boxes[i+1:]:
   assert a['X']+a['w']<b['X'] or a['Y']+a['h']<b['Y']
print('Checked',len(bounds),'sets of text bounds and 8 isolated edits')
