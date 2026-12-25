// Provjera servera: sobe, runda, prekid veze, loši podaci
const {spawn}=require('child_process'),WebSocket=require('ws'),assert=require('assert');
const P=8197,srv=spawn(process.execPath,[__dirname+'/server.js'],{env:{...process.env,PORT:P,BRZO:'20',IGRE:'lud,trka,pol,aer',ORIGIN:'https://ok.test'},stdio:['ignore','pipe','inherit']});
const cek=ms=>new Promise(r=>setTimeout(r,ms));
const veza=(origin='https://ok.test')=>new Promise((ok,no)=>{const w=new WebSocket(`ws://127.0.0.1:${P}/ws`,{origin}),q=[];w.on('message',b=>q.push(JSON.parse(b)));w.on('open',()=>ok({w,q,s:o=>w.send(typeof o==='string'?o:JSON.stringify(o)),async n(t,f=()=>1){for(let i=0;i<300;i++){const k=q.findIndex(m=>m.t===t&&f(m));if(k>=0)return q.splice(k,1)[0];await cek(20)}throw Error('nije stiglo: '+t)}}));w.on('error',no)});
(async()=>{await new Promise(r=>srv.stdout.once('data',r));
  await assert.rejects(veza('https://zlo.test'));
  const h=await fetch(`http://127.0.0.1:${P}/`);assert.equal(h.status,200);for(const u of['/server/server.js','/..%2f.git/config','/README.md'])assert.equal((await fetch(`http://127.0.0.1:${P}${u}`)).status,404);
  const a=await veza(),b=await veza();a.s({t:'novi',ime:'<b>Mujo</b>',c:'#e2402f'});const ti=await a.n('ti');
  b.s({t:'udji',kod:'QQQQ'});assert.match((await b.n('greska')).m,/Nema sobe/);b.s({t:'udji',kod:ti.kod.toLowerCase(),ime:'Fata',c:'#e2402f'});const tb=await b.n('ti');
  const s=await a.n('soba',m=>m.ig.length===2);assert(!/[<>]/.test(s.ig[0].ime));assert.notEqual(s.ig[0].c,s.ig[1].c);
  b.s({t:'kreni'});b.s('smeće');b.s({t:'__proto__'});b.s({t:'constructor'});b.s('null');await cek(100);assert(!a.q.some(m=>m.t==='start'),'samo domaćin kreće');
  a.s({t:'kreni'});const st=await a.n('start');assert.equal((await b.n('start')).seme,st.seme);
  a.s({t:'p',d:[1,2,3,4,0,1,0,100]});b.s({t:'p',d:[1,2,'x',4,0,1,0,9e9]});const l=await b.n('s');assert.equal(l.l.length,1);
  b.s({t:'f',v:'munja'});assert.equal((await a.n('f')).id,tb.id);
  const c=await veza();c.s({t:'udji',kod:ti.kod,ime:'Haso'});assert.equal((await c.n('soba')).trka,true);
  b.w.terminate();await a.n('soba',m=>m.ig.some(p=>!p.tu));const b2=await veza();b2.s({t:'udji',kod:ti.kod,kljuc:tb.kljuc});assert.equal((await b2.n('ti')).id,tb.id);
  a.s({t:'gotov',m:1500,b:10});b2.s({t:'gotov',m:2000,b:5});const k=await a.n('kraj');assert.deepEqual(k.r.map(x=>x.id),[tb.id,ti.id]);assert.deepEqual(k.r.map(x=>x.plus),[10,7]);
  a.s({t:'postavi',mod:'trka',staza:2,krug:2});await c.n('soba',m=>m.mod==='trka'&&m.staza===2);a.s({t:'kreni'});assert.equal((await c.n('start')).red.length,3);await cek(4500);c.s({t:'gotov',v:1,m:900});assert.equal((await a.n('cilj')).ime,'Haso');b2.s({t:'p',d:[1,2,0,4,0,1,0,700]});a.s({t:'p',d:[1,2,0,4,0,1,0,300]});const ks=await c.n('kraj',m=>m.mod==='trka');assert.deepEqual(ks.r.map(x=>x.ime),['Haso','Fata','bMujo/b'].map(n=>n));assert(ks.r[0].v>0&&ks.r[1].v===0);
  a.s({t:'postavi',mod:'pol'});await c.n('soba',m=>m.mod==='pol'&&!m.trka);a.s({t:'kreni'});await c.n('start',m=>m.mod==='pol');await cek(3700);
  b2.s({t:'gotov',m:0,v:999,ko:ti.id});const is=await a.n('ispao');assert.deepEqual([is.ime,is.ko,is.ost],['Fata',ti.id,2]);await cek(60);c.s({t:'gotov',m:0,v:1});const kp=await a.n('kraj',m=>m.mod==='pol');assert.deepEqual(kp.r.map(x=>x.ime),['bMujo/b','Haso','Fata']);assert(kp.r[0].v===0&&kp.r[2].v<99,'zadnji ostaje pobjeđuje, vrijeme mjeri server');
  // aerodrom: kofer stiže drugima, pobjeđuje ko prvi stigne
  a.s({t:'postavi',mod:'aer'});await c.n('soba',m=>m.mod==='aer'&&!m.trka);a.s({t:'kreni'});assert.equal((await c.n('start',m=>m.mod==='aer')).red.length,3);
  a.s({t:'f',v:'kofer',x:5,y:'zlo',na:tb.id});await cek(450);a.s({t:'f',v:'kofer',x:5,y:2,na:tb.id});const kf=await b2.n('f',m=>m.v==='kofer');assert.deepEqual([kf.x,kf.y,kf.na,kf.id],[5,2,tb.id,ti.id]);await cek(4100);
  c.s({t:'gotov',v:1,m:3600});await a.n('cilj');await cek(60);b2.s({t:'gotov',v:2,m:3600});a.s({t:'p',d:[1,2,0,4,0,1,0,300]});const ka=await a.n('kraj',m=>m.mod==='aer');assert.deepEqual(ka.r.map(x=>x.ime),['Haso','Fata','bMujo/b']);
  await cek(80);a.q.length=0;a.s({t:'postavi',mod:'izmisljeno'});assert.equal((await a.n('soba',m=>!m.trka)).mod,'aer');
  a.s({t:'izadji'});const d=await c.n('soba',m=>m.ig.length===2);assert.notEqual(d.dom,ti.id);
  b2.w.close();c.w.close();await cek(1300);assert.equal((await(await fetch(`http://127.0.0.1:${P}/zdravo`)).json()).soba,0,'prazna soba se gasi');
  srv.kill();await new Promise(r=>srv.once('exit',r));
  // bez IGRE vrijedi ukljuceno.js: isključena igra se ne može izabrati
  const U=require('../ukljuceno.js'),on=['AERODROM','LUDILO','TRKA','POLIGON'].filter(k=>U['ZAJEDNO_'+k]).length,s2=spawn(process.execPath,[__dirname+'/server.js'],{env:{...process.env,PORT:P,IGRE:'',ORIGIN:'https://ok.test'},stdio:['ignore','pipe','inherit']});
  try{await new Promise(r=>s2.stdout.once('data',r));const e=await veza();e.s({t:'novi',ime:'X'});const so=await e.n('soba');assert.equal(so.nudi.length,on);assert.equal(so.mod,so.nudi[0]);if(!U.ZAJEDNO_POLIGON){e.s({t:'postavi',mod:'pol'});assert.notEqual((await e.n('soba')).mod,'pol')}}finally{s2.kill()}console.log('server: sve prošlo');process.exit(0)})().catch(e=>{console.error(e);srv.kill();process.exit(1)});
