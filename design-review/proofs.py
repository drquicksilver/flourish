"""Lay out untouched browser captures and measure colour after share-size resampling."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np
root=Path(__file__).parent
def board(file,title,sub,items,n,w,h):
    gap=24
    paper='#e9e5dc'
    fg='#172c2a'
    accent='#7a443a'
    im=Image.new('RGB',(n*(w+gap)+gap,120+((len(items)+n-1)//n)*(h+68)),paper)
    draw=ImageDraw.Draw(im)
    def label(x,y,s,size=16,col=fg):
        draw.text((x,y),s,font=ImageFont.truetype('DejaVuSans.ttf',size), fill=col)
    label(gap,19,title,30)
    label(gap,64,sub,16,accent)
    for i,(id,caption) in enumerate(items):
        src=Image.open(root/(id+'.png')).convert('RGB')
        x,y=gap+i%n*(w+gap),105+i//n*(h+68)
        src.thumbnail((w,h),Image.Resampling.LANCZOS)
        im.paste(src,(x+(w-src.width)//2,y))
        label(x,y+h+10,caption)
    im.save(root/(file+'.png'))
board('plans','01    /    Same greeting, five plans','Flourish    •    Flat black geometry at 380 px    /    Arrangement 3 plus a preset',[
('border-flat','01    Vine border   ·   Script'),
('crest-flat','02    Crest   ·   Deco'),
('pair-flat','03    Pair   ·   Italic'),
('meadow-flat','04    Meadow   ·   Book'),
('sprout-flat','05    From the words   ·   Uncial'),
('christmas-flat','06    Merry Christmas   ·   Script')],2,380,156)
names=['orchard','marquee','fizz']
board('editions','02    /    Three wide cards','Flourish    •    Native colour fallback    /    380 px share-size proofs',[(n+'-fallback',cap) for n,cap in zip(names,['Orchard    /    Script + teal','Marquee    /    Deco + navy','Fizz    /    Uncial + vermilion'])],3,380,133)
def lum(a):
    c=a/255
    return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)@np.array([.2126,.7152,.0722])
for f in sorted(root.glob('*.png')):
    if not f.stem.endswith(('-ink','-fallback')):continue
    im=Image.open(f).convert('RGB')
    a=np.asarray(im.resize((380,round(im.height*380/im.width)),Image.Resampling.LANCZOS))
    y=lum(a)
    paper=np.median(y[:4,:])
    core=np.percentile(y[:,115:265],1)
    print(f.stem,'centre p01 contrast',round((paper+.05)/(core+.05),2),'to 1')
board('settled','03    /    Dry ink','Flourish    •    Software WebGL    /    Reduced simulation grids',[(n+'-ink',n.title()) for n in ['pair','crest','graceful','meadow','orchard','marquee','fizz','orchard-first']],2,380,156)
