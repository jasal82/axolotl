'use strict';
/* ================= Spiellogik ================= */
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const approach=(v,t,d)=>v<t?Math.min(v+d,t):Math.max(v-d,t);
const WALK=1.45,RUN=2.65;
let L=null,P=null,parts=[];
const G={mode:'title',lives:5,coins:0,score:0,idx:0,t:0,hs:0,shake:0,card:0,paused:false,lvShards:0,iris:null,tally:null};
const cam={x:0,y:CAMDEF,look:0,ty:CAMDEF};
const IN={x:0,down:false,jump:false,jumpP:false,act:false,actP:false};

/* ---------- Levelaufbau ---------- */
function arenaChunk(){const r=[];for(let i=0;i<12;i++){const a=Array(26).fill('.');a[25]='#';r.push(a);}
  r[0][18]='X';for(const c of [5,6,7,17,18,19])r[3][c]='T';return {g:F(26),r:r.map(a=>a.join('')),arena:true};}
function buildLevel(d){
  const th=THEMES[d.th],mid=Math.floor(d.ch.length/2);
  const names=['start',...d.ch.slice(0,mid),'cp',...d.ch.slice(mid),d.boss?'arena':'goal'];
  const ps=names.map(n=>n==='arena'?arenaChunk():CH[n]);
  let cols=0;for(const p of ps)cols+=p.g.length;
  const Lv={cols,t:new Uint8Array(cols*ROWS),w:new Uint8Array(cols*ROWS),th,def:d,ents:[],coins:[],shards:[],items:[],shots:[],plats:[],
    boss:null,flag:null,cps:[],bumps:{},arena:null,minX:0,cp:null,multi:{},lavaCols:null};
  let cx=0;
  for(const p of ps){
    const W=p.g.length,wt=p.wt??GY;
    for(let i=0;i<W;i++){const ch=p.g[i],x=cx+i;if(ch==='.')continue;
      if(ch==='~'){Lv.t[(ROWS-1)*cols+x]=1;for(let y=wt;y<ROWS-1;y++)Lv.w[y*cols+x]=1;continue;}
      const h=ch==='#'?0:+ch;for(let y=GY-h;y<ROWS;y++)Lv.t[y*cols+x]=1;}
    if(p.arena)Lv.arena={x0:cx*TS,x1:(cx+W)*TS,on:false};
    const place=(row,ty,under)=>{for(let i=0;i<row.length&&i<W;i++){const ch=row[i];if(ch!=='.')placeChar(Lv,ch,cx+i,ty,under);}};
    p.r.forEach((row,ri)=>place(row,GY-1-ri,false));
    if(p.u)p.u.forEach((row,ui)=>place(row,GY+ui,true));
    cx+=W;
  }
  return Lv;
}
function placeChar(Lv,ch,tx,ty,under){
  const i=ty*Lv.cols+tx,X=tx*TS,Y=ty*TS;
  switch(ch){
    case '#':Lv.t[i]=under?1:9;break; case 'B':Lv.t[i]=2;break; case '$':Lv.t[i]=10;break; case 'q':Lv.t[i]=3;break;
    case 'm':Lv.t[i]=4;break; case 's':Lv.t[i]=5;break; case 'u':Lv.t[i]=11;break; case 'T':Lv.t[i]=8;break; case 'S':Lv.t[i]=7;break;
    case 'c':Lv.coins.push({x:X+8,y:Y+8,got:0});break;
    case 'K':Lv.shards.push({x:X+8,y:Y+8,got:0,id:Lv.shards.length});break;
    case 'e':case 'n':case 'k':case 'h':case 'f':case 'p':Lv.ents.push(mkEnemy(ch,X,Y));break;
    case 'W':Lv.plats.push({k:'crush',x:X-4,y:Y,w:24,h:24,oy:Y,st:'wait',t:0,vy:0,dx:0,dy:0});break;
    case 'J':Lv.plats.push({k:'spring',x:X,y:Y+4,w:16,h:12,t:0,dx:0,dy:0});break;
    case 'H':Lv.plats.push({k:'move',x:X,y:Y,w:48,h:7,ox:X,oy:Y,ax:7*TS,ay:0,per:300,t:0,dx:0,dy:0});break;
    case 'V':Lv.plats.push({k:'move',x:X,y:Y,w:48,h:7,ox:X,oy:Y,ax:0,ay:-6*TS,per:330,t:0,dx:0,dy:0});break;
    case 'v':Lv.plats.push({k:'fall',x:X,y:Y,w:32,h:7,ox:X,oy:Y,st:'idle',t:0,vy:0,dx:0,dy:0});break;
    case 'C':Lv.cps.push({x:X+8,y:Y+TS,on:false});break;
    case 'F':Lv.flag={x:X+8,bottom:Y+TS,top:Y+TS-10*TS,fy:0};break;
    case 'X':{const B=BOSSES[Lv.def.boss];Lv.boss={kind:Lv.def.boss,name:B.name,x:X-B.w/2,y:Y+TS-B.h,w:B.w,h:B.h,vx:0,vy:0,hp:B.hp,max:B.hp,dir:-1,t:0,inv:0,st:'idle',stT:70,active:false,dead:0,on:false};break;}
  }
}
function mkEnemy(ch,X,Y){
  const k={e:'walk',n:'snail',k:'spiky',h:'hop',f:'fly',p:'fish'}[ch];
  const e={k,x:X+2,y:Y,w:12,h:12,vx:0,vy:0,dir:-1,st:'walk',t:(X*7)%97,dead:0,on:false,ox:X+2,oy:Y,combo:0};
  if(k==='snail'){e.w=14;e.h=13;}
  if(k==='fly'){e.h=11;e.y=Y+2;e.oy=e.y;}else if(k==='fish'){e.w=14;e.h=10;e.y=Y+3;e.oy=e.y;}else e.y=Y+TS-e.h;
  return e;
}

