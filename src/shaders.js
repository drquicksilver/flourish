// Shaders. The grid's state is one texture:
//   R film of water, G pigment in the film, B water in the paper, A pigment in the paper
// Two more keep it company: how much of each cell is covered, and how much of each ink it holds (one channel per ink)
import { TILE, TILE_NIBS } from './paper.js';

export const QUAD = '#version 300 es\nin vec4 a;out vec2 q;void main(){q=a.xy*.5+.5;gl_Position=vec4(a.xy,0.,1.);}';

export const GEO =
  '#version 300 es\nin vec4 a;uniform vec4 v;out vec2 s;void main(){s=a.zw;gl_Position=vec4((a.xy-v.xy)*v.zw,0.,1.);}';

// the same, carrying how much of the second ink is under each part of the nib
export const GEO_TINT =
  '#version 300 es\nin vec4 a;in float tint;uniform vec4 v;out vec3 s;void main(){s=vec3(a.zw,tint);gl_Position=vec4((a.xy-v.xy)*v.zw,0.,1.);}';

export const FLAT =
  '#version 300 es\nprecision mediump float;in vec2 s;uniform vec4 c;uniform float m;out vec4 o;void main(){vec3 k=mix(vec3(.93,.25,.1),vec3(.1,.22,.75),smoothstep(.1,1.,s.x));o=vec4(mix(c.rgb,k,m),c.a);}';

export const FILM =
  '#version 300 es\nprecision mediump float;in vec3 s;uniform float wet;out vec4 o;void main(){o=vec4(s.y*wet*.4,1.,s.z,1.);}';

// The paper at a place on the page. Spots would give away that the tile repeats, so on spotted paper a bigger pattern, turned
// so that it never lines up, decides which of them are there
const SHEET = `vec4 sheet(vec2 w){vec4 t=texture(P,w/across);
  if(weak>0.)t.a=1.-(1.-t.a)*smoothstep(.45,.57,textureLod(P,mat2(.8,.6,-.6,.8)*w/(across*1.7)+.31,0.).b);return t;}`;

