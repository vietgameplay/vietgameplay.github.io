// Our own 3D pictures: a small ray marcher, no libraries, no outside models.
// const st = stage(width, height, { name: GLSL }); st.draw('name', seconds, [x, y, z, w]) paints one frame.
// Each scene defines  vec2 map(vec3 p)  -> distance, material   and   void cam(out vec3 eye, out vec3 at, out float zoom).
const STAGE_LIB = `#version 300 es
precision highp float;
uniform vec2 R; uniform float T; uniform vec4 P; uniform float AA, ZM; out vec4 O;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float cyl(vec3 p,float r,float h,float e){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float torus(vec3 p,float a,float b){return length(vec2(length(p.xy)-a,p.z))-b;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
// materials: 1 white shell, 2 dark glass (face), 3 gold, 4 floor, 5 accent, 6 glow, 7 dark metal, 8 green, 9 red, 10 ice blue, 11 orange, 12 earth
uniform vec3 SKY1, SKY2, ACC; uniform float MOOD;
// Our robot, 2 units wide. mood: 0 happy, 1 shocked, 2 doubtful, 3 money
vec3 gFace; float gLook;
vec2 robot(vec3 p,float wave){
  vec2 r=vec2(1e5,0.);
  vec3 h=p-vec3(0,2.25,0); h.xz*=rot(gLook); h.xy*=rot(.06*sin(T*2.1));
  if(length(p-vec3(0,1.3,0))>3.4) return vec2(length(p-vec3(0,1.3,0))-3.1,1.);
  r=U(r,vec2(box(h,vec3(1.12,.86,.86),.42),1.));
  float fc=box(h-vec3(0,0,.66),vec3(.92,.64,.26),.2);
  if(fc<r.x){r=vec2(fc,2.);} gFace=h;
  vec3 e=vec3(abs(h.x)-1.16,h.y,h.z); e.xy=e.yx; r=U(r,vec2(cyl(e,.3,.12,.05),5.));
  r=U(r,vec2(cap(h,vec3(0,.8,0),vec3(.08*sin(T*5.),1.25,0),.05),7.));
  r=U(r,vec2(length(h-vec3(.08*sin(T*5.),1.34,0))-.15,6.));
  r=U(r,vec2(cap(p,vec3(0,1.2,0),vec3(0,1.5,0),.2),7.));
  vec3 b=p-vec3(0,.62,0); r=U(r,vec2(box(b,vec3(.74,.66,.52),.36),1.));
  vec3 c=b-vec3(0,.08,.5); c.yz=c.zy; r=U(r,vec2(cyl(c,.2,.06,.03),6.));
  float up=wave; vec3 s=vec3(abs(p.x),p.yz);
  vec3 el=vec3(1.28,.85+.25*up,.25), ha=vec3(1.45+.1*sin(T*6.+p.x),.45+1.75*up,.65-.2*up);
  r=U(r,vec2(min(cap(s,vec3(.72,.95,0),el,.13),cap(s,el,ha,.13)),7.));
  r=U(r,vec2(length(s-ha)-.27,1.));
  return r;
}
vec3 faceCol(){
  vec2 q=gFace.xy; q.x=abs(q.x); float d; float bl=step(.97,fract(T*.31))*step(MOOD,.5);
  float m;
  if(MOOD<.5){ d=abs(length(q-vec2(.42,.06))-.17)-.055; d=max(d,-(q.y-.06)); if(bl>.5)d=rbox(q-vec2(.42,.12),vec2(.2,.04),.03);
    m=max(abs(length(gFace.xy-vec2(0,-.12))-.2)-.05,gFace.y+.14);}
  else if(MOOD<1.5){ d=abs(length(q-vec2(.42,.12))-.22)-.05; d=min(d,length(q-vec2(.42,.12))-.07); m=length((gFace.xy-vec2(0,-.32))*vec2(1.2,1.))-.15;}
  else if(MOOD<2.5){ float k=gFace.x>0.?.1:-.02; d=rbox(q-vec2(.42,.08),vec2(.18,.08+k),.05); m=rbox((gFace.xy-vec2(.05,-.34))*rot(.2),vec2(.2,.035),.03);}
  else { vec2 z=q-vec2(.42,.08); d=min(abs(length(z-vec2(0,.09))-.1)-.035,abs(length(z+vec2(0,.09))-.1)-.035); d=max(d,-min(max(-z.x-.0,z.y-.1)+.0,1.)*0.-1.); d=min(d,rbox(z,vec2(.025,.26),.02));
    m=max(abs(length(gFace.xy-vec2(0,-.1))-.26)-.06,gFace.y+.16);}
  d=min(d,m); return ACC*(1.6*smoothstep(.012,-.012,d)+.35*exp(-max(d,0.)*14.));
}
// gold coins in stacks; h(cell) sets the height
float coin(vec3 p,float r){float a=atan(p.z,p.x);float d=cyl(p,r+.008*cos(a*40.),.07,.025);return max(d,-cyl(p-vec3(0,.075,0),r*.78,.02,.005));}
vec2 stack(vec3 p,float r,float n,float s){float k=clamp(round(p.y/.15),0.,n-1.);vec3 q=p-vec3(0,k*.15,0);q.xz+=(vec2(hash(vec2(k,s)),hash(vec2(s,k)))-.5)*.12;return vec2(coin(q,r)*.8,3.);}
`;
const STAGE_MAIN = `
vec3 nrm(vec3 p){vec2 e=vec2(.0015,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
vec3 sky(vec3 d){vec3 c=mix(SKY2,SKY1,smoothstep(-.25,.6,d.y));
  float a=atan(d.x,-d.z); c+=.09*SKY2*smoothstep(-.2,.2,sin(a*14.+T*.35))*smoothstep(-.1,.35,d.y);return c;}
vec3 env(vec3 d){vec3 c=mix(SKY2*.5,SKY1*.7,d.y*.5+.5);
  c+=2.2*smoothstep(.86,.95,dot(d,normalize(vec3(-.6,.75,.5))))+1.1*smoothstep(.9,.96,dot(d,normalize(vec3(.85,.3,.5))))+.5*ACC*smoothstep(.7,1.,dot(d,normalize(vec3(.3,.1,-1.))));return c;}
float shadow(vec3 p,vec3 l){float r=1.,t=.05;for(int i=0;i<28;i++){float h=map(p+l*t).x;r=min(r,9.*h/t);t+=clamp(h,.03,.4);if(r<.01||t>9.)break;}return clamp(r,0.,1.);}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<5;i++){float h=.09*float(i);o+=(h-map(p+n*h).x)*s;s*=.6;}return clamp(1.-1.6*o,0.,1.);}
vec3 shade(vec3 ro,vec3 rd,out float hit){
  float t=.1;vec2 m;hit=0.;for(int i=0;i<150;i++){m=map(ro+rd*t);if(m.x<.001*t)break;t+=m.x*.9;if(t>40.)break;}
  if(t>40.)return sky(rd);
  hit=t;vec3 p=ro+rd*t;map(p);vec3 face=m.y==2.?faceCol():vec3(0);
  vec3 n=nrm(p),l=normalize(vec3(-.55,.95,.6)),v=-rd,r=reflect(rd,n);
  vec3 c;float ref,gl;
  if(m.y==1.){c=vec3(.93,.95,1.);ref=.12;gl=60.;}
  else if(m.y==2.){c=vec3(.015,.02,.045);ref=.25;gl=200.;}
  else if(m.y==3.){c=vec3(1.,.66,.12);ref=.75;gl=50.;}
  else if(m.y==4.){c=mix(SKY2,SKY1,.35)*.55;ref=.1;gl=20.;}
  else if(m.y==5.){c=ACC;ref=.15;gl=60.;}
  else if(m.y==6.){return ACC*1.7+.35;}
  else if(m.y==7.){c=vec3(.1,.11,.16);ref=.3;gl=50.;}
  else if(m.y==8.){c=vec3(.05,.6,.16);ref=.04;gl=10.;}
  else if(m.y==10.){c=vec3(.18,.5,1.);ref=.2;gl=80.;}
  else if(m.y==11.){c=vec3(1.,.36,.04);ref=.1;gl=40.;}
  else if(m.y==12.){c=vec3(.3,.2,.14);ref=.03;gl=10.;}
  else {c=vec3(.85,.02,.05);ref=.12;gl=60.;}
  float sh=shadow(p+n*.01,l),o=ao(p,n),dif=max(dot(n,l),0.),fr=pow(1.-max(dot(n,v),0.),4.);
  vec3 L=vec3(1.7,1.6,1.45)*dif*sh+(mix(SKY2,SKY1,.5+.5*n.y)*.75+.28)*o+ACC*.7*pow(max(dot(n,normalize(vec3(.8,.2,-.7))),0.),1.5);
  vec3 q=c*L; if(m.y==3.)q=c*(L*.35+mix(env(r),vec3(dot(env(r),vec3(.35))),.75)*1.25*o);else q+=env(r)*(ref+fr*.6)*o*.6;
  q+=pow(max(dot(r,l),0.),gl)*sh*(m.y==3.?vec3(2.5,2.,1.):vec3(1.));
  q+=face; q=mix(q,sky(rd),1.-exp(-.00012*t*t*t)); return q;
}
void main(){vec3 ro,at;float z;cam(ro,at,z);z*=ZM;vec3 f=normalize(at-ro),x=normalize(cross(f,vec3(0,1,0))),y=cross(x,f);vec3 s=vec3(0);float h;
  int N=int(AA);for(int i=0;i<N*N;i++){vec2 o=(vec2(i%N,i/N)+.5)/AA-.5;vec2 u=(2.*(gl_FragCoord.xy+o)-R)/R.y;vec3 c=shade(ro,normalize(u.x*x+u.y*y+z*f),h);s+=min(c,vec3(3.));}
  s/=AA*AA;s=s*(2.51*s+.03)/(s*(2.43*s+.59)+.14);O=vec4(pow(clamp(s,0.,1.),vec3(1./2.2)),1);}
`;
function stage(w, h, scenes) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('webgl2', { preserveDrawingBuffer: true }), P = {};
  const make = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s)); return s; };
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.viewport(0, 0, w, h);
  const prog = k => { if (P[k]) return P[k]; const p = g.createProgram();
    g.attachShader(p, make(g.VERTEX_SHADER, '#version 300 es\nlayout(location=0) in vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
    g.attachShader(p, make(g.FRAGMENT_SHADER, STAGE_LIB + scenes[k] + STAGE_MAIN)); g.linkProgram(p); return P[k] = p; };
  const rgb = x => [1, 3, 5].map(i => Math.pow(parseInt(x.slice(i, i + 2), 16) / 255, 2.2));
  c.draw = (k, t, { p = [0, 0, 0, 0], sky = ['#2b7bff', '#071d6b'], acc = '#35e0ff', mood = 0, aa = 1, zoom = 1 } = {}) => {
    const q = prog(k), u = n => g.getUniformLocation(q, n); g.useProgram(q);
    g.uniform2f(u('R'), w, h); g.uniform1f(u('T'), t); g.uniform4f(u('P'), ...p); g.uniform1f(u('AA'), aa); g.uniform1f(u('ZM'), zoom); g.uniform1f(u('MOOD'), mood);
    g.uniform3f(u('SKY1'), ...rgb(sky[0])); g.uniform3f(u('SKY2'), ...rgb(sky[1])); g.uniform3f(u('ACC'), ...rgb(acc)); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); };
  return c;
}
