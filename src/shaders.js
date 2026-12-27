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

export const STEP = `#version 300 es
precision highp float;precision highp sampler2D;
in vec2 q;layout(location=0) out vec4 o;layout(location=1) out vec4 oc;layout(location=2) out vec4 oi;uniform sampler2D S,N,P,C,I;uniform vec4 slot,second;uniform vec2 e,org,ext,grain;uniform float dt,kf,kp,tooth,soak,bleed,dry,across,reach,weak,carried,pool,between;
// Cells are read exactly. A filtered lookup is rounded, and that leaks a little ink sideways on every step
vec4 at(sampler2D f,ivec2 d){return texelFetch(f,clamp(ivec2(gl_FragCoord.xy)+d,ivec2(0),textureSize(f,0)-1),0);}
vec4 pap(vec2 u){return texture(P,(org+u*ext)/across);}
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
vec4 carry(vec4 F,vec4 own,vec4 other){return (F.g>0.?other:own)*F.g+(F.a>0.?other:own)*F.a;}
void main(){
  vec2 ex=vec2(e.x,0.),ey=vec2(0.,e.y);
  vec4 c=at(S,ivec2(0,0)),p=pap(q),l=at(S,ivec2(-1,0)),r=at(S,ivec2(1,0)),b=at(S,ivec2(0,-1)),t=at(S,ivec2(0,1));
  vec4 nb=at(N,ivec2(0,0)),cv=at(C,ivec2(0,0));float film=nb.r*2.5/max(nb.g,.1);
  vec4 Fl=flow(c,l,p,pap(q-ex),grain.x),Fr=flow(c,r,p,pap(q+ex),grain.x),Fb=flow(c,b,p,pap(q-ey),grain.y),Ft=flow(c,t,p,pap(q+ey),grain.y);
  vec4 n=max(c+Fl+Fr+Fb+Ft,0.);
  vec4 inks=at(I,ivec2(0,0)),own=share(inks);
  inks=max(inks+carry(Fl,own,share(at(I,ivec2(-1,0))))+carry(Fr,own,share(at(I,ivec2(1,0))))+carry(Fb,own,share(at(I,ivec2(0,-1))))+carry(Ft,own,share(at(I,ivec2(0,1)))),0.);
  // where two wet cells hold different inks, the inks change places a little: colours mingle, but no pigment is moved
  inks+=kf*1.1*(min(c.g,l.g)*smoothstep(.02,.25,min(c.r,l.r))*(share(at(I,ivec2(-1,0)))-own)+min(c.g,r.g)*smoothstep(.02,.25,min(c.r,r.r))*(share(at(I,ivec2(1,0)))-own)
    +min(c.g,b.g)*smoothstep(.02,.25,min(c.r,b.r))*(share(at(I,ivec2(0,-1)))-own)+min(c.g,t.g)*smoothstep(.02,.25,min(c.r,t.r))*(share(at(I,ivec2(0,1)))-own));inks=max(inks,0.);
  // thirsty paper drinks its cell dry, so one the nib only half covers must get half the ink or the edge would show the grid
  float open=clamp(max(reach*1.7,weak*(1.-p.a)*1.4),0.,1.);film*=mix(1.,clamp(nb.g,0.,1.),open);
  // the nib tops the film up to its own level; a thin film misses the hollows of the paper
  float touch=smoothstep(.0,.16,film-tooth*(1.-p.r)*1.05),add=max(film-n.r,0.)*touch*step(.05,nb.g);n.r+=add;n.g+=add;oi=inks+mix(slot,second,clamp(nb.b/max(nb.g,.1),0.,1.))*add;
  // coverage keeps the edge's true position inside a cell; ink that breaks out of the stroke adds its own
  float laid=max(cv.g,nb.g*touch),cl=at(C,ivec2(-1,0)).r,cr=at(C,ivec2(1,0)).r,cb=at(C,ivec2(0,-1)).r,ct=at(C,ivec2(0,1)).r;
  float shown=max(cv.r,laid);if(laid<.004)shown=max(shown,smoothstep(.05,.5,n.r));shown=max(shown,max(min(cl,cr),min(cb,ct))*.98);oc=vec4(shown,laid,0.,1.);
  float A=min(n.r,(soak+1.4*weak*(1.-p.a))*(.5+p.b*.5+p.g*(.08+.8*bleed))*max(1.-n.b,0.)*dt),k=n.r>0.?min(n.g/n.r,mix(3.,15.,open))*A:0.;k=min(k,n.g)*mix(shown,1.,open);n+=vec4(-A,-k,A,k);
  // edges dry fastest, which draws ink outwards and leaves a darker rim
  // looked for in eight directions, or slanted strokes would dry in steps along the grid
  vec2 e3=e*3.,e2=e*2.12;
  vec4 w=vec4(texture(C,q-vec2(e3.x,0.)).r,texture(C,q+vec2(e3.x,0.)).r,texture(C,q-vec2(0.,e3.y)).r,texture(C,q+vec2(0.,e3.y)).r);
  vec4 v=vec4(texture(C,q+e2).r,texture(C,q-e2).r,texture(C,q+vec2(e2.x,-e2.y)).r,texture(C,q+vec2(-e2.x,e2.y)).r);
  float edge=dot(2.-w-v,vec4(.125));
  n.r-=dt/dry*(.75+3.4*(1.-.85*reach)*edge);n.b-=dt/dry*.8/(1.+1.4*reach+1.5*weak*(1.-p.a));if(n.r<.004)n.r=0.;if(n.b<.004)n.b=0.;
  o=n;}`;