/* ---------- Kachelphysik ---------- */
const solid=t=>t===1||t===2||t===3||t===4||t===5||t===6||t===9||t===10||t===11;
function tileAt(tx,ty){if(ty>=ROWS)return 0;if(tx<0||tx>=L.cols)return 9;if(ty<0)return 0;return L.t[ty*L.cols+tx];}
function waterAt(px,py){const tx=Math.floor(px/TS),ty=Math.floor(py/TS);if(tx<0||tx>=L.cols||ty<0||ty>=ROWS)return 0;return L.w[ty*L.cols+tx];}
function moveBody(e,corner){
  e.hx=0;e.hitT=null;
  e.x+=e.vx;
  let ty0=Math.floor(e.y/TS),ty1=Math.floor((e.y+e.h-.01)/TS);
  if(e.vx>0){const tx=Math.floor((e.x+e.w)/TS);for(let ty=ty0;ty<=ty1;ty++)if(solid(tileAt(tx,ty))){e.x=tx*TS-e.w;e.vx=0;e.hx=1;e.hitX=[tx,ty];break;}}
  else if(e.vx<0){const tx=Math.floor(e.x/TS);for(let ty=ty0;ty<=ty1;ty++)if(solid(tileAt(tx,ty))){e.x=(tx+1)*TS;e.vx=0;e.hx=-1;e.hitX=[tx,ty];break;}}
  const prevB=e.y+e.h;e.y+=e.vy;e.on=false;
  const tx0=Math.floor((e.x+.01)/TS),tx1=Math.floor((e.x+e.w-.01)/TS);
  if(e.vy>=0){const ty=Math.floor((e.y+e.h)/TS);
    for(let tx=tx0;tx<=tx1;tx++){const t=tileAt(tx,ty);if(solid(t)||(t===8&&prevB<=ty*TS+.01)){e.y=ty*TS-e.h;e.vy=0;e.on=true;break;}}}
  else{const ty=Math.floor(e.y/TS);let hits=[];
    for(let tx=tx0;tx<=tx1;tx++)if(solid(tileAt(tx,ty)))hits.push(tx);
    if(hits.length){
      if(corner&&hits.length===1){ // Eckenkorrektur
        const tx=hits[0],ol=Math.min(e.x+e.w,(tx+1)*TS)-Math.max(e.x,tx*TS);
        if(ol<=5){if(e.x+e.w/2<tx*TS+8)e.x=tx*TS-e.w-.01;else e.x=(tx+1)*TS+.01;return;}
      }
      let best=hits[0],bo=0;for(const tx of hits){const o=Math.min(e.x+e.w,(tx+1)*TS)-Math.max(e.x,tx*TS);if(o>bo){bo=o;best=tx;}}
      e.y=(ty+1)*TS;e.vy=0;e.hitT=[best,ty];}
  }
}
const ov=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;

/* ---------- Partikel & Effekte ---------- */
function pt(o){parts.push(Object.assign({vx:0,vy:0,g:0,life:30,max:30,size:2,col:'#fff',k:'dot',rot:0,vr:0,add:0},o));if(parts.length>500)parts.shift();}
function dust(x,y,n=4,dir=0){for(let i=0;i<n;i++)pt({x:x+(Math.random()-.5)*6,y:y-1,vx:(Math.random()-.5)*1.2+dir*.6,vy:-Math.random()*.7,life:22+Math.random()*10,size:3+Math.random()*2.5,col:'rgba(255,255,255,.75)',k:'puff'});}
function sparkle(x,y,col,n=8,sp=2){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=.5+Math.random()*sp;pt({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:24+Math.random()*12,size:2.2,col,k:'star',add:1,vr:.2});}}
function ring(x,y,col,r=16){pt({x,y,life:18,max:18,size:r,col,k:'ring'});}
function popup(x,y,txt,col='#fff'){pt({x,y,vy:-.7,life:55,max:55,txt,col,k:'txt'});}
function splash(x,y){for(let i=0;i<10;i++)pt({x:x+(Math.random()-.5)*10,y,vx:(Math.random()-.5)*2.2,vy:-1.5-Math.random()*2.5,g:.18,life:30,size:2,col:'rgba(220,245,255,.9)'});ring(x,y,'rgba(255,255,255,.8)',10);}
function bubbleP(x,y){pt({x,y,vx:(Math.random()-.5)*.3,vy:-.5-Math.random()*.4,life:60+Math.random()*40,size:1.5+Math.random()*1.5,col:'rgba(220,245,255,.8)',k:'bub'});}
function addScore(n,x,y){G.score+=n;if(x!==undefined)popup(x,y,String(n));}
function shake(n){G.shake=Math.max(G.shake,n);}
function vib(ms){if(SAVE.d.vib&&navigator.vibrate)try{navigator.vibrate(ms)}catch(e){}}

/* ---------- Spieler ---------- */
function newPlayer(x,y){return {x,y:y-14,w:12,h:14,vx:0,vy:0,on:false,face:1,size:0,inv:0,star:0,dead:0,deadT:0,jb:0,coy:0,combo:0,win:0,winT:0,t:0,
  anim:'idle',af:0,spin:0,spinCd:0,spinAir:0,sq:1,plat:null,water:0,duck:0,kick:0,shootCd:0,skid:0,blinkT:120,stroke:0,lastVy:0};}
