precision highp float;
uniform vec2 res; uniform float t; // t: 0..1 (halqa)
const float PI = 3.14159265;
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float box3(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float box2(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
// yostiqdek shishgan ekstruziya
float puff(float d2, float z, float h, float r){ vec2 w=vec2(d2+r, abs(z)-h+r); return min(max(w.x,w.y),0.)+length(max(w,0.))-r; }
float spark(vec3 p, float s){ // to'rt qirrali daraja yulduzi
  p/=s; vec2 q=abs(p.xy); float a=length(q-vec2(1.))-.86; float d=max(-a, max(q.x,q.y)-1.); d=smax(d,(q.x+q.y)-1.02,.06);
  return puff(d,p.z,.24,.12)*s*.8; }
float mark2(vec2 p){ float d=box2(p,vec2(.62,.92),.2); float n=(-(p.y+.42)-0.0)-abs(p.x)*.85+ .0; // pastki o'yiq
  float notch=dot(vec2(abs(p.x),p.y+.50),normalize(vec2(.78,1.))); return smax(d,-(notch+.0)*1. - .0 > 0. && p.y<-.1 ? -notch : -1.,.05); }
float hop(float x){ return 4.*x*(1.-x); }
int mid; vec3 mcol;
float map(vec3 p){
  float d=1e5; mid=0;
  if(SCENE==0){
    vec3 q=p; q.y-=.05*sin(2.*PI*t); q.xz*=rot(.62*sin(2.*PI*t)); q.xy*=rot(.10+.05*sin(2.*PI*t+1.)); 
    d=puff(mark2(q.xy*.94)/.94,q.z,.33,.31)*.8; mcol=mix(vec3(1.,.55,.45),vec3(.36,.32,1.),smoothstep(-1.05,.35,q.y+.35*q.x));
    for(int i=0;i<3;i++){ float f=float(i); float a=2.*PI*(t+f/3.); vec3 c=vec3(cos(a)*1.17,(f-1.)*.42+.16*sin(a+f),sin(a)*1.0); vec3 s=p-c; s.xz*=rot(a*1.+f); s.xy*=rot(.35);
      float e=spark(s,.30-.05*f); if(e<d){ d=e; mid=1; mcol= i==0?vec3(1.,.60,.34): i==1?vec3(.47,.42,1.):vec3(1.,.70,.52); } }
  } else if(SCENE==1){
    for(int i=-3;i<=4;i++){ float k=float(i)-t; float e=smoothstep(-3.0,-1.9,k)*(1.-smoothstep(2.0,3.0,k)); if(e<.02) continue;
      vec3 c=vec3(k*.52,k*.40-.52,0.); float dip = i==0 ? .07*exp(-t*9.)*sin(min(t*22.,PI)) : (i==1 ? .07*smoothstep(.93,1.,t) : 0.);
      float b=box3(p-c-vec3(0.,-dip,0.), vec3(.29,.15,.60)*e, .13*e); if(b<d){ d=b; mid=0; mcol=mix(vec3(.42,.38,1.),vec3(1.,.66,.46),clamp((k+2.4)/5.,0.,1.)); } }
    float y=hop(clamp((t-.08)/.86,0.,1.)); float sq=1.-.26*(1.-smoothstep(0.,.10,t))-.26*smoothstep(.93,1.,t)+.10*sin(PI*clamp((t-.1)/.35,0.,1.));
    vec3 c=vec3(0., -.52+.15+.27*sq + y*.62 , 0.); // sharning o'zi joyida, zina ostidan yuradi
    c.x+= mix(0.,.0,t); c.y+= mix(0.,.40,smoothstep(.08,.94,t))-.40*t; c.x+= .52*smoothstep(.08,.94,t)-.52*t;
    vec3 q=(p-c)/vec3(1./sqrt(sq),sq,1./sqrt(sq)); float b=(length(q)-.27)*.72; if(b<d){ d=b; mid=1; mcol=vec3(1.,.58,.40); }
  } else {
    float a=2.*PI*t; vec3 q=p-vec3(.16*sin(a),.10*sin(2.*a),0.); q.xz*=rot(.42*sin(a)+.18); q.yz*=rot(-.20+.08*cos(a)); q.xy*=rot(-.72);
    vec3 r=q-vec3(0.,.34,0.); float ring=length(vec2(length(r.xy)-.60,r.z))-.125; float neck=max(length(q.xz)-.07,abs(q.y+.42)-.12);
    vec3 h=q+vec3(0.,.86,0.); h.y-=clamp(h.y,-.34,.34); float hd=length(h)-.155; float m=smin(ring,neck,.08);
    d=m; mid=1; mcol=vec3(.47,.43,1.); if(hd<d){ d=hd; mcol=vec3(1.,.56,.31); }
    float lens=max(length(r.xy)-.55, 0.); lens=max(length(vec3(r.xy,r.z*4.2))-.60,0.) ; lens=(length(vec3(r.xy,r.z*3.4))-.58)*.3; if(lens<d){ d=lens; mid=0; mcol=vec3(.72,.72,1.); }
    for(int i=0;i<2;i++){ float f=float(i); vec3 s=p-vec3(f<.5?1.02:-1.0, f<.5?.82:-.62, -.1)-vec3(0.,.06*sin(a+f*2.),0.); s.xz*=rot(a+f); float e=spark(s,f<.5?.24:.18); if(e<d){ d=e; mid=1; mcol=f<.5?vec3(1.,.66,.44):vec3(.55,.51,1.); } }
  }
  return d;
}
vec3 nrm(vec3 p){ vec2 e=vec2(.0012,0.); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }
float soft(vec3 d, vec3 c, vec3 u, vec2 s, float b){ c=normalize(c); vec3 r=normalize(cross(u,c)), v=cross(c,r); float z=dot(d,c); if(z<=0.) return 0.; vec2 q=vec2(dot(d,r),dot(d,v))/z; vec2 w=smoothstep(s+b,s-b,abs(q)); return w.x*w.y; }
vec3 env(vec3 d){ // studiya: yuqorida oq, pastda binafsha, yon tomondan shaftoli
  vec3 c=mix(vec3(.50,.47,.92),vec3(.93,.92,1.),smoothstep(-.7,.75,d.y)); c=mix(c,vec3(1.,.72,.55),.75*smoothstep(.15,1.,dot(d,normalize(vec3(.9,-.35,.25)))));
  c=mix(c,vec3(.33,.29,.78),.8*smoothstep(.35,1.,dot(d,normalize(vec3(-.6,-.75,-.1)))));
  c+=2.4*soft(d,vec3(-.7,.9,.7),vec3(0.,1.,0.),vec2(.52,.30),.05); c+=1.3*soft(d,vec3(1.,.35,.45),vec3(0.,1.,0.),vec2(.10,.75),.04); c+=.9*soft(d,vec3(0.,.2,-1.),vec3(0.,1.,0.),vec2(.9,.5),.35); return c; }
vec4 shot(vec2 uv){
  vec3 ro=vec3(0.,.15,5.2), rd=normalize(vec3(uv,-3.05)); if(SCENE==1){ ro=vec3(-2.6,1.8,5.3); vec3 f=normalize(vec3(.06,-.10,0.)-ro), r=normalize(cross(f,vec3(0.,1.,0.))), u=cross(r,f); rd=normalize(uv.x*r+uv.y*u+2.95*f); }
  float s=0.; bool hit=false; for(int i=0;i<150;i++){ float h=map(ro+rd*s); if(h<.0008){ hit=true; break; } s+=h; if(s>9.) break; }
  if(!hit) return vec4(0.);
  vec3 p=ro+rd*s; map(p); int id=mid; vec3 col=mcol; vec3 n=nrm(p); float nv=max(dot(n,-rd),0.); float F=.045+.955*pow(1.-nv,5.);
  vec3 rl=env(reflect(rd,n)); vec3 o;
  if(id==0){ // haqiqiy sinish: ichidan o'tib chiqish joyi topiladi, ranglar biroz ajraladi
    vec3 ri=refract(rd,n,1./1.42); float w=.03; for(int i=0;i<46;i++){ float h=-map(p+ri*w); if(h<.001) break; w+=max(h,.006); }
    vec3 q=p+ri*w, m=-nrm(q); vec3 a=refract(ri,m,1.38), b=refract(ri,m,1.42), c=refract(ri,m,1.46); vec3 tr=reflect(ri,m); if(dot(a,a)<.01) a=tr; if(dot(b,b)<.01) b=tr; if(dot(c,c)<.01) c=tr;
    vec3 g=vec3(env(a).r,env(b).g,env(c).b); vec3 absb=exp(-(1.-col)*w*(SCENE==2?.5:1.55)); o=min(g,vec3(1.5))*absb*.92+col*.10; o=mix(o,rl,F)+.0;
    float irid=pow(1.-nv,2.5); o+=irid*.28*(.5+.5*cos(6.283*(nv*1.3+vec3(0.,.33,.67))));
  } else { vec3 L=normalize(vec3(-.6,.95,.7)); float df=.5+.5*dot(n,L); float ao=clamp(map(p+n*.18)/.18,0.,1.)*.45+.55; vec3 sss=mix(col*mix(vec3(.93,.74,.80),vec3(.72,.70,.92),step(.7,col.b)),min(col*1.12+.03,1.05),smoothstep(.1,.95,df)); o=sss*(1.02+.26*df)*mix(1.,ao,.6); o=mix(o,rl,F*.9+.06); o+=pow(max(dot(reflect(rd,n),L),0.),60.)*.7; }
  o=o/(1.+.16*o); o=pow(clamp(o,0.,1.),vec3(.96)); float al=1.; if(SCENE==2&&id==0) al=.62+.38*clamp(F*2.+ (rl.r>1.3?.6:0.),0.,1.);
  return vec4(o,al);
}
void main(){ vec4 a=vec4(0.); for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec2 uv=(gl_FragCoord.xy+vec2(x,y)*.5-.5*res)/res.y*2.; vec4 c=shot(uv); a+=vec4(c.rgb*c.a,c.a); } a*=.25; gl_FragColor=a; }
