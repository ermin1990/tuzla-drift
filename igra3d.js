// 3D prikaz igre. Ne računa ništa o vožnji: igra.js svaki kadar pošalje stanje, a ovo ga nacrta.
// Učitava se tek kad je u Postavkama izabrana 3D grafika. x = istok, z = jug (y na mapi), y = gore.
import * as THREE from 'three';
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const {cos,sin,PI,hypot,min,max,abs,atan2,floor,round,ceil,sqrt}=Math;
let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,J=a=>(rnd()-.5)*a,pick=a=>a[rnd()*a.length|0];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]),lerp=(a,b,t)=>a+(b-a)*t,turn=(a,b)=>atan2(sin(b-a),cos(b-a));
const box=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of p){a=min(a,x);b=min(b,y);c=max(c,x);d=max(d,y)}return[a,b,c,d]};
const area=p=>{let s=0;p.forEach((A,i)=>{const B=p[(i+1)%p.length];s+=A[0]*B[1]-B[0]*A[1]});return s/2};
const inside=(x,y,p)=>{let k=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])k=!k;return k};
const near=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return[a[0]+dx*t,a[1]+dy*t]};
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<900;
/* ---------- teksture, sve napravljene u kodu ---------- */
const NT=(()=>{const a=new Float32Array(65536);for(let i=0;i<65536;i++)a[i]=rnd();return a})();
const vn=(x,y,per,k)=>{const i=floor(x),j=floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),H=(a,b)=>NT[((a%per+per)%per*157+((b%per+per)%per)*7919+k*1301)&65535];return lerp(lerp(H(i,j),H(i+1,j),u),lerp(H(i,j+1),H(i+1,j+1),u),v)};
const fbm=(u,v,b,o,k=0)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=vn(u*b,v*b,b,k+i)*a;t+=a;a*=.5;b*=2}return s/t};
const plat=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:true})]};
let ANI=4;const teks=[];
let ren=null,pm=null,noveT=[];
// ista slika se na grafičku šalje samo jednom
const kT=(c,srgb=1)=>{if(c._t)return c._t;const t=c._t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ANI;ren?noveT.push(t):teks.push(t);return t};
const slikaj=(n,f)=>{const[c,x]=plat(n),d=x.createImageData(n,n);for(let j=0,i=0;j<n;j++)for(let q=0;q<n;q++,i+=4){const r=f(q/n,j/n);d.data[i]=r[0];d.data[i+1]=r[1];d.data[i+2]=r[2];d.data[i+3]=255}x.putImageData(d,0,0);return[c,x]};
// normal mapa iz svjetline slike
function normala(c,jak){const n=c.width,m=c.height,s=c.getContext('2d').getImageData(0,0,n,m).data,[o,x]=plat(n,m),d=x.createImageData(n,m),H=(i,j)=>s[(((j+m)%m)*n+(i+n)%n)*4+1]/255;
  for(let j=0,k=0;j<m;j++)for(let i=0;i<n;i++,k+=4){const a=(H(i-1,j)-H(i+1,j))*jak,b=(H(i,j+1)-H(i,j-1))*jak,l=1/hypot(a,b,1);d.data[k]=(a*l*.5+.5)*255;d.data[k+1]=(b*l*.5+.5)*255;d.data[k+2]=(l*.5+.5)*255;d.data[k+3]=255}x.putImageData(d,0,0);return kT(o,0)}
const TN=512,siv=(v,a=1,b=1,c=1)=>[v*a,v*b,v*c];
const oblak=kT(slikaj(256,(u,v)=>siv(255*clamp(fbm(u,v,4,5,3)*1.7-.35,0,1)))[0],0);
const tAsf=(()=>{const[c,x]=slikaj(TN,(u,v)=>{const g=rnd();return siv(84+(fbm(u,v,6,4)-.5)*34+(g<.07?34:g>.93?-32:(g-.5)*20),1,1,1.03)});
  x.lineCap='round';for(let i=0;i<5;i++){let X=rnd()*TN,Y=rnd()*TN,a=rnd()*7;x.strokeStyle='#26262a90';x.lineWidth=.8+rnd();x.beginPath();x.moveTo(X,Y);for(let k=0;k<26;k++){a+=J(1.3);X+=cos(a)*7;Y+=sin(a)*7;x.lineTo(X,Y)}x.stroke()}return c})();
const tTrava=slikaj(TN,(u,v)=>{const f=fbm(u,v,8,5,9),g=rnd()*.5+fbm(u,v,96,1,4)*.5,k=.55+g*.7;return[(78+f*62)*k,(104+f*42)*k,(44+f*22)*k]})[0];
const tPloc=(()=>{const[c,x]=slikaj(TN,(u,v)=>siv(158+(fbm(u,v,8,5,14)-.5)*50+(rnd()-.5)*16,1,.98,.94));for(let j=0;j<8;j++)for(let i=0;i<4;i++){const X=i*128+(j&1)*64,Y=j*64;x.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,250,235'},${rnd()*.1})`;x.fillRect(X,Y,128,64);if(X+128>TN)x.fillRect(X-TN,Y,128,64);x.strokeStyle='#4a463f';x.lineWidth=2.5;x.strokeRect(X,Y,128,64);if(X+128>TN)x.strokeRect(X-TN,Y,128,64)}return c})();
const tBet=slikaj(256,(u,v)=>siv(182+(fbm(u,v,5,5,21)-.5)*28+(rnd()-.5)*14,1,.99,.96))[0];
const tPij=slikaj(256,(u,v)=>{const k=(fbm(u,v,6,4,30)-.5)*30+(rnd()-.5)*26;return[214+k,192+k,150+k]})[0];
const tCrij=slikaj(TN,(u,v)=>{const r=v*10,q=u*12+(floor(r)&1)*.5,f=r%1,h=sqrt(max(0,1-(2*(q%1)-1)**2)),k=(.45+.55*h)*(f<.12?.45:.78+.22*f)*(.84+.3*NT[(floor(q)%12*31+floor(r)*17)&65535]);return siv(228*k+(rnd()-.5)*10)})[0];
const tVal=slikaj(256,(u,v)=>siv(255*(fbm(u,v,6,5,40)*.6+fbm(v,u,14,3,47)*.4)))[0];
const FN=touch?1024:2048,FB=8;
// fasada: 8 x 8 polja (prozor po polju); uz boju se crtaju svjetla noću i sjaj stakla
const[fMap,fEm,fRo]=(()=>{const[c,x]=slikaj(FN>1024?1024:512,(u,v)=>siv(226+(fbm(u,v,8,5,50)-.5)*34+(rnd()-.5)*10)),[C,g]=plat(FN),[E,e]=plat(FN),[Q,q]=plat(FN);g.drawImage(c,0,0,FN,FN);e.fillStyle='#000';e.fillRect(0,0,FN,FN);q.fillStyle='#00f000';q.fillRect(0,0,FN,FN);
  const B=FN/FB,k=B/100;for(let j=0;j<FB;j++){g.fillStyle='#00000014';g.fillRect(0,j*B+B*.965,FN,B*.035);
   for(let i=0;i<FB;i++){const X=i*B,Y=j*B,r=(z,a,b,w,h,f)=>{z.fillStyle=f;z.fillRect(X+a*k,Y+b*k,w*k,h*k)},balk=i%4===2,w=balk?52:40,h=balk?70:50,a=50-w/2,b=20;
    r(g,a-6,b-6,w+12,h+12,'#0000001c');r(g,a-3,b-3,w+6,h+6,'#f2f0ea');
    const s=g.createLinearGradient(0,Y+b*k,0,Y+(b+h)*k);s.addColorStop(0,'#4d6272');s.addColorStop(.5,'#22303a');s.addColorStop(1,'#151d23');g.fillStyle=s;g.fillRect(X+a*k,Y+b*k,w*k,h*k);
    const on=rnd()<.36,z=rnd();r(q,a,b,w,h,'#001800');if(rnd()<.5)r(g,a,b,w*.24,h,'#d9d5c855'),r(g,a+w*.76,b,w*.24,h,'#d9d5c855');
    if(on){const l=pick(['#ffc676','#ffd9a0','#ffb65c','#dfe8ff']);r(e,a,b,w,h,l);r(e,a,b,w*.22,h,'#00000070');r(e,a+w*.78,b,w*.22,h,'#00000070');r(e,a,b+h*.6,w,h*.4,'#00000040')}
    if(z<.42){const d=h*(.2+rnd()*.6);r(g,a,b,w,d,'#cfccc2');for(let t=0;t<d;t+=3.4)r(g,a,b+t,w,.8,'#8f8c84');r(e,a,b,w,d,'#000');r(q,a,b,w,d,'#00b000')}
    for(const zz of[g])r(zz,49,b,2.4,h,'#eceae4');r(e,49,b,2.4,h,'#000');r(g,a-5,b+h+3,w+10,3.4,'#c9c5bb');r(g,a-4,b+h+6.4,w+8,2.4,'#0000002e');
    if(balk){r(g,8,60,84,30,'#d7d2c6');r(g,8,60,84,2.6,'#f1eee6');r(g,8,88,84,4,'#0000004a');r(e,8,60,84,30,'#000');r(q,8,60,84,30,'#00e000');for(let t=12;t<90;t+=6)r(g,t,64,1.2,24,'#00000026')}
    else if(rnd()<.16){r(g,74,76,18,12,'#e9e9e6');r(g,75.5,77.5,9,9,'#9a9c9c')}}}
  return[kT(C),kT(E),kT(Q,0)]})();
// prizemlje s radnjama
const[pMap,pEm]=(()=>{const L=['PEKARA','ĆEVAPI','APOTEKA','CAFFE','CVJEĆARA','FRIZER','KNJIŽARA','MARKET'],W=FN,H=FN/8,[C,g]=plat(W,H),[E,e]=plat(W,H),B=W/8,k=B/100;g.fillStyle='#b9b4a8';g.fillRect(0,0,W,H);e.fillStyle='#000';e.fillRect(0,0,W,H);
  L.forEach((n,i)=>{const X=i*B,r=(z,a,b,w,h,f)=>{z.fillStyle=f;z.fillRect(X+a*k,b*k,w*k,h*k)},b=['#7d2b22','#a83a22','#1f6b47','#3b2c24','#54743a','#2f3f5a','#27506b','#b3831f'][i];
    r(g,4,6,92,16,b);r(e,4,6,92,16,'#00000000');g.font=e.font=`700 ${11*k}px system-ui,sans-serif`;g.textAlign=e.textAlign='center';g.textBaseline=e.textBaseline='middle';g.fillStyle='#fff';g.fillText(n,X+50*k,14.5*k,84*k);e.fillStyle='#fff';e.fillText(n,X+50*k,14.5*k,84*k);
    r(g,5,26,90,68,'#2b2f33');const s=g.createLinearGradient(0,28*k,0,92*k);s.addColorStop(0,'#5b6d78');s.addColorStop(1,'#1d262c');for(const[a,w]of[[7,29],[38,18],[58,35]]){g.fillStyle=s;g.fillRect(X+a*k,28*k,w*k,(a===38?66:52)*k);const q=e.createLinearGradient(0,28*k,0,90*k);q.addColorStop(0,i&1?'#ffd9a4':'#ffeccc');q.addColorStop(1,'#6b4a22');if(i!==2&&i!==6){e.fillStyle=q;e.fillRect(X+a*k,28*k,w*k,(a===38?60:50)*k)}}
    for(let t=0;t<7;t++)r(g,9+t*12,68+J(4),7,10,pick(['#8d5b3e','#c9a45c','#587a5e','#a4473c','#ddd6c4']))});return[kT(C),kT(E)]})();

const std=o=>new THREE.MeshStandardMaterial({roughness:.9,...o}),vrijemeU={value:0};

class Geo{constructor(){this.p=[];this.n=[];this.u=[];this.c=[]}
  tri(a,b,c,n,ua,ub,uc,ca,cb=ca,cc=ca){// redoslijed se okrene ako ne gleda u smjeru normale
    const X=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),Y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),Z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    if(X*n[0]+Y*n[1]+Z*n[2]<0){[b,c]=[c,b];[ub,uc]=[uc,ub];[cb,cc]=[cc,cb]}
    this.p.push(...a,...b,...c);this.n.push(...n,...n,...n);if(ua)this.u.push(...ua,...ub,...uc);if(ca)this.c.push(...ca,...cb,...cc)}
  quad(a,b,c,d,n,ua,ub,uc,ud,ca,cd=ca){this.tri(a,b,c,n,ua,ub,uc,ca,ca,cd);this.tri(a,c,d,n,ua,uc,ud,ca,cd,cd)}
  geo(){const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u.length?this.u:new Float32Array(this.p.length/3*2),2));if(this.c.length)g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));return g}}
