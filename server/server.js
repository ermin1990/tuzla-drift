// Vožnja: sobe za zajedničku igru i sama igra na istoj adresi
'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
const {WebSocketServer}=require('ws');
const PORT=+process.env.PORT||8090,HOST=process.env.HOST||'127.0.0.1',ROOT=process.env.IGRA||path.join(__dirname,'..'),PROXY=process.env.PROXY==='1';
const ORIGIN=new Set((process.env.ORIGIN||'https://ermin1990.github.io').split(',').map(s=>s.trim()).filter(Boolean));
const MAX=8,SOBA=300,PO_IP=40,LUD=75,AER=240,POL=130,BODOVI=[10,7,5,4,3,2,1,1],BOJE=['#e2402f','#3f8fd0','#f2c230','#4fae5a','#9b62c4','#ee8a2e','#ee7fa4','#f6f3ea'];
const BRZO=+process.env.BRZO||1; // samo za testove: skraćuje čekanja
// šta se nudi u sobi: iz ukljuceno.js, a varijabla IGRE (npr. aer,lud,trka,pol) to mijenja za testove
const UKLJ=require(path.join(ROOT,'ukljuceno.js')),NUDI=process.env.IGRE?process.env.IGRE.split(','):[['aer','AERODROM'],['lud','LUDILO'],['trka','TRKA'],['pol','POLIGON']].filter(x=>UKLJ['ZAJEDNO_'+x[1]]).map(x=>x[0]);
if(!NUDI.length)throw Error('ukljuceno.js: bar jedna igra pod Zajedno mora biti uključena');

/* ---------- fajlovi igre ---------- */
const TIP={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',jpg:'image/jpeg',svg:'image/svg+xml',png:'image/png'},F={};
for(const f of['igra.html','igra.js','igra3d.js','ukljuceno.js','mapa.js','mapa-rub.js','mapa-gornja.js','mapa-zgrade.js','mapa-teren.js','slike/podijeli.jpg','slike/ikona.svg','slike/reklame/tuzlanski.png','slike/reklame/m-cer.svg']){const b=fs.readFileSync(path.join(ROOT,f));F['/'+f]={b,z:zlib.gzipSync(b),e:'"'+crypto.createHash('sha1').update(b).digest('hex').slice(0,16)+'"',t:TIP[f.split('.').pop()]}}
F['/']=F['/index.html']=F['/igra.html']; // index.html u repou je naslovna za GitHub
const web=http.createServer((q,r)=>{const p=q.url.split('?')[0];if(p==='/zdravo'){r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify({ok:true,soba:sobe.size,igraca:wss.clients.size}))}
  const f=F[p];if(!f||(q.method!=='GET'&&q.method!=='HEAD')){r.writeHead(f?405:404,{'content-type':'text/plain; charset=utf-8'});return r.end('Nema toga ovdje.')}
  const h={'content-type':f.t,etag:f.e,'cache-control':'no-cache',vary:'accept-encoding','x-content-type-options':'nosniff'};
  if(q.headers['if-none-match']===f.e){r.writeHead(304,h);return r.end()}
  const z=/\bgzip\b/.test(q.headers['accept-encoding']||'');if(z)h['content-encoding']='gzip';const b=z?f.z:f.b;h['content-length']=b.length;r.writeHead(200,h);r.end(q.method==='HEAD'?undefined:b)});

