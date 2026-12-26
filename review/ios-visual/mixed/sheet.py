from PIL import Image,ImageDraw,ImageFont
im=Image.new('RGB',(1890,2840),'#ece7db')
d=ImageDraw.Draw(im)
green='#173934';red='#993c24'
def t(x,y,s,size=31,style='Sans-Regular',color=green):
 f=ImageFont.truetype('/usr/share/fonts/truetype/liberation/Liberation'+style+'.ttf',size)
 assert x+d.textlength(s,font=f)<1885
 d.text((x,y),s,color,f,anchor='lt')
def place(n,x,y,w):
 a=Image.open(n+'.png').convert('RGB')
 im.paste(a.resize((w,round(a.height*w/a.width)),Image.Resampling.LANCZOS),(x,y))
t(60,48,'F L O U R I S H      /      O R N A M E N T      •      F L A T   P R O O F S',24,'Sans-Bold',red)
t(57,106,'One swan, two sprigs',83,'Serif-Regular')
t(60,215,'A small change should stay small. In the first pair, only the rust sprig changes.')
for i,(head,sub) in enumerate([('A    Greeting by the water','A swan beside the name. The lower right stays open.'),('B    Replace just the daisy','The fern starts at the same point in the same ink.'),('C    Lift the name','The sprig clears both dots. The divider steps out.'),('D    Give the Z more room','A blossom balances the initial. The rule sits below it.')]):
 x=60+i%2*900;y=300+i//2*775
 place('ABCD'[i],x,y,868)
 t(x,y+650,head,42,'Serif-Regular')
 t(x,y+709,sub,28)
place('E',60,1850,645);place('/tmp/control',765,1850,426)
t(1250,1900,'E    A taller page',43,'Serif-Regular')
for j,s in enumerate(['The same five roles as A.', 'A new fit for 5 × 7 paper.', 'The bird stays left of Zoë.', 'The sprig stays upper right.']):t(1250,1978+j*47,s)
t(1250,2240,'Tap the sprig',43,'Serif-Regular')
for j,s in enumerate(['Choose the motif in place.', 'Keep the stem and ink.', 'Cancel restores the daisy.', 'Undo works after acceptance.']):t(1250,2319+j*47,s)
t(1250,2598,'14,562 pixels changed.',32,'Sans-Bold',red)
t(1250,2650,'All belonged to the sprig.',31)
im.save('Mixed.jpg',quality=96,subsampling=0)
