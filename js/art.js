'use strict';
/* ================= Grafik: Sprites, Kacheln, Hintergründe ================= */
const RES=4, OUT='#2a1230';
function mkC(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;}
function makeSprite(w,h,fn,ow=1,oc=OUT,R=RES){
  const pad=3,W=Math.ceil((w+pad*2)*R),H=Math.ceil((h+pad*2)*R);
  const a=mkC(W,H),ac=a.getContext('2d');ac.setTransform(R,0,0,R,pad*R,pad*R);ac.lineJoin='round';ac.lineCap='round';fn(ac);
  if(!ow)return {c:a,w,h,pad};
  const s=mkC(W,H),sc=s.getContext('2d');sc.drawImage(a,0,0);sc.globalCompositeOperation='source-in';sc.fillStyle=oc;sc.fillRect(0,0,W,H);
  const o=mkC(W,H),occ=o.getContext('2d');const d=ow*R;
  for(let k=0;k<12;k++){const an=k/12*Math.PI*2;occ.drawImage(s,Math.cos(an)*d,Math.sin(an)*d);}
  occ.drawImage(a,0,0);
  return {c:o,w,h,pad};
}
/* Sprite mit Box-Unterkante-Mitte bei (cx,by) zeichnen */
function drawSpr(ctx,sp,cx,by,flip,sx=1,sy=sx,rot=0){
  ctx.save();ctx.translate(cx,by);if(rot){ctx.translate(0,-sp.h*sy/2);ctx.rotate(rot);ctx.translate(0,sp.h*sy/2);}
  ctx.scale(flip?-sx:sx,sy);
  ctx.drawImage(sp.c,-sp.w/2-sp.pad,-sp.h-sp.pad,sp.w+sp.pad*2,sp.h+sp.pad*2);ctx.restore();
}
/* Zeichenhelfer */
function E(c,x,y,rx,ry,col,rot=0){if(col)c.fillStyle=col;c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),rot,0,Math.PI*2);c.fill();}
function C(c,x,y,r,col){E(c,x,y,r,r,col);}
function RR(c,x,y,w,h,r,col){if(col)c.fillStyle=col;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fill();}
function PG(c,pts,col){if(col)c.fillStyle=col;c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill();}
function LN(c,x1,y1,x2,y2,col,w=1){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
function lg(c,y0,y1,stops){const g=c.createLinearGradient(0,y0,0,y1);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;}
function rg(c,x,y,r0,r1,stops){const g=c.createRadialGradient(x,y,r0,x,y,r1);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;}
function seeded(s){let a=(s*2654435761)>>>0||1;return ()=>{a^=a<<13;a>>>=0;a^=a>>>17;a^=a<<5;a>>>=0;return a/4294967296;};}
const hs=n=>{n=(n|0)^61;n=n^(n>>>16);n=(n+(n<<3))|0;n^=n>>>4;n=Math.imul(n,0x27d4eb2d);n^=n>>>15;return (n>>>0)/4294967296;};

/* ================= Axel ================= */
const PAL={
 pink:{b:'#ff9fc2',l:'#ffd6e5',d:'#de6c9b',bel:'#ffe8f1',fin:'rgba(255,212,230,.92)',g:'#ff4a8a',gd:'#c2256a',ch:'#ff5f95'},
 bubble:{b:'#ffa9cd',l:'#ffdcea',d:'#d973a2',bel:'#ffeef5',fin:'rgba(185,240,255,.92)',g:'#2cc7ff',gd:'#0e7db8',ch:'#ff5f95'},
 gold:{b:'#ffd45e',l:'#fff3b8',d:'#e0962a',bel:'#fff8de',fin:'rgba(255,244,180,.92)',g:'#ff8a1f',gd:'#c45200',ch:'#ff8a5a'},
 white:{b:'#ffffff',l:'#ffffff',d:'#ffe6f0',bel:'#ffffff',fin:'rgba(255,255,255,.95)',g:'#ffffff',gd:'#ffe0ee',ch:'#ffd0e0'},
};
function frond(c,x,y,a,len,col,cold){
  const ex=x+Math.cos(a)*len,ey=y+Math.sin(a)*len,nx=-Math.sin(a),ny=Math.cos(a);
  c.strokeStyle=col;c.lineWidth=1.6;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+ex)/2+nx*.8,(y+ey)/2+ny*.8,ex,ey);c.stroke();
  for(let k=1;k<=3;k++){const t=k/4,px=x+(ex-x)*t,py=y+(ey-y)*t;C(c,px+nx*1.35,py+ny*1.35,.95,k%2?col:cold);C(c,px-nx*1.35,py-ny*1.35,.95,k%2?cold:col);}
  C(c,ex,ey,1.55,col);
}
function axoLeg(c,x,y,col){E(c,x,y-1.2,1.9,1.7,col);E(c,x+1,y-.1,1.8,.9,col);}
function axoArt(c,p,o){
  const Lg=o.leg||0,tw=o.tail||0,gw=o.gw||0,sq=o.sq||1;
  c.save();c.translate(15,21);c.scale(1+(1-sq)*.7,sq);c.translate(-15,-21+(o.bob||0));
  if(o.rot){c.translate(15,14);c.rotate(o.rot);c.translate(-15,-14);}
  // Schwanz + Flosse
  c.fillStyle=p.d;c.beginPath();c.moveTo(11,13.8);c.bezierCurveTo(6.5,13+tw,3,11.5+tw*1.8,-1.5,9.5+tw*2.6);c.bezierCurveTo(2.5,16+tw,7,18.6,12.5,18.2);c.closePath();c.fill();
  c.fillStyle=p.fin;c.beginPath();c.moveTo(11,13);c.bezierCurveTo(7,9.6+tw,3,8.3+tw*2,-1.5,9.5+tw*2.6);c.bezierCurveTo(3.8,12+tw*1.4,8,14.2,12,15.2);c.fill();
  // hintere Beine
  if(o.legs!=='tuck'){axoLeg(c,10.5+Lg*1.6,20.6,p.d);axoLeg(c,19-Lg*1.6,20.8,p.d);}
  frond(c,18,7.6,-1.95+gw*.12,6.4,p.gd,p.gd);
  // Körper
  c.fillStyle=lg(c,10,20.5,[p.l,p.b,p.d]);E(c,14.5,15.6,8.4,4.9);
  E(c,15.5,18,5.6,2,p.bel);
  // Kopf
  c.fillStyle=rg(c,21,8.5,1,9,[p.l,p.b,p.d]);E(c,21.2,11.2,7.7,6.5);
  E(c,22,14.6,4.8,2.2,p.bel);
  // vordere Kiemen
  frond(c,16.6,9.2,-2.5+gw*.16,6.6,p.g,p.gd);
  frond(c,16,11.4,-2.95+gw*.12,6.4,p.g,p.gd);
  frond(c,16.4,13.6,2.8+gw*.1,5.4,p.g,p.gd);
  // Gesicht
  if(o.eye==='closed'){LN(c,23.3,9.8,25.8,9.8,'#1d1027',1);}
  else if(o.eye==='x'){LN(c,23.4,8.4,25.6,10.8,'#1d1027',.9);LN(c,25.6,8.4,23.4,10.8,'#1d1027',.9);}
  else{E(c,24.5,9.7,1.55,1.9,'#1d1027');C(c,25.05,9,.62,'#fff');C(c,24.1,10.5,.3,'#fff');}
  c.globalAlpha=.6;E(c,23.4,13.1,1.9,1.1,p.ch);c.globalAlpha=1;
  if(o.mouth==='o')E(c,27.2,13.3,1.1,1.35,'#7a2448');
  else{c.strokeStyle='#8a2f55';c.lineWidth=.9;c.beginPath();c.moveTo(24.6,13.2);c.quadraticCurveTo(26.6,14.8,28.5,12.6);c.stroke();}
  // vordere Beine
  if(o.legs!=='tuck'){axoLeg(c,12.5-Lg*1.6,21,p.b);axoLeg(c,21+Lg*1.6,21.1,p.b);}
  else{E(c,12,19,2,1.2,p.b);E(c,19.5,19.3,2,1.2,p.b);}
  c.restore();
}
const AXO={};
function buildAxo(){
  const poses={idle:[{},{bob:.4,gw:1}],blink:[{eye:'closed'}],walk:[],jump:[{leg:-1,tail:-1.1,gw:-1,sq:.92}],fall:[{leg:1,tail:1.2,gw:1}],
    skid:[{leg:1.3,tail:.6,mouth:'o',rot:-.12}],duck:[{sq:.68,gw:1}],swim:[],dead:[{eye:'x',mouth:'o',gw:1}],look:[{gw:.5,mouth:'o'}]};
  for(let k=0;k<6;k++){const ph=k/6*Math.PI*2;poses.walk.push({leg:Math.sin(ph),bob:-Math.abs(Math.sin(ph))*.7,tail:Math.sin(ph)*.7,gw:Math.sin(ph)});}
  for(let k=0;k<4;k++){const ph=k/4*Math.PI*2;poses.swim.push({legs:'tuck',tail:Math.sin(ph)*1.8,gw:Math.sin(ph+1)*1.3,bob:Math.sin(ph)*.5});}
  for(const pn in PAL){AXO[pn]={};for(const sz of [0,1]){const s=sz?1.45:1;const set={};
    for(const k in poses)set[k]=poses[k].map(o=>makeSprite(30*s,22*s,c=>{c.scale(s,s);axoArt(c,PAL[pn],o);},1));
    AXO[pn][sz]=set;}}
}

/* ================= Gegner ================= */
const BIRDS={robin:['#8a5a3a','#ff6a3a','#6a4028','#ffb020'],gull:['#f6f8fb','#ffffff','#b8c4d0','#ffb020'],
  crow:['#2b2540','#3d3658','#1d1830','#e8b43c'],parrot:['#2fb34a','#ffd23f','#e23b3b','#ffb020']};
