// Test dodira: simulirani prst vozi prema stazi preko stvarnih pointer događaja
window.dodir=(lv,mode,max=300)=>{const I=igra,m=I.cars[0],cv=document.getElementById('c');I.opt.snd=0;I.opt.touch=mode;I.setLevel(lv);I.start();for(let i=0;i<190;i++)I.step(1/60);
const ev=(t,id,x,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,pointerType:'touch',bubbles:true,cancelable:true}));const X=innerWidth/2,Y=innerHeight*.75;let T=0,h=0,ph=0,L=0,R=0,slow=0;const tn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));if(mode==='prst')ev('pointerdown',1,X,Y);
while(I.state==='race'&&T<max){const v=Math.max(0,m.u),p=I.at(m.s+6+v*.45,1),wa=Math.atan2(p.y-m.y,p.x-m.x);let b=0;for(let d=4;d<v*1.9+12;d+=4)b=Math.max(b,Math.abs(tn(I.at(m.s+d-6).a,I.at(m.s+d+6).a)));const t=b>1?8:b>.7?10:b>.4?14:b>.2?21:34;
if(mode==='prst'){const sa=wa-(I.camA+Math.PI/2),d=v<t?50:14;ev('pointerup',1,0,0);ev('pointerdown',1,X,Y);ev('pointermove',1,X+Math.cos(sa)*d,Y+Math.sin(sa)*d)}
else{const e=tn(m.a,wa),br=v>t+2,l=br||e<-.05,r=br||e>.05;if(l!==!!L){ev(l?'pointerdown':'pointerup',2,20,Y);L=l}if(r!==!!R){ev(r?'pointerdown':'pointerup',3,innerWidth-20,Y);R=r}}
I.step(1/60);T+=1/60;if(v<2)slow++;if(m.hit>.2&&ph<=.2)h++;ph=m.hit}for(const i of[1,2,3])ev('pointerup',i,0,0);return[lv+1,mode,I.state,I.res?.t,T|0,'udara',h,'sporo',slow/60|0,'tacka',I.ci].join(' | ')};