/* ---------- auta: svako vozilo je napravljeno od koda, mjere su prema stvarnim ---------- */
const spoji=L=>mergeGeometries(L.map(g=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal'].includes(k))g.deleteAttribute(k);return g}));
const GB=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z),GR3=(w,h,d,x,y,z,r=.03,s=2)=>new RoundedBoxGeometry(w,h,d,s,r).translate(x,y,z);
// x1/x2 zadnji i prednji kraj, hw pola širine, wx osovine, k = kabina [y0,y1,šofer dole,gore,zadnje dole,gore,širina dole,gore,stub B,stub C]
const OBLIK={
 golf:{x1:-1.9,x2:1.86,hw:.815,wx:[1.2375,-1.2375],t:1,k:[.915,1.345,.7,.1,-1.84,-1.45,.755,.6,-.38,-1.2],
  p:S=>{S.moveTo(-1.8,.24);S.lineTo(-1.89,.42);S.lineTo(-1.9,.8);S.quadraticCurveTo(-1.89,.9,-1.8,.915);S.lineTo(.66,.93);S.quadraticCurveTo(1.35,.905,1.72,.82);S.quadraticCurveTo(1.83,.79,1.845,.7);S.lineTo(1.86,.4);S.lineTo(1.76,.22)}},
 fico:{x1:-1.56,x2:1.53,hw:.68,wx:[.97,-.93],t:.92,k:[.9,1.32,.66,.24,-1.16,-.78,.63,.5,-.2,-.92],
  p:S=>{S.moveTo(-1.42,.24);S.quadraticCurveTo(-1.55,.3,-1.56,.5);S.quadraticCurveTo(-1.53,.82,-1.1,.915);S.lineTo(.62,.92);S.quadraticCurveTo(1.2,.9,1.4,.74);S.quadraticCurveTo(1.53,.62,1.53,.44);S.lineTo(1.4,.22)}},
 ston:{x1:-1.83,x2:1.83,hw:.765,wx:[1.17,-1.17],t:.97,k:[.9,1.335,.66,.14,-1.74,-.92,.715,.57,-.36,-1.02],
  p:S=>{S.moveTo(-1.72,.24);S.lineTo(-1.82,.4);S.lineTo(-1.83,.78);S.quadraticCurveTo(-1.82,.89,-1.72,.905);S.lineTo(.64,.915);S.lineTo(1.6,.85);S.quadraticCurveTo(1.76,.835,1.79,.74);S.lineTo(1.83,.42);S.lineTo(1.72,.22)}},
 mec:{x1:-2.24,x2:2.17,hw:.845,wx:[1.36,-1.27],t:1.04,k:[.93,1.355,.66,.1,-1.32,-.86,.77,.62,-.36,-.9],
  p:S=>{S.moveTo(-2.1,.25);S.lineTo(-2.21,.42);S.lineTo(-2.24,.8);S.quadraticCurveTo(-2.22,.9,-2.1,.915);S.lineTo(-1.2,.945);S.lineTo(.62,.945);S.quadraticCurveTo(1.5,.93,2.02,.87);S.quadraticCurveTo(2.12,.85,2.13,.76);S.lineTo(2.17,.42);S.lineTo(2.05,.23)}}};
// broj iz garaže: golf, fićo, stojadin, mečka, reli, žuti golf 2
const OBL=[{o:'golf'},{o:'fico'},{o:'ston'},{o:'mec'},{o:'golf',reli:1,w:1.05,v:.97},{o:'golf',cel:1}];
function karoserija(fino=1,O=OBL[0]){const Q=OBLIK[O.o],{x1,x2,hw}=Q,L={lak:[],staklo:[],crno:[],svj:[],crv:[],zmi:[],met:[],bij:[]},r=.36*Q.t,wy=.3*Q.t,S=new THREE.Shape,G=O.o==='golf';
  Q.p(S);for(const x of Q.wx){const e=.08*Q.t;S.lineTo(x+sqrt(r*r-e*e),.22);S.absarc(x,wy,r,-Math.asin(e/r),PI+Math.asin(e/r),false)}S.closePath();
  const T=new THREE.ExtrudeGeometry(S,{depth:hw*2-.09,bevelEnabled:true,bevelSize:.035,bevelThickness:.045,bevelSegments:fino?4:1,curveSegments:fino?14:5}).translate(0,0,.045-hw),P=T.attributes.position,xm=(x1+x2)/2,pl=(x2-x1)/2,okr=O.o==='fico'?.16:.04;
  for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),q=max(0,(abs(x-xm)-pl+.65)/.65),s=O.o==='fico'?max(0,(y-.55)/.4)*.09:0;P.setZ(i,P.getZ(i)*(1-okr*q*q-s))}if(okr>.1)T.computeVertexNormals();L.lak.push(fino?toCreasedNormals(T,.55):T);
  L.crno.push(GB(pl*1.74,.35,hw*1.6,xm,.42,0));for(const s of[-1,1])for(const x of Q.wx){L.crno.push(new THREE.CylinderGeometry(r-.005,r-.005,.02,18).rotateX(PI/2).translate(x,wy,s*(hw-.215)));if(fino)(O.o==='mec'?L.met:L.crno).push(new THREE.TorusGeometry(r+.012,O.reli?.045:.016,6,26,PI*1.06).rotateZ(-.03*PI).translate(x,wy,s*(hw-.003)))}
  // kabina: t ide od linije prozora do krova
  const[y0,y1,fb,ft,rb,rt,wb,wt,sB,sC]=Q.k,fr=t=>lerp(fb,ft,t),zd=t=>lerp(rb,rt,t),hz=t=>lerp(wb,wt,t),yy=t=>lerp(y0,y1,t);
  const mreza=f=>{const G=new Geo,[a,b,c,d]=f(),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=hypot(...N)||1,m=N[2]*a[2]+N[1]*.5+N[0]*(a[0]+.5)<0?-1:1;N=N.map(q=>q/l*m);G.quad(a,b,c,d,N,[0,0],[0,0],[0,0],[0,0]);return G.geo()};
  const bok=(s,a,b,t0,t1,e)=>mreza(()=>[[a(t0),yy(t0),s*(hz(t0)+e)],[b(t0),yy(t0),s*(hz(t0)+e)],[b(t1),yy(t1),s*(hz(t1)+e)],[a(t1),yy(t1),s*(hz(t1)+e)]]),celo=(f,t0,t1,k0,k1,e)=>mreza(()=>[[f(t0)+e,yy(t0),k0*hz(t0)],[f(t0)+e,yy(t0),k1*hz(t0)],[f(t1)+e,yy(t1),k1*hz(t1)],[f(t1)+e,yy(t1),k0*hz(t1)]]);
  const dv=O.o==='mec'||O.o==='ston',hr=O.o==='mec'?L.met:L.crno;
  for(const s of[-1,1]){L.staklo.push(bok(s,zd,fr,0,1,0));
    L.lak.push(bok(s,t=>fr(t)-.075,fr,0,1,.012),bok(s,()=>sB-.04,()=>sB+.04,0,1,.012),bok(s,zd,t=>lerp(sC-.04,sC+.04,t),0,1,.012),bok(s,zd,fr,.9,1,.013));hr.push(bok(s,t=>zd(t)+(G?.4:.12),t=>fr(t)-.05,0,.07,.016));
    if(fino){const z=s*(hw-.003),sj=O.o==='fico'?.05:0;L.crno.push(GB(.01,.56,.012,fb-.1,.6,z-s*sj*.5),GB(.01,.56,.012,sB-.04,.6,z-s*sj*.5));if(dv)L.crno.push(GB(.01,.5,.012,sC-.08,.64,z));(G?L.crno:L.met).push(GB(.15,.035,.03,sB+.1,.77,s*(hw+.008-sj)));if(dv)L.met.push(GB(.15,.035,.03,sC+.06,.77,s*(hw+.008)));
      if(G)L.crno.push(GB(2,.045,.02,0,.56,s*(hw+.003)));else if(dv)L.met.push(GB(O.o==='mec'?3.2:2.6,.022,.016,xm,.58,s*(hw+.003)))}
    L.crno.push(GR3(.1,.12,.18,fb-.14,y0+.085,s*(hw+.05),.03),GB(Q.wx[0]-Q.wx[1]-r*2.1,.08,.05,(Q.wx[0]+Q.wx[1])/2,.235,s*(hw-.055)))}
  L.staklo.push(celo(fr,0,1,-1,1,0),celo(zd,0,1,-1,1,0));
  for(const[f,e]of[[fr,.012],[zd,-.012]]){L.lak.push(celo(f,0,1,-1,-.9,e),celo(f,0,1,.9,1,e),celo(f,.9,1,-1,1,e));L.crno.push(celo(f,0,.08,-.9,.9,e))}
  // krov
  {const K=new THREE.Shape,a=rt+.04,b=ft-.04,w=wt-.04;K.moveTo(a,-w);K.lineTo(b,-w);K.quadraticCurveTo(b+.06,0,b,w);K.lineTo(a,w);K.quadraticCurveTo(a-.05,0,a,-w);L.lak.push(new THREE.ExtrudeGeometry(K,{depth:.015,bevelEnabled:true,bevelSize:.05,bevelThickness:O.o==='fico'?.055:.032,bevelSegments:fino?5:1}).rotateX(-PI/2).translate(0,y1-.012,0))}
  if(fino){L.crno.push(new THREE.CylinderGeometry(.006,.009,.42,6).rotateZ(.5).translate(rt+.17,y1+.2,0),GB(.02,.02,.46,fb-.07,y0+.075,-.25),GB(.02,.02,.46,fb-.07,y0+.075,.33))}
  L.met.push(new THREE.CylinderGeometry(.028,.028,.2,8).rotateZ(PI/2).translate(x1-.03,.24,.42*hw/.815));
  const sg=fino?24:10,okrF=(x,y,z,q,o='met')=>{L.svj.push(new THREE.CylinderGeometry(q,q,.03,sg).rotateZ(PI/2).translate(x,y,z));L[o].push(new THREE.TorusGeometry(q+.007,.013,6,sg).rotateY(PI/2).translate(x+.01,y,z))};
  if(G){L.crno.push(GR3(.2,.19,1.66,1.88,.42,0,.05),GR3(.2,.19,1.66,-1.9,.42,0,.05),GB(.05,.215,1.4,1.872,.665,0),GB(.03,.03,.5,-1.95,.62,0),GB(.012,.012,1.34,-1.906,.88,0));for(let i=0;i<4;i++)L.met.push(GB(.012,.012,.88,1.9,.595+i*.045,0));
    for(const s of[-1,1]){okrF(1.9,.665,s*.58,.088);L.zmi.push(GB(.03,.07,.2,1.975,.43,s*.62),GB(.036,.075,.3,-1.917,.79,s*.57));L.crv.push(GB(.04,.075,.3,-1.917,.655,s*.57));L.crno.push(GB(.03,.25,.37,-1.912,.725,s*.565));L.met.push(GB(.034,.05,.12,-1.917,.725,s*.5));if(fino)L.zmi.push(GB(.09,.035,.012,.86,.7,s*.817))}
    if(O.reli){L.lak.push(GR3(.34,.04,1.5,-1.72,1.4,0,.015),GB(.2,.42,.04,-1.72,1.18,.6),GB(.2,.42,.04,-1.72,1.18,-.6),GR3(.3,.09,.42,-.15,1.42,0,.03));L.crno.push(GB(.02,.055,.34,.005,1.425,0),GR3(.12,.05,1.7,1.93,.26,0,.02));
      for(const z of[-.42,-.15,.15,.42])okrF(1.995,.6,z,.095,'crno');for(const z of[-.3,.3])L.bij.push(GB(1.1,.008,.13,-.68,y1+.0365,z));for(const s of[-1,1]){L.bij.push(new THREE.CircleGeometry(.21,28).rotateY(s>0?0:PI).translate(.1,.66,s*(hw+.007)),GB(1.02,.05,.006,-.9,.68,s*(hw+.004)));L.crno.push(new THREE.CylinderGeometry(.075,.075,.012,20).rotateX(PI/2).translate(.1,.72,s*(hw+.008)),new THREE.CylinderGeometry(.085,.085,.012,20).rotateX(PI/2).translate(.1,.585,s*(hw+.008)));for(const y of[.72,.585])L.bij.push(new THREE.CircleGeometry(y>.7?.035:.043,16).rotateY(s>0?0:PI).translate(.1,y,s*(hw+.016)))}}}
  else if(O.o==='fico'){for(const[x,s]of[[1.5,1],[-1.53,-1]]){L.met.push(GR3(.07,.07,1.22,x+s*.05,.38,0,.03));for(const z of[-.36,.36])L.met.push(GR3(.07,.15,.05,x+s*.075,.39,z,.02))}
    for(const s of[-1,1]){L.lak.push(new THREE.CylinderGeometry(.112,.125,.26,fino?22:10).rotateZ(-PI/2).translate(1.375,.68,s*.44));okrF(1.505,.68,s*.44,.1);L.zmi.push(new THREE.SphereGeometry(.035,10,8).translate(1.5,.5,s*.46));L.crv.push(GR3(.05,.16,.085,-1.5,.6,s*.49,.02));L.zmi.push(GR3(.05,.06,.08,-1.485,.715,s*.488,.02))}
    // znak i brkovi sprijeda, rešetke za motor pozadi
    L.met.push(new THREE.CylinderGeometry(.05,.05,.02,18).rotateZ(PI/2).translate(1.505,.6,0),GB(.02,.018,.44,1.5,.6,.27).rotateY(0),GB(.02,.018,.44,1.5,.6,-.27));if(fino)for(let i=0;i<5;i++)for(const z of[-.2,.2])L.crno.push(GB(.05,.012,.24,-1.33-i*.028,.858-i*.017,z).rotateZ(0))}
  else if(O.o==='ston'){for(const[x,s]of[[1.83,1],[-1.83,-1]]){L.met.push(GR3(.09,.1,1.56,x+s*.05,.41,0,.03));L.crno.push(GB(.02,.04,1.5,x+s*.1,.41,0))}L.crno.push(GB(.05,.2,1.36,1.81,.655,0));for(let i=0;i<5;i++)L.met.push(GB(.012,.01,.72,1.838,.585+i*.036,0));
    for(const s of[-1,1]){L.svj.push(GR3(.04,.15,.3,1.825,.655,s*.52,.02));L.met.push(GB(.03,.012,.33,1.835,.74,s*.52),GB(.03,.012,.33,1.835,.57,s*.52));L.zmi.push(GB(.04,.055,.2,1.835,.51,s*.54),GR3(.04,.16,.1,-1.84,.68,s*.65,.015));L.crv.push(GR3(.04,.16,.22,-1.84,.68,s*.49,.015))}L.crno.push(GB(.015,.012,1.3,-1.835,.86,0))}
  else{for(const[x,s]of[[2.16,1],[-2.23,-1]]){L.met.push(GR3(.12,.12,1.72,x+s*.06,.41,0,.04));L.crno.push(GB(.03,.05,1.66,x+s*.11,.41,0));for(const z of[-1,1])L.met.push(GR3(.34,.11,.05,x-s*.1,.41,z*.845,.02))}
    L.met.push(GR3(.09,.33,.44,2.15,.69,0,.03));L.crno.push(GB(.02,.27,.38,2.192,.68,0));for(let i=0;i<6;i++)L.met.push(GB(.012,.009,.38,2.204,.57+i*.044,0));L.met.push(GB(.014,.27,.014,2.205,.68,0),new THREE.CylinderGeometry(.004,.006,.07,6).translate(2.12,.9,0),new THREE.TorusGeometry(.036,.005,6,18).rotateY(PI/2).translate(2.12,.965,0),GB(.006,.036,.006,2.12,.98,0));
    for(const s of[-1,1]){L.crno.push(GB(.03,.2,.44,2.142,.665,s*.5));okrF(2.165,.665,s*.59,.085);okrF(2.165,.665,s*.385,.066);L.zmi.push(GR3(.09,.18,.1,2.125,.665,s*.775,.02),GR3(.05,.18,.13,-2.235,.69,s*.74,.015));L.crv.push(GR3(.05,.18,.32,-2.235,.69,s*.52,.015))}L.crno.push(GB(.015,.012,1.4,-2.232,.875,0),GB(.012,.008,1.46,-1.24,.95,0))}
  if(!L.bij.length)delete L.bij;return L}
function tocak(sg=26,cel=0){const T=new THREE.LatheGeometry([[.2,-.088],[.262,-.092],[.287,-.075],[.295,-.04],[.295,.04],[.287,.075],[.262,.092],[.2,.088]].map(p=>new THREE.Vector2(...p)),sg).rotateX(PI/2),F=new THREE.LatheGeometry((cel?[[.001,.075],[.06,.072],[.075,.045],[.13,.03],[.17,.055],[.205,.088]]:[[.001,.05],[.05,.05],[.06,.035],[.15,.03],[.175,.06],[.205,.088]]).map(p=>new THREE.Vector2(...p)),sg).rotateX(PI/2);
  const rup=[],d=[];for(let i=0;i<10;i++){const a=i/10*2*PI;rup.push(new THREE.CircleGeometry(.016,8).translate(cos(a)*.128,sin(a)*.128,.036))}const N=F.clone().scale(1,1,-1);{const q=N.index.array;for(let i=0;i<q.length;i+=3)[q[i],q[i+1]]=[q[i+1],q[i]];N.computeVertexNormals()}
  const Z=rup.map(g=>{g=g.clone().scale(1,1,-1);const q=g.index.array;for(let i=0;i<q.length;i+=3)[q[i],q[i+1]]=[q[i+1],q[i]];g.computeVertexNormals();return g});d.push(F,N);return{guma:spoji([T,...rup,...Z]),felga:spoji(d)}}
const noviMat=()=>({lak:new THREE.MeshPhysicalMaterial({color:'#a50a07',roughness:.34,metalness:.15,clearcoat:1,clearcoatRoughness:.04}),staklo:new THREE.MeshPhysicalMaterial({color:'#0b1013',roughness:.04,metalness:.1,side:THREE.DoubleSide}),crno:std({color:'#17181a',roughness:.62}),svj:new THREE.MeshStandardMaterial({color:'#f4f4ee',roughness:.12,emissive:'#fff1d6',emissiveIntensity:.15}),crv:new THREE.MeshStandardMaterial({color:'#c4100c',roughness:.2,emissive:'#ff1408',emissiveIntensity:.1}),zmi:new THREE.MeshStandardMaterial({color:'#e07a12',roughness:.25}),met:std({color:'#c9ccce',roughness:.25,metalness:1}),bij:std({color:'#f3f2ec',roughness:.4}),guma:std({color:'#141416',roughness:.92,side:THREE.DoubleSide}),felga:std({side:THREE.DoubleSide,color:'#a9adb0',roughness:.35,metalness:.8})});
const RAZ=1.24,G2=f=>{let v;return()=>v??=f()},tabG=new THREE.PlaneGeometry(.5,.11),tabM=(()=>{const[c,x]=plat(256,56);x.fillStyle='#f3f3ef';x.fillRect(0,0,256,56);x.fillStyle='#1d3f94';x.fillRect(0,0,26,56);x.fillStyle='#111';x.font='700 44px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText('VOŽNJA',142,31);return std({map:kT(c),roughness:.4})})();
const tocke=O=>{const Q=OBLIK[O.o];return Q.wx.flatMap((x,i)=>[-1,1].map(s=>[x*(O.l||1),s*(Q.hw-.09)*(O.w||1),i===0]))};

/* ---------- garaža: jedno auto na podu radionice ---------- */
export function garaza(){const cv=document.createElement('canvas');cv.id='gc';cv.tabIndex=0;cv.className='gc3';const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1.3;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
  const sc=new THREE.Scene,cam=new THREE.PerspectiveCamera(30,2,.1,80),M=noviMat(),P=new THREE.PMREMGenerator(R);sc.background=new THREE.Color('#10191f');sc.fog=new THREE.Fog('#10191f',11,24);
  // odsjaji: tamna soba s tri dugačke svijetleće trake na plafonu
  {const s=new THREE.Scene,b=(w,h,d,x,y,z,c,k)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);s.add(m)};b(16,8,16,0,3,0,'#4b565c',.55);b(16,.1,16,0,-.9,0,'#5a5750',.5);for(const z of[-3,0,3])b(8,.1,.7,0,5.4,z,'#fff4e0',14);b(.1,3,7,-7,2.4,0,'#cfe4ff',3);sc.environment=P.fromScene(s,.03).texture}
  const pod=new THREE.Mesh(new THREE.CircleGeometry(22,48).rotateX(-PI/2),std({color:'#7c7f80',roughness:.42,map:(()=>{const t=kT(tBet).clone();t.repeat.set(14,14);t.needsUpdate=true;return t})()}));pod.receiveShadow=true;sc.add(pod);
  {const z=new THREE.Mesh(new THREE.TorusGeometry(3.35,.035,8,90).rotateX(PI/2).translate(0,.01,0),std({color:'#e2402f',roughness:.5}));sc.add(z);
   // zid s roletnom, guma na polici i alat
   const G=new THREE.Group,q=(g,c,o={})=>{const m=new THREE.Mesh(g,std({color:c,...o}));m.receiveShadow=true;G.add(m)};for(let i=0;i<16;i++)q(new THREE.BoxGeometry(6.4,.245,.08+(i&1)*.04).translate(0,.13+i*.25,-6),'#5d6b73',{roughness:.55,metalness:.4});q(new THREE.BoxGeometry(30,5.4,.3).translate(0,2.7,-6.4),'#37464e');for(const x of[-3.4,3.4])q(new THREE.BoxGeometry(.3,4.4,.5).translate(x,2.2,-6),'#d9a21b');
   const T=tocak(24);for(let i=0;i<4;i++)for(const[k,c]of[['guma','#141416'],['felga','#a9adb0']])q(T[k].clone().scale(1.25,1.25,1.25).rotateX(PI/2).translate(-5.2,.13+i*.25,-4.6),c);q(new THREE.BoxGeometry(1.5,1,.6).translate(5.3,.55,-5),'#b3261a',{roughness:.4});for(let i=0;i<4;i++)q(new THREE.BoxGeometry(1.4,.02,.02).translate(5.3,.25+i*.22,-4.69),'#d8dcde',{metalness:1,roughness:.3});sc.add(G)}
  const S=new THREE.SpotLight('#fff3df',140,22,.62,.7,1.7);S.position.set(2.5,7,4.5);S.castShadow=true;S.shadow.mapSize.setScalar(1024);S.shadow.bias=-.0004;S.shadow.radius=6;sc.add(S,S.target);
  const mod={},T=[tocak(30),tocak(30,1)];const auto=sh=>mod[sh]??=(()=>{const O=OBL[sh]||OBL[0],Q=OBLIK[O.o],g=new THREE.Group,t=new THREE.Group,L=karoserija(1,O);for(const k in L){const m=new THREE.Mesh(spoji(L[k]),M[k]);m.castShadow=true;m.receiveShadow=k!=='staklo';t.add(m)}t.scale.set(O.l||1,O.v||1,O.w||1);g.add(t);
    for(const s of[1,-1]){const q=new THREE.Mesh(tabG,tabM);q.rotation.y=s*PI/2;q.position.set(s>0?Q.x2+.135:Q.x1-.125,.4,0);t.add(q)}for(const[x,z,p]of tocke(O)){const h=new THREE.Group;for(const k of['guma','felga']){const m=new THREE.Mesh(T[O.cel?1:0][k],M[k]);m.castShadow=true;h.add(m)}h.position.set(x,.295*Q.t,z);h.scale.setScalar(Q.t);if(p)h.rotation.y=-.32;g.add(h)}g.scale.setScalar(1.25);sc.add(g);return g})();
  let kut=.62,brz=1,vuce=null,tren=0,W=0,Hh=0,radi=0,zadnje=0;const miran=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const nam=(sh,c)=>{for(const k in mod)mod[k].visible=false;const g=auto(sh);g.visible=true;M.lak.color.set(c).multiplyScalar(.85);return g};
  const gled=(a,h,d,y=.72)=>{cam.position.set(sin(a)*d,h,cos(a)*d);cam.lookAt(0,y,0)};
  function kadar(t){if(!cv.isConnected){radi=0;return}const dt=min(.05,(t-zadnje)/1000||0);zadnje=t;const w=cv.clientWidth,h=cv.clientHeight;if(w&&(w!==W||h!==Hh)){W=w;Hh=h;R.setPixelRatio(min(devicePixelRatio||1,2));R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}if(!vuce&&!miran)kut+=dt*.28*brz;gled(kut,2.05,max(7.6,12.4/cam.aspect));R.render(sc,cam);requestAnimationFrame(kadar)}
  cv.addEventListener('pointerdown',e=>{vuce=[e.clientX,kut];cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointermove',e=>{if(vuce)kut=vuce[1]-(e.clientX-vuce[0])*.01});for(const k of['pointerup','pointercancel'])cv.addEventListener(k,()=>vuce=null);cv.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')kut-=.15;else if(e.key==='ArrowRight')kut+=.15});
  const slike={};
  return{cv,pokazi(sh,c,ime){tren=sh;nam(sh,c);cv.setAttribute('aria-label',ime+', povuci da okreneš auto');if(!radi){radi=1;zadnje=0;requestAnimationFrame(kadar)}},
    // mala slika auta za dugme
    slika(sh,c){const k=sh+c;if(slike[k])return slike[k];const s0=[W,Hh];nam(sh,c);R.setPixelRatio(1);R.setSize(240,120,false);cam.aspect=2;cam.updateProjectionMatrix();gled(.75,1.8,7,.68);R.render(sc,cam);slike[k]=cv.toDataURL('image/jpeg',.82);W=0;return slike[k]}}}

export function pokreni(cv){ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,stencil:true,powerPreference:'high-performance'});ANI=min(touch?4:12,ren.capabilities.getMaxAnisotropy());for(const t of teks)t.anisotropy=ANI;
  ren.toneMapping=THREE.NeutralToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;pm=new THREE.PMREMGenerator(ren);return ren}