const FISH={fish:['#5aa8e8','#bfe4ff','#2f78c0'],koi:['#ff7a2a','#ffffff','#e0501a'],puffer:['#ffcf3a','#fff4c0','#e09a10']};
const ENEMY_ART={
 snowman(c,f){c.translate(0,-f*.5);LN(c,3,10,-1,6.5+f*1.5,'#6b4423',1.1);LN(c,15,10,19,6.5-f*1.5,'#6b4423',1.1);
   E(c,9,11.6,7,4.6,'#e3eef9');E(c,8.6,10.9,5.8,3.4,'#ffffff');E(c,9,5.6,5.2,4.6,'#ffffff');E(c,10,7.4,3.6,1.8,'#e3eef9');
   RR(c,4.2,8.4,9.6,2.3,1,'#e23b4a');RR(c,5,9.2,2.2,4.6,1,'#e23b4a');
   RR(c,4.2,1.1,9.6,1.8,.5,'#2a2836');RR(c,5.8,-3.9,6.4,5.4,.8,'#2a2836');c.fillStyle='#e23b4a';c.fillRect(5.8,-.6,6.4,1.3);
   C(c,10.6,4.8,.85,'#1d1027');C(c,13.2,4.8,.85,'#1d1027');PG(c,[13,6.2,18,6.9,13,7.6],'#ff8a2b');},
 ginger(c,f){const b='#b8723a';c.save();c.translate(9,9);
   RR(c,-5.5+f*.6,2.5,3.6,5.5,1.6,b);RR(c,1.9-f*.6,2.5,3.6,5.5,1.6,b);RR(c,-4.5,-3,9,8,3,b);
   c.save();c.rotate(-.3+f*.25);RR(c,-9,-2.5,5,3,1.5,b);c.restore();c.save();c.rotate(.3-f*.25);RR(c,4,-2.5,5,3,1.5,b);c.restore();
   C(c,0,-6.5,4.6,b);c.strokeStyle='#fff';c.lineWidth=.7;c.beginPath();c.moveTo(-8,-1.5);c.lineTo(-7,-.5);c.lineTo(-6,-1.5);c.moveTo(6,-1.5);c.lineTo(7,-.5);c.lineTo(8,-1.5);c.stroke();
   C(c,1.6,-7.2,.8,'#fff');C(c,3.4,-7.2,.8,'#fff');c.beginPath();c.arc(2.4,-5.6,1.6,.3,2.8);c.stroke();C(c,0,-.5,.9,'#e8344a');C(c,0,2,.9,'#3aa655');c.restore();},
 iceblob(c,f){const w=8+f*.8,h=11-f*1.2;c.globalAlpha=.92;c.fillStyle=lg(c,16-h,16,['#c4f2ff','#5cc8ee']);c.beginPath();c.moveTo(9-w,16);c.quadraticCurveTo(9-w-.5,16-h,9,16-h);c.quadraticCurveTo(9+w+.5,16-h,9+w,16);c.closePath();c.fill();c.globalAlpha=1;
   E(c,6,16-h*.7,2,1.2,'rgba(255,255,255,.8)');PG(c,[9,16-h-3,10.6,16-h+.5,7.4,16-h+.5],'#e8fbff');
   E(c,10.5,16-h*.5,1.4,1.8,'#103048');E(c,13.5,16-h*.5,1.4,1.8,'#103048');C(c,11,16-h*.5-.6,.5,'#fff');C(c,14,16-h*.5-.6,.5,'#fff');},
 toy(c,f){RR(c,6+f,11,2.6,5,.6,'#1d1d2a');RR(c,9.6-f,11,2.6,5,.6,'#1d1d2a');RR(c,4.6,5.5,9,7,1.5,'#d93030');
   LN(c,5,6,13,11.5,'#fff',1);LN(c,13,6,5,11.5,'#fff',1);C(c,9,9,.7,'#ffd166');C(c,7.2,5.2,3.6,'#f3c9a0');C(c,9,4.4,3.6,'#f3c9a0');
   RR(c,5,-4.5,8,7,1.2,'#1b3a8a');RR(c,5,1.3,8,1.4,.4,'#ffd166');C(c,9,-1.5,1.2,'#ffd166');C(c,10.6,4.2,.8,'#1d1027');C(c,13,4.6,.9,'#e88');},
 beetle(c,f){for(let k=0;k<3;k++){LN(c,4+k*4,12,3+k*4+(k%2?f:-f),16,'#2a1a1a',1);}
   c.fillStyle=lg(c,3,14,['#ff6a5a','#d9362f']);c.beginPath();c.ellipse(8,12,7.5,7,0,Math.PI,0);c.fill();
   LN(c,8,5,8,12,'#2a1a1a',.8);C(c,5,8.5,1.3,'#1d1027');C(c,10.5,8,1.2,'#1d1027');C(c,6,11,1,'#1d1027');C(c,11,11,1,'#1d1027');
   C(c,15,10.5,3.2,'#2a2030');C(c,15.6,9.5,1,'#fff');C(c,17,9.8,1,'#fff');C(c,15.8,9.6,.45,'#111');C(c,17.2,9.9,.45,'#111');
   E(c,6,6.2,2,1,'rgba(255,255,255,.5)');},
 crab(c,f){for(let k=0;k<3;k++){LN(c,4+k*2,12,1+k*2-f,16,'#c43a24',1.1);LN(c,14-k*2,12,17-k*2+f,16,'#c43a24',1.1);}
   c.fillStyle=lg(c,5,15,['#ff7a5a','#e0472f']);E(c,9,11,7.4,4.6);
   for(const sd of [-1,1]){c.save();c.translate(9+sd*7.5,6.5);c.rotate(sd*(.3+f*.15));E(c,0,0,2.8,2.4,'#ef5a3c');PG(c,[sd*.5,-2.3,sd*3.5,-3.8,sd*2.5,-.3],'#ef5a3c');c.restore();}
   LN(c,7,8,7,4,'#c43a24',.8);LN(c,11,8,11,4,'#c43a24',.8);C(c,7,3.6,1.6,'#fff');C(c,11,3.6,1.6,'#fff');C(c,7.4,3.6,.7,'#111');C(c,11.4,3.6,.7,'#111');
   c.strokeStyle='#8a2414';c.lineWidth=.7;c.beginPath();c.arc(9,11,2,.3,2.8);c.stroke();},
 tiki(c,f){RR(c,5+f,13,2.6,3,.6,'#5a3a1a');RR(c,10.4-f,13,2.6,3,.6,'#5a3a1a');
   c.fillStyle=lg(c,0,14,['#b8823e','#8a5a2b']);RR(c,3,0,12,14,3);
   PG(c,[4,1,2,-4,7,0],'#3aa655');PG(c,[8,0,9,-5,11,0],'#2c8a40');PG(c,[12,1,16,-4,15,1.5],'#3aa655');
   C(c,7,5,2.2,'#f2e2b8');C(c,12,5,2.2,'#f2e2b8');C(c,7.4,5.2,1,'#1d1027');C(c,12.4,5.2,1,'#1d1027');
   RR(c,6,9,7,3,1,'#3a2210');for(let k=0;k<3;k++)c.fillStyle='#f2e2b8',c.fillRect(6.8+k*2.2,9,1.2,1.4);LN(c,4,3,9,3.5,'#5a3a1a',.8);LN(c,10,3.5,15,3,'#5a3a1a',.8);},
 shroom(c,f){RR(c,4+f,13.5,4,2.5,1.2,'#3a2418');RR(c,10-f,13.5,4,2.5,1.2,'#3a2418');RR(c,4.5,7,9,7.5,3,'#f2dfc0');
   c.fillStyle=lg(c,0,8,['#e2683a','#b8461f']);c.beginPath();c.ellipse(9,7.5,9,7,0,Math.PI,0);c.fill();
   C(c,4.5,4,1.6,'#fff2dc');C(c,10.5,2.4,1.9,'#fff2dc');C(c,14.5,5,1.3,'#fff2dc');
   E(c,8,10,1.2,1.7,'#1d1027');E(c,11.5,10,1.2,1.7,'#1d1027');LN(c,6.6,8,9,8.9,'#3a2418',.9);LN(c,13,8,10.6,8.9,'#3a2418',.9);},
 ghost(c,f){const y=f*1;c.globalAlpha=.94;c.fillStyle=lg(c,0,16,['#ffffff','#d9d2f5']);c.beginPath();c.moveTo(2,15+y);c.lineTo(2,7+y);c.arc(9,7+y,7,Math.PI,0);
   c.lineTo(16,15+y);for(let k=0;k<4;k++)c.quadraticCurveTo(16-k*3.5-1.75,(k%2?14:17)+y,16-(k+1)*3.5,15+y);c.closePath();c.fill();c.globalAlpha=1;
   E(c,9.5,7+y,1.3,2,'#2a1d44');E(c,13,7+y,1.3,2,'#2a1d44');E(c,11.5,11+y,1.4,1.6,'#2a1d44');c.globalAlpha=.5;E(c,7.5,10+y,1.6,1,'#ff9ac0');E(c,15,10+y,1.4,1,'#ff9ac0');c.globalAlpha=1;},
 gear(c,f){RR(c,5+f,13,3,3,.8,'#3a2f1a');RR(c,10-f,13,3,3,.8,'#3a2f1a');
   c.save();c.translate(9,3);c.rotate(f*.4);c.fillStyle='#c9a24a';for(let k=0;k<6;k++){c.rotate(Math.PI/3);c.fillRect(-1,-4.5,2,2.5);}C(c,0,0,3.2,'#c9a24a');C(c,0,0,1.2,'#6a5530');c.restore();
   c.fillStyle=rg(c,7,7,1,8,['#f2d27a','#c9a24a','#8a6a22']);C(c,9,9,6.2);LN(c,2.5,9,-.5,9,'#8a6a22',1.2);RR(c,-2.5,7,2.5,4,1,'#8a6a22');
   E(c,10.5,8.5,1.6,1.6,'#2a1a0a');E(c,14,8.5,1.6,1.6,'#2a1a0a');C(c,10.5,8.5,.7,'#ff5a3a');C(c,14,8.5,.7,'#ff5a3a');LN(c,9.5,12,14.5,12,'#5a4519',.8);},
};
function snailArt(c,f,th){const sh=th.shell;
  c.fillStyle='#f2d6a0';c.beginPath();c.moveTo(1,16);c.quadraticCurveTo(14,15.5+f*.3,18+f,15.5);c.quadraticCurveTo(19+f,10,15,9);c.lineTo(14,14);c.closePath();c.fill();
  LN(c,15.5,10,16.5,5,'#e0c088',1);LN(c,17.5,10.5,19.5,6,'#e0c088',1);C(c,16.5,4.6,1.4,'#fff');C(c,19.5,5.6,1.4,'#fff');C(c,16.9,4.6,.65,'#111');C(c,19.9,5.6,.65,'#111');
  c.fillStyle=rg(c,6,6,1,8,[sh[1],sh[0]]);C(c,8,9,6.6);c.strokeStyle=sh[1];c.lineWidth=1.3;c.beginPath();
  for(let a=0;a<10;a+=.3){const r=.5+a*.55;const x=8+Math.cos(a)*r,y=9+Math.sin(a)*r;a?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
  if(th.hat){PG(c,[15,4,20,3.4,19,-2.5],'#e23b4a');C(c,19,-2.5,1.3,'#fff');RR(c,14.5,3,6,1.6,.8,'#fff');}}
function shellArt(c,f,th){const sh=th.shell;c.fillStyle=rg(c,5,5,1,8,[sh[1],sh[0]]);C(c,7,7,6.6);c.save();c.translate(7,7);c.rotate(f*Math.PI/2);
  c.strokeStyle=sh[1];c.lineWidth=1.3;c.beginPath();for(let a=0;a<10;a+=.3){const r=.5+a*.55;const x=Math.cos(a)*r,y=Math.sin(a)*r;a?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();c.restore();}
function spikyArt(c,f){c.fillStyle='#5a3a6a';for(let k=0;k<9;k++){const a=Math.PI+.15+k*(Math.PI-.3)/8;PG(c,[9+Math.cos(a-.2)*6,11+Math.sin(a-.2)*6,9+Math.cos(a)*11,11+Math.sin(a)*11,9+Math.cos(a+.2)*6,11+Math.sin(a+.2)*6]);}
  E(c,9,11,7.5,5.5,'#7a4a8a');E(c,14,12,3.6,3,'#f2c9a0');C(c,13.5,10.6,.9,'#1d1027');C(c,17,12,1,'#3a2030');RR(c,4+f,15,3,1.6,.8,'#3a2030');RR(c,10-f,15,3,1.6,.8,'#3a2030');}
function birdArt(c,f,k){const B=BIRDS[k];const w=f?-1:1;
  PG(c,[5,8,1,6.5,1,10],B[2]);E(c,9,9,6,4.5,B[0]);E(c,10.5,10.5,4,2.6,B[1]);C(c,14,6.5,3.6,B[0]);
  PG(c,[16.8,6,20,7,16.8,8],B[3]);C(c,15,5.6,.95,'#111');C(c,15.3,5.3,.35,'#fff');
  c.fillStyle=B[2];c.beginPath();c.moveTo(6,7.5);c.quadraticCurveTo(9,7.5-w*6,13,7.5+(f?-5:-7)*.0);c.quadraticCurveTo(9,9,6,7.5);c.fill();
  if(k==='crow'){PG(c,[12,3,14,0,15,3],'#ffd166');}}
function beeArt(c,f){c.globalAlpha=.8;E(c,8,4+(f?1:-1),3.2,4.5,'#eaf6ff',-.3);E(c,11,4+(f?-1:1),3,4,'#eaf6ff',.3);c.globalAlpha=1;
  c.fillStyle=lg(c,5,14,['#ffe05a','#f0b020']);E(c,9,10,6.5,5);c.fillStyle='#2a1a0a';c.fillRect(6,5.5,2,9);c.fillRect(10,5.3,2,9.4);
  PG(c,[2.5,10,0,10.5,2.5,11.5],'#2a1a0a');C(c,13.5,9,1,'#1d1027');C(c,13.8,8.7,.35,'#fff');LN(c,14,5.5,16,2.5,'#2a1a0a',.7);C(c,16,2.5,.8,'#2a1a0a');}
function batArt(c,f){const u=f?-4:3;c.fillStyle='#3b2a55';for(const sd of [-1,1]){c.beginPath();c.moveTo(10,8);c.lineTo(10+sd*10,6+u);c.lineTo(10+sd*8,10+u*.3);c.lineTo(10+sd*5,9);c.lineTo(10+sd*3,11);c.closePath();c.fill();}
  E(c,10,10,4.5,4.5,'#4a3868');PG(c,[7,7,7.5,3,9,6.5],'#4a3868');PG(c,[13,7,12.5,3,11,6.5],'#4a3868');C(c,8.6,9.5,1,'#ffe066');C(c,11.4,9.5,1,'#ffe066');PG(c,[9,12,9.5,13.5,10,12],'#fff');PG(c,[10.4,12,10.9,13.5,11.4,12],'#fff');}
function frogArt(c,f,bunny){
  if(bunny){if(f){E(c,9,9,6.5,4.6,'#f4f6fb');E(c,14,6,3.6,3.4,'#f4f6fb');E(c,12.5,1,1.4,4.5,'#f4f6fb',-.5);E(c,15,1,1.4,4.5,'#f4f6fb',.3);E(c,3,13,3,1.5,'#f4f6fb');}
     else{E(c,8,11,6,5,'#f4f6fb');E(c,13.5,7,3.8,3.6,'#f4f6fb');E(c,12.5,1.2,1.4,4.5,'#f4f6fb',-.2);E(c,15,1.2,1.4,4.5,'#f4f6fb',.2);E(c,8,15.5,4,1.2,'#e0e4ee');}
     E(c,12.5,1.5,.6,3,'#ffb0c8');C(c,15,6.4,.9,'#1d1027');C(c,17,7.5,.8,'#ff8ab0');C(c,2.5,10,2,'#fff');return;}
  const g='#5fbf5a',gd='#3f9a3c';
  if(f){E(c,9,9,7,4,g);E(c,2.5,13,3.6,1.4,gd);E(c,15.5,13,2.2,1.2,gd);}
  else{E(c,9,11.5,7,4.5,g);E(c,4,14.6,3.4,1.6,gd);E(c,14,14.8,2.6,1.4,gd);}
  const y=f?-2.5:0;C(c,11,5.5+y,2.6,g);C(c,15,5.8+y,2.6,g);C(c,11.3,5.3+y,1.6,'#fff');C(c,15.3,5.6+y,1.6,'#fff');C(c,11.8,5.4+y,.8,'#111');C(c,15.8,5.7+y,.8,'#111');
  E(c,10,12+y*.6,4.5,2,'#d9f0a8');LN(c,12,9+y*.4,17,8.6+y*.4,'#2a6b2e',.7);}
function fishArt(c,f,k){const F=FISH[k];
  if(k==='puffer'){c.fillStyle=F[2];for(let i=0;i<10;i++){const a=i/10*Math.PI*2;PG(c,[9+Math.cos(a-.2)*5.5,6+Math.sin(a-.2)*5.5,9+Math.cos(a)*8.5,6+Math.sin(a)*8.5,9+Math.cos(a+.2)*5.5,6+Math.sin(a+.2)*5.5]);}
    c.fillStyle=rg(c,7,4,1,7,[F[1],F[0]]);C(c,9,6,6);C(c,12,4.6,1.4,'#fff');C(c,12.4,4.6,.7,'#111');E(c,14.6,7,1,.8,'#c45a00');PG(c,[3,6,0,3+f*2,0,9-f*2],F[2]);return;}
  PG(c,[4,6,0,1+f*2.5,0,11-f*2.5],F[2]);c.fillStyle=lg(c,1,11,[F[1],F[0],F[2]]);E(c,10,6,7,4.6);
  if(k==='koi'){E(c,8,4.5,2.5,1.6,'#fff');E(c,12,7,2,1.4,'#fff');}
  PG(c,[8,2,11,-1,12,2.5],F[2]);C(c,14,5,1.3,'#fff');C(c,14.4,5,.65,'#111');E(c,16.5,7,.8,.6,'#7a2a10');}

/* ================= Items & Objekte ================= */
const ITEM_ART={
 coin(c){c.fillStyle=lg(c,0,14,['#fff3a0','#ffcf2a','#e09a10']);E(c,6,7,5.6,6.8);c.strokeStyle='#c47a00';c.lineWidth=.9;c.beginPath();c.ellipse(6,7,3.6,4.8,0,0,7);c.stroke();
   RR(c,5.2,3.8,1.6,6.4,.8,'#e8a412');E(c,4,4,1,2,'rgba(255,255,255,.75)');},
 mush(c){RR(c,4,8,8,7.5,3,'#fff3dc');C(c,6.5,11.5,.9,'#1d1027');C(c,9.5,11.5,.9,'#1d1027');
   c.fillStyle=lg(c,0,9,['#6ff0c8','#21b08a']);c.beginPath();c.ellipse(8,8.5,8,7.5,0,Math.PI,0);c.fill();C(c,4,4.5,1.8,'#effff8');C(c,10,2.6,2.2,'#effff8');C(c,13.5,6,1.5,'#effff8');},
 oneup(c){RR(c,4,8,8,7.5,3,'#fff3dc');C(c,6.5,11.5,.9,'#1d1027');C(c,9.5,11.5,.9,'#1d1027');
   c.fillStyle=lg(c,0,9,['#ffb8d8','#ff4f8f']);c.beginPath();c.ellipse(8,8.5,8,7.5,0,Math.PI,0);c.fill();
   c.fillStyle='#fff';c.beginPath();c.moveTo(8,7);c.bezierCurveTo(5,4.5,5.5,1.5,8,3.4);c.bezierCurveTo(10.5,1.5,11,4.5,8,7);c.fill();},
 flower(c){LN(c,8,16,8,8,'#2f9a4f',1.6);E(c,5,13,3,1.4,'#3fb35f',-.5);E(c,11,13,3,1.4,'#3fb35f',.5);
   for(let k=0;k<6;k++){const a=k/6*Math.PI*2;E(c,8+Math.cos(a)*4,6+Math.sin(a)*4,2.6,2.6,k%2?'#57d6ff':'#9fe8ff');}
   c.fillStyle=rg(c,7,5,.5,4,['#ffffff','#c8f4ff']);C(c,8,6,3.2);C(c,7,5,.9,'#fff');C(c,7,6.4,.6,'#1d1027');C(c,9.2,6.4,.6,'#1d1027');},
 star(c){c.fillStyle=lg(c,0,16,['#fff6b0','#ffd23f','#f0a010']);c.beginPath();for(let k=0;k<10;k++){const r=k%2?3.8:8,a=-Math.PI/2+k*Math.PI/5;c.lineTo(8+Math.cos(a)*r,8.5+Math.sin(a)*r);}c.closePath();c.fill();
   E(c,6.5,8,.8,1.3,'#5a3200');E(c,9.5,8,.8,1.3,'#5a3200');E(c,5.5,5.5,1,1.6,'rgba(255,255,255,.7)',-.6);},
 spring0(c){RR(c,1,12,14,4,1,'#6a6a7a');c.strokeStyle='#c0c8d8';c.lineWidth=1.6;c.beginPath();c.moveTo(4,12);for(let k=0;k<4;k++){c.lineTo(12,10.5-k*2.4);c.lineTo(4,9.3-k*2.4);}c.stroke();RR(c,0,0,16,3.4,1.5,'#e8344a');RR(c,1,.4,14,1,.5,'#ff8a9a');},
 spring1(c){RR(c,1,12,14,4,1,'#6a6a7a');c.strokeStyle='#c0c8d8';c.lineWidth=1.6;c.beginPath();c.moveTo(4,12);for(let k=0;k<3;k++){c.lineTo(12,11-k*1.2);c.lineTo(4,10.4-k*1.2);}c.stroke();RR(c,0,6,16,3.4,1.5,'#e8344a');},
 cp0(c){RR(c,3,0,1.6,24,.8,'#c0c8d8');PG(c,[4.6,1,14,4,4.6,7],'#8a93ab');C(c,3.8,0,1.6,'#ffd166');RR(c,0,23,8,2,1,'#6a6a7a');},
 cp1(c){RR(c,3,0,1.6,24,.8,'#c0c8d8');PG(c,[4.6,1,15,4,4.6,8],'#ff5f95');C(c,8,4.3,1.6,'#fff');C(c,3.8,0,1.6,'#ffd166');RR(c,0,23,8,2,1,'#6a6a7a');},
};
function shardArt(c,col){c.fillStyle=col;PG(c,[6,0,12,5,9,14,3,14,0,5]);c.fillStyle='rgba(255,255,255,.65)';PG(c,[6,1,3,5,5,12,6,5]);c.fillStyle='rgba(0,0,0,.18)';PG(c,[6,5,12,5,9,14]);}
function crusherArt(c,th){const H=th.hard;c.fillStyle=lg(c,0,24,[H[1],H[0],H[2]]);RR(c,0,0,24,22,3);
  c.fillStyle=H[2];for(let k=0;k<4;k++)PG(c,[1+k*6,22,4+k*6,26,7+k*6,22]);
  c.fillStyle='rgba(255,255,255,.35)';RR(c,2,2,20,2,1);
  E(c,7,10,3,3.2,'#fff');E(c,17,10,3,3.2,'#fff');C(c,7.8,10.6,1.4,'#1d1027');C(c,16.2,10.6,1.4,'#1d1027');
  LN(c,3,5.5,10,8,'#2a1230',1.4);LN(c,21,5.5,14,8,'#2a1230',1.4);RR(c,8,15,8,3,1,'#2a1230');for(let k=0;k<3;k++){c.fillStyle='#fff';c.fillRect(9+k*2.4,15,1.4,1.3);}}
function platArt(c,th,w){const p=th.plat;c.fillStyle=lg(c,0,7,[p[2],p[0],p[1]]);RR(c,0,0,w,7,2.5);c.fillStyle='rgba(0,0,0,.22)';for(let x=8;x<w;x+=12)c.fillRect(x,1,1,5);
  C(c,3,3.5,.9,'#ffe9a8');C(c,w-3,3.5,.9,'#ffe9a8');}
function fallArt(c,th){platArt(c,th,32);LN(c,10,0,13,4,'rgba(0,0,0,.4)',.7);LN(c,13,4,11,7,'rgba(0,0,0,.4)',.7);LN(c,22,0,20,4,'rgba(0,0,0,.4)',.7);}
const SPR={};
function spr(key,w,h,fn,ow=1){return SPR[key]||(SPR[key]=makeSprite(w,h,fn,ow));}

/* ================= Deko (Hintergrund & Karte) ================= */
function fs(c,col,lw=.8){c.fillStyle=col;c.fill();c.lineWidth=lw;c.strokeStyle='rgba(30,12,40,.75)';c.stroke();}
function tri(c,x,y,w,h){c.beginPath();c.moveTo(x-w/2,y+h);c.lineTo(x,y);c.lineTo(x+w/2,y+h);c.closePath();}
function rrp(c,x,y,w,h,r){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);}
function ep(c,x,y,rx,ry){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);}
const DECO={
 pine(c,x,y,s,i){rrp(c,x-2*s,y-8*s,4*s,8*s,1);fs(c,'#5a3a24');for(let k=0;k<3;k++){tri(c,x,y-(14+k*11)*s-6*s,(26-k*6)*s,18*s);fs(c,k%2?'#1f6a4e':'#1a5a42');tri(c,x,y-(14+k*11)*s-6*s,(13-k*3)*s,8*s);c.fillStyle='#f2f8ff';c.fill();}},
 xtree(c,x,y,s,i){rrp(c,x-3*s,y-8*s,6*s,8*s,1);fs(c,'#6a4428');for(let k=0;k<4;k++){tri(c,x,y-(12+k*10)*s-6*s,(34-k*7)*s,18*s);fs(c,'#1f7a50');}
   const cols=['#ff4d6d','#ffd166','#7fe7ff','#9dff8a','#ff9a3d'];for(let j=0;j<12;j++){const a=hs(i*9+j);C(c,x+(a-.5)*(26-j*1.6)*s,y-(10+j*3.6)*s,1.6*s,cols[j%5]);}
   c.fillStyle='#ffd166';c.beginPath();for(let k=0;k<10;k++){const r=(k%2?2.2:5)*s,a=-Math.PI/2+k*Math.PI/5;c.lineTo(x+Math.cos(a)*r,y-58*s+Math.sin(a)*r);}c.closePath();fs(c,'#ffd166');},
 house(c,x,y,s,i){rrp(c,x-20*s,y-26*s,40*s,26*s,1);fs(c,i%2?'#8a4a3a':'#6b4a7a');rrp(c,x+8*s,y-46*s,6*s,14*s,1);fs(c,'#5a3028');
   c.beginPath();c.moveTo(x-25*s,y-24*s);c.lineTo(x,y-46*s);c.lineTo(x+25*s,y-24*s);c.closePath();fs(c,'#f4f8ff');
   for(const dx of [-13,5]){rrp(c,x+dx*s,y-19*s,8*s,8*s,1);fs(c,'#ffd166');c.fillStyle='rgba(255,200,80,.25)';C(c,x+(dx+4)*s,y-15*s,9*s);}
   rrp(c,x-3*s,y-13*s,7*s,13*s,1);fs(c,'#4a2418');for(let k=0;k<8;k++)C(c,x+(-22+k*6.3)*s,y-25*s+((k%2)*2)*s,1.3*s,['#ff4d6d','#ffd166','#7fe7ff','#9dff8a'][k%4]);},
 gingerhouse(c,x,y,s,i){rrp(c,x-18*s,y-24*s,36*s,24*s,2);fs(c,'#b8723a');c.beginPath();c.moveTo(x-23*s,y-22*s);c.lineTo(x,y-42*s);c.lineTo(x+23*s,y-22*s);c.closePath();fs(c,'#fff4f8');
   for(let k=0;k<5;k++)C(c,x+(-14+k*7)*s,y-22*s,2.4*s,['#ff4d6d','#3aa655','#ffd166'][k%3]);rrp(c,x-4*s,y-14*s,8*s,14*s,4*s);fs(c,'#e8344a');rrp(c,x-14*s,y-16*s,7*s,7*s,1);fs(c,'#ffe08a');rrp(c,x+7*s,y-16*s,7*s,7*s,1);fs(c,'#ffe08a');},
 lamp(c,x,y,s){rrp(c,x-1.2*s,y-30*s,2.4*s,30*s,1);fs(c,'#2b2b3a');c.fillStyle='rgba(255,220,120,.22)';C(c,x,y-31*s,14*s);rrp(c,x-4*s,y-36*s,8*s,7*s,2);fs(c,'#ffe08a');},
 snowman(c,x,y,s){ep(c,x,y-8*s,9*s,8*s);fs(c,'#fff');ep(c,x,y-21*s,6.5*s,6*s);fs(c,'#fff');rrp(c,x-5*s,y-31*s,10*s,4*s,1);fs(c,'#2a2836');rrp(c,x-3.5*s,y-37*s,7*s,7*s,1);fs(c,'#2a2836');
   C(c,x+2*s,y-22*s,1*s,'#111');C(c,x-2*s,y-22*s,1*s,'#111');c.beginPath();c.moveTo(x,y-20*s);c.lineTo(x+7*s,y-19*s);c.lineTo(x,y-18*s);fs(c,'#ff8a2b',.5);},
 cane(c,x,y,s){c.lineCap='round';c.lineWidth=7*s;c.strokeStyle='rgba(30,12,40,.75)';c.beginPath();c.moveTo(x,y);c.lineTo(x,y-30*s);c.arc(x+7*s,y-30*s,7*s,Math.PI,0);c.stroke();
   c.lineWidth=5.4*s;c.strokeStyle='#fff';c.stroke();c.strokeStyle='#e8344a';c.setLineDash([4*s,4*s]);c.stroke();c.setLineDash([]);},
 lolli(c,x,y,s,i){rrp(c,x-1.2*s,y-22*s,2.4*s,22*s,1);fs(c,'#f2e6d0');ep(c,x,y-29*s,10*s,10*s);fs(c,['#ff6fa5','#8ae1ff','#ffd166'][i%3]);c.strokeStyle='#fff';c.lineWidth=2*s;c.beginPath();
   for(let a=0;a<12;a+=.3){const r=a*.75*s;const px=x+Math.cos(a)*r,py=y-29*s+Math.sin(a)*r;a?c.lineTo(px,py):c.moveTo(px,py);}c.stroke();},
 gift(c,x,y,s,i){const col=['#d94a4a','#3b8de0','#35a35a','#e0a83b','#a05ad9'][i%5];rrp(c,x-11*s,y-16*s,22*s,16*s,1.5);fs(c,col);c.fillStyle='#ffe9a8';c.fillRect(x-1.6*s,y-16*s,3.2*s,16*s);
   rrp(c,x-12*s,y-19*s,24*s,4*s,1.5);fs(c,col);c.fillStyle='#ffe9a8';c.fillRect(x-1.6*s,y-19*s,3.2*s,4*s);ep(c,x-3.5*s,y-21*s,3.5*s,2.5*s);fs(c,'#ffe9a8');ep(c,x+3.5*s,y-21*s,3.5*s,2.5*s);fs(c,'#ffe9a8');},
 crystal(c,x,y,s,i){const cl=i%2?'#8ae9ff':'#b9a6ff';for(const [dx,h,w] of [[0,32,12],[9,22,9],[-9,18,8]]){c.beginPath();c.moveTo(x+dx*s-w/2*s,y);c.lineTo(x+dx*s-w/2*s,y-h*.7*s);c.lineTo(x+dx*s,y-h*s);c.lineTo(x+dx*s+w/2*s,y-h*.7*s);c.lineTo(x+dx*s+w/2*s,y);c.closePath();fs(c,cl);}
   c.fillStyle='rgba(255,255,255,.55)';c.fillRect(x-3*s,y-24*s,2*s,20*s);c.fillStyle='rgba(140,230,255,.15)';C(c,x,y-16*s,22*s);},
 icicle(c,x,y,s){c.beginPath();c.moveTo(x-8*s,y);c.lineTo(x-2*s,y-26*s);c.lineTo(x+1*s,y-14*s);c.lineTo(x+4*s,y-34*s);c.lineTo(x+9*s,y);c.closePath();fs(c,'#bfeeff');},
 gear(c,x,y,s,i){const r=15*s,cy=y-24*s;c.save();c.translate(x,cy);c.rotate(i*.4);c.fillStyle='#b89040';for(let k=0;k<10;k++){c.rotate(Math.PI/5);rrp(c,-3*s,-r-4*s,6*s,7*s,1);fs(c,'#b89040',.6);}
   ep(c,0,0,r,r);fs(c,'#c9a24a');ep(c,0,0,r*.45,r*.45);fs(c,'#6a5530');c.restore();},
 clock(c,x,y,s){rrp(c,x-12*s,y-50*s,24*s,50*s,2);fs(c,'#4a3a7a');tri(c,x,y-66*s,30*s,16*s);fs(c,'#2e2560');ep(c,x,y-36*s,9*s,9*s);fs(c,'#f2e2b0');
   LN(c,x,y-36*s,x,y-42*s,'#2a1a0a',1.4*s);LN(c,x,y-36*s,x+4*s,y-34*s,'#2a1a0a',1.4*s);},
 cherry(c,x,y,s,i){rrp(c,x-2.5*s,y-26*s,5*s,26*s,2);fs(c,'#5b3a2a');for(const [dx,dy,r] of [[0,-36,14],[-12,-28,10],[12,-28,10],[0,-48,10],[-8,-42,8],[9,-42,8]]){ep(c,x+dx*s,y+dy*s,r*s,r*s);fs(c,'#ffb7d0',.5);}
   for(let k=0;k<7;k++)C(c,x+(hs(i+k)-.5)*30*s,y-(26+hs(i*3+k)*26)*s,1.6*s,'#ff8fb5');},
 torii(c,x,y,s){rrp(c,x-16*s,y-36*s,4.5*s,36*s,1);fs(c,'#d9362f');rrp(c,x+11.5*s,y-36*s,4.5*s,36*s,1);fs(c,'#d9362f');
   c.beginPath();c.moveTo(x-24*s,y-42*s);c.quadraticCurveTo(x,y-38*s,x+24*s,y-42*s);c.lineTo(x+22*s,y-37*s);c.lineTo(x-22*s,y-37*s);c.closePath();fs(c,'#2a1a1a');rrp(c,x-18*s,y-31*s,36*s,3.5*s,1);fs(c,'#d9362f');},
 lantern(c,x,y,s){rrp(c,x-2*s,y-14*s,4*s,14*s,1);fs(c,'#8a8a8a');rrp(c,x-6*s,y-26*s,12*s,12*s,2);fs(c,'#b0b0b0');c.fillStyle='rgba(255,210,120,.35)';C(c,x,y-20*s,10*s);rrp(c,x-3.5*s,y-23*s,7*s,6*s,1);fs(c,'#ffd166');tri(c,x,y-34*s,16*s,8*s);fs(c,'#7a7a7a');},
 bamboo(c,x,y,s,i){for(let b=0;b<2;b++){const bx=x+b*7*s;rrp(c,bx-2.5*s,y-(70-b*12)*s,5*s,(70-b*12)*s,2);fs(c,b?'#5aaa50':'#4f9d4a');for(let k=1;k<5;k++){c.fillStyle='#3a7d37';c.fillRect(bx-2.5*s,y-k*14*s,5*s,1.4*s);}}
   for(let k=0;k<3;k++){ep(c,x+(6+k*3)*s,y-(48-k*12)*s,8*s,2*s);fs(c,'#6fc063',.5);}},
 rock(c,x,y,s){c.beginPath();c.moveTo(x-15*s,y);c.quadraticCurveTo(x-14*s,y-12*s,x-3*s,y-13*s);c.quadraticCurveTo(x+12*s,y-13*s,x+15*s,y);c.closePath();fs(c,'#8a8f9c');ep(c,x-4*s,y-9*s,6*s,2.5*s);c.fillStyle='#b0b6c4';c.fill();},
 palm(c,x,y,s,i){c.lineCap='round';c.strokeStyle='rgba(30,12,40,.75)';c.lineWidth=6.5*s;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+10*s,y-28*s,x+4*s,y-50*s);c.stroke();c.strokeStyle='#9a6a3a';c.lineWidth=5*s;c.stroke();
   for(let k=0;k<6;k++){const a=-2.9+k*.58;c.beginPath();c.moveTo(x+4*s,y-50*s);c.quadraticCurveTo(x+4*s+Math.cos(a)*16*s,y-56*s+Math.sin(a)*12*s,x+4*s+Math.cos(a)*26*s,y-44*s+Math.sin(a)*10*s);
     c.quadraticCurveTo(x+4*s+Math.cos(a)*14*s,y-50*s+Math.sin(a)*8*s,x+4*s,y-50*s);fs(c,k%2?'#2c9a4b':'#37b05a',.6);}
   C(c,x+2*s,y-48*s,2.4*s,'#7a4a1a');C(c,x+6*s,y-47*s,2.4*s,'#7a4a1a');},
 umbrella(c,x,y,s,i){rrp(c,x-1*s,y-30*s,2*s,30*s,1);fs(c,'#e8e0d0');c.beginPath();c.moveTo(x-17*s,y-28*s);c.quadraticCurveTo(x,y-46*s,x+17*s,y-28*s);c.closePath();fs(c,i%2?'#ff5d73':'#3b8de0');
   c.beginPath();c.moveTo(x-6*s,y-29*s);c.quadraticCurveTo(x,y-46*s,x+6*s,y-29*s);c.closePath();c.fillStyle='#fff';c.fill();},
 shell(c,x,y,s){c.beginPath();c.moveTo(x-8*s,y);c.lineTo(x,y-12*s);c.lineTo(x+8*s,y);c.closePath();fs(c,'#ffc4b0');for(let k=-1;k<=1;k++)LN(c,x,y-11*s,x+k*6*s,y,'#e0907a',.8);},
 barrel(c,x,y,s){rrp(c,x-9*s,y-20*s,18*s,20*s,4*s);fs(c,'#8a5a32');c.fillStyle='#4a4a5a';c.fillRect(x-9*s,y-16*s,18*s,2*s);c.fillRect(x-9*s,y-6*s,18*s,2*s);},
 fern(c,x,y,s){for(let k=0;k<6;k++){const a=-2.9+k*.55;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*14*s,y+Math.sin(a)*20*s,x+Math.cos(a)*28*s,y+Math.sin(a)*14*s);c.quadraticCurveTo(x+Math.cos(a)*12*s,y+Math.sin(a)*12*s,x,y);fs(c,k%2?'#2e9a55':'#3fb066',.5);}},
 tiki(c,x,y,s){rrp(c,x-7*s,y-32*s,14*s,32*s,3);fs(c,'#9a6a32');C(c,x-3*s,y-24*s,2.6*s,'#f2e2b8');C(c,x+3*s,y-24*s,2.6*s,'#f2e2b8');rrp(c,x-4*s,y-16*s,8*s,4*s,1);fs(c,'#3a2210');tri(c,x,y-42*s,16*s,10*s);fs(c,'#3aa655');},
 otree(c,x,y,s,i){rrp(c,x-3*s,y-30*s,6*s,30*s,2);fs(c,'#5a3a24');const cl=['#e2761b','#d9482f','#f0b323'];for(const [dx,dy,r,k] of [[0,-40,15,0],[-11,-31,11,1],[11,-31,11,2],[2,-52,10,1]]){ep(c,x+dx*s,y+dy*s,r*s,r*s);fs(c,cl[(k+i)%3],.5);}},
 mush(c,x,y,s,i){rrp(c,x-4*s,y-16*s,8*s,16*s,3);fs(c,'#f3e6d0');c.beginPath();c.ellipse(x,y-15*s,15*s,11*s,0,Math.PI,0);c.closePath();fs(c,i%2?'#d9482f':'#c9772b');C(c,x-6*s,y-20*s,2.4*s,'#fff');C(c,x+5*s,y-22*s,2.8*s,'#fff');C(c,x+10*s,y-17*s,1.6*s,'#fff');},
 pumpkin(c,x,y,s){for(const dx of [-5,5,0]){ep(c,x+dx*s,y-9*s,(dx?7:8)*s,9*s);fs(c,dx?'#e07a10':'#f08a1c');}rrp(c,x-1.5*s,y-21*s,3*s,4*s,1);fs(c,'#3a6b2a');
   c.fillStyle='#ffd23f';PG(c,[x-6*s,y-12*s,x-3*s,y-15*s,x-1*s,y-12*s]);PG(c,[x+1*s,y-12*s,x+3*s,y-15*s,x+6*s,y-12*s]);PG(c,[x-5*s,y-6*s,x+5*s,y-6*s,x,y-3*s]);},
 tomb(c,x,y,s){c.beginPath();c.moveTo(x-10*s,y);c.lineTo(x-10*s,y-18*s);c.arc(x,y-18*s,10*s,Math.PI,0);c.lineTo(x+10*s,y);c.closePath();fs(c,'#8d8aa8');c.fillStyle='#5d5a7a';c.fillRect(x-1.2*s,y-22*s,2.4*s,11*s);c.fillRect(x-4.5*s,y-19*s,9*s,2.4*s);},
 deadtree(c,x,y,s){c.lineCap='round';for(const [w,col] of [[5.5,'rgba(30,12,40,.8)'],[3.8,'#3a2a4a']]){c.strokeStyle=col;c.lineWidth=w*s;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-34*s);c.moveTo(x,y-20*s);c.lineTo(x-14*s,y-36*s);c.moveTo(x,y-26*s);c.lineTo(x+13*s,y-42*s);c.moveTo(x-7*s,y-28*s);c.lineTo(x-4*s,y-40*s);c.stroke();}},
};
/* Zielgebäude */
function castleArt(c,kind){
  const s=1;switch(kind){
  case 'cabin':DECO.house(c,32,56,1.3,1);break;
  case 'gingerhouse':DECO.gingerhouse(c,32,56,1.4,0);break;
  case 'igloo':c.beginPath();c.ellipse(32,56,28,26,0,Math.PI,0);c.closePath();fs(c,'#eaf8ff');for(let k=1;k<4;k++)LN(c,32-Math.sqrt(28*28-(k*7)**2),56-k*7*0.93,32+Math.sqrt(28*28-(k*7)**2),56-k*7*.93,'#b8dcef',.8);rrp(c,24,40,16,16,8);fs(c,'#3a5a7a');break;
  case 'pagoda':for(let k=0;k<3;k++){rrp(c,16+k*4,56-(k+1)*16+4,32-k*8,12,1);fs(c,'#d9362f');c.beginPath();c.moveTo(8+k*4,56-(k+1)*16+5);c.quadraticCurveTo(32,56-(k+1)*16-6,56-k*4,56-(k+1)*16+5);c.closePath();fs(c,'#2a1a1a');}rrp(c,28,46,8,10,1);fs(c,'#ffd166');break;
  case 'hut':rrp(c,10,30,44,26,1);fs(c,'#c99a5a');c.beginPath();c.moveTo(2,32);c.lineTo(32,8);c.lineTo(62,32);c.closePath();fs(c,'#e8c06a');for(let k=0;k<6;k++)LN(c,6+k*10,32,10+k*8,24,'#b8903a',.8);rrp(c,27,40,10,16,1);fs(c,'#5a3a1f');break;
  default:rrp(c,8,20,48,36,1);fs(c,'#8a7a9a');for(const x0 of [4,46]){rrp(c,x0,10,14,46,1);fs(c,'#7a6a8a');for(let k=0;k<3;k++){rrp(c,x0+k*5,6,4,5,.5);fs(c,'#7a6a8a');}}
    for(let k=0;k<5;k++){rrp(c,10+k*9,15,6,6,.5);fs(c,'#8a7a9a');}rrp(c,25,36,14,20,7);fs(c,'#2a1a3a');rrp(c,9,22,4,7,2);fs(c,'#ffd166');rrp(c,51,22,4,7,2);fs(c,'#ffd166');}
}