/* ---------- sobe ---------- */
const sobe=new Map,ip=new Map,SLOVA='ABCDEFGHJKLMNPRSTUVZ';
const sada=()=>Math.round(performance.now()),br=(v,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):a;
const kod=()=>{for(;;){let k='';for(let i=0;i<4;i++)k+=SLOVA[crypto.randomInt(SLOVA.length)];if(!sobe.has(k))return k}};
const salji=(p,o)=>{if(p.ws&&p.ws.readyState===1&&p.ws.bufferedAmount<2e5)p.ws.send(typeof o==='string'?o:JSON.stringify(o))};
const svima=(s,o,osim)=>{const t=JSON.stringify(o);for(const p of s.ig.values())if(p!==osim)salji(p,t)};
const stanje=s=>{const o={t:'soba',kod:s.kod,dom:s.dom,mod:s.mod,nudi:NUDI,staza:s.staza,krug:s.krug,trka:!!s.trka,ig:[...s.ig.values()].map(p=>({id:p.id,ime:p.ime,c:p.c,sh:p.sh,bod:p.bod,tu:!!p.ws,vozi:!!(s.trka&&s.trka.red.includes(p.id)),gotov:!!p.gotov}))};for(const p of s.ig.values())salji(p,{...o,ja:p.id})};
const ime=v=>String(v??'').replace(/[\p{C}<>&"]/gu,'').replace(/\s+/g,' ').trim().slice(0,14)||'Igrač';
const greska=(ws,m)=>ws.send(JSON.stringify({t:'greska',m}));

function dodaj(s,ws,m){let id=1;while([...s.ig.values()].some(p=>p.id===id))id++;const uz=new Set([...s.ig.values()].map(p=>p.c));let c=/^#[0-9a-f]{6}$/i.test(m.c)?m.c:BOJE[0];if(uz.has(c))c=BOJE.find(x=>!uz.has(x))||c;
  const p={id,kljuc:crypto.randomBytes(12).toString('hex'),ime:ime(m.ime),c,sh:br(m.sh|0,0,5),bod:0,ws,d:null,td:0,poslan:0,fx:-1e9};s.ig.set(id,p);s.dom??=id;ws.p=p;ws.s=s;salji(p,{t:'ti',id,kljuc:p.kljuc,kod:s.kod});stanje(s)}
function izbaci(s,p){clearTimeout(p.gasi);s.ig.delete(p.id);if(p.ws){p.ws.p=p.ws.s=null;p.ws=null}
  if(!s.ig.size){ugasi(s);return}if(s.dom===p.id)s.dom=([...s.ig.values()].find(q=>q.ws)||[...s.ig.values()][0]).id;svima(s,{t:'otisao',id:p.id,ime:p.ime});provjeri(s);stanje(s)}
function ugasi(s){if(s.trka){clearInterval(s.trka.puls);clearTimeout(s.trka.rok)}sobe.delete(s.kod)}
const naCilj=s=>s.mod==='trka'||s.mod==='aer'; // pobjeđuje ko prvi stigne
function kreni(s){if(s.trka)return;const v=[...s.ig.values()].filter(p=>p.ws);if(!v.length||s.mod==='pol'&&v.length<2)return; // poligon nema smisla bez protivnika
  // zadnji iz prošle runde kreće prvi
  v.sort((a,b)=>a.bod-b.bod||a.id-b.id);for(const p of s.ig.values()){p.d=null;p.gotov=null;p.poslan=0}
  const za=3500,seme=crypto.randomInt(1,2**31-1);s.trka={red:v.map(p=>p.id),t0:sada()+za,puls:setInterval(()=>puls(s),66),rok:setTimeout(()=>kraj(s),((s.mod==='lud'?LUD+5:s.mod==='pol'?POL:s.mod==='aer'?AER:600)*1000+za)/BRZO)};
  svima(s,{t:'start',seme,mod:s.mod,staza:s.staza,krug:s.krug,red:s.trka.red,za});stanje(s)}
function puls(s){const l=[];for(const p of s.ig.values())if(p.d&&p.td>p.poslan){l.push([p.id,p.td,...p.d]);p.poslan=p.td}if(l.length)svima(s,{t:'s',l})}
function provjeri(s){if(!s.trka)return;const v=[...s.ig.values()].filter(p=>s.trka.red.includes(p.id)&&p.ws);if(v.every(p=>p.gotov)||s.mod==='pol'&&v.filter(p=>!p.gotov).length<2)kraj(s)}
function kraj(s){const T=s.trka;if(!T)return;clearInterval(T.puls);clearTimeout(T.rok);s.trka=null;
  const r=[...s.ig.values()].filter(p=>T.red.includes(p.id)).map(p=>({p,m:p.gotov?.m??Math.max(0,Math.round(p.d?.[7]||0)),v:p.gotov?.v||0,b:p.gotov?.b||0}));
  r.sort(s.mod==='pol'?(a,b)=>(b.v||1e9)-(a.v||1e9)||b.m-a.m:s.mod==='lud'?(a,b)=>b.m-a.m||b.b-a.b:(a,b)=>(a.v||1e9)-(b.v||1e9)||b.m-a.m);
  r.forEach((x,i)=>{x.plus=r.length>1?BODOVI[i]||1:0;x.p.bod+=x.plus});svima(s,{t:'kraj',mod:s.mod,r:r.map(({p,m,v,b,plus})=>({id:p.id,ime:p.ime,c:p.c,m,v,b,plus}))});for(const p of s.ig.values())p.gotov=null;stanje(s)}

const PORUKE={
  novi(ws,m){if(ws.s)return;if(sobe.size>=SOBA)return greska(ws,'Server je pun, probaj malo kasnije.');const s={kod:kod(),ig:new Map,dom:null,mod:NUDI[0],staza:-1,krug:1,trka:null};sobe.set(s.kod,s);dodaj(s,ws,m)},
  udji(ws,m){if(ws.s)return;const k=String(m.kod||'').toUpperCase().slice(0,4),s=sobe.get(k);if(!s)return greska(ws,'Nema sobe s tim kodom.');
    if(m.kljuc){const p=[...s.ig.values()].find(p=>p.kljuc===m.kljuc);if(p){clearTimeout(p.gasi);if(p.ws&&p.ws!==ws){p.ws.p=p.ws.s=null;p.ws.close(4001)}p.ws=ws;ws.p=p;ws.s=s;salji(p,{t:'ti',id:p.id,kljuc:p.kljuc,kod:s.kod});return stanje(s)}}
    if(s.ig.size>=MAX)return greska(ws,'Soba je puna.');dodaj(s,ws,m)},
  postavi(ws,m){const s=ws.s;if(!s||s.trka||s.dom!==ws.p.id)return;if(NUDI.includes(m.mod))s.mod=m.mod;if(Number.isInteger(m.staza))s.staza=br(m.staza,-1,30);if(Number.isInteger(m.krug))s.krug=br(m.krug,1,3);stanje(s)},
  kreni(ws){if(ws.s&&ws.s.dom===ws.p.id)kreni(ws.s)},
  p(ws,m){const s=ws.s,p=ws.p;if(!s?.trka||!s.trka.red.includes(p.id)||!Array.isArray(m.d)||m.d.length!==8||!m.d.every(v=>typeof v==='number'&&Math.abs(v)<1e5))return;p.d=m.d;p.td=sada()},
  f(ws,m){const s=ws.s,p=ws.p,t=sada();if(!s?.trka||s.mod!=='lud'&&s.mod!=='aer'||t-p.fx<400)return;p.fx=t;const gdje=Math.abs(m.x)<1e5&&Math.abs(m.y)<1e5;if(m.v==='kofer'&&s.mod==='aer'&&gdje)svima(s,{t:'f',v:'kofer',id:p.id,x:+m.x,y:+m.y,na:m.na|0},p);else if(m.v==='ajvar'&&gdje)svima(s,{t:'f',v:'ajvar',id:p.id,x:+m.x,y:+m.y},p);else if(m.v==='munja')svima(s,{t:'f',v:'munja',id:p.id},p)},
  gotov(ws,m){const s=ws.s,p=ws.p;if(!s?.trka||!s.trka.red.includes(p.id)||p.gotov)return;const t=(sada()-s.trka.t0)/1000;
    if(s.mod==='pol'){if(t<=0)return;const ost=[...s.ig.values()].filter(q=>q!==p&&q.ws&&!q.gotov&&s.trka.red.includes(q.id)).length;p.gotov={m:0,v:Math.max(.1,+t.toFixed(2)),b:0};svima(s,{t:'ispao',id:p.id,ime:p.ime,ko:m.ko|0,ost},p);stanje(s);return provjeri(s)} // vrijeme mjeri server
    if(naCilj(s)&&t*BRZO<10)return;p.gotov={m:Math.round(br(m.m,0,2e4)),v:naCilj(s)?br(m.v,Math.max(1,t-3),t+3):0,b:Math.round(br(m.b,0,1e6))};
    if(naCilj(s)&&!s.trka.prvi){s.trka.prvi=1;clearTimeout(s.trka.rok);s.trka.rok=setTimeout(()=>kraj(s),45000/BRZO);svima(s,{t:'cilj',id:p.id,ime:p.ime},p)}stanje(s);provjeri(s)},
  izadji(ws){if(ws.s)izbaci(ws.s,ws.p)}
};

/* ---------- veze ---------- */
const adresa=q=>PROXY&&String(q.headers['x-forwarded-for']||'').split(',').pop().trim()||q.socket.remoteAddress||'?';
const dobar=q=>{const o=q.headers.origin;if(!o)return false;if(ORIGIN.has(o))return true;try{return new URL(o).host===q.headers.host}catch{return false}};
const wss=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false});
web.on('upgrade',(q,so,g)=>{so.on('error',()=>{});const a=adresa(q);if(q.url.split('?')[0]!=='/ws'||!dobar(q)||(ip.get(a)||0)>=PO_IP){so.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return}
  wss.handleUpgrade(q,so,g,ws=>{ip.set(a,(ip.get(a)||0)+1);ws.ziv=true;ws.zeton=60;ws.tz=sada();
    ws.on('pong',()=>ws.ziv=true);ws.on('error',()=>{});
    ws.on('message',(b,bin)=>{const t=sada();ws.zeton=Math.min(60,ws.zeton+(t-ws.tz)*.045);ws.tz=t;if((ws.zeton-=1)<0){if(ws.zeton<-200)ws.close(4008);return}if(bin)return;let m;try{m=JSON.parse(b)}catch{return}if(m&&typeof m==='object'&&typeof m.t==='string'&&Object.hasOwn(PORUKE,m.t))PORUKE[m.t](ws,m)});
    ws.on('close',()=>{const n=(ip.get(a)||1)-1;n?ip.set(a,n):ip.delete(a);const{s,p}=ws;if(!s||p.ws!==ws)return;p.ws=null;p.gasi=setTimeout(()=>izbaci(s,p),20000/BRZO);
      // domaćin se seli odmah da soba ne čeka
      if(s.dom===p.id&&!s.trka){const q=[...s.ig.values()].find(q=>q.ws);if(q)s.dom=q.id}provjeri(s);stanje(s)})})});
setInterval(()=>{for(const ws of wss.clients){if(!ws.ziv){ws.terminate();continue}ws.ziv=false;ws.ping()}},15000).unref();
web.listen(PORT,HOST,()=>console.log(`Vožnja na http://${HOST}:${PORT}`));
for(const s of['SIGTERM','SIGINT'])process.on(s,()=>{for(const w of wss.clients)w.close(1012);web.close(()=>process.exit(0));setTimeout(()=>process.exit(0),1500).unref()});