export const STEP = `#version 300 es
precision highp float;precision highp sampler2D;
in vec2 q;layout(location=0) out vec4 o;layout(location=1) out vec4 oc;layout(location=2) out vec4 oi;uniform sampler2D S,N,P,C,I;uniform vec4 slot,second,held;uniform float tick;uniform vec2 e,org,ext,grain;uniform float dt,kf,kp,tooth,soak,bleed,dry,across,reach,weak,carried,pool,between;
// Cells are read exactly. A filtered lookup is rounded, and that leaks a little ink sideways on every step
vec4 at(sampler2D f,ivec2 d){return texelFetch(f,clamp(ivec2(gl_FragCoord.xy)+d,ivec2(0),textureSize(f,0)-1),0);}
${SHEET}
vec4 pap(vec2 u){return sheet(org+u*ext);}
vec4 flow(vec4 c,vec4 n,vec4 pc,vec4 pn,float ease){
  // film: levels out where both cells are wet; a dry cell is only invaded if the film is deep enough to break its edge
  float pin=1.15+.35*(pc.r+pn.r),lo=min(c.r,n.r),hi=max(c.r,n.r);
  float g=max(smoothstep(.01,.09,lo),.3*smoothstep(pin,pin*1.5,hi))*max(1.-1.7*reach,0.); // raw paper drinks it before it can level
  // a neighbour can take at most 24% of what a cell holds, so the four together can never overdraw it
  float f=clamp(kf*g*(n.r-c.r+pool*(pn.r-pc.r)*smoothstep(.0,.3,lo)),-.24*c.r,.24*n.r);vec4 d=f>0.?n:c;float gp=clamp(f*min(d.g/max(d.r,.03),3.),-.24*c.g,.24*n.g);
  // paper: water creeps along the fibres while the sheet is above saturation, and carries some pigment
  // where the size has failed it takes less to set the water moving, and it goes further
  float open=weak*(1.-(pc.a+pn.a)*.5),th=max(.02,.34-.27*bleed-.05*reach-.3*open),cd=mix(between,1.9,smoothstep(.1,.75,(pc.g+pn.g)*.5))*(.5+(pc.b+pn.b)*.5)*ease,k=kp*cd;
  // a cell has four neighbours, so past a quarter each the damp would overshoot and break up into a chequerboard
  k=max(k,min(.2,k+open*.3));if(reach+weak>0.)k=min(k,.2);
  float h=clamp(k*(max(n.b-th,0.)-max(c.b-th,0.)),-.24*c.b,.24*n.b);d=h>0.?n:c;
  return vec4(f,gp,h,clamp(h*min(d.a/max(d.b,.03),mix(2.,1.,reach))*carried*mix(1.,smoothstep(0.,.12,min(c.b,n.b)),reach),-.24*c.a,.24*n.a));}
// pigment that moves takes with it the mixture of inks of the cell it leaves
vec4 share(vec4 v){float s=v.r+v.g+v.b+v.a;return s>1e-5?v/s:vec4(0.);}
// in the paper, grains stay behind and only what is dissolved goes with the water
vec4 loose(vec4 F,vec4 own,vec4 other){F.a*=dot(F.a>0.?other:own,1.-held);return F;}
vec4 carry(vec4 F,vec4 own,vec4 other){return (F.g>0.?other:own)*F.g+share((F.a>0.?other:own)*(1.-held))*F.a;}
void main(){
  vec2 ex=vec2(e.x,0.),ey=vec2(0.,e.y);
  vec4 c=at(S,ivec2(0,0)),p=pap(q),l=at(S,ivec2(-1,0)),r=at(S,ivec2(1,0)),b=at(S,ivec2(0,-1)),t=at(S,ivec2(0,1));
  vec4 nb=at(N,ivec2(0,0)),cv=at(C,ivec2(0,0));float film=nb.r*2.5/max(nb.g,.1);
  vec4 inks=at(I,ivec2(0,0)),own=share(inks),il=share(at(I,ivec2(-1,0))),ir=share(at(I,ivec2(1,0))),ib=share(at(I,ivec2(0,-1))),it=share(at(I,ivec2(0,1)));
  vec4 Fl=loose(flow(c,l,p,pap(q-ex),grain.x),own,il),Fr=loose(flow(c,r,p,pap(q+ex),grain.x),own,ir),Fb=loose(flow(c,b,p,pap(q-ey),grain.y),own,ib),Ft=loose(flow(c,t,p,pap(q+ey),grain.y),own,it);
  vec4 n=max(c+Fl+Fr+Fb+Ft,0.);
  inks=max(inks+carry(Fl,own,il)+carry(Fr,own,ir)+carry(Fb,own,ib)+carry(Ft,own,it),0.);
  // where two wet cells hold different inks, the inks change places a little: colours mingle, but no pigment is moved
  inks+=kf*1.1*(min(c.g,l.g)*smoothstep(.02,.25,min(c.r,l.r))*(il-own)+min(c.g,r.g)*smoothstep(.02,.25,min(c.r,r.r))*(ir-own)
    +min(c.g,b.g)*smoothstep(.02,.25,min(c.r,b.r))*(ib-own)+min(c.g,t.g)*smoothstep(.02,.25,min(c.r,t.r))*(it-own));inks=max(inks,0.);
  // thirsty paper drinks its cell dry, so one the nib only half covers must get half the ink or the edge would show the grid
  float open=clamp(max(reach*1.7,weak*(1.-p.a)*1.4),0.,1.);film*=mix(1.,clamp(nb.g,0.,1.),open);
  // the nib tops the film up to its own level; a thin film misses the hollows of the paper
  float touch=smoothstep(.0,.16,film-tooth*(1.-p.r)*1.05),add=max(film-n.r,0.)*touch*step(.05,nb.g);n.r+=add;n.g+=add;oi=inks+mix(slot,second,clamp(nb.b/max(nb.g,.1),0.,1.))*add;
  // coverage keeps the edge's true position inside a cell; ink that breaks out of the stroke adds its own
  float laid=max(cv.g,nb.g*touch),cl=at(C,ivec2(-1,0)).r,cr=at(C,ivec2(1,0)).r,cb=at(C,ivec2(0,-1)).r,ct=at(C,ivec2(0,1)).r;
  float shown=max(cv.r,laid);if(laid<.004)shown=max(shown,smoothstep(.05,.5,n.r));shown=max(shown,max(min(cl,cr),min(cb,ct))*.98);
  float A=min(n.r,(soak+1.4*weak*(1.-p.a))*(.5+p.b*.5+p.g*(.08+.8*bleed))*max(1.-n.b,0.)*dt),k=n.r>0.?min(n.g/n.r,mix(3.,15.,open))*A:0.;k=min(k,n.g)*mix(shown,1.,open);n+=vec4(-A,-k,A,k);
  // edges dry fastest, which draws ink outwards and leaves a darker rim
  // looked for in eight directions, or slanted strokes would dry in steps along the grid
  vec2 e3=e*3.,e2=e*2.12;
  vec4 w=vec4(texture(C,q-vec2(e3.x,0.)).r,texture(C,q+vec2(e3.x,0.)).r,texture(C,q-vec2(0.,e3.y)).r,texture(C,q+vec2(0.,e3.y)).r);
  vec4 v=vec4(texture(C,q+e2).r,texture(C,q-e2).r,texture(C,q+vec2(e2.x,-e2.y)).r,texture(C,q+vec2(-e2.x,e2.y)).r);
  float edge=dot(2.-w-v,vec4(.125));
  n.r-=dt/dry*(.75+3.4*(1.-.85*reach)*edge);n.b-=dt/dry*.8/(1.+1.4*reach+1.5*weak*(1.-p.a));if(n.r<.004)n.r=0.;if(n.b<.004)n.b=0.;
  // how long it has been dry, from 0 to 1. Eight bits are too coarse for such small additions, so they are rounded at random
  float age=cv.b;if(nb.g>.05||n.r>.05)age=0.;else age+=dt/dry*1.4;
  oc=vec4(shown,laid,(floor(age*255.+fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+tick)*43758.547))+.01)/255.,1.);
  o=n;}`;

