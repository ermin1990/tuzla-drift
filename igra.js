{
const $=i=>document.getElementById(i),cv=$('c'),INK='#2b2a33',{cos,sin,PI,hypot,min,max,abs,atan2,floor}=Math;
let g=cv.getContext('2d'),seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,J=a=>(rnd()-.5)*a;
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]),clamp=(v,a,b)=>v<a?a:v>b?b:v,turn=(a,b)=>atan2(sin(b-a),cos(b-a));
const box=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of p){a=min(a,x);b=min(b,y);c=max(c,x);d=max(d,y)}return[a,b,c,d]};
const hit=(b,x0,y0,x1,y1,m=0)=>b[2]+m>x0&&b[0]-m<x1&&b[3]+m>y0&&b[1]-m<y1;
function wob(p,a,close){const o=[],n=close?p.length:p.length-1;for(let i=0;i<n;i++){const A=p[i],B=p[(i+1)%p.length],k=max(1,Math.round(dist(A,B)/14));
  for(let j=0;j<k;j++)o.push([A[0]+(B[0]-A[0])*j/k+J(a),A[1]+(B[1]-A[1])*j/k+J(a)])}if(!close)o.push(p.at(-1));return o}
function path(p,close,q=new Path2D){p.forEach((v,i)=>i?q.lineTo(v[0],v[1]):q.moveTo(v[0],v[1]));if(close)q.closePath();return q}
const mk=(p,a,c)=>({p:path(wob(p,a,c),c),b:box(p)});
const area=p=>{let s=0;p.forEach((A,i)=>{const B=p[(i+1)%p.length];s+=A[0]*B[1]-B[0]*A[1]});return s/2};
const inside=(x,y,p)=>{let k=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])k=!k;return k};
// boja: papir -> boja (k), pa osvjetljenje (f)
const cc={};function col(h,k,f){const K=h+(k*8|0)+'|'+(f*20|0);return cc[K]??=(()=>{const t=(k*8|0)/8,P=[250,249,245];return'rgb('+[1,3,5].map((i,j)=>{const v=parseInt(h.slice(i,i+2),16);return min(255,(P[j]+(v-P[j])*t)*f)|0})+')'})()}
const light=(nx,ny)=>.9-.16*(nx*.62+ny*.78);

/* ---------- opcije ---------- */
const OPT=[['kom','Komande',[['dzo','Gas i džojstik'],['prst','Jedan prst'],['pola','Lijevo/desno'],['dug','Dugmad']]],['view','Pogled',[['kos','Pod 45°'],['gore','Odozgo']]],['zoom','Zoom',[['d','Daleko'],['n','Normalno'],['b','Blizu'],['v','Vrlo blizu']]],['cam','Kamera',[['sj','Sjever gore'],['rot','Prati auto']]],['drive','Vožnja',[['fino','Fina'],['drift','Drift']]],['riv','Protivnici',[[0,'Bez'],[1,'1'],[3,'3'],[5,'5']]],['diff','Težina',[['l','Lagano'],['s','Srednje'],['t','Teško']]],['laps','Krugovi',[[0,'Po levelu'],[1,'1'],[2,'2'],[3,'3'],[5,'5']]],['traf','Saobraćaj',[[0,'Bez'],[1,'Uključi']]],['duh','Duh vozilo',[[1,'Da'],[0,'Ne']]],['sky','Vrijeme',[['auto','Po levelu'],['dan','Dan'],['noc','Noć'],['kisa','Kiša']]],['snd','Zvuk',[[1,'Da'],[0,'Ne']]],['gfx','Grafika',[['3d','3D'],['2d','Crtana']]],['kv','Kvalitet 3D',[['auto','Automatski'],['n','Nizak'],['s','Srednji'],['v','Visok']]]];
const load=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}},store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const opt={kom:'dzo',view:'kos',zoom:'n',cam:'rot',drive:'fino',diff:'s',riv:0,laps:0,traf:0,duh:1,sky:'auto',snd:1,gfx:'3d',kv:'auto'};{const o=load('td-opt2')||(({drive,diff,traf,snd})=>({drive,diff,traf,snd}))(load('td-opt')||{});for(const[k,,v]of OPT)if(v.some(x=>x[0]===o[k]))opt[k]=o[k];if(!o.g3)opt.gfx='3d';opt.g3=1} // g3: ranije spremljena grafika je bila stara početna vrijednost, ne izbor
/* ---------- leveli ---------- */
const MAPS={tuzla:{name:'Tuzla',d:MAP,bg:'#f6f3ea'},gornja:{name:'Gornja Tuzla',d:MAP_GORNJA,bg:'#dde6c0'}};
const LEVELS=[
 {map:'tuzla',id:'jezera',name:'Panonska jezera',mode:'race',laps:2,sky:'dan',lc:5,txt:'Oko jezera i uz Jalu'},
 {map:'tuzla',id:'tito',name:'Maršala Tita',mode:'elim',sky:'dan',lc:5,txt:'Zadnji ispada svakih 25 sekundi',sam:'Tri kruga glavnom ulicom'},
 {map:'tuzla',id:'boric',name:'Borić i Bogumilska',mode:'dost',sky:'dan',lc:3,txt:'Dostavi ćevape na 8 adresa dok su topli'},
 {map:'tuzla',id:'brijeg',name:'Goli brijeg',mode:'race',laps:2,sky:'kisa',lc:3,txt:'Uskim ulicama po kiši'},
 {map:'tuzla',id:'istok',name:'Istok noću',mode:'elim',sky:'noc',lc:4,txt:'Ispadanje pod farovima',sam:'Tri kruga pod farovima'},
 {map:'tuzla',id:'grad',name:'Veliki krug grada',mode:'race',laps:2,sky:'noc',lc:5,txt:'Finale kroz cijeli grad'},
 {map:'tuzla',id:'malta',name:'Brčanska Malta',mode:'race',laps:2,sky:'dan',lc:4,txt:'Kroz kružni tok na Brčanskoj, pa Slavinovićima i nazad'},
 {map:'tuzla',id:'irac',name:'Irac i BCC',mode:'race',laps:1,sky:'dan',lc:4,txt:'Preko dva mosta, od Irca do BCC-a'},
 {map:'gornja',id:'carsija',name:'Čaršija',mode:'race',laps:2,sky:'dan',lc:3.4,txt:'Glavnom ulicom kroz čaršiju'},
 {map:'gornja',id:'bosanska',name:'Bosanska',mode:'elim',sky:'dan',lc:3,txt:'Kratak krug, zadnji ispada',sam:'Tri kratka kruga'},
 {map:'gornja',id:'potok',name:'Potok i Kruševac',mode:'dost',sky:'kisa',lc:3,txt:'Dostavi ćevape po kiši'},
 {map:'gornja',id:'gornja',name:'Velika Gornja Tuzla',mode:'race',laps:1,sky:'noc',lc:3,txt:'Noćno finale kroz sve mahale'}],MODE={race:'Trka',elim:'Ispadanje',dost:'Dostava',slob:'Slobodno',lud:'Ludilo',pol:'Poligon',aer:'Aerodrom',krug:'Preživljavanje',cist:'Bez ogrebotine'},samT=l=>!opt.riv&&(l.mode==='race'||l.mode==='elim');
// slobodna vožnja: isti putevi, bez trke; blago je na tačkama do kojih se može dovesti (12 porcija ćevapa, 6 koza)
// poligoni: zatvoren krug s betonskim blokovima, isti format kao mape grada
const PR=60;{const kr=(q,n)=>Array.from({length:n},(_,i)=>[q*cos(i/n*2*PI),q*sin(i/n*2*PI)]),blok=(q,a,b,c)=>[2.2,[[-b,-c],[b,-c],[b,c],[-b,c]].map(([x,y])=>[q*cos(a)-y*cos(a)-x*sin(a),q*sin(a)-y*sin(a)+x*cos(a)]),0,1];
 [['poligon',[0,1,2,3].map(i=>blok(27,PI/8+i*PI/2,4.5,1.6))],['poligon2',[...[0,1,2,3,4,5].map(i=>blok(34,PI/6+i*PI/3,3,1.5)),blok(0,0,2.6,2.6)]]].forEach(([k,b],n)=>MAPS[k]={name:'Poligon',bg:'#cfe0a8',pol:1,d:{paths:[],river:[],water:[],green:[],roads:[[2*PR,0,'',[[-.5,0],[.5,0]]]],buildings:b,trees:kr(PR+13,26).map(([x,y],i)=>[x*(1+(i*7%5)*.045),y*(1+(i*7%5)*.045),3+(i*5%4)*.7]),routes:{krug:kr(42,20)}}})}
// aerodrom: ravna pista, namjerno duža od prave. x ide niz pistu, y je lijevo i desno od sredine
const AL=3600,AW=17;{const kv=(x,y,w,h,v,k)=>[v,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],0,k],b=[];for(let i=0;i<4;i++){const x=180+i*900;b.push(kv(x,-74,96,22,9),kv(x+104,-70,15,15,26),kv(x+190,-72,42,26,11),kv(x+244,-72,42,26,11),kv(x+430,52,34,18,7),kv(x+520,56,24,16,6))}
 MAPS.aerodrom={name:'Aerodrom Tuzla',bg:'#b7d391',aer:1,d:{paths:[[[-120,-44],[AL+260,-44]]],river:[],water:[],green:[],roads:[[AW*2,0,'',[[-140,0],[AL+320,0]]]],buildings:b,trees:Array.from({length:150},(_,i)=>[i*27-120,(i&1?1:-1)*(88+i*37%23),3+(i*5%4)*.7]),routes:{pista:[[0,0],[AL+400,0],[AL+400,-1200],[-400,-1200],[-400,0]]}}}}
const FREE={tuzla:{map:'tuzla',id:'jezera',name:'Slobodna vožnja',mode:'slob',sky:'dan',lc:5},gornja:{map:'gornja',id:'carsija',name:'Slobodna vožnja',mode:'slob',sky:'dan',lc:3.4}};
const BLAGO={tuzla:[[798,-489],[897,651],[186,-507],[-630,867],[855,51],[-936,-507],[393,867],[471,-168],[-204,-507],[-243,840],[552,510],[-558,-507],[-606,537],[-948,-87],[54,-231],[-948,342],[780,-213],[-783,-300]],
 gornja:[[-1299,-378],[948,909],[-156,-1197],[948,-399],[-444,1299],[213,1080],[-684,-282],[543,453],[519,-762],[-102,-702],[-1077,63],[564,-117],[-1068,-750],[-183,984],[309,729],[-357,-219],[552,-441],[324,135]]},NC=12;
// poznata mjesta: [ključ, ime, opis, x, y, domet, izgled zgrade]
const MJESTA={tuzla:[['jezera','Panonska jezera','Slana jezera usred grada',-86,-33,80],['slobode','Trg slobode','Veliki trg u centru',-398,-20,75],['solni','Solni trg','Po soli je Tuzla dobila ime',-359,95,65],['kapija','Kapija','Sjećanje na 25. maj 1995.',-325,62,90],
 ['banja','Slana banja','Park na brdu i Kuća plamena mira',475,72,125],['turali','Turalibegova džamija','Zovu je i Poljska džamija',-91,312,35],['behram','Behram-begova džamija','Zovu je i Atik džamija',-560,-77,45],
 ['hram','Hram Uspenja Presvete Bogorodice','Pravoslavni hram u centru',-48,140,45,{church:'#4f8a78',wall:'#f3e2b4',roof:'#a8523f'}],['petar','Crkva sv. Petra i Pavla','Uz franjevački samostan',-706,113,50,{church:'#b9503f',wall:'#f7f0dc',roof:'#b9503f'}],
 ['poz','Narodno pozorište','Zavjesa se diže u centru grada',-253,290,40,{wall:'#f3dfae',roof:'#8f2f2a'}],['hotel','Hotel Tuzla','Orijentir na istoku grada',616,858,65,{wall:'#efe9dc',h:36}],['mell','Mellain','Staklo i visina',510,572,60,{wall:'#9cc6da',roof:'#a9b4bd'}],['malta','Brčanska Malta','Kružni tok na istoku grada',1333,533,60],['irac','Irac','Kvart na putu prema zapadu',-2100,-20,90],['bcc','BCC','Bingo City Center, tržni centar uz Bosne Srebrene',-2262,770,110],['muzej','Muzej istočne Bosne','Istorija ovog kraja',-505,-325,45,{wall:'#f0cf8a',roof:'#c95a45'}]],
 gornja:[['eko','Eko park','Zelenilo iznad mahala',729,-384,55],['stad','Stadion Kalinovac','Domaći teren',-217,773,85],['bijela','Bijela džamija','Na sjeveru mjesta',-107,-555,45],['zadr','Zadragačka džamija','Uz glavnu ulicu',71,-266,35],['skola','Osnovna škola','Uspori, škola!',-81,-128,35,{wall:'#f3c96b',roof:'#c95a45'}]]};
for(const k in MJESTA)MJESTA[k]=MJESTA[k].map(([id,n,d,x,y,rr,st])=>({id,n,d,x,y,rr,st}));
/* ---------- garaža ---------- */
const CARS=[{id:'golf',name:'Golf dvojka',price:0,pw:1,gp:1,nz:1,sh:0,txt:'Pouzdan u svemu'},{id:'zuti',name:'Žuti Golf 2',price:0,pw:.97,gp:1.05,nz:1.1,sh:5,boja:'#ffd60a',txt:'Troja vrata, čelične felge i crni branici'},{id:'fico',name:'Fićo',price:80,pw:.88,gp:1.1,nz:1.2,sh:1,txt:'Mali, lagan, lijepi se za cestu'},{id:'stojadin',name:'Stojadin',price:180,pw:1.05,gp:1.02,nz:1.5,sh:2,txt:'Nitro traje najduže'},{id:'mecka',name:'Mečka',price:380,pw:1.22,gp:1.02,nz:1.1,sh:3,txt:'Teška i jaka, za duge ulice'},{id:'reli',name:'Reli zvijer',price:700,pw:1.28,gp:1.14,nz:1.3,sh:4,txt:'Najbrža u Tuzli'}];
const UPS=[['m','Motor'],['g','Gume'],['n','Nitro']],UPC=[50,100,180],COL=['#e2402f','#3f8fd0','#f2c230','#4fae5a','#f4f2ec','#2f3440','#ee7fa4','#ee8a2e'];
const sv=Object.assign({salt:0,un:1,lv:0,own:['golf'],car:'golf',col:COL[0],up:{},best:{},st:{}},load('td-save')||{});if(!sv.best.jezera&&load('td-best'))sv.best.jezera=+load('td-best');
for(const c of CARS)if(!c.price&&!sv.own.includes(c.id))sv.own.push(c.id);
sv.vis??=[];sv.hid??={};sv.u??={tuzla:sv.un||1,gornja:1};sv.izz??={};
// mapa Tuzle je dobila dva levela na kraju: stari zapisi se pomjere, a ko je prošao finale odmah ima sljedeći
if((sv.v||1)<2){if(sv.lv>5)sv.lv+=2;if(sv.st.grad&&sv.u.tuzla===6)sv.u.tuzla=7;sv.v=2}
const inMap=i=>i-LEVELS.findIndex(l=>l.map===LEVELS[i].map),open=i=>inMap(i)<sv.u[LEVELS[i].map];
const save=()=>store('td-save',sv),upg=(id,k)=>sv.up[id]?.[k]||0,stats=id=>{const c=CARS.find(c=>c.id===id)||CARS[0];return{pw:c.pw*(1+.06*upg(id,'m')),gp:c.gp*(1+.035*upg(id,'g')),nz:c.nz*(1+.3*upg(id,'n')),sh:c.sh,c:c.boja||sv.col}}; // auto s poljem boja uvijek ostaje u toj boji
let LI=clamp(sv.lv|0,0,LEVELS.length-1),LVL=LEVELS[LI];const slob=()=>LVL.mode==='slob',pol=()=>LVL.mode==='pol',aer=()=>LVL.mode==='aer',krug=()=>LVL.mode==='krug',cist=()=>LVL.mode==='cist',izz=()=>krug()||cist(),cpOn=()=>LVL.mode!=='dost'&&!slob()&&!pol()&&!aer()&&!krug(),lms=()=>MJESTA[LVL.map]||[],sam=()=>field.length<2&&LVL.mode==='race'&&!MP.on,nadjeno=m=>sv.hid[m]??=[];const sky=()=>lud()?'dan':opt.sky==='auto'||MP.on||izz()?LVL.sky:opt.sky,laps=()=>izz()?1:MP.on?LVL.laps||1:opt.laps||LVL.laps||1,ZM={d:.78,n:1,b:1.5,v:2.15};

/* ---------- mapa ---------- */
const CG=16,walls=new Map,surf=new Map;
const ROOF=['#d9694f','#c95a45','#e08a63','#b9503f','#d97b5a'],FLAT=['#b9bfc6','#c9c3b8','#a9b4bd','#cfc9c0'],WALL=['#f4e6c8','#f0d2b6','#e8dfd2','#f2c9b8','#d6e0e2','#f3d98f'];
const pick=a=>a[rnd()*a.length|0];
// ulice su šire od stvarnih, ali se suze gdje su zgrade ili jezero blizu; svaki dio ima svoju širinu
const SIRE=1.42;
function siri(){const M=new Map,o=[];for(const p of[...blds.map(b=>b.pts),...water.filter(w=>w.n.startsWith('Pan')).map(w=>w.pts)])p.forEach((a,i)=>{const b=p[(i+1)%p.length];put(M,a,b,[a,b],14)});
  for(const[w,x,n,p]of MD.roads){if(x)continue;if(w<10||MAPS[LVL.map].pol||MAPS[LVL.map].aer){o.push({w,n,pts:p,...mk(p,0)});continue}
    const q=[];p.forEach((A,i)=>{const B=p[i+1];if(!B)return q.push(A);const k=max(1,Math.ceil(dist(A,B)/6));for(let j=0;j<k;j++)q.push([A[0]+(B[0]-A[0])*j/k,A[1]+(B[1]-A[1])*j/k])});
    const h=q.map(([x,y])=>{let d=w/2*SIRE;for(const[a,b]of cell(M,x,y))d=min(d,dist([x,y],near(x,y,a,b))-1.4);return max(w/2,d)});
    for(let i=1;i<h.length;i++)h[i]=min(h[i],h[i-1]+.3);for(let i=h.length-1;i--;)h[i]=min(h[i],h[i+1]+.3);
    const k=h.map(v=>max(w/2,floor(v*6)/6));for(let i=0;i<q.length-1;){const v=min(k[i],k[i+1]);let j=i+1;while(j<q.length-1&&min(k[j],k[j+1])===v)j++;const pts=q.slice(i,j+1);o.push({w:v*2,n,pts,...mk(pts,0)});i=j}}
  return o.sort((a,b)=>a.w-b.w)}
let umb=[];let MD,roads,paths,river,water,green,blds,trees,labels;
function buildMap(){MD=MAPS[LVL.map].d;paths=MD.paths.map(p=>mk(p,.4));river=MD.river.map(p=>mk(p,.8));
water=MD.water.map(([n,p])=>({n,pts:p,...mk(p,.8,1)}));green=MD.green.map(([k,p])=>({k,...mk(p,.8,1)}));
blds=MD.buildings.map(([h,p,mos,kup])=>{
  if(area(p)<0)p=p.slice().reverse();const A=area(p);let L=0,th=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length],d=dist(a,b);if(d>L)L=d,th=atan2(b[1]-a[1],b[0]-a[0])});
  const c=cos(th),s=sin(th),q=box(p.map(([x,y])=>[x*c+y*s,-x*s+y*c])),w=q[2]-q[0],l=q[3]-q[1],small=min(w,l),o={h,pts:p,b:box(p),k:1,wall:mos?'#f4f1ea':pick(WALL),A,mos,kup};if(kup)Object.assign(o,{wall:'#f4f2ec',roof:'#d9402f',ac:[]});else
  if(A/(w*l)>.86&&small<17&&h<=13){const un=(u,v)=>[u*c-v*s,u*s+v*c];
    o.pts=[un(q[0],q[1]),un(q[2],q[1]),un(q[2],q[3]),un(q[0],q[3])];if(w<l)o.pts.push(o.pts.shift());
    const[a,b2,c2,d]=o.pts,W=dist(a,b2),ins=rnd()<.6?small*.5/W:0,m1=[(a[0]+d[0])/2,(a[1]+d[1])/2],m2=[(b2[0]+c2[0])/2,(b2[1]+c2[1])/2];
    o.r=[[m1[0]+(m2[0]-m1[0])*ins,m1[1]+(m2[1]-m1[1])*ins],[m2[0]+(m1[0]-m2[0])*ins,m2[1]+(m1[1]-m2[1])*ins]];o.gable=!ins;o.rh=small*.32;o.roof=pick(ROOF)}
  else{o.roof=h<8&&A<260?pick(ROOF):pick(FLAT);o.ac=[];if(A>150)for(let i=0;i<40&&o.ac.length<min(5,A/140);i++){const x=o.b[0]+rnd()*(o.b[2]-o.b[0]),y=o.b[1]+rnd()*(o.b[3]-o.b[1]);if([[-2,-2],[2,-2],[2,2],[-2,2]].every(d=>inside(x+d[0],y+d[1],p)))o.ac.push([x,y])}}
  o.x=(o.b[0]+o.b[2])/2;o.y=(o.b[1]+o.b[3])/2;
  o.e=o.pts.map((a,i)=>{const b=o.pts[(i+1)%o.pts.length],d=dist(a,b)||1,nx=(b[1]-a[1])/d,ny=-(b[0]-a[0])/d;return{nx,ny,d,f:light(nx,ny)}});
  o.fl=max(1,Math.round(h/3));return o});
for(const l of lms()){let b=null,d=30;for(const o of blds){const q=inside(l.x,l.y,o.pts)?0:hypot(o.x-l.x,o.y-l.y);if(q<d)d=q,b=o}l.h=b?b.h:0;if(b&&l.st){Object.assign(b,{wall:l.st.wall,church:l.st.church});if(l.st.roof)b.roof=l.st.roof;if(l.st.h)b.h=max(b.h,l.st.h);b.fl=max(1,Math.round(b.h/3));l.h=b.h+(b.church?30:0)}if(l.id==='mell'&&b)for(const o of blds)if(o!==b&&inside(o.x,o.y,b.pts)){o.wall=b.wall;o.roof=b.roof;o.x=b.x;o.y=b.y;l.h=o.h} // toranj se crta iza podnožja
  if(b?.mos)l.h=24;else if(b?.r&&!b.church)l.h+=b.rh}
roads=siri();
trees=MD.trees.map(([x,y,r])=>({x,y,r:r*1.05,k:1,c:pick(['#6fae55','#7dbb5e','#5f9f52','#8cc268']),p:[1,.68,.36].map(m=>path(Array.from({length:14},(_,i)=>{const a=i/14*6.283,q=r*m*(1+J(.26));return[cos(a)*q,sin(a)*q]}),1))}));
labels=[];for(const o of MD.roads.filter(r=>!r[1]).map(([w,,n,p])=>({w,n,pts:p})).sort((a,b)=>b.w-a.w)){if(!o.n||o.w<10)continue;for(let s=0;s<o.pts.length-1;s++){const A=o.pts[s],B=o.pts[s+1],d=dist(A,B),x=(A[0]+B[0])/2,y=(A[1]+B[1])/2;let a=atan2(B[1]-A[1],B[0]-A[0]);if(abs(a)>PI/2)a+=PI;
  if(d<o.n.length||labels.some(l=>dist([l.x,l.y],[x,y])<(l.n===o.n?130:24)))continue;labels.push({n:o.n,x,y,a})}}}
// sjene zgrada: jedna unija po pločici
const SH=[.42,.5];
const shadow=(o,q)=>{const dx=SH[0]*o.h,dy=SH[1]*o.h;path(o.pts,1,q);path(o.pts.map(p=>[p[0]+dx,p[1]+dy]),1,q);
  o.pts.forEach((a,i)=>{const b=o.pts[(i+1)%o.pts.length];let z=[a,b,[b[0]+dx,b[1]+dy],[a[0]+dx,a[1]+dy]];if(area(z)<0)z.reverse();path(z,1,q)})};

/* ---------- podloga u keširanim pločicama ---------- */
const TS=100,tiles=new Map;let TR=9,TM=34;const setZoom=()=>{TR={d:8,n:9,b:13,v:17}[opt.zoom];TM={d:58,n:44,b:22,v:14}[opt.zoom];tiles.clear()};setZoom();
const noise=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),d=x.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=rnd()<.5?0:255;d.data[i+3]=rnd()*22}x.putImageData(d,0,0);return c})();
function tile(i,j){const K=i+','+j;let t=tiles.get(K);if(t){tiles.delete(K);tiles.set(K,t);return t}
  const c=document.createElement('canvas');c.width=c.height=TS*TR;const g=c.getContext('2d'),x0=i*TS,y0=j*TS,x1=x0+TS,y1=y0+TS,vis=(o,m)=>hit(o.b,x0,y0,x1,y1,m);
  g.scale(TR,TR);g.translate(-x0,-y0);g.lineJoin=g.lineCap='round';g.fillStyle=MAPS[LVL.map].bg;g.fillRect(x0,y0,TS,TS);
  for(const o of green)if(vis(o,2)){g.fillStyle=['#a9d08a','#e3a271','#f3deab'][o.k];g.fill(o.p);g.strokeStyle='#5c8a4a99';g.lineWidth=.22;g.stroke(o.p)}
  const rv=river.filter(o=>vis(o,12)),wt=water.filter(o=>vis(o,4));
  g.strokeStyle='#f1dca6';g.lineWidth=17;for(const o of wt)if(o.n.startsWith('Pan'))g.stroke(o.p);
  for(const[s,w,m]of[[INK,12.6,3.2],['#c9c5ba',12,2.6]]){g.strokeStyle=s;for(const o of rv){g.lineWidth=w;g.stroke(o.p)}for(const o of wt){g.lineWidth=m;g.stroke(o.p)}}
  g.strokeStyle=g.fillStyle='#74c0da';g.lineWidth=9.6;for(const o of rv)g.stroke(o.p);
  for(const o of wt){g.fillStyle='#74c0da';g.fill(o.p);g.save();g.clip(o.p);for(const[w,s]of[[14,'#8fd0e4'],[7,'#aadcea'],[2.4,'#d3eef4']]){g.strokeStyle=s;g.lineWidth=w;g.stroke(o.p)}g.restore();g.strokeStyle=INK;g.lineWidth=.2;g.stroke(o.p)}
  g.strokeStyle='#cdb693';g.lineWidth=1.7;for(const o of paths)if(vis(o,2))g.stroke(o.p);g.strokeStyle='#eaddc3';g.lineWidth=1.25;for(const o of paths)if(vis(o,2))g.stroke(o.p);
  const rs=roads.filter(o=>vis(o,o.w/2+8));
  for(const[s,m,n]of[[INK,4.5,.7],['#dedbd3',4,.3],[INK,.5,-9],['#7d7f88',0,-9]]){g.strokeStyle=s;for(const o of rs){const w=o.w+(o.w>=10?m:n);if(w<=0||(o.w<10&&n===-9))continue;g.lineWidth=w;g.stroke(o.p)}
    if(m===4)for(const o of rs)if(o.w<10){g.strokeStyle=o.w===7?'#ecd9bf':'#9a9ba1';g.lineWidth=o.w;g.stroke(o.p)}}
  for(const[s,n]of[['#f1efe8',.9],['#7d7f88',1.45]]){g.strokeStyle=s;for(const o of rs)if(o.w>=10){g.lineWidth=o.w-n;g.stroke(o.p)}}
  g.lineCap='butt';for(const o of(rubnik??=rubnici()))if(vis(o,2)){g.strokeStyle='#fbfaf6';g.lineWidth=1.15;g.stroke(o.p);g.strokeStyle='#d9402f';g.setLineDash([2,2]);g.stroke(o.p);g.setLineDash([])}
  if(MD.krug)otok(g,x0,y0,x1,y1);if(aer())aerPista((x,y,w,h,c)=>{if(x<x1&&x+w>x0&&y<y1&&y+h>y0){g.fillStyle=c;g.fillRect(x,y,w,h)}});
  // start
  const S=at(0);if(!pol()&&!aer()&&!krug()&&hit([S.x,S.y,S.x,S.y],x0,y0,x1,y1,14)){g.save();g.translate(S.x,S.y);g.rotate(S.a);const nl=Math.round(rub(0,-1)/1.1),nd=Math.round(rub(0,1)/1.1);for(let a=0;a<3;a++)for(let b=-nl;b<nd;b++){g.fillStyle=(a+b)&1?INK:'#fff';g.fillRect(a*1.1,b*1.1,1.1,1.1)}g.restore()}
  const q=new Path2D;for(const o of blds)if(vis(o,22))shadow(o,q);g.fillStyle='#2b2a3338';g.fill(q);
  const n=g.createPattern(noise,'repeat');n.setTransform(new DOMMatrix().scale(1/TR));g.fillStyle=n;g.globalAlpha=.22;g.fillRect(x0,y0,TS,TS);
  tiles.set(K,c);if(tiles.size>TM)tiles.delete(tiles.keys().next().value);return c}

// ostrvo kružnog toka: ivičnjak, trava i isprekidana linija na ulazima
const OTR=14.7;
function otok(g,x0,y0,x1,y1){const k=MD.krug;if(!hit([k.x,k.y,k.x,k.y],x0,y0,x1,y1,34))return;const c=(q,f,w)=>{g.beginPath();g.arc(k.x,k.y,q,0,7);g.fillStyle=f;g.fill();if(w){g.strokeStyle=INK;g.lineWidth=w;g.stroke()}};
  g.lineCap='butt';g.strokeStyle='#fbfaf6';g.lineWidth=.45;g.setLineDash([1.5,1.3]);for(const u of k.ul){const p=u.at(-1),a=atan2(p[1]-k.y,p[0]-k.x);g.beginPath();g.arc(k.x,k.y,k.R+7.3,a-.17,a+.17);g.stroke()}g.setLineDash([.9,2.4]);g.globalAlpha=.5;g.beginPath();g.arc(k.x,k.y,k.R+.2,0,7);g.stroke();g.globalAlpha=1;g.setLineDash([]);
  c(OTR,'#dedbd3',.25);c(OTR-.9,'#a9d08a',.18);c(6.4,'#e9c65a',.15);c(5.2,'#d9694f',.15);c(4,'#a9d08a',.15);g.lineCap='round'}

/* ---------- staza ---------- */
// rub asfalta lijevo (-1) ili desno (1) od sredine staze
let rubnik=null;const uAsf=(x,y)=>min(...cell(surf,x,y).map(s=>dist([x,y],near(x,y,s.a,s.b))-s.w),99);
function rub(s,z,m=15){for(let o=2;o<m;o+=.4){const p=at(s,o*z);if(uAsf(p.x,p.y)>-.3)return o}return m}
// crveno-bijeli rubnici na unutrašnjoj strani krivina
function rubnici(){const o=[];if(!R||aer()||krug())return o;if(pol())return[mk(Array.from({length:121},(_,i)=>[(PR-.8)*cos(i/60*PI),(PR-.8)*sin(i/60*PI)]),0)];let c=[],z=0;const kraj=()=>{if(c.length>4)o.push(mk(c,0));c=[]};
  for(let s=0;s<LEN;s+=1.5){const k=turn(at(s-9).a,at(s+9).a)/18,q=abs(k)>.022?Math.sign(k):0,e=q?rub(s,q,13):13,p=q&&at(s,(e-.5)*q),v=q&&e<13;if(!v||q!==z||c.length&&dist(c.at(-1),[p.x,p.y])>4)kraj();z=q;if(v&&!(c.length&&dist(c.at(-1),[p.x,p.y])<.5))c.push([p.x,p.y])}kraj();return o}
let R,cum,LEN,N,DS,VM;const mod=s=>((s%LEN)+LEN)%LEN;
function loadTrack(){R=MAPS[LVL.map].d.routes[LVL.id];if(!aer())for(let t=0;t<3;t++)R=R.flatMap((a,i)=>{const b=R[(i+1)%R.length];return[[a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]]});
cum=[0];R.forEach((a,i)=>cum.push(cum[i]+dist(a,R[(i+1)%R.length])));LEN=cum.at(-1);
  N=Math.ceil(LEN/3);DS=LEN/N;VM=Array.from({length:N},(_,i)=>min(37,Math.sqrt(7.2/max(.0001,abs(turn(at(i*DS-8).a,at(i*DS+8).a))/16))));
  for(let k=2*N;k--;)VM[k%N]=min(VM[k%N],Math.sqrt(VM[(k+1)%N]**2+2*5*DS))}
function at(s,off=0){s=mod(s);let l=0,h=R.length;while(h-l>1){const m=(l+h)>>1;cum[m]<=s?l=m:h=m}const A=R[l],B=R[(l+1)%R.length],d=cum[l+1]-cum[l]||1,f=(s-cum[l])/d,a=atan2(B[1]-A[1],B[0]-A[0]);return{x:A[0]+(B[0]-A[0])*f-sin(a)*off,y:A[1]+(B[1]-A[1])*f+cos(a)*off,a}}
loadTrack();
/* ---------- mreža za sudare i podlogu ---------- */
let riverW=[],bridges=[];
function put(M,a,b,o,m){for(let i=floor((min(a[0],b[0])-m)/CG);i<=floor((max(a[0],b[0])+m)/CG);i++)for(let j=floor((min(a[1],b[1])-m)/CG);j<=floor((max(a[1],b[1])+m)/CG);j++){const K=i*4096+j;(M.get(K)||M.set(K,[]).get(K)).push(o)}}
const cell=(M,x,y)=>M.get(floor(x/CG)*4096+floor(y/CG))||[];
function buildGrid(){walls.clear();surf.clear();for(const p of[...blds.map(o=>o.pts),...water.filter(o=>o.n.startsWith('Panonsko')).map(o=>area(o.pts)<0?o.pts.slice().reverse():o.pts)])p.forEach((a,i)=>{const b=p[(i+1)%p.length],d=dist(a,b);if(d>.05)put(walls,a,b,{a,b,d,nx:(b[1]-a[1])/d,ny:-(b[0]-a[0])/d},3)});
  if(MD.krug){const{x,y}=MD.krug,t=i=>[x+OTR*cos(i*PI/12),y+OTR*sin(i*PI/12)];for(let i=0;i<24;i++){const a=t(i),b=t(i+1),d=dist(a,b);put(walls,a,b,{a,b,d,nx:(b[1]-a[1])/d,ny:-(b[0]-a[0])/d},3)}}
for(const o of roads)if(o.w!==7)for(let i=0;i<o.pts.length-1;i++)put(surf,o.pts[i],o.pts[i+1],{a:o.pts[i],b:o.pts[i+1],w:o.w/2},max(12,o.w/2+4));
  trees=trees.filter(t=>cell(surf,t.x,t.y).every(s=>dist([t.x,t.y],near(t.x,t.y,s.a,s.b))>s.w+1.2));
  // rijeka: zid po sredini toka, otvoren samo gdje je cesta stvarno prelazi
  const br=[];for(const rv of MD.river)for(let i=0;i<rv.length-1;i++){const[a,b]=[rv[i],rv[i+1]],ux=b[0]-a[0],uy=b[1]-a[1];for(const o of roads)if(o.w!==7)for(let j=0;j<o.pts.length-1;j++){const c=o.pts[j],d=o.pts[j+1],vx=d[0]-c[0],vy=d[1]-c[1],D=ux*vy-uy*vx;if(!D)continue;
    const t=((c[0]-a[0])*vy-(c[1]-a[1])*vx)/D,u=((c[0]-a[0])*uy-(c[1]-a[1])*ux)/D;if(t>=0&&t<=1&&u>=0&&u<=1)br.push([a[0]+ux*t,a[1]+uy*t,min(38,(o.w/2+2.5)/max(.3,abs(D)/(hypot(ux,uy)*hypot(vx,vy))))])}}
  umb=[];for(const o of water)if(o.n.startsWith('Pan')){const sg=area(o.pts)<0?-1:1;let left=6;o.pts.forEach((a,i)=>{const b=o.pts[(i+1)%o.pts.length],d=dist(a,b)||1,ux=(b[0]-a[0])/d,uy=(b[1]-a[1])/d;let t=left;for(;t<d;t+=13){const x=a[0]+ux*t+uy*5.2*sg,y=a[1]+uy*t-ux*5.2*sg;if(cell(surf,x,y).every(s=>dist([x,y],near(x,y,s.a,s.b))>s.w+3.5)&&!blds.some(q=>inside(x,y,q.pts))&&!water.some(q=>inside(x,y,q.pts)))umb.push({x,y,c:['#e2402f','#3f8fd0','#f2c230','#4fae5a'][umb.length%4]})}left=t-d})}
  riverW=[];for(const rv of MD.river)for(let i=0;i<rv.length-1;i++){const a=rv[i],b=rv[i+1],n=Math.ceil(dist(a,b)/3);for(let k=0;k<n;k++){const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],q=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n];
    if(br.some(z=>hypot((p[0]+q[0])/2-z[0],(p[1]+q[1])/2-z[1])<z[2]))continue;const w={a:p,b:q,d:1,nx:0,ny:0,two:1};riverW.push(w);put(walls,p,q,w,3)}}bridges=br}