export const SHOW = `#version 300 es
precision highp float;precision highp sampler2D;
in vec2 q;out vec4 o;uniform sampler2D S,P,C,I;uniform vec2 org,ext,cen,half_;uniform vec3 base;uniform vec4 rule;uniform vec3 stain;uniform float tooth,strength,px,across,cloud,fibre;
// for each ink: absorbance and paleness when wet; body colour and how opaque it is; how metallic
uniform vec4 K[4],body[4],metal,turn[4];uniform vec3 glow[4];uniform vec2 L; // glow: the colour of a metal's glint. turn: what it turns to, and whether it does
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
float skin(vec2 w){vec2 u=(w-org)/ext;return cov(u)*min(st(w).r,1.6);}
void main(){
  vec2 w=cen+(q*2.-1.)*half_;vec4 p=texture(P,w/across);float d=.7*float(${TILE_NIBS})/float(${TILE});
  vec2 pg=vec2(texture(P,(w+vec2(d,0.))/across).r-texture(P,(w-vec2(d,0.))/across).r,texture(P,(w+vec2(0.,d))/across).r-texture(P,(w-vec2(0.,d))/across).r);
  // paper nudges the edge a little, in patches: broad wander plus a trace of tooth, none of it tied to the grid
  vec3 n1=textureLod(P,w/3.7,1.).rgb,n2=textureLod(P,w/8.3+.37,1.5).rgb;
  vec2 nudge=((n1.rb-.5)*.02+(n2.br-.5)*.03)*(.18+tooth)*smoothstep(.25,.75,n2.g+p.b*.6);
  float cvr=edgeAt(w+nudge),aa=clamp(fwidth(cvr)*.75,.03,.5),m=smoothstep(.5-aa,.5+aa,cvr),soaked;
  vec4 s,part;inkAt(w+nudge*.5,s,soaked,part);
  vec4 kk=K[0]*part.r+K[1]*part.g+K[2]*part.b+K[3]*part.a;float pale=kk.a;
  float grain=dot(pg,L)*(.05+.3*tooth);
  vec3 col=base*(1.+(p.b-.5)*cloud+(p.g-.3)*fibre)*mix(stain,vec3(1.),p.a);
  // pencil ruling
  float row=mod(w.y+.0001,rule.x),in_=step(-rule.y*rule.x-.5*rule.x,w.y)*step(w.y,rule.z+.5);
  float ln=min(abs(w.y+rule.x*clamp(floor(-w.y/rule.x+.5),0.,rule.y)),abs(w.y-rule.z+rule.x*clamp(floor((rule.z-w.y)/rule.x+.5),0.,rule.y)));
  col*=1.-.16*rule.w*(1.-smoothstep(px*.5,px*1.3,ln))*(.6+.6*p.r);
  float wetf=smoothstep(0.,.35,s.r)*m,damp=smoothstep(0.,.5,st(w).b);
  float Q=mix(soaked,s.g+s.a,m)*strength*(1.-pale*max(wetf,damp*.6))*(1.+.12*(p.b-.5));
  col*=1.-.05*damp;
  col*=exp(-kk.rgb*Q);
  // opaque paint sits on the paper and hides it, more so where it's thick
  vec4 thick=Q*part*vec4(body[0].a,body[1].a,body[2].a,body[3].a);float paint=thick.r+thick.g+thick.b+thick.a;
  if(paint>1e-4){
    vec3 face=(body[0].rgb*thick.r+body[1].rgb*thick.g+body[2].rgb*thick.b+body[3].rgb*thick.a)/paint;
    vec4 mt=thick*metal;float metals=mt.r+mt.g+mt.b+mt.a,shine=metals/paint;
    face*=1.+(p.r-.5)*.16;
    if(shine>.01){
      // metal: flakes lie at slightly different angles, and each flashes when it catches the light.
      // The view tilts across the sheet, so the glint travels as the camera moves
      vec3 f1=texture(P,w*.61+.13).rgb-.5,f2=texture(P,w*1.9+.57).rgb-.5;vec2 lie=f1.rb*.55+f2.br*.5+pg*.8,view=(q*2.-1.)*vec2(.34,.22);
      vec2 edgeg=vec2(dFdx(cvr),dFdy(cvr));lie-=clamp(edgeg*2.2,-.6,.6)*m;
      // where the flakes lean away from the light, some metals turn another colour. It drifts across the sheet and flips on the rims
      vec4 tu=(turn[0]*mt.r+turn[1]*mt.g+turn[2]*mt.b+turn[3]*mt.a)/metals;
      if(tu.a>0.)face=mix(face,tu.rgb/tu.a,tu.a*smoothstep(.22,.78,.5-.5*dot(view*1.9+lie*.75,L)*1.5));
      vec3 flash=(glow[0]*mt.r+glow[1]*mt.g+glow[2]*mt.b+glow[3]*mt.a)/metals;
      float glint=exp(-dot(lie+view-L*.3,lie+view-L*.3)*9.),broad=.5+.5*dot(normalize(lie+view+1e-4),L);
      face=mix(face,face*(.5+.75*broad)+flash*glint*.85,shine);}
    col=mix(col,face,(1.-exp(-3.4*paint))*m);}
  col*=1.-grain*(1.-wetf)*(.55+.45*exp(-Q*2.));
  // the wet film has a surface: read its slope at two scales and reflect a window in it
  if(wetf>.003){vec2 g=vec2(0.);for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 u=vec2(cos(a),sin(a));g+=u*(skin(w+u*.07)+.9*skin(w+u*.2));}
  g=g*.25;vec3 n=normalize(vec3(-g*.95-pg*.12*tooth*(1.-wetf*.7),1.));vec2 rf=2.*n.z*n.xy;
  vec2 tl=rf-L*.62,ax=vec2(dot(tl,L),dot(tl,vec2(-L.y,L.x)));
  float win=smoothstep(.34,.16,abs(ax.x))*smoothstep(.5,.3,abs(ax.y));
  float fres=.05+.5*pow(1.-n.z,1.5);
  col+=wetf*(vec3(.96,.98,1.)*win*.62+vec3(.75,.85,1.)*fres*.16*(.5+.5*dot(normalize(n.xy+1e-4),L)));}
  o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);}`;