/* ================= Kacheln ================= */
function tileCanvas(fn){return makeSprite(16,16,fn,0,OUT,RES);}
function roundPath(c,x0,y0,x1,y1,r){const [tl,tr,br,bl]=r;c.beginPath();c.moveTo(x0+tl,y0);c.lineTo(x1-tr,y0);tr?c.quadraticCurveTo(x1,y0,x1,y0+tr):0;c.lineTo(x1,y1-br);br?c.quadraticCurveTo(x1,y1,x1-br,y1):0;
  c.lineTo(x0+bl,y1);bl?c.quadraticCurveTo(x0,y1,x0,y1-bl):0;c.lineTo(x0,y0+tl);tl?c.quadraticCurveTo(x0,y0,x0+tl,y0):0;c.closePath();}
function groundArt(c,th,mask,v){
  const G=th.gc,up=mask&1,rt=mask&2,dn=mask&4,lf=mask&8,rnd=seeded(mask*7+v*131+3),st=th.gs;
  const rTL=(!up&&!lf)?5:0,rTR=(!up&&!rt)?5:0,rBR=(!dn&&!rt)?4:0,rBL=(!dn&&!lf)?4:0;
  roundPath(c,lf?0:-1,up?0:-1,rt?16:17,dn?16:17,[rTL&&rTL+1,rTR&&rTR+1,rBR&&rBR+1,rBL&&rBL+1]);c.fillStyle=G.line;c.fill();
  roundPath(c,0,0,16,16,[rTL,rTR,rBR,rBL]);c.fillStyle=G.body;c.fill();c.save();c.clip();
  if(!dn){c.fillStyle=G.bodyD;c.fillRect(0,11,16,5);}
  if(!rt){c.fillStyle='rgba(0,0,0,.12)';c.fillRect(13.5,0,2.5,16);}
  if(!lf){c.fillStyle='rgba(255,255,255,.08)';c.fillRect(0,0,2,16);}
  const n=3+(rnd()*3|0);
  if(st==='stone'||st==='brass'||st==='wood'){
    if(st==='stone'){c.fillStyle=G.line;c.globalAlpha=.45;c.fillRect(0,7.5,16,1);c.fillRect(0,15.5,16,1);c.fillRect(v%2?4:11,0,1,7.5);c.fillRect(v%2?12:6,8,1,7.5);c.globalAlpha=1;c.fillStyle=G.spot;c.fillRect(1,1,5,1);c.fillRect(8,9,4,1);}
    else if(st==='brass'){c.strokeStyle=G.line;c.globalAlpha=.6;c.lineWidth=.8;c.strokeRect(1,1,14,14);c.globalAlpha=1;for(const [x,y] of [[3,3],[13,3],[3,13],[13,13]])C(c,x,y,.9,G.spot);}
    else{c.fillStyle=G.spot;c.globalAlpha=.7;c.fillRect(0,5,16,.9);c.fillRect(0,10.5,16,.9);c.fillRect(v*4%16,0,.9,5);c.fillRect((v*4+8)%16,5.5,.9,5);c.fillRect((v*5+3)%16,11,.9,5);c.globalAlpha=1;}
  }else for(let k=0;k<n;k++){const x=rnd()*14+1,y=(up?2:7)+rnd()*(up?12:8),r=.7+rnd()*1.4;
    if(st==='ice'){c.strokeStyle=G.spot;c.globalAlpha=.6;c.lineWidth=.8;c.beginPath();c.moveTo(x,y);c.lineTo(x+3,y-3);c.stroke();c.globalAlpha=1;}
    else if(st==='icing'){C(c,x,y,r*.8,G.spot);}
    else if(st==='sand'){C(c,x,y,r*.5,G.spot);}
    else{E(c,x,y,r*1.3,r,G.spot);E(c,x-.3,y-.4,r*.6,r*.4,'rgba(255,255,255,.25)');}}
  c.restore();
  if(!up){ // Deckschicht
    const x0=lf?0:-1.2,x1=rt?16:17.2;
    if(st==='snow'||st==='icing'){c.fillStyle=G.capD;c.beginPath();c.moveTo(x0,-1);c.lineTo(x1,-1);c.lineTo(x1,5);
      for(let x=x1;x>x0;x-=4){const d=rnd()<.35?2.5+rnd()*2:0;c.quadraticCurveTo(x-1,6+d,x-2,5.5+d*.6);c.quadraticCurveTo(x-3,5,x-4,5);}c.closePath();c.fill();
      c.fillStyle=G.cap;c.beginPath();c.moveTo(x0,4.6);for(let x=x0;x<x1;x+=4)c.quadraticCurveTo(x+2,-2.4,x+4,0.5);c.lineTo(x1,4.6);c.closePath();c.fill();c.fillRect(x0,.4,x1-x0,3.8);
      if(st==='icing')for(let k=0;k<3;k++)c.fillStyle=['#ff4d6d','#3aa655','#7fe7ff','#ffd166'][(v+k)%4],c.fillRect(2+rnd()*12,1+rnd()*2,1.6,.8);
      else{c.fillStyle='#fff';c.fillRect(2+rnd()*10,.5,1,1);}}
    else if(st==='grass'||st==='jungle'||st==='leaves'){
      c.fillStyle=G.capD;c.fillRect(x0,0,x1-x0,5.2);c.fillStyle=G.cap;c.fillRect(x0,-.5,x1-x0,4);
      for(let x=x0+.5;x<x1;x+=2.2){const h=1+rnd()*2;PG(c,[x,0,x+1,-h,x+2,0],st==='leaves'?['#e0882b','#b5461c','#f0b323'][(rnd()*3)|0]:G.cap);}
      if(st==='jungle')for(let k=0;k<2;k++)E(c,2+rnd()*12,5.5,1.4,2.2,G.capD);
      c.fillStyle='rgba(255,255,255,.25)';c.fillRect(x0,0,x1-x0,1);
      if(th.petals&&rnd()<.6)C(c,2+rnd()*12,1.5,.9,'#ffb7d0');}
    else if(st==='ice'){c.fillStyle=G.cap;c.fillRect(x0,-.5,x1-x0,3);c.fillStyle='rgba(255,255,255,.7)';c.fillRect(x0+1,0,(x1-x0)*.5,.8);
      if(rnd()<.5)PG(c,[4+rnd()*8,2,6+rnd()*8,6,8+rnd()*8,2],G.capD);}
    else if(st==='wood'){c.fillStyle=G.capD;c.fillRect(x0,0,x1-x0,4.5);c.fillStyle=G.cap;c.fillRect(x0,-.3,x1-x0,3.6);c.fillStyle='#ffd166';c.fillRect(x0,3.3,x1-x0,.8);}
    else if(st==='sand'){c.fillStyle=G.cap;c.beginPath();c.moveTo(x0,3.5);for(let x=x0;x<x1;x+=4)c.quadraticCurveTo(x+2,-1.4,x+4,0);c.lineTo(x1,3.5);c.closePath();c.fill();c.fillRect(x0,0,x1-x0,3);}
    else if(st==='stone'){c.fillStyle=G.capD;c.fillRect(x0,0,x1-x0,3.5);c.fillStyle=G.cap;c.fillRect(x0,-.3,x1-x0,2.5);if(rnd()<.4)E(c,4+rnd()*8,2.6,2,1.3,'#5a8a5a');}
    else if(st==='brass'){c.fillStyle=G.capD;c.fillRect(x0,0,x1-x0,3.6);c.fillStyle=G.cap;c.fillRect(x0,-.3,x1-x0,2.6);for(let x=2;x<16;x+=5)C(c,x,1.6,.6,'#fff2c0');}
  }
}
function brickArt(c,th,coinbrick){const B=th.brick;RR(c,-.5,-.5,17,17,1,B[1]);
  for(let r=0;r<2;r++)for(let k=-1;k<2;k++){const x=k*8+(r?4:0)+.6,y=r*8+.6,w=7,h=7;if(x+w<0||x>16)continue;RR(c,x,y,w,h,1,B[0]);c.fillStyle=B[2];c.fillRect(x+.5,y+.3,w-1,1);c.fillStyle='rgba(0,0,0,.18)';c.fillRect(x+.5,y+h-1.2,w-1,1);}
  if(coinbrick){c.fillStyle='rgba(255,220,100,.3)';C(c,8,8,3);}}