let curMap=LVL.map;
const near=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return[a[0]+dx*t,a[1]+dy*t]};
buildMap();buildGrid();
const onRoad=(x,y)=>cell(surf,x,y).some(s=>dist([x,y],near(x,y,s.a,s.b))<s.w+.3);

let wet=1;
/* ---------- fizika: dva točka (bicycle), klizanje guma, prenos težine ---------- */
const M=1150,IZ=1750,LA=1.2,LB=1.35,WB=LA+LB,G=9.81;
const smax=c=>c.fine?min(.7,WB*16.5*c.gp/max(c.u*c.u,1)+.035):.62/(1+c.u*c.u/260)+.045;
// uzbrdica i nizbrdica: samo u trkama i vožnji bez ogrebotine, na stvarnom terenu grada
let TER=null;const nagib=(x,y,a)=>{if(!TER)return 0;const C=cos(a)*2.5,S=sin(a)*2.5;return(visina(TER,x+C,y+S)-visina(TER,x-C,y-S))/5};
function phys(c,h){const n=c.in,fine=c.fine,nos=n.nos||c.pad>0;
  const sm=smax(c);{const q=(fine?5:3)*h;c.st+=clamp(n.st*sm-c.st,-q,q)};
  const road=c.road,mu=(road?(fine?1.65:1.08):(fine?.8:.62))*c.gp*wet,su=Math.sign(c.u);let F=0,B=0;
  if(n.br&&c.u<.6&&!n.th){F=c.u>-7?-3600:0}else{F=n.th*c.pw*min(7200,(c.civ?60000:112000)/max(c.u,4))*(nos?1.5:1);if(c.u<-.4&&n.th){F=0;B=8000}if(n.br)B=n.br*M*G*.95*mu}
  const Fz=M*G,zf=clamp(Fz*LB/WB-c.ax*M*.22,Fz*.2,Fz*.8),zr=Fz-zf;
  let Fx=F-su*B*min(1,abs(c.u))-(c.draft?.22:.42)*c.u*abs(c.u)-(road?170:2100)*Math.tanh(c.u);if(n.hb)Fx-=su*3800*mu*min(1,abs(c.u));if(TER&&(n.th||abs(c.u)>1.2)){const k=nagib(c.x,c.y,c.a);Fx-=M*G*k/Math.sqrt(1+k*k)} // u mjestu auto drži ručna
 
  const rmax=mu*zr;c.spin=clamp(abs(F)*(fine?.3:.8)/rmax,0,.93);const kx=max(c.spin,min(.8,B*(fine?.2:.4)/rmax)),mr=mu*Math.sqrt(1-kx*kx*.75)*(n.hb?(fine?.66:.42):fine?1.35:1);
  if(abs(c.u)>3){const af=atan2(c.v+LA*c.r,abs(c.u))-c.st*su,ar=atan2(c.v-LB*c.r,abs(c.u)),yf=-mu*zf*sin(1.5*Math.atan(8.5*af)),yr=-mr*zr*sin(1.45*Math.atan(9.5*ar));
    c.sl=abs(ar);const du=(Fx-yf*sin(c.st))/M+c.v*c.r,dv=(yf*cos(c.st)+yr)/M-c.u*c.r;c.ax+=((Fx/M)-c.ax)*min(1,h*6);
    c.r+=(LA*yf*cos(c.st)-LB*yr)/IZ*h;c.r*=1-h*.5;if(fine&&!n.hb){c.r+=(clamp(c.u*Math.tan(c.st)/WB,-mu*G/abs(c.u),mu*G/abs(c.u))-c.r)*h*7;c.v*=1-h*7}c.u+=du*h;c.v+=dv*h}
  else{c.u+=Fx/M*h;if(!F&&abs(c.u)<.15)c.u=0;const r=c.u*Math.tan(c.st)/WB;c.r+=(r-c.r)*min(1,h*12);c.v+=(c.r*LB*.4-c.v)*min(1,h*9);c.sl=abs(c.v)>.8?.3:0;c.ax*=1-h*6}
  c.a+=c.r*h;const C=cos(c.a),S=sin(c.a);c.x+=(c.u*C-c.v*S)*h;c.y+=(c.u*S+c.v*C)*h}
const wv=c=>[c.u*cos(c.a)-c.v*sin(c.a),c.u*sin(c.a)+c.v*cos(c.a)],setv=(c,X,Y)=>{c.u=X*cos(c.a)+Y*sin(c.a);c.v=-X*sin(c.a)+Y*cos(c.a)};
function bump(c,ox,oy,nx,ny,d,e){c.x+=nx*d;c.y+=ny*d;let[X,Y]=wv(c);const vn=X*nx+Y*ny;if(vn<0){const tx=-ny,ty=nx,vt=X*tx+Y*ty;X=tx*vt*.97-nx*vn*e;Y=ty*vt*.97-ny*vn*e;setv(c,X,Y);c.r+=clamp((ox*ny-oy*nx)*-vn*.09,-1.5,1.5);if(-vn>4){c.hit=max(c.hit,min(1,-vn/14));for(let i=0;i<5;i++)puff(c.x+ox,c.y+oy,.5)}}}
function collide(c){for(const k of[1.75,0,-1.75]){const ox=cos(c.a)*k,oy=sin(c.a)*k,x=c.x+ox,y=c.y+oy;let bd=1.25,B=null;
  for(const w of cell(walls,x,y)){const q=near(x,y,w.a,w.b),dx=x-q[0],dy=y-q[1],d=hypot(dx,dy),s=dx*w.nx+dy*w.ny;
    if(!w.two&&s<0&&s>-1.6&&abs(d+s)<.05){if(s<bd)bd=s,B=[w.nx,w.ny]}else if((w.two||s>=0)&&d<bd&&d>1e-4)bd=d,B=[dx/d,dy/d]}
  if(B)bump(c,ox,oy,B[0],B[1],1.25-bd,.25)}}
// ivičnjak: auto ne može dalje od trotoara (pješačke zone nisu cesta)
function rail(c){for(const k of[1.6,-1.6]){const ox=cos(c.a)*k,oy=sin(c.a)*k,x=c.x+ox,y=c.y+oy;let e=1e9,nx=0,ny=0;
  for(const s of cell(surf,x,y)){const q=near(x,y,s.a,s.b),dx=q[0]-x,dy=q[1]-y,d=hypot(dx,dy);if(d-s.w<e){e=d-s.w;nx=dx/(d||1);ny=dy/(d||1)}}
  if(e<.9||e>1e8)continue;const p=min(e-.9,.4);c.x+=nx*p;c.y+=ny*p;let[X,Y]=wv(c);const vn=X*nx+Y*ny;
  if(vn<0){X=(X-nx*vn*1.12)*.998;Y=(Y-ny*vn*1.12)*.998;setv(c,X,Y);c.r+=clamp((ox*ny-oy*nx)*-vn*.1,-.9,.9);if(vn<-5){c.hit=max(c.hit,min(.5,-vn/24));puff(x,y,.4)}}}}
function cars2(a,b){let z=false;for(const i of[1.6,-1.6])for(const j of[1.6,-1.6]){const ax=cos(a.a)*i,ay=sin(a.a)*i,bx=cos(b.a)*j,by=sin(b.a)*j,dx=a.x+ax-b.x-bx,dy=a.y+ay-b.y-by,d=hypot(dx,dy);
  if(d<2.4&&d>.01){z=true;const nx=dx/d,ny=dy/d,o=(2.4-d)/2,A=wv(a),B=wv(b),vn=(A[0]-B[0])*nx+(A[1]-B[1])*ny;a.x+=nx*o;a.y+=ny*o;b.x-=nx*o;b.y-=ny*o;if(vn<0){const I=-vn*.58;setv(a,A[0]+nx*I,A[1]+ny*I);setv(b,B[0]-nx*I,B[1]-ny*I);a.r+=clamp((ax*ny-ay*nx)*I*.06,-.8,.8);b.r-=clamp((bx*ny-by*nx)*I*.06,-.8,.8)}}}return z}

/* ---------- vozači ---------- */
const mkcar=(c,s,o,sk,name)=>({c,o,sk,name,s0:s,dir:1,fine:1,lane:o,lat:0,in:{th:0,br:0,st:0},nitro:.5,hit:0,pad:0,pw:1,gp:1,nz:1,sh:0});
const cars=[mkcar('#e2402f',-53,-3,1,'Ti'),mkcar('#3f8fd0',-8,3,1,'Mujo'),mkcar('#f2c230',-17,-3,.985,'Suljo'),mkcar('#4fae5a',-26,3,.97,'Fata'),mkcar('#9b62c4',-35,-3,.955,'Haso'),mkcar('#ee8a2e',-44,3,.94,'Zlata')],me=cars[0];
const civ=['#e9e9e4','#9aa4ad','#c9b48f','#6f8791','#d8d4c8','#8b6f66','#b7c4c9','#77806e'].map((c,i)=>({...mkcar(c,0,i&1?-3.7:3.7,1,''),civ:1,dir:i&1?-1:1}));
cars.forEach((c,i)=>c.sh=[0,3,2,1,0,4][i]);civ.forEach((c,i)=>c.sh=[3,0,2,1,3,0,2,3][i]);const spica=[...civ,...Array.from({length:16},(_,i)=>({...civ[i%8],c:['#d9d2c2','#5f7487','#a8584a','#8fa28d','#46505c','#c7a86a','#7a8fa6','#ece8de'][(i*3+(i>>3))%8],o:i&1?-3.7:3.7,dir:i&1?-1:1,in:{th:0,br:0,st:0},sh:[3,0,2,1][i%4]}))];let all=cars,field=cars;const civS=()=>cist()?spica:civ;const wrap=d=>mod(d+LEN/2)-LEN/2;
function place(c,s,o){c.kr=0;const p=at(s,o);Object.assign(c,{x:p.x,y:p.y,a:p.a+(c.dir<0?PI:0),u:0,v:0,r:0,st:0,ax:0,sl:0,spin:0,s:mod(s),stuck:0,road:true,lp:null,lat:o,lane:o,pad:0})}
function track(c){let bs=c.s,bd=1e9,bp;for(let d=-12;d<=24;d+=2){const p=at(c.s+d*c.dir),q=hypot(p.x-c.x,p.y-c.y);if(q<bd)bd=q,bs=c.s+d*c.dir,bp=p}c.tot+=bs-c.s;c.s=mod(bs);c.off=bd;c.lat=-sin(bp.a)*(c.x-bp.x)+cos(bp.a)*(c.y-bp.y)}
// igrač: napredak se računa samo do sljedeće kontrolne tačke
let ci=1,cn=8,missed=false;const cpAt=i=>LEN*(i/cn),cpW=i=>vrata[((i%cn)+cn)%cn]??8,cpR=()=>cpW(ci)+5;let vrata=[];
let slN=0;
function trackMe(){const c=me;if(pol())return;if(aer()){c.tot=c.x;c.s=mod(c.x);c.lat=c.y;c.off=max(0,abs(c.y)-AW);missed=false;return}if(krug()){c.off=0;missed=false;return}if(slob()&&state!=='demo'){if(slN++%8)return;let bd=1e9,bs=0,bp;for(let s=0;s<LEN;s+=9){const p=at(s),q=hypot(p.x-c.x,p.y-c.y);if(q<bd)bd=q,bs=s,bp=p}c.s=c.tot=bs;c.off=bd;c.lat=-sin(bp.a)*(c.x-bp.x)+cos(bp.a)*(c.y-bp.y);if(bd>8)c.lat=bd;missed=false;return}
  const T=cpAt(ci),lo=ci===1?-60:cpAt(ci-1)-1;let bd=1e9,bs=c.tot,bp=at(c.tot);
  for(let s=lo;s<=T;s+=3){const p=at(s),q=hypot(p.x-c.x,p.y-c.y);if(q<bd)bd=q,bs=s,bp=p}
  c.off=bd;c.lat=-sin(bp.a)*(c.x-bp.x)+cos(bp.a)*(c.y-bp.y);if(bd<22)c.tot=clamp(bs+clamp(cos(bp.a)*(c.x-bp.x)+sin(bp.a)*(c.y-bp.y),-3,3),lo,T-.5);
  const p=at(T);if(hypot(p.x-c.x,p.y-c.y)<cpR()){c.tot=T;const k=ci%cn;if(k&&state==='race'){split[k]=+lapT.toFixed(2);razl=gh?.c?.[k]?lapT-gh.c[k]:null}ci++;missed=false;if(state==='race'&&LVL.mode!=='dost'&&!lud()&&(ci-1)%cn)beep(990,.12)}
  else{missed=false;if(bd>14)for(let d=25;d<170;d+=8){const p=at(T+d);if(hypot(p.x-c.x,p.y-c.y)<9){missed=true;break}}}
  c.s=mod(c.tot)}
const SK={l:.77,s:.87,t:1};
function ai(c,dt){const v=max(0,c.u),gr=c.civ&&cist();if(gr&&c.dir<0&&kSkr&&!c.kr&&c.s<kSkr.sb+3&&c.s>kSkr.sb-14)c.kr=1;if(gr&&c.kr){skrVozi(c);const d=wrap(c.s-me.s);c.stuck=v<1?c.stuck+dt:0;if(abs(d)>330||c.stuck>5&&abs(d)>110)spawn(c);return}let want=gr?traka(c.s,c.dir):c.civ?clamp(c.o,-LVL.lc+.3,LVL.lc-.3):c.o,lim=99;
  for(const q of all)if(q!==c){const ds=c.dir*wrap(q.s-c.s),oncoming=q.dir!==c.dir;if(ds<1||ds>(oncoming?55:12+v*.9)||abs(q.lat-c.lat)>2.9)continue;
    if(gr&&oncoming&&q===me&&ds<20&&abs(q.lat-c.lat)<2.5)lim=min(lim,Math.sqrt(max(0,ds-6.5)*7));if(c.civ){if(!oncoming&&ds<(gr?9+v:12))lim=min(lim,gr?max(0,Math.sqrt(max(0,ds-7)*7)+max(0,q.u)*.7):max(0,q.u-1))}else if(oncoming||q.u<v+1){want=q.lat>0?q.lat-4:q.lat+4;if(ds<8&&!oncoming)lim=min(lim,max(3,q.u))}}
  // saobraćaj se sklanja uz ivicu kad trkač dolazi iza ili je pored
  let mx=gr?9:LVL.lc;if(c.civ&&!gr&&all.some(q=>{if(q.civ)return false;const d=c.dir*wrap(q.s-c.s);return q.dir===c.dir?d<6&&d>-32:d>-6&&d<45})){mx=LVL.lc+1.3;want=Math.sign(c.o)*mx}
  c.lane+=(clamp(want,-mx,mx)-c.lane)*min(1,dt*2.2);
  const p=at(c.s+c.dir*(gr?4.5+v*.32:6+v*.5),c.lane),e=turn(c.a,atan2(p.y-c.y,p.x-c.x)),L=hypot(p.x-c.x,p.y-c.y);
  c.in.st=clamp(atan2(2*WB*sin(e),L)/smax(c)*1.12,-1,1);
  const top=gr?grTop(c):VM[floor(mod(c.s+3+v*.12)/DS)%N],gap=me.tot-c.tot,t=min(lim,c.civ?min(top,12):top*c.sk*(c===me?.95:SK[opt.diff]*(1+clamp(gap/350,-.3,.12))));
  c.in.th=v<t?min(1,(t-v)*.5):0;c.in.br=v>t+1?min(1,(v-t)*.3):0;c.in.hb=0;c.in.nos=!c.civ&&c!==me&&gap>15&&t>30&&v<t-3?1:0;
  c.stuck=v<1.2?c.stuck+dt:0;
  if(c.civ){const d=wrap(c.s-me.s);if(abs(d)>330||(c.stuck>5&&abs(d)>110)||c.off>30&&abs(d)>110)spawn(c)}
  else if(c.stuck>2.5||c.off>30)place(c,c.s+3,clamp(c.o,-2,2))}
function spawn(c,d=190+rnd()*120){if(cist()&&c.dir>0&&rnd()<.35)d=-d+60;for(let i=0;i<12;i++){if(all.every(q=>q===c||abs(wrap(q.s-me.s-d))>14)&&!(cist()&&kSkr&&c.dir<0&&mod(me.s+d)>kSkr.sa-6&&mod(me.s+d)<kSkr.sb+6))break;d+=15}place(c,me.s+d,cist()?traka(me.s+d,c.dir):clamp(c.o,-LVL.lc+.3,LVL.lc-.3));c.u=7}
// duh: snimak najboljeg kruga, 10 puta u sekundi. Prvi krug (start iz mjesta) i leteći krug imaju svoj snimak
let gh=null,ghP=null,rec=[],split=[],razl=null;const ghK=()=>'td-gh-'+LVL.id+(lap>1?'n':'1');
function loadGh(){gh=opt.duh&&!izz()&&!slob()&&!lud()&&!pol()&&!MP.on?load(ghK()):null;razl=null}
function saveGh(){const o=load(ghK());if(!o||lapT<o.t)store(ghK(),{t:+lapT.toFixed(2),p:rec,c:split,sh:me.sh})}
let lmCur=null,lmT=0,good=null,good0=null,goodT=0;
function istrazi(dt){lmT-=dt;for(const l of lms()){const d=hypot(l.x-me.x,l.y-me.y);if(l===lmCur){if(d>l.rr+30)lmCur=null}else if(d<l.rr&&!(lmCur&&hypot(lmCur.x-me.x,lmCur.y-me.y)<d)){lmCur=l;const nv=!sv.vis.includes(l.id);lmT=nv?4.5:3;$('lm').innerHTML=`<b>${l.n}</b><br>${l.d}`;if(nv){sv.vis.push(l.id);if(l.id==='kapija'){if(!sv.alb.includes('kapija'))sv.alb.push('kapija');$('lm').innerHTML+='<br>Sličica je u albumu'}else{sv.salt+=5;$('lm').innerHTML+='<br><span class="salt">Prvi put ovdje: +5 soli</span>';beep(740,.2)}save()}}}
  if(!slob())return;goodT+=dt;if(goodT>1.5&&me.u>3&&me.road){goodT=0;good0=good;good=[me.x,me.y,me.a]}
  const F=nadjeno(LVL.map),B=BLAGO[LVL.map];B.forEach(([x,y],i)=>{if(F.includes(i)||hypot(x-me.x,y-me.y)>4.6)return;F.push(i);const c=i<NC,n=F.filter(q=>q<NC===c).length;sv.salt+=c?10:20;if(F.length===B.length){sv.salt+=200;say('Sve je pronađeno! +200 soli',4);beep(1175,.6)}else say(c?`Ćevapi ${n}/${NC}, +10 soli`:`Koza ${n}/${B.length-NC}, +20 soli`,2);beep(880,.3);save()})}
const toplo=()=>{const F=nadjeno(LVL.map);let d=1e9;BLAGO[LVL.map].forEach(([x,y],i)=>{if(!F.includes(i))d=min(d,hypot(x-me.x,y-me.y))});return d>1e8?'Sve pronađeno':'Blago: '+(d<60?'vruće!':d<140?'toplo':d<280?'mlako':'hladno')};
let state='demo',cd=0,time=0,got=0,best=sv.best[LVL.id]||0,lapT=0,lap=1,msg='',msgT=0;
/* ---------- dodir: bez dugmadi na ekranu ---------- */
const ptr=new Map;const TK=()=>opt.view==='kos'?.71:1;let dirT=0,stick=null,nosT=false,revT=false,stuckT=0;
const tipT=()=>opt.kom==='dzo'?'Lijevo su gas i kočnica, desno je džojstik. '+(rotC()?'Povuci ga lijevo ili desno za skretanje.':'Povuci ga na stranu na koju auto treba ići.')+' Kočnica na mjestu je rikverc.':TIP[opt.kom];
const TIP={prst:'Drži prst na ekranu i povuci kud želiš da auto ide. Povuci nazad za kočnicu. Drugi prst je nitro.',pola:'Auto sam daje gas. Drži lijevu ili desnu stranu ekrana za skretanje, obje za kočnicu. Nitro: dodirni brzinu.',dug:'Vozi dugmadima na dnu ekrana.'};
const upT=e=>{ptr.delete(e.pointerId);if(stick?.id===e.pointerId)stick=null};
function bindTouch(){cv.addEventListener('pointerdown',e=>{if(!touch||state==='demo'||state==='end'||paused||opt.kom==='dug')return;e.preventDefault();audio();try{cv.setPointerCapture(e.pointerId)}catch{}ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});if((opt.kom==='prst'||opt.kom==='dzo'&&e.clientX>W*.42)&&!stick)stick={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY}});
  cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;if(stick?.id===e.pointerId){stick.x=p.x;stick.y=p.y;const dx=stick.x-stick.x0,dy=stick.y-stick.y0,d=hypot(dx,dy);if(d>64){stick.x0=stick.x-dx/d*64;stick.y0=stick.y-dy/d*64}}});
  for(const t of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(t,upT);cv.addEventListener('contextmenu',e=>e.preventDefault());$('s').addEventListener('pointerdown',()=>{if(touch&&state==='race')nosT=!nosT})}
function clearTouch(){ptr.clear();stick=null;nosT=revT=false}
function touchIn(n,dt){n.hb=0;let nos=nosT;
  if(opt.kom==='dzo'){nos=nos||!!key.n;n.th=key.u||nos?1:0;n.br=key.d?1:0;let want=0;if(stick){const dx=stick.x-stick.x0,dy=stick.y-stick.y0;
      if(rotC()){const q=clamp((abs(dx)-5)/43,0,1);want=Math.sign(dx)*q*(.45+.55*q)}
      else if(hypot(dx,dy)>10){let e=turn(me.a,atan2(dy/TK(),dx)+camA+PI/2);if(abs(e)>2.5&&dirT)e=abs(e)*dirT;else dirT=Math.sign(e);want=clamp((e*1.15-me.r*.16)/smax(me),-1,1);if(me.u<-.5)want=-want}}else dirT=0;
    n.st+=clamp(want-n.st,-dt*11,dt*11)}
  else if(opt.kom==='prst'){n.th=n.br=0;let want=0;if(stick){const dx=stick.x-stick.x0,dy=stick.y-stick.y0,d=hypot(dx,dy);
      if(d>12){const e=turn(me.a,atan2(dy/TK(),dx)+(camA+PI/2));if(abs(e)>2.25)revT=true;else if(abs(e)<1.7)revT=false;
        if(revT){n.br=1;want=me.u>1?0:-Math.sign(e)}else{want=clamp((e*1.15-me.r*.16)/smax(me),-1,1);n.th=clamp((d-6)/38,.25,1);if(abs(e)>.75&&me.u>13){n.th=0;n.br=.55}}}}else revT=false;
    n.st+=clamp(want-n.st,-dt*11,dt*11);if(ptr.size>1)nos=true}
  else{let l=0,r=0;for(const p of ptr.values())p.x<W/2?l=1:r=1;const b=l&&r,t=b?0:r-l;n.st+=clamp(t-n.st,-dt*(t?8:12),dt*(t?8:12));n.br=b?1:0;n.th=b?0:1}
  n.nos=nos&&n.th&&me.nitro>0?1:0;if(me.nitro<=0)nosT=false;if(n.nos)me.nitro=max(0,me.nitro-dt*.28/me.nz)}
const key={},salt=[],pads=[],lamps=[],gates=[];let goat;
function props(){ci=1;missed=false;cn=aer()?1:LVL.mode==='dost'?8:max(5,Math.round(LEN/210));salt.length=pads.length=lamps.length=gates.length=0;const w=LVL.lc>=4;vrata=Array.from({length:cn},(_,i)=>clamp(min(rub(cpAt(i),1),rub(cpAt(i),-1)),5,14));
  for(let s=70;s<LEN-20;s+=95)for(let i=0;i<3;i++)salt.push({...at(s+i*7,(w?[-3,3]:[-2,2])[salt.length/3&1]),t:0});
  for(const f of LEN<1500?[.2,.7]:[.14,.32,.5,.7,.86]){let b=LEN*f;for(let d=-70;d<=70;d+=5)if(VM[floor(mod(LEN*f+d+20)/DS)%N]>VM[floor(mod(b+20)/DS)%N])b=LEN*f+d;pads.push(at(b,0))}
  for(let s=0,i=0;s<LEN;s+=42,i++)lamps.push(at(s,(i&1?1:-1)*(rub(s,i&1?1:-1)+2)));
  for(let s=LEN*.09;;s+=20){goat=at(s,rub(s,1)+5);if(s>LEN*.5||!blds.some(o=>inside(goat.x,goat.y,o.pts)))break}
  if(pol()){salt.length=pads.length=lamps.length=0;goat={x:0,y:-PR-7}}if(LVL.mode==='lud')ludProps();if(aer())aerProps();if(krug())salt.length=pads.length=0;if(cist())cistProps();bilProps();const K={l:1.6,s:1.32,t:1.17}[opt.diff];if(LVL.mode==='dost')for(let i=1;i<=8;i++){let t=0;for(let s=LEN*(i-1)/8;s<LEN*i/8;s+=DS)t+=DS/VM[floor(mod(s)/DS)%N];gates.push({s:LEN*i/8,t:t*K,...at(LEN*i/8)})}}
/* ---------- bilbordi: nova reklama = slika u slike/reklame + jedan red ovdje (i putanja u server.js) ---------- */
const REKLAME=[{f:'tuzlanski.png',bg:'#16283a',s:.8},{f:'m-cer.svg',bg:'#2b2d37',s:.76}];
for(const r of REKLAME){const c=r.c=document.createElement('canvas');c.width=624;c.height=240;const x=c.getContext('2d'),i=new Image;x.fillStyle=r.bg;x.fillRect(0,0,624,240);i.onload=()=>{const q=min(624*r.s/i.width,240*.66/i.height),w=i.width*q,h=i.height*q;x.imageSmoothingQuality='high';x.drawImage(i,(624-w)/2,(240-h)/2,w,h)};i.src='slike/reklame/'+r.f}
let bil=[];
// uz stazu, van asfalta, zgrada i vode; kod Kapije i Slane banje nema reklama
function bilProps(){bil=[];const dod=(x,y)=>bil.push({x,y,r:7,k:1,bil:REKLAME[bil.length%REKLAME.length]});if(slob()||pol())return;
  if(aer()){for(let x=70,i=0;x<AL+60;x+=150,i++){let z=x;while([...pre.filter(o=>o.v!=='bar'),...mlaz].some(o=>abs(o.x-z)<17))z+=6;const ap=((z-170)%900+900)%900<345;dod(z,(ap||i&1?1:-1)*(AW+10))}return}
  const mir=lms().filter(l=>l.id==='kapija'||l.id==='banja');
  for(let s=70,i=0;s<LEN-60;s+=60){const p=[i&1?1:-1,i&1?-1:1].flatMap(z=>[9.5,12,15].map(d=>at(s,z*(rub(s,z)+d)))).find(p=>uAsf(p.x,p.y)>8.3&&!blds.some(o=>hit(o.b,p.x,p.y,p.x,p.y,3))&&!water.some(o=>inside(p.x,p.y,o.pts))&&!MD.river.some(o=>o.some((a,i)=>i&&dist([p.x,p.y],near(p.x,p.y,o[i-1],a))<9))&&!lms().some(l=>hypot(l.x-p.x,l.y-p.y)<26)&&!mir.some(l=>hypot(l.x-p.x,l.y-p.y)<110)&&!bil.some(o=>hypot(o.x-p.x,o.y-p.y)<90));if(p){dod(p.x,p.y);i++;s+=150}}}
function bilbord(o){g.save();g.fillStyle='#2b2a3333';g.beginPath();g.ellipse(o.x+1,o.y+1,5.4,1.6,camA+PI/2,0,7);g.fill();bb(o.x,o.y);if(!KP)g.scale(1.3,1.3);g.strokeStyle=INK;g.lineWidth=.2;g.fillStyle='#7d8790';for(const x of[-4,3.5]){g.fillRect(x,-4.4,.5,4.4);g.strokeRect(x,-4.4,.5,4.4)}
  g.fillStyle='#55606a';g.fillRect(-6.5,-9.1,13.4,5.4);g.strokeRect(-6.5,-9.1,13.4,5.4);g.fillStyle='#f1f3f4';g.fillRect(-6.8,-9.4,13.4,5.4);g.strokeRect(-6.8,-9.4,13.4,5.4);g.drawImage(o.bil.c,-6.5,-9.1,12.8,4.92);g.restore()}
/* ---------- izazovi: preživi kružni tok (krug) i vožnja bez ogrebotine (cist) ---------- */
const IZAZOVI=[
 {k:'krug1',id:'malta',mode:'krug',name:'Preživi kružni tok',gdje:'Brčanska Malta',sky:'dan',cilj:60,gust:1,txt:'Špica na Brčanskoj. Vozi ukrug 60 sekundi, a da te niko ne udari'},
 {k:'cist1',id:'irac',mode:'cist',name:'Irac u špici',gdje:'Irac i BCC',sky:'dan',lc:4,txt:'Cijeli krug od Irca do BCC-a kroz gužvu, na vrijeme i bez ogrebotine'},
 {k:'cist2',id:'malta',mode:'cist',name:'Kasniš na posao',gdje:'Brčanska Malta',sky:'dan',lc:4,txt:'Kroz kružni tok i nazad u špici, na vrijeme i bez ogrebotine'},
 {k:'krug2',id:'malta',mode:'krug',name:'Kružni tok po kiši',gdje:'Brčanska Malta',sky:'kisa',cilj:75,gust:1.35,txt:'Mokro, više auta i manje strpljenja. Izdrži 75 sekundi'}],IZP=[15,40,70,120];
const izzLvl=i=>({map:'tuzla',lc:4,...IZAZOVI[i]}),izN={l:.8,s:1,t:1.25};let izI=0;
let izS=0,izK=0,izU=0,izT=0,izV=0,izP='',izG=0; // sekunde, krugovi, udarci, odgoda kraja, zaštita, prag poruke, kazna
// tok kroz krug: ulaz, luk suprotno od kazaljke, izlaz; tačke na svaki metar
let kt=[],kPut=null,kSp=0,kUl=-1;
function kPutevi(){const k=MD.krug,O=[];for(let u=0;u<4;u++)for(let i=0;i<4;i++){if(i===u)continue;const A=k.ul[u],B=k.iz[i],ug=p=>atan2(p[1]-k.y,p[0]-k.x),t0=ug(A.at(-1))-.3,n0=ug(B[0])+.3,sw=((t0-n0)%(2*PI)+2*PI)%(2*PI),r=k.R+(sw>2.7?-2.8:1.7);
    let p=[...A,...Array.from({length:Math.ceil(sw/.16)+1},(_,j,m=Math.ceil(sw/.16))=>{const a=t0-sw*j/m;return[k.x+r*cos(a),k.y+r*sin(a)]}),...B];const ul=A.at(-1),iz=B[0];
    for(let q=0;q<3;q++)p=[p[0],...p.slice(0,-1).flatMap((a,j)=>{const b=p[j+1];return[[a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]]}),p.at(-1)];
    const o=[p[0]];let l=0;for(let j=1;j<p.length;j++){let a=p[j-1];const b=p[j];let d=dist(a,b);while(l+d>=1){const f=(1-l)/d;a=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];o.push(a);d=dist(a,b);l=0}l+=d}
    const naj=z=>o.reduce((m,q,j)=>dist(q,z)<dist(o[m],z)?j:m,0);O.push({u,i,p:o,su:naj(ul),si:naj(iz),ug:ug(ul)-.12})}return O}
const kTac=(c,s)=>{const p=c.pt.p,i=clamp(s|0,0,p.length-2),f=clamp(s-i,0,1),a=p[i],b=p[i+1];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]};
const kStavi=c=>{const a=kTac(c,c.s-1.6),b=kTac(c,c.s+1.6);c.x=(a[0]+b[0])/2;c.y=(a[1]+b[1])/2;const n=atan2(b[1]-a[1],b[0]-a[0]);c.st=clamp(turn(c.a??n,n)*6,-.5,.5);c.a=n};
function kNovi(s=0){const P=kPut.filter(p=>p.u!==kUl),pt=P[rnd()*P.length|0],c={pt,s,u:8,c:spica[rnd()*24|0].c,sh:[0,1,2,3,0,2][rnd()*6|0],in:{},st:0,ck:0,pr:0,ner:rnd()<min(.7,(.4+izS*.005)*LVL.gust*izN[opt.diff]),tr:0,br:.92+rnd()*.2};kStavi(c);if([...kt,me].some(q=>hypot(q.x-c.x,q.y-c.y)<11))return;kUl=pt.u;kt.push(c)}
function izzStart(){izS=izK=izU=izT=izV=izG=0;izP='';kt=[];if(!krug()){left=cistRok();return}kPut??=kPutevi();kUl=-1;kSp=0;const p=at(48);Object.assign(me,{x:p.x,y:p.y,a:p.a});camA=me.a;for(let i=0;i<60&&kt.length<14;i++)kNovi(20+rnd()*170)}
function krugAuti(dt){const k=MD.krug,g=LVL.gust*izN[opt.diff],n=min(34,(17+izS*.2)*g);kSp-=dt;if(kSp<=0&&kt.length<n){kNovi();kSp=max(.4,1-izS*.009)/g}
  const V=min(11.5,8.2+izS*.035)*(sky()==='kisa'?.95:1),sve=[...kt,me];
  for(const c of kt){const{p,su,si}=c.pt,ul=su-c.s,un=c.s>su-2&&c.s<si;let lim=(ul>0?min(13,Math.sqrt(V*V+6*ul)):un?V:13)*c.br;
    // auto ispred, mjereno po vlastitoj putanji; nestrpljivi igrača primijete tek u zadnji čas
    const strp=c.pr>0;for(const o of sve){if(o===c)continue;const dx=o.x-c.x,dy=o.y-c.y,D2=dx*dx+dy*dy;if(D2>900)continue;const ja=o===me;if(ja&&c.ner&&D2>30)continue;const m=ja&&c.ner?6:5+c.u*1.35;
      for(let d=2.5;d<m;d+=1.5){const q=kTac(c,c.s+d);if(hypot(q[0]-o.x,q[1]-o.y)<(strp&&!ja?1.5:2.55)){const ov=max(0,o.u*cos(o.a-c.a));lim=min(lim,Math.sqrt(max(0,d-4.4)*8)+ov*.85);if(ja&&c.ner)lim=max(lim,6);break}}}
    // ulaz: propusti one u krugu. Nestrpljivi ne čekaju igrača
    if(ul>0&&ul<16&&!strp)for(const o of sve){const ja=o===me;if(o===c||ja&&c.ner||!ja&&o.pt.su>o.s)continue;const X=o.x-k.x,Y=o.y-k.y,q=hypot(X,Y);if(q>k.R+8||!ja&&o.s>o.pt.si-3)continue;const z=((atan2(Y,X)-c.pt.ug)%(2*PI)+2*PI)%(2*PI);if(z<(c.ner?.5:.85)||z>6.15){lim=min(lim,Math.sqrt(max(0,ul-3)*6));break}}
    if(c.ner&&ul>6&&ul<45&&kNaKrugu()){const z=((atan2(me.y-k.y,me.x-k.x)-c.pt.ug)%(2*PI)+2*PI)%(2*PI),tm=(z-.12)*k.R/max(4,me.u);if(z<3&&tm>.4)lim=min(lim,clamp(ul/tm,5,12.5))}
    c.u+=clamp(lim-c.u,-(c.ner?9:11)*dt,4.2*dt);c.u=max(0,c.u);c.in.br=lim<c.u-.6||c.u<.3?1:0;c.ck=c.u<.5?c.ck+dt:0;c.pr=c.ck>2.6?1.6:c.pr-dt;c.s+=c.u*dt;kStavi(c);
    if(c.ner&&!c.tr&&ul<22&&ul>0&&hypot(me.x-c.x,me.y-c.y)<48){c.tr=1;beep(415,.22,.05);beep(523,.22,.04)}}
  kt=kt.filter(c=>c.s<c.pt.p.length-3)}