export const SHOW = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
in vec2 q;out vec4 o;uniform sampler2D S,P,C,I;uniform vec2 org,ext,cen,half_;uniform vec3 base;uniform vec4 rule;uniform vec3 stain;uniform float tooth,strength,px,across,cloud,fibre;
// for each ink: absorbance and paleness; body colour and opacity; colour of its reflection and scatter; what that turns to; glow, flash, tightness, sparks
uniform vec4 K[4],body[4],glint[4],turn[4],sheen[4];uniform vec2 L;uniform vec3 eye;uniform float soak,finish,shed,weak;
${SHEET}
vec4 st(vec2 w){vec2 u=(w-org)/ext;if(u.x<=0.||u.y<=0.||u.x>=1.||u.y>=1.)return vec4(0.);return texture(S,u);}
float cov(vec2 u){if(u.x<=0.||u.y<=0.||u.x>=1.||u.y>=1.)return 0.;return texture(C,u).r;}
// coverage through a smooth cubic filter, so its half-way contour is a curve and not a staircase
float edgeAt(vec2 w){vec2 z=vec2(textureSize(C,0)),t=(w-org)/ext*z-.5,f=fract(t),i=t-f;
  vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,c=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,d=f*f*f/6.,g0=a+b,g1=c+d,h0=(i-.5+b/g0)/z,h1=(i+1.5+d/g1)/z;
  return g0.y*(g0.x*cov(h0)+g1.x*cov(vec2(h1.x,h0.y)))+g1.y*(g0.x*cov(vec2(h0.x,h1.y))+g1.x*cov(h1));}
// ink amounts: a smooth 3x3 filter. e ignores empty cells, so ink keeps its strength right up to the edge; b is the plain blur
void inkAt(vec2 w,out vec4 e,out float b,out vec4 mixture){e=vec4(0.);b=0.;mixture=vec4(1.,0.,0.,0.);vec4 mx=vec4(0.);ivec2 z=textureSize(S,0);vec2 t=(w-org)/ext*vec2(z),c=floor(t),f=t-c-.5;if(t.x<2.||t.y<2.||t.x>float(z.x)-2.||t.y>float(z.y)-2.)return;
  vec2 wt[3];wt[0]=.5*(.5-f)*(.5-f);wt[1]=.75-f*f;wt[2]=.5*(.5+f)*(.5+f);float k=1e-5;
  for(int j=0;j<3;j++)for(int i=0;i<3;i++){vec4 s=texelFetch(S,ivec2(c)+ivec2(i-1,j-1),0);float a=wt[i].x*wt[j].y,o=a*smoothstep(.02,.2,s.g+s.a);e+=s*o;k+=o;b+=a*s.a;mx+=a*texelFetch(I,ivec2(c)+ivec2(i-1,j-1),0);}e/=k;float t4=mx.r+mx.g+mx.b+mx.a;if(t4>1e-5)mixture=mx/t4;}