function qArt(c,f,used){
  if(used){RR(c,0,0,16,16,2,'#6a4a2a');RR(c,1,1,14,14,1.5,'#a8774a');c.fillStyle='#c8976a';c.fillRect(1.5,1.2,13,1.2);for(const [x,y] of [[3,3],[13,3],[3,13],[13,13]])C(c,x,y,.9,'#6a4a2a');return;}
  RR(c,0,0,16,16,2,'#7a4200');c.fillStyle=lg(c,0,16,['#ffe06a','#ffbf2a','#f09a10']);RR(c,1,1,14,14,1.5);c.fillStyle='#fff3b0';c.fillRect(1.5,1.2,13,1.3);c.fillStyle='rgba(120,60,0,.35)';c.fillRect(1.5,13.4,13,1.2);
  for(const [x,y] of [[3,3],[13,3],[3,13],[13,13]])C(c,x,y,.85,'#b8700a');
  c.save();c.beginPath();c.rect(1,1,14,14);c.clip();c.fillStyle='rgba(255,255,255,.45)';const sx=-8+f*9;PG(c,[sx,16,sx+4,16,sx+12,0,sx+8,0]);c.restore();
  c.lineCap='round';for(const [col,o] of [['#a0560a',.7],['#fff8e0',0]]){c.strokeStyle=col;c.lineWidth=2.1;c.beginPath();c.arc(8+o,6.2+o,2.8,Math.PI*1.05,Math.PI*2.35);c.lineTo(8+o,10+o);c.stroke();C(c,8+o,12.6+o,1.2,col);}}