function krugDodir(){for(const c of kt){if(abs(c.x-me.x)>6||abs(c.y-me.y)>6)continue;for(const i of[1.55,-1.55])for(const j of[1.55,-1.55]){const dx=me.x+cos(me.a)*i-c.x-cos(c.a)*j,dy=me.y+sin(me.a)*i-c.y-sin(c.a)*j,d=hypot(dx,dy);if(d<2.2){const[A,B]=wv(me);setv(me,A*.3+cos(c.a)*c.u*.6+dx/(d||1)*3,B*.3+sin(c.a)*c.u*.6+dy/(d||1)*3);me.r+=J(3);c.u=0;return c}}}return null}
const kNaKrugu=()=>{const k=MD.krug;return abs(hypot(me.x-k.x,me.y-k.y)-k.R)<8.5};
function izzKorak(dt){izV-=dt;if(state==='end'){if(krug()){krugAuti(dt);Object.assign(me.in,{th:0,br:1,st:0,nos:0,hb:0})}return}if(state!=='race')return;
  if(izT>0){Object.assign(me.in,{th:0,br:1,st:0,nos:0,hb:0});if(krug())krugAuti(dt);izT-=dt;if(izT<=0){izT=0;finish()}return}
  if(cist()){left-=dt;if(left<=0){left=0;finish()}return}
  krugAuti(dt);const k=MD.krug,x=me.x-k.x,y=me.y-k.y,q=hypot(x,y),[A,B]=wv(me),t=(A*y-B*x)/(q||1);
  if(kNaKrugu()&&t>4){const p=izS;izS+=dt;izK+=t/q*dt/(2*PI);for(const m of[20,40])if(p<m&&izS>=m){say(m===20?'20 sekundi, gužva raste!':'Još malo!',1.6);beep(m===20?660:880,.2)}izP=''}
  else izP=!kNaKrugu()?(total>5?'Sat stoji. Vrati se u kružni tok':'Uđi u kružni tok'):t<-2?'Pogrešan smjer!':'Sat stoji. Vozi ukrug!';
  if(izS>=LVL.cilj){izS=LVL.cilj;return finish()}
  if(krugDodir()){izU=1;izT=.9;shake=1;me.hit=1;beep(95,.45,.25);for(let i=0;i<9;i++)puff(me.x+J(3),me.y+J(3),.8);say('Udarac!',.9)}}
// bez ogrebotine: saobraćaj drži svoju stranu, a ona zavisi od širine ulice
let trD=[],trL=[];const TK6=6;
function cistProps(){const n=Math.ceil(LEN/TK6),f=(z,m)=>{let a=Array.from({length:n},(_,i)=>{const k=turn(at(i*TK6-9).a,at(i*TK6+9).a)/18*z;return min(clamp(rub(i*TK6,z,m+3)-2.7,2.4,m),k>.02?max(2.8,.55/k):m)});for(let q=0;q<4;q++)a=a.map((v,i)=>min(v,(a[(i+n-1)%n]+v+a[(i+1)%n])/3));return a};trD=f(1,4.6);trL=f(-1,9);skrProps()}
// auti iz suprotnog smjera kružni tok prolaze svojom stranom, kraćim lukom, a ne unazad po stazi
const KRUZNI={malta:[1332.8,532.6,23.5,30],irac:[-1213,-113,12,20]};let kSkr=null;
function skrProps(){kSkr=null;const K=KRUZNI[LVL.id];if(!K)return;const[X,Y,r0,m]=K;let sa=1e9,sb=-1;for(let s=0;s<LEN;s+=2){const p=at(s);if(hypot(p.x-X,p.y-Y)<m){sa=min(sa,s);sb=max(sb,s)}}if(sb<0)return;
  const A=at(sb+14,traka(sb+14,-1)),B=at(sa-14,traka(sa-14,-1)),a=atan2(A.y-Y,A.x-X),w=turn(a,atan2(B.y-Y,B.x-X)),n=9,p=[[A.x,A.y],...Array.from({length:n-2},(_,i)=>{const t=a+w*(i+1)/(n-1);return[X+r0*cos(t),Y+r0*sin(t)]}),[B.x,B.y]];kSkr={sa:sa-14,sb:sb+14,p}}
function skrVozi(c){const p=kSkr.p;while(c.kr<p.length&&hypot(p[c.kr][0]-c.x,p[c.kr][1]-c.y)<5.5)c.kr++;c.s=kSkr.sb-(kSkr.sb-kSkr.sa)*c.kr/p.length;c.off=0;c.lat=-40;if(c.kr>=p.length){c.kr=0;c.s=mod(kSkr.sa);c.lat=c.lane=traka(c.s,-1);return}
  const q=p[c.kr],v=max(0,c.u),e=turn(c.a,atan2(q[1]-c.y,q[0]-c.x));c.in.st=clamp(e*1.8,-1,1);let t=8;for(const o of all)if(o!==c){const dx=o.x-c.x,dy=o.y-c.y,f=dx*cos(c.a)+dy*sin(c.a),l=-dx*sin(c.a)+dy*cos(c.a);if(f>0&&f<13&&abs(l)<2.6)t=min(t,max(0,(f-6)*1.1))}
  c.in.th=v<t?min(1,(t-v)*.5):0;c.in.br=v>t+.6?min(1,(v-t)*.4):0;c.in.hb=c.in.nos=0}
// koliko brzo smije u krivinu, gledano u smjeru u kojem auto stvarno vozi
const grTop=c=>{let t=12;for(let d=0;d<28;d+=3.5)t=min(t,Math.sqrt((VM[floor(mod(c.s+c.dir*d)/DS)%N]*.7)**2+6*max(0,d-3)));return t};
const traka=(s,d)=>{const a=d>0?trD:trL;return(d>0?1:-1)*(a[floor(mod(s)/TK6)%(a.length||1)]??3)},cistRok=()=>LEN/13.5/{l:.88,s:1,t:1.08}[opt.diff];
function cistUdar(){if(state!=='race'||izV>0||izT>0)return;izV=2.5;izU++;shake=max(shake,.7);beep(130,.25,.18);if(izU>2){izT=.9;say('Treći udarac!',.9)}else say(izU===1?'Ogrebotina! Smiješ još jednu':'Još jedan udarac i gotovo je',1.8)}
const sek=v=>v.toFixed(1).replace('.',',')+' s';
function izzHud(){if(krug()){$('time').textContent=sek(max(0,LVL.cilj-izS));$('pos').textContent=`Krugova ${izK.toFixed(1).replace('.',',')}`;const b=sv.izz[LVL.k]?.b;$('best').textContent=b?`Najduže ${sek(b)}`:'Izdrži do nule';$('salt').textContent='Nitro';if(state==='race'&&izP&&msgT<=0)say(izP,.25)}
  else{$('time').textContent=sek(max(0,left));$('pos').textContent=`Udarci ${izU}/3`;$('best').textContent='Do cilja '+km(max(0,LEN-me.tot))}}
function krugMini(){for(const c of kt){const[x,y]=mx([c.x,c.y]);if(x<4||y<4||x>376||y>276)continue;mm.fillStyle=c.ner&&c.s<c.pt.su?'#ffcd28':'#a9c3cd';mm.beginPath();mm.arc(x,y,c.ner&&c.s<c.pt.su?8:6,0,7);mm.fill()}}
// uskličnik iznad auta koji ulazi, a neće stati
function krugVrh(vd){for(const c of kt)if(c.ner&&c.s<c.pt.su+4&&c.pt.su-c.s<45&&vd(c)){g.save();bb(...gore(c.x,c.y,4.6+sin(clock*9)*.25));g.fillStyle='#ffcd28';g.strokeStyle=INK;g.lineWidth=.22;g.beginPath();g.moveTo(0,-1.9);g.lineTo(1.9,1.3);g.lineTo(-1.9,1.3);g.closePath();g.fill();g.stroke();g.fillStyle=INK;g.fillRect(-.22,-.95,.44,1.25);g.fillRect(-.22,.55,.44,.42);g.restore()}}
function izzKraj(){const z=izz()&&LVL,K=krug();state='end';let st,t,d,b;if(K){b=izS;st=izS>=z.cilj?3:izS>=z.cilj*2/3?2:izS>=z.cilj/3?1:0;t=st>2?'Kružni tok je preživljen':`Izdržano ${sek(izS)}`;d=`Krugova: ${izK.toFixed(1).replace('.',',')}. `+(st>2?'Niko te nije udario.':`Za ${'★'.repeat(st+1)} treba ${Math.round(z.cilj*(st+1)/3)} s`)}
  else{const ok=izU<3&&left>0;b=ok?total:0;st=ok?3-izU:0;t=ok?(izU?'Stiže se na vrijeme':'Bez ijedne ogrebotine'):izU>2?'Previše udaraca':'Vrijeme je isteklo';d=ok?`Vrijeme ${fmt(total)}, udaraca: ${izU}`:`Do cilja je ostalo ${km(max(0,LEN-me.tot))}`}
  const o=sv.izz[z.k]??={s:0,b:0},rek=b>0&&(!o.b||(K?b>o.b:b<o.b));if(rek)o.b=+b.toFixed(2);o.s=max(o.s,st);const pay=Math.round(IZP[st]*(st?1:clamp(K?izS*3/z.cilj:me.tot/LEN,0,1))*izN[opt.diff])+got*2;sv.salt+=pay;save();res={ok:st>0,izz:1,t,d:d+(rek&&st<3?'. Novi rekord':''),pay};beep(st?880:220,.5);$('pause').hidden=true;for(const k in key)key[k]=0;show('end')}
const zvI=z=>'★'.repeat(sv.izz[z.k]?.s||0)+'☆'.repeat(3-(sv.izz[z.k]?.s||0));
function izzMeni(){const L=IZAZOVI[izI],o=sv.izz[L.k],K=L.mode==='krug';return`<div class="izbor"><div class="lv izz">${IZAZOVI.map((z,i)=>B('iz:'+i,`${z.mode==='krug'?'<svg viewBox="-6 -6 100 76" aria-hidden="true"><path d="M44 14a18 18 0 1 0 .1 0zM40 14V-2M48 14V-2M40 50V66M48 50V66M26 28H4M26 36H4M62 28H84M62 36H84"/></svg>':thumb({map:'tuzla',id:z.id})}<strong>${z.name}</strong><small>${z.gdje}</small><em>${zvI(z)}</em>`,`aria-pressed="${i===izI}"`)).join('')}</div>
  <section class="det" aria-label="O izazovu">${K?krugNacrt():nacrt('tuzla',L.id)}<h3>${L.name}</h3><p>${L.txt}.${o?.b?` ${K?'Najduže':'Najbrže'}: ${K?sek(o.b):fmt(o.b)}.`:''}</p><p class="uslov">${(K?[1,2,3].map(i=>`${'★'.repeat(i)} ${Math.round(L.cilj*i/3)} s`):['★★★ bez udarca','★★ jedan','★ dva']).map(x=>`<span>${x}</span>`).join('')}</p>${opcija('diff')}</section></div>`}
const krugNacrt=()=>{const k=MAP.krug;return nacrt('tuzla',0,[k.x-150,k.y-84,k.x+150,k.y+84])};
/* ---------- ludilo: 75 sekundi, bez drugih auta, staza dana ista za sve ---------- */
const lud=()=>LVL.mode==='lud',LT=75,G0=15;
const KARTE=[['jezera','Panonska jezera','jez','Tri slana jezera usred grada, napravljena od slane vode iz tuzlanskog podzemlja. Uz njih je i arheološki park sa sojenicama, po uzoru na naselje iz neolita.'],
 ['solni','Solni trg','sol','Ovdje se so vadila oko pet stoljeća, iz bunara dubokog oko 60 metara. Tuzla je po soli dobila i ime: na turskom je tuz so.'],
 ['slobode','Trg slobode','trg','Pješački trg u samom centru. Od njega se lako stigne do Korza, Solnog trga i starih čaršijskih ulica.'],
 ['kapija','Kapija','kap','25. maja 1995. granata je ovdje ubila 71 osobu, većinom mlade ljude. Mnogi su sahranjeni zajedno u Aleji mladosti na Slanoj banji. Taj dan je u Tuzli dan žalosti.'],
 ['banja','Slana banja','ban','Park na brdu iznad centra. Tu je i Aleja mladosti, gdje počivaju mladi stradali na Kapiji. Mjesto za šetnju, mir i sjećanje.'],
 ['turali','Turalibegova džamija','dz1','Džamija iz 16. stoljeća, obično se navodi 1572. godina. Tuzlaci je zovu i Poljska džamija. Ima kamenu munaru.'],
 ['behram','Behram-begova džamija','dz2','Zovu je Atik, a zbog oslikane unutrašnjosti i Šarena džamija. Smatra se najstarijom u Tuzli. Današnja zgrada je iz 1888. godine.'],
 ['hram','Hram Uspenja Presvete Bogorodice','cr1','Saborni pravoslavni hram, građen od 1874. do 1882. godine. Od 2007. je nacionalni spomenik Bosne i Hercegovine.'],
 ['petar','Crkva sv. Petra i Pavla','cr2','Katolička crkva uz franjevački samostan. S džamijama i pravoslavnim hramom dijeli isti mali centar grada.'],
 ['poz','Narodno pozorište','poz','Tuzlansko pozorište svoju priču počinje 1898. godine. Turistička zajednica ga navodi kao prvo pozorište u Bosni i Hercegovini.'],
 ['mell','Mellain','tow','Toranj visok oko 110 metara, najviša zgrada u Tuzli. Stoji na mjestu nekadašnjeg hotela Bristol, koji je srušen zbog slijeganja tla.'],
 ['hotel','Hotel Tuzla','hot','Veliki hotel na istoku centra. Ko dolazi u grad s te strane, teško ga može promašiti.'],
 ['muzej','Muzej istočne Bosne','muz','Osnovan 1947. godine, a današnje ime nosi od 1962. Čuva arheologiju, etnologiju i historiju ovog kraja.'],
 ['bijela','Bijela džamija','dz3','Zovu je i Balibegova. Prema istraživanju starih nišana, sagrađena je 1533. godine u Gornjoj Tuzli.'],
 ['zadr','Zadragačka džamija','dz1','Jedna od džamija Gornje Tuzle. Proizvodnja soli u Gornjoj i Donjoj Tuzli zapisana je još 1478. godine.'],
 ['skola','Gornja Tuzla','sko','Nekad je bila važnija nego što izgleda: 1573. godine ovdje je bilo sjedište tuzlanskog kadiluka.'],
 ['eko','Eko park','eko','Zeleni kutak na istoku Gornje Tuzle. Najbolje mjesto da se motor malo ohladi.'],
 ['stad','Stadion Kalinovac','sta','Domaći teren na jugu Gornje Tuzle, blizu Jale.']].map(([id,n,k,d])=>({id,n,k,d}));
sv.alb??=[];if(sv.vis.includes('kapija')&&!sv.alb.includes('kapija'))sv.alb.push('kapija');sv.dan??={zadnji:0,niz:0,rez:{},v:2};if(sv.dan.v!==2){sv.dan={zadnji:0,niz:0,rez:{},v:2};delete sv.ludR} /* v2: igrač sam vozi, stari rezultati ne važe */
// crtež za sličicu
function slika(k,on=1){const w=(x,y,a,b,n,m,c='#54708a')=>{let s='';for(let i=0;i<n;i++)for(let j=0;j<m;j++)s+=`<rect x="${x+i*a}" y="${y+j*b}" width="${a*.55}" height="${b*.5}" fill="${c}" stroke="none"/>`;return s},r=(x,y,a,b,c)=>`<rect x="${x}" y="${y}" width="${a}" height="${b}" fill="${c}"/>`,p=(d,c)=>`<path d="${d}" fill="${c}"/>`,o=(x,y,q,c)=>`<circle cx="${x}" cy="${y}" r="${q}" fill="${c}"/>`,dz=(z,t,m)=>r(112,18,8,66,'#fbfaf4')+p('M110 18L116 2L122 18Z',m)+r(108,34,16,4,'#e4e0d4')+r(42,56,58,30,z)+p('M46 56A25 25 0 0 1 96 56Z',t)+w(50,64,12,20,4,1),cr=(t,ob)=>r(40,52,56,34,'#f7f0dc')+p('M36 52L68 34L100 52Z',t)+r(98,30,18,56,'#f7f0dc')+(ob?p('M96 30Q94 18 107 8Q120 18 118 30Z',t):p('M95 30L107 6L119 30Z',t))+`<path d="M107 ${ob?8:6}v-7M104 ${ob?4:2}h6" stroke="#a8791c" stroke-width="2"/>`+w(48,62,14,20,3,1),dr=(x,y,q)=>r(x-2,y,4,q+12,'#6b4a34')+o(x,y-4,q,'#6fae55');
 const A={jez:o(128,22,11,'#ffcd28')+p('M0 62Q40 46 80 58T160 56V100H0Z','#f1dca6')+p('M14 78Q50 58 96 70T150 84Q90 104 14 78Z','#74c0da')+[[34,54,'#e2402f'],[76,50,'#3f8fd0'],[118,56,'#4fae5a']].map(([x,y,c])=>`<path d="M${x} ${y}v14"/>`+p(`M${x-12} ${y}A12 11 0 0 1 ${x+12} ${y}Z`,c)).join(''),
  sol:p('M22 86Q40 72 54 50Q66 28 80 28Q94 28 106 50Q120 72 138 86Z','#fff')+p('M80 28Q94 28 106 50Q120 72 138 86H100Q98 52 80 28Z','#dbe7ec')+[[44,78],[62,62],[74,76],[88,66],[78,46]].map(([x,y])=>r(x,y,5,5,'#cdeaf3')).join('')+p('M118 88L146 54L150 57L124 92Z','#b98a55')+p('M108 84L120 78L130 90L112 96Z','#8a959c'),trg:r(14,36,34,46,'#f0d2b6')+w(19,42,10,13,3,3)+r(112,30,34,52,'#f4e6c8')+w(117,37,10,13,3,3)+`<ellipse cx="80" cy="82" rx="30" ry="9" fill="#74c0da"/><path d="M80 80Q66 40 60 76M80 80Q94 40 100 76M80 80V46" fill="none" stroke="#fff" stroke-width="3"/>`,
  kap:`<path d="M80 88V52" stroke="#4f8a55" stroke-width="4"/>`+p('M80 74Q92 62 96 72Q90 80 80 78Z','#4f8a55')+p('M80 54C62 48 64 28 76 32C78 22 92 24 90 34C102 34 98 52 80 54Z','#f6f3ea'),ban:p('M0 88Q80 34 160 88V100H0Z','#8cc268')+r(70,56,20,16,'#cfd3d4')+p('M80 20Q98 42 88 56H72Q62 42 80 20Z','#e2402f')+p('M80 34Q90 46 85 56H75Q70 46 80 34Z','#ffcd28')+dr(28,66,12)+dr(132,66,12),
  dz1:dz('#f4e6c8','#7f9aa8','#5f7f8f'),dz2:dz('#f0cf8a','#c95a45','#5f7f8f'),dz3:dz('#fff','#e4ecef','#7f9aa8'),cr1:cr('#4f8a78',1),cr2:cr('#b9503f',0),poz:r(34,48,92,38,'#f3dfae')+p('M28 48L80 22L132 48Z','#8f2f2a')+[42,60,78,96,112].map(x=>r(x,52,7,34,'#fff')).join(''),tow:r(66,4,26,82,'#9cc6da')+w(70,9,8,8,3,9,'#e4f3f9')+r(36,64,92,22,'#7fb0c8')+w(42,69,12,10,7,1,'#e4f3f9'),
  hot:r(40,20,80,66,'#efe9dc')+w(47,27,12,11,6,5)+r(56,10,48,10,'#c9341f'),muz:r(30,42,100,44,'#f0cf8a')+p('M26 42L40 26H120L134 42Z','#c95a45')+w(38,52,18,20,2,1)+w(96,52,18,20,2,1)+p('M72 58H88L85 66Q96 76 86 86H74Q64 76 75 66Z','#b9503f'),
  sko:r(28,44,104,42,'#f3c96b')+p('M22 44L80 24L138 44Z','#c95a45')+w(36,54,16,16,2,2)+w(98,54,16,16,2,2)+r(72,62,16,24,'#6b4a34'),eko:dr(40,54,20)+dr(84,46,24)+dr(124,58,17)+p('M0 90Q80 74 160 90V100H0Z','#a9d08a'),sta:p('M10 88L38 46H122L150 88Z','#6fae55')+`<path d="M80 46V88M28 62H132" stroke="#fff"/><ellipse cx="80" cy="66" rx="16" ry="7" fill="none" stroke="#fff" stroke-width="2"/>`+r(52,32,56,14,'#c9c3b8')};
 return`<svg viewBox="0 0 160 100" aria-hidden="true" stroke="#2b2a33" stroke-width="1.6" stroke-linejoin="round">${r(-2,-2,164,104,k==='kap'?'#2f3440':'#cdeaf3')}${k==='kap'?'':r(-2,84,164,20,'#dbe6bd')}${on?A[k]:'<text x="80" y="66" text-anchor="middle" font-size="44" font-weight="800" fill="#2b2a3355" stroke="none">?</text>'}</svg>`}
const MODD=[['turbo','Turbo dan','sve ide još brže'],['rampe','Dan rampi','rampa na svakom ćošku'],['mjesec','Mjesečeva gravitacija','skokovi traju duplo duže'],['div','Dan divova','moći te često pretvore u diva'],['magnet','Magnetni dan','so sama leti u auto'],['zlato','Slana kiša','duplo više soli na cesti']];
const danBr=()=>{const d=new Date;return max(1,Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2026,11,24))/864e5)+1)};
const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function ludLvl(dan,sm,st=-1){const s=dan?dan*7919+13:sm??(Math.random()*1e9|0),q=rng(s),i0=dan?(dan*7+(dan/12|0))%LEVELS.length:q()*LEVELS.length|0,i=st>=0&&st<LEVELS.length?st:i0,l=LEVELS[i];return{i,map:l.map,id:l.id,lc:l.lc,mode:'lud',dan,seed:s,mod:MODD[dan?(dan*5+(dan/6|0))%6:q()*6|0],sky:'dan',name:dan?'Ludilo #'+dan:'Ludilo, vježba',gdje:l.name}}
const RANG=[[0,'Šetač'],[.65,'Taksista'],[.88,'Reli vozač'],[1.04,'Raketa'],[1.17,'Legenda Tuzle']],rang=q=>RANG.filter(r=>q>=r[0]).at(-1)[1],
 // koliko bi auto na ovoj stazi prešlo samo od sebe: rang se mjeri prema tome
 osnova=()=>{let t=0;for(let k=0;k<N;k++)t+=DS/min(35,VM[k]*(VM[k]<9?1.15:1.42));return LT*LEN/t},km=m=>(m/1000).toFixed(2).replace('.',',')+' km';
let kut=[],san=[],ramp=[],mrlja=[],dio=[],deb=[],trag=[],ef={},comb=0,combT=0,bod=0,air=0,s0L=0;
const imaMod=k=>lud()&&LVL.mod[0]===k;
function ludProps(){const q=rng(LVL.seed),w=LVL.lc>=4?4:2.4,U=(a,t,h)=>salt.push({...a,t:0,h:h||0});salt.length=pads.length=0;kut=[];san=[];ramp=[];mrlja=[];dio=[];deb=[];trag=[];ef={};comb=combT=bod=air=0;
  const brz=s=>{for(let d=0;d<75;d+=8)if(VM[floor(mod(s+d)/DS)%N]<24)return false;return true};
  let s=55;while(s<LEN-45){const r=q(),o=(q()<.5?-1:1)*(.55+q()*.45)*w;
    if((r<(imaMod('rampe')?.42:.2))&&brz(s)){ramp.push({...at(s,0),t:0});for(let i=1;i<7;i++)U(at(s+4+i*6,0),0,sin(i/7*PI)*4);s+=66}
    else if(r<.36){const z=q()<.5?0:w*.8,n=imaMod('zlato')?12:7;for(let i=0;i<n;i++)U(at(s+i*4,z?sin(i*.8)*z:o));s+=n*4+12}
    else if(r<.52){for(let i=0;i<2;i++)pads.push(at(s+i*11,o*.9));s+=30}
    else if(r<.7){for(const x of w>3?(o<0?[-4.5,1.5]:[-1.5,4.5]):[o<0?-2.6:2.6])kut.push({...at(s,x),t:0});s+=32}
    else if(r<.92){const n=w>3?5:3,g=q()*n|0;for(let j=0;j<2;j++)for(let i=0;i<n;i++)if(i!==g)san.push({...at(s+j*9,(i-(n-1)/2)*(w>3?2.7:2.5)),t:0,k:q()<.5?1:0});s+=34}
    else{mrlja.push({...at(s,o),t:0});s+=26}}
  const D=min(LEN*.92,2300);dio=[.24,.55,.86].map(f=>({...at(D*f,(q()<.5?-1:1)*(w>3?5:3)),t:0}))}
function komad(x,y,c,n,v=9){if(deb.length<140)for(let i=0;i<n;i++){const a=rnd()*6.28,u=v*(.4+rnd());deb.push({x,y,vx:cos(a)*u+me.u*cos(me.a)*.5,vy:sin(a)*u+me.u*sin(me.a)*.5,z:.6,vz:4+rnd()*7,c:Array.isArray(c)?pick(c):c,t:0,r:.25+rnd()*.45})}}
const SAR=['#e2402f','#ffcd28','#4fae5a','#3f8fd0','#ee7fa4','#9b62c4'];
function poen(n){comb++;combT=3.4;bod+=n*min(8,1+(comb/8|0))}
function moc(){if(aer())return aerMoc();const L=['raketa','div','magnet','krila','raketa'];if(imaMod('div'))L.push('div','div','div');if(MP.on&&MP.r.length)rank()*2>field.length?L.push('munja','munja','raketa'):L.push('ajvar','ajvar','ajvar');const k=pick(L);ef[k]={raketa:3.2,div:6,magnet:8,krila:0,ajvar:0,munja:0}[k];if(k==='ajvar'||k==='munja')mpBaci(k);if(k==='krila'){me.vz=12.5;me.z=max(me.z,.1)}say({raketa:'RAKETA!',div:'DIV!',magnet:'MAGNET!',krila:'KRILA!',ajvar:'AJVAR IZA TEBE!',munja:'MUNJA!'}[k],1);beep(520,.1);beep(780,.25);komad(me.x,me.y,SAR,14)}
// igrač drži volan, gas i kočnicu; igra samo skine ludu brzinu pred krivinu i blago ispravi auto kad se volan pusti
function ludVozi(n,dt){if(ef.raketa>0&&!n.br){n.th=1;n.nos=1}const boost=me.pad>0||n.nos,VK=d=>VM[floor(mod(me.s+d)/DS)%N];
  let vm=(boost?60:37+min(12,comb/3))*(imaMod('turbo')?1.14:1)*(.93+.07*me.pw0)*(ef.mali>0?.72:1);for(let d=0;d<90;d+=6){const w=VK(d),v=w*(w<9?1.35:boost?1.95:1.75);vm=min(vm,Math.sqrt(v*v+2*24*max(0,d-4)))}
  if(me.u>vm)me.u-=min(me.u-vm,46*dt);
  if(me.u>3&&me.z<=0){const e=turn(me.a,at(me.s+4).a);if(abs(n.st)<.15){if(abs(e)<.6&&me.off<13)me.a+=clamp(e*1.6,-.45,.45)*dt}else if([-4,4,12].some(d=>VK(d)<9))me.a+=n.st*1.3*dt}
  if(me.z>0)n.st*=.8;if(stuckT>1.1&&n.th){stuckT=0;back()}}
function ludKorak(dt){for(const k in ef)ef[k]-=dt;if((combT-=dt)<0)comb=0;
  const g=G0*(imaMod('mjesec')?.5:1);if(me.z>0||me.vz>0){me.vz-=g*dt;me.z+=me.vz*dt;air+=dt;if(me.z<=0){me.z=0;me.vz=0;if(air>.5){poen(Math.round(air*100));say(`Let ${air.toFixed(1).replace('.',',')} s`,.9);beep(300,.12);shake=.5;for(let i=0;i<8;i++)puff(me.x+J(3),me.y+J(3),.8)}air=0}}
  me.big=(me.big??1)+((ef.div>0?2:ef.mali>0?.55:1)-(me.big??1))*min(1,dt*7);
  const R=2.6*me.big,near2=(o,q)=>o.t<=0&&hypot(o.x-me.x,o.y-me.y)<q;for(const A of[kut,san,ramp,mrlja])for(const o of A)if(o.t>0)o.t-=dt;
  for(const o of ramp)if(me.z<.4&&near2(o,3.6)&&cos(me.a-o.a)>.5&&me.u>8){o.t=1;me.vz=9.4+me.u*.035;me.z=.1;air=0;say('HOP!',.6);beep(620,.2)}
  for(const o of kut)if(me.z<2.4&&near2(o,R)){for(const q of kut)if(q===o||!aer()&&hypot(q.x-o.x,q.y-o.y)<11)q.t=aer()?5:9;poen(25);moc()}
  for(const o of san)if(me.z<1.5&&near2(o,R)){o.t=14;poen(50);komad(o.x,o.y,o.k>1?(o.k===2?['#3f8fd0','#9b62c4','#f6f3ea']:['#ee8a2e','#fff']):o.k?['#4fae5a','#e2402f','#ff8a7a']:['#c9a36b','#8a6540'],9);beep(150+rnd()*60,.1,.1);if(!(ef.raketa>0||ef.div>0))me.u*=aer()?.8:.95;shake=max(shake,.3)}
  for(const o of mrlja)if(me.z<.3&&near2(o,2.6)){o.t=5;if(aer())aerUdar('Ajvar!',.55);else if(!(ef.raketa>0||ef.div>0)){me.vrti=1;me.u*=.72;say('Ajvar!',.8);beep(200,.3)}}
  for(const o of dio)if(!o.ok&&hypot(o.x-me.x,o.y-me.y)<2.9*me.big+(ef.magnet>0||imaMod('magnet')?4:0)){o.ok=1;poen(300);const n=dio.filter(x=>x.ok).length;say(n===3?'Sličica je cijela!':`Dio sličice ${n}/3`,1.4);beep(990,.15);beep(1320,.4);komad(me.x,me.y,SAR,26,12)}
  if(me.vrti>0)me.vrti=max(0,me.vrti-dt*1.5);trag.push([me.x-cos(me.a)*2.4,me.y-sin(me.a)*2.4,me.z,ef.raketa>0||me.in.nos||me.pad>0]);if(trag.length>34)trag.shift();
  for(const d of deb){d.t+=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.vz-=22*dt;d.z+=d.vz*dt;if(d.z<0){d.z=0;d.vz*=-.4;d.vx*=.6;d.vy*=.6}}deb=deb.filter(d=>d.t<1.5);
  if(aer())return;left-=dt;if(MP.on)left=min(left,(MP.kraj-performance.now())/1000);if(left<5&&left>0&&Math.ceil(left)!==lastB){lastB=Math.ceil(left);beep(440,.1)}if(left<=0)ludKraj()}
const predjeno=()=>max(0,me.tot-s0L);
function karta(){const L=KARTE.filter(k=>k.id!=='kapija'&&!sv.alb.includes(k.id));if(!L.length)return null;const k=pick(L);sv.alb.push(k.id);return k}
function ludKraj(){clearTouch();state='end';me.z=0;me.o=2;const m=Math.round(predjeno()),d=LVL.dan,prvi=d&&!sv.dan.rez[d],n=dio.filter(o=>o.ok).length,nove=[];let pay=10+got+Math.round(bod/250);
  if(prvi){sv.dan.niz=sv.dan.zadnji===d-1?sv.dan.niz+1:1;sv.dan.zadnji=d;sv.dan.rez[d]={m,b:bod,n,q:+(m/osnova()).toFixed(3)};for(const k in sv.dan.rez)if(k<d-30)delete sv.dan.rez[k];const k=karta();if(k)nove.push(k);else pay+=100}
  if(n===3){if(sv.bon!==danBr()){const k=karta();if(k){nove.push(k);sv.bon=danBr()}else pay+=60}else pay+=30}
  sv.ludR=max(sv.ludR||0,m);sv.salt+=pay;save();res={lud:1,ok:false,t:`${km(m)}, ${rang(m/osnova())}`,d:`${bod} bodova, dijelovi sličice ${n}/3`,pay,nove,prvi,dan:d,zad:n===3&&!nove.length&&sv.alb.length>0};if(MP.on)mpGotov({m,b:bod});beep(880,.5);$('pause').hidden=true;for(const k in key)key[k]=0;show(MP.on?'mp':'end')}
const kartaH=(k,vel)=>`<div class="kar${vel?' vel':''}">${slika(k.k)}<strong>${k.n}</strong>${vel?`<p>${k.d}</p>`:''}</div>`;
let kOpen=null;
function ludMeni(){const d=danBr(),l=ludLvl(d),r=sv.dan.rez[d],niz=sv.dan.zadnji>=d-1?sv.dan.niz:0,t=new Date,h=24-t.getHours()-(t.getMinutes()?1:0),mi=(60-t.getMinutes())%60;
  return`<div class="danas"><strong>Ludilo #${d}</strong><p>${MAPS[l.map].name}, ${l.gdje}<br>${l.mod[1]}: ${l.mod[2]}</p>${r?`<p class="big">${km(r.m)}, ${rang(r.q)}</p><p>Nova staza za ${h} h ${mi} min</p>`:'<p>Danas svi voze istu stazu. Važi samo prvi pokušaj, a nagrada je nova sličica.</p>'}</div>
  <div class="o">${r?B('podijeli','Podijeli rezultat','class="go"')+B('dan','Vozi opet, ne važi'):B('dan','Kreni','class="go"')}${B('vj','Vježba na drugoj stazi')}</div>
  <p>Niz dana: <b class="mb">${niz}</b> Sličice: <b class="mb">${sv.alb.length}/${KARTE.length}</b> Rekord: <b class="mb">${sv.ludR?km(sv.ludR):'nema'}</b></p>
  <p>Imaš ${LT} sekundi da stigneš što dalje. Drži gas i skreći. Hvataj kutije, skači preko rampi i skupi 3 dijela sličice.</p>`}
