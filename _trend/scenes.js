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
  // two robots with the same face, p: gap, shift, closer, arms
  twins: `vec2 map(vec3 p){float s=p.x<0.?-1.:1.;vec3 q=p-vec3(s*(1.9+P.x),0,0);gLook=-s*(.42+.08*sin(T*1.3));vec2 r=vec2(p.y,4.);r=U(r,robot(q,P.w));vec3 n=q-vec3(0,1.36,0);r=U(r,vec2(torus(n.xzy,.5,.2),s<0.?10.:9.));r=U(r,vec2(cap(q,vec3(.3,1.3,.5),vec3(.42,.55,.72),.15),s<0.?10.:9.));return r;}` + CAM('vec3(P.y,1.9,9.-P.z)', 'vec3(P.y,1.8,0)', '2.'),
  // the blade of the Terror, nobody under it, p.x: height 0..1, p.y shift, p.z closer
  blade: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);r=U(r,vec2(box(p-vec3(0,.3,0),vec3(2.4,.3,1.5),.05),12.));vec3 s=vec3(abs(p.x)-1.25,p.y-2.9,p.z);r=U(r,vec2(box(s,vec3(.18,2.6,.2),.04),12.));r=U(r,vec2(box(p-vec3(0,5.5,0),vec3(1.65,.2,.26),.05),12.));
   vec3 q=p-vec3(0,mix(1.6,4.4,P.x),0);r=U(r,vec2(max(box(q,vec3(1.08,.75,.05),.01),dot(q.xy,normalize(vec2(.5,-1.)))-.42)*.9,1.));r=U(r,vec2(box(q-vec3(0,.85,0),vec3(1.08,.2,.16),.03),7.));r=U(r,vec2(cap(p,vec3(0,q.y+q.y*0.+5.4,0),vec3(0,5.4,0),.04),7.));r=U(r,vec2(length(p-vec3(-4.,5.2,-7.))-1.5,6.));return r;}` + CAM('vec3(1.6*sin(.4+T*.3)+P.y,2.4,9.4-P.z)', 'vec3(P.y,2.9,0)', '1.9'),
  // an old fortress with one lit window, p.y shift, p.z closer
  fort: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);float k=clamp(round(p.x/2.1),-2.,2.);vec3 q=p-vec3(k*2.1,0,0);float a=atan(q.z,q.x);float t=cyl(q-vec3(0,2.,0),.82,2.,.06);float c=max(cyl(q-vec3(0,4.2,0),.95,.32,.03),-max(.12-q.y+4.2,abs(sin(a*4.))*.5-.2));r=U(r,vec2(min(t,c*.6),12.));r=U(r,vec2(box(p-vec3(0,1.5,-.2),vec3(4.4,1.5,.4),.05),12.));
   r=U(r,vec2(box(q-vec3(0,2.9,.8),vec3(.13,.32,.1),.05),k==1.?6.:7.));r=U(r,vec2(box(p-vec3(1.05,.7,.25),vec3(.36,.7,.1),.1),7.));return r;}` + CAM('vec3(1.4*sin(T*.35)+P.y,1.7,10.-P.z)', 'vec3(P.y,2.3,0)', '1.9'),
  // an open book by candlelight, p.x: flame, p.y shift, p.z closer
  desk: `vec2 map(vec3 p){vec2 r=vec2(p.y,12.);vec3 q=p-vec3(-1.3,.2,.3);q.xz*=rot(.18);vec3 s=vec3(abs(q.x)-1.2,q.y,q.z);s.xy*=rot(-.1);r=U(r,vec2(box(s-vec3(0,-.08,0),vec3(1.24,.05,1.65),.02),9.));r=U(r,vec2(box(s-vec3(-.02,.1,0),vec3(1.14,.16,1.54),.05),1.));
   float l=clamp(round(s.z/.26),-4.,4.);r=U(r,vec2(box(s-vec3(0,.265,l*.26),vec3(l==4.?.45:.85,.008,.035),.004),7.));
   vec3 c=p-vec3(2.5,0,-.2);r=U(r,vec2(cyl(c-vec3(0,.1,0),.95,.1,.05),3.));r=U(r,vec2(cyl(c-vec3(0,1.2,0),.42,1.1,.08),1.));float d=cap(c,vec3(.4,1.6,.12),vec3(.42,2.15,.1),.09);r=U(r,vec2(smin(d,length(c-vec3(.42,1.5,.12))-.13,.1),1.));r=U(r,vec2(cap(c,vec3(0,2.3,0),vec3(0,2.5,0),.035),7.));
   if(P.x>.05){vec3 f=c-vec3(.05*sin(T*7.),2.85+.03*sin(T*11.),0);f.y*=.5;f.x+=.05*sin(T*8.+f.y*5.);r=U(r,vec2((length(f)-.24*P.x)*.5,6.));}return r;}` + CAM('vec3(P.y,3.1,7.2-P.z)', 'vec3(P.y,1.05,0)', '1.9'),
  // a noise meter beside a robot with a crisp, p.x: level 0..1, p.y shift, p.z arms, p.w: 1 crisp in front
  meter: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);gLook=.4;r=U(r,robot(p-vec3(-1.9,0,-.2),P.z));vec3 q=p-vec3(2.2,0,0);r=U(r,vec2(box(q-vec3(0,2.3,-.35),vec3(.95,2.35,.2),.15),7.));float k=clamp(floor(q.y/.44),0.,9.);r=U(r,vec2(box(q-vec3(0,k*.44+.32,0),vec3(.72,.16,.2),.06)*.9,k+.5<P.x*10.?(k<5.?8.:k<8.?11.:9.):2.+5.));
   if(P.w>.5){vec3 c=p-vec3(-1.05,1.72+.06*sin(T*3.),1.35);c.xz*=rot(.5);c.yz*=rot(.9);float d=max(abs(length(c+vec3(0,1.1,0))-1.12)-.025,length(c.xz*vec2(1.,1.25))-.5-.02*sin(atan(c.z,c.x)*7.));d=max(d,-c.y-.5);r=U(r,vec2(d*.8,3.));}return r;}` + CAM('vec3(P.y,2.1,8.2)', 'vec3(P.y,2.1,0)', '1.9'),
  // three snacks on stands: marshmallow, cookie, crisp, p.y shift, p.z closer
  snacks: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);float k=clamp(round(p.x/3.4),-1.,1.);vec3 q=p-vec3(k*3.4,0,0);r=U(r,vec2(cyl(q-vec3(0,.55,0),1.1,.55,.08),k<0.?10.:k>0.?9.:8.));vec3 c=q-vec3(0,2.05+.12*sin(T*2.+k*2.),0);c.xz*=rot(T*.7);c.yz*=rot(.55);
   if(k<0.)r=U(r,vec2(cyl(c,.6,.55,.24),1.));else if(k<.5){float d=cyl(c,.95,.17,.13);r=U(r,vec2(d,12.));vec2 g=clamp(round(c.xz/.5),-1.,1.);r=U(r,vec2(length(c-vec3(g.x*.5+.1*sin(g.y*3.),.17,g.y*.5+.1*cos(g.x*4.)))-.13,7.));}
   else r=U(r,vec2(max(max(abs(length(c+vec3(0,1.9,0))-1.95)-.035,-c.y-.7),length(c.xz*vec2(1.,1.25))-.95-.03*sin(atan(c.z,c.x)*7.))*.8,3.));return r;}` + CAM('vec3(P.y,2.4,9.6-P.z)', 'vec3(P.y,1.55,0)', '2.'),
  // a snack packet being opened, p.x: how far, p.y shift, p.z closer
  packet: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);gLook=.5;r=U(r,robot(p-vec3(-1.9,0,-.3),.35));vec3 q=p-vec3(1.6,1.75+.03*sin(T*30.)*P.x,.3);q.xz*=rot(-.3);float e=abs(q.y)/1.6;float th=.55*sqrt(max(1.-e*e*.92,.02))+.02*sin(q.x*9.+q.y*4.)*sin(q.y*7.);float d=max(max(abs(q.z)-th,abs(q.x)-1.15),abs(q.y)-1.6-.03*sin(q.x*30.));d=max(d,q.y-1.6+.55*P.x-.05*sin(q.x*14.));r=U(r,vec2(d*.55,9.));r=U(r,vec2(max(length(q.xy+vec2(0,.1))-.6,abs(abs(q.z)-th)-.03)*.55,3.));
   if(P.x>.4){vec3 c=q-vec3(.35,1.2+.25*P.x,0);c.yz*=rot(1.2);r=U(r,vec2(max(max(abs(length(c+vec3(0,1.1,0))-1.12)-.025,-c.y-.5),length(c.xz)-.5)*.8,3.));c=q-vec3(-.4,1.1+.2*P.x,.1);c.yz*=rot(1.4);r=U(r,vec2(max(max(abs(length(c+vec3(0,1.1,0))-1.12)-.025,-c.y-.5),length(c.xz)-.45)*.8,3.));}return r;}` + CAM('vec3(P.y,2.1,7.8-P.z)', 'vec3(P.y,1.8,0)', '2.'),
  // a hand of cards, p.x: how far it is fanned, p.y shift, p.z closer
  cards: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);for(int i=0;i<5;i++){float f=float(i)-2.;vec3 q=p-vec3(0,.6,f*.1);q.xy*=rot(f*.3*P.x);q-=vec3(0,1.9,0);r=U(r,vec2(box(q,vec3(.82,1.2,.03),.09),1.));vec3 d=q-vec3(0,0,.04);d.xy*=rot(.785);float m=i==1||i==3?7.:9.;r=U(r,vec2(box(d,vec3(.3,.3,.03),.02),m));d=q-vec3(-.58,.92,.04);d.xy*=rot(.785);r=U(r,vec2(box(d,vec3(.1,.1,.03),.01),m));}
   for(int i=0;i<2;i++)r=U(r,stack(p-vec3(float(i)*5.4-2.7,.05,.8),.5,5.+4.*float(i),float(i)));return r;}` + CAM('vec3(P.y+.5*sin(T*.6),2.3,7.6-P.z)', 'vec3(P.y,2.1,0)', '1.95'),
  // a comedy stage, p.x: arms, p.y shift, p.z closer
  mic: `vec2 map(vec3 p){vec2 r=vec2(p.y+.02*step(.5,fract(p.x*.7)),12.);r=U(r,vec2((p.z+2.6+.28*sin(p.x*3.2)+.08*sin(p.x*7.))*.7,9.));gLook=.35+.12*sin(T*1.7);r=U(r,robot(p-vec3(-.5,0,-.2),P.x));vec3 s=p-vec3(.75,0,1.25);r=U(r,vec2(cyl(s-vec3(0,.05,0),.5,.05,.03),7.));r=U(r,vec2(cap(s,vec3(0,.1,0),vec3(0,1.5,0),.045),7.));r=U(r,vec2(cap(s,vec3(0,1.45,0),vec3(-.3,1.78,-.05),.09),7.));r=U(r,vec2(length(s-vec3(-.36,1.85,-.06))-.19,3.));return r;}` + CAM('vec3(P.y,1.9,7.8-P.z)', 'vec3(P.y,1.85,0)', '2.'),
  // three judges with paddles, p.x: paddles up, p.y shift, p.z: 1 tick, 0 cross, p.w closer
  judges: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);r=U(r,vec2(box(p-vec3(0,.6,.7),vec3(4.4,.6,.5),.08),12.));float k=clamp(round(p.x/2.9),-1.,1.);vec3 q=p-vec3(k*2.9,0,-.5);float m=k<0.?10.:k>0.?8.:11.;vec3 h=q-vec3(.04*sin(T*2.+k),2.55,0);r=U(r,vec2(length(h)-.62,m));vec3 b=q-vec3(0,1.2,0);r=U(r,vec2(max(length(b.xz)-mix(.85,.4,clamp((q.y)/2.,0.,1.)),abs(b.y)-1.)*.8,m));r=U(r,vec2(length(vec3(abs(h.x)-.2,h.y-.05,h.z-.57))-.08,7.));
   float u=clamp(P.x*1.6-.3*(k+1.),0.,1.);vec3 d=q-vec3(.95,mix(.3,3.05,u),1.05);r=U(r,vec2(cap(d,vec3(0,-1.3,0),vec3(0,-.4,0),.07),12.));r=U(r,vec2(cyl(d.xzy,.62,.06,.03),1.));vec3 g=d-vec3(0,0,.09);float x;if(P.z>.5)x=min(cap(g,vec3(-.28,0,0),vec3(-.08,-.22,0),.07),cap(g,vec3(-.08,-.22,0),vec3(.3,.25,0),.07));else x=min(cap(g,vec3(-.25,-.25,0),vec3(.25,.25,0),.07),cap(g,vec3(-.25,.25,0),vec3(.25,-.25,0),.07));r=U(r,vec2(x,P.z>.5?8.:9.));return r;}` + CAM('vec3(P.y,2.4,10.-P.w)', 'vec3(P.y,2.1,0)', '1.95'),
  // person against robot, p.x and p.y: height of each block, p.z shift, p.w closer
  podium: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);r=U(r,vec2(box(p-vec3(-1.9,P.x*.5,0),vec3(1.25,P.x*.5,1.),.06),10.));r=U(r,vec2(box(p-vec3(1.9,P.y*.5,0),vec3(1.25,P.y*.5,1.),.06),9.));gLook=-.45;r=U(r,robot(p-vec3(1.9,P.y,0),.1));vec3 q=p-vec3(-1.9,P.x,0);r=U(r,vec2(length(q-vec3(0,2.2,0))-.65,11.));r=U(r,vec2(max(length(q.xz)-mix(.85,.35,clamp(q.y/1.9,0.,1.)),abs(q.y-.9)-.9)*.8,11.));vec3 h=q-vec3(0,2.2,0);r=U(r,vec2(length(vec3(abs(h.x-.1)-.2,h.y-.06,h.z-.6))-.08,7.));
   vec3 s=vec3(abs(q.x),q.yz);r=U(r,vec2(cap(s,vec3(.5,1.3,0),vec3(1.05,2.+.2*sin(T*7.),.2),.13),11.));return r;}` + CAM('vec3(P.z,2.6,10.4-P.w)', 'vec3(P.z,2.4,0)', '1.95'),
  // a wall of near-identical photos, p.x: the copies shrink away, p.y shift, p.z closer
  photos: `vec2 map(vec3 p){vec2 r=vec2(p.y+.2,4.);vec2 k=clamp(round((p.xy-vec2(0,2.4))/vec2(1.75,1.45)),vec2(-2,-1),vec2(2,1));bool best=k.x==0.&&k.y==0.;float s=best?1.+.25*P.x:max(1.-clamp(P.x*2.2-.22*(k.x+2.)-.1*(k.y+1.),0.,1.),.02);vec3 q=(p-vec3(k*vec2(1.75,1.45)+vec2(0,2.4),best?.3*P.x:0.))/s;q.xz*=rot(.12*sin(T+k.x+k.y));vec2 o=vec2(box(q,vec3(.78,.62,.05),.05),1.);o=U(o,vec2(box(q-vec3(0,.04,.04),vec3(.68,.48,.03),.02),10.));o=U(o,vec2(length(q-vec3(.35,.25,.07))-.12,3.));vec3 h=q-vec3(-.2,-.42,.07);h.xy*=rot(.785);o=U(o,vec2(max(box(h,vec3(.36,.36,.02),.02),-(q.y+.42)),8.));if(s<.03)return vec2(min(r.x,length(q*s)+.3),4.);if(best&&P.x>.6){vec3 g=q-vec3(.6,-.5,.18);o=U(o,vec2(cyl(g.xzy,.28,.05,.02),8.));o=U(o,vec2(min(cap(g,vec3(-.13,0,.08),vec3(-.03,-.1,.08),.035),cap(g,vec3(-.03,-.1,.08),vec3(.14,.11,.08),.035)),1.));}o.x*=s*.8;return U(r,o);}` + CAM('vec3(P.y+.4*sin(T*.5),2.5,8.4-P.z)', 'vec3(P.y,2.35,0)', '1.95'),
  // a tall double door with light behind it, p.x: open 0..1, p.y shift, p.z closer
  door: `vec2 map(vec3 p){vec2 r=vec2(p.y,4.);for(int i=0;i<3;i++)r=U(r,vec2(box(p-vec3(0,.1+float(i)*.2,.9-float(i)*.3),vec3(2.7-float(i)*.25,.1,1.4-float(i)*.3),.03),1.));vec3 q=p-vec3(0,.6,0);float in1=max(abs(q.x)-1.5,max(-q.y,q.y>2.8?length(q.xy-vec2(0,2.8))-1.5:-1.));float fr=max(max(length(max(abs(vec2(q.x,q.y-1.4))-vec2(1.85,1.4),0.)),-1.),-1.);float o2=q.y>2.8?length(q.xy-vec2(0,2.8))-1.85:abs(q.x)-1.85;r=U(r,vec2(max(max(max(o2,-in1),abs(q.z)-.35),-q.y)*.8,3.));
   if(P.x>.01)r=U(r,vec2(max(in1+.02,abs(q.z+.3)-.03),6.));float s=q.x<0.?-1.:1.;vec3 d=vec3(abs(q.x)-1.5,q.y,q.z);d.xz*=rot(-1.75*P.x);d.x+=1.5;float dx=abs(d.x-.75)-.74;float lf=max(max(dx,abs(d.z)-.09),max(-d.y,d.y>2.8?length(vec2(d.x,d.y-2.8))-1.48:-1.));r=U(r,vec2(lf*.8,10.));vec2 g=vec2(d.x-.75,mod(d.y,1.3)-.65);if(d.y<2.6&&d.y>0.)r=U(r,vec2(max(abs(rbox(g,vec2(.48,.45),.08))-.04,abs(d.z)-.14)*.8,3.));r=U(r,vec2(length(d-vec3(.16,1.55,.2))-.13,3.));return r;}` + CAM('vec3(P.y+.7*sin(T*.4),2.1,9.4-P.z)', 'vec3(P.y,2.45,0)', '1.95'),
  // an old key above a night city, p.x: turn, p.y shift, p.z closer
  key: `vec2 map(vec3 p){vec2 k=round(p.xz/1.5);vec2 r=vec2(p.y+3.2,4.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 c=k+vec2(i,j);float h=.4+1.7*hash(c);vec3 q=p-vec3(c.x*1.5,-3.2+h,c.y*1.5);r=U(r,vec2(box(q,vec3(.5,h,.5),.04)*.8,7.));r=U(r,vec2(box(q-vec3(0,h*.4,0),vec3(.52,.07,.3),.02)*.8,hash(c+3.)>.45?6.:7.));}
   vec3 q=p-vec3(0,1.9+.12*sin(T*1.6),0);q.xy*=rot(-.6);q.xz*=rot(T*1.1+P.x);float d=1e5;for(int i=0;i<3;i++){float a=1.5708+float(i)*2.0944;d=min(d,torus(q-vec3(cos(a)*.42,1.45+sin(a)*.42,0),.38,.12));}d=min(d,cap(q,vec3(0,.7,0),vec3(0,-1.9,0),.13));d=min(d,cyl(q-vec3(0,.62,0),.24,.08,.03));d=min(d,cyl(q-vec3(0,.38,0),.2,.05,.03));d=min(d,box(q-vec3(.42,-1.7,0),vec3(.34,.12,.1),.03));d=min(d,box(q-vec3(.36,-1.3,0),vec3(.28,.1,.1),.03));d=min(d,box(q-vec3(.65,-1.52,0),vec3(.1,.2,.1),.03));r=U(r,vec2(d*.9,3.));return r;}` + CAM('vec3(P.y,2.4,8.2-P.z)', 'vec3(P.y,1.7,0)', '1.95'),
  // small planets, p.x: how many are there (0..3), p.y shift, p.z closer
  worlds: `vec2 map(vec3 p){vec2 r=vec2(p.y+3.4,4.);float k=clamp(round(p.x/3.7),-1.,1.),s=clamp(P.x-k-1.,0.,1.);if(s<.02)return vec2(min(r.x,max(.3,1.95-abs(p.x-k*3.7))),4.);vec3 q=(p-vec3(k*3.7,2.+.2*sin(T*1.4+k*2.),0))/s;q.xz*=rot(T*.6);vec2 o=vec2(length(q)-1.2,k<0.?11.:k>0.?8.:7.);
   if(k<0.){float a=atan(q.z,q.x),f=round(a/.785)*.785;vec3 g=q;g.xz*=rot(f);o=U(o,vec2(length(g-vec3(1.12,.35,0))-.24,3.));o=U(o,vec2(length(g-vec3(.85,-.85,0))-.2,9.));}else if(k<.5){vec3 g=q-vec3(0,1.2,0);o=U(o,vec2(box(g-vec3(0,.3,0),vec3(.42,.35,.34),.03),12.));vec3 t=g-vec3(0,.65,0);o=U(o,vec2((abs(t.x)*.7+t.y*.7-.36)>-9.?max(abs(t.x)*.75+t.y*.75-.38,max(-t.y,abs(t.z)-.38))*.8:1.,9.));o=U(o,vec2(box(vec3(abs(g.x)-.2,g.y-.3,abs(g.z)-.34),vec3(.08,.12,.03),.01),6.));vec3 c=q;c.yz*=rot(.4);o=U(o,vec2(torus(c.xzy,1.75,.05),5.));}
   else{float a=atan(q.z,q.x),f=round(a/1.0472)*1.0472;vec3 g=q;g.xz*=rot(f);g-=vec3(.75,1.,0);g.xy*=rot(.6);o=U(o,vec2(box(g,vec3(.16,.4+.12*sin(f*5.),.16),.04),10.));o=U(o,vec2(length(q-vec3(0,1.55,0))-.3,3.));}
   o.x*=s*.85;return U(r,o);}` + CAM('vec3(P.y,2.4,11.-P.z)', 'vec3(P.y,1.9,0)', '2.'),
  // a crooked old house and two ghosts, p.x: ghosts out, p.y shift, p.z closer
  haunt: `vec2 map(vec3 p){vec2 r=vec2(p.y-.1*sin(p.x*1.1)*sin(p.z),4.);vec3 q=p;q.x+=.06*q.y*sin(q.y*.8);r=U(r,vec2(box(q-vec3(0,1.3,-.6),vec3(1.7,1.3,1.),.04),7.));vec3 t=q-vec3(0,2.6,-.6);r=U(r,vec2(max(abs(t.x)*.62+t.y*.78-1.25,max(-t.y,abs(t.z)-1.15))*.8,9.));vec3 s=vec3(abs(q.x)-1.9,q.y,q.z+.4);r=U(r,vec2(cyl(s-vec3(0,1.8,0),.62,1.8,.04),7.));r=U(r,vec2(max(length(s.xz)*.88+(s.y-3.6)*.47-.72,3.55-s.y)*.8,9.));
   vec3 w=vec3(abs(q.x)-.65,abs(q.y-1.5)-.45,q.z-.42);r=U(r,vec2(box(w,vec3(.2,.24,.04),.03),6.));r=U(r,vec2(box(s-vec3(0,2.7,.6),vec3(.14,.28,.05),.03),6.));
   float k=p.x<0.?-1.:1.;vec3 g=p-vec3(k*mix(1.2,3.1,P.x),1.7+.25*sin(T*2.+k),mix(-1.,1.5,P.x));float a=atan(g.z,g.x);float d=length(vec3(g.x,max(g.y-.2,0.),g.z))-.62-.05*sin(a*5.+T*4.)*clamp(-g.y,0.,1.);d=max(d,-g.y-.85-.1*sin(a*5.+T*4.));r=U(r,vec2(d*.7,1.));r=U(r,vec2(length(vec3(abs(g.x+k*.1)-.2,g.y-.3,g.z-.55))-.12,7.));return r;}` + CAM('vec3(P.y+.8*sin(T*.4),2.3,9.6-P.z)', 'vec3(P.y,2.2,0)', '1.95'),
};