// jedna staza: S = {mapa, ruta, aer, duzina, ulice, mjesta, bil, kruzni, vrijeme, kv}
export function svijet(S){seed=5;const AER=S.aer,AL=3600,AW=17,MAPA=AER?{...S.mapa,buildings:[],trees:[],paths:[]}:S.pol?{...S.mapa,buildings:[]}:S.mapa,POL=S.pol,R=S.ruta;
const cum=[0];R.forEach((a,i)=>cum.push(cum[i]+dist(a,R[(i+1)%R.length])));const LEN=cum.at(-1),mod=s=>((s%LEN)+LEN)%LEN;
function at(s,off=0){s=mod(s);let l=0,h=R.length;while(h-l>1){const m=(l+h)>>1;cum[m]<=s?l=m:h=m}const A=R[l],B=R[(l+1)%R.length],d=cum[l+1]-cum[l]||1,f=(s-cum[l])/d,a=atan2(B[1]-A[1],B[0]-A[0]);return{x:A[0]+(B[0]-A[0])*f-sin(a)*off,y:A[1]+(B[1]-A[1])*f+cos(a)*off,a}}

/* ---------- teren: visine u metrima, start staze je na nuli ---------- */
const TE=S.teren,vis0=TE?S.visina(TE,R[0][0],R[0][1]):0,H=TE?(x,y)=>S.visina(TE,x,y)-vis0:()=>0;
const osG=new THREE.Vector3(0,1,0),noG=new THREE.Vector3,qG=new THREE.Quaternion,qNag=(x,y,d=1.5)=>qG.setFromUnitVectors(osG,noG.set(H(x-d,y)-H(x+d,y),2*d,H(x,y-d)-H(x,y+d)).normalize());
// normale u čvorovima mreže
const NV=TE&&(()=>{const{nx,ny,h,s}=TE,a=new Float32Array(nx*ny*3);for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k+=3){const q=j*nx+i,x=(h[i?q-1:q]-h[i<nx-1?q+1:q])/s/2,z=(h[j?q-nx:q]-h[j<ny-1?q+nx:q])/s/2,l=1/hypot(x,1,z);a[k]=x*l;a[k+1]=l;a[k+2]=z*l}return a})();
// sve što leži na tlu siječe se po istim trouglovima kao teren, pa tačno naliježe na njega
function poTerenu(G){const{x0,y0,s,nx,ny,h}=TE,o=new Geo,C=G.c.length>0,P=G.p,K=G.c;
  const rez=(p,ax,v,z)=>{const o=[];for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[j],b=p[i],da=(a[ax]-v)*z,db=(b[ax]-v)*z;if(da>=0!==db>=0){const t=da/(da-db);o.push(a.map((q,k)=>q+(b[k]-q)*t))}if(db>=0)o.push(b)}return o};
  // tačka: 0 u, 1 v u koordinatama mreže, 2 u+v, 3 visina iznad tla, 4-6 boja
  const daj=(p,i,j,g)=>{if(p.length<3)return;const k=j*nx+i,a=h[k],b=h[k+1],c=h[k+nx],d=h[k+nx+1],V=p.map(q=>{const u=q[0]-i,v=q[1]-j,y=(g?d+(c-d)*(1-u)+(b-d)*(1-v):a+(b-a)*u+(c-a)*v)-vis0+q[3],m=k*3,w=[(1-u)*(1-v),u*(1-v),(1-u)*v,u*v],N=e=>NV[m+e]*w[0]+NV[m+3+e]*w[1]+NV[m+nx*3+e]*w[2]+NV[m+nx*3+3+e]*w[3];return[x0+q[0]*s,y,y0+q[1]*s,N(0),N(1),N(2),q]});
    for(let q=2;q<V.length;q++){const A=V[0],B=V[q-1],D=V[q],ar=(B[2]-A[2])*(D[0]-A[0])-(B[0]-A[0])*(D[2]-A[2]);if(abs(ar)<1e-4)continue;for(const v of ar>0?[A,B,D]:[A,D,B]){o.p.push(v[0],v[1],v[2]);o.n.push(v[3],v[4],v[5]);if(C)o.c.push(v[6][4],v[6][5],v[6][6])}}};
  for(let t=0;t<P.length;t+=9){let p=[0,3,6].map(k=>{const u=clamp((P[t+k]-x0)/s,0,nx-1.01),v=clamp((P[t+k+2]-y0)/s,0,ny-1.01);return C?[u,v,u+v,P[t+k+1],K[t+k],K[t+k+1],K[t+k+2]]:[u,v,u+v,P[t+k+1]]});
    const j0=floor(min(p[0][1],p[1][1],p[2][1])),j1=floor(max(p[0][1],p[1][1],p[2][1]));for(let j=j0;j<=j1;j++){let r=p;if(j>j0)r=rez(r,1,j,1);if(j<j1)r=rez(r,1,j+1,-1);if(r.length<3)continue;let a=1e9,b=-1e9;for(const q of r){a=min(a,q[0]);b=max(b,q[0])}a=floor(a);b=floor(b);
      for(let i=a;i<=b;i++){let c=r;if(i>a)c=rez(c,0,i,1);if(i<b)c=rez(c,0,i+1,-1);if(c.length<3)continue;const d=i+j+1;let mi=1e9,ma=-1e9;for(const q of c){mi=min(mi,q[2]);ma=max(ma,q[2])}if(ma<=d)daj(c,i,j,0);else if(mi>=d)daj(c,i,j,1);else{daj(rez(c,2,d,-1),i,j,0);daj(rez(c,2,d,1),i,j,1)}}}}
  return o}

/* ---------- mapa: samo dio grada oko staze ---------- */
const DOM=430,RB=box(R),TAC=[];for(let s=0;s<LEN;s+=25){const p=at(s);TAC.push([p.x,p.y])}
const blizu=(x,y,d=DOM)=>AER||x>RB[0]-d&&x<RB[2]+d&&y>RB[1]-d&&y<RB[3]+d&&TAC.some(p=>hypot(p[0]-x,p[1]-y)<d);
const linBlizu=p=>p.some((a,i)=>blizu(a[0],a[1])||i&&blizu((a[0]+p[i-1][0])/2,(a[1]+p[i-1][1])/2));
const CX=AER?AL/2:(RB[0]+RB[2])/2,CY=AER?0:(RB[1]+RB[3])/2,RAD=AER?2700:max(1000,(RB[2]-RB[0])/2+600);
const CG=16,walls=new Map,surf=new Map;
function put(M,a,b,o,m){for(let i=floor((min(a[0],b[0])-m)/CG);i<=floor((max(a[0],b[0])+m)/CG);i++)for(let j=floor((min(a[1],b[1])-m)/CG);j<=floor((max(a[1],b[1])+m)/CG);j++){const K=i*4096+j;(M.get(K)||M.set(K,[]).get(K)).push(o)}}
const cell=(M,x,y)=>M.get(floor(x/CG)*4096+floor(y/CG))||[];
const ROOF=['#a8503a','#98452f','#b4674a','#8b3f30','#a35a42'],FLAT=['#8d9093','#99958c','#7f868b','#a09b92'],WALL=['#efe0bf','#ead0b4','#e2dbcf','#e9c6b2','#cfd9da','#ecd593','#dfe3dc','#f0ece2'];
const green=MAPA.green.filter(g=>linBlizu(g[1])),water=MAPA.water.filter(w=>linBlizu(w[1])).map(([n,p])=>({n,pts:p})),river=MAPA.river.filter(linBlizu),paths=MAPA.paths.filter(linBlizu);
const DALJ=touch?900:1500,svez=TE?MAPA.buildings.filter(b=>blizu(b[1][0][0],b[1][0][1],DALJ)):MAPA.buildings,blds0=svez.map(([h,p,mos,kup])=>{const dal=TE&&!blizu(p[0][0],p[0][1]);
  if(area(p)<0)p=p.slice().reverse();const A=area(p);let L=0,th=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length],d=dist(a,b);if(d>L)L=d,th=atan2(b[1]-a[1],b[0]-a[0])});
  const c=cos(th),s=sin(th),q=box(p.map(([x,y])=>[x*c+y*s,-x*s+y*c])),w=q[2]-q[0],l=q[3]-q[1],small=min(w,l),o={h,pts:p,wall:mos||kup?'#f4f1ea':pick(WALL),A,mos,kup,th,dal,ac:[]};
  if(A/(w*l)>.86&&small<17&&h<=13&&!kup){const un=(u,v)=>[u*c-v*s,u*s+v*c];
    o.pts=[un(q[0],q[1]),un(q[2],q[1]),un(q[2],q[3]),un(q[0],q[3])];if(w<l)o.pts.push(o.pts.shift());
    const[a,b2,c2,d]=o.pts,W=dist(a,b2),ins=rnd()<.6?small*.5/W:0,m1=[(a[0]+d[0])/2,(a[1]+d[1])/2],m2=[(b2[0]+c2[0])/2,(b2[1]+c2[1])/2];
    o.r=[[m1[0]+(m2[0]-m1[0])*ins,m1[1]+(m2[1]-m1[1])*ins],[m2[0]+(m1[0]-m2[0])*ins,m2[1]+(m1[1]-m2[1])*ins]];o.gable=!ins;o.rh=small*.3;o.roof=pick(ROOF)}
  else{o.kos=h<8&&A<260;o.roof=pick(o.kos?ROOF:FLAT)}
  o.b=box(o.pts);o.x=(o.b[0]+o.b[2])/2;o.y=(o.b[1]+o.b[3])/2;
  if(!dal&&!o.r&&!o.kos&&A>150)for(let i=0;i<40&&o.ac.length<min(5,A/140);i++){const x=o.b[0]+rnd()*(o.b[2]-o.b[0]),y=o.b[1]+rnd()*(o.b[3]-o.b[1]);if([[-2,-2],[2,-2],[2,2],[-2,2]].every(d=>inside(x+d[0],y+d[1],p)))o.ac.push([x,y])}
  // prizemlje je na visini tla uz zgradu, a niz padinu se produži temelj
  if(TE){let a=1e9,b=-1e9;for(const q of o.pts){const v=H(q[0],q[1]);a=min(a,v);b=max(b,v)}o.z=lerp(a,b,.7);o.tem=o.z-a+.4}
  return o}),blds=blds0.filter(o=>!o.dal);
for(const{x,y,st}of S.mjesta){if(!st)continue;let b=null,d=30;for(const o of blds){const q=inside(x,y,o.pts)?0:hypot(o.x-x,o.y-y);if(q<d)d=q,b=o}if(b)Object.assign(b,{wall:st.wall,church:st.church,roof:st.roof||b.roof,h:max(b.h,st.h||0)})}
// širina ulica dolazi iz igre, da se slika i sudari slažu
const roads=S.ulice.filter(o=>linBlizu(o.pts));
for(const p of[...blds.map(o=>o.pts),...water.filter(o=>o.n.startsWith('Panonsko')).map(o=>area(o.pts)<0?o.pts.slice().reverse():o.pts)])p.forEach((a,i)=>{const b=p[(i+1)%p.length],d=dist(a,b);if(d>.05)put(walls,a,b,{a,b,d,nx:(b[1]-a[1])/d,ny:-(b[0]-a[0])/d},3)});
for(const o of roads)if(o.w!==7)for(let i=0;i<o.pts.length-1;i++)put(surf,o.pts[i],o.pts[i+1],{a:o.pts[i],b:o.pts[i+1],w:o.w/2,n:o.n},max(12,o.w/2+4));
const uAsf=(x,y)=>min(...cell(surf,x,y).map(s=>dist([x,y],near(x,y,s.a,s.b))-s.w),99),onRoad=(x,y)=>uAsf(x,y)<.3;
function rub(s,z,m=15){for(let o=2;o<m;o+=.4){const p=at(s,o*z);if(uAsf(p.x,p.y)>-.3)return o}return m}
const bMreza=new Map;for(const o of blds)put(bMreza,[o.b[0],o.b[1]],[o.b[2],o.b[3]],o,6);
const uZgradi=(x,y,m=0)=>cell(bMreza,x,y).some(o=>inside(x,y,o.pts)||m&&o.pts.some((a,i)=>dist([x,y],near(x,y,a,o.pts[(i+1)%o.pts.length]))<m));
const uVodi=(x,y,m=0)=>water.some(w=>inside(x,y,w.pts)||m&&w.pts.some((a,i)=>dist([x,y],near(x,y,a,w.pts[(i+1)%w.pts.length]))<m))||river.some(r=>r.some((a,i)=>i&&dist([x,y],near(x,y,r[i-1],a))<7));