function setSize(s){if(s===P.size)return;const oh=P.h;P.size=s;P.h=s>0?22:14;P.w=s>0?14:12;P.y-=P.h-oh;}
function hurt(){
  if(P.inv>0||P.star>0||P.dead||P.win)return;
  if(P.size>0){setSize(0);P.inv=120;SFX.hurt();shake(3);G.hs=6;vib(40);sparkle(P.x+6,P.y+6,'#ff9fc2',8,2);}
  else killPlayer();
}
function killPlayer(){if(P.dead)return;P.dead=1;P.deadT=0;P.vx=0;P.vy=0;music(null);SFX.die();G.hs=18;vib(120);}
function collectCoin(x,y){G.coins++;addScore(10);SFX.coin();sparkle(x,y,'#ffe066',5,1.4);G.coinBump=8;if(G.coins>=100){G.coins-=100;G.lives++;SFX.up();popup(x,y-12,'1UP','#7dff9a');}}
function bounce(){P.vy=IN.jump?-7.2:-4.6;P.on=false;P.spinAir=0;}
function hitBlock(tx,ty,big,byShell){
  const i=ty*L.cols+tx,t=L.t[i],key=tx+','+ty;
  const bumpAbove=()=>{
    for(const e of L.ents)if(!e.dead&&Math.abs(e.y+e.h-ty*TS)<3&&e.x+e.w>tx*TS&&e.x<(tx+1)*TS)killEnemy(e,'flip',100);
    for(const c of L.coins)if(!c.got&&Math.abs(c.x-(tx*TS+8))<8&&Math.abs(c.y-(ty*TS-8))<8){c.got=1;collectCoin(c.x,c.y);}
    for(const it of L.items)if(!it.rise&&Math.abs(it.y+it.h-ty*TS)<3&&it.x+it.w>tx*TS&&it.x<(tx+1)*TS){it.vy=-4;it.dir=it.x+it.w/2<tx*TS+8?-1:1;}
  };
  if(t===2){
    if(big){L.t[i]=0;SFX.brk();addScore(50);shake(2);G.hs=Math.max(G.hs,2);
      for(let k=0;k<4;k++)pt({x:tx*TS+4+(k%2)*8,y:ty*TS+4+(k>1?8:0),vx:(k%2?1.4:-1.4),vy:-4-(k>1?0:1.5),g:.3,life:60,size:5,col:L.th.brick[0],k:'debris',vr:(k%2?.3:-.3)});
      dust(tx*TS+8,ty*TS+14,4);bumpAbove();}
    else{L.bumps[key]=10;SFX.bump();bumpAbove();}
    return;}
  if(t===3){L.t[i]=6;L.bumps[key]=10;collectCoin(tx*TS+8,ty*TS-6);pt({x:tx*TS+8,y:ty*TS-8,vy:-4.2,g:.3,life:24,k:'coin',size:1});bumpAbove();return;}
  if(t===10){L.bumps[key]=10;const n=(L.multi[key]||0)+1;L.multi[key]=n;collectCoin(tx*TS+8,ty*TS-6);pt({x:tx*TS+8,y:ty*TS-8,vy:-4.2,g:.3,life:24,k:'coin',size:1});if(n>=8)L.t[i]=6;bumpAbove();return;}
  if(t===4||t===5||t===11){L.t[i]=6;L.bumps[key]=10;SFX.spawn();
    const kind=t===5?'star':t===11?'oneup':(P.size===0?'mush':'flower');
    L.items.push({k:kind,x:tx*TS+1,y:ty*TS,w:14,h:14,vx:0,vy:0,rise:18,fromY:ty*TS,dir:P.x+P.w/2<tx*TS+8?1:-1,on:false,t:0});bumpAbove();return;}
  if(t===6||t===9){if(!byShell){L.bumps[key]=t===6?6:0;SFX.bump();}}
}
function killEnemy(e,how,pts){
  if(e.dead)return;
  if(how==='flip'){e.dead=2;e.vy=-4;e.vx=(P&&P.x<e.x)?1.2:-1.2;}else{e.dead=1;e.t=0;}
  if(pts){addScore(pts,e.x+e.w/2,e.y);}
  SFX.stomp();sparkle(e.x+e.w/2,e.y+e.h/2,'#fff',5,1.6);
}
function inWaterBody(e){return waterAt(e.x+e.w/2,e.y+e.h*.55);}