function hardArt(c,th){const H=th.hard;RR(c,0,0,16,16,1.5,H[2]);c.fillStyle=H[0];RR(c,1,1,14,14,1);PG(c,[1,1,15,1,13,3,3,3],H[1]);PG(c,[1,1,3,3,3,13,1,15],H[1]);
  PG(c,[15,15,1,15,3,13,13,13],'rgba(0,0,0,.25)');PG(c,[15,1,15,15,13,13,13,3],'rgba(0,0,0,.18)');}
function spikeArt(c){RR(c,0,12,16,4,1,'#5a5a6a');for(let k=0;k<3;k++){const x=k*5.33;c.fillStyle=lg(c,2,12,['#ffffff','#a8b0c4','#6a7088']);PG(c,[x+.3,12.5,x+2.66,2,x+5,12.5]);c.fillStyle='rgba(0,0,0,.2)';PG(c,[x+2.66,2,x+5,12.5,x+2.66,12.5]);}}
function oneArt(c,th,l,r){const p=th.plat;c.fillStyle=lg(c,0,6,[p[2],p[0],p[1]]);roundPath(c,l?0:.5,0,r?16:15.5,6,[l?0:2.5,r?0:2.5,r?0:2.5,l?0:2.5]);c.fill();
  c.strokeStyle='rgba(30,12,40,.8)';c.lineWidth=.8;c.stroke();c.fillStyle='rgba(0,0,0,.18)';c.fillRect(8,.8,.8,4.5);if(!l)C(c,3,3,.8,'#ffe9a8');if(!r)C(c,13,3,.8,'#ffe9a8');}