const sc=new THREE.Scene,cam=new THREE.PerspectiveCamera(60,1,.3,12000);sc.fog=new THREE.FogExp2(0xb9cbd8,.0011);
// tlo: sve je u ravni y=0. Crta se od gornjeg sloja ka donjem, a stencil pazi da se svaka tačka oboji samo jednom
const SL=['asf','bijela','asf2','ivica','staze','trot','betL','voda','obala','pijesak','zel','baza'];
function tloMat(map,m,o={},nor){const t=std({map,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc,stencilZPass:THREE.ReplaceStencilOp,depthWrite:false,...o});if(nor){t.normalMap=nor;t.normalScale.setScalar(o.ns||1)}delete t.ns;
  t.onBeforeCompile=s=>{s.uniforms.uN={value:oblak};s.uniforms.uT=vrijemeU;
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      vMapUv=position.xz*${(1/m).toFixed(5)};
      #ifdef USE_NORMALMAP
      vNormalMapUv=vMapUv;
      #endif`);
    s.fragmentShader='uniform sampler2D uN;uniform float uT;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float oN=texture2D(uN,vMapUv*${(m/47).toFixed(4)}).r,oM=texture2D(uN,vMapUv*${(m/173).toFixed(4)}+.37).r;
      diffuseColor.rgb*=${o.voda?'1.':'.72+.32*oN+.26*oM'};`);
    if(o.voda)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`vec3 w1=texture2D(normalMap,vNormalMapUv+vec2(uT*.018,uT*.011)).xyz*2.-1.,w2=texture2D(normalMap,vNormalMapUv*.43-vec2(uT*.009,uT*.015)).xyz*2.-1.;
      normal=normalize((viewMatrix*vec4((w1.x+w2.x)*.16,1.,(w1.y+w2.y)*.16,0.)).xyz);`)};
  t.customProgramCacheKey=()=>'tlo'+m+(o.voda?1:0);return t}
const nAsf=normala(tAsf,1.6),nPloc=normala(tPloc,1.8),nCrij=normala(tCrij,2.4),nVal=normala(tVal,5),nTr=normala(tTrava,1.6);
const vodaO=c=>{const m=tloMat(kT(tBet),9,{color:c,roughness:.07,metalness:.05},nVal);return m};
function vodaMat(c){const o={color:c,roughness:.08};const m=tloMat(kT(tBet),9,o,nVal);const s0=m.onBeforeCompile;m.onBeforeCompile=s=>{s0(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`vec3 w1=texture2D(normalMap,vNormalMapUv+vec2(uT*.018,uT*.011)).xyz*2.-1.,w2=texture2D(normalMap,vNormalMapUv*.43-vec2(uT*.009,uT*.015)).xyz*2.-1.;
      normal=normalize((viewMatrix*vec4((w1.x+w2.x)*.16,1.,(w1.y+w2.y)*.16,0.)).xyz);`)};m.customProgramCacheKey=()=>'voda';return m}
const TASF=kT(tAsf),MT={asf:tloMat(TASF,6,{roughness:.88,color:'#eef1f6'},nAsf),ivica:tloMat(kT(tBet),2,{color:'#d9d5cb'}),staze:tloMat(kT(tPloc),2.4,{color:'#d8c3a2'},nPloc),trot:tloMat(kT(tPloc),3,{color:'#c4c0b8'},nPloc),
  voda:vodaMat('#2f8f9c'),obala:tloMat(kT(tBet),4,{color:'#a29d92'}),pijesak:tloMat(kT(tPij),4),zel:tloMat(kT(tTrava),5,{color:'#e4f0d0'},nTr),teren:tloMat(kT(tPij),5,{color:'#c98a62'})};
MT.asf2=MT.asf;MT.bijela=tloMat(TASF,6,{color:'#ffffff'});MT.bijela.color.setScalar(6);MT.betL=tloMat(kT(tBet),5,{color:'#b0aba0'});MT.baza=tloMat(kT(tTrava),6,{color:'#dfe0b8'},nTr);
const crna=new THREE.MeshBasicMaterial();

/* ---------- gradnja geometrije po komadima grada ---------- */
const komadi=new Map;const kom=(sl,x,y,v)=>{const K=sl+'|'+floor(x/v)+'|'+floor(y/v);let o=komadi.get(K);if(!o)komadi.set(K,o={sl,g:new Geo});return o.g};
const UP=[0,1,0],T3=p=>[p[0],0,p[1]];
// traka po liniji; zaobljeni spojevi samo gdje se linija lomi ili završava
function traka(sl,pts,w,kraj=1){const h=w/2,q=[pts[0]];for(let i=1;i<pts.length-1;i++){const a=q.at(-1),b=pts[i],c=pts[i+1];if(abs(turn(atan2(b[1]-a[1],b[0]-a[0]),atan2(c[1]-b[1],c[0]-b[0])))>.012)q.push(b)}q.push(pts.at(-1));
  const kap=(G,b,u,v)=>{const n=max(1,ceil(abs(v-u)/.5));for(let k=0;k<n;k++){const A=lerp(u,v,k/n),B=lerp(u,v,(k+1)/n);G.tri([b[0],0,b[1]],[b[0]+cos(A)*h,0,b[1]+sin(A)*h],[b[0]+cos(B)*h,0,b[1]+sin(B)*h],UP)}},L=q.length-1;
  q.forEach((b,i)=>{const G=kom(sl,b[0],b[1],220),sm=i&&atan2(b[1]-q[i-1][1],b[0]-q[i-1][0]);if(i){const a=q[i-1],d=dist(a,b)||1,x=-(b[1]-a[1])/d*h,y=(b[0]-a[0])/d*h;G.quad([a[0]+x,0,a[1]+y],[b[0]+x,0,b[1]+y],[b[0]-x,0,b[1]-y],[a[0]-x,0,a[1]-y],UP)}
    if(i&&i<L){const c=q[i+1],t=turn(sm,atan2(c[1]-b[1],c[0]-b[0])),e=sm-Math.sign(t)*PI/2;kap(G,b,e,e+t)}else if(kraj){const c=q[1]||b,e=i?sm:atan2(c[1]-b[1],c[0]-b[0])+PI;kap(G,b,e-PI/2,e+PI/2)}})}
function ploha(G,pts,y,n=UP,uv,c){const v=pts.map(p=>new THREE.Vector2(p[0],p[1]));for(const t of THREE.ShapeUtils.triangulateShape(v,[])){const[a,b,d]=t.map(i=>pts[i]);G.tri([a[0],y,a[1]],[b[0],y,b[1]],[d[0],y,d[1]],n,...(uv?[a,b,d].map(p=>[p[0]*uv,p[1]*uv]):[0,0,0]),c)}}
for(const[k,p]of green)ploha(kom(['zel','teren','pijesak'][k]||'zel',p[0][0],p[0][1],220),p,0);
for(const w of water){if(w.n.startsWith('Pan'))traka('pijesak',[...w.pts,w.pts[0]],17);traka('obala',[...w.pts,w.pts[0]],2.6);ploha(kom('voda',w.pts[0][0],w.pts[0][1],220),w.pts,0)}
for(const r of river){traka('obala',r,13);traka('rijeka',r,9.6)}MT.rijeka=vodaMat('#4f6f62');
for(const p of paths)traka('staze',p,2);
for(const o of blds)traka('betL',[...o.pts,o.pts[0]],4.4);
if(AER){traka('betL',roads[0].pts,AW*2+7);traka('asf',roads[0].pts,AW*2)}else for(const o of roads){if(o.w<10){traka(o.w===7?'staze':'asf2',o.pts,o.w);if(o.w!==7)traka('asf',o.pts,o.w);continue}
  if(TE&&!o.pts.some(p=>blizu(p[0],p[1],170))){traka('trot',o.pts,o.w+4.6);traka('asf',o.pts,o.w);continue} // daleke ulice bez ivičnjaka i linija
  traka('trot',o.pts,o.w+4.6);traka('ivica',o.pts,o.w+.5);traka('asf2',o.pts,o.w);traka('bijela',o.pts,o.w-1);traka('asf',o.pts,o.w-1.3)}
if(!TE){const G=kom('baza',0,0,1e6),x=CX,y=CY;for(let k=0;k<32;k++){const a=k/16*PI,b=(k+1)/16*PI;G.tri([x,0,y],[x+cos(a)*(RAD+250),0,y+sin(a)*(RAD+250)],[x+cos(b)*(RAD+250),0,y+sin(b)*(RAD+250)],UP)}}
const RED={asf:1,bijela:2,asf2:3,ivica:4,trot:5,staze:6,rijeka:7.5,voda:7,obala:8,pijesak:9,betL:10,zel:11,teren:11,baza:20};

// oznake na asfaltu
const oznaka=(G,x,y,a,l,w)=>{const c=cos(a),s=sin(a),P=(u,v)=>[x+u*c-v*s,0,y+u*s+v*c];G.quad(P(-l/2,-w/2),P(l/2,-w/2),P(l/2,w/2),P(-l/2,w/2),UP)};
for(const[w,x,n,p]of MAPA.roads){if(AER||POL||x||w<10||!linBlizu(p))continue;for(let i=0,ost=0;i<p.length-1;i++){const A=p[i],B=p[i+1],d=dist(A,B),a=atan2(B[1]-A[1],B[0]-A[0]);let t=ost;for(;t<d;t+=7){const X=A[0]+(B[0]-A[0])*t/d,Y=A[1]+(B[1]-A[1])*t/d;
  if(cell(surf,X,Y).every(s=>s.n===n||dist([X,Y],near(X,Y,s.a,s.b))>s.w+1))oznaka(kom('ozn',X,Y,220),X,Y,a,3,.16)}ost=t-d}}
if(!AER&&!POL)for(let s=60;s<LEN-30;s+=30){const k=abs(turn(at(s-8).a,at(s+8).a)),p=at(s);
  if(s%210===60&&k<.05){const l=rub(s,-1)-.9,r=rub(s,1)-.9;for(let o=-l;o<=r;o+=1.1){const q=at(s,o);oznaka(kom('ozn',q.x,q.y,220),q.x,q.y,q.a,3.4,.55)}}
  else{const G=kom('ozn',p.x,p.y,220),c=cos(p.a),z=sin(p.a),P=(u,v)=>[p.x+u*c-v*z,0,p.y+u*z+v*c];for(const e of[-1,1])G.quad(P(1.6,0),P(.7,0),P(-.9,1.15*e),P(0,1.15*e),UP)}}
if(!POL){const S=at(0),l=round(rub(0,-1)/.8),r=round(rub(0,1)/.8),c=cos(S.a),s=sin(S.a);for(let a=0;a<4;a++)for(let b=-l;b<r;b++){const u=a*.8,v=b*.8,x=S.x+u*c-v*s,y=S.y+u*s+v*c;oznaka(kom((a+b)&1?'oznC':'ozn',S.x,S.y,220),x,y,S.a,.8,.8)}}
MT.ozn=std({color:'#e6e4dc',roughness:.7,map:kT(tBet),depthWrite:false});MT.oznC=std({color:'#17181b',roughness:.7,depthWrite:false});RED.ozn=RED.oznC=30;

// zakrpe i šahtovi
if(!AER)for(let s=20;s<LEN-10;s+=13+rnd()*22){const p=at(s,J(9)),G=kom('zakrpa',p.x,p.y,220);if(uAsf(p.x,p.y)>-2.2)continue;if(rnd()<.6)oznaka(G,p.x,p.y,p.a+J(.05),1.6+rnd()*5,1+rnd()*1.6);else{const H=kom('saht',p.x,p.y,220);for(let k=0;k<16;k++){const a=k/8*PI,b=(k+1)/8*PI;H.tri([p.x,0,p.y],[p.x+cos(a)*.36,0,p.y+sin(a)*.36],[p.x+cos(b)*.36,0,p.y+sin(b)*.36],UP)}}}
MT.zakrpa=tloMat(TASF,4,{color:'#a9a6a2',stencilWrite:false,roughness:.95},nAsf);MT.saht=std({color:'#3b3b3c',roughness:.55,metalness:.5,depthWrite:false});RED.zakrpa=29;RED.saht=31;
// izdignut trotoar s ivičnjakom, samo na vanjskom rubu asfalta i blizu staze
const IV=.13;if(!AER&&!POL)for(const o of roads){if(o.w<10)continue;for(let i=0;i<o.pts.length-1;i++){const a=o.pts[i],b=o.pts[i+1],d=dist(a,b);if(d<.05||!blizu(a[0],a[1],150))continue;const n=ceil(d/3),ux=(b[0]-a[0])/d,uy=(b[1]-a[1])/d;
  for(const z of[-1,1])for(let k=0;k<n;k++){const nx=-uy*z,ny=ux*z,P=(t,q)=>[a[0]+ux*d*t+nx*(o.w/2+q),a[1]+uy*d*t+ny*(o.w/2+q)],m=P((k+.5)/n,0);if(uAsf(...m)<-.05)continue;let W=0;for(let t=.4;t<=2.3;t+=.38){const q=P((k+.5)/n,t+.3);if(uAsf(...q)<t+.1||uZgradi(...q))break;W=t}if(!W)continue;
    const t0=k/n,t1=(k+1)/n,V=(t,q,y)=>{const p=P(t,q);return[p[0],y,p[1]]},I=kom('ivicnjak',a[0],a[1],220);I.quad(V(t0,0,0),V(t1,0,0),V(t1,.03,IV),V(t0,.03,IV),[-nx,.2,-ny]);I.quad(V(t0,.03,IV),V(t1,.03,IV),V(t1,.24,IV),V(t0,.24,IV),UP);
    if(W>.3)kom('plocnik',a[0],a[1],220).quad(V(t0,.24,IV),V(t1,.24,IV),V(t1,W,IV),V(t0,W,IV),UP)}}}
MT.ivicnjak=tloMat(kT(tBet),2,{color:'#d3cfc5',stencilWrite:false,depthWrite:true});MT.plocnik=tloMat(kT(tPloc),3,{color:'#c4c0b8',stencilWrite:false,depthWrite:true},nPloc);

/* ---------- zgrade ---------- */
const boja=(h,k=1)=>{const c=new THREE.Color(h);return[c.r*k,c.g*k,c.b*k]};
const VZ=190;let brProz=0;
function zid(G,a,b,y0,y1,c,fl,ou,ov,H=y1-y0){const d=dist(a,b);if(d<.05)return;const n=[(b[1]-a[1])/d,0,-(b[0]-a[0])/d],bay=d<2?0:max(1,round(d/3.1));
  const u0=ou/FB,u1=bay?u0+bay/FB:u0+.012,v0=ov/FB,v1=v0+fl/FB;G.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],n,[u1,v0],[u0,v0],[u0,v1],[u1,v1],c.map(v=>v*.72),c)}
const blok=(G,x,y,z0,z1,w,l,a,c,uv=.3)=>{const C=cos(a),S=sin(a),P=(u,v)=>[x+u*C-v*S,y+u*S+v*C],q=[P(-w/2,-l/2),P(w/2,-l/2),P(w/2,l/2),P(-w/2,l/2)];
  q.forEach((A,i)=>{const B=q[(i+1)%4],d=dist(A,B),n=[(B[1]-A[1])/d,0,-(B[0]-A[0])/d];G.quad([A[0],z0,A[1]],[B[0],z0,B[1]],[B[0],z1,B[1]],[A[0],z1,A[1]],n,[0,0],[d*uv,0],[d*uv,(z1-z0)*uv],[0,(z1-z0)*uv],c)});ploha(G,q,z1,UP,uv,c)};
// na strmini se niz padinu vide i donji spratovi, a ispod njih temelj
const temelj=(G,a,b,t,F,c,ou,ov)=>{const d=dist(a,b);if(d<.05)return;const e=max(0,ceil((t-1.5)/3));if(e)zid(F,a,b,-3*e,0,c,e,ou,ov);if(t>3*e)G.quad([a[0],-t,a[1]],[b[0],-t,b[1]],[b[0],.02-3*e,b[1]],[a[0],.02-3*e,a[1]],[(b[1]-a[1])/d,0,-(b[0]-a[0])/d],[0,0],[d*.3,0],[d*.3,t*.3],[0,t*.3],[.5,.49,.46])};
const norm=(a,b,c)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=(hypot(...n)||1)*(n[1]<0?-1:1);return n.map(q=>q/l)};
// kosa ravan krova: a-b je streha, d-c gore
function krovP(G,a,b,c,d,col){const n=norm(a,b,c),L=hypot(b[0]-a[0],b[2]-a[2])||1,ux=(b[0]-a[0])/L,uz=(b[2]-a[2])/L,U=p=>{const x=p[0]-a[0],z=p[2]-a[2],u=x*ux+z*uz,w=hypot(x-u*ux,z-u*uz,p[1]-a[1]);return[u/3,w/3]};G.tri(a,b,c,n,U(a),U(b),U(c),col);if(d)G.tri(a,c,d,n,U(a),U(c),U(d),col)}
for(const o of blds0){if(!o.dal)continue;const F=kom('fas',o.x,o.y,500),K=kom('krov',o.x,o.y,500),Z=kom('beton',o.x,o.y,500),D=[F,K,Z].map(g=>[g,g.p.length]),c=boja(o.wall),rc=boja(o.roof),n=o.pts.length,fl=max(1,round(o.h/3)),ou=rnd()*8|0,ov=rnd()*8|0,h=o.h;
  o.pts.forEach((a,i)=>{const b=o.pts[(i+1)%n];zid(F,a,b,0,h,c,fl,ou,ov);temelj(Z,a,b,o.tem,F,c,ou,ov)});
  if(o.r){const[r1,r2]=o.r,T=h+o.rh,q=p=>[p[0],h-.1,p[1]],w=p=>[p[0],T,p[1]],O=o.pts;krovP(K,q(O[0]),q(O[1]),w(r2),w(r1),rc);krovP(K,q(O[2]),q(O[3]),w(r1),w(r2),rc);krovP(K,q(O[3]),q(O[0]),w(r1),0,o.gable?c:rc);krovP(K,q(O[1]),q(O[2]),w(r2),0,o.gable?c:rc)}else ploha(Z,o.pts,h,UP,.18,rc);
  for(const[g,k]of D)for(let i=k+1;i<g.p.length;i+=3)g.p[i]+=o.z}
for(const o of blds){const F=kom('fas',o.x,o.y,VZ),K=kom('krov',o.x,o.y,VZ),Z=kom('beton',o.x,o.y,VZ),c=boja(o.wall),rc=boja(o.roof),fl=max(1,round(o.h/3)),ou=rnd()*8|0,ov=rnd()*8|0,n=o.pts.length,DG=TE&&[F,K,Z,kom('radnje',o.x,o.y,VZ)].map(g=>[g,g.p.length]);
  const ravan=!o.r&&!o.kos,rad=o.h>=9&&!o.mos&&!o.church&&!o.kup&&rnd()<.62&&o.A>120,y0=rad?3.5:0,top=ravan?o.h+.7:o.h;
  o.pts.forEach((a,i)=>{const b=o.pts[(i+1)%n],d=dist(a,b);if(TE)temelj(Z,a,b,o.tem,F,c,ou,ov);if(rad&&d>.05){const q=max(1,round(d/4.2)),u=(rnd()*8|0)/8,nn=[(b[1]-a[1])/d,0,-(b[0]-a[0])/d];kom('radnje',o.x,o.y,VZ).quad([a[0],0,a[1]],[b[0],0,b[1]],[b[0],3.5,b[1]],[a[0],3.5,a[1]],nn,[u+(d<2.4?.004:q/8),0],[u,0],[u,1],[u+(d<2.4?.004:q/8),1],[.8,.8,.8],[1,1,1])}
    zid(F,a,b,y0,o.h,c,rad?max(1,fl-1):fl,ou,ov);
    if(d>=2.6&&blizu(o.x,o.y,110)&&!o.mos&&!o.church){const N=max(1,round(d/3.1)),bw=d/N,nx=(b[1]-a[1])/d,ny=-(b[0]-a[0])/d,ug=atan2(b[1]-a[1],b[0]-a[0]),F0=rad?max(1,fl-1):fl,H=(o.h-y0)/F0,oc=(n%3)?c.map(v=>v*.93):boja('#b98a68');for(let k=0;k<N;k++)if((ou+k)%4===2){const t=1-(k+.5)/N,x=lerp(a[0],b[0],t),y=lerp(a[1],b[1],t);for(let f=rad?0:1;f<F0;f++){const z=y0+f*H+.06*H,w=bw*.86,B=(e,s,w,l,z0,z1,c)=>blok(Z,x+nx*e+cos(ug)*s,y+ny*e+sin(ug)*s,z0,z1,w,l,ug,c);B(.55,0,w,1.1,z,z+.13,oc);B(1.06,0,w,.07,z+.13,z+1,oc);for(const s of[-1,1])B(.55,s*(w/2-.035),.07,1.1,z+.13,z+1,oc)}}}
    if(ravan&&d>.05){const nn=[(b[1]-a[1])/d,0,-(b[0]-a[0])/d],q=c.map(v=>v*.9);for(const s of[1,-1]){const e=s>0?0:.02;Z.quad([a[0]-nn[0]*e,o.h,a[1]-nn[2]*e],[b[0]-nn[0]*e,o.h,b[1]-nn[2]*e],[b[0]-nn[0]*e,top,b[1]-nn[2]*e],[a[0]-nn[0]*e,top,a[1]-nn[2]*e],nn.map(v=>v*s),[0,0],[d*.3,0],[d*.3,.2],[0,.2],q)}}
    // sjena uz zid na tlu
    if(d>.3){const nn=[(b[1]-a[1])/d,-(b[0]-a[0])/d],w=2.2;kom('ao',o.x,o.y,220).quad([a[0],.15,a[1]],[b[0],.15,b[1]],[b[0]+nn[0]*w,.15,b[1]+nn[1]*w],[a[0]+nn[0]*w,.15,a[1]+nn[1]*w],UP,0,0,0,0,[.42,.42,.42],[1,1,1])}});
  if(o.r){const h=o.h,e=.5,cx=o.x,cy=o.y,O=o.pts.map((p,i)=>{const P=o.pts[(i+3)%4],N=o.pts[(i+1)%4],d1=dist(p,P)||1,d2=dist(p,N)||1;return[p[0]+(p[0]-P[0])/d1*e+(p[0]-N[0])/d2*e,p[1]+(p[1]-P[1])/d1*e+(p[1]-N[1])/d2*e]});let[r1,r2]=o.r;const T=h+o.rh,y=h-.12;
    if(o.gable){for(const[a,b,r]of[[o.pts[3],o.pts[0],r1],[o.pts[1],o.pts[2],r2]]){const d=dist(a,b)||1;Z.tri([a[0],h,a[1]],[b[0],h,b[1]],[r[0],T-.05,r[1]],[(b[1]-a[1])/d,0,-(b[0]-a[0])/d],[0,0],[d*.3,0],[d*.15,.5],c)}const d=dist(r1,r2)||1,x=(r2[0]-r1[0])/d*e,z=(r2[1]-r1[1])/d*e;r1=[r1[0]-x,r1[1]-z];r2=[r2[0]+x,r2[1]+z]}
    const q=p=>[p[0],y,p[1]],w=p=>[p[0],T,p[1]];krovP(K,q(O[0]),q(O[1]),w(r2),w(r1),rc);krovP(K,q(O[2]),q(O[3]),w(r1),w(r2),rc);if(!o.gable){krovP(K,q(O[3]),q(O[0]),w(r1),0,rc);krovP(K,q(O[1]),q(O[2]),w(r2),0,rc)}
    ploha(Z,O,y-.02,[0,-1,0],.3,[.5,.47,.42]);if(rnd()<.7){const t=.25+rnd()*.5;blok(Z,lerp(r1[0],r2[0],t)+J(1),lerp(r1[1],r2[1],t)+J(1),h,T+.9,.6,.6,o.th,boja('#a5654d'))}}
  else if(o.kos&&inside(o.x,o.y,o.pts)){const h=o.h,T=h+min(2.6,sqrt(o.A)*.17),I=o.pts.map(p=>[lerp(o.x,p[0],.18),lerp(o.y,p[1],.18)]),O=o.pts.map(p=>{const d=hypot(p[0]-o.x,p[1]-o.y)||1;return[p[0]+(p[0]-o.x)/d*.5,p[1]+(p[1]-o.y)/d*.5]});
    O.forEach((a,i)=>{const j=(i+1)%n;krovP(K,[a[0],h-.1,a[1]],[O[j][0],h-.1,O[j][1]],[I[j][0],T,I[j][1]],[I[i][0],T,I[i][1]],rc)});ploha(K,I,T,UP,.33,rc)}
  else ploha(Z,o.pts,o.h+.02,UP,.18,rc);
  for(const[x,y]of o.ac)blok(Z,x,y,o.h,o.h+1.1+rnd(),1.3+rnd()*1.6,1.3+rnd(),o.th,[.62,.63,.64]);
  const KR=(x,y,z0,z1,r0,r1,cc,sg=16)=>{const G=Z;for(let k=0;k<sg;k++){const a=k/sg*2*PI,b=(k+1)/sg*2*PI,m=(a+b)/2,P=(t,r,z)=>[x+cos(t)*r,z,y+sin(t)*r];G.quad(P(a,r0,z0),P(b,r0,z0),P(b,r1,z1),P(a,r1,z1),[cos(m),.01,sin(m)],[0,0],[.1,0],[.1,1],[0,1],cc)}};
  if(o.mos){const q=min(o.b[2]-o.b[0],o.b[3]-o.b[1])*.3,ol=[.42,.5,.52],z=o.h+(o.rh||0)*.5;KR(o.x,o.y,o.h,z+1,q,q,c);for(let k=0;k<7;k++){const a=k/14*PI,b=(k+1)/14*PI;KR(o.x,o.y,z+1+sin(a)*q,z+1+sin(b)*q,cos(a)*q,cos(b)*q,ol,20)}
    const b=o.pts[0],mx=b[0]+(o.x-b[0])*-.12,my=b[1]+(o.y-b[1])*-.12,B=[.86,.85,.8];KR(mx,my,0,4,1.35,1.2,B);KR(mx,my,4,22,1.05,.95,B);KR(mx,my,21.2,22,1,1.7,B);KR(mx,my,22,23,1.7,1.7,B);KR(mx,my,22,29,.8,.8,B);KR(mx,my,29,36.5,1.05,.02,ol)}
  if(o.church){const T=o.h+13,rc=boja(o.church);blok(F,o.x,o.y,0,T,5,5,o.th,c,.0001);if(o.church==='#4f8a78'){let p=[2.6,T];for(const[r,z]of[[3.1,T+1.4],[2.7,T+3],[1.3,T+4.6],[.4,T+6],[.05,T+8.6]]){KR(o.x,o.y,p[1],z,p[0],r,rc,14);p=[r,z]}}else KR(o.x,o.y,T,T+8,3.7,.03,rc,4);blok(Z,o.x,o.y,T+7,T+10.4,.14,.14,0,[.7,.52,.16]);blok(Z,o.x,o.y,T+9.2,T+9.35,1.1,.14,0,[.7,.52,.16])}
  if(TE)for(const[g,k]of DG)for(let i=k+1;i<g.p.length;i+=3)g.p[i]+=o.z}
Object.assign(MT,{fas:std({map:fMap,emissiveMap:fEm,emissive:'#fff',emissiveIntensity:0,roughnessMap:fRo,roughness:1,vertexColors:true}),radnje:std({map:pMap,emissiveMap:pEm,emissive:'#fff',emissiveIntensity:0,roughness:.45,vertexColors:true}),
  krov:std({map:kT(tCrij),normalMap:nCrij,vertexColors:true,roughness:.85}),beton:std({map:kT(tBet),vertexColors:true}),
  ao:new THREE.MeshBasicMaterial({vertexColors:true,blending:THREE.MultiplyBlending,toneMapped:false,fog:false,depthWrite:false})});RED.ao=40;
for(let{sl,g}of komadi.values()){if(!g.p.length)continue;if(TE)if(RED[sl])g=poTerenu(g);else if(sl==='ivicnjak'||sl==='plocnik')for(let i=0;i<g.p.length;i+=3)g.p[i+1]+=H(g.p[i],g.p[i+2]);const m=new THREE.Mesh(g.geo(),MT[sl]);m.matrixAutoUpdate=false;const tlo=RED[sl];m.receiveShadow=sl!=='ao';m.castShadow=!tlo&&sl!=='ivicnjak'&&sl!=='plocnik';if(tlo)m.renderOrder=tlo;sc.add(m)}komadi.clear();
// trava i polja: cijela mreža terena. Prvo se upiše samo dubina, da se cesta iza brda ne vidi kroz brdo
const brdaM=std({vertexColors:true,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc});
if(TE){const{x0,y0,s,nx,ny,h}=TE,DUB=new THREE.MeshBasicMaterial({colorWrite:false,polygonOffset:true,polygonOffsetFactor:1.5,polygonOffsetUnits:8}),KC=38;
  for(let J=0;J<ny-1;J+=KC)for(let I=0;I<nx-1;I+=KC){const w=min(KC,nx-1-I),v=min(KC,ny-1-J),p=[],n=[],ix=[];for(let j=0;j<=v;j++)for(let i=0;i<=w;i++){const k=(J+j)*nx+I+i;p.push(x0+(I+i)*s,h[k]-vis0,y0+(J+j)*s);n.push(NV[k*3],NV[k*3+1],NV[k*3+2]);if(i<w&&j<v){const a=j*(w+1)+i,b=a+1,c=a+w+1;ix.push(a,c,b,b,c,c+1)}}
    const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);const a=new THREE.Mesh(g,DUB),b=new THREE.Mesh(g,MT.baza);a.renderOrder=.5;b.renderOrder=RED.baza;b.receiveShadow=true;a.matrixAutoUpdate=b.matrixAutoUpdate=false;sc.add(a,b)}
  // daleka brda, stvarna, u grubljoj mreži oko grada
  const f=TE.f,N=f.n,X1=x0+(nx-1)*s,Y1=y0+(ny-1)*s,p=[],c=[],ix=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=f.o+i*f.s,y=f.o+j*f.s,m=vn(x/700+40,y/700+40,999,5),k=.75+.5*rnd();p.push(x,f.h[j*N+i]-vis0-3,y);c.push(...(m>.42?[.045,.085,.035]:[.13,.17,.06]).map(v=>v*k));
    if(i<N-1&&j<N-1&&!(x>=x0&&x+f.s<=X1&&y>=y0&&y+f.s<=Y1)){const a=j*N+i,b=a+1,d=a+N;ix.push(a,d,b,b,d,d+1)}}
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();const m=new THREE.Mesh(g,brdaM);m.renderOrder=50;sc.add(m)}

/* ---------- drveće ---------- */
const kruna=(()=>{const N=256,[a,x]=plat(N),[b,y]=plat(N);x.fillStyle='#3f5f28';x.fillRect(0,0,N,N);y.fillStyle='#000';y.fillRect(0,0,N,N);
  for(let i=0;i<210;i++){const r=sqrt(rnd())*92,t=rnd()*7,X=128+cos(t)*r,Y=128+sin(t)*r,w=t+J(1.6),k=.55+rnd()*.75;for(const[z,c]of[[x,`rgb(${84*k|0},${118*k|0},${46*k|0})`],[y,'#fff']]){z.fillStyle=c;z.beginPath();z.ellipse(X,Y,15,6.5,w,0,7);z.fill()}}
  // donja desna kocka je kora
  x.fillStyle='#5a4a3a';x.fillRect(224,0,32,32);for(let i=0;i<40;i++){x.fillStyle=rnd()<.5?'#3d3127':'#786553';x.fillRect(224+rnd()*32,0,1.5,32)}y.fillStyle='#fff';y.fillRect(224,0,32,32);return new THREE.MeshStandardMaterial({map:kT(a),alphaMap:kT(b,0),alphaTest:.4,side:THREE.DoubleSide,roughness:.85})})();
kruna.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))};
const drvoG=k=>{const G=new Geo,Q=touch?46:74,vis=[1.25,1.5,1.1][k],sir=[1,.82,1.1][k];
  for(let i=0;i<7;i++){const a=i/7*2*PI,b=(i+1)/7*2*PI,m=(a+b)/2,u=.89,v=.9,P=(t,r,y)=>[cos(t)*r,y,sin(t)*r];G.quad(P(a,.09,0),P(b,.09,0),P(b,.05,1.5),P(a,.05,1.5),[cos(m),0,sin(m)],[u,v],[u+.09,v],[u+.09,v+.08],[u,v+.08],[.6,.6,.6])}
  for(let i=0;i<Q;i++){const z=rnd()*2-1,t=rnd()*2*PI,q=sqrt(1-z*z),r=.52+.42*rnd(),n=[q*cos(t),z,q*sin(t)],C=[n[0]*r*sir,1.05+vis*.72+z*r*vis*.72,n[2]*r*sir],s=.36+rnd()*.2,a=new THREE.Vector3(J(1),J(1),J(1)).normalize(),b=new THREE.Vector3(...n).add(new THREE.Vector3(J(1.2),J(1.2),J(1.2))).normalize(),u=a.cross(b).normalize(),w=b.clone().cross(u),P=(e,f)=>[C[0]+(u.x*e+w.x*f)*s,C[1]+(u.y*e+w.y*f)*s,C[2]+(u.z*e+w.z*f)*s],nn=[n[0]*.8,n[1]*.8+.35,n[2]*.8],l=hypot(...nn),d=(.5+.5*(z*.5+.5))*(.55+.5*r)*1.15,S=G.p.length;
    const N=nn.map(v=>v/l);for(const T of[[[-1,-1],[1,-1],[1,1]],[[-1,-1],[1,1],[-1,1]]])for(const[e,f]of T){G.p.push(...P(e,f));G.n.push(...N);G.u.push(.44+e*.43,.44+f*.43);G.c.push(d,d,d)}}return G.geo()};
kruna.vertexColors=true;
const cist=(x,y,d=6)=>!S.bil.some(b=>hypot(b.x-x,b.y-y)<d);const DR=[];{const ok=(x,y,m=1.6)=>uAsf(x,y)>m&&cist(x,y)&&!uZgradi(x,y,2)&&!uVodi(x,y,2);
  for(const[x,y,r]of MAPA.trees)if(blizu(x,y)&&uAsf(x,y)>1.2&&cist(x,y))DR.push([x,y,r*1.05]);
  for(const[k,p]of green)if(!k){const b=box(p),n=min(90,area(p)**2>0?abs(area(p))/170:0);for(let i=0;i<n;i++){const x=lerp(b[0],b[2],rnd()),y=lerp(b[1],b[3],rnd());if(inside(x,y,p)&&ok(x,y))DR.push([x,y,2.4+rnd()*2.4])}}
  if(!AER)for(let i=0;i<1500;i++){const p=at(rnd()*LEN,(rnd()<.5?-1:1)*(9+rnd()*34));if(ok(p.x,p.y,2.9))DR.push([p.x,p.y,.5+rnd()*.55,1])}
  if(AER)for(let i=0;i<1500;i++){const y=(rnd()<.5?-1:1)*(100+rnd()**2*420);DR.push([lerp(-500,AL+700,rnd()),y,2.6+rnd()*2.8])}
  if(!AER)for(let i=0;i<4200;i++){const x=lerp(RB[0]-320,RB[2]+320,rnd()),y=lerp(RB[1]-320,RB[3]+320,rnd());if(vn(x/45+60,y/45+60,999,2)>.46&&blizu(x,y,300)&&ok(x,y,3.4))DR.push([x,y,1.7+rnd()*2.2])}
  const G=[0,1,2].map(drvoG),K=new Map;for(const d of DR){const v=rnd()*3|0,k=v+'|'+floor(d[0]/200)+'|'+floor(d[1]/200);(K.get(k)||K.set(k,[]).get(k)).push(d)}
  const m=new THREE.Matrix4,q=new THREE.Quaternion,e=new THREE.Euler,c=new THREE.Color;for(const[k,L]of K){const I=new THREE.InstancedMesh(G[+k[0]],kruna,L.length);L.forEach(([x,y,r,gr],i)=>{r*=.92;m.compose(new THREE.Vector3(x,H(x,y)-(gr?1.15*r:.05),y),q.setFromEuler(e.set(0,rnd()*7,0)),new THREE.Vector3(r,r*(1.05+rnd()*.3),r));I.setMatrixAt(i,m);I.setColorAt(i,c.setHSL(.17+rnd()*.1,.2+rnd()*.35,.6+rnd()*.28))});I.castShadow=I.receiveShadow=true;I.computeBoundingSphere();sc.add(I)}}

/* ---------- ulična rasvjeta ---------- */
const lampe=[];if(AER)for(let x=-60;x<AL+200;x+=75)lampe.push({x,y:-AW-5,a:PI/2});else for(let s=10,i=0;s<LEN;s+=31,i++){const z=i&1?1:-1,o0=rub(s,z)+1.3;let p,o=o0;for(;o<o0+16;o+=.5){p=at(s,o*z);if(uAsf(p.x,p.y)>.8&&!uZgradi(p.x,p.y,.4)&&!uVodi(p.x,p.y,1))break}if(o>=o0+16)continue;lampe.push({x:p.x,y:p.y,a:p.a-z*PI/2})}
const MST=std({color:'#4a4f54',roughness:.5,metalness:.6}),MSV=new THREE.MeshStandardMaterial({color:'#e8e2d0',emissive:'#ffc27a',emissiveIntensity:0});
const halo=(()=>{const[c,x]=plat(128),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.25,'#8a8a8a');g.addColorStop(.6,'#262626');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,128,128);return kT(c)})();
const inst=(g,m,L,f,sj=1,nag=0)=>{const I=new THREE.InstancedMesh(g,m,L.length),o=new THREE.Object3D;L.forEach((l,i)=>{o.rotation.set(0,0,0);f(o,l);o.position.y+=H(l.x,l.y);if(nag&&TE)o.quaternion.premultiply(qNag(l.x,l.y));o.updateMatrix();I.setMatrixAt(i,o.matrix)});I.castShadow=!!sj;I.computeBoundingSphere();sc.add(I);return I};
const naLampu=(o,l)=>{o.position.set(l.x,0,l.y);o.rotation.y=-l.a};
inst(spoji([new THREE.CylinderGeometry(.06,.1,7.6,8).translate(0,3.8,0),new THREE.CylinderGeometry(.16,.18,.5,8).translate(0,.25,0),GB(2,.07,.07,1,7.55,0)]),MST,lampe,naLampu);
inst(GR3(.8,.1,.28,2,7.5,0),MSV,lampe,naLampu,0);
const bazen=inst(new THREE.PlaneGeometry(22,22).rotateX(-PI/2).translate(3,0,0),new THREE.MeshBasicMaterial({map:halo,color:'#4a2f14',blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),lampe,naLampu,0,1);bazen.renderOrder=41;
const sjajevi=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(lampe.flatMap(l=>[l.x+cos(l.a)*2,7.4+H(l.x,l.y),l.y+sin(l.a)*2]),3)),new THREE.PointsMaterial({map:halo,color:'#ffb76a',size:4,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:true}));sc.add(sjajevi);

const MA=noviMat();
const mrlja=new THREE.Mesh(new THREE.PlaneGeometry(5.4,2.9).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:(()=>{const[c,x]=plat(64);x.fillStyle='#fff';x.fillRect(0,0,64,64);x.filter='blur(6px)';x.fillStyle='#3a3a3a';x.fillRect(10,12,44,40);return kT(c)})(),blending:THREE.MultiplyBlending,toneMapped:false,fog:false,depthWrite:false}));

// parkirana auta uz trotoar
{const P=[];if(!AER)for(let s=30;s<LEN-20;s+=6.4){const z=rnd()<.5?1:-1;if(rnd()<.3)continue;const o=rub(s,z,13)+3.35,p=at(s,o*z);if(o>16||uAsf(p.x,p.y)<2.2||[-2.6,0,2.6].some(d=>{const x=p.x+cos(p.a)*d,y=p.y+sin(p.a)*d;return uAsf(x,y)<2.05||uZgradi(x,y,1.15)||uVodi(x,y,2)})||lampe.some(l=>hypot(l.x-p.x,l.y-p.y)<3.4)||S.bil.some(l=>hypot(l.x-p.x,l.y-p.y)<8)||S.kruzni&&hypot(S.kruzni.x-p.x,S.kruzni.y-p.y)<34||DR.some(d=>hypot(d[0]-p.x,d[1]-p.y)<(d[3]?3:2.4)))continue;P.push({x:p.x,y:p.y,a:p.a+(rnd()<.5?PI:0)+J(.05),l:1+J(.12),v:1+J(.1)})}
  const T=tocak(10),pl=MA.lak.clone();pl.color.set('#fff');MA.lakP=pl;const sp=MA.svj.clone(),cp=MA.crv.clone();sp.emissiveIntensity=cp.emissiveIntensity=0;const n=(o,l)=>{o.position.set(l.x,IV,l.y);o.rotation.y=-l.a;o.scale.set(RAZ*l.l,RAZ*l.v,RAZ*.98)};
  P.forEach(p=>p.o=pick([0,0,2,2,1,3]));for(let v=0;v<4;v++){const Q=P.filter(p=>p.o===v);if(!Q.length)continue;const O=OBL[v],L=karoserija(0,O);for(const k of['guma','felga'])L[k]=tocke(O).map(([x,z])=>T[k].clone().scale(OBLIK[O.o].t,OBLIK[O.o].t,1).translate(x,.295*OBLIK[O.o].t,z));
    for(const k in L){const I=inst(spoji(L[k]),k==='lak'?pl:k==='svj'?sp:k==='crv'?cp:MA[k],Q,n,k==='lak'||k==='staklo'||k==='guma',1);I.receiveShadow=true;if(k==='lak'){const c=new THREE.Color;Q.forEach((_,i)=>I.setColorAt(i,c.set(pick(['#c9cbcc','#1d2024','#6d7378','#7b1512','#1d3a63','#e8e6df','#2f4a38','#8b8f94','#c2a878']))))}}}
  if(P.length){const s=inst(new THREE.PlaneGeometry(5.2,2.9).rotateX(-PI/2),mrlja.material,P,n,0,1);s.renderOrder=42}}

/* ---------- natpisi, table za krivine, suncobrani ---------- */
const natpis=(t,w,h,bg,fg='#fff')=>{const[c,x]=plat(w,h);x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font=`800 ${h*.68}px system-ui,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,w/2,h*.54,w*.92);return kT(c)};
// luk preko ceste
function luk(s,t,bg){const p=at(s),l=AER?AW+1:rub(s,-1)+1,r=AER?AW+1:rub(s,1)+1,g=new THREE.Group,w=l+r,m=(r-l)/2;for(const o of[-l,r]){const q=new THREE.Mesh(new THREE.CylinderGeometry(.16,.2,7.4,10),MST);q.position.set(0,3.7,o);q.castShadow=true;g.add(q)}
  const M=[MST,MST,MST,MST,MST,MST].slice(),T=new THREE.MeshStandardMaterial({map:natpis(t,1024,round(1024*1.5/w),bg),roughness:.6});M[1]=T;const b=new THREE.Mesh(new THREE.BoxGeometry(.2,1.5,w),M);b.position.set(0,6.6,m);b.castShadow=true;g.add(b);g.position.set(p.x,H(p.x,p.y),p.y);g.rotation.y=-p.a;sc.add(g)}