function updatePlayer(){
  const p=P;
  if(p.dead){p.deadT++;if(p.deadT===1){p.vy=-6.2;}if(p.deadT>18){p.vy=Math.min(p.vy+.32,7);p.y+=p.vy;}if(p.deadT===110)afterDeath();return;}
  if(p.win){winSequence();return;}
  p.t++;
  // Plattform mitnehmen
  if(p.plat){const q=p.plat;if(p.x+p.w>q.x&&p.x<q.x+q.w&&q.k!=='gone'){p.x+=q.dx;p.y=q.y-p.h;}else p.plat=null;}
  const water=inWaterBody(p);if(!!water!==!!p.water)musicWater(!!water);
  if(water&&!p.water){splash(p.x+p.w/2,Math.floor((p.y+p.h*.55)/TS)*TS);SFX.swim();}
  if(!water&&p.water&&p.vy<0){splash(p.x+p.w/2,p.y+p.h);}
  p.water=water;
  const ax=Math.abs(IN.x),dir=ax>.18?Math.sign(IN.x):0;
  p.duck=p.size>0&&p.on&&IN.down&&!water&&ax<.6;
  const top=water?1.35:(ax>.8?RUN:WALK*clamp(ax/.6,.45,1));
  const target=p.duck?0:dir*top;
  p.skid=0;
  if(water)p.vx=approach(p.vx,target,.05);
  else if(p.on){
    if(dir&&Math.sign(p.vx)===-dir&&Math.abs(p.vx)>.9){p.vx=approach(p.vx,0,.24);p.skid=1;if(p.t%4===0)dust(p.x+p.w/2,p.y+p.h,1,-dir);}
    else p.vx=approach(p.vx,target,dir?(Math.abs(p.vx)>WALK?.045:.12):(p.duck?.05:.13));
  }else p.vx=approach(p.vx,target,dir?.075:.02);
  if(dir&&!p.skid)p.face=dir;
  // Springen / Schwimmen
  if(IN.jumpP)p.jb=8;else if(p.jb>0)p.jb--;
  p.coy=p.on?7:p.coy-1;
  if(water){
    if(p.jb>0){p.jb=0;const surface=!waterAt(p.x+p.w/2,p.y-6);
      if(surface){p.vy=-6.3;SFX.jump();splash(p.x+p.w/2,p.y+4);}else{p.vy=Math.max(p.vy-2.6,-2.6);SFX.swim();p.stroke=12;for(let k=0;k<3;k++)bubbleP(p.x+(p.face>0?2:p.w-2),p.y+4);}}
    p.vy=Math.min(p.vy+.085,1.4);if(p.stroke>0)p.stroke--;
    if(p.t%40===0)bubbleP(p.x+p.w/2+p.face*6,p.y+2);
  }else{
    if(p.jb>0&&p.coy>0){const sp=Math.min(1,Math.abs(p.vx)/RUN);p.vy=-(5.9+sp*1.05);p.jb=0;p.coy=0;p.on=false;p.plat=null;p.sq=1.25;
      (p.size?SFX.bigjump:SFX.jump)();dust(p.x+p.w/2,p.y+p.h,3);}
    let g=p.vy<0?(IN.jump?.27:.62):.48;
    if(IN.jump&&Math.abs(p.vy)<1.1)g*=.55;
    p.vy=Math.min(p.vy+g,6.6);
    if(p.spin>0&&p.vy>1.3)p.vy=1.3;
  }
  // Aktion: Blase oder Wirbel
  if(IN.actP){
    if(p.size===2&&p.shootCd<=0&&L.shots.filter(s=>s.k==='bub').length<3){L.shots.push({k:'bub',x:p.x+p.w/2+p.face*8,y:p.y+p.h*.45,vx:p.face*3.6+p.vx*.3,vy:water?0:-.5,r:4.5,life:120,water});SFX.bubble();p.shootCd=10;}
    else if(p.size!==2&&p.spinCd<=0){p.spin=22;p.spinCd=30;SFX.spin();if(!p.on&&!p.spinAir&&!water){p.vy=Math.min(p.vy,-3.4);p.spinAir=1;}ring(p.x+p.w/2,p.y+p.h/2,'rgba(255,200,230,.8)',14);}
  }
  if(p.shootCd>0)p.shootCd--;if(p.spinCd>0)p.spinCd--;if(p.spin>0)p.spin--;
  if(p.inv>0)p.inv--;if(p.star>0){p.star--;if(p.t%3===0)sparkle(p.x+Math.random()*p.w,p.y+Math.random()*p.h,['#ffe066','#ff9fc2','#7fe7ff'][p.t%3],1,.6);if(p.star===0)music(L.arena&&L.arena.on?(L.def.final?'final':'boss'):L.th.music);}
  if(p.kick>0)p.kick--;
  // Bewegung
  const wasOn=p.on,vyBefore=p.vy,prevB=p.y+p.h;
  if(p.duck&&p.h!==16&&p.size>0){p.y+=p.h-16;p.h=16;}else if(!p.duck&&p.size>0&&p.h!==22){const oh=p.h;p.h=22;p.y-=22-oh;if(headBlocked(p)){p.y+=22-oh;p.h=oh;p.duck=1;}}
  moveBody(p,true);
  if(p.x<L.minX){p.x=L.minX;p.vx=0;}
  if(p.x>L.cols*TS-p.w){p.x=L.cols*TS-p.w;p.vx=0;}
  platformsLand(p,prevB);
  if(p.on&&!wasOn){p.combo=0;p.spinAir=0;if(vyBefore>2.5){p.sq=.75;dust(p.x+p.w/2,p.y+p.h,vyBefore>5?6:3);}}
  if(p.hitT){hitBlock(p.hitT[0],p.hitT[1],p.size>0);p.vy=Math.max(p.vy,.5);}
  p.sq+=(1-p.sq)*.2;
  // Stacheln
  const bx0=Math.floor((p.x+2)/TS),bx1=Math.floor((p.x+p.w-2)/TS),by=Math.floor((p.y+p.h-3)/TS);
  for(let tx=bx0;tx<=bx1;tx++)if(tileAt(tx,by)===7&&p.y+p.h>by*TS+5)hurt();
  if(p.y>ROWS*TS+20){killPlayer();P.deadT=40;}
  if(L.th.lava&&p.y+p.h>16.4*TS&&!p.water&&!solid(tileAt(Math.floor((p.x+p.w/2)/TS),ROWS-1))){killPlayer();for(let k=0;k<8;k++)pt({x:p.x+6,y:p.y+p.h,vx:(Math.random()-.5)*2,vy:-2-Math.random()*2,g:.15,life:30,col:'#ffb347',size:2.5,add:1});}
  // Fahne
  if(L.flag&&p.x+p.w>L.flag.x-3){p.win=1;p.winT=0;p.vx=0;p.vy=0;music(null);SFX.flag();const h=clamp(Math.round((L.flag.bottom-(p.y+p.h))/TS),0,9);const bonus=[100,200,400,800,1000,2000,2000,4000,4000,5000][h];addScore(bonus,L.flag.x+12,p.y);if(h>=9){G.lives++;popup(L.flag.x,p.y-14,'1UP','#7dff9a');}L.flag.fy=0;}
  // Checkpoint
  for(const c of L.cps)if(!c.on&&p.x>c.x-4){c.on=true;L.cp={x:c.x,y:c.y};SFX.check();sparkle(c.x+6,c.y-20,'#ff9fc2',12,2.4);popup(c.x,c.y-34,'Checkpoint','#ffd6e6');}
  // Arena
  if(L.arena&&!L.arena.on&&p.x>L.arena.x0+TS*3){L.arena.on=true;L.minX=L.arena.x0;if(L.boss)L.boss.active=true;music(L.def.final?'final':'boss');SFX.boss();shake(4);G.bossIntro=120;}
  // Animation
  let a='idle';
  if(water)a='swim';else if(!p.on)a=p.vy<0?'jump':'fall';else if(p.duck)a='duck';else if(p.skid)a='skid';else if(Math.abs(p.vx)>.15)a='walk';
  if(a!==p.anim){p.anim=a;p.af=0;}
  if(a==='walk')p.af+=Math.abs(p.vx)*.13;else if(a==='swim')p.af+=p.stroke>0?.25:.08;else p.af+=.03;
  if(--p.blinkT<0)p.blinkT=140+Math.random()*120|0;
  if(a==='walk'&&p.on&&Math.abs(p.vx)>2.2&&p.t%6===0)dust(p.x+p.w/2-p.face*4,p.y+p.h,1,-p.face);
}
function headBlocked(p){const ty=Math.floor(p.y/TS);for(let tx=Math.floor(p.x/TS);tx<=Math.floor((p.x+p.w-.01)/TS);tx++)if(solid(tileAt(tx,ty)))return true;return false;}
function platformsLand(p,prevB){
  for(const q of L.plats){
    if(q.k==='spring'){if(p.vy>=0&&prevB<=q.y+4&&p.y+p.h>=q.y&&p.x+p.w>q.x+1&&p.x<q.x+q.w-1){p.y=q.y-p.h;p.vy=IN.jump?-8.9:-6.6;p.on=false;p.spinAir=0;q.t=14;SFX.spring();p.sq=1.35;vib(15);dust(q.x+8,q.y+10,4);}continue;}
    if(q.k==='crush'){ // Draufstehen möglich, sonst gefährlich
      if(p.vy>=0&&prevB<=q.y+2+Math.max(0,q.dy)&&p.y+p.h>=q.y&&p.x+p.w>q.x&&p.x<q.x+q.w){p.y=q.y-p.h;p.vy=0;p.on=true;p.plat=q;continue;}
      if(ov(p,{x:q.x+2,y:q.y+4,w:q.w-4,h:q.h+2}))hurt();continue;}
    if(p.vy>=0&&prevB<=q.y+1+Math.max(0,-q.dy)+Math.max(0,q.dy)&&p.y+p.h>=q.y&&p.x+p.w>q.x&&p.x<q.x+q.w){p.y=q.y-p.h;p.vy=0;p.on=true;p.plat=q;}
  }
}
function winSequence(){
  const p=P,f=L.flag;p.winT++;
  if(p.win===1){p.x=f.x-p.w-1;p.face=1;p.vy=0;if(p.y+p.h<f.bottom){p.y=Math.min(p.y+2.2,f.bottom-p.h);}f.fy=Math.min(f.fy+2.2,f.bottom-f.top-24);if(p.y+p.h>=f.bottom&&f.fy>=f.bottom-f.top-24){p.win=2;p.winT=0;}p.anim='fall';return;}
  if(p.win===2){p.x+=1.3;p.face=1;p.anim='walk';p.af+=.18;p.on=true;p.vy=Math.min(p.vy+.5,6);moveBody(p);if(p.winT===1)SFX.win();
    if(p.winT>75){p.win=3;p.winT=0;}return;}
  if(p.win===3){p.anim='idle';if(p.winT%12===0)fireworks(cam.x+60+Math.random()*(VWv()-120),cam.y+30+Math.random()*60);if(p.winT>110){p.win=9;finishLevel();}return;}
  if(p.win===4){p.anim='jump';p.vx=0;p.vy=0;if(p.winT%5===0)sparkle(p.x+6,p.y+4,L.def.final?'#ffd166':L.th.crystal,6,2.5);if(p.winT>140){p.win=9;finishLevel();}}
}
function fireworks(x,y){const cols=['#ff5f95','#ffd166','#7fe7ff','#9dff8a'];const col=cols[Math.random()*4|0];for(let i=0;i<22;i++){const a=i/22*Math.PI*2;pt({x,y,vx:Math.cos(a)*2.2,vy:Math.sin(a)*2.2,g:.04,life:45,col,size:2.2,k:'star',add:1});}SFX.tick();}