function albMeni(){const o=KARTE.find(k=>k.id===kOpen&&sv.alb.includes(k.id));return`<p>Skupljeno ${sv.alb.length} od ${KARTE.length}. Novu sličicu donosi dnevno ludilo, a još jednu na dan sva 3 dijela sa staze.</p>${o?kartaH(o,1):''}<div class="alb">${KARTE.map(k=>{const i=sv.alb.includes(k.id);return B('kar:'+k.id,`${slika(k.k,i)}<small>${i?k.n:k.id==='kapija'?UKLJUCENO.SLOBODNA?'Posjeti Kapiju u slobodnoj vožnji':'Osvoji zvjezdicu na stazi Maršala Tita':'Još nije pronađeno'}</small>`,`${i?'':'disabled'} aria-pressed="${k.id===kOpen}"`)}).join('')}</div>`}
async function podijeli(b){const d=danBr(),r=sv.dan.rez[d];if(!r)return;const T=`Vožnja, ludilo #${d}\n🏁 ${km(r.m)}, ${rang(r.q)}\n🧩 ${'🟨'.repeat(r.n)}${'⬜'.repeat(3-r.n)}  🔥 niz: ${sv.dan.niz}\nhttps://voznja.infinitycreative.agency/`;try{if(touch&&navigator.share)await navigator.share({text:T});else{await navigator.clipboard.writeText(T);b.textContent='Kopirano'}}catch(e){if(e.name!=='AbortError')b.textContent='Nije uspjelo'}}
/* crtanje */
function ludTlo(v){for(const o of mrlja)if(v(o)){g.fillStyle='#c9341fd0';g.strokeStyle='#7d1c10';g.lineWidth=.2;g.beginPath();for(let i=0;i<9;i++){const a=i/9*6.283,q=2.2+(i*37%5)*.18;g[i?'lineTo':'moveTo'](o.x+cos(a)*q,o.y+sin(a)*q)}g.closePath();g.fill();g.stroke()}
  for(const o of ramp)if(v(o)){const c=cos(o.a),s=sin(o.a),P=(u,w,h)=>[o.x+c*u-s*w+TU[0]*h*(tilt?1:0),o.y+s*u+c*w+TU[1]*h*(tilt?1:0)],W=3.6,h=2;g.strokeStyle=INK;g.lineWidth=.22;g.fillStyle='#2b2a3344';g.fill(path([P(3,-W,0),P(5,-W,0),P(5,W,0),P(3,W,0)],1));for(const w of[-W,W])poly([P(-3,w,0),P(3,w,0),P(3,w,h)],'#a83a2a',1);poly([P(3,-W,0),P(3,W,0),P(3,W,h),P(3,-W,h)],'#8f2f2a',1);
    for(let i=0;i<4;i++){const a=-3+i*1.5,b=a+1.5;poly([P(a,-W,(a+3)/6*h),P(b,-W,(b+3)/6*h),P(b,W,(b+3)/6*h),P(a,W,(a+3)/6*h)],i&1?'#fff':'#e2402f',1)}}
  if(trag.length>2&&!KP){g.lineCap='round';for(let i=1;i<trag.length;i++){const a=trag[i-1],b=trag[i],f=i/trag.length;if(hypot(a[0]-b[0],a[1]-b[1])>8)continue;const n=b[3]?3:1;for(let j=0;j<n;j++){const o=(j-(n-1)/2)*.62,dx=b[0]-a[0],dy=b[1]-a[1],L=hypot(dx,dy)||1,nx=-dy/L*o,ny=dx/L*o;g.strokeStyle=n>1?`hsla(${(clock*300+i*9+j*110)%360},95%,60%,${f*.85})`:`rgba(255,255,255,${f*.35})`;g.lineWidth=n>1?.6:.9*f;g.beginPath();g.moveTo(a[0]+nx+TU[0]*a[2],a[1]+ny+TU[1]*a[2]);g.lineTo(b[0]+nx+TU[0]*b[2],b[1]+ny+TU[1]*b[2]);g.stroke()}}}}
function ludStvari(v){for(const o of san)if(o.t<=0&&v(o)){if(o.k>1){aerSitno(o);continue}g.save();g.fillStyle='#2b2a3338';g.beginPath();g.arc(o.x+.4,o.y+.5,1.2,0,7);g.fill();bb(o.x,o.y);g.strokeStyle=INK;g.lineWidth=.18;if(o.k){g.fillStyle='#4fae5a';g.beginPath();g.ellipse(0,-.9,1.35,1.1,0,0,7);g.fill();g.stroke();g.strokeStyle='#2c6b36';g.lineWidth=.26;g.beginPath();for(const x of[-.7,0,.7]){g.moveTo(x*.4,-1.95);g.quadraticCurveTo(x*1.5,-.9,x*.4,.15)}g.stroke()}else{g.fillStyle='#e0bd85';g.fillRect(-1.1,-2.5,2.2,.8);g.strokeRect(-1.1,-2.5,2.2,.8);g.fillStyle='#c9a36b';g.fillRect(-1.1,-1.7,2.2,2);g.strokeRect(-1.1,-1.7,2.2,2);g.beginPath();g.moveTo(-1.1,-1.7);g.lineTo(1.1,.3);g.moveTo(1.1,-1.7);g.lineTo(-1.1,.3);g.stroke()}g.restore()}
  for(const o of kut)if(o.t<=0&&v(o)){g.save();g.fillStyle='#2b2a3338';g.beginPath();g.arc(o.x,o.y,1.3,0,7);g.fill();bb(...gore(o.x,o.y,2+sin(clock*4+o.x)*.35));g.rotate(sin(clock*2.5+o.y)*.2);g.fillStyle=`hsl(${(clock*160+o.x*3)%360},85%,62%)`;g.strokeStyle=INK;g.lineWidth=.25;g.beginPath();g.roundRect(-1.6,-1.6,3.2,3.2,.6);g.fill();g.stroke();g.fillStyle='#fff';g.font='800 2.7px Archivo,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=.5;g.strokeText('?',0,.15);g.fillText('?',0,.15);g.restore()}
  for(const o of dio)if(!o.ok&&v(o)){g.save();g.fillStyle='#ffcd2855';g.beginPath();g.arc(o.x,o.y,2.6+sin(clock*6)*.4,0,7);g.fill();bb(...gore(o.x,o.y,2.6+sin(clock*3)*.4));g.rotate(sin(clock*2)*.15);g.fillStyle='#fff';g.strokeStyle=INK;g.lineWidth=.28;g.beginPath();g.roundRect(-1.7,-2.2,3.4,4.4,.35);g.fill();g.stroke();g.fillStyle='#74c0da';g.fillRect(-1.25,-1.75,2.5,2.5);g.fillStyle='#ffcd28';g.beginPath();g.arc(.4,-.9,.5,0,7);g.fill();g.fillStyle='#6fae55';g.fillRect(-1.25,0,2.5,.75);g.fillStyle='#e2402f';g.fillRect(-1.1,1.15,2.2,.45);g.restore()}}
function ludAuto(){const z=me.z||0,b=me.big||1;g.save();if(z>.05){g.fillStyle='#2b2a3355';g.beginPath();g.ellipse(me.x,me.y,3*b/(1+z*.08),1.5*b/(1+z*.08),me.a,0,7);g.fill()}const x=me.x+TU[0]*z,y=me.y+TU[1]*z,q=b*(1+z*.025);
  if(ef.magnet>0){g.strokeStyle=`hsla(200,90%,60%,${.35+.25*sin(clock*12)})`;g.lineWidth=.4;g.beginPath();g.arc(me.x,me.y,9,0,7);g.stroke()}
  g.translate(x,y);g.scale(q,q);const sp=z>.3&&air>.1?air*5.4:(me.vrti||0)*12.566;drawCar({...me,x:0,y:0,a:me.a+sp,bez:z>.05,in:{...me.in,nos:me.in.nos||ef.raketa>0||me.pad>0}});g.restore()}
function ludVrh(){for(const d of deb){g.fillStyle=d.c;g.globalAlpha=min(1,(1.5-d.t)*2);const[x,y]=gore(d.x,d.y,d.z);g.save();g.translate(x,y);g.rotate(d.t*9+d.r*20);g.fillRect(-d.r,-d.r,d.r*2,d.r*2);g.restore()}g.globalAlpha=1}
function ludEkran(){if(still)return;sjaj+=((ef.raketa>0?.5:me.in.nos||me.pad>0?.26:0)-sjaj)*.08;if(sjaj<.01)return;g.setTransform(D,0,0,D,0,0);const f=g.createRadialGradient(W/2,H*.55,min(W,H)*.35,W/2,H*.55,hypot(W,H)*.6);f.addColorStop(0,'rgba(255,205,40,0)');f.addColorStop(1,`rgba(255,205,40,${sjaj})`);g.fillStyle=f;g.fillRect(0,0,W,H)}
const skid=[],puffs=[];
const puff=(x,y,r)=>{puffs.push({x,y,r,t:0,dx:J(2),dy:J(2)});if(puffs.length>90)puffs.shift()};
const say=(t,d=2)=>{msg=t;msgT=d};
const rank=()=>1+field.filter(c=>c.tot>me.tot).length;let pos=6,posT=0,total=0,paused=false,camA=0,camV=0;
let gi=0,left=0,view=null,res=null;
function reset(s){TER=s!=='demo'&&['race','elim','dost','cist'].includes(LVL.mode)&&TEREN[LVL.map]||null;props();Object.assign(me,stats(sv.car),{o:-3});wet=sky()==='kisa'?.92:1;field=pol()?polEkipa():LVL.mode==='dost'||slob()||lud()||aer()||izz()?[me]:cars.slice(0,1+opt.riv);all=cist()?[me,...spica]:krug()?[me]:opt.traf&&!lud()&&!pol()&&!aer()?[...field,...civ]:field;sad=lb=0;gi=0;Object.assign(me,{z:0,vz:0,big:1,vrti:0,pw0:me.pw});if(lud()||aer()){me.pw*=2.3;me.gp=2.1}left=LVL.mode==='dost'?gates[0].t+(LVL.sky==='kisa'?14:7):LVL.mode==='elim'?32:0;for(const c of cars){const s0=c===me&&(LVL.mode!=='race'||field.length<2)?-8:c===cars[1]&&LVL.mode==='elim'?-53:c.s0;place(c,s0,clamp(c.o,-LVL.lc+.8,LVL.lc-.8));c.tot=s0;c.nitro=.5;c.off=0}civS().forEach((c,i)=>{c.tot=0;c.off=0;c.nitro=0;c.s=-999;let s=me.s+(cist()?60+i*13:130+i*42);if(cist()&&kSkr&&c.dir<0&&s>kSkr.sa-6)s+=kSkr.sb-kSkr.sa+12;place(c,s,cist()?traka(s,c.dir):clamp(c.o,-LVL.lc+.3,LVL.lc-.3))});pos=6;posT=total=0;camA=me.a;camV=0;paused=false;state=s;time=lapT=got=0;lap=1;skid.length=0;for(const x of salt)x.t=0;cam=null;rec=[];split=[];lmCur=null;lmT=0;good=good0=null;goodT=slN=0;loadGh();if(lud()){left=LT;s0L=me.tot}if(MP.on)mpReset();if(pol())polStart();if(izz())izzStart();spremi3()}
function start(){if(MP.soba&&!MP.on)return show('mp');clearTouch();reset('count');cd=3;lastB=4;if(slob()){state='race';say('Istražuj grad!',1.6)}if(pol())cd=min(cd,3);audio();show(null);$('pause').hidden=false;$('help').textContent=touch?tipT():krug()?'Vozi ukrug i ne daj da te iko dotakne. Žuti uskličnik znači: ovaj neće stati':cist()?'Stigni na vrijeme, a svaki dodir s drugim autom se broji':aer()?'Lijevo i desno skretanje, razmak baca predmet, Shift nitro, R na pistu':pol()?'Udaraj prednjim dijelom, čuvaj bokove i ostani u krugu. Shift nitro, dolje kočnica i rikverc':lud()?'Gore gas, lijevo i desno skretanje, Shift nitro, dolje kočnica, P pauza':'Strelice ili WASD, razmak ručna, Shift nitro, R na stazu, P pauza, Z zoom'}
let lastB=4;
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<900;if(touch)document.body.classList.add('touch');if(load('td-cam')!==3){if(load('td-cam')!==2){opt.cam='rot';opt.view='kos'}opt.traf=opt.riv=0;store('td-cam',3);store('td-opt2',opt)} // svima jednom postavi: prati auto pod 45°, bez drugih auta
const MAPK={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',Space:'h',ShiftLeft:'n',ShiftRight:'n'};
const back=()=>{me.z=me.vz=0;if(aer()){Object.assign(me,{y:clamp(me.y,-AW+3,AW-3),a:0,u:0,v:0,r:0,st:0,lp:null});return}if(pol()){me.a=atan2(-me.y,-me.x);me.u=me.v=me.r=0;return}if(slob()){const q=good0||good;if(q)Object.assign(me,{x:q[0],y:q[1],a:q[2],u:0,v:0,r:0,st:0,lp:null});else place(me,me.s,0);return}const t=ci===1?me.tot:max(me.tot-4,cpAt(ci-1));place(me,t,0);me.tot=t};
const press=k=>{if(paused||!$('menu').hidden)return;if(state==='demo')start();audio();key[k]=1};
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(/^(INPUT|SELECT)$/.test(e.target.tagName)){if(e.key==='Enter'){e.preventDefault();$('box').querySelector(e.target.id==='mpk'||MP.kod?'[data-a=mpu]':'[data-a=mpn]')?.click()}return}if((e.code==='Escape'||e.code==='KeyP')&&!e.repeat){e.preventDefault();if(state==='demo'||view==='opt'){const n=natrag();if(n&&e.code==='Escape')show(n)}else if(state!=='end')pause(!paused);return}if(!$('menu').hidden){strelica(e);return}if(e.code==='KeyZ'&&!e.repeat){const v=OPT.find(o=>o[0]==='zoom')[2],i=v.findIndex(x=>x[0]===opt.zoom);opt.zoom=v[(i+1)%4][0];setZoom();store('td-opt2',opt);say('Zoom: '+v[(i+1)%4][1],1);return}const k=MAPK[e.code];if(k){e.preventDefault();press(k)}else if(e.code==='KeyR'&&state==='race')back()});
addEventListener('keyup',e=>{key[MAPK[e.code]]=0});addEventListener('blur',()=>{for(const k in key)key[k]=0;if(!MP.on&&(state==='race'||state==='count'))pause(true)});
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}press(b.dataset.k);b.classList.add('on')};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{key[b.dataset.k]=0;b.classList.remove('on')};b.oncontextmenu=e=>e.preventDefault()});
bindTouch();$('reset').onclick=()=>{if(state==='race')back()};$('pause').onclick=()=>pause(true);
/* ---------- meni ---------- */
const esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';'),B=(a,t,x='')=>`<button data-a="${a}" ${x}>${t}</button>`,bar=(n,v,m)=>`<div class="bar"><span>${n}</span><i><u style="width:${clamp((v-.7)/(m-.7),.05,1)*100}%"></u></i></div>`;
// u demo stanju je meni uvijek otvoren: 'home' je početna, ostalo su zasebni ekrani; u trci je meni prozor preko igre
let slobIzb=false;
const natrag=()=>state!=='demo'?(view==='opt'?'pause':null):view==='home'||view==='mp'&&MP.soba?null:view==='lvl'?'map':'home';
function show(v){if(!v&&state==='demo')v='home';const m=$('menu'),od=view;view=v;m.hidden=!v;if(!v){document.activeElement?.blur();return}render(od)}
// strelice na tastaturi biraju najbliže dugme u tom smjeru
function strelica(e){const D={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.code];if(!D)return;const L=[...$('box').querySelectorAll('button:not(:disabled),input,select')],f=document.activeElement;if(!L.includes(f)){e.preventDefault();L[0]?.focus();return}
  const A=f.getBoundingClientRect();let n=null,bd=1e9;for(const q of L){if(q===f)continue;const Q=q.getBoundingClientRect(),dx=D[0]>0?Q.left-A.right:D[0]?A.left-Q.right:max(0,Q.left-A.right,A.left-Q.right),dy=D[1]>0?Q.top-A.bottom:D[1]?A.top-Q.bottom:max(0,Q.top-A.bottom,A.top-Q.bottom),u=D[0]?dx:dy,w=D[0]?dy:dx;if(u<-3)continue;const d=max(0,u)+w*3+(D[0]?abs(Q.top-A.top):abs(Q.left-A.left))*.05;if(d<bd)bd=d,n=q}
  if(n){e.preventDefault();n.focus()}}
function setLevel(i,fr){LI=i;LVL=fr===1?FREE[LEVELS[i].map]:fr||LEVELS[i];if(!fr&&LVL.mode==='elim'&&!opt.riv)LVL={...LVL,mode:'race',laps:3};if(!fr||fr===1)sv.lv=i;save();if(curMap!==LVL.map){curMap=LVL.map;buildMap();buildGrid()}loadTrack();mini();rubnik=null;tiles.clear();best=fr?0:sv.best[LVL.id]||0;$('lvl').textContent=`${MAPS[LVL.map].name}${fr?'':' '+(inMap(i)+1)}: ${LVL.name}`}
const thumb=l=>{const p=MAPS[l.map].d.routes[l.id],b=box(p),k=88/max(b[2]-b[0],b[3]-b[1]);return`<svg viewBox="-6 -6 100 76" aria-hidden="true"><path d="M${p.map(q=>((q[0]-(b[0]+b[2])/2)*k*.7+44).toFixed(1)+' '+((q[1]-(b[1]+b[3])/2)*k*.7+32).toFixed(1)).join('L')}Z"/></svg>`};
const kartaC={},OKVIR={tuzla:[-2700,-640,1960,1300],gornja:[-1350,-1250,1000,1350]};
const dP=(p,z)=>'M'+p.map(q=>Math.round(q[0])+' '+Math.round(q[1])).join('L')+(z?'Z':'');
function nacrt(m,id,ok){const M=MAPS[m].d,k=kartaC[m]??={g:M.green.map(o=>dP(o[1],1)).join(''),v:M.water.map(o=>dP(o[1],1)).join(''),r:M.river.map(o=>dP(o)).join(''),c:M.roads.filter(o=>o[0]>=9).map(o=>dP(o[3])).join('')},R=id&&M.routes[id];let b=ok||OKVIR[m];if(R){b=box(R);const q=.12*max(b[2]-b[0],b[3]-b[1]);b=[b[0]-q,b[1]-q,b[2]+q,b[3]+q]}
  const u=max((b[2]-b[0])/16,(b[3]-b[1])/9)/28;return`<svg class="nacrt" viewBox="${b[0]|0} ${b[1]|0} ${b[2]-b[0]|0} ${b[3]-b[1]|0}" preserveAspectRatio="xMidYMid ${R?'meet':'slice'}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path class="nz" d="${k.g}"/><path class="nr" d="${k.r}" stroke-width="${3*u}"/><path class="nv" d="${k.v}"/><path class="nc" d="${k.c}" stroke-width="${1.7*u}"/>${R?`<path class="nt" d="${dP(R,1)}" stroke-width="${4.5*u}"/>`:''}</svg>`}