if(!POL)luk(0,AER?'START':'VOŽNJA   START   VOŽNJA','#14507a');
if(!AER){const T=[];for(let s=10;s<LEN;s+=5){const k=turn(at(s-9).a,at(s+9).a);if(abs(k)<.34)continue;const z=-Math.sign(k),o0=rub(s,z,16)+1.1;let p,o=o0;for(;o<o0+5;o+=.5){p=at(s,o*z);if(uAsf(p.x,p.y)>.7&&!uZgradi(p.x,p.y,.5))break}if(o>=o0+5||S.kruzni&&hypot(S.kruzni.x-p.x,S.kruzni.y-p.y)<17||T.some(t=>hypot(t.x-p.x,t.y-p.y)<5)||lampe.some(t=>hypot(t.x-p.x,t.y-p.y)<1.2))continue;T.push({x:p.x,y:p.y,a:p.a-k*.35,z:k>0?1:-1})}
  const[c,x]=plat(128,64);x.fillStyle='#f2f2ee';x.fillRect(0,0,128,64);x.fillStyle='#c4160f';for(let i=0;i<3;i++){const X=12+i*38;x.beginPath();x.moveTo(X,4);x.lineTo(X+17,4);x.lineTo(X+33,32);x.lineTo(X+17,60);x.lineTo(X,60);x.lineTo(X+16,32);x.fill()}
  const m=new THREE.MeshStandardMaterial({map:kT(c),roughness:.4,side:THREE.DoubleSide,emissive:'#fff',emissiveMap:kT(c),emissiveIntensity:.06});
  for(const z of[1,-1]){const L=T.filter(t=>t.z===z);if(!L.length)continue;const g=new THREE.PlaneGeometry(1.5,.75).translate(0,1.25,0);if(z<0)for(let i=0,u=g.attributes.uv;i<4;i++)u.setX(i,1-u.getX(i));inst(g,m,L,(o,l)=>{o.position.set(l.x,0,l.y);o.rotation.y=atan2(-cos(l.a),-sin(l.a))})}
  if(T.length)inst(spoji([GB(.06,1.6,.06,0,.8,0)]),MST,T,(o,l)=>{o.position.set(l.x+cos(l.a)*.06,0,l.y+sin(l.a)*.06);o.rotation.y=-l.a});
  // suncobrani i ležaljke na plaži Panonskih jezera
  const U=[];for(const w of water)if(w.n.startsWith('Pan')){const sg=area(w.pts)<0?-1:1;let ost=6;w.pts.forEach((a,i)=>{const b=w.pts[(i+1)%w.pts.length],d=dist(a,b)||1,ux=(b[0]-a[0])/d,uy=(b[1]-a[1])/d;let t=ost;for(;t<d;t+=7)for(const e of[4.2,8]){const x=a[0]+ux*t+uy*e*sg,y=a[1]+uy*t-ux*e*sg;if(uAsf(x,y)>3.4&&!uZgradi(x,y,1.5)&&!uVodi(x,y,2)&&rnd()<.8)U.push({x:x+J(1),y:y+J(1),a:rnd()*7})}ost=t-d})}
  if(U.length){const n=(o,l)=>{o.position.set(l.x,0,l.y);o.rotation.y=l.a};inst(new THREE.CylinderGeometry(.03,.03,2.3,6).translate(0,1.15,0),MA.met,U,n,0);const I=inst(new THREE.ConeGeometry(1.55,.55,10,1,true).translate(0,2.2,0),std({side:THREE.DoubleSide,roughness:.8}),U,n),k=new THREE.Color;U.forEach((_,i)=>I.setColorAt(i,k.set(['#c92a1c','#2470ae','#e0a81c','#f0ece0','#2f8a4a'][i%5])));
    inst(spoji([GB(1.9,.08,.62,.3,.32,1),GB(.7,.06,.62,-.75,.52,1).rotateZ(0),GB(1.9,.08,.62,.3,.32,-1),GB(.7,.06,.62,-.75,.52,-1)]),std({color:'#e9e6dc'}),U,n)}}