/* ---------- Plattformen & Objekte ---------- */
function updatePlats(){
  for(const q of L.plats){
    const ox=q.x,oy=q.y;q.t++;
    if(q.k==='move'){const ph=(1-Math.cos(q.t/q.per*Math.PI*2))/2;q.x=q.ox+q.ax*ph;q.y=q.oy+q.ay*ph;}
    else if(q.k==='fall'){
      if(q.st==='idle'){if(P.plat===q){q.st='shake';q.t=0;}}
      else if(q.st==='shake'){q.x=q.ox+(q.t%4<2?-.6:.6);if(q.t>28){q.st='drop';q.vy=0;}}
      else if(q.st==='drop'){q.vy=Math.min(q.vy+.25,6);q.y+=q.vy;if(q.y>ROWS*TS+40){q.st='gone';q.t=0;if(P.plat===q)P.plat=null;}}
      else if(q.st==='gone'){if(q.t>200&&!(P.x+P.w>q.ox-8&&P.x<q.ox+q.w+8)){q.st='idle';q.x=q.ox;q.y=q.oy;}}
    }
    else if(q.k==='crush'){
      const pc=P.x+P.w/2;
      if(q.st==='wait'){if(q.t>40&&Math.abs(pc-(q.x+12))<30&&P.y>q.y&&!P.dead){q.st='shake';q.t=0;}}
      else if(q.st==='shake'){if(q.t>14){q.st='fall';q.vy=0;}}
      else if(q.st==='fall'){q.vy=Math.min(q.vy+.5,8);q.y+=q.vy;const ty=Math.floor((q.y+q.h+2)/TS);let hit=false;
        for(let tx=Math.floor(q.x/TS);tx<=Math.floor((q.x+q.w-1)/TS);tx++){const t=tileAt(tx,ty);if(solid(t)||t===8){hit=true;q.y=ty*TS-q.h-2;}}
        if(hit||q.y>ROWS*TS){q.st='land';q.t=0;SFX.thud();shake(5);dust(q.x+12,q.y+q.h+2,8);vib(30);}}
      else if(q.st==='land'){if(q.t>50){q.st='rise';}}
      else if(q.st==='rise'){q.y=Math.max(q.oy,q.y-1);if(q.y<=q.oy){q.st='wait';q.t=0;}}
    }
    else if(q.k==='spring'){if(q.t>0)q.t--;q.t=Math.max(0,q.t);}
    q.dx=q.x-ox;q.dy=q.y-oy;if(q.k==='spring'){q.dx=0;q.dy=0;}
  }
}
function updateCollect(){
  const p=P,pr={x:p.x-2,y:p.y-2,w:p.w+4,h:p.h+4};
  for(const c of L.coins){if(c.got||Math.abs(c.x-cam.x-VWv()/2)>VWv())continue;if(Math.abs(c.x-(p.x+p.w/2))<p.w/2+5&&Math.abs(c.y-(p.y+p.h/2))<p.h/2+6){c.got=1;collectCoin(c.x,c.y);}}
  for(const s of L.shards){if(s.got)continue;if(Math.abs(s.x-(p.x+p.w/2))<p.w/2+6&&Math.abs(s.y-(p.y+p.h/2))<p.h/2+8){s.got=1;G.lvShards|=1<<s.id;SFX.shard();addScore(2000,s.x,s.y-6);sparkle(s.x,s.y,L.th.crystal,16,3);ring(s.x,s.y,L.th.crystal,22);G.hs=4;vib(25);}}
  for(const it of L.items){
    if(it.gone)continue;it.t++;
    if(it.rise>0){it.rise--;it.y=it.fromY-(18-it.rise)*(15/18);continue;}
    if(it.k==='mush'||it.k==='oneup'){it.vx=it.dir*.9;it.vy=Math.min(it.vy+.3,6);moveBody(it);if(it.hx)it.dir=-it.dir;}
    else if(it.k==='star'){it.vx=it.dir*1.25;it.vy=Math.min(it.vy+.25,6);moveBody(it);if(it.hx)it.dir=-it.dir;if(it.on)it.vy=-4.8;}
    else if(it.k==='crystal'){it.vy=Math.min(it.vy+.15,3);moveBody(it);if(it.t%6===0)sparkle(it.x+8,it.y+8,L.def.final?'#ffd166':L.th.crystal,1,1);}
    if(it.y>ROWS*TS+40)it.gone=true;
    if(ov(pr,it)&&!p.dead&&!p.win){
      it.gone=true;
      if(it.k==='mush'){if(p.size===0)setSize(1);addScore(1000,it.x,it.y);SFX.pow();G.hs=8;sparkle(p.x+6,p.y+8,'#7dffd6',10,2);}
      else if(it.k==='flower'){if(p.size===0)setSize(1);p.size=2;addScore(1000,it.x,it.y);SFX.pow();G.hs=8;sparkle(p.x+6,p.y+8,'#7fe7ff',12,2);}
      else if(it.k==='star'){p.star=600;addScore(1000,it.x,it.y);SFX.pow();music('star');}
      else if(it.k==='oneup'){G.lives++;SFX.up();popup(it.x,it.y,'1UP','#7dff9a');}
      else if(it.k==='crystal'){p.win=4;p.winT=0;music(null);SFX.win();addScore(5000,it.x,it.y);G.hs=10;}
    }
  }
}
function updateEnemies(){
  const p=P,vw=VWv();
  for(const e of L.ents){
    if(e.dead===2){e.vy+=.3;e.y+=e.vy;e.x+=e.vx;continue;}
    if(e.dead===1){e.t++;continue;}
    const far=Math.abs(e.x-(cam.x+vw/2))>vw/2+(e.st==='slide'?260:90);
    if(far&&!e.awake)continue;e.awake=!far||e.st==='slide';
    e.t++;
    const inW=inWaterBody(e);
    if(e.k==='walk'||e.k==='spiky'||(e.k==='snail'&&e.st==='walk')){
      const sp=e.k==='spiky'?.38:e.k==='snail'?.4:.5;e.vx=e.dir*(inW?sp*.6:sp);e.vy=Math.min(e.vy+(inW?.08:.32),inW?1:6);moveBody(e);
      if(e.hx)e.dir=-e.dir;
      if(e.k==='snail'&&e.on){const fx=e.dir>0?e.x+e.w+1:e.x-1;if(!solid(tileAt(Math.floor(fx/TS),Math.floor((e.y+e.h+2)/TS)))&&tileAt(Math.floor(fx/TS),Math.floor((e.y+e.h+2)/TS))!==8)e.dir=-e.dir;}
    }else if(e.k==='snail'){
      if(e.st==='shell'){e.vx=0;e.vy=Math.min(e.vy+.32,6);moveBody(e);if(e.t>420){e.st='walk';e.h=13;e.y-=1;}}
      else if(e.st==='slide'){e.vx=e.dir*4.2;e.vy=Math.min(e.vy+.32,6);moveBody(e);
        if(e.hx){if(e.hitX){const t=tileAt(e.hitX[0],e.hitX[1]);if(t===2||t===3||t===4||t===10||t===11)hitBlock(e.hitX[0],e.hitX[1],true,true);}e.dir=-e.dir;SFX.bump();}
        for(const o of L.ents)if(o!==e&&!o.dead&&ov(e,o)){e.combo++;killEnemy(o,'flip',[200,400,800,1000,2000][Math.min(e.combo-1,4)]);}
        if(L.boss&&L.boss.active&&!L.boss.dead&&ov(e,L.boss)){killEnemy(e,'flip',0);}}
    }else if(e.k==='hop'){
      e.vy=Math.min(e.vy+.3,6);moveBody(e);
      if(e.on){e.vx=0;if(e.t>60+(e.ox%40)){e.t=0;e.dir=p.x<e.x?-1:1;e.vy=-5.4;e.vx=e.dir*1.3;e.on=false;}}
      else if(e.hx)e.vx=-e.vx;
    }else if(e.k==='fly'){const nx=e.ox+Math.sin(e.t*.014)*44;e.dir=nx>e.x?1:-1;e.x=nx;e.y=e.oy+Math.sin(e.t*.06)*12;}
    else if(e.k==='fish'){const nx=e.ox+Math.sin(e.t*.012)*40;e.dir=nx>e.x?1:-1;e.x=nx;e.y=e.oy+Math.sin(e.t*.035)*6;if(e.t%70===0)bubbleP(e.x+e.w/2,e.y);}
    if(e.y>ROWS*TS+30){e.dead=3;continue;}
    // Spieler
    if(p.dead||p.win)continue;
    if(p.spin>0&&!p.water&&e.k!=='spiky'&&ov({x:p.x-9,y:p.y-4,w:p.w+18,h:p.h+8},e)){
      if(e.k==='snail'&&e.st==='walk'){e.st='shell';e.t=0;e.h=12;e.y+=1;e.vx=0;addScore(100,e.x,e.y);SFX.stomp();continue;}
      if(!(e.k==='snail'&&e.st!=='walk')){p.combo++;killEnemy(e,'flip',[100,200,400,800,1000][Math.min(p.combo-1,4)]);G.hs=3;continue;}
    }
    if(!ov(p,e))continue;
    if(p.star>0){killEnemy(e,'flip',200);continue;}
    const stomp=!p.water&&p.vy>0&&(p.y+p.h-p.vy-1)<=e.y+e.h*.5;
    if(e.k==='snail'&&e.st==='shell'){ // kicken
      e.st='slide';e.dir=(p.x+p.w/2<e.x+e.w/2)?1:-1;e.combo=0;e.t=0;p.kick=12;SFX.kick();addScore(200,e.x,e.y);ring(e.x+7,e.y+7,'#fff',10);shake(2);
      if(stomp)bounce();continue;}
    if(stomp){
      if(e.k==='spiky'||e.k==='fish'){if(p.spin>0){bounce();sparkle(e.x+6,e.y,'#fff',4,1);SFX.bump();}else hurt();continue;}
      p.combo++;const pts=[100,200,400,800,1000,2000,4000][Math.min(p.combo-1,6)];
      if(e.k==='snail'){e.st=e.st==='slide'?'shell':'shell';e.t=0;e.vx=0;e.h=12;e.y+=1;addScore(pts,e.x,e.y);SFX.stomp();}
      else{killEnemy(e,'squash',pts);}
      bounce();G.hs=3;shake(1.5);vib(12);ring(e.x+e.w/2,e.y+e.h,'rgba(255,255,255,.9)',12);
    }else if(!(e.k==='snail'&&e.st==='slide'&&p.kick>0))hurt();
  }
  L.ents=L.ents.filter(e=>!(e.dead===1&&e.t>28)&&e.dead!==3&&!(e.dead===2&&e.y>ROWS*TS+40));
}
function updateShots(){
  for(const s of L.shots){
    s.life--;
    if(s.k==='bub'){
      const w=waterAt(s.x,s.y);
      if(w){s.vx*=.985;s.vy=approach(s.vy,-.6,.03);}else{s.vy+=.2;}
      s.x+=s.vx;s.y+=s.vy;
      const tx=Math.floor(s.x/TS),ty=Math.floor((s.y+s.r)/TS);
      if(!w&&(solid(tileAt(tx,ty))||tileAt(tx,ty)===8)){s.vy=-3;s.y=ty*TS-s.r-.1;}
      if(solid(tileAt(Math.floor((s.x+Math.sign(s.vx)*s.r)/TS),Math.floor(s.y/TS)))){s.life=0;}
      for(const e of L.ents)if(!e.dead&&Math.abs(e.x+e.w/2-s.x)<e.w/2+s.r&&Math.abs(e.y+e.h/2-s.y)<e.h/2+s.r){killEnemy(e,'flip',200);s.life=0;}
      const b=L.boss;if(b&&b.active&&!b.dead&&Math.abs(b.x+b.w/2-s.x)<b.w/2+s.r&&Math.abs(b.y+b.h/2-s.y)<b.h/2+s.r){s.life=0;}
      if(s.life<=0){ring(s.x,s.y,'rgba(200,245,255,.9)',8);for(let k=0;k<4;k++)bubbleP(s.x,s.y);}
    }else{
      s.vy+=s.g;s.x+=s.vx;s.y+=s.vy;s.rot=(s.rot||0)+.25;
      if(solid(tileAt(Math.floor(s.x/TS),Math.floor(s.y/TS)))||s.y>ROWS*TS+10){s.life=0;dust(s.x,s.y,3);}
      if(!P.dead&&!P.win&&Math.abs(P.x+P.w/2-s.x)<P.w/2+s.r-1&&Math.abs(P.y+P.h/2-s.y)<P.h/2+s.r-1){s.life=0;if(P.spin>0){sparkle(s.x,s.y,'#fff',6,2);SFX.bump();}else hurt();}
    }
  }
  L.shots=L.shots.filter(s=>s.life>0);
}
/* ---------- Bosse ---------- */
function updateBoss(){
  const b=L.boss;if(!b||b.gone)return;
  if(b.dead){b.dead++;if(b.dead%5===0){sparkle(b.x+Math.random()*b.w,b.y+Math.random()*b.h,['#ffd166','#fff','#ff9fc2'][b.dead%3],6,3);SFX.tick();}
    if(b.dead===100){b.gone=true;shake(6);ring(b.x+b.w/2,b.y+b.h/2,'#fff',40);const a=L.arena;
      L.items.push({k:'crystal',x:(a.x0+a.x1)/2-8,y:4*TS,w:16,h:16,vx:0,vy:0,rise:0,dir:1,on:false,t:0});SFX.up();L.shots=[];}
    return;}
  if(!b.active)return;
  b.t++;if(b.inv>0)b.inv--;
  const p=P,k=b.kind,sp=1+(b.max-b.hp)*.18,pcx=p.x+p.w/2,bcx=b.x+b.w/2,a=L.arena;
  if(k==='raven'){
    b.stT--;
    if(b.st==='idle'||b.st==='hover'){b.st='hover';
      b.vx=clamp((pcx-bcx)*.03,-1.9*sp,1.9*sp);b.y+=(6*TS-b.y)*.06+Math.sin(b.t*.08)*.7;b.x+=b.vx;b.dir=pcx>bcx?1:-1;
      if(b.t%Math.max(40,80-(b.max-b.hp)*10)===0)bossShoot(b,pcx,p.y,b.hp<3?3:1);
      if(b.stT<=0){b.st='dive';b.tx=pcx;b.vy=0;}}
    else if(b.st==='dive'){b.vy=Math.min(b.vy+.38,7.5);b.y+=b.vy;b.x+=clamp((b.tx-bcx)*.07,-2.8,2.8);
      if(b.y+b.h>=GY*TS){b.y=GY*TS-b.h;b.st='tired';b.stT=95-(b.max-b.hp)*8;b.vy=0;SFX.thud();shake(5);dust(bcx,GY*TS,10);}}
    else if(b.st==='tired'){if(b.stT<=0)b.st='rise';}
    else if(b.st==='rise'){b.y-=3;if(b.y<6*TS){b.st='hover';b.stT=Math.max(70,150-(b.max-b.hp)*18);}}
    b.x=clamp(b.x,a.x0+TS,a.x1-TS-b.w);
  }else{
    b.vy=Math.min(b.vy+.42,8);b.stT--;
    if(b.st==='idle'){b.dir=pcx>bcx?1:-1;
      if(b.stT<=0){const r=Math.random();
        if(k==='crab')b.st=r<.55?'charge':r<.8?'hop':'throw';else if(k==='nut')b.st=r<.35?'walk':r<.7?'throw':'hop';else b.st=r<.65?'hop':'throw';
        b.stT=b.st==='charge'?80:b.st==='walk'?90:b.st==='throw'?36:40;
        if(b.st==='hop'){b.vy=k==='frog'?-9.4:-8.2;b.vx=b.dir*Math.min(2.6,Math.abs(pcx-bcx)/55+.6)*sp;}
        if(b.st==='throw')bossShoot(b,pcx,p.y,k==='frog'?3:b.hp<=2?2:1);
        if(b.st==='charge'){shake(2);}}
      if(b.on)b.vx*=.8;}
    else if(b.st==='walk'){b.vx=b.dir*.95*sp;if(b.stT<=0||b.hx){b.st='idle';b.stT=30;}}
    else if(b.st==='charge'){b.vx=b.dir*2.9*sp;if(b.t%5===0)dust(bcx-b.dir*12,b.y+b.h,1,-b.dir);if(b.hx){b.dir=-b.dir;b.st='idle';b.stT=50;b.vx=0;SFX.thud();shake(4);}if(b.stT<=0){b.st='idle';b.stT=30;}}
    else if(b.st==='throw'){b.vx=0;if(b.stT<=0){b.st='idle';b.stT=55;}}
    else if(b.st==='hop'){if(b.on&&b.stT<32){b.st='idle';b.stT=50;b.vx=0;SFX.thud();shake(k==='frog'?5:3);dust(bcx,b.y+b.h,8);
      if(k==='frog'){for(const d of [-1,1])L.shots.push({k:'boss',bk:'wave',x:bcx+d*b.w/2,y:b.y+b.h-5,vx:d*2.4,vy:0,g:0,r:5,life:80});}}}
    moveBody(b);
    const lo=a.x0+TS,hi=a.x1-TS-b.w;if(b.x<lo){b.x=lo;b.hx=-1;}else if(b.x>hi){b.x=hi;b.hx=1;}
    if(b.hx&&b.st==='hop')b.vx=0;
  }
  if(!p.dead&&!p.win&&ov(p,b)){
    if(p.star>0){if(b.inv<=0)bossHit(b);}
    else{const stomp=p.vy>0&&(p.y+p.h-p.vy-1)<=b.y+b.h*.45;
      if(stomp&&b.inv<=0){bossHit(b);p.vy=-7.6;p.on=false;}else if(!stomp)hurt();}
  }
}
function bossShoot(b,tx,ty,n){
  const bx=b.x+b.w/2,by=b.y+8;
  for(let i=0;i<n;i++){const t=55+i*10,g=.18,dx=tx-bx+(i-(n-1)/2)*30;
    L.shots.push({k:'boss',bk:b.kind,x:bx,y:by,vx:clamp(dx/t,-3,3),vy:(ty-by)/t-g*t/2,r:4,life:240,g});}
}
function bossHit(b){
  b.hp--;b.inv=75;SFX.bhit();addScore(500,b.x+b.w/2,b.y);sparkle(b.x+b.w/2,b.y+6,'#fff',12,3);ring(b.x+b.w/2,b.y+b.h/2,'#fff',30);G.hs=10;shake(6);vib(60);
  if(b.st==='tired'||b.st==='dive')b.st='rise';else if(b.kind!=='raven'){b.st='idle';b.stT=40;b.vx=0;}
  if(b.hp<=0){b.dead=1;SFX.boss();for(const e of L.ents)e.dead=3;L.shots=[];music(null);G.hs=24;}
}

