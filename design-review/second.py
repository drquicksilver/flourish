"""Build comparison sheets directly from captured browser canvases."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
root=Path(__file__).parent
def sheet(filename,title,subtitle,items,width,heights):
    cols=len(items[0])
    gap=24
    img=Image.new('RGB',((width+gap)*cols+gap,123+sum(heights)+66*len(heights)),'#e9e5dc')
    draw=ImageDraw.Draw(img)
    def label(x,y,s,size=16,col='#172c2a'):
        draw.text((x,y),s,font=ImageFont.truetype('DejaVuSans.ttf',size),fill=col)
    label(gap,19,title,30)
    label(gap,64,subtitle,16,'#7a443a')
    y=107
    for row,h in zip(items,heights):
        for i,(file,caption) in enumerate(row):
            src=Image.open(root/(file+'.png')).convert('RGB')
            src.thumbnail((width,h),Image.Resampling.LANCZOS)
            x=gap+i*(width+gap)
            img.paste(src,(x+(width-src.width)//2,y+(h-src.height)//2))
            label(x,y+h+10,caption)
        y+=h+66
    img.save(root/(filename+'.png'))
def contrast(file):
    a=np.asarray(Image.open(root/(file+'.png')).convert('RGB'))/255
    y=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)@np.array([.2126,.7152,.0722])
    paper=np.median(y[:4,:])
    return round((paper+.05)/(np.percentile(y[:,115:265],1)+.05),2)
names=['folio','jewel','briar','fiesta']
sheet('revisions','04    /    Changing the frame','Native colour fallback    •    Desktop cards reduced to 380 px',[
[('v1/jewel-fallback','Closed frame   /   Alice'),('jewel-fallback','Open frame   /   Rose')],
[('v1/briar-fallback','Two colours   /   floating flower'),('briar-fallback','One phrase   /   attached flower')],
[('v1/fiesta-fallback','Low bunting'),('fiesta-fallback','Raised bunting')]],380,[133]*3)
sheet('quiet','05    /    Making room for the recipient','Arrangement 3    •    Native colour fallback    /    Each card is 380 px wide',[
[(key+'0-compare','Original   /   '+cap),('v1/'+key+'1-compare','Quiet   /   first pass'),(key+'1-compare','Quiet   /   revised')]
for key,cap in [('short','Jo'),('long','Alexandria'),('tall','Leo')]],380,[165,165,532])
sheet('dedications','06    /    Four dedications','Finished ink    •    Software WebGL    /    380 px canvases, reduced simulation grids',[
[('folio-ink','Folio    /    Chancery'),('jewel-ink','Jewel    /    Uncial')],
[('briar-ink','Briar    /    Script'),('fiesta-ink','Fiesta    /    Book')]],380,[250,220])
sheet('ink-check','07    /    Same geometry, two finishes','Phone viewport    •    Native colour fallback at left    /    Simulated ink at right',[
[(n+'-'+mode,n.title()+'    /    '+caption+'    /    '+str(contrast(n+'-'+mode))+':1') for mode,caption in [('phone','flat'),('ink','dry')]] for n in names],380,[250,220,220,220])
sheet('timing','08    /    What stripes the R?','Jewel    •    Same grid and paths    /    Three settled ink proofs',[[('jewel-ink','90 mm/s    /    standard overlap'),('jewel-slow-ink','45 mm/s    /    standard overlap'),('jewel-single-ink','90 mm/s    /    no overlap')]],380,[220])
for n in ('jewel','jewel-slow','jewel-single'):
    a=np.asarray(Image.open(root/(n+'-ink.png')))[81:115,106,0].astype(int)
    print(n,'minima',81+np.where((a[1:-1]<140)&(a[1:-1]<a[:-2])&(a[1:-1]<a[2:]))[0]+1,'range',a.min(),a.max(),'sd',a.std().round(2))
sheet('late-main','09    /    New on main','a05726b    •    Native colour fallback    /    380 px viewport',[[('panel-phone','Jo    /    Knotwork and vine'),('filigree-phone','Noel    /    Gold filigree')],[('ruled-phone','Olivia    /    Ruled frame'),('looped-phone','With love    /    Looped wreath')]],380,[220,220])