const auti=new Map,laki=[];let avionM;if(AER){const R4=(x,y,w,h,k='ozn')=>oznakaA(k,x+w/2,y+h/2,w,h);const GA={};function oznakaA(k,x,y,l,w){oznaka(GA[k]??=new Geo,x,y,0,l,w)}
  for(const y of[-AW+.9,AW-1.35])R4(-140,y,AL+460,.45);for(let x=40;x<AL-30;x+=36)R4(x,-.45,18,.9);for(const x of[-34,AL+16])for(let i=0;i<10;i++)R4(x,-14.4+i*3+(i>4?.6:0),20,1.5);
  for(let x=0;x<AL;x+=600)for(const y of[-9,5.5])for(let i=0;i<2;i++)R4(x+230,y+i*2.2,16,1.3);for(let a=0;a<3;a++)for(let b=0;b<20;b++)R4(AL+a*1.6,-16+b*1.6,1.6,1.6,(a+b)&1?'oznC':'ozn');
  for(let i=0;i<60;i++)oznakaA('guma',150+rnd()*(AL-300),J(16),30+rnd()*60,.35);
  MT.guma=std({color:'#39393b',roughness:.8,depthWrite:false});for(const k in GA){const m=new THREE.Mesh(GA[k].geo(),MT[k]);m.renderOrder=k==='guma'?29:30;m.receiveShadow=true;sc.add(m)}
  // platforme i rulna staza ispod trave
  const P=new Geo,kv=(x,y,w,h)=>P.quad([x,0,y],[x+w,0,y],[x+w,0,y+h],[x,0,y+h],UP);kv(-120,-37,AL+380,12);for(let i=0;i<4;i++){kv(150+i*900,-66,380,48);kv(200+i*900,-26,22,14);kv(440+i*900,-26,22,14)}
  const pm2=new THREE.Mesh(P.geo(),MT.betL);pm2.renderOrder=10.5;pm2.receiveShadow=true;sc.add(pm2);
  const[c,x]=plat(256);x.fillStyle='#5d7f94';x.fillRect(0,0,256,256);const gr=x.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#8fb0c2');gr.addColorStop(1,'#2b4252');x.fillStyle=gr;x.fillRect(0,0,256,256);x.fillStyle='#d5d8d8';for(let i=0;i<4;i++)x.fillRect(i*64,0,5,256);x.fillRect(0,0,256,9);x.fillRect(0,150,256,4);
  const sta=new THREE.MeshStandardMaterial({map:kT(c),roughness:.12,metalness:.3,emissive:'#ffdca8',emissiveMap:kT(c),emissiveIntensity:0,vertexColors:true});MT.sta=sta;
  const[d,y]=plat(256,64);for(let i=0;i<256;i++){y.fillStyle=`hsl(205 8% ${62+14*sin(i*.8)}%)`;y.fillRect(i,0,1,64)}const lim=std({map:kT(d),roughness:.5,metalness:.4});lim.map.repeat.set(12,1);
  const Zg=new Geo,Sg=new Geo,bij=[.82,.82,.8],si=[.5,.51,.52],M1=(g,m,X,Y,Z,s=1)=>{const q=new THREE.Mesh(g,m);q.position.set(X,Y,Z);q.castShadow=!!s;q.receiveShadow=true;sc.add(q);return q};
  for(let i=0;i<4;i++){const X=i*900;if(i%2===0){blok(Sg,X+260,-82,0,8,104,22,0,[1,1,1],.28);blok(Zg,X+260,-80,8,9.1,112,30,0,bij);blok(Zg,X+260,-84,9.1,11.6,60,14,0,si);for(let k=-5;k<=5;k++)blok(Zg,X+260+k*10,-67,0,8,.5,.5,0,bij);
      const s=M1(new THREE.PlaneGeometry(46,4.6),new THREE.MeshStandardMaterial({map:natpis('AERODROM TUZLA',1024,102,'#14507a'),emissive:'#fff',emissiveMap:natpis('AERODROM TUZLA',1024,102,'#14507a'),emissiveIntensity:.15}),X+260,11.6,-64.6);
      blok(Zg,X+350,-80,0,24,6.5,6.5,0,bij);M1(new THREE.CylinderGeometry(6.4,5,4.4,10),new THREE.MeshPhysicalMaterial({color:'#1d3440',roughness:.06}),X+350,26.2,-80);M1(new THREE.CylinderGeometry(6.8,6.8,.6,10),MST,X+350,28.7,-80);M1(new THREE.CylinderGeometry(5.6,5.6,.7,10),MST,X+350,23.9,-80);M1(new THREE.CylinderGeometry(.08,.12,7,6),MST,X+350,32,-80)}
    else for(const u of[200,250,300]){const h=M1(new THREE.CylinderGeometry(21,21,40,36).rotateX(PI/2),lim,X+u,0,-92);h.scale.y=.68;const f=new Geo;blok(f,X+u,-71.9,0,10,27,.3,0,[.36,.42,.47],.05);M1(f.geo(),MT.beton,0,0,0);for(let k=-2;k<=2;k++)blok(Zg,X+u+k*5.3,-71.7,0,10,.25,.3,0,[.2,.24,.28])}
    blok(Zg,X+447,64,0,7,34,18,0,boja('#cdbb93'));blok(Zg,X+532,66,0,6,24,16,0,boja('#a9b7bd'))}
  M1(Zg.geo(),MT.beton,0,0,0);M1(Sg.geo(),sta,0,0,0);
  // vjetrokaz
  for(const X of[70,1900]){M1(new THREE.CylinderGeometry(.09,.12,7,8),MST,X,3.5,27);for(let k=0;k<5;k++)M1(new THREE.CylinderGeometry(.55-k*.06,.61-k*.06,.8,12,1,true).rotateZ(PI/2+.12),std({color:k&1?'#f0eee8':'#e2571c',side:THREE.DoubleSide}),X+.5+k*.8,6.7-k*.1,27)}
  // rubna svjetla piste
  const E=[];for(let X=-120;X<=AL+300;X+=30)for(const Y of[-AW-1.2,AW+1.2])E.push({x:X,y:Y,a:0});MT.rub=new THREE.MeshStandardMaterial({color:'#dfe7ea',emissive:'#fff0c8',emissiveIntensity:0});inst(new THREE.CylinderGeometry(.1,.14,.34,8).translate(0,.17,0),MT.rub,E,naLampu,0);
  const pt=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(E.flatMap(e=>[e.x,.35,e.y]),3)),new THREE.PointsMaterial({map:halo,color:'#ffe2a0',size:1.6,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));MT.rubS=pt;sc.add(pt);
  // avion: nos gleda u +x, dužina 17 m prije uvećanja
  const okr2=(L,m=28)=>new THREE.LatheGeometry(L.map(p=>new THREE.Vector2(...p)),m).rotateZ(-PI/2),krilo=(L,d)=>{const S=new THREE.Shape;L.forEach((p,i)=>S[i?'lineTo':'moveTo'](p[0],-p[1]));return new THREE.ExtrudeGeometry(S,{depth:d,bevelEnabled:true,bevelSize:.04,bevelThickness:.05,bevelSegments:2}).rotateX(-PI/2)};
  const AG={b:spoji([okr2([[.001,-8.5],[.16,-8.3],[.62,-6.8],[.95,-5],[1.02,-3.5],[1.02,5],[.95,6.2],[.72,7.3],[.4,8],[.001,8.35]]).translate(0,1.95,0),krilo([[2.6,.8],[-.9,8.6],[-2,8.6],[-1.5,.8]],.14).translate(0,1.4,0),krilo([[2.6,-.8],[-1.5,-.8],[-2,-8.6],[-.9,-8.6]],.14).translate(0,1.4,0),krilo([[-6.3,.2],[-8,3.1],[-8.7,3.1],[-8.1,.2]],.08).translate(0,2.25,0),krilo([[-6.3,-.2],[-8.1,-.2],[-8.7,-3.1],[-8,-3.1]],.08).translate(0,2.25,0)]),
    s:spoji([...[-3,3].map(z=>okr2([[.3,-1.1],[.46,-.8],[.52,.2],[.5,.9],[.43,1.02]],20).translate(.7,1.02,z)),krilo([[-5.6,0],[-7.7,3.1],[-8.7,3.1],[-8.2,0]],.12).rotateX(PI/2).translate(0,2.55,-.06)]),
    t:spoji([...[-1,1].flatMap(z=>Array.from({length:22},(_,i)=>GB(.17,.24,.03,-4.6+i*.44,2.25,z*1.0))),...[-1,1].map(z=>GB(.62,.3,.05,6.75,2.38,z*.66).rotateY(0)),GB(.05,.32,1.1,7.36,2.32,0),...[-3,3].map(z=>new THREE.CircleGeometry(.42,18).rotateY(PI/2).translate(1.66,1.02,z)),...[[5.4,0],[-1,1.2],[-1,-1.2]].flatMap(([u,z])=>[new THREE.CylinderGeometry(.3,.3,.3,14).rotateX(PI/2).translate(u,.3,z),GB(.1,1,.1,u,.8,z)])])};
  const Mb=new THREE.MeshPhysicalMaterial({color:'#eceeee',roughness:.35,clearcoat:.6,clearcoatRoughness:.15,side:THREE.DoubleSide}),Mt=std({color:'#12171b',roughness:.25});
  avionM=(b,q)=>{const g=new THREE.Group,m=new THREE.MeshPhysicalMaterial({color:b,roughness:.35,clearcoat:.6,side:THREE.DoubleSide});for(const[k,z]of[['b',Mb],['s',m],['t',Mt]]){const o=new THREE.Mesh(AG[k],z);o.castShadow=o.receiveShadow=true;g.add(o)}g.scale.setScalar(q);sc.add(g);return g};
  for(let i=0;i<4;i++)for(const[u,b]of[[225,'#b3261a'],[285,'#1f5f94'],[400,'#d59a1a']]){const a=avionM(b,1.55);a.position.set(u+i*900,0,-47);a.rotation.y=-PI/2+(u===400?.25:0)}
  luk(AL,'CILJ','#9c2015')}
/* ---------- bilbordi i ostrvo kružnog toka ---------- */
let bilM=null;if(S.bil.length){const po=new Map;for(const b of S.bil){let bs=0,bd=1e9;if(!AER)for(let s=0;s<LEN;s+=4){const p=at(s),d=hypot(p.x-b.x,p.y-b.y);if(d<bd)bd=d,bs=s}const p=AER?{x:b.x,y:0,a:0}:at(bs),str=-(b.x-p.x)*sin(p.a)+(b.y-p.y)*cos(p.a)>0?1:-1;(po.get(b.bil)||po.set(b.bil,[]).get(b.bil)).push({x:b.x,y:b.y,a:p.a-str*.3})}
  bilM=[];const n=(o,l)=>{o.position.set(l.x,0,l.y);o.rotation.y=-l.a};for(const[r,L]of po){r.c._t&&(r.c._t.needsUpdate=true);const t=kT(r.c),m=new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:'#fff',roughness:.5});bilM.push(m);inst(new THREE.PlaneGeometry(8.4,3.23).rotateY(-PI/2).translate(-.16,4.6,0),m,L,n,0)}
  inst(spoji([GB(.26,3.5,8.7,0,4.6,0),GB(.24,3,.24,.05,1.5,-2.6),GB(.24,3,.24,.05,1.5,2.6)]),MST,[...po.values()].flat(),n)}
if(S.kruzni&&blizu(S.kruzni.x,S.kruzni.y,120)){const k=S.kruzni,C=(r,h,c,m=MT.beton)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,48).translate(0,h/2,0),std({color:c,map:m.map}));q.position.set(k.x,H(k.x,k.y),k.y);q.receiveShadow=true;sc.add(q);return q};C(k.o,.16,'#cfcbc0');C(k.o-.9,.24,'#7ba04f',MT.zel);C(6.4,.34,'#d9b13a',MT.zel);C(5.2,.42,'#b8432e',MT.zel);C(4,.5,'#6f9a48',MT.zel)}

/* ---------- nebo, brda, svjetla ---------- */
const SUN=new THREE.Vector3(-.62,.47,.52).normalize(),nU={uS:{value:SUN},uNoc:{value:0},uKi:{value:0},uT:vrijemeU,uN:{value:oblak}};
const nebo=new THREE.Mesh(new THREE.SphereGeometry(9000,32,20),new THREE.ShaderMaterial({uniforms:nU,side:THREE.BackSide,depthWrite:false,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vD;uniform vec3 uS;uniform float uNoc,uT,uKi;uniform sampler2D uN;
  float h31(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}
  void main(){vec3 d=normalize(vD);float y=max(d.y,0.),s=max(dot(d,uS),0.);
   vec3 dan=mix(vec3(.58,.74,.90),vec3(.07,.22,.58),pow(y,.5));dan+=vec3(1.,.75,.45)*(pow(s,8.)*.22+pow(s,90.)*.5)+vec3(12.)*smoothstep(.9994,.9998,s);
   vec3 noc=mix(vec3(.035,.032,.05),vec3(.004,.008,.022),pow(y,.45));vec3 q=floor(d*260.);float z=h31(q);noc+=vec3(.8,.85,1.)*step(.9975,z)*fract(z*999.)*smoothstep(.05,.3,y)*.7;noc+=vec3(1.4,1.35,1.2)*smoothstep(.9993,.9996,s);
   vec2 p=d.xz/(d.y+.12);float c=texture2D(uN,p*.11+uT*.0006).r*.65+texture2D(uN,p*.37-uT*.0009).r*.35;c=smoothstep(.42,.78,c)*smoothstep(.02,.22,d.y);
   dan=mix(dan,vec3(.92,.93,.95)*(.82+.35*pow(s,3.)),c*.85);noc=mix(noc,vec3(.03,.028,.036),c*.8);
   float ob=texture2D(uN,p*.2+uT*.002).r;dan=mix(dan,vec3(.36,.40,.45)*(.75+.55*ob)+vec3(.12)*(1.-y),uKi);
   gl_FragColor=vec4(mix(dan,noc,uNoc),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));nebo.renderOrder=60;nebo.frustumCulled=false;sc.add(nebo);
if(!TE){const G=new THREE.BufferGeometry,p=[],c=[],ix=[],X=CX,Y=CY,A=160,B=14;for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){const a=i/A*2*PI,t=j/B,r=RAD+t*1900,h=-12+(sin(t*PI*.62))*RAD/1000*(80+260*fbm(i/A,.3+t*.2,10,4,60))*(.55+.6*vn(i/A*7,3,7,70));p.push(X+cos(a)*r,h,Y+sin(a)*r);const k=.6+.6*rnd();c.push(.045*k,.085*k,.035*k)}
  for(let j=0;j<B;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+1,d=a+A+1,e=d+1;ix.push(a,b,d,b,e,d)}G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('color',new THREE.Float32BufferAttribute(c,3));G.setIndex(ix);G.computeVertexNormals();if(G.attributes.normal.getY(5)<0){for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];G.setIndex(ix);G.computeVertexNormals()}const m=new THREE.Mesh(G,brdaM);m.renderOrder=50;sc.add(m)}
const sunce=new THREE.DirectionalLight('#fff',3);sunce.castShadow=true;sunce.shadow.bias=-.0004;sunce.shadow.normalBias=.06;sc.add(sunce,sunce.target);
const far=new THREE.SpotLight('#fff0d2',0,75,.5,.55,1.3);far.position.set(1.7,.75,0);far.target.position.set(14,-.4,0);sc.add(far,far.target);
const nebSv=new THREE.HemisphereLight('#fff6ea','#9a958c',0);sc.add(nebSv);let tackasta=[];
// odsjaji: nebo za cijeli grad, a za auto snimak ulice
const okoline={};
function okolina(k){if(okoline[k])return okoline[k];const s=new THREE.Scene,n=nebo.clone();n.material=nebo.material;s.add(n);const t=new THREE.Mesh(new THREE.CircleGeometry(8900,32).rotateX(-PI/2).translate(0,-40,0),new THREE.MeshBasicMaterial({color:noc?'#0d0b0a':kisa?'#4a4c4c':'#6b6a5c'}));s.add(t);return okoline[k]=pm.fromScene(s,.02,1,12000).texture}
const autoEnv={};
function snimiUlicu(k){if(!autoEnv[k]){const T=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,stencilBuffer:true}),C=new THREE.CubeCamera(.5,12000,T),p=at(40);C.position.set(p.x,1.3+H(p.x,p.y),p.y);for(const m of auti.values())m.g.visible=false;const tm=ren.toneMapping;ren.toneMapping=THREE.NoToneMapping;C.update(ren,sc);ren.toneMapping=tm;autoEnv[k]=pm.fromCubemap(T.texture).texture;T.dispose()}
  for(const m of[MA.lak,MA.staklo,MA.met,MA.felga,MA.svj,MA.lakP,...laki])if(m){m.envMap=autoEnv[k];m.envMapIntensity=m===MA.lak||m===MA.lakP||laki.includes(m)?(noc?1:.55):1;m.needsUpdate=true}}

/* ---------- kvalitet, dan i noć ---------- */
const KV={n:{ime:'nizak',pr:1,sj:1024,dom:55,sv:0,bl:0},s:{ime:'srednji',pr:1.5,sj:2048,dom:80,sv:3,bl:0},v:{ime:'visok',pr:1.5,sj:4096,dom:100,sv:6,bl:1}};
let kvH=S.kv,kv=KV[kvH]?kvH:touch?'s':'v',vrij=S.vrijeme,noc=0,kisa=0,comp=null,bloom;
function velicina(){const w=innerWidth,h=innerHeight;ren.setPixelRatio(min(devicePixelRatio||1,KV[kv].pr));ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();comp?.setPixelRatio(ren.getPixelRatio());comp?.setSize(w,h)}
function kvalitet(){const q=KV[kv];sunce.shadow.mapSize.setScalar(q.sj);sunce.shadow.map?.dispose();sunce.shadow.map=null;const c=sunce.shadow.camera;c.left=c.bottom=-q.dom;c.right=c.top=q.dom;c.near=1;c.far=420;c.updateProjectionMatrix();
  for(const l of tackasta){sc.remove(l);l.dispose()}tackasta=Array.from({length:q.sv},()=>{const l=new THREE.PointLight('#ffb468',0,30,1.6);sc.add(l);return l});
  comp?.dispose();comp=null;if(q.bl){comp=new EffectComposer(ren,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4,stencilBuffer:true}));comp.addPass(new RenderPass(sc,cam));comp.addPass(bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.3,.6,1));comp.addPass(new OutputPass)}
  velicina();svjetlo()}