/* ---------- Welt-Update ---------- */
function updateWorld(){
  G.t++;
  if(G.shake>0)G.shake=Math.max(0,G.shake-.25);
  if(G.hs>0){G.hs--;return;}
  for(const k in L.bumps){L.bumps[k]--;if(L.bumps[k]<=0)delete L.bumps[k];}
  updatePlats();
  updatePlayer();
  if(!P.dead){updateCollect();}
  updateEnemies();updateShots();updateBoss();
  for(const q of parts){q.x+=q.vx;q.y+=q.vy;q.vy+=q.g;q.life--;q.rot+=q.vr;if(q.k==='bub'&&!waterAt(q.x,q.y))q.life=0;}
  parts=parts.filter(q=>q.life>0);
  if(G.card>0)G.card--;if(G.bossIntro>0)G.bossIntro--;if(G.coinBump>0)G.coinBump--;
  updateCamera(false);
}
function VWv(){return VW;}
function updateCamera(snap){
  const p=P,vw=VW;
  let cMin=0,cMax=Math.max(0,L.cols*TS-vw);
  if(L.arena&&L.arena.on){cMin=L.arena.x0;cMax=L.arena.x1-vw;}
  if(!p.dead){const want=Math.abs(p.vx)>.4?Math.sign(p.vx)*vw*.12:p.face*vw*.06;cam.look+=(want-cam.look)*.03;}
  const tx=p.x+p.w/2-vw/2+cam.look;
  // vertikal: folgt beim Landen oder wenn Axel an den Rand kommt
  const sy=p.y-cam.y;
  if(!p.dead){
    if(p.on||p.water)cam.ty=p.y+p.h-VH*.74;
    if(sy<VH*.22)cam.ty=p.y-VH*.22;
    if(sy+p.h>VH*.84)cam.ty=p.y+p.h-VH*.84;
  }
  cam.ty=clamp(cam.ty,0,ROWS*TS-VH);
  if(snap){cam.x=tx;cam.y=cam.ty;}
  cam.x+=(tx-cam.x)*.12;cam.y+=(cam.ty-cam.y)*.08;
  if(cMax<cMin)cam.x=(cMin+cMax+vw)/2-vw/2;else cam.x=clamp(cam.x,cMin,cMax);
  cam.y=clamp(cam.y,0,ROWS*TS-VH);
}
