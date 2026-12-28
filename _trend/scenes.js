// 3D scenes for stage.js, shared by the videos and thumbnails. P = the four numbers passed as p.
const CAM = (e, a, z) => `void cam(out vec3 e,out vec3 a,out float z){e=${e};a=${a};z=${z};}`;
const GOLD = `vec2 gold(vec3 p,float gap){vec2 r=vec2(p.y,4.),c=round(p.xz/1.25);
 for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 k=c+vec2(i,j);float d=length(k*1.25-vec2(0,.4));if(d<gap||d>9.||(abs(k.x)<2.5&&k.y>0.))continue;float n=2.+floor(hash(k)*6.+d*1.1);r=U(r,stack(p-vec3(k.x*1.25,.08,k.y*1.25),.52,n,k.x*7.+k.y));}return r;}
`;
// small bright flakes in the air: s size, v speed (down), kind 0 paper, 1 snow
const FLAKES = `vec2 flakes(vec3 p,float cell,float s,float v,float snow){p.y+=T*v;vec3 k=round(p/cell),q=p-k*cell;float a=hash(k.xy+k.z*3.7),b=hash(k.yz+k.x*1.3);
 if(b<.35)return vec2(cell*.45,1.);q-=(vec3(a,b,fract(a*7.))-.5)*cell*.5;
 if(snow>.5)return vec2(length(q)-s*(.5+b),1.);
 q.xy*=rot(a*6.3+T*(1.+2.*b));q.yz*=rot(b*6.3+T*1.7);float m=floor(a*5.);return vec2(box(q,vec3(s,s*.6,s*.14),.01)*.8,m<1.?3.:m<2.?5.:m<3.?9.:m<4.?8.:6.);}
`;
const HAT = `vec2 hat(vec3 p){vec3 h=p-vec3(0,2.25,0);h.xz*=rot(gLook);h.xy*=rot(.06*sin(T*2.1));h.y-=.86;h.xy*=rot(-.12);
 float br=cyl(h,1.45,.05,.04);vec3 c=h;c.x+=.16*c.y*c.y*.35;float rr=.95*clamp(1.-c.y/2.,0.,1.)+.02;float co=max((length(c.xz)-rr)*.75,max(-c.y,c.y-2.));
 return U(vec2(smin(br,co,.1),7.),vec2(torus(h.xzy-vec3(0,0,.14),.9,.09),3.));}
`;
const LOCK = `vec2 lock(vec3 p,float o){float m=o>.9?8.:o>.3?3.:9.;p.y+=.1*sin(T*2.+p.x*0.);vec2 r=vec2(box(p,vec3(.85,.72,.36),.16),m);
 vec3 s=p-vec3(0,.7+.42*o,0);s.x+=.55*step(.9,o)*0.;float a=length(vec2(length(vec2(s.x,max(s.y-.25,0.)))-.52,s.z))-.13;a=max(a,-(p.y-.5));
 r=U(r,vec2(a*.9,7.));r=U(r,vec2(min(cyl((p-vec3(0,.08,.36)).xzy,.15,.03,.01),box(p-vec3(0,-.16,.36),vec3(.06,.22,.03),.01)),2.));return r;}
`;
const SCENES = {
  // p: camera swing, how high the arms are, how much closer, shift (more puts the robot further left)
  gold: GOLD + `vec2 map(vec3 p){gLook=.25+.12*sin(T*1.3);return U(gold(p,1.7),robot(p-vec3(0,.12+.12*abs(sin(T*5.)),0),P.y));}` + CAM('vec3(P.w+.7+P.x,1.7,7.5-P.z)', 'vec3(P.w-P.x*.2,1.75,0)', '2.1'),
  // only the money, p: how far in, sideways, up
  heap: GOLD + `vec2 map(vec3 p){return gold(p,.3);}` + CAM('vec3(P.y,2.6+P.z-P.x*.2,8.6-P.x*.8)', 'vec3(0,1.4,0)', '1.7'),
  face: `vec2 map(vec3 p){gLook=.35*sin(T*1.1);return U(vec2(p.y,4.),robot(p,P.y));}` + CAM('vec3(P.w,2.3,6.6-P.x)', 'vec3(P.w,2.1-.4*P.z,0)', '2.2'),
  // y² = x³ - 2 standing up, with p.x bright points on it
  curve: `vec2 map(vec3 p){vec2 r=vec2(min(p.y+1.6,p.z+1.6),4.);float u=(p.x)/2.4+2.3,v=(p.y-1.9)/.42;float f=v*v-u*u*u+2.;vec2 g=vec2(-3.*u*u/2.4,2.*v/.42);
   float d=abs(f)/max(length(g),.4);d=length(vec2(d,p.z))-.085;d=max(d,abs(p.y-1.9)-3.4);r=U(r,vec2(d*.6,5.));
   for(int i=0;i<16;i++){float k=float(i);if(k>=P.x)break;float w=i==0?5.:i==1?-5.:i==2?.383:i==3?-.383:(mod(k,2.)*2.-1.)*fract(k*.618)*7.2;float x=pow(w*w+2.,1./3.);
    float s=.3*clamp((P.x-k)*2.,0.,1.);r=U(r,vec2(length(p-vec3((x-2.3)*2.4,w*.42+1.9,.05))-s,i<4?3.:6.));}return r;}` + CAM('vec3(P.y+1.6*sin(T*.3),2.2,9.-P.z)', 'vec3(P.y,1.9,0)', '1.75'),
  // three locks, p.xyz: 0 shut, .5 half open, 1 open; p.w: camera slides to a lock (1, 2, 3)
  locks: LOCK + `vec2 map(vec3 p){vec2 r=vec2(p.y+1.35,4.);vec3 b=p-vec3(0,.4,-1.5);r=U(r,vec2(cyl(b.xzy,4.3,.3,.1),7.));r=U(r,vec2(torus(b-vec3(0,0,.3),4.1,.16),3.));
   float a=atan(b.y,b.x),k=round(a/.5236)*.5236;vec2 z=rot(-k)*b.xy;z=vec2(cos(k)*b.x+sin(k)*b.y,-sin(k)*b.x+cos(k)*b.y);r=U(r,vec2(length(vec3(z.x-3.5,z.y,b.z-.32))-.17,3.));
   r=U(r,lock(p+vec3(2.3,0,0),P.x));r=U(r,lock(p,P.y));r=U(r,lock(p-vec3(2.3,0,0),P.z));return r;}` + CAM('P.w<.5?vec3(1.3*sin(T*.5),.9,7.8):vec3((P.w-2.)*2.3+.9*sin(T*.6)-.2,.6,5.)', 'P.w<.5?vec3(0,.95,0):vec3((P.w-2.)*2.3+1.15,.35,0)', '1.9'),
  // 48 checks, p.x of them done
  wall: `vec2 map(vec3 p){vec2 r=vec2(p.y+.6,4.);vec3 q=p-vec3(0,2.6,0);vec2 k=clamp(round(vec2(q.x/1.05,q.y/1.05-.5)),vec2(-4,-3),vec2(4,2));if(abs(q.x/1.05)<9.)k.x=clamp(floor(q.x/1.05),-4.,3.);
   vec3 c=vec3(q.x-(k.x+.5)*1.05,q.y-(k.y+.5)*1.05,q.z);float id=(k.x+4.)+(2.-k.y)*8.,on=clamp(P.x-id,0.,1.);c.z-=.3*sin(on*3.1416);
   float d=box(c,vec3(.45,.45,.2),.1);r=U(r,vec2(d*.8,on>.5?8.:7.));
   vec3 t=c-vec3(0,0,.22);if(on>.5)r=U(r,vec2(min(cap(t,vec3(-.2,0,0),vec3(-.05,-.17,0),.055),cap(t,vec3(-.05,-.17,0),vec3(.24,.18,0),.055)),1.));return r;}` + CAM('vec3(-3.+P.y,2.9,8.8-P.z)', 'vec3(P.y*.6,2.45,0)', '1.75'),
  // robot reading piles of paper with a magnifying glass
  read: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);gLook=-.5+.25*sin(T*1.4);r=U(r,robot(p-vec3(1.1,0,0),0.));
   for(int i=0;i<3;i++){vec3 q=p-vec3(-1.3-float(i)*1.7,0,-.4+float(i%2)*.9);float n=9.+5.*float(i),k=clamp(round(q.y/.13),0.,n);q.y-=k*.13+.06;q.xz*=rot((hash(vec2(k,float(i)))-.5)*.5);r=U(r,vec2(box(q,vec3(.72,.05,.5),.02)*.9,1.));}
   vec3 m=p-vec3(-.45+.25*sin(T*1.4),1.95+.12*cos(T*2.),1.25);m.xz*=rot(-.2);r=U(r,vec2(torus(m,.62,.09),3.));r=U(r,vec2(cap(m,vec3(.45,-.45,0),vec3(1.15,-1.15,0),.1),9.));return r;}` + CAM('vec3(-.6+P.x,2.1,7.6)', 'vec3(-.5,1.85,0)', '1.95'),
  // sand clock, p.x: part of the sand that has fallen
  sand: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);r=U(r,robot(p-vec3(-2.4,0,-.4),0.));vec3 q=p-vec3(1.5,2.1,0);gLook=.55;
   r=U(r,vec2(min(cyl(q-vec3(0,1.95,0),1.35,.14,.06),cyl(q+vec3(0,1.95,0),1.35,.14,.06)),9.));float a=atan(q.z,q.x),k=round((a-.5)/2.0944)*2.0944+.5;r=U(r,vec2(cap(q,vec3(cos(k)*1.12,-1.9,sin(k)*1.12),vec3(cos(k)*1.12,1.9,sin(k)*1.12),.09),9.));
   float w=.09+.85*pow(clamp(abs(q.y)/1.8,0.,1.),.8);float top=max(length(q.xz)-w,max(-q.y+.02,q.y-1.5*(1.-P.x)));float bot=max(length(q.xz)-min(w,(q.y+1.8)<0.?0.:(1.7*P.x+.12-(q.y+1.8))*1.4),max(q.y,-q.y-1.82));
   r=U(r,vec2(min(top,bot)*.6,3.));r=U(r,vec2(cap(q,vec3(0,0,0),vec3(0,-1.7,0),.035),3.));
   float ring=1e5;for(int i=0;i<4;i++){float y=(float(i)-1.5)*.85;float rr=.12+.85*pow(abs(y)/1.8,.8);ring=min(ring,torus(q.xzy-vec3(0,0,y),rr+.03,.022));}r=U(r,vec2(ring,6.));return r;}` + CAM('vec3(-.3+P.y,2.3,8.2)', 'vec3(-.2,1.9,0)', '1.95'),
  // a phone with a number puzzle
  phone: `vec2 map(vec3 p){vec2 r=vec2(p.y+2.4,4.);vec3 q=p-vec3(-2.2,.5+.1*sin(T*1.6),0);q.xz*=rot(.42+.1*sin(T*.8));q.yz*=rot(.12);r=U(r,vec2(box(q,vec3(1.45,2.75,.16),.22),1.));vec3 s=q-vec3(0,0,.15);r=U(r,vec2(box(s,vec3(1.33,2.6,.04),.12),2.));
   vec2 g=s.xy-vec2(0,.35),k=clamp(round(g/.27),-4.,4.);vec3 t=vec3(g-k*.27,s.z-.06);float h=hash(k+3.);t.xy-=0.;vec2 blk=floor((k+4.)/3.);float m=mod(blk.x+blk.y,2.)<.5?1.:5.;float up=step(h,clamp(T*0.+P.x,0.,1.));
   r=U(r,vec2(box(t,vec3(.115,.115,.03+.06*up),.03)*.9,up>.5?3.:m));for(int i=-1;i<2;i++)r=U(r,vec2(box(s-vec3(float(i)*.75,-1.6,.05),vec3(.3,.2,.05),.08),i==0?9.:5.));return r;}` + CAM('vec3(0,.7,7.6)', 'vec3(0,.4,0)', '1.9'),
  wizard: HAT + FLAKES + `vec2 map(vec3 p){gLook=.3+.08*sin(T);vec2 r=vec2(p.y,4.);vec3 q=p-vec3(0,0,0);r=U(r,robot(q,.55));r=U(r,hat(q));r=U(r,vec2(cap(q,vec3(-1.62,0.,.75),vec3(-1.45,3.5,.55),.09),7.));r=U(r,vec2(length(q-vec3(-1.45,3.7,.55))-.27,6.));
   vec3 f=p;if(p.z<-1.4)r=U(r,flakes(p,1.6,.07,-.5,0.));return r;}` + CAM('vec3(P.y,1.5,8.2-P.x)', 'vec3(P.y,2.15-P.z,0)', '2.05'),
  party: FLAKES + `vec2 map(vec3 p){gLook=.2+.1*sin(T*2.);vec2 r=vec2(p.y,4.);r=U(r,robot(p,1.));if(p.y>.4&&(p.z<-.9||length(p.xy-vec2(0,1.7))>2.1))r=U(r,flakes(p,1.5,.2,.6,0.));return r;}` + CAM('vec3(P.y,1.5,8.-P.x)', 'vec3(P.y,1.75,0)', '2.05'),
  snow: FLAKES + `vec2 map(vec3 p){gLook=.05*sin(T*40.)*P.z;vec2 r=vec2(p.y-.12*sin(p.x*1.3)*sin(p.z*1.1),P.z>.5?1.:4.);r=U(r,robot(p,.15));if(P.z>.5){if(p.z<-1.2)r=U(r,flakes(p,.95,.055,1.,1.));}
   else r=U(r,vec2(length(p-vec3(4.4,3.3,-5.))-1.5,6.));return r;}` + CAM('vec3(P.x,1.7,7.6-P.y)', 'vec3(P.x,1.8-P.w,0)', '2.1'),
  // a gold band over lava, p: turn, closer, shift
  ring: `vec2 map(vec3 p){vec2 r=vec2(p.y+.25,6.),k=round(p.xz/1.25);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 c=k+vec2(i,j);float h=hash(c);vec3 q=p-vec3(c.x*1.25+(h-.5)*.4,-.25,c.y*1.25);r=U(r,vec2(box(q,vec3(.5+.12*h,.28+.35*h,.52),.18)*.8,7.));}
   vec3 q=p-vec3(0,2.35+.12*sin(T*1.5),0);q.xz*=rot(T*.9+P.x);q.xy*=rot(.2);vec2 w=vec2(length(q.xy)-1.45,q.z);vec2 e=abs(w)-vec2(.02,.28);r=U(r,vec2(length(max(e,0.))+min(max(e.x,e.y),0.)-.12,3.));return r;}` + CAM('vec3(P.z,2.,7.6-P.y)', 'vec3(P.z,2.,0)', '2.'),
  // three heroes in the snow, p: closer, shift
  trio: HAT + FLAKES + `vec2 map(vec3 p){float k=clamp(round(p.x/3.6),-1.,1.);vec3 q=p-vec3(k*3.6,0,abs(k)*.5);gLook=-k*.35+.06*sin(T+k);vec2 r=vec2(p.y-.1*sin(p.x*1.3)*sin(p.z*1.1),1.);
   r=U(r,robot(q-vec3(0,.05*abs(sin(T*4.+k)),0),.25));if(k==0.)r=U(r,hat(q));else{vec3 h=q-vec3(0,2.25,0);h.xz*=rot(gLook);h.xy*=rot(.06*sin(T*2.1));h.y-=.95;
    if(k<0.){float a=atan(h.z,h.x);r=U(r,vec2((abs(length(h.xz)-.72)-.06+max(0.,h.y-.12-.3*abs(sin(a*4.)))*.0)*.8>max(abs(h.y)-.16-.22*abs(sin(a*4.)),0.)?(abs(length(h.xz)-.72)-.06)*.7:max((abs(length(h.xz)-.72)-.06),abs(h.y)-.16-.22*abs(sin(a*4.)))*.5,3.));}
    else{float rr=.9*clamp(1.-h.y/1.1,0.,1.);h.x+=.35*h.y*h.y;r=U(r,vec2(max((length(h.xz)-rr)*.7,max(-h.y-.1,h.y-1.1)),8.));}}
   if(p.z<-1.6)r=U(r,flakes(p,1.,.055,1.,1.));return r;}` + CAM('vec3(P.y,2.2,11.5-P.x)', 'vec3(P.y,1.9,0)', '2.'),
  // seeing figures through a wall, p.x: how much they glow
  xray: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);vec3 b=p-vec3(0,0,-.6);float row=floor(b.y/.62);b.x+=mod(row,2.)*.65;vec3 q=vec3(b.x-round(b.x/1.3)*1.3,b.y-(row+.5)*.62,b.z);if(p.y<5.)r=U(r,vec2(box(q,vec3(.62,.28,.3),.05)*.9,12.));else r=U(r,vec2(max(p.y-4.9,.05),4.));
   if(P.x>.02){float k=clamp(round(p.x/3.4),-1.,1.);vec3 g=p-vec3(k*3.4+.5*sin(T*1.7+k*2.),0,-.75+.95*P.x);gLook=.6*sin(T+k*3.);vec2 o=robot(g,.5+.5*sin(T*2.+k));r=U(r,vec2(o.x,o.y==1.||o.y==7.?6.:2.));}return r;}` + CAM('vec3(1.2*sin(T*.4)+P.y,2.3,8.4)', 'vec3(P.y,2.2,0)', '2.'),
  // a chest of shop coins, p.x: robot arms, p.y shift
  chest: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);gLook=.55;r=U(r,robot(p-vec3(-2.1,0,0),P.x));vec3 q=p-vec3(1.7,.75,0);r=U(r,vec2(max(box(q,vec3(1.5,.75,1.),.1),-box(q-vec3(0,.5,0),vec3(1.32,.7,.82),.05)),9.));r=U(r,vec2(box(vec3(abs(q.x)-1.05,q.y,q.z),vec3(.12,.79,1.05),.04),3.));
   vec2 c=clamp(round(q.xz/.55),vec2(-2,-1),vec2(2,1));vec3 s=vec3(q.x-c.x*.55,q.y-.62-.35*hash(c+2.)-.05*sin(T*3.+c.x),q.z-c.y*.55);s.xy*=rot(hash(c)*1.4-.7);s.yz*=rot(hash(c.yx)*1.4-.4);r=U(r,vec2(coin(s,.4)*.7,5.));return r;}` + CAM('vec3(P.y,2.3,7.8)', 'vec3(P.y,1.7,0)', '2.'),
  // parachuting onto a block island, p.x: height, p.y shift
  drop: `vec2 map(vec3 p){vec2 r=vec2(p.y+.6,10.),k=round(p.xz/1.1);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 c=k+vec2(i,j);if(length(c)>7.5||(length(c)<2.2))continue;float h=.35+.55*floor(hash(c)*3.2)*step(c.y,1.);r=U(r,vec2(box(p-vec3(c.x*1.1,h*.5-.4,c.y*1.1),vec3(.53,h*.5+.2,.53),.05)*.8,hash(c+5.)>.35?8.:12.));}
   if(length(p.xz)<2.7)r=U(r,vec2(box(p-vec3(0,-.4,0),vec3(2.6,.3,2.6),.05),8.));
   vec3 q=p-vec3(0,P.x,0);q.xy*=rot(.1*sin(T*1.6));gLook=.3*sin(T);r=U(r,robot(q,1.));vec3 d=q-vec3(0,3.6,0);float dome=max(abs(length(d*vec3(1,1.25,1))-2.3)-.07,.35-d.y);float a=atan(d.z,d.x);r=U(r,vec2(dome*.75,mod(floor(a*1.9099),2.)<.5?9.:1.));
   vec3 s=vec3(abs(q.x),q.y,abs(q.z));r=U(r,vec2(cap(s,vec3(1.5,2.2,.4),vec3(2.1,4.,.3),.03),7.));return r;}` + CAM('vec3(P.y,2.6+P.x*.45,10.5)', 'vec3(P.y,1.6+P.x*.75,0)', '1.9'),
  // a party popper, p.x: seconds since the pop (0 = not yet), p.y shift
  popper: FLAKES + `vec2 map(vec3 p){gLook=.5;vec2 r=vec2(p.y,4.);r=U(r,robot(p-vec3(-1.7,0,-.6),clamp(P.x*3.,0.,1.)));vec3 q=p-vec3(1.6,1.25,.4);q.xy*=rot(.25);float h=clamp((q.y+1.1)/2.2,0.,1.);float d=max(abs(length(q.xz)-(.12+.62*h))-.05,abs(q.y)-1.1)*.85;r=U(r,vec2(d,mod(floor(h*5.),2.)<.5?9.:3.));r=U(r,vec2(cap(q,vec3(0,-1.1,0),vec3(.1*sin(T*6.),-1.7,0),.04),1.));
   if(P.x>0.){float rad=min(5.5,.6+P.x*7.);vec3 f=p-vec3(1.3,2.4,.4);if(length(f)<rad&&f.y>-.4-P.x*1.4&&p.z<1.6)r=U(r,flakes(p-vec3(0,P.x*.6,0),.95,.16,.7,0.));else if(length(f)>=rad)r=U(r,vec2(max(length(f)-rad,.0)+.12,1.));}return r;}` + CAM('vec3(P.y,1.8,7.8)', 'vec3(P.y,2.,0)', '2.'),
  // a phone on a stand and a lamp, p.x: arms, p.y shift, p.z lamp on
  film: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);gLook=.55;r=U(r,robot(p-vec3(-1.9,0,-.4),P.x));vec3 q=p-vec3(1.7,2.,.6);q.xz*=rot(-.75);r=U(r,vec2(box(q,vec3(.52,1.,.07),.12),7.));r=U(r,vec2(box(q-vec3(0,0,-.07),vec3(.45,.9,.03),.08),6.));r=U(r,vec2(cyl((q-vec3(-.28,.72,.09)).xzy,.13,.05,.02),3.));
   vec3 s=p-vec3(1.7,0,.6);float a=atan(s.z,s.x),k=round(a/2.0944)*2.0944;r=U(r,vec2(cap(s,vec3(0,1.1,0),vec3(cos(k)*.75,0,sin(k)*.75),.055),7.));
   vec3 l=p-vec3(3.7,0,-1.4);r=U(r,vec2(min(cap(l,vec3(0),vec3(0,3.3,0),.06),cyl(l,.5,.05,.03)),7.));float c=max(length(l.xz)-(.3+.5*clamp((3.9-l.y)/.9,0.,1.)),abs(l.y-3.45)-.42)*.8;r=U(r,vec2(c,P.z>.5?3.:9.));return r;}` + CAM('vec3(P.y,2.1,8.)', 'vec3(P.y,1.95,0)', '1.9'),
  // a birthday cake, p.x: candle lit, p.y shift, p.z arms
  cake: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);gLook=.5;r=U(r,robot(p-vec3(-2.1,0,-.3),P.z));vec3 q=p-vec3(1.6,0,.2);r=U(r,vec2(cyl(q-vec3(0,.08,0),1.75,.06,.04),3.));float a=atan(q.z,q.x);r=U(r,vec2(cyl(q-vec3(0,.6,0),1.4,.45,.1),9.));r=U(r,vec2(cyl(q-vec3(0,1.02+.0,0),1.45+.03*sin(a*12.),.12+.05*sin(a*9.),.08)*.7,1.));r=U(r,vec2(cyl(q-vec3(0,1.45,0),.85,.36,.1),5.));r=U(r,vec2(cyl(q-vec3(0,1.8,0),.9+.03*sin(a*10.),.1,.07)*.7,1.));
   float k=round(a/1.0472)*1.0472;vec3 s=vec3(cos(-k)*q.x-sin(-k)*q.z,q.y,sin(-k)*q.x+cos(-k)*q.z);r=U(r,vec2(length(s-vec3(1.12,1.22,0))-.15,9.));
   r=U(r,vec2(cap(q,vec3(0,1.85,0),vec3(0,2.75,0),.11),10.));if(P.x>.1){vec3 f=q-vec3(.04*sin(T*9.),3.05+.02*sin(T*13.),0);f.y*=.55;r=U(r,vec2((length(f)-.15*P.x)*.6,6.));}return r;}` + CAM('vec3(P.y,2.2,7.8)', 'vec3(P.y,1.8,0)', '2.'),
  // a giant spinning coin over the snow, p.x: shift, p.y: closer, p.z: 1 lies face on
  flip: `vec2 map(vec3 p){vec2 r=vec2(p.y-.12*sin(p.x*1.3)*sin(p.z*1.1),1.);gLook=.35;r=U(r,robot(p-vec3(-2.1,0,-.2),.9));vec3 q=p-vec3(1.5,2.5+.25*sin(T*2.),.2);q.yz*=rot(mix(T*7.,1.35,P.z));q.xz*=rot(.4);float d=cyl(q,1.35+.015*cos(atan(q.z,q.x)*60.),.15,.05);d=max(d,-cyl(vec3(q.x,abs(q.y)-.17,q.z),1.1,.05,.02));r=U(r,vec2(d*.8,3.));
   vec3 s=vec3(q.x,abs(q.y)-.1,q.z);r=U(r,vec2(min(cap(s,vec3(-.5,0,0),vec3(.5,0,0),.09),min(cap(s,vec3(-.25,0,-.45),vec3(.25,0,.45),.09),cap(s,vec3(.25,0,-.45),vec3(-.25,0,.45),.09))),3.));return r;}` + CAM('vec3(P.x,1.9,7.8-P.y)', 'vec3(P.x,1.95,0)', '2.'),
  // 16 regions, p.x of them shown, one is warm; p.y shift
  blocks16: `vec2 map(vec3 p){vec2 r=vec2(p.y+.3,4.);vec2 k=clamp(floor(p.xz/1.2+2.),0.,3.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 c=clamp(k+vec2(i,j),0.,3.);float id=c.y*4.+c.x,on=clamp(P.x-id,0.,1.);float h=id==15.?1.5:.25+.35*hash(c);h*=on;if(on<=0.)continue;r=U(r,vec2(box(p-vec3((c.x-1.5)*1.2,h-.3,(c.y-1.5)*1.2),vec3(.54,h+.02,.54),.08)*.8,id==15.?11.:10.));}return r;}` + CAM('vec3(4.2*sin(.5+T*.12)+P.y,4.6,6.4)', 'vec3(P.y,.5,0)', '1.75'),
  // robot under an umbrella, p.x: 1 rain, 0 sun, p.y shift
  rain: `vec2 map(vec3 p){gLook=.25;vec2 r=vec2(p.y,P.x>.5?10.:4.);r=U(r,robot(p,.35));vec3 q=p-vec3(1.5,3.1,.4);q.xy*=rot(.12);r=U(r,vec2(cap(q,vec3(0,-2.3,0),vec3(0,1.25,0),.06),7.));vec3 d=q+vec3(1.,0,0);float a=atan(d.z,d.x);float um=max(abs(length(d*vec3(1,1.6,1))-2.15)-.05,.12-d.y);r=U(r,vec2(um*.6,mod(floor(a*1.2732),2.)<.5?9.:1.));
   if(P.x>.5){vec3 w=p;w.y+=T*9.;w.x+=w.y*.0;vec3 k=round(w/vec3(.8,1.6,.8));vec3 g=w-k*vec3(.8,1.6,.8);float h=hash(k.xz+k.y*2.7);bool dry=length(p.xz-vec2(.5,.4))<2.2&&p.y<4.6;if(!dry&&p.z<2.5)r=U(r,vec2(h<.4?.35:cap(g-vec3((h-.5)*.4,0,(fract(h*9.)-.5)*.4),vec3(0,-.22,0),vec3(0,.22,0),.022),5.));else if(dry)r=U(r,vec2(max(2.3-length(p.xz-vec2(.5,.4)),.08)+.0,5.).x<r.x?vec2(max(2.3-length(p.xz-vec2(.5,.4)),.08),4.):r);}
   else r=U(r,vec2(length(p-vec3(-4.6,4.6,-5.))-1.3,6.));return r;}` + CAM('vec3(P.y,2.2,8.6)', 'vec3(P.y,2.3,0)', '2.'),
  // real keys and a phone, p.y shift
  keys: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);vec3 q=p-vec3(-.2,0,1.);for(int i=0;i<4;i++){vec2 c=i==0?vec2(0,-1.15):vec2(float(i-2)*1.15,0);float dn=.2*smoothstep(.6,.95,sin(T*4.+float(i)*1.9));vec3 k=q-vec3(c.x,.42-dn,c.y);float s=1.-.16*clamp(k.y+.3,0.,.6);r=U(r,vec2(box(vec3(k.x/s,k.y,k.z/s),vec3(.52,.36,.52),.14)*.8,i==0?9.:i==1?5.:i==2?3.:8.));}r=U(r,vec2(box(q-vec3(0,.05,-.5),vec3(2.,.08,1.4),.06),7.));
   vec3 h=p-vec3(-.2,2.5,-1.8);h.yz*=rot(.18);r=U(r,vec2(box(h,vec3(2.6,1.35,.12),.2),1.));r=U(r,vec2(box(h-vec3(0,0,.1),vec3(2.4,1.18,.06),.12),2.));for(int i=0;i<4;i++){vec2 c=i==0?vec2(-1.5,.05):vec2(-1.5+float(i-2)*.5,-.45);float dn=smoothstep(.6,.95,sin(T*4.+float(i)*1.9));r=U(r,vec2(length(h-vec3(c,.14))-.17-.07*dn,i==0?9.:i==1?5.:i==2?3.:8.));}r=U(r,vec2(torus(h-vec3(1.5,-.1,.16),.42,.05),6.));return r;}` + CAM('vec3(P.y+.8*sin(T*.5),3.7,7.6)', 'vec3(P.y,1.5,-.4)', '1.75'),
};