function svjetlo(){noc=vrij==='noc'?1:0;kisa=vrij==='kisa'?1:0;nU.uNoc.value=noc;nU.uKi.value=kisa;sc.environment=okolina(vrij);sc.environmentIntensity=noc?2.2:kisa?1.15:.75;nebSv.intensity=noc?.05:kisa?1.5:1;ren.toneMappingExposure=noc?1.75:1.02;sc.fog.color.set(noc?'#0d0e15':kisa?'#8d979f':'#a9bccb');sc.fog.density=(noc?.0016:kisa?.0028:.00095)*(TE?noc?.8:.62:1);
  sunce.color.set(noc?'#8ea6d8':kisa?'#dfe6ee':'#ffe6c4');sunce.intensity=noc?.6:kisa?1.1:4.6;MT.fas.emissiveIntensity=noc?.85:kisa?.12:0;MT.radnje.emissiveIntensity=noc?1.3:kisa?.5:.06;MSV.emissiveIntensity=noc?7:0;bazen.visible=sjajevi.visible=!!noc;
  MT.asf.roughness=noc?.62:kisa?.3:.88;MT.asf.color.set(kisa?'#a9adb4':'#eef1f6');MT.trot.roughness=MT.plocnik.roughness=kisa?.45:.9;if(bilM)for(const m of bilM)m.emissiveIntensity=noc?.55:.04;
  if(AER){MT.sta.emissiveIntensity=noc?.8:0;MT.rub.emissiveIntensity=noc?8:0;MT.rubS.visible=!!noc}far.intensity=noc?300:0;MA.svj.emissiveIntensity=noc?6:kisa?2:.15;
  if(bloom){bloom.strength=noc?.3:.12;bloom.threshold=noc?.8:1.1}MA.lak.clearcoatRoughness=noc?.24:.04;MA.staklo.roughness=noc?.2:.04;for(const m of laki)m.clearcoatRoughness=MA.lak.clearcoatRoughness;snimiUlicu(vrij)}

/* ---------- auti: jedan model po autu u igri ---------- */
const golfG={},tocG=[0,1].map(c=>G2(()=>tocak(touch?16:26,c)));
const model=(sh,c,duh)=>{const O=OBL[sh]||OBL[0],Q=OBLIK[O.o],f=touch?0:1,L=golfG[sh]??=(()=>{const q=karoserija(f,O),o={};for(const k in q)if(q[k].length)o[k]=spoji(q[k]);return o})(),g=new THREE.Group,t=new THREE.Group,m={g,t,tock:[],okr:0,nag:0,klan:0,lift:0,ax:0,u0:0,c};
  if(!duh){m.lak=MA.lak.clone();m.lak.color.set(c).multiplyScalar(.8);m.lak.envMap=MA.lak.envMap;m.lak.envMapIntensity=MA.lak.envMapIntensity;laki.push(m.lak);m.crv=MA.crv.clone()}
  for(const k in L){const q=new THREE.Mesh(L[k],duh?MDUH:k==='lak'?m.lak:k==='crv'?m.crv:MA[k]);q.castShadow=!duh;q.receiveShadow=!duh&&k!=='staklo';t.add(q)}
  t.scale.set(O.l||1,O.v||1,O.w||1);g.add(t);if(!duh)for(const s of[1,-1]){const q=new THREE.Mesh(tabG,tabM);q.rotation.y=s*PI/2;q.position.set(s>0?Q.x2+.135:Q.x1-.125,.4,0);t.add(q)}
  const T=tocG[O.cel?1:0]();for(const[x,z,p]of tocke(O)){const h=new THREE.Group,v=new THREE.Group;for(const k in T){const q=new THREE.Mesh(T[k],duh?MDUH:MA[k]);q.castShadow=!duh;v.add(q)}h.position.set(x,.295*Q.t,z);h.scale.setScalar(Q.t);h.add(v);g.add(h);m.tock.push([h,v,p])}
  if(!duh){const s=m.sj=new THREE.Mesh(mrljaG,mrljaM);s.renderOrder=43;s.scale.set((Q.x2-Q.x1)/3.76,1,Q.hw/.815);g.add(s)}g.scale.setScalar(RAZ);sc.add(g);return m};
const mrljaG=new THREE.PlaneGeometry(5.4,2.9).rotateX(-PI/2),mrljaM=mrlja.material,MDUH=new THREE.MeshBasicMaterial({color:'#9fdcf5',transparent:true,opacity:.28,depthWrite:false});
let duh=null;
// visina i nagib auta iz četiri tačke tla; u skoku se nos sam poravna
const naTlu=(m,x,y,a,dt,z=0)=>{if(!TE){m.tl=m.uz=m.na=0;return}const C=cos(a),S=sin(a),f=H(x+C*1.6,y+S*1.6),b=H(x-C*1.6,y-S*1.6),d=H(x-S*.9,y+C*.9),l=H(x+S*.9,y-C*.9),k=m.uz===undefined?1:min(1,dt*(z>.1?3:14));m.uz=lerp(m.uz||0,atan2(f-b,3.2),k);m.na=lerp(m.na||0,atan2(d-l,1.8),k);m.tl=max(H(x,y),(f+b)/2)};
function crtajAuto(c,m,dt,Z){const z=c.z||0,b=c.big||1,g=m.g,ja=c===Z.me,u=c.u||0;
  const daleko=hypot(c.x-Z.me.x,c.y-Z.me.y)>420;g.visible=!daleko;if(daleko)return;
  m.lift+=((!AER&&uAsf(c.x,c.y)>-.75?IV*.8:0)-m.lift)*min(1,dt*14);
  // iz mreže ne stiže ubrzanje, pa se naginjanje računa iz brzine
  if(dt>0){const A=clamp((u-m.u0)/dt,-12,12);m.ax+=(A-m.ax)*min(1,dt*5);m.u0=u}
  const vrti=c.fl&2?Z.sat*9:(c.vrti||0)*12.566;naTlu(m,c.x,c.y,c.a,dt,z);g.position.set(c.x,m.tl+m.lift+z,c.y);g.rotation.set(-m.na,-(c.a+vrti),m.uz,'YZX');g.scale.setScalar(RAZ*b);if(m.sj)m.sj.visible=z<.15;
  m.nag+=(clamp(-m.ax*.0075,-.05,.05)-m.nag)*min(1,dt*8);m.klan+=(clamp((c.r||0)*u*.0042,-.06,.06)-m.klan)*min(1,dt*7);m.t.rotation.set(-m.klan,0,-m.nag+clamp((c.vz||0)*.018,-.2,.25)*(z>.05));m.t.position.y=.02+abs(u)*.0003*sin(Z.sat*31);
  m.okr+=u*dt/(.295*RAZ);for(const[h,v,p]of m.tock){h.rotation.y=p?-(c.st||0):0;v.rotation.z=-m.okr}
  if(m.c!==c.c&&m.lak){m.c=c.c;m.lak.color.set(c.c).multiplyScalar(.8)}
  if(m.crv){const n=c.in||{};m.crv.emissiveIntensity=n.br||n.hb||!ja&&m.ax<-3?2.4:noc?1:.3}}

/* ---------- predmeti: svaki kadar se slože iz nizova koje vodi igra ---------- */
const rojD=new THREE.Object3D,rojC=new THREE.Color,roj=(geo,mat,cap,ro=0,sj=1,ng=ro)=>{const I=new THREE.InstancedMesh(geo,mat,cap);I.frustumCulled=false;I.castShadow=!!sj;I.receiveShadow=!ro;I.renderOrder=ro;I.count=0;sc.add(I);let n=0,boja=0;return{I,put(x,y,h=0,a=0,s=1,c=0,rx=0,rz=0){if(n>=cap)return;rojD.position.set(x,h+H(x,y),y);rojD.rotation.set(rx,-a,rz);if(TE&&ng)rojD.quaternion.premultiply(qNag(x,y));rojD.scale.setScalar(s);rojD.updateMatrix();I.setMatrixAt(n,rojD.matrix);if(c){I.setColorAt(n,rojC.set(c));boja=1}n++},kraj(){I.count=n;if(n){I.instanceMatrix.needsUpdate=true;if(boja)I.instanceColor.needsUpdate=true}n=0}}};
const vc=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,k=new THREE.Color(c),a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g},VC=std({vertexColors:true,roughness:.55}),mg=L=>mergeGeometries(L);
const RJ={};RJ.so=roj(new THREE.OctahedronGeometry(.42).scale(1,1.25,1).translate(0,1.05,0),new THREE.MeshPhysicalMaterial({color:'#f4fbff',roughness:.1,emissive:'#9fd8ff',emissiveIntensity:.35}),160);
{const[e,z]=plat(128,256);z.fillStyle='#0b3f63';z.fillRect(0,0,128,256);z.strokeStyle='#7fe0ff';z.lineWidth=17;for(let i=0;i<4;i++){z.beginPath();z.moveTo(14,60+i*64);z.lineTo(64,18+i*64);z.lineTo(114,60+i*64);z.stroke()}
  RJ.pad=roj(new THREE.PlaneGeometry(4.2,7).rotateX(-PI/2).rotateY(-PI/2),new THREE.MeshStandardMaterial({map:kT(e),emissive:'#fff',emissiveMap:kT(e),emissiveIntensity:.9,depthWrite:false}),40,32,0);
  // strelice po cesti pokazuju kuda ide staza
  const s=new THREE.Shape;s.moveTo(1.3,0);s.lineTo(-.5,1.9);s.lineTo(-1.4,1.9);s.lineTo(.35,0);s.lineTo(-1.4,-1.9);s.lineTo(-.5,-1.9);RJ.str=roj(new THREE.ShapeGeometry(s).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:'#ffd84a',transparent:true,opacity:.8,depthWrite:false,fog:false}),6,34,0)}
{const jers=new THREE.Shape;[[-.42,0],[.42,0],[.42,.12],[.2,.45],[.13,1.15],[-.13,1.15],[-.2,.45],[-.42,.12]].forEach((p,i)=>jers[i?'lineTo':'moveTo'](...p));
  RJ.bar=roj(mg(Array.from({length:6},(_,i)=>vc(new THREE.ExtrudeGeometry(jers,{depth:.97,bevelEnabled:false}).translate(0,0,i*.97-2.9),i&1?'#eceae4':'#b81d12'))),VC,60);
  RJ.kof=roj(mg([vc(GR3(.62,1.35,1,0,.8,0,.1,3),'#fff'),vc(GB(.05,.4,.05,0,1.65,.22),'#333'),vc(GB(.05,.4,.05,0,1.65,-.22),'#333'),vc(GB(.05,.05,.49,0,1.85,0),'#333'),...[-.35,.35].map(z=>vc(GB(.64,1.2,.03,.01,.8,z),'#999')),...[-.35,.35].map(z=>vc(GB(.2,.12,.1,0,.06,z),'#111'))]),VC,120);
  RJ.cunj=roj(mg([vc(GB(.62,.06,.62,0,.03,0),'#d2500f'),vc(new THREE.CylinderGeometry(.05,.23,.86,14).translate(0,.48,0),'#e35a12'),vc(new THREE.CylinderGeometry(.118,.165,.2,14).translate(0,.56,0),'#fff')]),VC,120);
  const kl=new THREE.Shape;kl.moveTo(-3.4,0);kl.lineTo(3,0);kl.lineTo(3,1.7);kl.quadraticCurveTo(0,.25,-3.4,0);RJ.ramp=roj(mg(Array.from({length:8},(_,i)=>vc(new THREE.ExtrudeGeometry(kl,{depth:.9,bevelEnabled:false,curveSegments:10}).translate(0,0,i*.9-3.6),i&1?'#eceae4':'#b81d12'))),VC,16,0,1,1);
  const[u,x]=plat(128);x.fillStyle='#fff';x.fillRect(0,0,128,128);x.strokeStyle='#00000030';x.lineWidth=12;x.strokeRect(6,6,116,116);x.fillStyle='#1b2430';x.font='800 96px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('?',64,70);const km=new THREE.MeshPhysicalMaterial({map:kT(u),roughness:.25,clearcoat:1,emissive:'#fff',emissiveMap:kT(u),emissiveIntensity:.12});RJ.kut=roj(new THREE.BoxGeometry(2.3,2.3,2.3),km,30);
  const[m,y]=plat(256);y.fillStyle='#8e1c0c';for(let i=0;i<34;i++){const a=rnd()*7,r=rnd()*rnd()*92;y.beginPath();y.ellipse(128+cos(a)*r,128+sin(a)*r,14+rnd()*30,10+rnd()*22,a,0,7);y.fill()}y.fillStyle='#c2411c';for(let i=0;i<60;i++){const a=rnd()*7,r=rnd()*70;y.beginPath();y.arc(128+cos(a)*r,128+sin(a)*r,1.5+rnd()*4,0,7);y.fill()}RJ.ajv=roj(new THREE.PlaneGeometry(6,6).rotateX(-PI/2),new THREE.MeshStandardMaterial({map:kT(m),transparent:true,depthWrite:false,roughness:.18}),24,35,0);
  RJ.sand=roj(mg([vc(GB(1.9,1.7,1.9,0,.87,0),'#b98a55'),...[-1,1].flatMap(e=>[.1,1.62].flatMap(h=>[vc(GB(2,.2,.14,0,h,e*.94),'#7d5a34'),vc(GB(.14,.2,2,e*.94,h,0),'#7d5a34')])),...[-1,1].flatMap(e=>[-1,1].map(f=>vc(GB(.16,1.7,.16,e*.93,.87,f*.93),'#7d5a34')))]),VC,120);
  {const l=new THREE.SphereGeometry(1,40,14).toNonIndexed();vc(l,'#fff');const P=l.attributes.position,C=l.attributes.color,t=new THREE.Color('#174a21'),v=new THREE.Color('#3f9a4a');for(let i=0;i<P.count;i+=3){let x=0,z=0;for(let k=0;k<3;k++){x+=P.getX(i+k);z+=P.getZ(i+k)}const c=floor((atan2(z,x)/PI+1)*20)%4?v:t;for(let k=0;k<3;k++)C.setXYZ(i+k,c.r,c.g,c.b)}l.scale(.95,1.2,.95).rotateZ(PI/2).translate(0,.95,0);RJ.lub=roj(l,VC,120)}
  {const[a,b]=plat(128,166);b.fillStyle='#fff';b.fillRect(0,0,128,166);b.fillStyle='#74c0da';b.fillRect(12,12,104,102);b.fillStyle='#ffcd28';b.beginPath();b.arc(84,42,15,0,7);b.fill();b.fillStyle='#6fae55';b.fillRect(12,84,104,30);b.fillStyle='#e2402f';b.fillRect(20,130,88,16);const t=kT(a);RJ.slic=roj(new THREE.BoxGeometry(2.6,3.4,.12),new THREE.MeshStandardMaterial({map:t,emissive:'#fff',emissiveMap:t,emissiveIntensity:.35,roughness:.4}),6)}
  RJ.vjet=roj(GB(.05,.05,2.6,0,0,0),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.35,depthWrite:false}),120,0,0)}
