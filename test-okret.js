// Test okretanja: polumjer kruga i vrijeme za skretanje od 90 stepeni
window.okret=v0=>{const I=igra,m=I.cars[0],K=I.key;I.opt.snd=0;I.opt.traf=0;I.setLevel(0);I.start();for(let i=0;i<190;i++)I.step(1/60);const p=I.at(I.LEN*.5,0);let best=null;
Object.assign(m,{x:p.x,y:p.y,a:p.a,u:v0/3.6,v:0,r:0,st:0});K.r=1;let a0=m.a,t=0;while(t<.8){K.u=m.u<v0/3.6;I.step(1/60);t+=1/60}for(const k in K)K[k]=0;return{v:v0,kutZa08s:Math.round((m.a-a0)*57.3),kmh:Math.round(m.u*3.6),slip:+m.sl.toFixed(2)}};
