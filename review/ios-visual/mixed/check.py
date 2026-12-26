from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,itertools
from scipy.spatial import cKDTree
meta=json.load(open('measurements.json'))
results={}
def mask(i,k):
 return np.asarray(Image.open('masks/'+i+k+'.png'))[:,:,3]>0
for i,v in meta.items():
 w,h=v['W'],v['H'];roles=v['roles'];m={k:mask(i,k) for k in roles}
 assert roles['name']['text']=='Zoë' and roles['greeting']['text']=='For'
 assert roles['visitor']['box'][2]<roles['name']['box'][0]
 assert roles['sprig']['box'][0]>w*.6 and roles['sprig']['box'][3]<h*.4
 assert not any(a[int(h*1.5):,int(w*1.4):].any() for a in m.values())
 margin=min(min(x,y,w-r,h-b) for x,y,r,b in [a['box'] for a in roles.values()])
 assert margin>20
 points={k:np.argwhere(a) for k,a in m.items()}
 gaps={a+' to '+b:round(float(cKDTree(points[a]).query(points[b])[0].min()/2),2) for a,b in itertools.combinations(m,2)}
 assert min(gaps.values())>8,gaps
 results[i]=dict(edge=margin,gaps=gaps)
 print(i,margin,min(gaps.values()))
for i in 'BE':
 for k,r in meta['A']['roles'].items():
  if i=='B' and k=='sprig':continue
  assert {j:s for j,s in r.items() if j!='box'}=={j:s for j,s in meta[i]['roles'][k].items() if j!='box'}
  if i=='B':assert open('masks/A'+k+'.png','rb').read()==open('masks/B'+k+'.png','rb').read()
delta=np.any(np.asarray(Image.open('A.png'))!=np.asarray(Image.open('B.png')),axis=2)
assert 0<delta.sum() and not (delta & ~(mask('A','sprig')|mask('B','sprig'))).any()
results['changedPixelsAB']=int(delta.sum())
print('A to B',delta.sum(),'pixels changed, all in sprig')
json.dump(results,open('clearance.json','w'),indent=2)