const TILESET={th:null,cache:{}};
function tileSpr(th,key,fn){if(TILESET.th!==th){TILESET.th=th;TILESET.cache={};}return TILESET.cache[key]||(TILESET.cache[key]=tileCanvas(fn));}

/* ================= Hintergründe ================= */
const BW=768,BH=300,BL=230,BGR=2;
function bgLayer(fn){const c=mkC(BW*BGR,BH*BGR),x=c.getContext('2d');x.setTransform(BGR,0,0,BGR,0,0);x.lineJoin='round';fn(x);return c;}
function periodic(x,parts){let y=0;for(const [a,k,p] of parts)y+=a*Math.sin(2*Math.PI*k*x/BW+p);return y;}
function ridge(c,base,parts,col){c.fillStyle=col;c.beginPath();c.moveTo(0,BH);for(let x=0;x<=BW;x+=4)c.lineTo(x,base-periodic(x,parts));c.lineTo(BW,BH);c.closePath();c.fill();}
function makeBG(th){
  const far=bgLayer(c=>{const F=th.far,k=F.k,col=F.c;
    if(k==='mountains'||k==='fuji'||k==='volcano'||k==='castle'){
      const parts=[[34,2,.5],[18,5,1.2],[9,9,2]];ridge(c,BL-70,parts,col[1]);
      const parts2=[[26,3,2.4],[14,7,.3],[6,13,1]];ridge(c,BL-40,parts2,col[0]);
      if(F.cap&&k==='mountains'){c.fillStyle=F.cap;c.globalAlpha=.85;for(let x=0;x<BW;x+=2){const y=BL-70-periodic(x,parts);const top=BL-70-62;if(y<top+20)c.fillRect(x,y,2,Math.max(0,(top+20-y)*.6));}c.globalAlpha=1;}
      if(k==='fuji'){const fx=BW*.5;c.fillStyle=col[1];c.beginPath();c.moveTo(fx-170,BL-10);c.lineTo(fx-28,BL-150);c.lineTo(fx+28,BL-150);c.lineTo(fx+170,BL-10);c.fill();
        c.fillStyle=F.cap;c.beginPath();c.moveTo(fx-48,BL-122);c.lineTo(fx-28,BL-150);c.lineTo(fx+28,BL-150);c.lineTo(fx+48,BL-122);c.lineTo(fx+30,BL-114);c.lineTo(fx+14,BL-126);c.lineTo(fx,BL-112);c.lineTo(fx-16,BL-124);c.lineTo(fx-32,BL-114);c.fill();}
      if(k==='volcano'){const fx=BW*.55;c.fillStyle=col[0];c.beginPath();c.moveTo(fx-180,BL);c.lineTo(fx-22,BL-140);c.lineTo(fx+22,BL-140);c.lineTo(fx+180,BL);c.fill();
        c.fillStyle=rg(c,fx,BL-140,2,40,['#ffcf5a','rgba(255,90,40,.6)','rgba(255,90,40,0)']);c.fillRect(fx-50,BL-190,100,100);
        c.strokeStyle='#ff7a3d';c.lineWidth=3;c.beginPath();c.moveTo(fx-8,BL-138);c.quadraticCurveTo(fx-20,BL-90,fx-40,BL-50);c.stroke();}
      if(k==='castle'){const fx=BW*.5;c.fillStyle='#1c1430';for(const [dx,w,h] of [[-60,26,90],[-20,60,70],[40,22,110],[70,18,80]]){c.fillRect(fx+dx,BL-30-h,w,h+30);tri(c,fx+dx+w/2,BL-30-h-26,w+6,26);c.fill();}
        c.fillStyle=F.cap;for(let k2=0;k2<9;k2++)c.fillRect(fx-50+hs(k2)*130,BL-60-hs(k2+9)*80,3,5);}
    }else if(k==='cave'){ridge(c,BL-20,[[30,3,.4],[14,8,1]],col[1]);c.fillStyle=col[0];for(let x=0;x<BW;x+=22){const h=30+hs(x)*70;tri(c,x+11,0,22,h);c.save();c.scale(1,-1);c.restore();c.beginPath();c.moveTo(x,0);c.lineTo(x+11,h);c.lineTo(x+22,0);c.fill();}
      for(let k2=0;k2<14;k2++){const x=hs(k2*5)*BW,y=BL-30-hs(k2*7)*60;c.fillStyle='rgba(140,233,255,.35)';C(c,x,y,8);c.fillStyle=F.cap;PG(c,[x-3,y+4,x,y-6,x+3,y+4]);}}
    else if(k==='wall'){c.fillStyle=col[0];c.fillRect(0,0,BW,BH);c.fillStyle=col[1];for(let y=0;y<BH;y+=14)c.fillRect(0,y,BW,6);
      for(let k2=0;k2<4;k2++){const x=40+k2*192;RR(c,x-4,46,80,92,4,'#3a2010');c.fillStyle=lg(c,50,134,['#152050','#3a5aa0']);c.fillRect(x,50,72,84);for(let s=0;s<14;s++)C(c,x+hs(k2*20+s)*72,50+hs(k2*31+s)*84,1,'#fff');
        c.fillStyle='#f2f8ff';c.fillRect(x,124,72,10);c.fillStyle='#3a2010';c.fillRect(x+34,50,4,84);c.fillRect(x,90,72,4);}
      c.strokeStyle='#2a6a3a';c.lineWidth=5;c.beginPath();for(let x=0;x<=BW;x+=48){c.quadraticCurveTo(x-24,34,x,22);}c.stroke();for(let x=6;x<BW;x+=12)C(c,x,26+Math.abs(Math.sin(x/48*Math.PI))*8,1.8,['#ff4d6d','#ffd166','#7fe7ff'][(x/12|0)%3]);}
    else if(k==='sea'){c.fillStyle=lg(c,BL-80,BH,[col[1],col[0]]);c.fillRect(0,BL-80,BW,BH);c.fillStyle='rgba(255,255,255,.55)';for(let k2=0;k2<40;k2++)c.fillRect(hs(k2)*BW,BL-76+hs(k2+40)*70,6+hs(k2+80)*10,1.2);
      c.fillStyle='#4a9a6a';c.beginPath();c.ellipse(BW*.3,BL-80,60,14,0,Math.PI,0);c.fill();
      if(F.ship){const sx=BW*.7,sy=BL-84;c.fillStyle='#3a2418';c.beginPath();c.moveTo(sx-30,sy);c.lineTo(sx+30,sy);c.lineTo(sx+22,sy+10);c.lineTo(sx-22,sy+10);c.fill();c.fillRect(sx-1,sy-40,2,40);c.fillStyle='#f2e8d0';PG(c,[sx+2,sy-38,sx+22,sy-10,sx+2,sy-8]);c.fillStyle='#111';c.fillRect(sx-1,sy-44,10,5);}}
    else if(k==='spires'){for(let k2=0;k2<6;k2++){const x=k2*128+40,h=80+hs(k2)*80,w=26+hs(k2+3)*20;c.fillStyle=col[k2%2];c.fillRect(x,BL-h,w,h+80);tri(c,x+w/2,BL-h-30,w+8,30);c.fill();
        for(let j=0;j<4;j++){c.fillStyle='rgba(255,210,100,.8)';c.fillRect(x+6+(j%2)*10,BL-h+14+j*18,4,6);}}}
  });
  const mid=bgLayer(c=>{const M=th.mid;
    if(M.k==='hills'||M.k==='dunes'){const parts=M.k==='dunes'?[[10,2,1],[6,5,2]]:[[16,3,1.1],[8,7,.4]];
      ridge(c,BL-12,parts,M.c);
      for(let k=0;k<20;k++){const x=(k+.5)*BW/20+(hs(k*3)-.5)*20;if(hs(k*11)<.3)continue;const y=BL-12-periodic(x,parts)+4;const s=.55+hs(k*5)*.35;
        c.globalAlpha=.9;treeSil(c,M.tree,x,y,s,M.tc,k);c.globalAlpha=1;}}
    else if(M.k==='shelves'){for(let y of [BL-110,BL-60]){c.fillStyle=M.c;c.fillRect(0,y,BW,6);for(let x=10;x<BW;x+=30+hs(x)*20){c.fillStyle=['#7a3a2a','#2a5a7a','#3a6a3a','#7a6a2a'][(x/7|0)%4];c.globalAlpha=.7;c.fillRect(x,y-14-hs(x+1)*10,14,14+hs(x+1)*10);c.globalAlpha=1;}}}
    else if(M.k==='gears'){for(let k=0;k<6;k++){const x=k*128+50,y=BL-60-hs(k)*80,r=30+hs(k+5)*30;c.save();c.translate(x,y);c.fillStyle=k%2?M.c:M.tc;c.globalAlpha=.8;for(let j=0;j<12;j++){c.rotate(Math.PI/6);c.fillRect(-5,-r-8,10,12);}C(c,0,0,r);c.fillStyle='rgba(0,0,0,.3)';C(c,0,0,r*.35);c.restore();}}
  });
  const near=bgLayer(c=>{const list=th.near;for(let k=0;k<7;k++){const x=(k+.5)*BW/7+(hs(k*13+1)-.5)*40;const kind=list[k%list.length];const s=.9+hs(k*7)*.3;DECO[kind](c,x,BL,s,k);}});
  return {far,mid,near};
}
function treeSil(c,t,x,y,s,col,k){c.fillStyle=col;
  switch(t){
   case 'pine':for(let j=0;j<3;j++){tri(c,x,y-(18+j*12)*s,(26-j*6)*s,18*s);c.fill();}c.fillStyle='rgba(255,255,255,.6)';for(let j=0;j<3;j++){tri(c,x,y-(18+j*12)*s,(12-j*3)*s,6*s);c.fill();}break;
   case 'lolli':c.fillRect(x-1,y-26*s,2,26*s);C(c,x,y-30*s,10*s);break;
   case 'crystal':PG(c,[x-6*s,y,x,y-40*s,x+6*s,y]);PG(c,[x+3*s,y,x+9*s,y-24*s,x+13*s,y]);break;
   case 'gift':c.fillRect(x-8*s,y-14*s,16*s,14*s);break;
   case 'cherry':c.fillRect(x-1.5*s,y-24*s,3*s,24*s);for(const [dx,dy,r] of [[0,-32,13],[-10,-26,9],[10,-26,9]])C(c,x+dx*s,y+dy*s,r*s);break;
   case 'bamboo':for(let j=0;j<3;j++)c.fillRect(x+j*5*s,y-(60+j*10)*s,3*s,(60+j*10)*s);break;
   case 'palm':c.strokeStyle=col;c.lineWidth=3*s;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+8*s,y-24*s,x+3*s,y-44*s);c.stroke();for(let j=0;j<5;j++){const a=-2.8+j*.6;E(c,x+3*s+Math.cos(a)*12*s,y-44*s+Math.sin(a)*6*s+4*s,12*s,3*s,col,a);}break;
   case 'otree':c.fillRect(x-2*s,y-24*s,4*s,24*s);C(c,x,y-34*s,14*s);C(c,x-9*s,y-26*s,9*s);C(c,x+9*s,y-26*s,9*s);break;
   case 'dead':c.strokeStyle=col;c.lineWidth=3*s;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-34*s);c.moveTo(x,y-20*s);c.lineTo(x-12*s,y-32*s);c.moveTo(x,y-26*s);c.lineTo(x+10*s,y-40*s);c.stroke();break;
   case 'gear':C(c,x,y-20*s,14*s);break;
  }}
