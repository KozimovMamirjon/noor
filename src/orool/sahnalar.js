// Musiqa joyining 10 manzarasi: hammasi 200x32 nuqtadan chiziladi. Shakl g'oyasi: Kris Puckettning nuqtali oti (bencho.dev), manzaralar o'zimizniki.
// Har birida: qahramon turgan joy = qo'shiqning qayerdaligi, yorug' qismi = chalingani, harakat = haqiqiy ovoz, pauzaning o'z holati bor (k: 0 yurmoqda, 1 to'xtagan).
// f(t: soniya, c: ranglar, p: 0..1, k: pauza, lx: qahramon ustuni). S: hozir chizilayotgan holat (manzara.js dagi s), v: tarqalganda nuqtalar uchadigan tomon, b: zarb/daqiqa.
const M=Math,PI=M.PI,sin=M.sin,cos=M.cos,rd=M.round,fl=M.floor,hy=M.hypot;
const cl=(x,a=0,b=1)=>M.max(a,M.min(b,x)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),sm=t=>{t=cl(t);return t*t*(3-2*t)},mod=(a,b)=>((a%b)+b)%b;
const rnd=(x,y=0)=>{const s=sin(x*127.1+y*311.7)*43758.5453;return s-fl(s)},nz=x=>{const i=fl(x),f=sm(x-i);return rnd(i)*(1-f)+rnd(i+1)*f};
const W=200,H=32,WH=[236,236,244],BK=[0,0,0],lo=document.createElement("canvas"),lx2=lo.getContext("2d");lo.width=W;lo.height=H;const im=lx2.createImageData(W,H),B=new Float32Array(W*H*3);
const tile=document.createElement("canvas");tile.width=tile.height=6;const tx=tile.getContext("2d");tx.arc(3,3,2.35,0,7);tx.fill();
let S;
const put=(x,y,c,a=1)=>{x=rd(x);y=rd(y);if((x<S.tw&&y<14)||(x>S.rw&&y<14))a*=.13;if(S.tr<1){const r=rnd(x,y),h=S.tr<.5?S.tr*2:2-S.tr*2,d=sm(h*1.7-r*.7);x=rd(x+S.g.v[0]*d*(.3+r));y=rd(y+S.g.v[1]*d*(.3+r));a*=1-d}if(!(a>0)||x<0||y<0||x>=W||y>=H)return;const k=(y*W+x)*3;a=M.min(1,a);for(let i=0;i<3;i++)B[k+i]+=(c[i]-B[k+i])*a};
const spr=(R,x,y,C,a=1)=>R.forEach((s,r)=>{for(let i=0;i<s.length;i++)C[s[i]]&&put(x+i,y+r,C[s[i]],a)});
const kon=(R,x,y,a=.85)=>R.forEach((s,r)=>{for(let i=0;i<s.length;i++)if(s[i]!==".")for(let v=-1;v<2;v++)for(let u=-1;u<2;u++)put(x+i+u,y+r+v,BK,a)});
const rsp=(R,x,y,g,C)=>{const w=R[0].length,h=R.length,q=cos(g),n=sin(g);for(let j=-11;j<=11;j++)for(let i=-14;i<=14;i++){const e=C[R[rd(-i*n+j*q+(h-1)/2)]?.[rd(i*q+j*n+(w-1)/2)]];e&&put(x+i,y+j,e)}};
const glow=(x,y,r,c,a)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=hy(i,j)/r;d<1&&put(x+i,y+j,c,a*(1-d)**2)}};
const line=(a,b,x,y,c,o)=>{const n=M.max(M.abs(x-a),M.abs(y-b))|0||1;for(let i=0;i<=n;i++)put(a+(x-a)*i/n,b+(y-b)*i/n,c,o)};
const oy=(x,y,r,c,a=1)=>{for(let j=-r-3;j<=r+3;j++)for(let i=-r-3;i<=r+3;i++){const d=hy(i,j);if(d<=r-.3){const u=i/r,v=j/r;put(x+i,y+j,mix(mix(mix(c.c,c.m,sm(v*.6+.5)),c.y,sm(1.15-hy(u-.45,v+.4))),WH,.12),a)}else if(d<r+2.6)put(x+i,y+j,c.m,a*(.1+.34*S.lv)*(r+2.6-d)/2.8)}};
const sky=(t,c,n,h=17)=>{for(let i=0;i<n;i++){const r=rnd(i,11);put(rnd(i,3)*W,rnd(i,7)*h,mix(WH,c.m,r*.5),.14+.45*r*(.55+.45*sin(t*(.6+r*1.8)+r*40)))}};
const tog=(c,v,h,g)=>{for(let x=0;x<W;x++){const w=x+S.sx*v,q=h+7*nz(w*.05)+3*nz(w*.14+7);for(let y=0;y<q;y++)if(y>q-1||((x+fl(S.sx*v)+y)%3===0&&y>q-5))put(x,g-y,mix(c.m,WH,.3),y>q-1?.32:.12)}};
const his=w=>{let s=0;for(let i=-3;i<=3;i++)s+=(S.lev.get(w+i)??(.06+1.15*nz((w+i)*.115)*nz((w+i)*.037+9)))*(4-M.abs(i));return s/16},yer=w=>2.3+1.9*nz(w*.045)+.7*nz(w*.13+40);
const Q={
tu:["............##..","............####","...#...#....##..","..###o###...##..","..##ooo##..##...",".###ooo######...","####ooo#####....","###########.....",".##########....."],
lo:["#####......##..",".###.......##..",".#o#..###..##..",".#o#.#####.##..",".#############.",".##############",".##############"],va:[".############.","##############","#oo#oo#oo#oo##","#oo#oo#oo#oo##","##############",".############."],
ca:["....######......","...#oo##oo#.....",".##############.","################","################"],
ke:["........#..........","....ww..#..w.......","...www..#.www......","..wwww..#.wwww.....",".wwwww..#.wwwww....",".wwwww..#.wwwwww...","........#..........","##......#........##",".#################.","..###o###o###o###..","...#############..."],
ra:["ff.............",".ff#####.......","..#########rr..","..##o##o###rrr.","..#########rr..",".ff#####.......","ff............."],as:[".##..","#oo#.","####.",".##.#","#..#."],
bu:["....###..","...##e#bb","..#####..",".#####...","####.....","##......."],bz:["...###...","..#####..",".#######.",".######..","###......"],yu:[".#.#.","#####",".###.","..#.."],
qu:["...##..","..##e#y",".#####.","#####..","##.#..."],qz:[".......","..###..",".#####.","#####..","##.#..."],q1:["##...##",".##.##.","..###y."],q2:[".......",".####y.","##...##"],
fr:["......##...","....####o#.","..#########",".######www.","######www#.","##.###..##."],fj:["........##..","......##o###","...########.",".#######..#.","##..##......","#..........."],lo2:["...#...","#.###.#",".#####.","..###.."],g0:["#"],g1:["#.#",".y.","#.#"],g2:[".#.#.","##.##","..y..","##.##",".#.#."],gu:["..#",".##",".#."]};
export const G=[
{id:"karvon",n:"Karvon",j:"milliy va xalq ohanglari",b:92,c:["#8b5cff","#ffa27a","#4f9dff"],v:[-46,-4],f(t,c,p,k,lx){sky(t,c,70);oy(107,9,6,c);tog(c,.22,5.5,H-4);const o=fl(S.sx),e=lx-54;
for(let x=0;x<W;x++){const z=x<lx,u=cl((e+6-x)/16),h=rd(yer(x+o)+sm(u)*his(x+o)*13);for(let y=0;y<=h;y++){const T=y===h,q=(x+o+y*2)%4===0;z?put(x,H-1-y,mix(c.m,c.y,sm(y/M.max(7,h)*1.25-.2)),T?1:.24+.42*y/M.max(7,h)+(q?.14:0)):put(x,H-1-y,WH,T?.42:q?.2:.07)}}
const g=x=>H-1-rd(yer(rd(cl(x,0,W-1))+o)),X=[lx-22,lx-39,lx-56],Y=X.map(x=>g(x+6)),dn=rd(3*k),b=[232,222,206];
X.forEach((x,j)=>{const ph=S.ph-j*1.3,y=Y[j]-12+dn-(k<.5&&sin(ph*2)>.4?1:0);line(x+15,y+2,j?X[j-1]:lx,(j?Y[j-1]:g(lx))-5,WH,.38);for(const[a,q,z]of[[9.5,.5,1],[2.5,1.5,1],[8.5,2.5,0],[1.5,3.5,0]]){const f=ph+q*1.65,m=3-dn-(cos(f)>.35&&k<.5?1:0);for(let r=0;r<m;r++)put(x+a+sin(f)*2.3*(1-k)*(r+1)/3,y+9+r,z?mix(b,BK,.45):b)}spr(Q.tu,x,y,{"#":b,o:c.y})});
const y=g(lx)-8+rd(2*k);spr([".##.",".ww.","mmm.","mmm.","mmmm","mmmm"],lx,y,{"#":c.y,w:WH,m:mix(c.m,WH,.5)});if(k<.5){const s=sin(S.ph*1.5)>0;for(const r of[6,7]){put(lx+!s,y+r,b);put(lx+(s?3:2),y+r,b)}}
if(k>.25)olov(M.min(W-6,lx+9),g(lx+9),t,sm((k-.25)*2))}},
{id:"poyezd",n:"Poyezd",j:"sokin, tungi yo‘l, lo-fi",b:76,c:["#6f7fe0","#ffc98a","#5fb6d8"],v:[-30,6],f(t,c,p,k,lx){sky(t,c,40);oy(107,9,6,c);tog(c,.18,8,24);const o=fl(S.sx),D=23;
for(let x=0;x<W;x++){const z=x<=lx,u=mod(x+o,17),a=u<3?9:5.6-5*M.sqrt(M.max(0,1-((u-9.5)/6.6)**2));put(x,D,z?c.y:WH,z?1:.34);for(let y=1;y<9;y++)y<=a?put(x,D+y,mix(c.m,WH,.12),z?.5:.22):y>5&&put(x,D+y,z?c.y:c.c,(z?.5:.16)*rnd(x,fl(t*5)+y)*(.4+S.lv))}
for(let i=0;i<34;i++){const y=mod(rnd(i,5)*40+t*26,40),x=mod(rnd(i,2)*W-t*7,W);put(x,y,WH,.2);put(x+.4,y-1,WH,.12)}
const m=mix(c.m,WH,.28),y=D-8,wh=(x,a)=>{for(const q of a){const s=sin(S.ph*2+q)>0;put(x+q,D-1,s?WH:m);put(x+q+1,D-1,s?m:WH)}};
for(let i=0;i<7;i++){const a=(mod(S.b,1)+i)/7;glow(lx-3-a*30*(1-k*.8),y-1-a*6,rd(2+a*3),WH,(1.05-a)*(.5+.5*S.lv+.2*k))}
for(let j=0;j<3;j++){const x=lx-29-j*15,a=k>.5&&j!==1?.22:.55+.45*cl(S.lv*(1.5-j*.3));spr(Q.va,x,y+1,{"#":mix(m,BK,.12+j*.08)});spr(Q.va,x,y+1,{o:c.y},a);put(x+14,D-3,m);wh(x,[2,10])}
spr(Q.lo,lx-14,y,{"#":m,o:c.y});wh(lx-14,[1,5,9]);if(k<.5)for(let i=1;i<20;i++)for(let q=-i*.13;q<=i*.13;q++)put(lx+i,y+5+q,[255,240,205],.4*(1-i/20));
const s=M.min(196,lx+12);line(s,y+1,s,D-1,WH,.45);const r=k>.5?[255,86,86]:[110,226,150];glow(s,y,4,r,.6);put(s,y,r)}},
{id:"kit",n:"Kit",j:"juda sokin, uyqu oldidan",b:56,c:["#4f7fd9","#9be8dc","#3aa7c9"],v:[0,26],f(t,c,p,k,lx){
for(let y=0;y<27;y++)for(let x=0;x<W;x++){const a=M.max(0,sin((x-y*.7)*.13+t*.22)*sin((x-y*.7)*.047-t*.1))**3;put(x,y,c.y,a*(1-y/28)*.34+((x+y*2)%5===0?.07:0))}
const o=fl(S.sx*.5);for(let x=0;x<W;x++){const w=x+o,z=x<lx-6,b=mod(w,9),h=yer(w)+(b<4&&b!==1?his(w)*(z?11:6)*(b===2?1:.65):0);for(let y=0;y<=h;y++)put(x,H-1-y,z?mix(c.m,y>3?[255,150,170]:c.y,cl(y/9)):WH,z?.35+.5*cl(y/8):.16)}
const L=44,cy=18+1.3*sin(t*.7)+2*k,q=u=>sin(S.ph*.5-u*3+1)*(.3+3.4*u*u)*(1-.75*k),tp=mix(c.m,WH,.22),bl=mix(c.c,WH,.72);
for(let i=0;i<4;i++){const r=(mod(S.b,1)+i)*8+4;for(let a=-.75;a<=.75;a+=.9/r)put(lx+1+cos(a)*r,cy+sin(a)*r,c.y,(1-r/38)*.8*S.lv)}
for(let i=0;i<=L;i++){const u=i/L,h=u<.3?5.4*M.sqrt(1-((.3-u)/.3)**2):5.4*(1-(u-.3)/.7)**1.1+.7,Y=cy+q(u);for(let y=-h;y<=h;y++){const e=y>h*.3&&u<.72;put(lx-i,Y+y,e?i%2?bl:mix(bl,c.m,.5):y<-h+1.3?mix(tp,WH,.45):mix(tp,BK,.12+.2*u))}}
const Y=cy+q(1),X=lx-L;for(let i=0;i<7;i++)for(const s of[-1,1])for(let e=0;e<2;e++)put(X-i,Y+s*(i*.75)+e-.5,mix(tp,WH,.2));for(let i=0;i<6;i++)for(let e=0;e<3;e++)put(lx-15-i+e,cy+4+i*.8,mix(tp,WH,.12));put(lx-8,cy+.6,k>.6?mix(tp,BK,.5):BK);put(lx-7,cy+.6,k>.6?mix(tp,BK,.5):WH);
for(let i=0;i<16;i++){const a=mod(t*(.12+.1*rnd(i))+rnd(i,4),1);put(lx-12-rnd(i,6)*(k>.5?8:60)+sin(t*2+i),cy-4-a*20,WH,.6*(1-a))}}},
{id:"shahar",n:"Shahar",j:"rap, hip-hop",b:88,c:["#e0609a","#ffd27a","#6a7dff"],v:[0,20],f(t,c,p,k,lx){sky(t,c,26);oy(107,8,6,c);const o=S.sx*.45,g=26;
for(let x=0;x<W;x++){const w=x+fl(o),l=fl(w/10),u=mod(w,10),bw=7+fl(rnd(l,2)*3),z=x<lx-6;if(u<bw){const yq=x>lx-20&&x<lx+4?.3:1,h=rd(5+6*rnd(l,5)+(3+5*rnd(l,8))*S.lv*(.3+.9*nz(l*3.1+t*2.4))*(1-k));for(let y=0;y<h;y++){const e=y===h-1,r=u%2===1&&y%2===1&&u<bw-1,on=rnd(l*9+u,y+fl(t*.35+rnd(l,y)*4))>.3;put(x,g-y,e?mix(l%2?c.m:c.c,WH,.25):r&&on&&z?c.y:mix(l%2?c.m:c.c,BK,.55),e?(z?1:.45):r?(z?(on?.6+.4*S.lv:.3):.1)*yq:(z?.62:.3)*yq)}if(rnd(l,6)>.6&&u===3)for(let y=0;y<3;y++)put(x,g-h-y,y===2?[255,90,90]:WH,y===2?.5+.5*sin(t*4+l):.4)}
put(x,27,z?c.y:WH,z?.9:.35);mod(x+fl(S.sx*1.6),14)<7&&put(x,30,WH,z?.5:.25)}
const f=mod(S.b,1),fr=fl(S.b)%4<2,up=rd(3*M.exp(-f*3)*(1-k)*(S.lv>.3?1:.4)),bd=[250,246,255];
kon(Q.ca,lx-15,21,.7);Q.ca.forEach((s,r)=>{for(let i=0;i<16;i++){const e={"#":r<3?bd:mix(bd,c.m,.55),o:mix(c.c,BK,.2)}[s[i]];e&&put(lx-15+i,21+r-rd(up*(fr?i:15-i)/15),e)}});for(const q of[2,11])for(let i=0;i<3;i++)for(let r=0;r<2;r++)put(lx-15+q+i,25+r,i===1?WH:[70,70,84]);
if(k<.5)for(let i=1;i<26;i++)for(let q=-i*.16;q<=i*.12;q++)put(lx+i,23.5+q-(fr?up*.6:0),[255,244,214],.5*(1-i/26)*(1-k));else if(mod(t,1)<.5)for(const x of[lx-16,lx+1]){glow(x,24,4,[255,160,50],.8);put(x,24,[255,190,90])}put(lx-15,24-(fr?0:up),[255,70,80]);for(let i=1;i<5;i++)put(lx-15-i,24-(fr?0:up),[255,70,80],.5-i*.1)}},
{id:"toy",n:"To‘y",j:"raqs, bayram qo‘shiqlari",b:124,c:["#ff5f8f","#ffcf6b","#4fc3a1"],v:[0,16],f(t,c,p,k,lx){const K=[c.m,c.y,c.c],b=fl(S.b),f=mod(S.b,1);
const r0=6+rd(S.lv);for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){const d=hy(i,j);if(d<=6.4)put(107+i,9+j,d>5?mix(c.y,WH,.25):mix([226,196,160],WH,.35*M.exp(-f*3)),d>5?1:.78)}for(let a=0;a<8;a++){const q=a*PI/4+t*.4*(1-k)+.2*sin(t*20)*S.lv;put(107+cos(q)*7.6,9+sin(q)*7.6,WH,.8)}for(let a=0;a<40;a++)put(107+cos(a*.157)*(8+f*9),9+sin(a*.157)*(8+f*9),c.y,(1-f)*.55*S.lv);
for(let x=0;x<W;x++){const y=15+2.4*sin(PI*mod(x,40)/40);put(x,y,WH,.24)}
for(let i=0;i<40;i++){const x=2+i*5,y=16+2.4*sin(PI*mod(x,40)/40),e=K[i%3],z=x<=lx,h=(i+b)%3===0?1:.62;if(z){glow(x,y+1,4,e,.8*h*(.4+S.lv));put(x,y,mix(e,WH,.45),1);put(x,y+1,e,1)}else put(x,y,WH,.3)}const n=2+rd((lx-2)/5)*5;glow(n,16.5+2.4*sin(PI*mod(n,40)/40),5,WH,.9);
for(let x=0;x<W;x++){const q=fl(x/8);put(x,31,K[(q+b)%3],(q+b)%2?.8*(.3+S.lv)*(1-k*.7):.16)}
for(let i=0;i<26;i++){const y=mod(rnd(i,2)*34+t*(5+4*rnd(i)),34);k<.5&&put(rnd(i,9)*W+2*sin(t*2+i),y,K[i%3],.5)}
for(let i=0;i<13;i++){const x=7+i*15.5,ay=i%2,s=(b+i)%2?1:-1,J=rd(M.abs(sin(PI*S.b+(i%3)*.4))*2.6*(1-k)*(.35+S.lv)),y=30-J,e=K[i%3],q=rd(s*(1-k)*.6),sk=[240,206,178];
if(ay)for(let r=0;r<5;r++)for(let u=-1-fl(r/2);u<=1+fl(r/2);u++)put(x+u+rd(s*r*.25*(1-k)),y-4+r,(u+r)%2?mix(e,WH,.35):e);else{for(let r=0;r<3;r++)for(let u=-1;u<2;u++)put(x+u,y-4+r,e);const l=k<.5&&s>0;put(x-1-l,y,WH,.8);put(x-1,y-1,WH,.8);put(x+1+(k<.5&&s<0),y,WH,.8);put(x+1,y-1,WH,.8)}
for(let r=0;r<2;r++)for(let u=0;u<2;u++)put(x-.5+u+q,y-6+r,r||ay?sk:[40,40,60]);if(!ay)for(let u=0;u<2;u++)put(x-.5+u+q,y-7,c.c===e?c.y:WH);
for(const z of[-1,1]){const u=k>.5?-1:z*s>0?1.1:ay?.5:-.1;for(let m=1;m<4;m++)put(x+z*(1+m*(k>.5?.35:.9))+q*.5,y-4-m*u,sk)}}}},
{id:"boron",n:"Bo‘ron",j:"rok, og‘ir va kuchli musiqa",b:138,c:["#4d8fd6","#cfe6ff","#6a5bd0"],v:[-20,18],f(t,c,p,k,lx){const A=(.22+.85*S.lq)*(1-.72*k),q=S.q,se=x=>24+A*(sin(x*.075-q*2)*3.3+sin(x*.034+q*1.2)*2.6+sin(x*.19-q*3)*.8);
sky(t,c,40);oy(107,9,6,c,.16+.84*k);const b=fl(S.b),f=mod(S.b,1);if(b%6===0&&f<.55&&k<.4){const a=f<.12||(f>.2&&f<.3)?1:.35;let x=98+rnd(b)*20,y=0;for(let i=0;i<9;i++){const X=x+(rnd(b,i)-.5)*7;line(x,y,X,y+2,[240,244,255],a);if(i===4)line(x,y,x+6,y+5,[240,244,255],a*.6);x=X;y+=2}for(let i=0;i<W*14;i++)i%3||put(i%W,14+fl(i/W),c.y,.13*a)}
for(let x=0;x<W;x++){const y=22+A*2.6*sin(x*.05+q*1.4+2);for(let j=rd(y);j<H;j++)(x+j)%2&&put(x,j,c.c,.3)}
const Y=se(lx),sl=M.atan((se(lx+7)-se(lx-7))/14);rsp(Q.ke,lx+sl*5,Y-6,sl,{"#":[196,150,112],w:k>.6?mix(WH,c.c,.2):WH,o:[255,214,130]});
for(let x=0;x<W;x++){const z=x<lx,h=se(x);for(let y=rd(h);y<H;y++){const e=y-h;put(x,y,e<1?mix(c.y,WH,.4):z?mix(c.m,c.c,cl(e/8)):mix(c.m,BK,.45),e<1?z?1:.5:z?.9-.05*e:.55)}if(z&&rnd(x,fl(t*9))>1.02-.2*S.lv)put(x,h-1-rnd(x,fl(t*9)+3)*3,WH,.8)}
if(k<.8)for(let i=0;i<60;i++){const y=mod(rnd(i,5)*36+t*48,36),x=mod(rnd(i,2)*W-t*34-y*.5,W);for(let r=0;r<3;r++)put(x+r*.6,y-r,c.y,.2*(1-k))}
for(let y=0;y<10;y++)for(let u=-1-(y>6);u<=1+(y>6);u++)put(194+u,17+y,y%4<2?WH:[230,96,96]);const l=[255,232,160],e=M.max(0,cos(t*1.3))**3;for(let i=2;i<70;i++)for(let u=-i*.07;u<=i*.07;u++)put(194-i,15.5+u+i*.03,l,.42*e*(1-i/70));glow(194,15.5,5,l,.9);put(194,15.5,WH);put(194,16,l)}},
{id:"raketa",n:"Raketa",j:"elektron, tez ritm",b:128,c:["#9a6bff","#ffb36b","#4fd1ff"],v:[-60,0],f(t,c,p,k,lx){for(let i=0;i<70;i++){const r=rnd(i,11),x=mod(rnd(i,3)*W-S.sx*(.6+4*r*r),W+12),n=1+rd(9*r*S.lv*(1-k));for(let j=0;j<n;j++)put(x+j,rnd(i,7)*H,mix(WH,c.m,r*.4),(.2+.6*r)*(1-j/n*.8))}
oy(107,9,5,c);for(let a=0;a<70;a++){const q=a*PI/35,X=cos(q)*10.5,Y=sin(q)*2.4-X*.22;if(sin(q)>0||hy(X,Y)>5.2)put(107+X,9+Y,mix(c.y,WH,.4),.85)}
const D=(x,y,r,a,b)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=hy(i,j);d<=r&&put(x+i,y+j,mix(nz((x+i)*.33+S.sx*.02)+nz(j*.4+i*.21+7)>1.02?b:a,BK,cl(.55*(i+j)/r)))}};D(-1,30,10,[70,130,230],[96,200,130]);D(201,29,9,c.y,[214,104,92]);
const P=x=>22-3.6*sin(PI*x/W);for(let x=0;x<W;x++){if(x<lx-17){if(x%2)continue;const h=rd(S.h[x]*5.2*(.72+.5*S.lv*sin(t*7-x*.35)));for(let y=-h;y<=h;y++)put(x,P(x)+y,mix(c.y,c.m,M.abs(y)/5),.95-.09*M.abs(y))}else if(x>lx+2&&x%4===0)put(x,P(x),WH,.45)}
const Y=P(lx)+(k>.5?sin(t*.9)*.8:sin(t*30)*.35*S.lv),n=(3+11*S.lv)*(1-k);for(let i=0;i<n;i++){const h=2.6*(1-i/n);for(let y=-h;y<=h;y++)put(lx-15-i,Y+y,mix([255,250,220],i>n*.45?[255,90,70]:[255,176,80],cl(i/n*1.4)),1-rnd(i,fl(t*24)+y)*.45)}
if(k>.3){const a=sm((k-.3)*1.8),X=lx-20-a*7+2*sin(t*.6),y=Y+4+a*1.5+sin(t*.8);line(lx-10,Y+3,X+4,y+2,WH,.5*a);spr(Q.as,X,y,{"#":WH,o:c.m},a)}
kon(Q.ra,lx-14,rd(Y)-3);spr(Q.ra,lx-14,rd(Y)-3,{"#":[238,238,248],f:c.m,o:c.c,r:[255,112,112]})}},
{id:"bulbul",n:"Bulbul",j:"sevgi qo‘shiqlari",b:84,c:["#ff8fb3","#ffe08a","#8fb4ff"],v:[-12,22],f(t,c,p,k,lx){oy(107,9,6,{m:c.m,y:c.y,c:[255,170,150]});const br=x=>25+2.1*sin(x*.05+.6)+sin(x*.14),w=[168,126,110],gr=[126,196,130];
for(let x=0;x<W;x++){const y=br(x);if(x<=lx){put(x,y,w);if(x<lx-24)put(x,y+1,mix(w,BK,.35));if(x<lx-90)put(x,y+2,mix(w,BK,.5))}else if(x%3===0)put(x,y,WH,.26)}
const b=M.exp(-mod(S.b,1)*3)*S.lv;for(let i=0;i<31;i++){const x=3+i*6.6+rnd(i)*2,s=i%2?1:-1,n=(s<0?3.5+rnd(i,3)*4:2.6),g=sm((lx-x)/12);if(g<=0)continue;const X=x+3*g,y0=br(x),Y=y0+s*n*g;line(x,y0,X,Y,w,.9);for(const u of[-2,2,3])put(x+u,y0+(u<0?1:-1),gr,g);
const o=sm((lx-x-5)/12),e=mix(c.m,WH,.15+.5*rnd(i,8));if(o>0){const R=o<.4?Q.g0:o<.75?Q.g1:Q.g2,h=(R.length-1)/2,z=o>.75&&b>.3&&i%3===fl(S.b)%3;kon(R,X-h,Y-h,.6);z&&glow(X,Y,5,c.m,.7);spr(R,X-h,Y-h,{"#":z?mix(e,WH,.5):e,y:c.y})}}
for(let i=0;i<30;i++){const r=rnd(i),y=mod(r*40+t*(2+2.4*r)*(k>.5?.5:1),36);put(mod(rnd(i,4)*W-t*(3+3*r)+3*sin(t*1.2+i*2),W),y,mix(c.m,WH,rnd(i,5)*.6),.62)}
const f=mod(S.b,1),y=rd(br(lx-4))-6-(k<.5&&f<.25?1:0),C={"#":mix(c.c,WH,.25),e:BK,b:c.y};if(k>.6)spr(Q.bz,lx-9,y+1,C);else{kon(Q.bu,lx-9,y);spr(Q.bu,lx-9,y,C);f<.35&&put(lx-1,y+2,c.y);for(let i=0;i<3;i++){const a=(mod(S.b,4)/4+i)/3;spr(Q.yu,lx+2+a*18+2*sin(a*9),y-1-a*8,{"#":[255,104,136]},(1-a)*.95)}}}},
{id:"qushlar",n:"Qushlar",j:"klassika, pianino, cholg‘u",b:72,c:["#7f8ce8","#ffd9a0","#e89ab8"],v:[30,-40],f(t,c,p,k,lx){oy(111,9,6,c);tog(c,.05,3,H-1);
const wy=(j,x)=>16+j*3.4+1.6*sin(PI*mod(x,100)/100)-.8,vb=(j,x)=>1.5*S.lv*(1-k)*sin(PI*mod(x,100)/100*(j+2))*sin(t*(17+j*3));for(let j=0;j<5;j++)for(let x=0;x<W;x++)put(x,wy(j,x)+vb(j,x),x<=lx?mix(c.y,c.m,j/5):WH,x<=lx?.5:.2);
for(const x of[0,100,199]){for(let y=x===100?3:14;y<H;y++)put(x,y,mix(c.m,WH,.35),.85);for(let j=0;j<5;j++)for(let u=-2;u<3;u++)put(x+u,wy(j,0),WH,.55)}
const n=fl((lx-6)/9)+1,ln=i=>fl(cl(nz(i*.9+4)*1.5-.25)*4.99),b=fl(S.b*2),C=i=>({"#":mix([c.m,c.c,c.y][i*7%3],WH,.4),y:[255,190,90],e:BK});
for(let i=0;i<n;i++){const x=5+i*9,j=ln(i),y=wy(j,x)-4,q=k<.5&&n&&b%M.max(4,n)===i,u=q?M.abs(sin(PI*mod(S.b*2,1))):0;if(q)glow(x+2,y+1,6,c.y,.75*u);const E=k>.6?Q.qz:Q.qu,yy=y-rd(u*2.4);kon(E,x-1,yy);spr(E,x-1,yy,q?{"#":WH,y:c.y,e:BK}:C(i))}
const e=mod((lx-6)/9,1),x=5+n*9,j=ln(n),q=sm(e);if(x<196)spr(fl(t*(e>.96?0:7))%2?Q.q1:Q.q2,x+(1-q)*46,wy(j,x)-3-(1-q)*5+sin(t*3)*.8,C(n));for(let i=0;i<7;i++){const X=mod(150-t*3-i*5,W+30),Y=3.5+M.abs(i-3)*1.6;const a=fl(t*5+i)%2;put(X,Y,WH,.55);put(X-1,Y-a,WH,.4);put(X+1,Y-a,WH,.4)}}},
{id:"qurbaqa",n:"Qurbaqa",j:"quvnoq va bolalar qo‘shiqlari",b:112,c:["#ff8fc0","#ffe27a","#5fcf8a"],v:[0,-24],land:1,f(t,c,p,k,lx){sky(t,c,30);oy(107,9,6,{m:c.y,y:WH,c:[150,190,255]});const J=S.b/2,n=fl(J),f=J-n,u=cl(f/.58),of=(n+sm(u))*24,wa=[86,150,210];
for(let i=0;i<30;i++){const w=i*9+rnd(i)*5,x=mod(w-of*.4,270)-20,h=5+6*rnd(i,3)+4.5*S.lv*nz(i*2.3+t*2.4)*(1-k),z=x<lx,s=sin(t*.9+i)*.09;for(let y=0;y<h;y++)put(x+s*y,26-y,mix(c.c,BK,.35),z?.75:.3);for(let y=0;y<3;y++)put(x+s*h,26-h-y,[190,128,92],z?.95:.35)}
for(let x=0;x<W;x++)for(let y=27;y<H;y++){const z=x<lx,s=sin(x*.21+y*1.7+t*1.6)+sin(x*.07-t);put(x,y,z?wa:mix(wa,BK,.4),y===27?z?.85:.4:s>.7?.7:.26)}
for(let m=n-9;m<n+10;m++){const x=lx-2+m*24-of;for(let i=-6;i<=6;i++){i!==4&&put(x+i,27,c.c);M.abs(i)<5&&put(x+i,28,mix(c.c,BK,.35))}const z=m<n||(m===n&&u>.3);if(m!==n&&!(m===n+1&&u>.4))z?spr(Q.lo2,x-3,23+rd(sin(t*2+m)*.3),{"#":mix(c.m,WH,.25*(m&1))}):spr(Q.gu,x-1,24,{"#":mix(c.m,WH,.3)},.55)}
if(f>.55&&k<.7){const r=(f-.55)*42;for(const s of[-1,1])for(let e=0;e<4;e++)put(lx-2+s*(7+r+e),29,WH,.8*(1-(f-.55)*2.2))}
for(let i=0;i<16;i++){const r=rnd(i);put(mod(r*W-of*.15+7*sin(t*.4+i),W),15+7*rnd(i,2)+2*sin(t*.7+i*3),c.y,.75*M.max(0,sin(t*(1+r)+i*5)))}
const C={"#":mix(c.c,[190,255,140],.45),o:BK,w:mix(c.y,WH,.4)};if(u>0&&u<1)spr(Q.fj,lx-8,21-rd(sin(PI*u)*9),C);else{kon(Q.fr,lx-7,21,.7);spr(Q.fr,lx-7,21,C);if(k>.5){const r=M.max(0,sin(t*2.6))*3.4;for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)hy(i,j)<=r&&put(lx+1+i,25+j,mix(c.y,WH,.3+.1*j/4),.95)}}}}];
const olov=(x,y,t,a)=>{glow(x,y,11,[255,150,60],a*(.42+.08*sin(t*9)));for(let i=-1;i<=2;i++){put(x+i,y,[150,84,44],a);const h=[1,3,4,2][i+1]-.5+1.3*sin(t*(7+i)+i*2);for(let j=1;j<=h;j++)put(x+i,y-j,j>2?[255,96,48]:[255,206,110],a)}};
const oq=(h)=>[1,3,5].map((q)=>parseInt(h.slice(q,q+2),16));for(const g of G){const C=g.c.map(oq);g.k={m:C[0],y:C[1],c:C[2]}}
export const EN=W;
// Bitta kadr: nuqtalar kichik rasmga yoziladi, keyin kattalashtirilib, doiracha qolip bilan kesiladi
export function kadr(s,x){S=s;B.fill(0);s.g.f(s.t,s.g.k,s.p,1-s.walk,rd(9+s.p*178));const d=im.data;for(let i=0;i<W*H;i++){d[i*4]=B[i*3];d[i*4+1]=B[i*3+1];d[i*4+2]=B[i*3+2];d[i*4+3]=255}lx2.putImageData(im,0,0);
x.globalCompositeOperation="copy";x.imageSmoothingEnabled=false;x.drawImage(lo,0,0,1200,192);x.globalCompositeOperation="destination-in";x.fillStyle=x.nuqta||=x.createPattern(tile,"repeat");x.fillRect(0,0,1200,192)}
export const shovqin=(x,i)=>.12+.95*nz(x*.31+i)*(.35+.65*nz(x*.06+3));
// Tanlash ro'yxatidagi kichik belgilar
const KIT=["#.#.............","##.......######.",".##...##########","..##############","...##########e##",".....oooooooooo.","........oo......"],RAQS=["#..##..#",".#.##.#.","..####..","...oo...","..oooo..",".oooooo.","oooooooo"],NOTA=["....######","....######","....#....#","....#....#","....#....#",".####.####","#####.####",".###...##."],QUSH=[".....####..","....##e##bb","....#####..","...######..","..#oo####..",".##ooo###..","###.####...","##...w.w...","yyyyyyyyyyy"],DISK=["...#####...",".#########.",".###ooo###.","###ooooo###","###oo.oo###","###ooooo###",".###ooo###.",".#########.","...#####..."];
const PLEY=["ooo.#####","ooo......","ooo.###..",".........","ooooo####"];const BEL={karvon:[Q.tu,[232,222,206]],poyezd:[Q.lo],kit:[KIT],shahar:[Q.ca,[250,246,255]],toy:[RAQS,[240,206,178],0],boron:[Q.ke,[196,150,112],[255,214,130]],raketa:[Q.ra,[238,238,248],[79,209,255]],bulbul:[QUSH,[176,203,255],[255,150,190]],qushlar:[NOTA],qurbaqa:[Q.fr,[126,232,140],BK]};
const bk={};export function belgi(id){if(bk[id])return bk[id];const g=G.find((x)=>x.id===id),[R,a,o]=BEL[id]||(id==="plastinka"?[DISK,[92,92,100],[203,184,255]]:id==="pleyer"?[PLEY,[226,226,234],[255,150,190]]:[NOTA,WH]),k=g?g.k:{m:WH,y:WH,c:WH},C={"#":a||mix(k.m,WH,.35),o:o||(o===0?k.m:id==="kit"?mix(k.c,WH,.7):k.y),e:BK,b:[255,224,138],y:[255,190,90],w:id==="qurbaqa"?mix(k.y,WH,.4):WH,f:k.m,r:[255,112,112]},w=M.max(...R.map((s)=>s.length)),e=document.createElement("canvas"),x=e.getContext("2d");e.width=w*5;e.height=R.length*5;
R.forEach((s,r)=>{for(let i=0;i<s.length;i++){const c=C[s[i]];if(!c||c===BK)continue;x.fillStyle=`rgb(${c.map(rd)})`;x.beginPath();x.arc(i*5+2.5,r*5+2.5,2.05,0,7);x.fill()}});return bk[id]={src:e.toDataURL(),w:w*2,h:R.length*2}}