const zvj=l=>'★'.repeat(sv.st[l.id]||0)+'☆'.repeat(3-(sv.st[l.id]||0));
const hasNext=()=>LEVELS[LI+1]?.map===LVL.map;
const opcija=k=>{const[,n,v]=OPT.find(o=>o[0]===k);return`<div class="o" role="group" aria-label="${n}"><span>${n}</span>${v.map((x,i)=>B(`o:${k}:${i}`,x[1],`aria-pressed="${opt[k]===x[0]}"`)).join('')}</div>`};
const NASLOV={map:'Izaberi mapu',lud:'Ludilo',pol:'Poligon',mp:'Zajedno',alb:'Album',gar:'Garaža',opt:'Postavke',inf:'O igri',izz:'Izazovi',pause:'Pauza'};
const DEMO='<span class="demo">Demo verzija</span>';
// brojevi dolaze iz istih tabela koje igra koristi, da uputstvo ne zastari
function infMeni(){const S=(n,h)=>`<section><h3>${n}</h3>${h}</section>`,T=L=>`<table>${L.map(([a,b])=>`<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>`;
  return`<div class="danas"><strong>Ovo je demo verzija</strong><p>Igra se još pravi. Neke stvari će se mijenjati, a neke su privremeno isključene.</p></div><div class="grupe">
  ${S('Kako se skuplja so',`<p>So je novac u igri. Bijele kocke na cesti daju so i malo nitra, a ostatak dobiješ kad završiš vožnju.</p>${T([['Kocka soli u trci','2'],['1. mjesto ili tri zvjezdice','od 100'],['2. i 3. mjesto','od 70 i 50'],['Ludilo','10 i više, prema bodovima'],['Zajedno, stigneš na cilj','40'],['Zajedno, prva tri mjesta','još 60, 40, 25'],['Novo poznato mjesto u gradu','5'],['Skriveni ćevapi i koze','10 i 20']])}<p>Kasniji leveli i teža vožnja daju više.</p>`)}
  ${S('Kupovina auta',`<p>U Garaži izaberi auto i kupi ga za so. Kupljeni auto ostaje tvoj.</p>${T(CARS.map(c=>[c.name,c.price?c.price+' soli':'besplatno']))}${B('tab:gar','Otvori Garažu')}`)}
  ${S('Poboljšanja',`<p>Svaki svoj auto možeš pojačati tri puta u svakoj od tri stvari.</p>${T([['Motor','jače ubrzanje'],['Gume','bolje držanje u krivini'],['Nitro','traje duže'],['Cijena po koraku',UPC.join(', ')+' soli']])}<p>Pod Zajedno svi voze jednako jake aute, pa odlučuje vožnja.</p>`)}
  ${NUDI.includes('aer')?S('Zajedno na aerodromu',`<p>Kutije s upitnikom daju jedan predmet. Baciš ga razmakom ili dugmetom na ekranu.</p>${T([['Raketa','kratko najveća brzina'],['Kofer','leti na prvog ispred tebe'],['Ajvar','ostaje iza tebe, ko naleti se zavrti'],['Štit','čuva od jednog udarca'],['Munja','uspori sve ostale'],['Div','gazi prepreke']])}`):''}
  ${S('Izazovi',`<p>U kružnom toku sat teče samo dok se voziš ukrug. Prvi dodir s drugim autom je kraj. U vožnji bez ogrebotine smiješ dva dodira, a treći prekida izazov.</p>${T(IZP.slice(1).map((p,i)=>['★'.repeat(i+1),p+' soli']))}`)}
  ${S('Zvjezdice i leveli','<p>Zvjezdica u levelu otključava sljedeći. Tri zvjezdice dobiješ za prvo mjesto ili najbrže vrijeme.</p>')}
  ${S('Tvoj napredak','<p>So, auti i rekordi se čuvaju u ovom pregledniku. Ako obrišeš njegove podatke ili pređeš na drugi uređaj, krećeš ispočetka.</p>')}</div>`}
function pocetna(){const r=sv.dan.rez[danBr()],Z=(k,n,t)=>B(k,`<strong>${n}</strong><small>${t}</small>`,'class="znak"');
  return`<h1 id="mt">Vožnja</h1><p>Trke po pravim ulicama Tuzle ${DEMO}</p><div class="glavni">${Z('brzo','Nastavi',LVL.name)}${Z('tab:map','Trke','Izaberi mapu i trku')}${Z('tab:izz','Izazovi','Preživi kružni tok u špici')}${Z('tab:lud','Ludilo',r?'Danas: '+km(r.m):'Nova staza za danas')}${UKLJUCENO.POLIGON?Z('tab:pol','Poligon','Zadnji ostaje'):''}${Z('tab:mp','Zajedno',NUDI[0]==='aer'?'Aerodrom, do 8 igrača':'Do 8 igrača u sobi')}</div>
  <div class="alati">${B('tab:gar','Garaža')}${B('tab:alb','Album')}${B('tab:opt','Postavke')}${B('tab:inf','O igri')}</div><p class="stanje"><span>Auto: <b>${CARS.find(c=>c.id===sv.car)?.name||''}</b></span><span>So: <b>${sv.salt}</b></span></p>`}
const mapMeni=()=>`<div class="mape">${Object.entries(MAPS).filter(m=>!m[1].pol&&!m[1].aer).map(([k,m])=>{const L=LEVELS.filter(l=>l.map===k),M=MJESTA[k];return B('map:'+k,`${nacrt(k)}<span><strong>${m.name}</strong><em>★ ${L.reduce((q,l)=>q+(sv.st[l.id]||0),0)}/${L.length*3}</em><small>Otključano ${min(sv.u[k],L.length)} od ${L.length} levela${UKLJUCENO.SLOBODNA?`. Poznata mjesta: ${M.filter(l=>sv.vis.includes(l.id)).length}/${M.length}`:''}</small></span>`,`aria-pressed="${k===LVL.map}"`)}).join('')}</div>`;
function lvlMeni(){const m=LVL.map,F=nadjeno(m),S=slobIzb,L=LEVELS[LI],op=S?['traf','sky']:L.mode==='dost'?['diff','traf','sky']:LVL.mode==='elim'?['riv','diff','traf','sky']:['riv','diff','laps','traf','sky'];
  return`<div class="izbor"><div class="lv">${LEVELS.map((l,i)=>{if(l.map!==m)return'';const lock=!open(i);return B('lv:'+i,`${thumb(l)}<strong>${inMap(i)+1}. ${l.name}</strong><small>${lock?'Zaključano: osvoji zvjezdicu u levelu '+inMap(i):samT(l)?'Na vrijeme':MODE[l.mode]}</small><em>${zvj(l)}</em>`,`${lock?'disabled':''} aria-pressed="${!S&&i===LI}"`)}).join('')}${UKLJUCENO.SLOBODNA?B('free',`<strong>Slobodna vožnja</strong><small>Bez trke i vremena, istražuj grad</small>`,`class="fr" aria-pressed="${S}"`):''}</div>
  <section class="det" aria-label="Postavke trke">${nacrt(m,S?0:L.id)}<h3>${S?'Slobodna vožnja':L.name}</h3><p>${S?`Pronađeno: ćevapi ${F.filter(i=>i<NC).length}/${NC}, koze ${F.filter(i=>i>=NC).length}/${BLAGO[m].length-NC}, poznata mjesta ${lms().filter(l=>sv.vis.includes(l.id)).length}/${lms().length}`:(samT(L)&&L.sam||L.txt)+(sv.best[L.id]?`. Najbolji krug ${fmt(sv.best[L.id])}`:'')}</p>${S&&F.length===BLAGO[m].length?B('hid','Sakrij blago ponovo'):''}${op.map(opcija).join('')}</section></div>`}
function optMeni(){const u=state!=='demo',G=[['Upravljanje',['kom','drive','duh']],['Kamera',['view','cam','zoom']],['Grafika',opt.gfx==='3d'?['gfx','kv']:['gfx']],['Zvuk i ekran',['snd']]];if(u&&!lud())G.unshift(['Ova trka',pol()||izz()?['diff']:slob()?['traf','sky']:LVL.mode==='race'?['diff','laps','traf','sky']:['diff','traf','sky']]);
  return`<div class="grupe">${G.map(([n,k])=>`<section><h3>${n}</h3>${k.filter(x=>touch||x!=='kom').map(opcija).join('')}${k[0]==='kom'&&touch?`<p>${tipT()}</p>`:''}${k[0]==='gfx'?`<p>${opt.gfx!=='3d'?'Crtana grafika radi i na slabijim uređajima.':pao3?'3D se nije mogao učitati, pa se vozi crtana grafika.':'3D radi u svim igrama. Ako zapinje, izaberi crtanu.'}</p>`:''}${k[0]==='snd'&&document.fullscreenEnabled?`<div class="o"><span>Ekran</span>${B('full',document.fullscreenElement?'Izađi iz cijelog ekrana':'Cijeli ekran')}</div>`:''}</section>`).join('')}</div>${u?'':'<p>Protivnike, težinu, krugove, saobraćaj i vrijeme biraš uz svaku trku.</p>'}`}
function render(od){const demo=state==='demo',end=view==='end',home=view==='home',f=typeof od==='string'?'tab:'+od:document.activeElement?.dataset?.a,m=$('menu');m.className=home?'home':demo?'ekran e-'+view:'prozor';let h='',act='';
  if(home)h=pocetna();else h=`<header>${natrag()?B('nazad','Nazad'):''}<h2 id="mt">${end?(res.izz?LVL.name:res.lud?(res.dan?'Ludilo #'+res.dan:'Vježba'):res.pol?'Poligon':res.ok?'Level prođen':'Kraj'):view==='lvl'?MAPS[LVL.map].name:NASLOV[view]}</h2>${demo?DEMO:''}<b class="salt">So: ${sv.salt}</b></header>`;
  if(end)h+=`<p class="big">${res.t}</p><p>${res.d}</p><p>Zarađeno: <b class="salt">+${res.pay} soli</b></p>${res.list?`<ol>${res.list.map(c=>`<li${c===me?' class="me"':''}><i style="background:${c.c}"></i>${c.name}</li>`).join('')}</ol>`:''}${res.un?`<p class="new">Otključan je novi level: ${LEVELS[LI+1].name}</p>`:''}`;
  if(end&&res.lud)h+=(res.prvi?`<p>Rezultat dana je upisan. Niz: ${sv.dan.niz}.</p>`:res.dan?'<p>Ovo je bila vožnja za zabavu, važi prvi rezultat od danas.</p>':'')+(res.nove.length?`<p class="new">${res.nove.length>1?'Nove sličice u albumu!':'Nova sličica u albumu!'}</p>`+`<div class="nk">${res.nove.map(k=>kartaH(k,1)).join('')}</div>`:'')+(res.dan&&sv.dan.rez[res.dan]?`<div class="o">${B('podijeli','Podijeli rezultat')}</div>`:'');
  if(view==='pause')h+=`<p>${MAPS[LVL.map].name}: ${LVL.name}</p><div class="stup">${B('resume','Nastavi','class="go"')}${B('start','Ispočetka')}${B('tab:opt','Postavke')}${B('main','Glavni meni')}</div>`;
  if(view==='map')h+=mapMeni();if(view==='lvl')h+=lvlMeni();if(view==='opt')h+=optMeni();if(view==='inf')h+=infMeni();if(view==='izz')h+=izzMeni();if(view==='lud')h+=ludMeni();if(view==='pol')h+=polMeni();if(view==='alb')h+=albMeni();if(view==='mp')h+=mpMeni();
  if(view==='gar'){const q=pick0,c=CARS.find(c=>c.id===q),own=sv.own.includes(q),st=stats(q);
    h+=`<div class="gar"><canvas id="gc" width="640" height="300" aria-label="${c.name}"></canvas><div class="gd"><div class="cars">${CARS.map(c=>B('car:'+c.id,`${opt.gfx==='3d'&&!garP?`<img data-c="${c.id}" alt="" width="240" height="120" src="${gar3?gar3.slika(c.sh,c.boja||sv.col):'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='}">`:''}${c.name}<small>${sv.own.includes(c.id)?(sv.car===c.id?'U upotrebi':'Tvoj'):c.price+' soli'}</small>`,`aria-pressed="${c.id===q}"`)).join('')}</div><p>${c.txt}.</p>${bar('Snaga',st.pw,1.55)}${bar('Držanje',st.gp,1.3)}${bar('Nitro',st.nz,2.9)}
    ${own?`<div class="up">${UPS.map(([k,n])=>{const l=upg(q,k);return B('up:'+k,`${n} ${l}/3<small>${l>2?'Maksimalno':UPC[l]+' soli'}</small>`,l>2||sv.salt<UPC[l]?'disabled':'')}).join('')}</div>${c.boja?'':`<div class="col" role="group" aria-label="Boja">${COL.map(x=>B('col:'+x,'',`style="background:${x}" aria-label="Boja ${x}" aria-pressed="${sv.col===x}"`)).join('')}</div>`}`:B('buy:'+q,sv.salt>=c.price?`Kupi za ${c.price} soli`:`Treba ti još ${c.price-sv.salt} soli`,sv.salt>=c.price?'class="go"':'disabled')}</div></div>`}
  act=end?B('main','Glavni meni')+B('izbor',res.izz?'Izazovi':res.lud?'Ludilo':res.pol?'Poligon':'Izbor trke')+B('start','Ponovo',res.ok&&!res.izz&&hasNext()?'':'class="go"')+(res.ok&&!res.izz&&hasNext()?B('next','Sljedeći level','class="go"'):''):view==='mp'?mpDugmad():view==='izz'?B('izs','Vozi: '+IZAZOVI[izI].name,'class="go"'):view==='lvl'?B('start','Vozi: '+(slobIzb?'Slobodna vožnja':LEVELS[LI].name),'class="go"'):'';
  if(!home&&demo)h=h.replace('</header>','</header><main>')+(view==='map'||view==='lvl'||view==='izz'?'<p class="osm"><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></p>':'')+'</main>';
  $('box').innerHTML=h+(act?`<div id="act">${act}</div>`:'');const q=s=>$('box').querySelector(s),t=f&&[...$('box').querySelectorAll('[data-a]')].find(b=>b.dataset.a===f&&!b.disabled);(t||q('.go:not(:disabled)')||q('.znak')||q('main button[aria-pressed=true]')||q('main button:not(:disabled)')||q('button'))?.focus({preventScroll:true});if(!t||od!==undefined)m.scrollTop=0;if(view==='gar')preview()}
let pick0=sv.car;
function preview(){if(opt.gfx==='3d'&&!garP){if(gar3){const k=CARS.find(c=>c.id===pick0);for(const i of document.querySelectorAll('.cars img')){const c=CARS.find(c=>c.id===i.dataset.c);i.src=gar3.slika(c.sh,c.boja||sv.col)}$('gc').replaceWith(gar3.cv);gar3.pokazi(k.sh,k.boja||sv.col,k.name);return}
  uvoz3().then(m=>{gar3??=m.garaza();if(view==='gar'&&$('gc'))preview()}).catch(e=>{console.error(e);garP=1;for(const i of document.querySelectorAll('.cars img'))i.remove()})}
 const c=$('gc'),o=g,k=CARS.find(c=>c.id===pick0);g=c.getContext('2d');g.fillStyle='#35525f';g.fillRect(0,0,640,300);g.strokeStyle='#7f9ba6';g.lineWidth=3;g.beginPath();g.moveTo(0,34);g.lineTo(640,34);g.moveTo(0,266);g.lineTo(640,266);g.stroke();g.setLineDash([]);const t0=[tilt,K,TU];tilt=opt.view==='kos';K=TK();TU=[0,-1];g.translate(320,tilt?172:150);g.scale(62,62*K);drawCar({x:0,y:0,a:0,st:.25,in:{},c:k.boja||sv.col,sh:k.sh});[tilt,K,TU]=t0;g=o}
$('box').onclick=e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const[a,x,y]=b.dataset.a.split(':');audio();beep(a==='nazad'?330:520,.05,.03);
  if(a==='tab')show(x);else if(a==='nazad')show(natrag());else if(a.startsWith('mp'))mpKlik(a,x,b);else if(a==='full'){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).then(render,()=>{b.textContent='Nije podržano ovdje'})}else if(a==='map'){if(x!==LVL.map){let i=LEVELS.length-1;while(LEVELS[i].map!==x||!open(i))i--;setLevel(i);reset('demo')}slobIzb=false;show('lvl')}else if(a==='lv'){slobIzb=false;setLevel(+x);reset('demo');render()}
  else if(a==='start'){if(view==='lvl'&&slobIzb)setLevel(LI,1);start()}else if(a==='brzo')start();else if(a==='next'){setLevel(LI+1);start()}else if(a==='resume')pause(false);
  else if(a==='dan'||a==='vj'){const l=ludLvl(a==='dan'?danBr():0);setLevel(l.i,l);start()}else if(a==='kar'){kOpen=kOpen===x?null:x;render()}else if(a==='podijeli')podijeli(b)
  else if(a==='pol'){const l=polLvl(Math.random()*1e9|0,+x);setLevel(l.i,l);start()}else if(a==='free'){slobIzb=true;render()}else if(a==='hid'){sv.hid[LVL.map]=[];save();render()}
  else if(a==='iz'){izI=+x;render()}else if(a==='izs'){const l=izzLvl(izI);setLevel(sv.lv,l);start()}
  else if(a==='main'||a==='izbor'){const L=lud(),Q=pol(),I=izz();if(slob()||L||Q||I||aer())setLevel(sv.lv);reset('demo');$('pause').hidden=true;show(a==='main'?'home':I?'izz':L?'lud':Q?'pol':'lvl')}
  else if(a==='car'){pick0=x;if(sv.own.includes(x)){sv.car=x;Object.assign(me,stats(x));save()}render()}
  else if(a==='buy'){const c=CARS.find(c=>c.id===x);if(!sv.own.includes(x)&&sv.salt>=c.price){sv.salt-=c.price;sv.own.push(x);sv.car=x;Object.assign(me,stats(x));save();beep(880,.3)}render()}
  else if(a==='up'){const l=upg(pick0,x);if(l<3&&sv.salt>=UPC[l]){sv.salt-=UPC[l];(sv.up[pick0]??={})[x]=l+1;Object.assign(me,stats(sv.car));save();beep(700,.2)}render()}
  else if(a==='col'){sv.col=b.dataset.a.slice(4);me.c=stats(sv.car).c;save();render()}
  else if(a==='o'){opt[x]=OPT.find(o=>o[0]===x)[2][y][0];store('td-opt2',opt);if(x==='zoom')setZoom();if(x==='gfx'){pao3=false;clearTouch();if(state!=='demo')spremi3()}if(x==='duh')loadGh();if(x==='kom'||x==='cam'){clearTouch()}if(x==='sky')wet=sky()==='kisa'?.92:1;if(x==='riv'&&!MP.on&&state==='demo'){setLevel(LI);reset('demo')}if(x==='traf'&&!pol()&&!izz()){all=opt.traf&&!lud()?[...field,...civ]:field;if(opt.traf)civ.forEach((c,i)=>spawn(c,130+i*42))}me.fine=opt.drive==='fino';audio();render()}};
$('box').onmouseover=e=>e.target.closest('.znak')?.focus({preventScroll:true});$('box').onchange=e=>{if(e.target.id==='mps')mpSalji({t:'postavi',staza:+e.target.value})};$('box').oninput=e=>{if(e.target.id==='mpk')MP.kod=e.target.value.toUpperCase()};
function pause(p){if(MP.on){clearTouch();for(const k in key)key[k]=0;show(p&&$('menu').hidden?'mp':null);return}if(p===paused||(state!=='race'&&state!=='count'))return;clearTouch();paused=p;for(const k in key)key[k]=0;show(p?'pause':null)}
/* ---------- poligon: zadnji ostaje. Udarci troše energiju, a krug se sužava ---------- */
const polLvl=(seme,n)=>({i:LI,map:seme&1?'poligon2':'poligon',id:'krug',lc:5,mode:'pol',seed:seme,n,sky:'dan',name:'Zadnji ostaje'});
const POLB=[...cars.slice(1),{...mkcar('#ee7fa4',0,0,1,'Lejla'),sh:1},{...mkcar('#f6f3ea',0,0,1,'Emir'),sh:5}];
let sad=0,lb=0,ispali=[],zonaC=[0,0];
const zona=()=>{const t=sad,q=clamp((t-8)/60,0,1);return[zonaC[0]*q,zonaC[1]*q,t<68?PR+2-(PR-8)*q:max(0,10-(t-68)*.55)]};
function polEkipa(){return MP.on?[me]:[me,...POLB.slice(0,LVL.n)]}
function polStart(){const q=rng(LVL.seed),a=q()*6.283,R=8+q()*14;zonaC=[R*cos(a),R*sin(a)];sad=0;ispali=[];san=[];ramp=[];mrlja=[];dio=[];deb=[];ef={};
  kut=Array.from({length:6},(_,i)=>{const a=(i+.5+(q()-.5)*.5)/6*6.283,d=[12,46][i&1]+q()*5;return{x:d*cos(a),y:d*sin(a),t:0}}).filter(o=>!blds.some(b=>hit(b.b,o.x,o.y,o.x,o.y,2)));
  const V=MP.on?[me,...MP.r]:field,n=V.length;for(const c of V){const k=MP.on?(c===me?MP.red:c.k):V.indexOf(c),a=k/n*2*PI,x=50*cos(a),y=50*sin(a);place(c,0,0);Object.assign(c,{x,y,a:a+PI,hp:100,van:0,big:1,div:0,stit:0,rak:0,imun:0,odm:0,rev:0,cilj:null,cT:0,ko:0,tot:0,nitro:.6,in:{th:0,br:0,st:0}});if(c!==me&&!MP.on){c.pw=1.15*{l:.85,s:1,t:1.12}[opt.diff];c.gp=1.35;c.fine=1}}
  me.gp=max(me.gp,1)*1.35;me.pw*=1.15;camA=me.a;cam=null}
function polSteta(c,od,dv){if(!(c.hp>0)||c.imun>0||dv<2)return 0;const f=cos(atan2(od.y-c.y,od.x-c.x)-c.a); // ko udara nosom prolazi bolje od onoga koga pogodi u bok ili pozadi
  const s=c.stit>0?0:min(34,(dv-1.6)*2.6)*((f>.72?.42:1.15)*(od.big>1.4?1.7:1)*(c.big>1.4?.45:1))*(c===me&&!MP.on?{l:.4,s:.7,t:1}[opt.diff]:1);c.imun=.3;if(s>1){c.hp-=s;c.ko=od.id??od;c.koT=4;if(c===me){shake=max(shake,min(.9,s/28));beep(110,.18,.13)}for(let i=0;i<4;i++)puff((c.x+od.x)/2,(c.y+od.y)/2,.7)}return s}
function polSudar(a,b){const A=wv(a),B=wv(b),z=a.x+b.x;cars2(a,b);const C=wv(a),E=wv(b),da=[C[0]-A[0],C[1]-A[1]],db=[E[0]-B[0],E[1]-B[1]],d1=hypot(...da),d2=hypot(...db);if(d1<.5)return;
  const g1=b.big>1.4?.9:a.big>1.4?-.4:.3,g2=a.big>1.4?.9:b.big>1.4?-.4:.3;setv(a,C[0]+da[0]*g1,C[1]+da[1]*g1);setv(b,E[0]+db[0]*g2,E[1]+db[1]*g2);
  const s=polSteta(a,b,d1),t=polSteta(b,a,d2);if(t>6&&a===me||s>6&&b===me)beep(520,.08,.08)}
const polPuf=c=>{for(let i=0;i<14;i++)puff(c.x+J(4),c.y+J(4),1.2)};
function polIspad(c){c.hp=0;if(state==='demo')return;polPuf(c);all=all.filter(x=>x!==c);field=field.filter(x=>x!==c);ispali.unshift(c);
  if(c===me){beep(180,.5,.15);if(MP.on){clearTouch();state='end';me.o=2;const v=+sad.toFixed(2);res={pay:0,nove:[],d:'Izdržano '+fmt(v)};mpGotov({m:0,v,ko:typeof me.ko==='number'?me.ko:0});$('pause').hidden=true;for(const k in key)key[k]=0;show('mp')}else polKraj()}
  else if(state==='race'){const mi=c.ko===me;if(mi)me.kos=(me.kos||0)+1;if(field.length===1&&field[0]===me)polKraj();else{say(`${c.name} ispada!${mi?' Tvoj udarac!':''} Ostalo ${field.length}`,1.7);beep(mi?880:330,.3)}}}
function polKorak(dt){if(MP.on)sad=max(0,(performance.now()-MP.t0)/1000);else sad+=dt;if(state==='race'&&sad<dt*2)me.kos=0;for(const o of kut)if(o.t>0)o.t-=dt;const[X,Y,R]=zona();
  for(const c of[...all]){if(state==='end'&&c===me)continue;if(!(c.hp>0)){polIspad(c);continue}for(const k of['imun','div','stit','rak','odm','rev','cT'])if(c[k]>0)c[k]-=dt;if((c.koT-=dt)<0)c.ko=0;c.big+=((c.div>0?1.75:1)-c.big)*min(1,dt*7);
    c.vani=hypot(c.x-X,c.y-Y)>R;if(c.vani)c.hp-=dt*(sad>68?20:13);
    for(const o of kut)if(o.t<=0&&hypot(o.x-c.x,o.y-c.y)<2.8*c.big){o.t=11;const L=c.hp<55?['hp','hp','stit','div','rak']:['hp','stit','div','div','rak'],k=pick(L);if(k==='hp')c.hp=min(100,c.hp+35);else c[k]={stit:6,div:6.5,rak:3}[k];if(c===me){say({hp:'POPRAVKA +35',stit:'ŠTIT!',div:'DIV!',rak:'RAKETA!'}[k],1);beep(520,.1);beep(780,.25)}}
    if(c.hp<=0)polIspad(c)}}
function polAi(c,dt){const n=c.in,v=c.u,[X,Y,R]=zona();n.hb=n.nos=0;if(c.rev>0){n.th=0;n.br=1;n.st=c.revS;return}
  if(!(c.cT>0)||!(c.cilj?.hp>0)){const L=field.filter(q=>q!==c&&q.hp>0).sort((a,b)=>hypot(a.x-c.x,a.y-c.y)-hypot(b.x-c.x,b.y-c.y));c.cilj=L[rnd()*min(3,L.length)|0]||null;c.cT=3+rnd()*4}
  let gx=X,gy=Y;const t=c.cilj,B=c.hp<50||rnd()<.002?kut.filter(o=>o.t<=0&&hypot(o.x-X,o.y-Y)<R-3).sort((a,b)=>hypot(a.x-c.x,a.y-c.y)-hypot(b.x-c.x,b.y-c.y))[0]:null;
  if(hypot(c.x-X,c.y-Y)>R-5);else if(B){gx=B.x;gy=B.y}
  else if(t){const d=hypot(t.x-c.x,t.y-c.y),[tx,ty]=wv(t),q=min(1.1,d/max(12,v));gx=t.x+tx*q;gy=t.y+ty*q;if(d<5.5&&abs(v)<5&&!(c.odm>0))c.odm=.9+rnd()*.7;if(c.odm>0){gx=c.x*2-t.x;gy=c.y*2-t.y;if(hypot(gx-X,gy-Y)>R-6)gx=X,gy=Y}}
  let e=turn(c.a,atan2(gy-c.y,gx-c.x));for(const b of blds){const f=(b.x-c.x)*cos(c.a)+(b.y-c.y)*sin(c.a),l=-(b.x-c.x)*sin(c.a)+(b.y-c.y)*cos(c.a);if(f>0&&f<6+v*.8&&abs(l)<5.5)e=l>0?-.7:.7}
  n.st=clamp(e*1.7,-1,1);const top={l:15,s:20,t:25}[opt.diff];n.th=v>top||abs(e)>1.3&&v>9?0:1;n.br=abs(e)>1.6&&v>12?.6:0;const d=t?hypot(t.x-c.x,t.y-c.y):99;if(c.rak>0||abs(e)<.25&&d>9&&d<26&&c.nitro>.2){n.nos=1;if(!(c.rak>0))c.nitro-=dt*.35}else c.nitro=min(1,c.nitro+dt*.06);
  c.stuck=abs(v)<1.1?c.stuck+dt:0;if(c.stuck>.7){c.stuck=0;c.rev=.8;c.revS=rnd()<.5?-1:1}}
function polKraj(){clearTouch();const uk=LVL.n+1,p=me.hp>0?1:field.length+1,ok=p===1,pay=Math.round((ok?20+uk*12:5+(uk-p)*8)*{l:.8,s:1,t:1.3}[opt.diff])+(me.kos||0)*6;state='end';me.o=2;sv.salt+=pay;sv.pol??={v:0,k:0};sv.pol.v+=ok;sv.pol.k+=me.kos||0;save();
  res={pol:1,ok:false,t:ok?'Zadnji auto na poligonu!':p+'. mjesto od '+uk,d:`Izdržano ${fmt(sad)}, izbačeno tvojim udarcem: ${me.kos||0}`,pay,list:[...[...field].sort((a,b)=>b.hp-a.hp),...ispali]};beep(ok?880:220,.5);$('pause').hidden=true;for(const k in key)key[k]=0;show('end')}
function polMeni(){return`<div class="danas"><strong>Zadnji ostaje</strong><p>Svaki udarac troši energiju, najviše onome koga pogodiš u bok ili pozadi. Krug se sužava, a van kruga energija curi. Kutije nose popravku, štit, diva ili raketu.</p></div>
  <div class="o" role="group" aria-label="Broj protivnika"><span>Protiv koliko auta?</span>${[1,3,5,7].map(n=>B('pol:'+n,n,'class="go"')).join('')}</div>${opcija('diff')}
  <p>Pobjede: <b class="mb">${sv.pol?.v||0}</b> Izbačena auta: <b class="mb">${sv.pol?.k||0}</b></p>${NUDI.includes('pol')?'<p>Sa ekipom: napravi sobu pod Zajedno i izaberi Poligon.</p>':''}`}
function polTlo(x0,y0,x1,y1){const[X,Y,R]=zona();g.save();g.beginPath();g.arc(0,0,PR+.2,0,7);g.clip();g.beginPath();g.rect(x0-50,y0-50,x1-x0+100,y1-y0+100);g.arc(X,Y,R,0,7);g.fillStyle='#e2402f42';g.fill('evenodd');if(R>0){g.beginPath();g.arc(X,Y,R,0,7);g.strokeStyle='#fff';g.lineWidth=1.1;g.stroke();g.strokeStyle='#e2402f';g.lineWidth=.6;g.stroke()}g.restore()}
function polAuto(c){const b=c.big||1;g.save();g.translate(c.x,c.y);g.scale(b,b);drawCar({...c,x:0,y:0});g.restore();if(c.stit>0){g.save();g.strokeStyle=`rgba(92,200,236,${.6+.3*sin(clock*9)})`;g.fillStyle='#5cc8ec33';g.lineWidth=.35;g.beginPath();g.arc(c.x,c.y,3.7*b,0,7);g.fill();g.stroke();g.restore()}}
function polVrh(v){for(const c of[...all,...(MP.on?MP.r.filter(r=>r.tu):[])]){if(!(c.hp>0)||!v(c))continue;g.save();bb(...gore(c.x,c.y,c.id?1.7+3.4*(c.big||1)+1.6:4.3*(c.big||1)));g.strokeStyle=INK;g.lineWidth=.24;g.fillStyle='#fbfaf6';g.beginPath();g.roundRect(-2.6,-.5,5.2,1,.4);g.fill();g.stroke();g.fillStyle=c.hp>55?'#4fae5a':c.hp>25?'#f2a030':'#e2402f';g.fillRect(-2.4,-.3,4.8*c.hp/100,.6);
    if(!c.id&&c!==me){g.font='800 1.9px Archivo,sans-serif';g.textAlign='center';g.lineWidth=.55;g.strokeStyle='#fbfaf6';g.fillStyle=INK;g.strokeText(c.name,0,-1.2);g.fillText(c.name,0,-1.2)}g.restore()}}
const polZivi=()=>MP.on?(me.hp>0?1:0)+MP.r.filter(r=>r.hp>0&&!r.van).length:field.length;
function polHud(){const v=me.vani&&me.hp>0;$('time').textContent=fmt(sad);$('pos').textContent=`Ostalo ${polZivi()} od ${LVL.n+1}`;$('best').textContent=v?'Van kruga! Vrati se':sad<8?'Krug se uskoro sužava':'Ostani u krugu';$('salt').textContent=`Energija ${Math.ceil(max(0,me.hp))}`+(me.stit>0?', štit':me.div>0?', div':me.rak>0?', raketa':'')}
function polMini(){const[x,y]=mx([0,0]),[X,Y,R]=zona(),[a,b]=mx([X,Y]);mm.fillStyle='#8f3a2e';mm.strokeStyle='#0a1e27';mm.lineWidth=3;mm.beginPath();mm.arc(x,y,PR*ms,0,7);mm.fill();mm.stroke();mm.save();mm.clip();mm.fillStyle='#28566a';mm.beginPath();mm.arc(a,b,R*ms,0,7);mm.fill();mm.restore();mm.fillStyle='#fff';for(const o of blds){const[p,q]=mx([o.x,o.y]);mm.fillRect(p-6,q-6,12,12)}mm.fillStyle='#ffcd28';for(const o of kut)if(o.t<=0){const[p,q]=mx([o.x,o.y]);mm.fillRect(p-5,q-5,10,10)}}
/* ---------- aerodrom: ravna pista, prepreke, ubrzanja i predmeti koje igrač baca kad hoće ---------- */
const aerLvl=seme=>({i:LI,map:'aerodrom',id:'pista',lc:12,mode:'aer',seed:seme,sky:'dan',name:'Pista'});
// pre: barijere ('bar') i sve što prelazi pistu ('avi','voz'); mlaz: vjetar parkiranog aviona; kof: bačeni koferi
let pre=[],mlaz=[],kof=[];
const MOCI={raketa:['Raketa','<path d="M4 14 14 4c3-1 5-1 6 0s1 3 0 6L10 20l-2-4z"/><path d="M4 20l3-3"/>'],kofer:['Kofer','<path d="M3 8h18v12H3zM9 8V4h6v4M8 8v12M16 8v12"/>'],ajvar:['Ajvar','<path d="M7 3h10v4H7zM6 7h12l1 4v9H5v-9z"/>'],stit:['Štit','<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>'],munja:['Munja','<path d="M13 2 5 13h6l-1 9 9-12h-6z"/>'],div:['Div','<path d="M4 15l2-6h12l2 6v4H4zM7 19v2M17 19v2"/>']};
const aerT=()=>MP.on?(performance.now()-MP.t0)/1000:total,zast=()=>ef.raketa>0||ef.div>0;
function aerProps(){salt.length=pads.length=lamps.length=0;kut=[];san=[];ramp=[];mrlja=[];dio=[];deb=[];trag=[];ef={};pre=[];mlaz=[];kof=[];comb=combT=bod=air=0;me.moc=null;me.cist=0;aerSlot();goat={x:330,y:27};
  const q=rng(LVL.seed),P=(x,y)=>({x,y,a:0,t:0}),so=(x,y,n,h)=>{for(let i=0;i<n;i++)salt.push({...P(x+i*4.5,y),h:h?sin((i+1)/(n+1)*PI)*4:0})},bar=(x,j)=>pre.push({...P(x,(j-2)*6.8),v:'bar',a:PI/2,L:2.9}),pad=(x,y)=>pads.push(P(x,y)),st=()=>q()<.5?-1:1;
  const O={
   // dva reda barijera s pomjerenim prolazom
   zid:x=>{const a=q()*4|0,b=(a+2)%4;for(const[d,z]of[[0,a],[48,b]]){for(let j=0;j<5;j++)if(j!==z&&j!==z+1)bar(x+d,j);so(x+d-6,(z-1.5)*6.8,4)}return 70},
   koferi:x=>{for(let i=0;i<4;i++){const z=q()*6|0;for(let j=0;j<6;j++)if(j!==z&&q()<.62)san.push({...P(x+i*13+q()*4,(j-2.5)*5.4+q()*1.5),k:2})}return 55},
   // uska staza od čunjeva s ubrzanjima, ko promaši gubi brzinu
   cunjevi:x=>{const y=st()*8;for(let i=0;i<9;i++)for(const z of[-4.6,4.6])san.push({...P(x+i*5.5,y+z),k:3});pad(x+10,y);pad(x+34,y);so(x+16,y,3);return 60},
   avion:x=>{pre.push({...P(x+25,0),v:'avi',L:7,s:st(),br:10,o:60,f:q()});so(x+8,-9,4);so(x+8,9,4);return 60},
   prtljag:x=>{const s=st();for(const d of[0,26])pre.push({...P(x+14+d,0),v:'voz',L:6,s:d?-s:s,br:7.5,o:44,f:q()});return 60},
   // rampe pa zid preko cijele piste: ko preskoči ne gubi ništa
   rampe:x=>{for(const y of[-9,0,9]){ramp.push(P(x+6,y));so(x+12,y,6,1)}for(let j=0;j<5;j++)bar(x+30,j);return 95},
   mlaz:x=>{const d=st();mlaz.push({x:x+18,d});pad(x+18,-d*11);so(x+4,-d*11,3);return 50},
   ajvar:x=>{for(let i=0;i<4;i++)mrlja.push(P(x+i*12,(q()-.5)*26));so(x+8,(q()-.5)*20,7);return 50},
   brzo:x=>{let y=(q()-.5)*16;for(let i=0;i<3;i++){pad(x+i*26,y);so(x+8+i*26,y,3);y=clamp(y+st()*7,-12,12)}return 85}};
  let vr=[],zad='',kx=190;for(let x=130;x<AL-150;){if(x>kx){for(const y of[-12,-6,0,6,12])kut.push(P(x+8,y));kx=x+330;x+=34}
    if(!vr.length){vr=Object.keys(O);for(let i=vr.length;i-->1;){const j=q()*(i+1)|0;[vr[i],vr[j]]=[vr[j],vr[i]]}if(vr[0]===zad)vr.push(vr.shift())}zad=vr.shift();x+=O[zad](x)+34}}
const aerY=o=>{const p=((aerT()*o.br/(2*o.o)+o.f)%1+1)%1;return{y:o.s*(p*2-1)*o.o,a:o.s*PI/2,al:clamp(min(p,1-p)*12,0,1)}};
// predmet zavisi od mjesta: prvi dobija odbranu, zadnji ono što ga vraća u trku
function aerMoc(){if(me.moc)return;const n=field.length,f=n<2?-1:(rank()-1)/(n-1),L=f<0?['raketa','stit','div']:f<.01?['ajvar','ajvar','stit','stit','kofer']:f<.7?['kofer','kofer','raketa','ajvar','stit']:['raketa','raketa','kofer','munja','div'];me.moc=pick(L);aerSlot();beep(520,.1);beep(780,.25)}
function aerSlot(){const b=$('moc'),k=me.moc;b.classList.toggle('ima',!!k);b.setAttribute('aria-label',k?'Baci: '+MOCI[k][0]:'Nemaš predmet');b.innerHTML=k?`<svg viewBox="0 0 24 24" aria-hidden="true">${MOCI[k][1]}</svg><span>${MOCI[k][0]}</span>`:'<span>Predmet</span>'}
function aerBaci(){const k=me.moc;if(!k||state!=='race'||!aer()||me.vrti>.3)return;me.moc=null;aerSlot();beep(620,.12);
  if(k==='raketa'||k==='div'||k==='stit')ef[k]={raketa:2.6,div:6,stit:9}[k];
  else if(k==='kofer'){const c=MP.r.filter(r=>r.tu&&r.x>me.x+3&&r.x<me.x+190&&r.x<AL).sort((a,b)=>a.x-b.x)[0],o={x:+(me.x+4).toFixed(1),y:+me.y.toFixed(1),na:c?c.id:0};kof.push({...o,od:MP.id,t:0});mpSalji({t:'f',v:'kofer',...o})}
  else mpBaci(k);say(MOCI[k][0]+'!',.8)}
function aerUdar(t,u){if(zast()||me.vrti>0||me.cist>0)return false;if(ef.stit>0){ef.stit=0;me.cist=1;say('Štit te spasio!',1);beep(660,.2);return false}me.vrti=1;me.u*=u;me.cist=2.2;shake=.6;say(t,1);beep(150,.35,.14);return true}
let hBio=0;
function aerVozi(n,dt){n.hb=0;if(key.h&&!hBio)aerBaci();hBio=key.h;if(ef.raketa>0&&!n.br){n.th=1;n.nos=1}if(me.vrti>.35)n.th=0;
  const b=me.pad>0||n.nos,vodi=max(me.tot,...MP.r.map(r=>r.tu?r.tot:0)),vm=((ef.raketa>0?66:b?58:42)+(me.draft?4:0)+clamp((vodi-me.tot)/200,0,1)*4)*(ef.mali>0?.72:1);if(me.u>vm)me.u-=min(me.u-vm,46*dt);
  if(me.u>3&&me.z<=0&&abs(n.st)<.15){const e=turn(me.a,0);if(abs(e)<.6)me.a+=clamp(e*1.8,-.6,.6)*dt}if(me.z>0)n.st*=.8;if(stuckT>1.3&&n.th){stuckT=0;back()}}
function aerKorak(dt){ludKorak(dt);if(me.cist>0)me.cist-=dt;const z=me.z||0;
  for(const o of pre){if(o.t>0){o.t-=dt;continue}if(abs(o.x-me.x)>14)continue;let y=o.y,a=o.a;if(o.v!=='bar'){const k=aerY(o);y=k.y;a=k.a}
    const q=near(me.x,me.y,[o.x-cos(a)*o.L,y-sin(a)*o.L],[o.x+cos(a)*o.L,y+sin(a)*o.L]),dx=me.x-q[0],dy=me.y-q[1],d=hypot(dx,dy)||1,R=(o.v==='bar'?1.6:2.5)+(me.big||1)*.6;if(d>R||z>(o.v==='avi'?3.6:1.7))continue;
    if(o.v==='bar'){o.t=12;komad(o.x,me.y,['#e2402f','#fff'],14);beep(130,.18,.14);shake=max(shake,.5);if(!zast()){if(ef.stit>0){ef.stit=0;say('Štit te spasio!',1)}else me.u*=.48}}
    else{aerUdar(o.v==='avi'?'Avion!':'Prtljag!',.6);bump(me,0,0,dx/d,dy/d,R-d,.3)}}
  for(const m of mlaz)if(abs(me.x-m.x)<9&&z<1.5&&!(ef.div>0))me.y+=m.d*12*dt;
  for(const k of kof){k.t+=dt;k.x+=74*dt;const c=k.na===MP.id&&k.od!==MP.id?me:MP.r.find(r=>r.id===k.na);if(c){k.y+=clamp(c.y-k.y,-11*dt,11*dt);if(c===me&&!k.jav){k.jav=1;say('Kofer iza tebe!',.9);beep(880,.1);beep(660,.2)}if(abs(c.x-k.x)<3.4&&abs(c.y-k.y)<2.6&&(c.z||0)<2){k.t=9;komad(k.x,k.y,['#3f8fd0','#9b62c4','#f6f3ea'],14);if(c===me)aerUdar('Pogođen/a si!',.35)}else if(k.x>c.x+12)k.na=0}
    for(const m of mrlja)if(m.t<=0&&hypot(m.x-k.x,m.y-k.y)<2.6){m.t=5;k.t=9}}
  kof=kof.filter(k=>k.t<3.2);if(me.x>=AL)mpCilj()}
/* crtanje aerodroma */
function aerPista(R){
  for(let i=0;i<4;i++)R(170+i*900,-50,330,28,'#b9bbbd');for(const o of pre)if(o.v==='avi')for(const y of[-70,AW+2.2])R(o.x-6,y,12,70-AW-2.2,'#a7a9ad');
  R(-140,-AW+.9,AL+460,.45,'#fff');R(-140,AW-1.35,AL+460,.45,'#fff');for(let x=40;x<AL-30;x+=36)R(x,-.45,18,.9,'#f6f5f0');
  for(const x of[-34,AL+16])for(let i=0;i<10;i++)R(x,-14.4+i*3+(i>4?.6:0),20,1.5,'#f6f5f0');
  for(let x=0;x<AL;x+=600)for(const y of[-9,5.5])for(let i=0;i<2;i++)R(x+230,y+i*2.2,16,1.3,'#f6f5f0cc');
  for(const x of[0,AL])for(let a=0;a<3;a++)for(let b=0;b<20;b++)R(x+a*1.6,-16+b*1.6,1.6,1.6,(a+b)&1?INK:'#fff');
  for(const k of mlaz)R(k.x-9,-AW+1,18,AW*2-2,'#ffffff2e')}
const ploca3=(x,y,a,q)=>{const c=cos(a)*q,s=sin(a)*q,t=tilt?q:0;return(u,w,h=0)=>[x+c*u-s*w+TU[0]*h*t,y+s*u+c*w+TU[1]*h*t]};
function avion(x,y,a,q,boja){const P=ploca3(x,y,a,q),F=(L,h)=>L.map(([u,w])=>P(u,w,h)),tr=[[8.4,0],[7.4,.8],[5.6,1.15],[-5,1.1],[-8.4,.35],[-8.4,-.35],[-5,-1.1],[5.6,-1.15],[7.4,-.8]],kr=[[2.4,1],[-1.6,8.4],[-3.2,8.4],[-1.6,1],[-1.6,-1],[-3.2,-8.4],[-1.6,-8.4],[2.4,-1]],re=[[-6,.4],[-8.2,3.3],[-9.2,3.3],[-8.4,0],[-9.2,-3.3],[-8.2,-3.3],[-6,-.4]];
  g.fillStyle='#2b2a3330';for(const L of[tr,kr,re])g.fill(path(L.map(([u,w])=>{const p=P(u,w);return[p[0]+1.2,p[1]+1.5]}),1));g.strokeStyle=INK;g.lineWidth=.2;
  poly(F(kr,1),'#dfe5e8',1);for(const w of[-3.8,3.8])poly(F([[1.9,w-.6],[1.9,w+.6],[-.9,w+.6],[-.9,w-.6]],.7),boja,1);
  for(let h=.7;h<2.3;h+=.1)poly(F(tr,h),h<1.3?boja:h<1.5?'#fff':'#e9eef0',h<.8);poly(F(tr,2.3),'#fbfcfc',1);poly(F([[7.2,.5],[6.1,.85],[6.1,-.85],[7.2,-.5]],2.35),'#34495a',0);poly(F(re,2.2),'#dfe5e8',1);
  poly([P(-5.6,0,2.3),P(-8.2,0,6),P(-9.2,0,6),P(-8.3,0,2.3)],boja,1)}
function prtljag(x,y,a){const P=ploca3(x,y,a,1),kut3=(u,L,W,h,c,v)=>{const D=[[u-L,-W],[u+L,-W],[u+L,W],[u-L,W]];for(let z=.3;z<h;z+=.25)poly(D.map(p=>P(...p,z)),v,z<.4);poly(D.map(p=>P(...p,h)),c,1)};g.strokeStyle=INK;g.lineWidth=.2;g.fillStyle='#2b2a3338';g.fill(path([P(-6.6,-1),P(7.2,-1),P(7.2,1.9),P(-6.6,1.9)],1));
  kut3(5.4,1.5,1.1,1.2,'#f2c230','#c99a1c');kut3(4.9,.7,.9,2.2,'#fbfaf4','#34495a');[['#3f8fd0','#2c6b9d'],['#c95a45','#8f3a2e']].forEach(([c,v],i)=>{kut3(1.2-i*4.6,1.9,1.1,1,'#b9bfc6','#7d8790');kut3(.4-i*4.6,.8,.8,1.9,c,v);kut3(2.1-i*4.6,.7,.8,1.6,'#9b62c4','#6d4390')})}
function barijera(o){const P=ploca3(o.x,o.y,0,1);g.strokeStyle=INK;g.lineWidth=.2;g.fillStyle='#2b2a3338';g.fill(path([P(.2,-3),P(1.8,-3),P(1.8,3),P(.2,3)],1));for(let i=0;i<6;i++){const a=i-3,c=i&1?'#fff':'#e2402f';poly([P(-.5,a),P(-.5,a+1),P(-.5,a+1,1.5),P(-.5,a,1.5)],i&1?'#d8d6cf':'#b22f20',1);poly([P(-.5,a,1.5),P(.5,a,1.5),P(.5,a+1,1.5),P(-.5,a+1,1.5)],c,1)}}
function kofC(x,y,c){g.save();g.fillStyle='#2b2a3338';g.beginPath();g.arc(x+.4,y+.4,1.2,0,7);g.fill();bb(x,y);g.strokeStyle=INK;g.lineWidth=.18;g.strokeRect(-.45,-2.5,.9,.6);g.fillStyle=c;g.beginPath();g.roundRect(-1.35,-2,2.7,2.1,.3);g.fill();g.stroke();g.fillStyle='#fff6';g.fillRect(-.85,-2,.3,2.1);g.fillRect(.55,-2,.3,2.1);g.restore()}
function aerSitno(o){if(o.k===2)return kofC(o.x,o.y,['#3f8fd0','#9b62c4','#4fae5a','#c95a45'][floor(o.x*7)%4]);g.save();g.fillStyle='#2b2a3338';g.beginPath();g.arc(o.x+.3,o.y+.3,.8,0,7);g.fill();bb(o.x,o.y);g.strokeStyle=INK;g.lineWidth=.16;g.fillStyle='#d8702a';g.fillRect(-.8,-.2,1.6,.4);g.strokeRect(-.8,-.2,1.6,.4);g.fillStyle='#ee8a2e';g.beginPath();g.moveTo(-.6,-.2);g.lineTo(0,-2.1);g.lineTo(.6,-.2);g.closePath();g.fill();g.stroke();g.fillStyle='#fff';g.fillRect(-.36,-1.15,.72,.4);g.restore()}
const mlazC=m=>{avion(m.x,-m.d*(AW+11),-m.d*PI/2,1,'#4fae5a');g.strokeStyle='#ffffffb0';g.lineWidth=.45;g.lineCap='round';g.beginPath();for(let i=0;i<14;i++){const x=m.x-8+i*37%17,f=(clock*1.1+i*.37)%1,y=m.d*(-AW+f*AW*2);g.moveTo(x,y);g.lineTo(x,y+m.d*3.4)}g.stroke()};
const PARK=[0,1,2,3].flatMap(i=>[{x:230+i*900,y:-36,c:'#cf351e'},{x:420+i*900,y:-36,c:'#3f8fd0'}]);
function preC(o){if(o.v==='bar')return barijera(o);const k=aerY(o);g.save();g.globalAlpha=k.al;if(o.v==='avi')avion(o.x,k.y,k.a,1.15,'#e2402f');else prtljag(o.x,k.y,k.a);g.restore()}
// pogled odozgo: prvo ono iza auta (gledano od kamere), pa poslije auta ono ispred
function aerStvari(iza){const D=o=>(o.x-me.x)*TU[0]+((o.v==='bar'?o.y:o.v?aerY(o).y:o.y)-me.y)*TU[1]>-1,v=o=>abs(o.x-me.x)<190;
  if(iza){for(const m of mlaz)if(v(m))mlazC(m);for(const o of PARK)if(abs(o.x-me.x)<230)avion(o.x,o.y,PI/2,1.25,o.c)}
  for(const o of[...pre].filter(o=>o.t<=0&&v(o)&&D(o)===!!iza).sort((a,b)=>b.x*TU[0]+b.y*TU[1]-a.x*TU[0]-a.y*TU[1]))preC(o)}
const stitKrug=(x,y,b=1)=>{g.strokeStyle=`rgba(92,200,236,${.65+.3*sin(clock*9)})`;g.fillStyle='#5cc8ec33';g.lineWidth=.35;g.beginPath();g.arc(x,y,3.9*b,0,7);g.fill();g.stroke()};
function aerVrh(){if(ef.stit>0)stitKrug(me.x+TU[0]*(me.z||0),me.y+TU[1]*(me.z||0),me.big||1);for(const k of kof)kofC(k.x,k.y+sin(k.t*20)*.3,'#cf351e');
  for(const[x,t]of LUK)if(abs(x-me.x)<200)lukC(x,t)}
const LUK=[[0,'START'],[AL,'CILJ']];
function lukC(x,t){const q=[-AW-1,AW+1].map(y=>[x,y]),up=(a,h)=>[a[0]+TU[0]*h*(tilt?1:.2),a[1]+TU[1]*h*(tilt?1:.2)];g.lineCap='round';for(const a of q)for(const[c,l]of[[INK,1.3],['#f6f5f0',.8]]){g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.moveTo(...a);g.lineTo(...up(a,9));g.stroke()}
    g.strokeStyle=INK;g.lineWidth=.25;poly([up(q[0],9.4),up(q[1],9.4),up(q[1],6),up(q[0],6)],t==='CILJ'?'#cf351e':'#14607e',1);g.save();if(KP)bb(...up([x,0],7.7));else{g.translate(...up([x,0],7.7));g.rotate(upright(PI/2))}g.font='800 2.8px Archivo,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(t,0,.1);g.restore()}
/* kamera aerodroma: iza auta, gleda ga pod 45°, a dubina pokazuje pistu daleko naprijed. Sve se crta istim oblicima,
   samo okvir(x,y) prije svakog predmeta podesi platno na njegovu udaljenost */
const kosiAer=()=>aer()&&opt.view==='kos'&&state!=='demo'&&!u3();
let aZ=1,aLat=0,aLag=0;
function kamAer(dt){const u=clamp(me.u/42,0,1),brz=ef.raketa>0||me.pad>0||me.in.nos,cilj=still?1:me.vrti>0?1.22:brz?.8:(me.z||0)>.5?.9:1.14-u*.14;
  aZ+=(cilj-aZ)*min(1,dt*(cilj<aZ?4:2.2));aLat+=(clamp(me.y,-AW-14,AW+14)*.88-aLat)*min(1,dt*7);aLag+=((still?0:clamp((me.u-24)*.13,-1.5,5))-aLag)*min(1,dt*2.5);
  const S=clamp(min(W/40,H/38),W<H?12.5:11,26)*ZM[opt.zoom]*aZ,vid=130+max(0,me.u)*1.7,ay=(touch?.66:.74)-.5;let a=4,b=400,r,h,p,f;
  for(let i=0;i<22;i++){r=(a+b)/2;h=r*.7071;const t=atan2(h,h+vid);let c=t,e=PI/4;for(let j=0;j<18;j++){p=(c+e)/2;Math.tan(PI/4-p)/Math.tan(p-t)>ay/.5?c=p:e=p}f=H/2/Math.tan(p-t);f/(r*cos(PI/4-p))>S?a=r:b=r}
  const A=camA+PI/2,rx=cos(A),ry=sin(A),fx=ry,fy=-rx,tr=still?0:shake*.4,X=me.x-aLag+sin(clock*41)*tr,Y=aLat+sin(clock*53)*tr;
  return{f,h,cp:cos(p),sp:sin(p),rx,ry,fx,fy,x:X-fx*h,y:Y-fy*h,dalj:h+vid+50,bx:0,by:0}}
// tačka svijeta na ekranu: [x, y, piksela po metru, dubina, naprijed, u stranu, v]
function PR3(x,y,z=0){const c=KP,a=x-c.x,b=y-c.y,F=a*c.fx+b*c.fy,G=a*c.rx+b*c.ry,q=c.h-z,d=F*c.cp+q*c.sp,v=q*c.cp-F*c.sp;return[W/2+c.f*G/d,H/2+c.f*v/d,c.f/d,d,F,G,v]}
function okvir(x,y){const c=KP,[X,Y,s,d,,G,v]=PR3(x,y),sh=-s*G*c.cp/d,k=c.sp+v/d*c.cp,n=(c.cp-v/d*c.sp)/k,b=(G*c.sp/d*s-sh*n)/s,e=sh/s/k,m=[s*c.rx+sh*c.fx,-s*k*c.fx,s*c.ry+sh*c.fy,-s*k*c.fy];
  K=k;TU=[c.fx*n+c.rx*b,c.fy*n+c.ry*b];c.bx=-c.fx/k+c.rx*e;c.by=-c.fy/k+c.ry*e;g.setTransform(D*m[0],D*m[1],D*m[2],D*m[3],D*(X-m[0]*x-m[2]*y),D*(Y-m[1]*x-m[3]*y))}
// površina na tlu, odsječena ispred kamere
function tlo3(p,boja){const c=KP,D0=q=>(q[0]-c.x)*c.fx*c.cp+(q[1]-c.y)*c.fy*c.cp+c.h*c.sp-3,o=[];p.forEach((A,i)=>{const B=p[(i+1)%p.length],a=D0(A),b=D0(B);if(a>0)o.push(A);if(a>0!==b>0){const t=a/(a-b);o.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t])}});if(o.length<3)return;
  g.fillStyle=boja;g.beginPath();o.forEach((q,i)=>{const[X,Y]=PR3(...q);i?g.lineTo(X,Y):g.moveTo(X,Y)});g.fill()}
// ploha u prostoru, odsječena ispred kamere: bez toga se zgrada pored kamere razvuče preko cijelog ekrana
function ploha3(p,boja,ivica){const c=KP,D0=q=>((q[0]-c.x)*c.fx+(q[1]-c.y)*c.fy)*c.cp+(c.h-q[2])*c.sp-6,o=[];p.forEach((A,i)=>{const B=p[(i+1)%p.length],a=D0(A),b=D0(B);if(a>0)o.push(A);if(a>0!==b>0){const t=a/(a-b);o.push(A.map((v,k)=>v+(B[k]-v)*t))}});if(o.length>2)poly(o.map(q=>PR3(...q)),boja,ivica)}
function zgrada3(o){const n=o.pts.length,l=[],dub=i=>{const A=o.pts[i],B=o.pts[(i+1)%n];return((A[0]+B[0])/2-KP.x)*KP.fx+((A[1]+B[1])/2-KP.y)*KP.fy};
  g.lineWidth=clamp(.17*KP.f/max(20,(o.x-KP.x)*KP.fx+(o.y-KP.y)*KP.fy),.8,4);g.strokeStyle=INK;for(let i=0;i<n;i++){const e=o.e[i],A=o.pts[i];if((KP.x-A[0])*e.nx+(KP.y-A[1])*e.ny>0)l.push(i)}
  l.sort((a,b)=>dub(b)-dub(a));for(const i of l){const A=o.pts[i],B=o.pts[(i+1)%n],e=o.e[i],T=(u,z)=>[A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u,z];ploha3([T(0,0),T(1,0),T(1,o.h),T(0,o.h)],col(o.wall,1,e.f),1);
    const nk=max(1,Math.round(e.d/5));for(let f=0;f<o.fl;f++)for(let k=0;k<nk;k++){const z=(f+.3)*o.h/o.fl,Z=(f+.75)*o.h/o.fl,a=(k+.2)/nk,b=(k+.8)/nk;ploha3([T(a,z),T(b,z),T(b,Z),T(a,Z)],col('#54708a',1,e.f),0)}}
  if(o.h<KP.h)ploha3(o.pts.map(p=>[...p,o.h]),col(o.roof,1,1),1)}
function aerCrtaj(dt){KP=kamAer(dt);const c=KP,ekr=()=>g.setTransform(D,0,0,D,0,0),V=(x,y,r=10)=>{const[X,Y,s,d,F]=PR3(x,y);return d>5&&F<c.dalj&&X>-r*s&&X<W+r*s&&Y-14*s<H&&Y>-r*s},x0=c.x-30,x1=c.x+c.dalj+90;
  ekr();g.lineJoin=g.lineCap='round';g.fillStyle=MAPS[LVL.map].bg;g.fillRect(0,0,W,H);
  const R=(x,y,w,h,b)=>{if(x<x1&&x+w>x0){const a=max(x,x0),e=min(x+w,x1);tlo3([[a,y],[e,y],[e,y+h],[a,y+h]],b)}};
  for(let x=floor(x0/40)*40;x<x1;x+=40)R(x,-260,20,520,'#abca83');
  for(const o of blds)if(o.b[0]<x1&&o.b[2]>x0)R(o.b[0]+3,o.b[1]+3,o.b[2]-o.b[0]+4,o.b[3]-o.b[1]+5,'#2b2a3330');
  R(-140,-AW-1.6,AL+460,AW*2+3.2,'#dedbd3');R(-140,-AW-.25,AL+460,AW*2+.5,INK);R(-140,-AW,AL+460,AW*2,'#7d7f88');for(let x=max(-140,floor(x0/24)*24);x<min(x1,AL+320);x+=24)R(x,-AW,12,AW*2,'#0000000b');
  aerPista(R);
  // svjetla uz ivicu piste
  for(let x=max(-120,floor(x0/30)*30);x<min(x1,AL+300);x+=30)for(const y of[-AW-2.6,AW+2.6]){const[X,Y,s,d]=PR3(x,y);if(d>5){g.fillStyle=INK;g.beginPath();g.arc(X,Y,.62*s,0,7);g.fill();g.fillStyle='#ffe38a';g.beginPath();g.arc(X,Y-.15*s,.4*s,0,7);g.fill()}}
  g.lineCap='butt';for(const s of skid){const a=PR3(s[0],s[1]),b=PR3(s[2],s[3]);if(a[3]<5||b[3]<5||a[1]>H+60)continue;g.strokeStyle=s[4]?'#2b2a3355':'#6b553c66';g.lineWidth=.42*a[2];g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}g.lineCap='round';
  const na=(o,f)=>{okvir(o.x,o.y);g.save();f(o);g.restore()};
  for(const o of mrlja)if(V(o.x,o.y))na(o,()=>ludTlo(q=>q===o));for(const o of pads)if(V(o.x,o.y))na(o,padC);
  ekr();for(let i=1;i<trag.length;i++){const a=trag[i-1],b=trag[i],f=i/trag.length;if(hypot(a[0]-b[0],a[1]-b[1])>8)continue;const A=PR3(a[0],a[1],a[2]),B=PR3(b[0],b[1],b[2]);if(A[3]<5||B[3]<5)continue;const n=b[3]?3:1;for(let j=0;j<n;j++){const o=(j-(n-1)/2)*.62;g.strokeStyle=n>1?`hsla(${(clock*300+i*9+j*110)%360},95%,60%,${f*.85})`:`rgba(255,255,255,${f*.35})`;g.lineWidth=(n>1?.6:.9*f)*B[2];g.beginPath();g.moveTo(A[0]+o*A[2],A[1]);g.lineTo(B[0]+o*B[2],B[1]);g.stroke()}}
  // sve što stoji: od najdaljeg prema kameri
  const L=[],dod=(o,f,r,y=o.y)=>{if(V(o.x,y,r)){const F=(o.x-c.x)*c.fx+(y-c.y)*c.fy;L.push([F,()=>{okvir(o.x,y);g.save();f(o);g.restore()}])}},samo=(f,o)=>()=>f(q=>q===o);
  for(const o of salt)if(o.t<=0)dod(o,soC,3);for(const o of ramp)dod(o,samo(ludTlo,o),8);for(const o of san)if(o.t<=0)dod(o,samo(ludStvari,o),4);for(const o of kut)if(o.t<=0)dod(o,samo(ludStvari,o),4);
  for(const o of pre)if(o.t<=0)dod(o,preC,16,o.v==='bar'?o.y:aerY(o).y);for(const m of mlaz)dod(m,mlazC,40,0);for(const o of PARK)dod(o,o=>avion(o.x,o.y,PI/2,1.25,o.c),18);
  for(const o of bil)dod(o,bilbord,10);for(const o of trees)dod(o,o=>drvo(o),9);dod(goat,drawGoat,5);for(const[x,t]of LUK)dod({x,y:0},()=>lukC(x,t),40);
  for(const o of blds)if(o.b[0]<x1&&o.b[2]>x0)L.push([(o.x-c.x)*c.fx+(o.y-c.y)*c.fy,()=>{ekr();zgrada3(o)}]);
  MV=MP.r.length>0;for(const r of MP.r)if(r.tu)dod(r,samo(mpNacrtaj,r),8);for(const k of kof)dod(k,k=>kofC(k.x,k.y+sin(k.t*20)*.3,'#cf351e'),4);
  dod(me,()=>{ludAuto();if(ef.stit>0)stitKrug(me.x+TU[0]*(me.z||0),me.y+TU[1]*(me.z||0),me.big||1)},12);
  L.sort((a,b)=>b[0]-a[0]);for(const q of L)q[1]();
  ekr();for(const p of puffs){const[X,Y,s,d]=PR3(p.x,p.y,.4);if(d<5)continue;g.fillStyle=`rgba(245,243,238,${.6*(1-p.t/1.1)})`;g.beginPath();g.arc(X,Y,(p.r+p.t*2)*s,0,7);g.fill()}
  for(const d of deb){const[X,Y,s,q]=PR3(d.x,d.y,d.z);if(q<5)continue;g.save();g.fillStyle=d.c;g.globalAlpha=clamp((1.5-d.t)*2,0,1);g.translate(X,Y);g.rotate(d.t*9+d.r*20);g.scale(s,s);g.fillRect(-d.r,-d.r,d.r*2,d.r*2);g.restore()}
  for(const r of MP.r)if(r.tu&&V(r.x,r.y)){okvir(r.x,r.y);mpImena(q=>q===r)}
  ekr();const m=g.createLinearGradient(0,0,0,H*.24);m.addColorStop(0,'rgba(222,236,238,.45)');m.addColorStop(1,'rgba(222,236,238,0)');g.fillStyle=m;g.fillRect(0,0,W,H*.24);
  KP=null;ekran(true)}
function aerMini(){const[x,y]=mx([AL,0]);for(let i=0;i<8;i++)for(let j=0;j<2;j++){mm.fillStyle=(i+j)&1?'#0a1e27':'#fff';mm.fillRect(x-6+j*6,y-24+i*6,6,6)}}
function aerHud(){$('time').textContent=fmt(total);$('pos').textContent=field.length>1?`Mjesto ${rank()}/${field.length}`:'Vožnja na vrijeme';$('best').textContent='Do cilja '+km(max(0,AL-me.x));$('salt').textContent=ef.mali>0?'Smanjen/a!':ef.raketa>0?'Raketa!':ef.div>0?'Div!':me.draft?'Zavjetrina!':'Nitro, so: '+got}
$('moc').onpointerdown=e=>{e.preventDefault();aerBaci()};
/* ---------- zajedno: sobe preko servera, svako vozi svoj auto lokalno ---------- */
const SERVER='wss://voznja.infinitycreative.agency/ws', // za GitHub stranicu; inače je server na istoj adresi kao igra
 KASNI=130; // tuđi auti se crtaju malo u prošlosti da se kreću glatko
const NUDI=[['aer','AERODROM'],['lud','LUDILO'],['trka','TRKA'],['pol','POLIGON']].filter(x=>UKLJUCENO['ZAJEDNO_'+x[1]]).map(x=>x[0]);
const MP=window.MP={on:false,soba:null,r:[],rez:null,vrsta:'',por:'',kod:(new URLSearchParams(location.search).get('soba')||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),ws:null,off:null,poz:'',kraj:0};
const mpUrl=()=>(/\.github\.io$/.test(location.host)?SERVER:/claude/.test(location.host)||!/^http/.test(location.protocol)?'':location.protocol.replace('http','ws')+'//'+location.host+'/ws');
const mpSalji=o=>{if(MP.ws?.readyState===1)MP.ws.send(JSON.stringify(o))},mpJa=()=>MP.soba?.ig.find(p=>p.id===MP.id),mpCrta=()=>{if(view==='mp')render()};
const mpAuto=()=>({ime:load('td-ime')||'',c:stats(sv.car).c,sh:stats(sv.car).sh|0});
function mpVeza(prva){const u=mpUrl();if(!u){MP.por='Igra zajedno radi na voznja.infinitycreative.agency';mpCrta();return}
  MP.por='Spajam se...';mpCrta();let w;try{w=new WebSocket(u)}catch{MP.por='Server nije dostupan.';mpCrta();return}MP.ws=w;const rok=setTimeout(()=>w.close(),8000);
  w.onopen=()=>{clearTimeout(rok);MP.pok=0;MP.por='';MP.off=null;w.send(JSON.stringify(prva))};
  w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(MP.ws===w)mpPoruka(m)};
  w.onclose=()=>{clearTimeout(rok);if(MP.ws!==w)return;MP.ws=null;if(MP.kljuc&&(MP.pok=(MP.pok||0)+1)<=7){MP.por='Veza je prekinuta, spajam ponovo...';mpCrta();if(MP.on)say('Veza je prekinuta',2);setTimeout(()=>{if(!MP.ws&&MP.kljuc)mpVeza({t:'udji',kod:MP.kod,kljuc:MP.kljuc,...mpAuto()})},min(4000,400*2**MP.pok))}
    else{const b=!!MP.soba;mpOcisti();MP.por=b?'Veza sa sobom je izgubljena.':'Server nije dostupan. Probaj malo kasnije.';mpCrta()}}}
function mpOcisti(){MP.on=false;MP.soba=MP.kljuc=MP.rez=null;MP.r=[];const w=MP.ws;MP.ws=null;w?.close();if(state!=='demo'){setLevel(sv.lv);reset('demo');$('pause').hidden=true;show('mp')}}
function mpIzadji(){mpSalji({t:'izadji'});MP.por='';mpOcisti();mpCrta()}
function mpPoruka(m){
  if(m.t==='ti'){MP.id=m.id;MP.kljuc=m.kljuc;MP.kod=m.kod}
  else if(m.t==='soba'){const n=MP.soba?.ig.length||0;MP.soba=m;for(const r of MP.r)r.tu=m.ig.find(p=>p.id===r.id)?.tu??false;if(m.ig.length>n&&n&&state!=='race')beep(660,.15);if(view!=='mp'&&state==='demo')show('mp');else mpCrta();
    // server je u međuvremenu završio rundu (npr. dok nas nije bilo)
    if(MP.on&&!m.trka)mpKraj(null)}
  else if(m.t==='greska'){MP.por=m.m;const w=MP.ws;MP.ws=null;w?.close();if(MP.kljuc){mpOcisti();MP.por='Soba više ne postoji.'}mpCrta()}
  else if(m.t==='otisao'){if(MP.on&&MP.r.some(r=>r.id===m.id)){say(m.ime+' je otišao/la',1.5);MP.r=MP.r.filter(r=>r.id!==m.id);field=[me,...MP.r]}}
  else if(m.t==='start')mpStart(m);
  else if(m.t==='s'){const n=performance.now();for(const[id,t,...d]of m.l){const o=n-t;MP.off=MP.off===null?o:min(o,MP.off+.02);const r=MP.r.find(r=>r.id===id);if(!r)continue;r.buf.push([t,...d]);if(r.buf.length>12)r.buf.shift()}}
  else if(m.t==='f'){const r=MP.r.find(r=>r.id===m.id);if(!MP.on||!lud()&&!aer())return;if(m.v==='kofer'&&aer())kof.push({x:m.na===MP.id?min(m.x,me.x-14):m.x,y:m.y,na:m.na,od:m.id,t:0});else if(m.v==='ajvar')mrlja.push({x:m.x,y:m.y,t:0});else if(m.v==='munja'&&state==='race'){if(ef.raketa>0||ef.div>0)say('Munja te promašila!',1);else if(ef.stit>0){ef.stit=0;say('Štit te spasio!',1)}else{ef.mali=3;say((r?.ime||'Neko')+' baca munju!',1.3);shake=.6;beep(120,.4,.15)}}}
  else if(m.t==='ispao'){const r=MP.r.find(r=>r.id===m.id);if(MP.on&&pol()&&r){r.van=1;r.hp=0;polPuf(r);const mi=m.ko===MP.id;if(state==='race'){say(m.ime+' ispada!'+(mi?' Tvoj udarac!':'')+(m.ost>1?' Ostalo '+m.ost:''),1.8);beep(mi?880:330,.3)}}}
  else if(m.t==='cilj'){if(state==='race')say(m.ime+' je u cilju! Još 45 s',2)}
  else if(m.t==='kraj')mpKraj(m)}
function mpStart(m){const red=m.red;MP.rez=null;MP.s0=i=>m.mod==='aer'?-8:-8-(i>>1)*7;const i=red.indexOf(MP.id);if(i<0)return;const l=m.mod==='aer'?aerLvl(m.seme):m.mod==='pol'?polLvl(m.seme,red.length-1):m.mod==='lud'?ludLvl(0,m.seme,m.staza):(q=>({...LEVELS[q],i:q,mode:'race',laps:m.krug,name:LEVELS[q].name.split(',')[0]+', trka'}))(m.staza>=0&&m.staza<LEVELS.length?m.staza:m.seme%LEVELS.length);
  if(l.mode==='lud')l.name='Ludilo zajedno';MP.on=true;MP.red=i;MP.red_n=red.length;MP.off=null;MP.vrsta=m.mod;MP.gotov=false;MP.r=red.filter(id=>id!==MP.id).map(id=>{const p=MP.soba.ig.find(p=>p.id===id)||{ime:'?',c:'#999',sh:0};return{...mkcar(p.c,0,0,1,p.ime),id,ime:p.ime,sh:p.sh,tu:true,buf:[],z:0,big:1,fl:0,v:0,r:0,st:0,a:0,u:0,k:red.indexOf(id)}});
  setLevel(l.i,l);start();cd=m.za/1000;MP.t0=performance.now()+m.za;MP.kraj=MP.t0+LT*1000}
// mjesto na startu, isti auti po snazi za sve
function mpReset(){const o=i=>aer()?(i-(MP.red_n-1)/2)*3.9:(i&1?1:-1)*min(3.2,LVL.lc-.6);Object.assign(me,{pw:1.25*(lud()||aer()?2.3:1),pw0:1.25,gp:lud()||aer()?2.1:1.12,nz:1.6,c:mpJa()?.c||stats(sv.car).c});place(me,MP.s0(MP.red),o(MP.red));me.tot=me.s0=MP.s0(MP.red);s0L=me.tot;for(const r of MP.r){place(r,MP.s0(r.k),o(r.k));r.tot=MP.s0(r.k);r.buf=[]}field=[me,...MP.r];all=[me];camA=me.a}
const mpM=()=>lud()?predjeno():pol()?max(0,me.hp):me.tot;
function mpGotov(o){if(MP.gotov)return;MP.gotov=true;MP.moj=o;mpSalji({t:'gotov',...o})}
function mpCilj(){total=(performance.now()-MP.t0)/1000;clearTouch();state='end';me.o=2;const pay=40+got*2;sv.salt+=pay;save();res={pay,nove:[],d:'Vrijeme '+fmt(total)};mpGotov({m:Math.round(me.tot),v:+total.toFixed(2),b:0});beep(880,.5);$('pause').hidden=true;for(const k in key)key[k]=0;show('mp')}
function mpKraj(m){if(MP.on&&(state==='race'||state==='count')){MP.gotov=true;if(lud())ludKraj();else{clearTouch();state='end';res={pay:0,nove:[],d:''};$('pause').hidden=true;for(const k in key)key[k]=0}}
  const vozio=MP.on;MP.on=false;if(m){MP.rez=m;const i=m.r.findIndex(x=>x.id===MP.id);if(vozio&&i>=0&&m.r.length>1){MP.nag=[60,40,25][i]||10;sv.salt+=MP.nag;save()}else MP.nag=0;if(i===0&&m.r.length>1)beep(1320,.5)}if(state!=='demo'||view==='mp')show('mp')}
// tuđi auto između dva primljena položaja
function mpPomjeri(){if(!MP.r.length||MP.off===null)return;const t=performance.now()-MP.off-KASNI;for(const r of MP.r){const b=r.buf;if(!b.length)continue;let i=b.length-1;while(i>0&&b[i][0]>t)i--;const A=b[i],B=b[i+1];
  if(B&&hypot(B[1]-A[1],B[2]-A[2])<30){const q=clamp((t-A[0])/(B[0]-A[0]||1),0,1),L=k=>A[k]+(B[k]-A[k])*q;Object.assign(r,{x:L(1),y:L(2),a:A[3]+turn(A[3],B[3])*q,u:L(4),z:L(5),big:L(6),fl:A[7]});r.m=L(8)}
  else{const e=clamp((t-A[0])/1000,0,.25);Object.assign(r,{x:A[1]+cos(A[3])*A[4]*e,y:A[2]+sin(A[3])*A[4]*e,a:A[3],u:A[4],z:A[5],big:A[6],fl:A[7]});r.m=A[8]}
  if(pol()){if(!r.van)r.hp=r.m;r.rak=0}r.tot=lud()?r.m+s0L:r.m;r.in.nos=r.fl&1;if(r.fl&2&&rnd()<.3)puff(r.x,r.y,.6)}}
function mpSudar(){if(state!=='race'||total<1.5)return;if(pol()){if(me.hp>0)for(const r of MP.r)if(r.tu&&r.buf.length&&r.hp>0&&hypot(r.x-me.x,r.y-me.y)<9)polSudar(me,{...r,v:0,r:0});return}for(const r of MP.r){if(!r.tu||!r.buf.length)continue;const d=hypot(r.x-me.x,r.y-me.y);if(d>9||abs((me.z||0)-r.z)>1.4)continue;const M=me.big||1;
  if(r.big>1.5&&M<1.5){if(d<4.6&&!(me.vrti>0)&&!(ef.raketa>0)){me.vrti=1;me.u*=.45;shake=.6;beep(110,.3,.12);say(r.ime+' te je zgazio!',1.2)}}
  else if(M<1.5&&!(ef.raketa>0)){const u=me.u;cars2(me,{...r,v:0,r:0});if(abs(me.u-u)>5&&me.hit<.2){me.hit=.4;beep(140,.12,.1)}}}}
function mpBaci(k){if(k==='ajvar'){const x=me.x-cos(me.a)*5,y=me.y-sin(me.a)*5;mrlja.push({x,y,t:1.5});mpSalji({t:'f',v:'ajvar',x:+x.toFixed(1),y:+y.toFixed(1)})}else mpSalji({t:'f',v:'munja'})}
setInterval(()=>{if(!MP.on)return;if(lud()&&(state==='race'||state==='count')&&performance.now()>MP.kraj+300){state='race';left=0;ludKraj();return}
  if(pol()&&state==='race'){const n=performance.now();if(n-last>1500){me.hp-=min(1.2,(n-(MP.hid||n))/1000)*12;MP.hid=n;if(me.hp<=0)polIspad(me)}else MP.hid=0} // skrivena kartica ne smije čuvati auto
  if(state==='race'||state==='end')mpSalji({t:'p',d:[me.x,me.y,me.a%(2*PI),me.u,me.z||0,me.big||1,(me.in.nos||me.pad>0||ef.raketa>0?1:0)|(me.vrti>0?2:0)|(ef.stit>0?4:0),MP.gotov?MP.moj?.m||0:mpM()].map(v=>+(+v||0).toFixed(2))})},66);
function mpNacrtaj(v){for(const r of MP.r){if(!r.tu||!v(r)||pol()&&!(r.hp>0))continue;const z=r.z||0,b=r.big||1;g.save();if(z>.05){g.fillStyle='#2b2a3355';g.beginPath();g.ellipse(r.x,r.y,3*b,1.5*b,r.a,0,7);g.fill()}g.translate(r.x+TU[0]*z,r.y+TU[1]*z);g.scale(b,b);drawCar({...r,x:0,y:0,a:r.a+(r.fl&2?clock*9:0),bez:z>.05});if(r.fl&4)stitKrug(0,0);g.restore()}}
function mpImena(v){for(const r of MP.r){if(!r.tu||!v(r)||pol()&&!(r.hp>0))continue;g.save();bb(...gore(r.x,r.y,(r.z||0)+3.4*(r.big||1)));if(KP){const q=clamp(22/(2.5*PR3(r.x,r.y)[2]),.3,1);g.scale(q,q)}g.font='800 2.5px Archivo,sans-serif';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(r.ime).width/2+.9;g.fillStyle=r.c;g.strokeStyle=INK;g.lineWidth=.22;g.beginPath();g.roundRect(-w,-1.7,2*w,3.4,.8);g.fill();g.stroke();g.lineWidth=.7;g.strokeStyle='#fff';g.fillStyle=INK;g.strokeText(r.ime,0,.1);g.fillText(r.ime,0,.1);g.restore()}}
function mpMeni(){const S=MP.soba,ja=MP.id,por=MP.por?`<p class="new" role="status">${esc(MP.por)}</p>`:'';
  if(!S)return`<p>Napravi sobu, pošalji kod ekipi i vozite zajedno. Do 8 igrača, svako na svom uređaju.</p>${por}<div class="o"><label for="mpi">Tvoje ime</label><input id="mpi" maxlength="14" autocomplete="off" value="${esc(load('td-ime')||'')}"></div><div class="o">${B('mpn','Napravi sobu',MP.kod?'':'class="go"')}</div><div class="o"><label for="mpk">Kod sobe</label><input id="mpk" class="kod" maxlength="4" autocomplete="off" autocapitalize="characters" value="${esc(MP.kod)}">${B('mpu','Uđi',MP.kod?'class="go"':'')}</div>`;
  const dom=S.dom===ja,voz=MP.on&&(state==='race'||state==='count'),R=MP.rez,tek=S.trka&&!voz;let h=por;
  if(R&&!S.trka){const L=R.mod==='lud';h+=`<p class="big">${R.r[0]?.id===ja&&R.r.length>1?'Pobjeda je tvoja!':R.r.length>1?'Pobjeda: '+esc(R.r[0].ime):'Kraj runde'}</p><ol class="mpr">${R.r.map(x=>`<li${x.id===ja?' class="me"':''}><i style="background:${esc(x.c)}"></i><span>${esc(x.ime)}</span><b>${L?km(x.m):R.mod==='pol'?(x.v?'izdržano '+fmt(x.v):'do kraja'):x.v?fmt(x.v):'nije stigao/la'}</b><em>+${x.plus}</em></li>`).join('')}</ol>${res&&res.pay!==undefined?`<p>Zarađeno: <b class="salt">+${res.pay+(MP.nag||0)} soli</b></p>`:''}${res?.nove?.length?`<p class="new">Nova sličica u albumu!</p><div class="nk">${res.nove.map(k=>kartaH(k,1)).join('')}</div>`:''}`}
  else if(tek)h+=`<p class="big">${MP.on?'Gotovo! Čekamo ostale':'Runda je u toku'}</p><p>${MP.on?(res?.t?esc(res.t)+'. ':esc(res?.d||'')):'Ulaziš u sljedeću rundu.'}</p>`;
  h+=`<div class="danas sob"><span>Kod sobe</span><strong>${esc(S.kod)}</strong>${B('mpp','Pošalji link')}</div><ul class="mpr">${[...S.ig].sort((a,b)=>b.bod-a.bod).map(p=>`<li${p.id===ja?' class="me"':''}${p.tu?'':' style="opacity:.5"'}><i style="background:${esc(p.c)}"></i><span>${esc(p.ime)}${p.id===S.dom?' (domaćin)':''}${p.tu?'':', čekamo da se vrati'}</span><b>${p.bod} bod.</b></li>`).join('')}</ul>`;
  if(!S.trka){const N=S.nudi||NUDI,M=S.mod;if(M==='aer')h+=`<div class="danas"><strong>Aerodrom Tuzla</strong><p>Ravna pista od ${(AL/1000).toFixed(1).replace('.',',')} km. Prvi na cilju pobjeđuje.</p><p>Kutije s upitnikom daju predmet, plave strelice ubrzanje. Čuvaj se aviona, barijera i kofera.</p></div>`;
    if(dom){if(N.length>1)h+=`<div class="o"><span>Igra</span>${N.map(k=>B('mpm:'+k,MODE[k==='trka'?'race':k],`aria-pressed="${M===k}"`)).join('')}</div>`;
      if(M==='pol')h+=`<p>Zadnji auto na poligonu pobjeđuje. Udaraj druge i ostani u krugu.${S.ig.length<2?' Za poligon treba bar dvoje.':''}</p>`;
      else if(M!=='aer')h+=`<div class="o"><label for="mps">Staza</label><select id="mps"><option value="-1">Svaki put druga</option>${LEVELS.map((l,i)=>`<option value="${i}"${S.staza===i?' selected':''}>${MAPS[l.map].name}: ${l.name}</option>`).join('')}</select></div>`;
      if(M==='trka')h+=`<div class="o"><span>Krugovi</span>${[1,2,3].map(k=>B('mpl:'+k,k,`aria-pressed="${S.krug===k}"`)).join('')}</div>`}
    else h+=M==='aer'?'<p>Čekamo da domaćin krene.</p>':M==='pol'?'<p>Poligon: zadnji auto pobjeđuje. Čekamo da domaćin krene.</p>':`<p>${M==='lud'?'Ludilo':'Trka, krugova: '+S.krug}, ${S.staza<0?'svaki put druga staza':esc(LEVELS[S.staza]?.name||'')}. Čekamo da domaćin krene.</p>`}
  return h}
const mpDugmad=()=>{const S=MP.soba;if(!S)return'';const voz=MP.on&&(state==='race'||state==='count');return B('mpx','Izađi iz sobe')+(voz?B('mpv','Nastavi','class="go"'):!S.trka&&S.dom===MP.id&&(S.mod!=='pol'||S.ig.filter(p=>p.tu).length>1)?B('mpg',S.ig.length>1?'Kreni':'Kreni sam/a','class="go"'):'')};
const mpIme=()=>{const v=$('mpi')?.value.trim();if(!v){MP.por='Upiši ime da te ekipa prepozna.';render();$('mpi')?.focus();return false}store('td-ime',v.slice(0,14));return true};
async function mpKlik(a,x,b){if(a==='mpn'){if(mpIme())mpVeza({t:'novi',...mpAuto()})}
  else if(a==='mpu'){const k=($('mpk')?.value||'').toUpperCase().replace(/[^A-Z]/g,'');if(!mpIme())return;MP.kod=k;if(k.length!==4){MP.por='Kod sobe ima 4 slova.';render();return}mpVeza({t:'udji',kod:k,...mpAuto()})}
  else if(a==='mpx')mpIzadji();else if(a==='mpv')show(null);else if(a==='mpg')mpSalji({t:'kreni'});else if(a==='mpm')mpSalji({t:'postavi',mod:x});else if(a==='mpl')mpSalji({t:'postavi',krug:+x});
  else if(a==='mpp'){const u=(/\.github\.io$/.test(location.host)?'https://voznja.infinitycreative.agency/':location.origin+location.pathname)+'?soba='+MP.soba.kod;try{if(touch&&navigator.share)await navigator.share({title:'Vožnja',text:'Uđi u sobu '+MP.soba.kod,url:u});else{await navigator.clipboard.writeText(u);b.textContent='Link je kopiran'}}catch(e){if(e.name!=='AbortError')b.textContent='Pošalji kod '+MP.soba.kod}}}
/* ---------- zvuk ---------- */
let AC,E;
function audio(){if(!opt.snd){AC?.suspend();return}try{if(!AC){AC=new AudioContext;const G=(v,to)=>{const n=AC.createGain();n.gain.value=v;n.connect(to);return n};
    const b=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const mkn=f=>{const s=AC.createBufferSource(),q=AC.createBiquadFilter(),n=G(0,AC.destination);s.buffer=b;s.loop=true;q.type='bandpass';q.frequency.value=f;s.connect(q);q.connect(n);s.start();return n};E={ty:mkn(1500)}}AC.resume()}catch{}}
function beep(f,d=.15,v=.08){if(!AC||!opt.snd)return;const o=AC.createOscillator(),n=AC.createGain();o.frequency.value=f;n.gain.setValueAtTime(v,AC.currentTime);n.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);o.connect(n);n.connect(AC.destination);o.start();o.stop(AC.currentTime+d)}
// motor namjerno nema zvuk, čuje se samo škripa guma
function sound(){if(!E)return;const on=opt.snd&&!paused&&(state==='race'||state==='count');E.ty.gain.setTargetAtTime(on&&me.lp?.05:0,AC.currentTime,.05)}

let nosP=false,sjaj=0,brzL=0; // nosP: prazan nitro čeka da se malo napuni, da ne treperi
let car0=null,look=[0,0],W,H,D=1,cam=null,zoom=1,acc=0,shake=0;
function size(){D=min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D}addEventListener('resize',()=>{size();if(bio3)sv3.velicina()});size();
function step(dt){msgT-=dt;
  if(state==='count'){const o=Math.ceil(cd);if(o!==lastB){lastB=o;beep(440)}cd-=dt;if(MP.on)cd=min(cd,(MP.t0-performance.now())/1000);say(String(clamp(o,1,3)),.2);if(cd<=0){state='race';say('Kreni!',1);beep(880,.4)}}
  else{time+=dt;lapT+=dt;me.fine=opt.drive==='fino'||state!=='race';if(state==='race')total+=dt;for(const c of all)if(c!==me||state!=='race'&&!krug())(pol()?polAi:ai)(c,dt);
    if(state==='race'&&!(izT>0)){const n=me.in,t=(key.r?1:0)-(key.l?1:0);if(touch&&opt.kom!=='dug'&&!key.l&&!key.r&&!key.h&&(opt.kom==='dzo'||!key.u&&!key.d))touchIn(n,dt);else{n.st+=clamp(t-n.st,-dt*(t?8:12),dt*(t?8:12));n.th=key.u?1:0;n.br=key.d?1:0;n.hb=key.h?1:0;if(me.nitro<=0)nosP=true;else if(!key.n||me.nitro>.15)nosP=false;n.nos=key.n&&key.u&&!nosP?1:0;if(n.nos)me.nitro=max(0,me.nitro-dt*.28/me.nz)}if(lud())ludVozi(n,dt);if(aer())aerVozi(n,dt);if(pol()){me.nitro=min(1,me.nitro+dt*.07);if(me.rak>0&&!n.br)n.th=n.nos=1}stuckT=abs(me.u)<1.2&&total>3?stuckT+dt:0;if(stuckT>.3&&n.th&&abs(n.st)>.3){me.a+=n.st*1.7*dt;me.x-=cos(me.a)*.8*dt;me.y-=sin(me.a)*.8*dt} /* nos u ivičnjaku: gas i skretanje ga otkače */}
    for(const c of all){c.road=onRoad(c.x,c.y);c.pad-=dt;c.draft=0;if(!c.civ){for(const p of pads)if(hypot(p.x-c.x,p.y-c.y)<4&&c.pad<=0){c.pad=1.1;if(c===me){if(lud())poen(15);else say('Ubrzanje!',.8)}}
      for(const q of aer()?MP.r:all)if(q!==c&&q.dir>0&&c.u>14){const X=q.x-c.x,Y=q.y-c.y,f=X*cos(c.a)+Y*sin(c.a),l=-X*sin(c.a)+Y*cos(c.a);if(f>4&&f<24&&abs(l)<2.4)c.draft=1}}}
    if(me.draft)me.nitro=min(1,me.nitro+dt*.09);
    acc+=dt;while(acc>=1/120){acc-=1/120;for(const c of all){phys(c,1/120);collide(c);rail(c)}for(let i=0;i<all.length;i++)for(let j=0;j<i;j++)if(abs(all[i].x-all[j].x)<6&&abs(all[i].y-all[j].y)<6){if(pol())polSudar(all[i],all[j]);else if(cars2(all[i],all[j])&&cist()&&(all[i]===me||all[j]===me))cistUdar()}if(MP.on)mpSudar()}
    if(state==='race'){istrazi(dt);if(!slob()&&!lud()&&!pol()&&!aer()&&!izz()&&!MP.on)while(rec.length/3<=lapT*10)rec.push(Math.round(me.x*10),Math.round(me.y*10),Math.round(me.a*100))}
    const pl=floor(me.tot/LEN);if(pol())polKorak(dt);else for(const c of all)if(c!==me&&!c.kr)track(c);trackMe();
    if(floor(me.tot/LEN)>pl&&me.tot>LEN*.5&&floor(me.tot/LEN)>=lap){if(state==='race'&&!lud()&&MP.on){if(lap>=laps())finish();else say('Krug '+(lap+1)+'/'+laps(),1.5)}else if(state==='race'&&izz())finish();else if(state==='race'&&!lud()){saveGh();const nb=!best||lapT<best;if(nb){best=lapT;sv.best[LVL.id]=best;save()}if(LVL.mode==='race'&&lap>=laps())finish();else if(LVL.mode!=='dost')say(LVL.mode==='race'&&lap+1===laps()?'Posljednji krug!':(nb?'Najbolji krug! ':'Krug ')+fmt(lapT),2.5)}lap++;lapT=0;rec=[];split=[];if(state==='race')loadGh()}
    if(state==='race'&&LVL.mode==='dost'){left-=dt;if(me.tot>=gates[gi].s){gi++;beep(880,.25);if(gi>7)finish();else{left+=gates[gi].t;say('Dostavljeno '+gi+'/8',1.2)}}if(state==='race'&&left<=0)finish()}
    if(state==='race'&&lud())ludKorak(dt);if(state==='race'&&aer())aerKorak(dt);if(izz())izzKorak(dt);
    if(state==='race'&&LVL.mode==='elim'){left-=dt;if(left<=0){left=25;const c=[...field].sort((a,b)=>a.tot-b.tot)[0];if(c===me)finish();else{for(let i=0;i<10;i++)puff(c.x+J(3),c.y+J(3),1);field=field.filter(x=>x!==c);all=all.filter(x=>x!==c);pos=rank();if(field.length<2)finish();else{say(c.name+' ispada!',1.6);beep(330,.3)}}}}
    if(state==='race'&&!pol()){posT+=dt;const n=rank();if(n!==pos&&posT>1.2){const o=[...field].sort((a,b)=>b.tot-a.tot),i=o.indexOf(me);if(total>4&&msgT<=0){if(n<pos)o[i+1]&&say(o[i+1].name+' je iza tebe!',1.3),beep(700,.12);else o[i-1]&&say(o[i-1].name+' te prestiže!',1.3)}pos=n;posT=0}}
    const mag=lud()?(ef.magnet>0||imaMod('magnet')?11:2.9*me.big):3;for(const s of salt){s.t-=dt;if(s.t<=0&&hypot(s.x-me.x,s.y-me.y)<mag){s.t=lud()?16:40;got++;if(lud()){poen(10);beep(700+min(12,comb)*60,.07,.05);me.nitro-=.06}if(slob()&&state==='race'){sv.salt++;save()}me.nitro=min(1,me.nitro+.1)}}
    for(const c of all){const sk=(c.sl>.15&&abs(c.u)>5)||(c.in.hb&&abs(c.u)>3);const P=[-1,1].map(o=>[c.x-cos(c.a)*1.8-sin(c.a)*o,c.y-sin(c.a)*1.8+cos(c.a)*o]);
      if(sk&&c.lp){for(let i=0;i<2;i++)skid.push([...c.lp[i],...P[i],c.road]);if(rnd()<.35)puff(...P[rnd()*2|0],c.road?.9:.7)}c.lp=sk&&!(c===me&&me.z>0)?P:null;c.hit*=1-dt*4}
    while(skid.length>900)skid.shift();if(me.hit>.35&&shake<.1)beep(90,.25,.3);shake=max(me.hit,shake*(1-dt*7))}
  for(const p of puffs){p.t+=dt;p.x+=p.dx*dt;p.y+=p.dy*dt}while(puffs[0]?.t>1.1)puffs.shift();
  const k=min(1,dt*(opt.cam==='rot'?5:10)),q=min(1,dt*3.8),[VX,VY]=wv(me),lk=opt.cam==='sj'?.62/Math.sqrt(ZM[opt.zoom]):0,kl=min(1,dt*2.2);if(!cam)look=[0,0];look[0]+=(VX*lk-look[0])*kl;look[1]+=(VY*lk-look[1])*kl;
  car0=car0&&cam?[car0[0]+(me.x-car0[0])*k,car0[1]+(me.y-car0[1])*k]:[me.x,me.y];cam=[car0[0]+look[0],car0[1]+look[1]];
  if(kosiAer());else if(rotC()){ // opruga: mali otklon jedva pomjera kameru, veći je povuče mekano
    const e=turn(camA,me.a),t=clamp(abs(e)/.7,0,1),w=(.9+2.7*t*t*(3-2*t))*clamp(abs(me.u)/5,.25,1)*(lud()?1.45:1);camV+=(w*w*e-2*w*camV)*dt;camA+=camV*dt}
  else{camV=0;camA+=turn(camA,-PI/2)*q}
  if(kosiAer()){camV=0;camA+=turn(camA,clamp(turn(0,me.a)*.35,-.3,.3))*min(1,dt*4)}zoom+=((1.06-min(.3,abs(me.u)*.0085))-zoom)*min(1,dt*1.6)}
// vožnja bez protivnika: zvjezdice po vremenu, mjereno prema stazi
const ciljevi=()=>{let t=0;for(let k=0;k<N;k++)t+=DS/VM[k];const q=t*laps()*(sky()==='kisa'?1.05:1)*{l:1.12,s:1,t:.92}[opt.diff];return[.9,1.04,1.32].map(k=>Math.round(q*k+4))};
function finish(){if(MP.on)return mpCilj();clearTouch();if(izz())return izzKraj();const m=LVL.mode,o=[...field].sort((a,b)=>b.tot-a.tot);let p=o.indexOf(me)+1,ok,t,d;state='end';me.o=2;
  if(m==='dost'){ok=gi>7;p=ok?(left>12?1:left>5?2:3):6;t=ok?'Svi ćevapi su dostavljeni':'Ćevapi su se ohladili';d=ok?`Ostalo ti je ${left.toFixed(1).replace('.',',')} s`:`Dostavljeno ${gi} od 8`}
  else if(sam()){const c=ciljevi(),i=c.findIndex(x=>total<=x);p=i<0?4:i+1;ok=p<4;t='Vrijeme '+fmt(total);d=ok?(p>1?`Za ${'★'.repeat(5-p)} treba ${fmt(c[p-2])}`:'Sve tri zvjezdice')+(best?`, najbolji krug ${fmt(best)}`:''):`Za zvjezdicu treba ${fmt(c[2])}`}
  else{ok=p<4&&p<=opt.riv;t=p+'. mjesto';d=`Vrijeme ${fmt(total)}`+(best&&m==='race'?`, najbolji krug ${fmt(best)}`:'')}
  const pay=Math.round(([100,70,50][p-1]||20)*(1+inMap(LI)*.15)*{l:.8,s:1,t:1.3}[opt.diff])+got*2,st=ok?4-p:0,un=ok&&inMap(LI)+1===sv.u[LVL.map]&&hasNext();
  sv.salt+=pay;sv.st[LVL.id]=max(sv.st[LVL.id]||0,st);if(un)sv.u[LVL.map]++;
  if(ok&&!UKLJUCENO.SLOBODNA&&LVL.id==='tito'&&!sv.alb.includes('kapija')){sv.alb.push('kapija');d+='. Sličica Kapije je u albumu'} // nijedna staza ne prolazi uz samu Kapiju
  save();res={ok,t,d,pay,un,list:m==='race'&&o.length>1?o:null};beep(ok?880:220,.5);$('pause').hidden=true;for(const k in key)key[k]=0;show('end')}

/* ---------- crtanje ---------- */
// oblici: golf, fićo, stojadin, mečka, reli, žuti golf 2 (g2: crni branici, letvice i maska, čelične felge)
const bodyP=(f,bk,n)=>{const b=new Path2D;b.moveTo(-2.24,-.7);b.quadraticCurveTo(-2.32,-bk,-2.32+bk*.45,-1);b.lineTo(2.3-f*.7,-.99);b.quadraticCurveTo(2.32,-.95+f*.12,2.32+n,0);b.quadraticCurveTo(2.32,.95-f*.12,2.3-f*.7,.99);b.lineTo(-2.32+bk*.45,1);b.quadraticCurveTo(-2.32,bk,-2.24,.7);b.closePath();return b};
const SH2=[{l:1,w:1,rw:-1.65,p:bodyP(1,.95,.04)},{l:.82,w:.92,rw:-1.35,p:bodyP(1.7,.98,.1),ro:1,ve:1},{l:1,w:.98,rw:-1.75,p:bodyP(.5,.7,0)},{l:1.12,w:1.06,rw:-1.3,p:bodyP(.8,.8,.05),tr:1},{l:1.04,w:1.08,rw:-1.6,p:bodyP(.6,.7,.03),st:'#f6f3ea',sp:1},{l:1,w:1.02,rw:-2.02,p:bodyP(.35,.62,0),ro:1,g2:1}];
function drawCar(c){g.save();g.translate(c.x,c.y);g.fillStyle=c.bez?'#0000':'#2b2a3344';g.save();g.translate(.45,.55);g.rotate(c.a);g.beginPath();g.roundRect(-2.9,-1.25,5.8,2.5,.8);g.fill();g.restore();
  g.rotate(c.a);g.scale(1.22*SH2[c.sh||0].l,1.22*SH2[c.sh||0].w);g.strokeStyle=INK;g.lineWidth=.13;g.fillStyle=INK;
  for(const[x,y,s]of[[1.42,-.93,1],[1.42,.93,1],[-1.42,-.93,0],[-1.42,.93,0]]){g.save();g.translate(x,y);g.rotate(s*c.st);g.fillRect(-.36,-.15,.72,.3);if(SH2[c.sh||0].g2){g.fillStyle='#d3d7da';g.fillRect(-.2,y<0?-.17:.09,.4,.08);g.fillStyle=INK}g.restore()}
  const S=SH2[c.sh||0],b=S.p,rw=S.rw,ul=[(TU[0]*cos(c.a)+TU[1]*sin(c.a))/S.l,(-TU[0]*sin(c.a)+TU[1]*cos(c.a))/S.w],lift=(z,f)=>{g.save();g.translate(ul[0]*z,ul[1]*z);f();g.restore()};
  // branici i lukovi točkova
  const crno=()=>{g.fillStyle='#26262c';g.beginPath();g.roundRect(2.08,-1.02,.36,2.04,.12);g.roundRect(-2.44,-1.02,.3,2.04,.12);for(const x of[-1.42,1.42])for(const y of[-1.07,.93])g.roundRect(x-.5,y,1,.14,.07);g.fill()};if(S.g2&&!tilt)crno();
  if(tilt){for(let z=.2;z<.72;z+=.1)lift(z,()=>{g.fillStyle=S.g2&&z>.35&&z<.45?INK:col(c.c,1,S.g2?.86:.72);g.fill(b);if(z<.25)g.stroke(b);if(S.g2&&z<.45)crno()});g.translate(ul[0]*.72,ul[1]*.72)}g.fillStyle=c.c;g.fill(b);g.save();g.clip(b);g.fillStyle='#ffffff38';g.fillRect(-2.4,-.9,4.7,.42);g.fillStyle='#2b2a3322';g.fillRect(-2.4,.5,4.7,.6);
  if(S.st){g.fillStyle=S.st;g.fillRect(-2.4,-.34,4.8,.24);g.fillRect(-2.4,.1,4.8,.24)}g.restore();g.stroke(b);
  g.lineWidth=.05;g.beginPath();g.moveTo(1.05,-.8);g.lineTo(2,-.62);g.moveTo(1.05,.8);g.lineTo(2,.62);if(S.ve)for(const y of[-.4,-.2,0,.2,.4]){g.moveTo(-2.05,y);g.lineTo(-1.75,y)}if(S.tr){g.moveTo(rw-.12,-.8);g.lineTo(rw-.12,.8)}g.moveTo(-.3,-.95);g.lineTo(-.3,-.84);g.moveTo(-.3,.95);g.lineTo(-.3,.84);g.stroke();
  g.fillStyle=c.c;for(const y of[-1.12,.98]){g.beginPath();g.roundRect(.55,y,.24,.16,.05);g.fill();g.stroke()}
  g.fillStyle='#34495a';g.beginPath();g.moveTo(.95,-.82);g.quadraticCurveTo(1.2,0,.95,.82);g.lineTo(.4,.66);g.lineTo(.4,-.66);g.closePath();g.fill();
  g.beginPath();g.moveTo(rw,-.76);g.lineTo(rw+.4,-.62);g.lineTo(rw+.4,.62);g.lineTo(rw,.76);g.closePath();g.fill();g.fillRect(rw+.5,-.84,-.2-rw,.13);g.fillRect(rw+.5,.71,-.2-rw,.13);
  g.fillStyle='#ffffff66';g.beginPath();g.moveTo(.95,-.6);g.lineTo(1.02,-.25);g.lineTo(.45,-.1);g.lineTo(.45,-.5);g.fill();g.lineWidth=.06;g.strokeRect(rw+.42,-.66,-.02-rw,1.32);
  // kabina: staklo pa krov
  const roof=()=>{if(!tilt)return;const B=[[rw,-.8],[1,-.8],[1,.8],[rw,.8]],T=[[rw+.42,-.66],[.42,-.66],[.42,.66],[rw+.42,.66]],H=.62;g.lineWidth=.08;for(let i=0;i<=6;i++){const t=i/6;lift(t*H,()=>poly(B.map((p,j)=>[p[0]+(T[j][0]-p[0])*t,p[1]+(T[j][1]-p[1])*t]),i?'#34495a':'#22313d',i===0))}
    lift(H,()=>{poly(T,c.c,1);g.fillStyle='#ffffff40';g.fillRect(rw+.5,-.56,-.2-rw,.3);if(S.st){g.fillStyle=S.st;g.fillRect(rw+.44,-.34,-.06-rw,.2);g.fillRect(rw+.44,.1,-.06-rw,.2)}if(S.g2){g.fillStyle='#26262c';for(const y of[-.66,.58])g.fillRect(rw+.42,y,-rw,.08)}})};
  if(S.g2){g.fillStyle='#26262c';g.fillRect(1.93,-.82,.32,1.64);g.fillRect(1.08,-.6,.09,1.2);g.strokeStyle='#5a5a62';g.lineWidth=.03;g.beginPath();for(const x of[2.02,2.1,2.18]){g.moveTo(x,-.4);g.lineTo(x,.4)}g.stroke();g.strokeStyle=INK;g.lineWidth=.05;g.fillStyle='#e8ebed';g.beginPath();g.arc(2.1,0,.12,0,7);g.fill()}
  if(S.sp){g.fillStyle=INK;g.fillRect(-2.45,-.95,.3,1.9)}
  g.fillStyle='#fff3b0';if(S.ro)for(const y of[-.6,.6]){g.beginPath();g.arc(S.g2?2.06:1.98,y,.19,0,7);g.fill();g.stroke()}else{g.fillRect(1.98,-.76,.24,.34);g.fillRect(1.98,.42,.24,.34)}g.fillStyle=c.in.br||c.in.hb?'#ff2a1a':'#8e1f18';g.fillRect(-2.26,-.8,.2,.4);g.fillRect(-2.26,.4,.2,.4);
  if(c.in.nos){g.fillStyle='#5cc8ec';g.beginPath();g.moveTo(-2.3,-.5);g.lineTo(-3.6-rnd(),-.35);g.lineTo(-2.3,-.2);g.moveTo(-2.3,.2);g.lineTo(-3.6-rnd(),.35);g.lineTo(-2.3,.5);g.fill()}roof();g.restore()}
function drawGoat(goat){g.save();bb(goat.x,goat.y);g.scale(1.4,1.4);g.lineWidth=.2;g.strokeStyle=INK;g.fillStyle='#fff';g.lineCap='round';g.beginPath();for(const x of[-1.2,-.6,.7,1.2]){g.moveTo(x,.5);g.lineTo(x,2)}g.stroke();g.beginPath();g.ellipse(0,0,1.8,1,0,0,7);g.fill();g.stroke();g.beginPath();g.ellipse(2,-1.1,.85,.6,.4,0,7);g.fill();g.stroke();g.beginPath();g.moveTo(1.7,-1.6);g.quadraticCurveTo(1.5,-2.8,.6,-2.7);g.moveTo(2.1,-1.6);g.quadraticCurveTo(2.1,-3,1.2,-3.1);g.moveTo(2.3,-.6);g.lineTo(2.3,.2);g.stroke();g.fillStyle=INK;g.beginPath();g.arc(2.1,-1.2,.14,0,7);g.fill();g.font='600 1.8px Archivo,sans-serif';g.lineWidth=.6;g.strokeStyle='#fbfaf6';g.strokeText('Meee!',2.8,-2.4);g.fillText('Meee!',2.8,-2.4);g.restore()}
const poly=(p,f,s)=>{g.beginPath();for(let i=0;i<p.length;i++)i?g.lineTo(p[i][0],p[i][1]):g.moveTo(p[i][0],p[i][1]);g.closePath();g.fillStyle=f;g.fill();if(s)g.stroke()};
const HK=.0088;
// pogled pod 45°: K spljošti tlo, a TU je smjer 'gore' na ekranu u metrima svijeta
let tilt=false,K=1,TU=[0,-1],KP=null; // KP: kamera s dubinom na aerodromu
const HS=.62;
function mosque(o,up){const c=up([o.x,o.y],o.h+1),q=min(o.b[2]-o.b[0],o.b[3]-o.b[1])*.27;g.strokeStyle=INK;g.lineWidth=.2;g.fillStyle=col('#7f9aa8',o.k,1);g.save();bb(c[0],c[1]);g.beginPath();g.arc(0,0,q,0,7);g.fill();g.stroke();g.fillStyle='#ffffff66';g.beginPath();g.arc(-q*.3,-q*.35,q*.35,0,7);g.fill();g.restore();
  const b=o.pts[0],m=[b[0]+(o.x-b[0])*-.12,b[1]+(o.y-b[1])*-.12],L=(a,z,w,f)=>{const A=up(m,a),Z=up(m,z);g.lineCap='round';g.strokeStyle=INK;g.lineWidth=w+.35;g.beginPath();g.moveTo(...A);g.lineTo(...Z);g.stroke();g.strokeStyle=f;g.lineWidth=w;g.stroke()};L(0,30,2,'#fbfaf4');L(21,22.5,3,'#e4e0d4');L(30,38,1.1,'#5f7f8f')}
function church(o,up){const m=[o.x,o.y],T=o.h+13,A=up(m,o.h*.5),Z=up(m,T);g.lineCap='butt';for(const[c,w]of[[INK,5.4],[col(o.wall,o.k,1),5]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(...A);g.lineTo(...Z);g.stroke()}
  g.save();bb(...Z);g.strokeStyle=INK;g.lineWidth=.22;g.fillStyle='#34495a';g.beginPath();g.roundRect(-.8,2,1.6,2.6,.8);g.fill();g.stroke();g.fillStyle=col(o.church,o.k,1);g.beginPath();g.moveTo(-3,.3);if(o.church==='#4f8a78')g.bezierCurveTo(-3.6,-3.4,-.6,-3.6,0,-5.4),g.bezierCurveTo(.6,-3.6,3.6,-3.4,3,.3);else g.lineTo(0,-6.5),g.lineTo(3,.3);g.closePath();g.fill();g.stroke();const y=o.church==='#4f8a78'?-5.4:-6.5;g.lineWidth=.42;g.strokeStyle='#a8791c';g.beginPath();g.moveTo(0,y);g.lineTo(0,y-2.6);g.moveTo(-.8,y-1.7);g.lineTo(.8,y-1.7);g.stroke();g.restore()}
const gore=(x,y,h)=>[x+TU[0]*h*(tilt?1:.35),y+TU[1]*h*(tilt?1:.35)];
// detalji na tlu: fontana, gomila soli, suncobrani
function fontana(x,y,so){g.save();g.translate(x,y);g.strokeStyle=INK;g.lineWidth=.22;for(const[q,c]of[[8.5,'#e7d9c2'],[6.6,'#d8c4a4'],[4.2,'#cfd3d4'],[3.5,'#74c0da']]){g.fillStyle=c;g.beginPath();g.arc(0,0,q,0,7);g.fill();g.stroke()}g.strokeStyle='#ffffffb0';for(let i=0;i<2;i++){const q=(clock*.7+i*.5)%1;g.globalAlpha=1-q;g.beginPath();g.arc(0,0,.5+q*2.8,0,7);g.stroke()}g.restore();g.save();bb(x,y);if(so){g.fillStyle='#fff';g.strokeStyle=INK;g.lineWidth=.2;g.beginPath();g.moveTo(-2.3,.4);g.lineTo(-.3,-3.4);g.lineTo(.5,-3.1);g.lineTo(2.3,.4);g.closePath();g.fill();g.stroke()}else{g.strokeStyle='#d9f2fa';g.lineWidth=.4;g.lineCap='round';g.beginPath();for(const u of[-2,-1,0,1,2]){const h=4.4-abs(u)*.8+sin(clock*6+u)*.25;g.moveTo(0,0);g.quadraticCurveTo(u*.5,-h*1.3,u,-.3+abs(u)*.2)}g.stroke()}g.restore()}
function suncobran(o){g.save();g.fillStyle='#2b2a3330';g.beginPath();g.arc(o.x+1,o.y+1.2,1.7,0,7);g.fill();bb(o.x,o.y);g.strokeStyle=INK;g.lineWidth=.16;g.fillStyle='#fff';g.fillRect(1,.1,1,2.1);g.strokeRect(1,.1,1,2.1);g.lineWidth=.28;g.beginPath();g.moveTo(0,0);g.lineTo(0,-2.4);g.stroke();g.lineWidth=.16;for(const[a,c]of[[1.9,o.c],[.75,'#fff']]){g.fillStyle=c;g.beginPath();g.ellipse(0,-1.9,a,1.7,0,PI,2*PI);g.closePath();g.fill();g.stroke()}g.restore()}
function tabla(l){const h=max(7,l.h*(tilt?HS:1)+4),[x,y]=gore(l.x,l.y,h);g.save();g.strokeStyle=INK;g.lineWidth=.35;if(l.h<8){g.beginPath();g.moveTo(l.x,l.y);g.lineTo(x,y);g.stroke()}
  if(l.id==='banja'){g.save();bb(...gore(l.x,l.y,h-2.5));g.translate(0,-4.2);for(const[c,k]of[['#e2402f',1],['#f2a030',.68],['#fff0a0',.36]]){g.fillStyle=c;g.beginPath();g.moveTo(-1.7*k,1.6);g.quadraticCurveTo(-2*k,-1*k,sin(clock*7)*.5*k,-4*k);g.quadraticCurveTo(2*k,-1*k,1.7*k,1.6);g.closePath();g.fill()}g.restore()}
  bb(x,y);if(l.id==='banja')g.translate(0,0);g.font='800 2.5px Archivo,sans-serif';g.textAlign='center';g.textBaseline='middle';const w=(l.w??=g.measureText(l.n).width)+2.4;g.lineWidth=.25;g.fillStyle=l.id==='kapija'?'#2f3440':'#14607e';g.beginPath();g.roundRect(-w/2,-1.9,w,3.8,.7);g.fill();g.stroke();g.fillStyle='#fff';g.fillText(l.n,0,.15);g.restore()}
function tanjir(x,y){g.save();g.fillStyle='#2b2a3340';g.beginPath();g.arc(x+.3,y+.4,2.3,0,7);g.fill();bb(...gore(x,y,1.6+sin(clock*3+x)*.4));g.scale(.72,.72);g.strokeStyle=INK;g.lineWidth=.3;g.fillStyle='#fbfaf6';g.beginPath();g.arc(0,0,3.6,0,7);g.fill();g.stroke();g.fillStyle='#e9c48b';g.beginPath();g.ellipse(0,.3,2.7,2,0,0,7);g.fill();g.stroke();g.fillStyle='#7a4028';for(const v of[-.7,.2,1.1]){g.beginPath();g.roundRect(-1.7,v-.32,3.4,.64,.3);g.fill()}g.restore()}
function drawB(o,cx,cy){const up=tilt?(p,h)=>[p[0]+TU[0]*h*HS,p[1]+TU[1]*h*HS]:(p,h)=>[cx+(p[0]-cx)*(1+h*HK),cy+(p[1]-cy)*(1+h*HK)],lo=o.pts,hi=lo.map(p=>up(p,o.h)),n=lo.length,k=o.k;g.strokeStyle=INK;g.lineWidth=.17;
  for(let i=0;i<n;i++){const e=o.e[i],A=lo[i],B=lo[(i+1)%n];if(tilt?TU[0]*e.nx+TU[1]*e.ny>=-.02:(cx-A[0])*e.nx+(cy-A[1])*e.ny<=0)continue;const a=hi[i],b=hi[(i+1)%n];poly([A,B,b,a],col(o.wall,k,e.f),1);
    const ap=abs((a[0]-A[0])*e.nx+(a[1]-A[1])*e.ny)/o.fl;if(ap>.35&&e.d>3&&!o.kup){g.strokeStyle=col('#54708a',k*.7+.3,e.f);g.lineWidth=ap*.46;g.lineCap='butt';const w=e.d/max(1,Math.round(e.d/2.9)),m=1+o.h*HK/2;g.setLineDash([w*.5*m,w*.5*m]);g.lineDashOffset=-w*.25*m;g.beginPath();for(let f=0;f<o.fl;f++){const t=(f+.52)/o.fl;g.moveTo(A[0]+(a[0]-A[0])*t,A[1]+(a[1]-A[1])*t);g.lineTo(B[0]+(b[0]-B[0])*t,B[1]+(b[1]-B[1])*t)}g.stroke();g.setLineDash([]);g.strokeStyle=INK;g.lineWidth=.17}}
  if(o.r){const r0=up(o.r[0],o.h+o.rh),r1=up(o.r[1],o.h+o.rh),[a,b,c,d]=hi,E=o.e,F=[[[a,b,r1,r0],0],[[c,d,r0,r1],2],[[b,c,r1],1],[[d,a,r0],3]];
    if(tilt)F.sort((a,b)=>(E[b[1]].nx-E[a[1]].nx)*TU[0]+(E[b[1]].ny-E[a[1]].ny)*TU[1]);
    for(const[p,i]of F){const e=E[i],f=light(e.nx*1.6,e.ny*1.6)+.06;poly(p,o.gable&&i&1?col(o.wall,k,e.f):col(o.roof,k,f),1)}
    // redovi crijepa
    g.strokeStyle='#2b2a3330';g.lineWidth=.11;g.beginPath();for(const[P,Q,S,T]of[[a,b,r1,r0],[d,c,r1,r0]])for(const t of[.25,.5,.75]){g.moveTo(P[0]+(T[0]-P[0])*t,P[1]+(T[1]-P[1])*t);g.lineTo(Q[0]+(S[0]-Q[0])*t,Q[1]+(S[1]-Q[1])*t)}g.stroke()}
  else{poly(hi,col(o.roof,k,.99),1);g.save();g.clip(path(hi,1));g.lineWidth=1.5;g.strokeStyle=col(o.roof,k,1.12);g.stroke(path(hi,1));g.lineWidth=.17;g.strokeStyle=INK;
    for(const q of o.ac){const[x,y]=up(q,o.h);g.fillStyle='#2b2a3333';g.fillRect(x-.6,y-.5,2.4,2.2);if(tilt){const[X,Y]=up(q,o.h+1.8);g.fillStyle=col('#a9adb0',k,1);g.beginPath();for(const[a,b]of[[x,y],[(x+X)/2,(y+Y)/2]])g.rect(a-1,b-1,2,1.8);g.fill();g.stroke();g.fillStyle=col('#e4e6e6',k,1);g.fillRect(X-1,Y-1,2,1.8);g.strokeRect(X-1,Y-1,2,1.8);continue}g.fillStyle=col('#e4e6e6',k,1);g.fillRect(x-1,y-1,2,1.8);g.strokeRect(x-1,y-1,2,1.8)}g.restore();g.lineWidth=.2;g.stroke(path(hi,1))}if(o.mos)mosque(o,up);if(o.church)church(o,up)}
const bb=(x,y)=>{if(KP){g.transform(KP.rx,KP.ry,KP.bx,KP.by,x,y);return}g.translate(x,y);g.rotate(camA+PI/2);g.scale(1,1/K)}; // uspravno prema gledaocu
const ahead=d=>(slob()||pol()||krug())&&state!=='demo'?{x:me.x+cos(me.a)*d,y:me.y+sin(me.a)*d}:at(me.s+d);
const upright=a=>cos(a-camA-PI/2)<0?a+PI:a;
const lights=document.createElement('canvas'),lg=lights.getContext('2d');
const padC=p=>{g.save();g.translate(p.x,p.y);g.rotate(p.a);g.fillStyle='#3aa7c9';g.strokeStyle=INK;g.lineWidth=.25;g.beginPath();g.roundRect(-4,-3,8,6,1);g.fill();g.stroke();g.strokeStyle='#fff';g.lineWidth=.8;g.beginPath();for(let i=0;i<3;i++){const x=-2.8+i*2.2+(clock*3%1)*.8;g.moveTo(x,-1.7);g.lineTo(x+1.3,0);g.lineTo(x,1.7)}g.stroke();g.restore()};
const soC=s=>{g.save();g.translate(s.x+(s.h?TU[0]*s.h:0),s.y+(s.h?TU[1]*s.h:0));g.fillStyle='#2b2a3333';if(!s.h)g.fillRect(-.6,-.5,2.3,2.2);g.rotate(.4+sin(clock*2+s.x)*.15);g.strokeStyle='#2383a8';g.lineWidth=.2;g.fillStyle='#fff';g.fillRect(-1,-1,2,2);g.strokeRect(-1,-1,2,2);g.fillStyle='#cdeaf3';g.beginPath();g.moveTo(-1,-1);g.lineTo(-.35,-1.6);g.lineTo(1.6,-1.6);g.lineTo(1.6,.35);g.lineTo(1,1);g.lineTo(1,-1);g.closePath();g.fill();g.stroke();g.beginPath();g.moveTo(1,-1);g.lineTo(1.6,-1.6);g.stroke();g.restore()};
function drvo(o,cx,cy){g.save();g.fillStyle='#2b2a3330';g.beginPath();g.arc(o.x+1.6,o.y+1.9,o.r,0,7);g.fill();if(tilt){const t=o.r*1.25;g.strokeStyle='#6b4a34';g.lineWidth=.7;g.beginPath();g.moveTo(o.x,o.y);g.lineTo(o.x+TU[0]*t,o.y+TU[1]*t);g.stroke();bb(o.x+TU[0]*t,o.y+TU[1]*t)}else g.translate(cx+(o.x-cx)*1.035,cy+(o.y-cy)*1.035);g.strokeStyle=INK;g.lineWidth=.17;g.fillStyle=col(o.c,o.k,.86);g.fill(o.p[0]);g.stroke(o.p[0]);g.translate(-.35,-.4);g.fillStyle=col(o.c,o.k,1);g.fill(o.p[1]);g.translate(-.3,-.35);g.fillStyle=col(o.c,o.k,1.15);g.fill(o.p[2]);g.restore()}
// gdje je duh sada: snimak je na svakih 0,1 s
function duhG(){if(!gh||state!=='race')return null;const f=lapT*10,i=floor(f),p=gh.p,j=i*3;if(j+5>=p.length)return null;const t=f-i,a=p[j+2]/100;return{x:(p[j]+(p[j+3]-p[j])*t)/10,y:(p[j+1]+(p[j+4]-p[j+1])*t)/10,a:a+turn(a,p[j+5]/100)*t,sh:gh.sh}}
function kisaC(tama){if(sky()==='kisa'){g.setTransform(D,0,0,D,0,0);if(tama){g.fillStyle='rgba(38,58,92,.26)';g.fillRect(0,0,W,H)}g.strokeStyle='rgba(225,238,248,.55)';g.lineWidth=1.3;g.beginPath();const n=W*H/9000;for(let i=0;i<n;i++){const x=((i*137.5+clock*260)%(W+60))-30,y=((i*271.3+clock*(900+i%7*60))%(H+60))-30;g.moveTo(x,y);g.lineTo(x+4,y+17)}g.stroke()}}

/* ---------- 3D grafika: igra3d.js crta isto stanje, a preko njega ide ovo platno ---------- */
// dok se 3D učitava ili ako ne može, crta se kao i prije
let T3=null,sv3=null,kljuc3='',pao3=false,ucit3=null,cek3=0,bio3=false;const mod3=()=>!slob();
const u3=()=>opt.gfx==='3d'&&!pao3&&state!=='demo'&&mod3(),rotC=()=>opt.cam==='rot'||u3(),gotov3=()=>sv3&&kljuc3===LVL.map+'|'+LVL.id;
const greska3=e=>{console.error(e);pao3=true;cek3=0;sv3=ucit3=null;kljuc3='';bio3=false;{const c=$('c3'),n=c.cloneNode();n.hidden=true;c.replaceWith(n)}say('3D nije dostupan, vozi se crtana grafika',2.5)};
let uvozP=null,gar3=null,garP=0,tes3=0;const uvoz3=()=>uvozP??=import('./igra3d.js').catch(e=>{uvozP=null;throw e});
function spremi3(){if(!u3()||gotov3())return;cek3=1;ucit3??=uvoz3().then(m=>{T3=m;const c=$('c3');m.pokreni(c);c.addEventListener('webglcontextlost',()=>$('c3')===c&&greska3(Error('WebGL je prekinut')))});
  ucit3.then(()=>setTimeout(()=>{if(!u3()||gotov3()){cek3=0;return}try{sv3?.ugasi();sv3=null;sv3=T3.svijet({mapa:MD,ruta:R,aer:aer(),pol:pol()&&PR,ulice:roads,mjesta:lms(),bil:bil.map(o=>({x:o.x,y:o.y,bil:o.bil})),kruzni:MD.krug&&{...MD.krug,o:OTR},vrijeme:sky(),kv:opt.kv,teren:TEREN[LVL.map],visina});kljuc3=LVL.map+'|'+LVL.id;cek3=0;last=performance.now()}catch(e){greska3(e)}},60)).catch(e=>{greska3(e)})}
const sve3=()=>{const vr=[],T=[];let put=null;
  if(LVL.mode==='dost'){const p=gates[gi];if(p)vr.push({x:p.x,y:p.y,a:p.a,w:7,al:1,c:'#ff8a2a'})}
  else if(cpOn()&&!lud())for(const n of[0,1]){if(LVL.mode==='race'&&ci+n>cn*laps())continue;const p=at(cpAt(ci+n));vr.push({x:p.x,y:p.y,a:p.a,w:cpW(ci+n),al:n?.35:1})}
  if(krug()){const k=MD.krug;if(hypot(me.x-k.x,me.y-k.y)>k.R+14)put={a:atan2(k.y-me.y,k.x-me.x),jako:0}}
  else if(!aer()&&!pol()){for(let i=0;i<4;i++)T.push(at(floor(me.s/14)*14+28+i*14));if(state==='race'&&(!lud()||me.off>14)){const c=LVL.mode==='dost'?gates[gi]:at(cpAt(ci));if(c){const X=c.x-me.x,Y=c.y-me.y,a=atan2(Y,X),jako=missed||me.off>22;if(hypot(X,Y)>18&&(jako||abs(turn(me.a,a))>1.2))put={a,jako}}}}
  const D=duhG();ghP=D?[D.x,D.y]:null;const A=aer()||lud()||pol(),P=pol(),mp=MP.r.filter(r=>r.tu&&!(P&&!(r.hp>0)));
  return{me,auti:[...all.filter(c=>!MP.r.includes(c)&&!(P&&!(c.hp>0))),...(krug()?kt:[]),...mp],duh:D,vrata:vr,strelice:T,putokaz:put,salt,pads,deb:A?deb:[],pre:A?pre:[],san:A?san:[],kut:A?kut:[],ramp:A?ramp:[],mrlja:A?mrlja:[],mlaz:A?mlaz:[],kof:A?kof:[],aerY,puffs,
    stitovi:[...(P?all.filter(c=>c.stit>0&&c.hp>0):A&&ef.stit>0?[me]:[]),...mp.filter(r=>r.fl&4)],zona:P&&zona(),dio:lud()?dio:[],rep:lud()?trag:[],magnet:lud()&&ef.magnet>0,siri:krug()?1.45:P?1.2:1,nitro:!!(me.in.nos||me.pad>0||A&&ef.raketa>0||P&&me.rak>0),trese:shake,sat:clock,vrijeme:sky(),kv:opt.kv,zoom:opt.zoom,gore:opt.view==='gore'}};
function crtaj3(dt,sir){const c=$('c3');if(!bio3){bio3=true;c.hidden=false;sv3.velicina()}sv3.crtaj(sve3(),dt,sir);if(sv3.tesko&&!tes3){tes3=1;say('Ako zapinje, u Postavkama izaberi crtanu grafiku',4)}g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);kisaC(0);
  g.setTransform(D,0,0,D,0,0);g.textAlign='center';g.textBaseline='middle';if(krug())krugVrh3();if(pol())polVrh3();for(const r of MP.r){if(!r.tu||pol()&&!(r.hp>0))continue;const p=sv3.naEkran(r.x,r.y,(r.z||0)+2.6*(r.big||1));if(!p||p[2]>170)continue;const q=clamp(19-p[2]*.06,11,18);g.font=`800 ${q}px Archivo,sans-serif`;const w=g.measureText(r.ime).width/2+q*.45;g.fillStyle=r.c;g.strokeStyle=INK;g.lineWidth=1.5;g.beginPath();g.roundRect(p[0]-w,p[1]-q*.7,2*w,q*1.4,q*.35);g.fill();g.stroke();g.lineWidth=3.5;g.strokeStyle='#fff';g.fillStyle=INK;g.strokeText(r.ime,p[0],p[1]);g.fillText(r.ime,p[0],p[1])}
  g.textAlign='left';g.textBaseline='alphabetic';ekran(aer()||lud())}
// uskličnik iznad auta koji neće stati; ako je van kadra, stoji na ivici ekrana s te strane
function krugVrh3(){const S=(x,y,q)=>{g.fillStyle='#ffcd28';g.strokeStyle=INK;g.lineWidth=2.5;g.lineJoin='round';g.beginPath();g.moveTo(x,y-q);g.lineTo(x+q,y+q*.75);g.lineTo(x-q,y+q*.75);g.closePath();g.fill();g.stroke();g.fillStyle=INK;g.fillRect(x-q*.1,y-q*.45,q*.2,q*.65);g.fillRect(x-q*.1,y+q*.32,q*.2,q*.2)};
  for(const c of kt){const d=hypot(c.x-me.x,c.y-me.y);if(!c.ner||c.s>=c.pt.su+4||c.pt.su-c.s>=45||d>75)continue;const p=sv3.naEkran(c.x,c.y,3+sin(clock*9)*.15);if(p&&p[0]>20&&p[0]<W-20)S(p[0],clamp(p[1],70,H-60),clamp(30-p[2]*.25,13,26));
    else if(d<42)S(-(c.x-me.x)*sin(me.a)+(c.y-me.y)*cos(me.a)>0?W-34:34,H*.5,20+3*sin(clock*9))}}
function polVrh3(){for(const c of[...all,...MP.r.filter(r=>r.tu)]){if(c===me||!(c.hp>0))continue;const p=sv3.naEkran(c.x,c.y,(c.id?2.6:1.9)*(c.big||1));if(!p||p[2]>130)continue;const q=clamp(1.25-p[2]*.008,.6,1),w=54*q,h=9*q,y=p[1]-(c.id?26*q:0);g.fillStyle='#fbfaf6';g.strokeStyle=INK;g.lineWidth=1.5;g.beginPath();g.roundRect(p[0]-w/2,y-h/2,w,h,h/2);g.fill();g.stroke();g.fillStyle=c.hp>55?'#4fae5a':c.hp>25?'#f2a030':'#e2402f';g.fillRect(p[0]-w/2+2,y-h/2+2,(w-4)*c.hp/100,h-4);
    if(!c.id){g.font=`800 ${14*q}px Archivo,sans-serif`;g.lineWidth=3;g.strokeStyle='#fff';g.fillStyle=INK;g.strokeText(c.name,p[0],y-14*q);g.fillText(c.name,p[0],y-14*q)}}}

function draw(dt,sir=dt){if(!cam)return;if(u3()&&gotov3()){try{return crtaj3(dt,sir)}catch(e){greska3(e)}}if(bio3){bio3=false;$('c3').hidden=true}tilt=opt.view==='kos';if(kosiAer())return aerCrtaj(dt);K=TK();const rot=opt.cam==='rot',Z=clamp(min(W/135,H/105),6.2,9)*zoom*ZM[opt.zoom]*(lud()&&state!=='demo'?1.3:pol()?.84:krug()&&state!=='demo'?.8:aer()&&H<480?.86:1),ay=rot?(touch?.6:.7):.5,A=camA+PI/2,ca=cos(A),sa=sin(A),
    px=cam[0]+J(shake*1.2),py=cam[1]+J(shake*1.2),un=(X,Y)=>{const u=(X-W/2)/Z,v=(Y-H*ay)/Z/K;return[px+u*ca-v*sa,py+u*sa+v*ca]},[cx,cy]=un(W/2,H*.5),[x0,y0,x1,y1]=box([un(0,0),un(W,0),un(0,H+(tilt?22*Z*K:0)),un(W,H+(tilt?22*Z*K:0))]),rad=hypot(W,H/K)/2/Z;TU=[sa,-ca];
  const view=c=>{c.translate(W/2,H*ay);c.scale(Z,Z*K);c.rotate(-A);c.translate(-px,-py)};
  g.setTransform(D,0,0,D,0,0);g.fillStyle=MAPS[LVL.map].bg;g.fillRect(0,0,W,H);view(g);g.lineJoin=g.lineCap='round';
  let made=0;for(let i=floor(x0/TS);i<=floor(x1/TS);i++)for(let j=floor(y0/TS);j<=floor(y1/TS);j++){if(hypot(clamp(cx,i*TS,i*TS+TS)-cx,clamp(cy,j*TS,j*TS+TS)-cy)>rad)continue;if(!tiles.has(i+','+j))made++;g.drawImage(tile(i,j),i*TS,j*TS,TS+.08,TS+.08)}
  if(!made)for(const d of opt.zoom==='v'?[70]:opt.zoom==='b'?[80,120]:[110,150,190]){const p=ahead(d);let f=0;for(const[u,v]of(opt.zoom==='v'?[[0,0],[25,0],[-25,0],[0,25],[0,-25]]:[[0,0],[45,0],[-45,0],[0,45],[0,-45]])){const i=floor((p.x+u)/TS),j=floor((p.y+v)/TS);if(!tiles.has(i+','+j)){tile(i,j);f=1;break}}if(f)break}
  g.textAlign='center';g.textBaseline='middle';g.font='600 3px Archivo,sans-serif';for(const l of labels)if(hit([l.x,l.y,l.x,l.y],x0,y0,x1,y1,20)){g.save();g.translate(l.x,l.y);g.rotate(upright(l.a));g.fillStyle='#ffffff8c';g.fillText(l.n,0,0);g.restore()}
  for(const p of pads)if(hit([p.x,p.y,p.x,p.y],x0,y0,x1,y1,8))padC(p);
  // talasi
  g.strokeStyle='#ffffffb0';g.lineWidth=.35;for(const o of water)if(o.n.startsWith('Pan')&&hit(o.b,x0,y0,x1,y1)){g.save();g.clip(o.p);g.beginPath();for(let y=o.b[1]+5;y<o.b[3];y+=10)for(let x=o.b[0]+(y*7%13);x<o.b[2];x+=24){const q=sin(clock*1.3+x+y)*1.2;g.moveTo(x+q,y);g.quadraticCurveTo(x+2+q,y-1.3,x+4+q,y);g.quadraticCurveTo(x+6+q,y+1.3,x+8+q,y)}g.stroke();g.restore();
    g.font='600 5px Archivo,sans-serif';g.save();g.translate((o.b[0]+o.b[2])/2,(o.b[1]+o.b[3])/2);g.rotate(A);g.fillStyle='#14607e';g.fillText(o.n,0,0);g.restore()}
  g.textAlign='left';g.textBaseline='alphabetic'
  g.lineCap='butt';g.lineWidth=.42;for(const r of[true,false]){g.strokeStyle=r?'#2b2a3355':'#6b553c66';g.beginPath();for(const s of skid)if(s[4]===r){g.moveTo(s[0],s[1]);g.lineTo(s[2],s[3])}g.stroke()}
  if(state!=='demo'&&!slob()&&!lud()&&!pol()&&!aer()&&!krug()){g.strokeStyle='#ffffffcc';g.lineWidth=.55;g.lineCap='round';for(let i=0;i<4;i++){const p=at(floor(me.s/14)*14+28+i*14);g.save();g.translate(p.x,p.y);g.rotate(p.a);g.beginPath();g.moveTo(-.9,-1.6);g.lineTo(.9,0);g.lineTo(-.9,1.6);g.stroke();g.restore()}}
  for(const s of salt)if(s.t<=0&&hit([s.x,s.y,s.x,s.y],x0,y0,x1,y1,2))soC(s);
  if(cpOn()&&!lud()&&state!=='demo')for(const n of[1,0]){const p=at(cpAt(ci+n)),w=cpW(ci+n);if(LVL.mode==='race'&&ci+n>cn*laps()||!hit([p.x,p.y,p.x,p.y],x0,y0,x1,y1,14))continue;g.save();g.translate(p.x,p.y);g.rotate(p.a);g.globalAlpha=n?.35:1;g.fillStyle=`rgba(255,205,40,${.45+.15*sin(clock*5)})`;g.fillRect(-1.3,-w,2.6,2*w);g.strokeStyle=INK;g.lineWidth=.25;g.fillStyle='#ffcd28';if(!tilt)for(const y of[-w,w]){g.fillStyle='#2b2a3344';g.beginPath();g.arc(.7,y+.9,1.5,0,7);g.fill();g.fillStyle='#ffcd28';g.beginPath();g.arc(0,y,1.5,0,7);g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(0,y,.65,0,7);g.fill();g.stroke()}g.restore()}
  if(LVL.mode==='dost'&&gates[gi]&&state!=='demo'){const p=gates[gi],q=1+sin(clock*5)*.06;g.save();g.translate(p.x,p.y);g.rotate(p.a);g.fillStyle='#f2c23066';g.strokeStyle=INK;g.lineWidth=.3;g.beginPath();g.roundRect(-2.5,-7*q,5,14*q,1);g.fill();g.stroke();g.rotate(-p.a+A);g.scale(1,1/K);g.fillStyle='#fbfaf6';g.beginPath();g.arc(0,0,3.6,0,7);g.fill();g.stroke();g.fillStyle='#e9c48b';g.beginPath();g.ellipse(0,.3,2.7,2,0,0,7);g.fill();g.stroke();g.fillStyle='#7a4028';for(const y of[-.7,.2,1.1]){g.beginPath();g.roundRect(-1.7,y-.32,3.4,.64,.3);g.fill()}g.restore()}
  if(hit([goat.x,goat.y,goat.x,goat.y],x0,y0,x1,y1,6))drawGoat(goat);
  for(const o of umb)if(hit([o.x,o.y,o.x,o.y],x0,y0,x1,y1,4))suncobran(o);
  if(LVL.map==='tuzla')for(const l of lms())if((l.id==='slobode'||l.id==='solni')&&hit([l.x,l.y,l.x,l.y],x0,y0,x1,y1,10))fontana(l.x,l.y,l.id==='solni');
  if(slob()&&state!=='demo')BLAGO[LVL.map].forEach(([x,y],i)=>{if(!nadjeno(LVL.map).includes(i)&&hit([x,y,x,y],x0,y0,x1,y1,5))i<NC?tanjir(x,y):drawGoat({x,y})});
  ghP=null;{const d=duhG();if(d){const{x,y,a}=d;ghP=[x,y];if(hit([x,y,x,y],x0,y0,x1,y1,5)){g.save();g.globalAlpha=.45;drawCar({x,y,a,st:0,in:{},c:'#bfe6f5',sh:gh.sh});g.globalAlpha=.85;bb(...gore(x,y,4));g.font='800 1.9px Archivo,sans-serif';g.textAlign='center';g.lineWidth=.6;g.strokeStyle='#fbfaf6';g.strokeText('Duh',0,0);g.fillStyle='#14607e';g.fillText('Duh',0,0);g.restore()}}}
  if(pol())polTlo(x0,y0,x1,y1);for(const c of all)if(c!==me&&hit([c.x,c.y,c.x,c.y],x0,y0,x1,y1,5))(pol()?polAuto:drawCar)(c);const vd=o=>hit([o.x,o.y,o.x,o.y],x0,y0,x1,y1,8),LU=(lud()||aer())&&state!=='demo',AE=aer()&&state!=='demo';MV=MP.r.length&&state!=='demo';if(LU){ludTlo(vd);if(AE)aerStvari(1);if(MV)mpNacrtaj(vd);ludStvari(vd);ludAuto();if(AE)aerStvari(0)}else if(pol()){if(MV)mpNacrtaj(vd);ludStvari(vd);if(me.hp>0)polAuto(me)}else{if(MV)mpNacrtaj(vd);if(krug())kt.forEach(c=>vd(c)&&drawCar(c));drawCar(me)}
  if(tilt&&cpOn()&&!lud()&&state!=='demo')for(const n of[1,0]){const p=at(cpAt(ci+n)),w=cpW(ci+n);if(LVL.mode==='race'&&ci+n>cn*laps()||!hit([p.x,p.y,p.x,p.y],x0,y0,x1,y1,14))continue;g.save();g.globalAlpha=n?.35:1;
    const q=[-w,w].map(o=>[p.x-sin(p.a)*o,p.y+cos(p.a)*o]),up=(a,h)=>[a[0]+TU[0]*h,a[1]+TU[1]*h];g.lineCap='round';for(const a of q)for(const[c,l]of[[INK,1.15],['#ffcd28',.65]]){g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.moveTo(...a);g.lineTo(...up(a,6.5));g.stroke()}
    g.strokeStyle=INK;g.lineWidth=.25;poly([up(q[0],6.8),up(q[1],6.8),up(q[1],5.2),up(q[0],5.2)],'#ffcd28d0',1);for(const a of q){g.save();bb(...up(a,6.8));g.fillStyle='#fff';g.beginPath();g.arc(0,0,.75,0,7);g.fill();g.stroke();g.restore()}g.restore()}
  if(state==='race'&&!slob()&&!pol()&&!aer()&&!krug()&&(!lud()||me.off>14)){const p=at(cpAt(ci)),X=p.x-me.x,Y=p.y-me.y;if(hypot(X,Y)>18){const lost=missed||me.off>22,R=6.2+(lost?sin(clock*8)*.6:0);g.save();g.translate(me.x,me.y);g.rotate(atan2(Y,X));g.translate(R,0);const z=lost?1.5:.85;g.scale(z,z);g.fillStyle='#ffcd28';g.strokeStyle=INK;g.lineWidth=.22;g.beginPath();g.moveTo(1.5,0);g.lineTo(-.7,-1.1);g.lineTo(-.2,0);g.lineTo(-.7,1.1);g.closePath();g.fill();g.stroke();g.restore()}}
  for(const p of puffs){g.fillStyle=`rgba(245,243,238,${.6*(1-p.t/1.1)})`;g.beginPath();g.arc(p.x,p.y,p.r+p.t*2,0,7);g.fill()}
  const L=[];for(const o of blds)if(hit(o.b,x0,y0,x1,y1,4)&&hypot(clamp(cx,o.b[0],o.b[2])-cx,clamp(cy,o.b[1],o.b[3])-cy)<rad+(tilt?22:0))L.push(o);for(const o of trees)if(hit([o.x,o.y,o.x,o.y],x0,y0,x1,y1,8))L.push(o);if(state!=='demo')for(const o of bil)if(hit([o.x,o.y,o.x,o.y],x0,y0,x1,y1,14))L.push(o);
  for(const o of L){o.d=hypot(o.x-cx,o.y-cy);if(!o.k&&hypot(o.x-me.x,o.y-me.y)<(LU?400:78))o.k=.01;if(o.k)o.k=min(1,o.k+dt*(LU?4:1.3))}if(tilt)for(const o of L)o.d=o.x*TU[0]+o.y*TU[1];L.sort((a,b)=>b.d-a.d);
  // zgrada koja zaklanja auto ili cestu ispred njega postaje prozirna
  if(tilt){const P=[[me.x,me.y]];for(let i=1;i<8;i++){const p=ahead(i*8);P.push([p.x,p.y])}if(krug()&&state!=='demo')for(let i=0;i<12;i++)P.push([MD.krug.x+24*cos(i*PI/6),MD.krug.y+24*sin(i*PI/6)]);
    for(const o of L){let c=false;if(o.pts){const m=(o.h+(o.rh||0)+(o.mos?3:0))*HS+2;for(const p of P){if(!hit(o.b,p[0],p[1],p[0],p[1],m))continue;for(let t=0;t<=m&&!c;t+=2.5)c=inside(p[0]-TU[0]*t,p[1]-TU[1]*t,o.pts);if(c)break}}else c=hypot(o.x+TU[0]*o.r*1.3-me.x,o.y+TU[1]*o.r*1.3-me.y)<o.r+3;
      o.al=(o.al??1)+clamp((c?.34:1)-(o.al??1),-dt*4,dt*4)}}
  for(const o of L){g.globalAlpha=tilt?o.al:1;if(o.pts)drawB(o,cx,cy);else if(o.bil)bilbord(o);else drvo(o,cx,cy)}g.globalAlpha=1;
  for(const l of lms())if(hit([l.x,l.y,l.x,l.y],x0,y0,x1,y1,30))tabla(l);
  if(krug()&&state!=='demo')krugVrh(vd);if(LU)ludVrh();if(AE)aerVrh();if(MV)mpImena(vd);if(pol())polVrh(vd);
  if(sky()==='noc'||state==='demo'){const q=.25;lights.width=W*q;lights.height=H*q;lg.scale(q,q);lg.fillStyle='rgba(16,20,56,.74)';lg.fillRect(0,0,W,H);view(lg);lg.globalCompositeOperation='destination-out';
    const glow=(x,y,r,a)=>{const f=lg.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,`rgba(0,0,0,${a})`);f.addColorStop(1,'rgba(0,0,0,0)');lg.fillStyle=f;lg.beginPath();lg.arc(x,y,r,0,7);lg.fill()};
    for(const p of lamps)if(hit([p.x,p.y,p.x,p.y],x0,y0,x1,y1,16))glow(p.x,p.y,17,.62);
    if(state!=='demo')for(const o of bil)if(hit([o.x,o.y,o.x,o.y],x0,y0,x1,y1,20))glow(...gore(o.x,o.y,9),12,.9);
    for(const c of krug()?[...kt,me]:all)if(hit([c.x,c.y,c.x,c.y],x0,y0,x1,y1,40)){glow(c.x,c.y,7,.6);lg.save();lg.translate(c.x,c.y);lg.rotate(c.a);const f=lg.createRadialGradient(2,0,0,2,0,46);f.addColorStop(0,'rgba(0,0,0,.95)');f.addColorStop(1,'rgba(0,0,0,0)');lg.fillStyle=f;lg.beginPath();lg.moveTo(2,-1);lg.lineTo(46,-15);lg.lineTo(46,15);lg.lineTo(2,1);lg.fill();lg.restore()}
    g.setTransform(D,0,0,D,0,0);g.drawImage(lights,0,0,W,H);view(g);g.fillStyle='#ffe9a8';for(const p of lamps)if(hit([p.x,p.y,p.x,p.y],x0,y0,x1,y1)){g.beginPath();g.arc(p.x+(tilt?TU[0]*5:0),p.y+(tilt?TU[1]*5:0),.7,0,7);g.fill();if(tilt){g.strokeStyle='#ffe9a866';g.lineWidth=.25;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x+TU[0]*5,p.y+TU[1]*5);g.stroke()}}}
  kisaC(1);
  ekran(LU)}
function ekran(LU){
  if(touch&&(state==='race'||state==='count')&&(stick||opt.kom==='dzo')){const q=stick||{x0:W-88,y0:H-104,x:W-88,y:H-104};g.setTransform(D,0,0,D,0,0);g.lineWidth=2;g.strokeStyle='#f1f6f780';g.fillStyle='#0f2a35b8';g.beginPath();g.arc(q.x0,q.y0,54,0,7);g.fill();g.stroke();g.fillStyle='#f1f6f7';g.beginPath();g.arc(q.x,q.y,25,0,7);g.fill()}
  if(LU)ludEkran();
  // linije brzine
  // svaka linija putuje prema ivici ekrana, pa se ne pojavljuje nasumično iz kadra u kadar
  brzL+=((state==='race'?clamp((abs(me.u)-24)/14,0,1)*.6+(me.in.nos||me.pad>0?.4:0)+(me.draft?.2:0):0)-brzL)*.08;if(brzL>.05&&!still&&!paused){g.setTransform(D,0,0,D,0,0);g.lineWidth=2.5;g.lineCap='round';const R0=min(W,H)*.52,q=W/H;
    for(let i=0;i<22;i++){const t=clock*1.7+i*.618,k=floor(t),f=t-k,a=(i*2.4+k*1.9)%6.283,u=R0*(1+f*.7),z=u+50+f*50;g.strokeStyle=`rgba(255,255,255,${min(.6,brzL)*sin(f*PI)})`;g.beginPath();g.moveTo(W/2+cos(a)*u*q,H/2+sin(a)*u);g.lineTo(W/2+cos(a)*z*q,H/2+sin(a)*z);g.stroke()}}}

/* ---------- HUD ---------- */
const fmt=t=>(t/60|0)+':'+(t%60).toFixed(1).padStart(4,'0').replace('.',',');
let mb,ms,mr,mw;const mm=$('mm').getContext('2d'),mx=p=>[190+(p[0]-(mb[0]+mb[2])/2)*ms,140+(p[1]-(mb[1]+mb[3])/2)*ms*(aer()?14:1)];
let mlw=[11,6];
const DIO=[[-2750,-560,-800,920],[-1000,-560,950,920],[880,-250,1960,1300]],dioS=()=>me.x<-960?0:me.x>930?2:1;let dioG=1;
function mini(){if(pol()){mlw=[0,0];mb=[-PR,-PR,PR,PR];ms=2.1;mw=[];mr=new Path2D;return}if(aer()){mlw=[58,50];mb=[0,-1,AL,1];ms=330/AL;mw=[];mr=path([mx([0,0]),mx([AL,0])],0);return}mlw=slob()?[4.5,2.4]:[11,6];mb=krug()?[MD.krug.x-105,MD.krug.y-77,MD.krug.x+105,MD.krug.y+77]:slob()?(LVL.map==='tuzla'?DIO[dioG=dioS()]:[-1350,-1250,1000,1350]):box(R);ms=min(340/(mb[2]-mb[0]),240/(mb[3]-mb[1]));mr=krug()?[...MD.krug.ul,...MD.krug.iz,Array.from({length:33},(_,i)=>[MD.krug.x+MD.krug.R*cos(i*PI/16),MD.krug.y+MD.krug.R*sin(i*PI/16)])].reduce((q,p)=>path(p.map(mx),0,q),new Path2D):slob()?roads.filter(o=>o.w>=10&&hit(box(o.pts),...mb,20)).reduce((q,o)=>path(o.pts.map(mx),0,q),new Path2D):path(R.map(mx),1);mw=water.map(o=>path(o.pts.map(mx),1))}
let bc='';
const samH=()=>{const c=ciljevi(),i=state==='end'?-1:c.findIndex(x=>total<=x);return`Krug ${min(lap,laps())}/${laps()}`+(i<0||state==='demo'?'':`, ${'★'.repeat(3-i)} do ${c[i]/60|0}:${String(c[i]%60).padStart(2,'0')}`)};
function hud(){const c0=(touch?'touch ':'')+(state==='demo'?(view==='home'?'home ':'ekran '):'race ')+(opt.kom==='dug'?'dug ':opt.kom==='dzo'?'dzo ':'')+(aer()?'aer ':'')+(state==='race'&&(missed||stuckT>2)?'lost':'');if(c0!==bc)document.body.className=bc=c0;mm.clearRect(0,0,380,280);mm.fillStyle='#3b93b0';mw.forEach(p=>mm.fill(p));mm.lineJoin='round';mm.strokeStyle='#0a1e27';mm.lineWidth=mlw[0];mm.stroke(mr);mm.strokeStyle=slob()?'#7f9ba6':aer()?'#4b7485':'#f1f6f7';mm.lineWidth=mlw[1];mm.stroke(mr);
  if(slob()&&LVL.map==='tuzla'&&state!=='demo'&&dioS()!==dioG)mini();
  if(pol())polMini();else if(aer())aerMini();else if(krug())krugMini();else if(slob())for(const l of lms()){const[x,y]=mx([l.x,l.y]);mm.fillStyle=sv.vis.includes(l.id)?'#ffcd28':'#fff';mm.lineWidth=2;mm.strokeStyle=INK;mm.beginPath();mm.arc(x,y,5.5,0,7);mm.fill();mm.stroke()}
  else{const p=at(cpAt(ci)),[x,y]=mx([p.x,p.y]);mm.fillStyle='#ffcd28';mm.lineWidth=3;mm.strokeStyle=INK;mm.beginPath();mm.arc(x,y,12,0,7);mm.fill();mm.stroke()}
  if(ghP){const[x,y]=mx(ghP);mm.fillStyle='#bfe6f5';mm.lineWidth=2.5;mm.strokeStyle=INK;mm.beginPath();mm.arc(x,y,6.5,0,7);mm.fill();mm.stroke()}
  for(const c of[...field].reverse()){if(pol()&&!(c.hp>0))continue;const[x,y]=mx([c.x,c.y]);mm.fillStyle=c.c;mm.strokeStyle=c===me?'#fff':'#0a1e27';mm.lineWidth=3;mm.beginPath();if(c===me){mm.save();mm.translate(x,y);mm.rotate(c.a);mm.moveTo(17,0);mm.lineTo(-11,-11);mm.lineTo(-6,0);mm.lineTo(-11,11);mm.closePath();mm.restore()}else mm.arc(x,y,7,0,7);mm.fill();mm.stroke()}
  const v=abs(me.u)*3.6,gr=me.u<-.5?'R':v<1?'N':1+[28,52,80,108].filter(x=>v>x).length;
  $('time').textContent=LVL.mode==='dost'?max(0,left).toFixed(1).replace('.',',')+' s':fmt(lapT);$('best').textContent=LVL.mode==='dost'?(best?'Najbolji '+fmt(best):''):'Tačka '+((ci-1)%cn+1)+'/'+cn+(razl!==null?', duh '+(razl<0?'−':'+')+abs(razl).toFixed(1).replace('.',',')+' s':best?', najbolji '+fmt(best):'');$('kmh').textContent=Math.round(v);$('gear').textContent=gr;$('salt').textContent=me.draft?'Zavjetrina!':'Nitro, so: '+got;$('pos').textContent=LVL.mode==='dost'?'Dostava '+min(8,gi+1)+'/8':LVL.mode==='elim'?'Mjesto '+rank()+'/'+field.length+', ispada za '+Math.ceil(max(0,left))+' s':sam()?samH():'Mjesto '+rank()+'/'+field.length+', krug '+min(lap,laps())+'/'+laps();if(sam()&&state!=='demo')$('time').textContent=fmt(total);$('n').firstElementChild.style.transform=`scaleX(${me.nitro})`;
  if(pol())polHud();if(aer())aerHud();if(izz()&&state!=='demo')izzHud();
  if(slob()){const F=nadjeno(LVL.map),B=BLAGO[LVL.map];$('time').textContent=F.length+'/'+B.length;$('pos').textContent=`Ćevapi ${F.filter(i=>i<NC).length}/${NC}, koze ${F.filter(i=>i>=NC).length}/${B.length-NC}`;$('best').textContent=toplo()}
  if(lud()){$('time').textContent=max(0,left).toFixed(1).replace('.',',')+' s';$('pos').textContent=km(predjeno())+(MP.on?', '+rank()+'. od '+field.length:'');$('best').textContent=`Sličica ${dio.filter(o=>o.ok).length}/3, x${min(8,1+(comb/8|0))}`;if(ef.raketa>0||ef.div>0||ef.magnet>0||ef.mali>0)$('salt').textContent=ef.mali>0?'Smanjen/a!':ef.raketa>0?'Raketa!':ef.div>0?'Div!':'Magnet!'}
  $('lm').hidden=!(state==='race'&&lmT>0&&$('menu').hidden);
  const m=!$('menu').hidden?'':msgT>0?msg:state==='race'&&!slob()&&!pol()&&!krug()&&me.u>4&&abs(turn(me.a,at(me.s).a))>2.2?'Pogrešan smjer!':state==='race'&&LVL.mode!=='dost'&&missed?'Propuštena tačka! Prati žutu strelicu':'';if($('msg').textContent!==m)$('msg').textContent=m}
let clock=0,last=0;setLevel(LI);reset('demo');for(let i=0;i<300;i++)step(1/60);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
function frame(t){const sir=(t-last)/1000||0,dt=max(0,min(.05,sir));last=t;sound();if(state==='demo'&&view!=='home'){hud();requestAnimationFrame(frame);return}if(cek3&&u3()&&!MP.on&&state!=='end'){say('Učitavam 3D',.3)}else if(!paused&&!(still&&state==='demo')){clock+=dt;if(MP.r.length)mpPomjeri();step(dt)}draw(dt,sir);hud();requestAnimationFrame(frame)}
window.igra={get sv3(){return sv3},get u3(){return u3()&&gotov3()},IZAZOVI,izzLvl,get kt(){return kt},get iz(){return{izS,izK,izU,izT,me}},spica,get bil(){return bil},aer:()=>({kut,san,ramp,mrlja,pads,pre,mlaz,kof,ef,moc:me.moc,AL}),uzmi:k=>{me.moc=k;aerSlot()},pads,osnova,ludLvl,ludLos:()=>({kut,san,ramp,mrlja,dio,deb,ef,bod,comb}),KARTE,danBr,predjeno,ludKraj,slika,MJESTA,BLAGO,FREE,get slob(){return slob()},get pol(){return pol()},zona,polLvl,ciljevi,get sad(){return sad},set sad(v){sad=v},get kut(){return kut},get gh(){return gh},get lm(){return lmT>0?lmCur?.n:null},get razl(){return razl},inB:(x,y)=>blds.some(o=>hit(o.b,x,y,x,y,2)&&[[0,0],[2,0],[-2,0],[0,2],[0,-2]].some(d=>inside(x+d[0],y+d[1],o.pts))),get riverW(){return riverW},get bridges(){return bridges},get ci(){return ci},get cn(){return cn},get missed(){return missed},cpAt,surfD:(x,y)=>min(...cell(surf,x,y).map(s=>dist([x,y],near(x,y,s.a,s.b))-s.w)),opt,sv,setLevel,reset,show,LEVELS,get field(){return field},get left(){return left},get gi(){return gi},get res(){return res},get LEN(){return LEN},all:()=>all,pause,finish,get paused(){return paused},get total(){return total},get best(){return best},get camA(){return camA},step,draw,hud,cars,key,press,at,start,tiles,get state(){return state},get lap(){return lap}};
show(MP.kod.length===4?'mp':'home');requestAnimationFrame(frame);document.fonts?.ready.then(()=>tiles.clear());
}