RJ.deb=roj(new THREE.BoxGeometry(1.5,1.5,1.5),std({roughness:.6}),140);
const vozM=()=>{const g=new THREE.Mesh(vozM.g??=mg([vc(GR3(2.6,.9,1.6,5,.75,0,.1),'#d9a514'),vc(GR3(1,1,1.4,4.5,1.6,0,.08),'#23282c'),...[.8,-3.6].flatMap((u,i)=>[vc(GB(3.6,.2,1.8,u,.6,0),'#6d7478'),vc(GR3(1.1,1,1.2,u+1,1.2,.1,.08),['#1f6fae','#b23a28'][i]),vc(GR3(.9,.8,1.3,u-.2,1.1,-.1,.08),'#6b3f94'),vc(GR3(.9,1.2,1,u-1.2,1.3,.1,.08),'#37753f')]),...[5.8,4.2,2,-.4,-2.4,-4.8].flatMap(u=>[-.8,.8].map(z=>vc(new THREE.CylinderGeometry(.3,.3,.2,12).rotateX(PI/2).translate(u,.3,z),'#141414')))]),VC);g.castShadow=true;sc.add(g);return g};
const vece=new Map,veceM=o=>{let m=vece.get(o);if(!m){m=o.v==='avi'?avionM('#b3261a',1.15):o.v==='voz'?vozM():avionM('#2f8a4a',1);vece.set(o,m)}return m};
// vrata kontrolne tačke
const vrataM=()=>{const g=new THREE.Group,m=new THREE.MeshStandardMaterial({color:'#ffc21a',emissive:'#ffb000',emissiveIntensity:.35,roughness:.5,transparent:true}),b=new THREE.MeshBasicMaterial({color:'#ffc93a',transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide}),st=[-1,1].map(z=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(.14,.18,6.6,10).translate(0,3.3,0),m);q.castShadow=true;g.add(q);return[q,z]}),p=new THREE.Mesh(new THREE.BoxGeometry(.12,1,1).translate(0,6,0),m),t=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1).rotateX(-PI/2),b);t.renderOrder=33;g.add(p,t);sc.add(g);return{g,m,b,postavi(o){g.visible=!!o;if(!o)return;g.position.set(o.x,H(o.x,o.y),o.y);g.rotation.y=-o.a;if(TE)t.quaternion.copy(g.quaternion).invert().multiply(qNag(o.x,o.y)).multiply(g.quaternion);for(const[q,z]of st)q.position.z=z*(o.w+.3);p.scale.z=t.scale.z=o.w*2;m.opacity=o.al;b.opacity=.5*o.al;m.color.set(o.c||'#ffc21a')}}},VR=[vrataM(),vrataM()];
const putS=new THREE.Shape;[[.8,0],[.05,.62],[.05,.24],[-.7,.24],[-.7,-.24],[.05,-.24],[.05,-.62]].forEach((p,i)=>putS[i?'lineTo':'moveTo'](...p));
const osY=new THREE.Vector3(0,1,0),osZ=new THREE.Vector3(0,0,1),kvP=new THREE.Quaternion,putok=new THREE.Mesh(new THREE.ExtrudeGeometry(putS,{depth:.1,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2}).rotateX(-PI/2),new THREE.MeshStandardMaterial({color:'#ffc21a',emissive:'#ffb000',emissiveIntensity:.6}));sc.add(putok);
const stitG=new THREE.SphereGeometry(3.3,24,16),stitM=new THREE.MeshPhysicalMaterial({color:'#5cc8ec',transparent:true,opacity:.26,roughness:.05,emissive:'#5cc8ec',emissiveIntensity:.35,depthWrite:false}),stitovi=[],stit=(i,c)=>{let m=stitovi[i];if(!m){m=stitovi[i]=new THREE.Mesh(stitG,stitM);sc.add(m)}m.visible=!!c;if(c){m.position.set(c.x,.9+H(c.x,c.y)+(c.z||0),c.y);m.scale.setScalar(c.big||1)}};
const plam=new THREE.Mesh(new THREE.ConeGeometry(.13,1.3,10,1,true).rotateZ(PI/2).translate(-.65,0,0),new THREE.MeshBasicMaterial({color:'#6fc4ff',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));sc.add(plam);
function predmeti(Z,dt){const mx=Z.me.x,my=Z.me.y,bl2=(o,r=260)=>abs(o.x-mx)<r&&abs(o.y-my)<r,t=Z.sat;
  for(const s of Z.salt)if(!(s.t>0)&&bl2(s,170))RJ.so.put(s.x,s.y,(s.h||0)+sin(t*2+s.x)*.08,t*1.6+s.x);for(const p of Z.pads)if(bl2(p))RJ.pad.put(p.x,p.y,0,p.a||0);for(const p of Z.strelice)RJ.str.put(p.x,p.y,0,p.a);
  for(const d of Z.deb)RJ.deb.put(d.x,d.y,max(.1,d.z),d.t*5,d.r*clamp((1.5-d.t)*2,0,1),d.c,d.t*9+d.r*20,d.t*4);
  if(AER){const vid=new Set;for(const o of Z.pre){if(o.t>0||!bl2(o,420))continue;if(o.v==='bar'){RJ.bar.put(o.x,o.y);continue}const k=Z.aerY(o),m=veceM(o);vid.add(o);m.position.set(o.x,0,k.y);m.rotation.y=-k.a}
    for(const o of Z.mlaz){if(!bl2(o,420))continue;const m=veceM(o);vid.add(o);m.position.set(o.x,0,-o.d*(AW+11));m.rotation.y=o.d*PI/2;for(let i=0;i<22;i++){const f=(t*1.1+i*.37)%1;RJ.vjet.put(o.x-8+i*37%17,o.d*(-AW+f*AW*2),.5+i%5*.45)}}
    for(const[o,m]of vece)m.visible=vid.has(o);
  }
  if(Z.san.length||Z.kut.length||Z.kof.length||Z.mrlja.length||Z.ramp.length){
    for(const o of Z.san)if(!(o.t>0)&&bl2(o))o.k<2?(o.k?RJ.lub:RJ.sand).put(o.x,o.y,0,o.x*3,1.1):o.k===2?RJ.kof.put(o.x,o.y,0,o.x*3,1.25,['#1f6fae','#7a3fa8','#2f8a44','#b23a28','#d8a01c'][floor(abs(o.x*7))%5]):RJ.cunj.put(o.x,o.y,0,0,1.35);
    for(const o of Z.kof)RJ.kof.put(o.x,o.y,.6+sin(t*18)*.15,t*8,1.5,'#cf351e');for(const o of Z.ramp)if(bl2(o))RJ.ramp.put(o.x,o.y,0,o.a||0);for(const o of Z.mrlja)if(!(o.t>0)&&bl2(o))RJ.ajv.put(o.x,o.y,0,o.x);
    for(const o of Z.kut)if(!(o.t>0)&&bl2(o))RJ.kut.put(o.x,o.y,2+sin(t*4+o.x)*.3,t*1.4+o.y,1,`hsl(${floor(t*90+o.x*3)%360},75%,62%)`)}
  for(const o of Z.dio)if(!o.ok&&bl2(o))RJ.slic.put(o.x,o.y,2.6+sin(t*3)*.3,t*1.8);
  for(const k in RJ)RJ[k].kraj();ludRep(Z);polZona(Z);
  VR.forEach((v,i)=>v.postavi(Z.vrata[i]));const p=Z.putokaz;putok.visible=!!p;if(p){putok.position.set(mx,3.1+H(mx,my)+(Z.me.z||0)+sin(t*4)*.1,my);/* nagnuta prema kameri, da se vidi smjer */putok.quaternion.setFromAxisAngle(osY,-ka).multiply(kvP.setFromAxisAngle(osZ,.95)).multiply(kvP.setFromAxisAngle(osY,ka-p.a));putok.scale.setScalar(p.jako?1+.2*sin(t*8):.62)}
  let i=0;for(const c of Z.stitovi)stit(i++,c);for(;i<stitovi.length;i++)stit(i,null);
  const n=Z.nitro;plam.visible=n;if(n){const a=Z.me.a+(Z.me.vrti||0)*12.566,b=Z.me.big||1,C=cos(a),S=sin(a);plam.position.set(Z.me.x-C*2.45*b+S*-.5*b,.3*b+(Z.me.z||0)+.03+H(Z.me.x-C*2.45*b,Z.me.y-S*2.45*b),Z.me.y-S*2.45*b+C*.5*b);plam.rotation.y=-a;plam.scale.set((.8+rnd()*.6)*b,b,b)}}

/* ---------- ludilo: šareni trag i magnet; poligon: blokovi, ivica i krug koji se sužava ---------- */
const RN=34*18,rG=new THREE.BufferGeometry,rP=new Float32Array(RN*3),rB=new Float32Array(RN*3);for(const[k,a]of[['position',rP],['color',rB]])rG.setAttribute(k,new THREE.BufferAttribute(a,3).setUsage(THREE.DynamicDrawUsage));
const rM=new THREE.Mesh(rG,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));rM.frustumCulled=false;rM.renderOrder=61;rM.visible=false;sc.add(rM);const rC=new THREE.Color;
const mag=new THREE.Mesh(new THREE.TorusGeometry(9,.16,8,64).rotateX(PI/2),new THREE.MeshBasicMaterial({color:'#5cc8ec',transparent:true,opacity:.5,depthWrite:false}));mag.visible=false;sc.add(mag);
function ludRep(Z){const L=Z.rep,n=L.length;rM.visible=n>2;mag.visible=!!Z.magnet;if(Z.magnet){mag.position.set(Z.me.x,.7+H(Z.me.x,Z.me.y)+(Z.me.z||0),Z.me.y);mag.scale.setScalar(1+.05*sin(Z.sat*12))}if(n<3)return;let k=0;
  for(let i=1;i<n;i++){const a=L[i-1],b=L[i],dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy);if(!b[3]||l>8||l<.01)continue;const ha=H(a[0],a[1])+a[2]+.35,hb=H(b[0],b[1])+b[2]+.35,nx=-dy/l,ny=dx/l;
    for(let j=0;j<3;j++){const o=(j-1)*.62,A=o-.24,B=o+.24;for(const[p,h,w,f]of[[a,ha,A,i-1],[b,hb,A,i],[b,hb,B,i],[a,ha,A,i-1],[b,hb,B,i],[a,ha,B,i-1]]){rP[k*3]=p[0]+nx*w;rP[k*3+1]=h;rP[k*3+2]=p[1]+ny*w;rC.setHSL(((Z.sat*300+f*9+j*110)%360)/360,.95,.5).multiplyScalar(f/n*.7);rB[k*3]=rC.r;rB[k*3+1]=rC.g;rB[k*3+2]=rC.b;k++}}}
  rG.setDrawRange(0,k);rG.attributes.position.needsUpdate=rG.attributes.color.needsUpdate=true}
let zM=null,zZ=null,zP=null;const ZN=96;
if(POL){const cr=new Geo,bi=new Geo,B=new Geo,E=new Geo;for(let i=0;i<72;i++){const a=i/72*2*PI,b=(i+1)/72*2*PI,P=(t,r)=>[cos(t)*r,0,sin(t)*r];(i&1?cr:bi).quad(P(a,POL-1.1),P(b,POL-1.1),P(b,POL+.1),P(a,POL+.1),UP)}
  for(const[g,c]of[[cr,'#c4281a'],[bi,'#eceae4']]){const m=new THREE.Mesh(g.geo(),std({color:c,roughness:.6,depthWrite:false}));m.renderOrder=31;m.receiveShadow=true;sc.add(m)}
  for(const[h,p]of S.mapa.buildings){const x=p.reduce((q,v)=>q+v[0],0)/p.length,y=p.reduce((q,v)=>q+v[1],0)/p.length,w=dist(p[0],p[1]),l=dist(p[1],p[2]),a=atan2(p[1][1]-p[0][1],p[1][0]-p[0][0]);blok(B,x,y,0,1.35,w,l,a,[.72,.7,.65]);blok(E,x,y,1.35,1.7,w+.04,l+.04,a,[.72,.08,.05])}
  for(const g of[B,E]){const m=new THREE.Mesh(g.geo(),MT.beton);m.castShadow=m.receiveShadow=true;sc.add(m)}
  const g=new THREE.BufferGeometry;zP=new Float32Array((ZN+1)*6);const ix=[];for(let i=0;i<ZN;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}g.setAttribute('position',new THREE.BufferAttribute(zP,3).setUsage(THREE.DynamicDrawUsage));g.setIndex(ix);
  zM=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:'#e2301f',transparent:true,opacity:.34,depthWrite:false,side:THREE.DoubleSide}));zM.renderOrder=36;zM.frustumCulled=false;sc.add(zM);
  const[c,x]=plat(8,64),G=x.createLinearGradient(0,0,0,64);G.addColorStop(0,'#000');G.addColorStop(1,'#fff');x.fillStyle=G;x.fillRect(0,0,8,64);zZ=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,96,1,true).translate(0,.5,0),new THREE.MeshBasicMaterial({color:'#ff4a35',alphaMap:kT(c,0),transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide,fog:false}));zZ.frustumCulled=false;sc.add(zZ)}
function polZona(Z){if(!zM||!Z.zona)return;const[X,Y,R]=Z.zona;for(let i=0;i<=ZN;i++){const a=i/ZN*2*PI,c=cos(a),s=sin(a);let x=X+c*R,y=Y+s*R;const d=hypot(x,y);if(d>POL){x*=POL/d;y*=POL/d}const e=atan2(y,x),n=R>1?e:a;zP.set([x,.03,y,cos(n)*POL,.03,sin(n)*POL],i*6)}zM.geometry.attributes.position.needsUpdate=true;zZ.visible=R>.3;zZ.position.set(X,0,Y);zZ.scale.set(R,3,R)}

/* ---------- tragovi i dim ---------- */
const TRN=700,trG=new THREE.BufferGeometry,trP=new Float32Array(TRN*18);trG.setAttribute('position',new THREE.BufferAttribute(trP,3).setUsage(THREE.DynamicDrawUsage));const trM=new THREE.Mesh(trG,new THREE.MeshBasicMaterial({color:'#6e6e6e',blending:THREE.MultiplyBlending,toneMapped:false,fog:false,depthWrite:false,side:THREE.DoubleSide}));trM.frustumCulled=false;trM.renderOrder=39;sc.add(trM);let trI=0;const trZ=new Map;
const DN=90,dG=new THREE.BufferGeometry,dP=new Float32Array(DN*3).fill(-99),dS=new Float32Array(DN),dA=new Float32Array(DN);dG.setAttribute('position',new THREE.BufferAttribute(dP,3));dG.setAttribute('vel',new THREE.BufferAttribute(dS,1));dG.setAttribute('al',new THREE.BufferAttribute(dA,1));
const dU={m:{value:halo},h:{value:1},b:{value:new THREE.Color}},dM=new THREE.Points(dG,new THREE.ShaderMaterial({uniforms:dU,transparent:true,depthWrite:false,vertexShader:'attribute float vel,al;varying float vA;uniform float h;void main(){vA=al;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=vel*h/-p.z;}',fragmentShader:'uniform sampler2D m;uniform vec3 b;varying float vA;void main(){gl_FragColor=vec4(b,texture2D(m,gl_PointCoord).r*vA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));dM.frustumCulled=false;sc.add(dM);
function trag(c){const n=c.in||{},u=c.u||0,kliz=(c.sl>.16||n.hb&&abs(u)>5||n.br&&u>9)&&abs(u)>4&&!(c.z>0);let Q=trZ.get(c);if(!Q)trZ.set(c,Q=[null,null]);[-.9,.9].forEach((o,i)=>{if(!kliz){Q[i]=null;return}const C=cos(c.a),s=sin(c.a),x=c.x-C*1.53-s*o,y=c.y-s*1.53+C*o,z=Q[i];
    if(z){const d=hypot(x-z[0],y-z[1]);if(d<.35)return;if(d<4){const nx=-(y-z[1])/d*.1,ny=(x-z[0])/d*.1,k=trI++%TRN*18,h=H(x,y),j=H(z[0],z[1]);trP.set([z[0]+nx,j,z[1]+ny,x+nx,h,y+ny,x-nx,h,y-ny,z[0]+nx,j,z[1]+ny,x-nx,h,y-ny,z[0]-nx,j,z[1]-ny],k);trG.attributes.position.needsUpdate=true}}Q[i]=[x,y]})}
function dim(P){for(let i=0;i<DN;i++){const q=P[i];if(q){const f=q.t/1.1;dP[i*3]=q.x;dP[i*3+1]=.3+f*.9+H(q.x,q.y);dP[i*3+2]=q.y;dS[i]=1+q.r+f*3.6;dA[i]=max(0,1-f)*.3}else dP[i*3+1]=-999}for(const k of['position','vel','al'])dG.attributes[k].needsUpdate=true;dU.h.value=ren.domElement.height*.9;dU.b.value.setScalar(noc?.12:kisa?.5:.75)}

/* ---------- kamera ---------- */
let kY=0,cY=0,kp=null,ka=0,fov=60,px=0,py=0;const cilj=new THREE.Vector3;
// put od auta do kamere prekida zid zgrade
function doZida(x,y,X,Y){let t=1;for(let k=1;k<=8;k++)for(const w of cell(walls,lerp(x,X,k/8),lerp(y,Y,k/8))){const ux=X-x,uy=Y-y,vx=w.b[0]-w.a[0],vy=w.b[1]-w.a[1],D=ux*vy-uy*vx;if(abs(D)<1e-6)continue;const s=((w.a[0]-x)*vy-(w.a[1]-y)*vx)/D,q=((w.a[0]-x)*uy-(w.a[1]-y)*ux)/D;if(s>0&&s<t&&q>=0&&q<=1)t=s}return t}
function kam(Z,dt){const me=Z.me,z=me.z||0,b=1+((me.big||1)-1)*.6,v=clamp(abs(me.u)/40,0,1),klizA=me.u>3?atan2(me.v,me.u)*.55:0;if(!kp||hypot(me.x-px,me.y-py)>12){ka=me.a;kp=[1];kY=NaN}px=me.x;py=me.y;ka+=turn(ka,me.a+klizA)*(1-Math.exp(-dt*6));const Q=({d:1.4,n:1,b:.84,v:.7}[Z.zoom]||1)*(Z.siri||1),tr=(Z.trese||0)*.12,G0=H(me.x,me.y),pri=(X,Y,A)=>{const g=H(X,Y),q=TE?1-Math.exp(-dt*10):1,a=max(g-.6,G0*.35+g*.65),b=G0+(H(me.x+cos(ka)*A,me.y+sin(ka)*A)-G0)*.8;if(kY!==kY){kY=a;cY=b}kY=max(g-.9,lerp(kY,a,q));cY=lerp(cY,b,q)};
  if(Z.gore){pri(me.x-cos(ka)*20*Q,me.y-sin(ka)*20*Q,6);cam.position.set(me.x-cos(ka)*20*Q,(26+v*8)*Q+kY,me.y-sin(ka)*20*Q);cilj.set(me.x+cos(ka)*(6+v*6),cY,me.y+sin(ka)*(6+v*6))}
  else{const d=(7.6*Q+v*1.3)*b,h=2.55*(.55+.45*Q)*b,t=doZida(me.x,me.y,me.x-cos(ka)*(d+.6),me.y-sin(ka)*(d+.6));kp[0]+=((t<1?max(.25,t-.06):1)-kp[0])*(1-Math.exp(-dt*(t<kp[0]?18:3)));const q=d*kp[0];pri(me.x-cos(ka)*q,me.y-sin(ka)*q,7);cam.position.set(me.x-cos(ka)*q+J(tr),kY+h+z*.6+(1-kp[0])*1.4+J(tr),me.y-sin(ka)*q+J(tr));cilj.set(me.x+cos(ka)*7,cY+1.1+z*.5,me.y+sin(ka)*7)}
  cam.lookAt(cilj);const F=(innerWidth<innerHeight?72:58)+v*12+(Z.nitro?6:0);fov+=(F-fov)*min(1,dt*4);if(abs(cam.fov-fov)>.05){cam.fov=fov;cam.updateProjectionMatrix()}}

/* ---------- kadar ---------- */
let fN=0,fT=0,spor=0,fps=0,tesko=0;const vek=new THREE.Vector3;
function crtaj(Z,dt,sir){vrijemeU.value+=dt;if(Z.vrijeme!==vrij){vrij=Z.vrijeme;svjetlo()}if(Z.kv!==kvH){kvH=Z.kv;kv=KV[kvH]?kvH:touch?'s':'v';kvalitet()}
  const tu=new Set(Z.auti);for(const c of tu){let m=auti.get(c);if(!m||m.sh!==c.sh){if(m)skini(m);m=model(c.sh|0,c.c);m.sh=c.sh;auti.set(c,m);if(c===Z.me)m.g.add(far,far.target)}crtajAuto(c,m,dt,Z);if(m.g.visible)c.pt||trag(c)}
  for(const[c,m]of auti)if(!tu.has(c)){skini(m);auti.delete(c);trZ.delete(c)}
  if(Z.duh&&!duh)duh=model(Z.duh.sh|0,'#fff',1);if(duh){duh.g.visible=!!Z.duh;if(Z.duh){naTlu(duh,Z.duh.x,Z.duh.y,Z.duh.a,dt);duh.g.position.set(Z.duh.x,duh.tl,Z.duh.y);duh.g.rotation.set(-duh.na,-Z.duh.a,duh.uz,'YZX')}}
  predmeti(Z,dt);dim(Z.puffs);kam(Z,dt);const me=Z.me;
  // sunce prati auto, u koracima jednog piksela sjene da ivice ne trepere
  {const q=KV[kv],px=q.dom*2/q.sj,X=round((me.x+cos(ka)*q.dom*.45)/px/8)*px*8,Y=round((me.y+sin(ka)*q.dom*.45)/px/8)*px*8;const V=round(H(me.x,me.y)/4)*4;sunce.target.position.set(X,V,Y);sunce.position.set(X,V,Y).addScaledVector(SUN,200)}
  nebo.position.copy(cam.position);
  if(noc&&tackasta.length&&lampe.length>tackasta.length){const L=lampe.map(l=>[hypot(l.x-me.x-cos(ka)*12,l.y-me.y-sin(ka)*12),l]).sort((a,b)=>a[0]-b[0]);tackasta.forEach((p,i)=>{const[d,l]=L[i];p.position.set(l.x+cos(l.a)*2.2,7+H(l.x,l.y),l.y+sin(l.a)*2.2);p.intensity=85*clamp((L[tackasta.length][0]-d)/14,0,1)})}else for(const p of tackasta)p.intensity=0;
  comp?comp.render(dt):ren.render(sc,cam);
  // ako je sporo, a kvalitet nije izabran, spusti ga
  fN++;fT+=sir;if(fT>=1){fps=fN/fT;fN=fT=0;if(kvH==='auto'&&!document.hidden&&sir<.5){spor=fps<38?spor+1:0;if(spor>=4&&kv==='n'&&fps<24)tesko=1;if(spor>=4&&kv!=='n'){spor=0;kv=kv==='v'?'s':'n';kvalitet()}}}}
const skini=m=>{sc.remove(m.g);if(m.g===far.parent)m.g.remove(far,far.target);const i=laki.indexOf(m.lak);if(i>=0)laki.splice(i,1);m.lak?.dispose();m.crv?.dispose()};
kvalitet();ren.compile(sc,cam);
return{crtaj,velicina,sc,cam,get fps(){return fps},get kv(){return kv},get tesko(){return tesko},
  // gdje je tačka svijeta na ekranu, u pikselima stranice; null ako je iza kamere
  naEkran(x,y,h){h+=H(x,y);vek.set(x,h,y).project(cam);return vek.z>1?null:[(vek.x+1)/2*innerWidth,(1-vek.y)/2*innerHeight,cam.position.distanceTo(vek.set(x,h,y))]},
  ugasi(){comp?.dispose();sc.traverse(o=>{o.geometry?.dispose();for(const m of[o.material].flat())m?.dispose();if(o.isInstancedMesh||o.isLight)o.dispose()});for(const k in okoline)okoline[k].dispose();for(const k in autoEnv)autoEnv[k].dispose();for(const t of noveT)t.dispose();noveT=[]}}}