// two numbers from 0 to 1 for a place on the page. They belong to the page, so flakes stay put when the camera moves
vec2 rnd(ivec2 c){uvec2 v=uvec2(c)*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;return vec2(v>>8u)/16777216.;}
vec2 drift(vec2 w){ivec2 i=ivec2(floor(w));vec2 f=fract(w);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+ivec2(1,0)),f.x),mix(rnd(i+ivec2(0,1)),rnd(i+ivec2(1,1)),f.x),f.y)-.5;}
// the flake that covers this place: which way it leans, and a number of its own
vec3 flake(vec2 w){ivec2 i=ivec2(floor(w)),k=i;float near=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 c=i+ivec2(x,y);vec2 d=vec2(c)+rnd(c)-w;float l=dot(d,d);if(l<near){near=l;k=c;}}vec2 a=rnd(k+977),b=rnd(k-1291);return vec3(a+b-1.,rnd(k+53).x);}
float skin(vec2 w){vec2 u=(w-org)/ext;return cov(u)*min(st(w).r,1.6);}
void main(){
  vec2 w=cen+(q*2.-1.)*half_;vec4 p=sheet(w);float d=.7*float(${TILE_NIBS})/float(${TILE});
  vec2 pg=vec2(texture(P,(w+vec2(d,0.))/across).r-texture(P,(w-vec2(d,0.))/across).r,texture(P,(w+vec2(0.,d))/across).r-texture(P,(w-vec2(0.,d))/across).r);
  // paper nudges the edge a little, in patches: broad wander plus a trace of tooth, none of it tied to the grid
  vec3 n1=textureLod(P,w/3.7,1.).rgb,n2=textureLod(P,w/8.3+.37,1.5).rgb;
  vec2 nudge=((n1.rb-.5)*.02+(n2.br-.5)*.03)*(.18+tooth)*smoothstep(.25,.75,n2.g+p.b*.6);
  float cvr=edgeAt(w+nudge),aa=clamp(fwidth(cvr)*.75,.03,.5),m=smoothstep(.5-aa,.5+aa,cvr),soaked;
  vec2 rim=vec2(dFdx(cvr),dFdy(cvr)); // slopes across the screen are only defined where every point asks for them, so not inside an if
  vec4 s,part;inkAt(w+nudge*.5,s,soaked,part);
  vec4 kk=K[0]*part.r+K[1]*part.g+K[2]*part.b+K[3]*part.a;float pale=kk.a;
  float grain=dot(pg,L)*(.05+.3*tooth);
  vec3 col=base*(1.+(p.b-.5)*cloud+(p.g-.3)*fibre)*mix(stain,vec3(1.),p.a);
  // pencil ruling
  float row=mod(w.y+.0001,rule.x),in_=step(-rule.y*rule.x-.5*rule.x,w.y)*step(w.y,rule.z+.5);
  float ln=min(abs(w.y+rule.x*clamp(floor(-w.y/rule.x+.5),0.,rule.y)),abs(w.y-rule.z+rule.x*clamp(floor((rule.z-w.y)/rule.x+.5),0.,rule.y)));
  col*=1.-.16*rule.w*(1.-smoothstep(px*.5,px*1.3,ln))*(.6+.6*p.r);
  float wetf=smoothstep(0.,.35,s.r)*m,damp=smoothstep(0.,.5,st(w).b);
  float age=texture(C,(w-org)/ext).b; // how long it has been dry
  float Q=mix(soaked,s.g+s.a,m)*strength*(1.+.12*(p.b-.5));
  col*=1.-.05*damp;
  // clear ink gains strength as its water goes, and some of them for a while after
  col*=exp(-kk.rgb*Q*(1.-pale*max(wetf,(1.-age)*.75)));
  vec4 load=Q*part;
  // grains lie on top, so they miss the pits of a rough sheet and are parted by fibres that stand up, unless there are plenty
  float gaps=clamp((1.-smoothstep(.1,.46,p.r))*tooth*1.25*(1.-finish)+shed*smoothstep(.4,.85,p.g),0.,.74)*exp(-Q*.45),lies=(1.-gaps)*m;
  // thirsty paper drinks the binder and draws the finest grains in after it, which leaves the rest dull
  float dull=clamp(soak*.42,0.,.72)*(1.-.4*finish);
  vec3 face=vec3(0.);float cover=0.;
  for(int i=0;i<4;i++){float c=load[i]*body[i].a;face+=body[i].rgb*c;cover+=c;}
  if(cover>1e-4)col=mix(col,face/cover*(1.+(p.r-.5)*.16),(1.-exp(-3.4*cover*(1.-.35*dull)))*lies);
  if(dot(load,vec4(sheen[0].x,sheen[1].x,sheen[2].x,sheen[3].x))>1e-4&&m>0.){
    // the sheet tilts the flakes that lie on it: by its tooth, and by the broader shapes of ribs, reeds and felt
    vec2 h=vec2(.11,0.),wide=vec2(textureLod(P,(w+h.xy)/across,2.).r-textureLod(P,(w-h.xy)/across,2.).r,textureLod(P,(w+h.yx)/across,2.).r-textureLod(P,(w-h.yx)/across,2.).r);
    vec2 tilt=(pg*1.1+wide*1.5)*(.25+tooth)*(1.3-finish)+clamp(rim*1.4,-.4,.4)*-m;
    // flakes too small to make out from here blur into a softer shine
    const float FINE=72.;float seen=1.-smoothstep(.4,1.1,px*FINE);
    vec3 fl=seen>0.?flake(w*FINE):vec3(0.);vec2 mott=drift(w*2.7)*.5+drift(w*9.1+40.)*.5+drift(w*24.-9.)*.45;
    // the eye hangs over the middle of the page and hardly follows the camera, so a place keeps much the same look
    vec2 view=(w-eye.xy)*eye.z;float loosely=mix(1.7,1.,age);
    vec3 shine=vec3(0.),veil=vec3(0.);
    for(int i=0;i<4;i++){if(load[i]*(sheen[i].x+sheen[i].y)<1e-4)continue;
      float sc=glint[i].a*loosely*(1.25-.4*finish);vec2 lie=(mott+fl.xy*seen*.8)*sc+tilt,dev=lie+view-L*.27;
      float far=dot(dev,dev),tight=1./(1./(sheen[i].z*mix(.45,1.35,finish))+sc*sc*.2*(1.-seen));
      float much=(1.-exp(-4.*load[i]))*lies,lean=smoothstep(.2,.8,.5-dot(view*1.5+lie*.6,L)*.85);
      vec3 hue=mix(glint[i].rgb,turn[i].rgb,turn[i].a*lean);
      float spark=seen*step(.982,fl.z)*(.4+.6*fl.x*fl.x)*sheen[i].w;
      shine+=hue*much*(1.-dull)*(sheen[i].x*exp(-far*1.7)+sheen[i].y*exp(-far*tight)+spark);
      veil+=hue*much*turn[i].a*.3*(1.-dull);} // what a clear plate throws back never reaches the paper
    // bright light rolls off, so a flash keeps its colour
    col=1.-(1.-col*(1.-min(veil,1.)))*exp(-shine);}
  col*=1.-grain*(1.-wetf)*(.55+.45*exp(-Q*2.));
  // the wet film has a surface: read its slope at two scales and reflect a window in it
  if(wetf>.003){vec2 g=vec2(0.);for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 u=vec2(cos(a),sin(a));g+=u*(skin(w+u*.07)+.9*skin(w+u*.2));}
  g=g*.25;vec3 n=normalize(vec3(-g*.95-pg*.12*tooth*(1.-wetf*.7),1.));vec2 rf=2.*n.z*n.xy;
  vec2 tl=rf-L*.62,ax=vec2(dot(tl,L),dot(tl,vec2(-L.y,L.x)));
  float win=(1.-smoothstep(.16,.34,abs(ax.x)))*(1.-smoothstep(.3,.5,abs(ax.y)));
  float fres=.05+.5*pow(1.-n.z,1.5);
  col+=wetf*(vec3(.96,.98,1.)*win*.62+vec3(.75,.85,1.)*fres*.16*(.5+.5*dot(normalize(n.xy+1e-4),L)));}
  o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);}`;
