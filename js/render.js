'use strict';
/* ================= Darstellung ================= */
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
let VW=400,SC=1,DPR=1,CW=0,CH_=0,BG=null,BGth=null,VIG=null;
function resize(){
  DPR=Math.min(window.devicePixelRatio||1,2.5);
  CW=cv.clientWidth||innerWidth;CH_=cv.clientHeight||innerHeight;
  cv.width=Math.round(CW*DPR);cv.height=Math.round(CH_*DPR);
  SC=cv.height/VH;VW=cv.width/SC;VIG=null;
}
function vignette(){
  if(VIG&&VIG.w===cv.width)return VIG.c;
  const c=mkC(cv.width/4,cv.height/4),x=c.getContext('2d');
  const g=x.createRadialGradient(c.width/2,c.height*.45,c.height*.35,c.width/2,c.height*.5,c.width*.7);
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(10,0,25,.38)');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);
  VIG={w:cv.width,c};return c;
}
function ensureBG(th){if(BGth!==th){BG=makeBG(th);BGth=th;}return BG;}

/* ---------- Himmel & Parallax ---------- */
function drawSky(th,cx,cy){
  const g=ctx.createLinearGradient(0,0,0,VH);g.addColorStop(0,th.sky[0]);g.addColorStop(.55,th.sky[1]);g.addColorStop(1,th.sky[2]);
  ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);const t=G.t;
  if(th.stars){for(let i=0;i<60;i++){const x=((hs(i*3)*(VW+80)-cx*.02)%(VW+80)+VW+80)%(VW+80),y=hs(i*3+1)*VH*.6-cy*.03,a=.3+.7*Math.abs(Math.sin(t*.025+i));
    ctx.fillStyle='rgba(255,255,255,'+a.toFixed(2)+')';const s=hs(i+7)>.85?2:1.2;ctx.fillRect(x,y,s,s);}}
  if(th.aurora){ctx.save();ctx.globalCompositeOperation='lighter';for(let b=0;b<3;b++){ctx.fillStyle=b%2?'rgba(80,255,180,.07)':'rgba(120,160,255,.07)';ctx.beginPath();
    for(let x=0;x<=VW;x+=10){const y=30+b*14+Math.sin(x*.012+t*.01+b)*14+Math.sin(x*.03-t*.02)*5;x?ctx.lineTo(x,y):ctx.moveTo(x,y);}for(let x=VW;x>=0;x-=10)ctx.lineTo(x,60+b*14+Math.sin(x*.012+t*.01+b)*14+30);ctx.fill();}ctx.restore();}
  if(th.moon){const mx=VW*.8,my=36-cy*.05;ctx.fillStyle='rgba(255,246,214,.12)';ctx.beginPath();ctx.arc(mx,my,30,0,7);ctx.fill();ctx.fillStyle='#fff6d6';ctx.beginPath();ctx.arc(mx,my,15,0,7);ctx.fill();
    ctx.fillStyle='rgba(200,190,160,.5)';ctx.beginPath();ctx.arc(mx-4,my-3,3,0,7);ctx.arc(mx+5,my+4,2,0,7);ctx.fill();}
  if(th.sun){const sx=VW*.78,sy=40-cy*.05;const gg=ctx.createRadialGradient(sx,sy,8,sx,sy,60);gg.addColorStop(0,'rgba(255,250,200,.7)');gg.addColorStop(1,'rgba(255,250,200,0)');ctx.fillStyle=gg;ctx.fillRect(sx-60,sy-60,120,120);
    ctx.fillStyle='#fff6c0';ctx.beginPath();ctx.arc(sx,sy,17,0,7);ctx.fill();}
  // Wolken
  if(!th.indoor&&!th.icicles){ctx.fillStyle=th.stars?'rgba(255,255,255,.08)':'rgba(255,255,255,.6)';for(let i=0;i<6;i++){const w=50+hs(i+3)*60,x=((hs(i)*(VW+200)-cx*.08-t*.08*(1+i%2))%(VW+200)+VW+200)%(VW+200)-100,y=20+hs(i+9)*50-cy*.06;
    ctx.beginPath();ctx.ellipse(x,y,w*.5,8,0,0,7);ctx.ellipse(x-w*.2,y-5,w*.22,8,0,0,7);ctx.ellipse(x+w*.15,y-7,w*.25,10,0,0,7);ctx.fill();}}
}
function drawLayer(c,par,cx,cy){
  const y=(GY*TS-CAMDEF)-(cy-CAMDEF)*par-BL;const off=((cx*par)%BW+BW)%BW;
  for(let x=-off;x<VW;x+=BW)ctx.drawImage(c,x,y,BW,BH);
}
function drawBackground(th,cx,cy){
  const bg=ensureBG(th);drawSky(th,cx,cy);
  drawLayer(bg.far,.12,cx,cy);
  if(th.rays){ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<4;i++){const x=((i*170-cx*.2)%(VW+200)+VW+200)%(VW+200)-100;const a=.05+.03*Math.sin(G.t*.02+i);
    ctx.fillStyle='rgba(255,245,200,'+a.toFixed(3)+')';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+40,0);ctx.lineTo(x+140,VH);ctx.lineTo(x+70,VH);ctx.fill();}ctx.restore();}
  drawLayer(bg.mid,.3,cx,cy);
  drawLayer(bg.near,.55,cx,cy);
  if(th.fog){ctx.fillStyle='rgba(180,160,220,.07)';for(let i=0;i<3;i++){const y=110+i*30-(cy-CAMDEF)*.5;const x=((G.t*.3*(i+1)-cx*.6)%400+400)%400;for(let k=-1;k<VW/400+1;k++){ctx.beginPath();ctx.ellipse(x+k*400,y,160,14,0,0,7);ctx.fill();}}}
}

/* ---------- Kacheln ---------- */
function isGround(tx,ty){if(ty>=ROWS)return true;if(tx<0||tx>=L.cols)return tileAt(Math.max(0,Math.min(L.cols-1,tx)),ty)===1;if(ty<0)return false;return L.t[ty*L.cols+tx]===1;}
function drawTiles(th,cx,cy){
  const c0=Math.max(0,Math.floor(cx/TS)-1),c1=Math.min(L.cols-1,Math.floor((cx+VW)/TS)+1);
  const r0=Math.max(0,Math.floor(cy/TS)-1),r1=Math.min(ROWS-1,Math.floor((cy+VH)/TS)+1);
  const qf=Math.floor(G.t/8)%10;
  for(let ty=r0;ty<=r1;ty++)for(let tx=c0;tx<=c1;tx++){
    const t=L.t[ty*L.cols+tx];if(!t)continue;
    let x=tx*TS,y=ty*TS;const b=L.bumps[tx+','+ty];if(b)y-=Math.sin(b/10*Math.PI)*5;
    let sp;
    switch(t){
      case 1:{const m=(isGround(tx,ty-1)?1:0)|(isGround(tx+1,ty)?2:0)|(isGround(tx,ty+1)?4:0)|(isGround(tx-1,ty)?8:0);const v=(hs(tx*31+ty*7)*3)|0;
        sp=tileSpr(th,'g'+m+'_'+v,c=>groundArt(c,th,m,v));break;}
      case 2:sp=tileSpr(th,'br',c=>brickArt(c,th));break;
      case 10:sp=tileSpr(th,'br$',c=>brickArt(c,th,1));break;
      case 3:case 4:case 5:case 11:{const f=qf<4?qf:4;sp=tileSpr(th,'q'+f,c=>qArt(c,f));break;}
      case 6:sp=tileSpr(th,'used',c=>qArt(c,0,1));break;
      case 7:sp=tileSpr(th,'spk',c=>spikeArt(c));break;
      case 8:{const l=tx>0&&L.t[ty*L.cols+tx-1]===8,r=tx<L.cols-1&&L.t[ty*L.cols+tx+1]===8;sp=tileSpr(th,'o'+(l?1:0)+(r?1:0),c=>oneArt(c,th,l,r));break;}
      case 9:sp=tileSpr(th,'hard',c=>hardArt(c,th));break;
    }
    if(sp)ctx.drawImage(sp.c,x-sp.pad,y-sp.pad,16+sp.pad*2,16+sp.pad*2);
  }
}
function drawWater(cx,cy){
  const c0=Math.max(0,Math.floor(cx/TS)),c1=Math.min(L.cols-1,Math.floor((cx+VW)/TS)+1),t=G.t;
  for(let tx=c0;tx<=c1;tx++){
    let ty=0;while(ty<ROWS){if(!L.w[ty*L.cols+tx]){ty++;continue;}let e=ty;while(e<ROWS&&L.w[e*L.cols+tx])e++;
      const x=tx*TS,y0=ty*TS,y1=e*TS,surf=ty===0||!L.w[(ty-1)*L.cols+tx];
      const g=ctx.createLinearGradient(0,y0,0,y0+80);g.addColorStop(0,'rgba(90,200,240,.42)');g.addColorStop(1,'rgba(20,90,170,.55)');ctx.fillStyle=g;
      const wv=surf?Math.sin((x*.15)+t*.06)*1.2:0;ctx.fillRect(x,y0+2+wv,TS+.5,y1-y0-2-wv);
      if(surf){ctx.fillStyle='rgba(230,250,255,.85)';for(let k=0;k<4;k++){const xx=x+k*4,yy=y0+2+Math.sin((xx*.15)+t*.06)*1.2;ctx.fillRect(xx,yy-.6,4.4,1.4);}
        ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(x,y0+4+wv,TS+.5,2);}
      // Lichtflecken
      ctx.fillStyle='rgba(200,240,255,.08)';for(let k=0;k<2;k++){const yy=y0+10+((hs(tx*5+k)*60+t*.1)%Math.max(8,(y1-y0-12)));ctx.fillRect(x+hs(tx+k*3)*12,yy,4,1.2);}
      ty=e;}
  }
}
function drawLava(cx){
  const c0=Math.max(0,Math.floor(cx/TS)),c1=Math.min(L.cols-1,Math.floor((cx+VW)/TS)+1),t=G.t;
  for(let tx=c0;tx<=c1;tx++){if(L.t[(ROWS-1)*L.cols+tx]||L.w[(ROWS-2)*L.cols+tx])continue;
    const x=tx*TS,y=16.4*TS+Math.sin(tx*.8+t*.05)*1.5;const g=ctx.createLinearGradient(0,y,0,ROWS*TS);g.addColorStop(0,'#ffd23f');g.addColorStop(.25,'#ff7a1f');g.addColorStop(1,'#a8200a');
    ctx.fillStyle=g;ctx.fillRect(x,y,TS+.5,ROWS*TS-y+20);ctx.fillStyle='rgba(255,240,150,.8)';ctx.fillRect(x+((t*.3+tx*5)%14),y+1,3,1.2);
    ctx.fillStyle='rgba(255,120,30,.18)';ctx.fillRect(x,y-14,TS+.5,14);}
}

/* ---------- Figuren ---------- */
function enemySpr(e,th){
  const f=e.k==='fly'||e.k==='fish'?(Math.floor(e.t/6)%2):(Math.floor(e.t/10)%2);
  switch(e.k){
    case 'walk':return spr(th.walker+f,18,16,c=>ENEMY_ART[th.walker](c,f));
    case 'spiky':return spr('spiky'+f,18,16,c=>spikyArt(c,f));
    case 'snail':if(e.st==='walk')return spr('snail'+th.shell[0]+th.hat+f,20,16,c=>snailArt(c,f,th));
      {const sf=e.st==='slide'?Math.floor(e.t/2)%4:0;return spr('shell'+th.shell[0]+sf,14,14,c=>shellArt(c,sf,th));}
    case 'fly':if(th.fly==='bee')return spr('bee'+f,18,16,c=>beeArt(c,f));if(th.fly==='bat')return spr('bat'+f,20,15,c=>batArt(c,f));return spr(th.fly+f,20,14,c=>birdArt(c,f,th.fly));
    case 'hop':{const j=e.on?0:1;return spr(th.hop+j,18,16,c=>frogArt(c,j,th.hop==='bunny'));}
    case 'fish':return spr(th.fish+f,18,12,c=>fishArt(c,f,th.fish));
  }
}
function drawEnemy(e,th){
  const sp=enemySpr(e,th);if(!sp)return;
  const cx=e.x+e.w/2,by=e.y+e.h+(e.k==='fly'?3:e.k==='fish'?1:0);
  if(e.dead===1){drawSpr(ctx,sp,cx,by,e.dir>0,1.25,.4);return;}
  if(e.dead===2){ctx.save();ctx.translate(cx,e.y+e.h/2);ctx.scale(1,-1);drawSpr(ctx,sp,0,sp.h/2,e.dir>0);ctx.restore();return;}
  let sx=1,sy=1;if(e.k==='snail'&&e.st==='shell'&&e.t>330){sx=1+Math.sin(e.t*.8)*.06;}
  if((e.k==='walk'||e.k==='spiky')&&e.on!==false){sy=1+Math.sin(e.t*.3)*.04;}
  drawShadow(cx,e.y+e.h,e.w*.5);
  drawSpr(ctx,sp,cx,by,e.k==='snail'&&e.st!=='walk'?false:e.dir>0,sx,sy);
}
function drawShadow(cx,by,w){
  if(waterAt(cx,by-2))return;
  // Boden suchen
  let ty=Math.floor(by/TS);for(let k=0;k<4&&ty<ROWS;k++,ty++){const t=tileAt(Math.floor(cx/TS),ty);if(solid(t)||t===8)break;}
  if(ty>=ROWS)return;const gy=ty*TS,d=gy-by;if(d>48)return;const a=.22*(1-d/48);
  ctx.fillStyle='rgba(20,0,30,'+a.toFixed(3)+')';ctx.beginPath();ctx.ellipse(cx,gy+.5,w*(1-d/96),2,0,0,7);ctx.fill();
}
function drawPlayer(){
  const p=P;
  if(p.inv>0&&(G.t>>2)%2&&!p.dead)return;
  let pal='pink';if(p.size===2)pal='bubble';if(p.star>0)pal=['gold','pink','bubble','gold'][(G.t>>2)%4];if(G.hs>0&&p.size>0&&G.t%4<2&&!p.dead)pal='white';
  const set=AXO[pal][p.size>0?1:0];let a=p.dead?'dead':p.anim;let fr;
  const arr=set[a]||set.idle;
  if(a==='idle'&&p.blinkT<8)fr=set.blink[0];else fr=arr[Math.floor(p.af)%arr.length];
  const cx=p.x+p.w/2-p.face*(p.size?2:1.5),by=p.y+p.h+(p.size?2:1.5);
  if(!p.dead)drawShadow(p.x+p.w/2,p.y+p.h,p.size?9:7);
  const sx=1/Math.sqrt(p.sq),sy=p.sq;let rot=0;
  if(p.spin>0)rot=(22-p.spin)/22*Math.PI*2*p.face;
  if(p.dead){ctx.save();ctx.translate(cx,by-8);ctx.rotate(Math.PI*.85);drawSpr(ctx,fr,0,8,false);ctx.restore();return;}
  if(p.size===2&&!p.star){ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(80,200,255,'+(.10+.05*Math.sin(G.t*.1)).toFixed(3)+')';ctx.beginPath();ctx.arc(cx,p.y+p.h/2,p.h*.9,0,7);ctx.fill();ctx.restore();}
  drawSpr(ctx,fr,cx,by,p.face<0,sx,sy,rot);
  if(p.spin>0){ctx.strokeStyle='rgba(255,220,240,'+(p.spin/22*.8).toFixed(2)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x+p.w/2,p.y+p.h/2,p.h*.9+4,G.t*.5,G.t*.5+4);ctx.stroke();}
}
function drawPlat(q,th){
  if(q.k==='move'){const sp=spr('plat48'+th.plat[0],48,7,c=>platArt(c,th,48));drawSpr(ctx,sp,q.x+24,q.y+7);}
  else if(q.k==='fall'){if(q.st==='gone')return;const sp=spr('fall'+th.plat[0],32,7,c=>fallArt(c,th));drawSpr(ctx,sp,q.x+16,q.y+7);}
  else if(q.k==='crush'){const sp=spr('crush'+th.hard[0],24,26,c=>crusherArt(c,th));const jx=q.st==='shake'?(G.t%4<2?-1:1):0;
    if(q.y>q.oy){ctx.strokeStyle='rgba(60,40,60,.6)';ctx.lineWidth=1.5;ctx.setLineDash([2,2]);ctx.beginPath();ctx.moveTo(q.x+12,q.oy);ctx.lineTo(q.x+12,q.y);ctx.stroke();ctx.setLineDash([]);}
    drawSpr(ctx,sp,q.x+12+jx,q.y+26);}
  else if(q.k==='spring'){const sp=q.t>0?spr('spring1',16,16,c=>ITEM_ART.spring1(c)):spr('spring0',16,16,c=>ITEM_ART.spring0(c));drawSpr(ctx,sp,q.x+8,q.y+12);}
}
function drawItem(it,th){
  if(it.gone)return;const t=G.t;let sp;
  if(it.k==='crystal'){const col=L.def.final?'#ffd166':th.crystal;sp=spr('bigcrys'+col,16,22,c=>{c.scale(16/12,22/14);shardArt(c,col);});
    glow(it.x+8,it.y+4,22,col);drawSpr(ctx,sp,it.x+8,it.y+16+Math.sin(t*.08)*2);return;}
  sp=spr(it.k,16,16,c=>ITEM_ART[it.k](c));
  ctx.save();if(it.rise>0){ctx.beginPath();ctx.rect(it.x-4,it.fromY-24,24,24);ctx.clip();}
  let rot=0;if(it.k==='star'){rot=Math.sin(t*.15)*.25;glow(it.x+7,it.y+7,14,'#ffe066');}
  if(it.k==='flower')glow(it.x+7,it.y+6,12,'#7fe7ff');
  drawSpr(ctx,sp,it.x+7,it.y+14+(it.k==='flower'?0:0),it.dir<0&&it.k!=='star',1,1,rot);ctx.restore();
}
function glow(x,y,r,col){ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,hexA(col,.45));g.addColorStop(1,hexA(col,0));ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();}
function hexA(h,a){if(h[0]!=='#')return h;const n=parseInt(h.slice(1),16);return 'rgba('+(n>>16)+','+((n>>8)&255)+','+(n&255)+','+a+')';}
function drawCoins(cx){
  const sp=spr('coin',12,14,c=>ITEM_ART.coin(c)),t=G.t;
  for(const c of L.coins){if(c.got||c.x<cx-10||c.x>cx+VW+10)continue;const s=Math.cos(t*.07+c.x*.05);drawSpr(ctx,sp,c.x,c.y+7,s<0,Math.max(.15,Math.abs(s)),1);}
}
function drawShards(th){
  for(const s of L.shards){if(s.got)continue;const sp=spr('shard'+th.crystal,12,14,c=>shardArt(c,th.crystal));const b=Math.sin(G.t*.06+s.id)*2;
    glow(s.x,s.y+b,16,th.crystal);drawSpr(ctx,sp,s.x,s.y+7+b,false,1,1,Math.sin(G.t*.05)*.15);}
}
function drawFlag(th){
  const f=L.flag;if(!f)return;
  const cs=spr('castle'+th.castle,64,56,c=>castleArt(c,th.castle));drawSpr(ctx,cs,f.x+70,f.bottom);
  ctx.fillStyle='#2a1230';ctx.fillRect(f.x-2,f.top,4,f.bottom-f.top);ctx.fillStyle='#e8ecf5';ctx.fillRect(f.x-1.2,f.top,2.4,f.bottom-f.top);
  ctx.fillStyle='#ffd166';ctx.beginPath();ctx.arc(f.x,f.top-2,4,0,7);ctx.fill();ctx.strokeStyle='#2a1230';ctx.lineWidth=1;ctx.stroke();
  const fy=f.top+4+f.fy,w=Math.sin(G.t*.12)*2;ctx.fillStyle='#ff5f95';ctx.beginPath();ctx.moveTo(f.x-1,fy);ctx.quadraticCurveTo(f.x-12,fy+4+w,f.x-22,fy+9);ctx.lineTo(f.x-1,fy+18);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(f.x-8,fy+9,2.6,0,7);ctx.fill();
  ctx.fillStyle=th.hard[2];ctx.fillRect(f.x-6,f.bottom-6,12,6);
}
function drawCps(){for(const c of L.cps){const sp=c.on?spr('cp1',16,25,c2=>ITEM_ART.cp1(c2)):spr('cp0',16,25,c2=>ITEM_ART.cp0(c2));drawSpr(ctx,sp,c.x+4,c.y);}}
function drawShot(s){
  if(s.k==='bub'){ctx.fillStyle='rgba(170,235,255,.3)';ctx.strokeStyle='rgba(230,250,255,.95)';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s.x-1.6,s.y-1.6,1.1,0,7);ctx.fill();return;}
  ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.rot||0);ctx.strokeStyle=OUT;ctx.lineWidth=1;
  if(s.bk==='nut'){ctx.fillStyle='#fff';ctx.fillRect(-1.6,-5.5,3.2,11);ctx.strokeRect(-1.6,-5.5,3.2,11);ctx.fillStyle='#e8344a';ctx.fillRect(-1.6,-3,3.2,2);ctx.fillRect(-1.6,1,3.2,2);}
  else if(s.bk==='wave'){ctx.rotate(-(s.rot||0));ctx.fillStyle='rgba(140,230,255,.85)';ctx.beginPath();ctx.ellipse(0,0,6,4,0,0,7);ctx.fill();ctx.stroke();}
  else if(s.bk==='frog'){ctx.fillStyle='#9fe8ff';ctx.beginPath();ctx.arc(0,0,4,0,7);ctx.fill();ctx.stroke();}
  else if(s.bk==='crab'){ctx.fillStyle='#ff9a5a';ctx.beginPath();ctx.arc(0,0,4,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.fillRect(-1,-2,2,1);}
  else{ctx.fillStyle='#2b2540';ctx.beginPath();ctx.ellipse(0,0,2.5,6,0,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#8a6bd9';ctx.fillRect(-.5,-4,1,8);}
  ctx.restore();
}
/* ---------- Bosse ---------- */
function bossArt(c,kind,st,f,dir){
  if(kind==='nut'){const w=st==='walk'||st==='charge'?(f%2?1.5:-1.5):0;
    RR(c,6+w,32,6,8,1,'#1d1d2a');RR(c,16-w,32,6,8,1,'#1d1d2a');RR(c,4,16,20,17,3,'#c93030');c.fillStyle='#ffd166';c.fillRect(4,24,20,2.4);c.fillRect(13,16,2,17);
    for(let k=0;k<3;k++)C(c,10,19+k*4,.9,'#ffd166');RR(c,1,17,4,12,2,'#1b3a8a');RR(c,23,17,4,12,2,'#1b3a8a');
    RR(c,6,7,16,11,3,'#f3c9a0');RR(c,6,13,16,6,2,'#f4f4f4');RR(c,9,14.5,10,2.4,1,'#3a1a1a');for(let k=0;k<4;k++){c.fillStyle='#fff';c.fillRect(9.6+k*2.4,14.5,1.4,1.2);}
    C(c,11,10.5,1.4,'#1d1027');C(c,17,10.5,1.4,'#1d1027');LN(c,9,8,13,9,'#3a2a1a',1);LN(c,19,8,15,9,'#3a2a1a',1);
    RR(c,5,-3,18,11,2,'#c93030');RR(c,5,6,18,2,1,'#ffd166');RR(c,12,-8,4,6,1,'#ffd166');C(c,14,-8,2,'#ff4d6d');
    c.save();c.translate(dir>0?26:2,24);c.rotate(st==='throw'?-1:0);RR(c,-1.5,-16,3,20,1,'#ffd166');RR(c,-3,-19,6,4,1,'#e8e8f0');c.restore();}
  else if(kind==='frog'){const j=st==='hop'?1:0;
    E(c,6,28,7,3,'#3f9a3c');E(c,34,28,7,3,'#3f9a3c');c.fillStyle=lg(c,6,30,['#7fdc6a','#4fa84a']);E(c,20,20-j*2,17,11+j*2);E(c,20,24,11,6,'#d9f0a8');
    for(const x of [11,29]){C(c,x,7-j*3,6,'#5fbf5a');C(c,x,7-j*3,4,'#fff');C(c,x+(dir>0?1:-1),7.5-j*3,1.8,'#111');}
    LN(c,12,18,28,18,'#2a6b2e',1);RR(c,4,-6-j*3,32,3.5,1,'#d9362f');RR(c,8,-9.5-j*3,24,3.5,1,'#d9362f');RR(c,18,-14-j*3,4,5,1,'#ffd166');
    C(c,14,13,1.2,'#3f9a3c');C(c,26,13,1.2,'#3f9a3c');}
  else if(kind==='crab'){const o=Math.sin(f*1.57)*2;
    for(let k=0;k<3;k++){LN(c,12+k*3,24,6+k*3-o,30,'#c43a24',1.6);LN(c,32-k*3,24,38-k*3+o,30,'#c43a24',1.6);}
    c.fillStyle=lg(c,8,28,['#ff7a5a','#e0472f']);E(c,22,19,17,9);E(c,22,23,11,4,'#ff9a78');
    for(const sd of [-1,1]){c.save();c.translate(22+sd*20,8+o);c.rotate(sd*.3);E(c,0,0,7,6,'#ef5a3c');PG(c,[sd*1,-4,sd*8,-9,sd*6,-1],'#ef5a3c');c.restore();}
    LN(c,17,12,16,5,'#c43a24',1.2);LN(c,27,12,28,5,'#c43a24',1.2);C(c,16,4,2.6,'#fff');C(c,28,4,2.6,'#fff');C(c,16.5+dir*.6,4,1.2,'#111');C(c,28.5+dir*.6,4,1.2,'#111');
    RR(c,13,-6,18,4,1,'#2a2a3a');RR(c,16,-11,12,6,2,'#2a2a3a');C(c,22,-8,1.6,'#fff');LN(c,14,20,30,20,'#a82a18',1);}
  else{const fl=st==='tired'?0:Math.sin(f*1.57);
    c.fillStyle='#2b2540';for(const sd of [-1,1]){c.beginPath();c.moveTo(20+sd*5,14);c.lineTo(20+sd*24,4-fl*9);c.lineTo(20+sd*21,16);c.lineTo(20+sd*14,22);c.closePath();c.fill();}
    c.fillStyle=lg(c,8,34,['#4a4068','#2b2540']);E(c,20,21,12,11);E(c,20,25,7,5,'#4a4068');
    E(c,20+dir*6,11,8,7,'#2b2540');PG(c,[20+dir*12,9,20+dir*21,12,20+dir*12,15],'#e8b43c');C(c,20+dir*8,9.5,2,'#ff4a5c');C(c,20+dir*8.5,9,.7,'#fff');
    RR(c,12,0,16,4,1,'#ffd166');for(let k=0;k<3;k++)PG(c,[13+k*6,0,15+k*6,-5,17+k*6,0],'#ffd166');C(c,20,1.5,1.3,'#ff4d6d');
    PG(c,[14,31,12,35,17,32],'#e8b43c');PG(c,[22,31,20,35,25,32],'#e8b43c');PG(c,[7,22,0,30,9,28],'#3b3458');}
}
function drawBoss(b){
  if(b.gone)return;if(b.inv>0&&(G.t>>2)%2&&!b.dead)return;
  const f=Math.floor(b.t/8)%4,dk=b.dir>0?1:-1;
  const key='boss'+b.kind+b.st+f+dk;
  const sp=spr(key,b.w,b.h,c=>bossArt(c,b.kind,b.st,f,dk),1.2);
  const jx=b.dead?(Math.random()-.5)*3:0;
  drawShadow(b.x+b.w/2,b.y+b.h,b.w*.45);
  const sq=b.st==='tired'?.9:1;
  drawSpr(ctx,sp,b.x+b.w/2+jx,b.y+b.h,false,1/sq,sq);
}
/* ---------- Partikel ---------- */
function drawParts(front){
  for(const q of parts){
    const a=Math.min(1,q.life/(q.max*.5));
    if(q.k==='txt'){hudText(q.txt,q.x,q.y,7,q.col,'center',a);continue;}
    ctx.globalAlpha=a;
    if(q.add)ctx.globalCompositeOperation='lighter';
    switch(q.k){
      case 'puff':ctx.fillStyle=q.col;ctx.beginPath();ctx.arc(q.x,q.y,q.size*(1.4-a*.4),0,7);ctx.fill();break;
      case 'star':ctx.fillStyle=q.col;ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.rot);const s=q.size*a+.5;ctx.fillRect(-s,-.5,s*2,1);ctx.fillRect(-.5,-s,1,s*2);ctx.restore();break;
      case 'ring':ctx.strokeStyle=q.col;ctx.lineWidth=2*a;ctx.beginPath();ctx.arc(q.x,q.y,q.size*(1.2-a*.9),0,7);ctx.stroke();break;
      case 'debris':ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.rot);ctx.fillStyle=q.col;ctx.fillRect(-q.size/2,-q.size/2,q.size,q.size);ctx.strokeStyle=OUT;ctx.lineWidth=.8;ctx.strokeRect(-q.size/2,-q.size/2,q.size,q.size);ctx.restore();break;
      case 'coin':{const sp=spr('coin',12,14,c=>ITEM_ART.coin(c));drawSpr(ctx,sp,q.x,q.y+7,false,Math.abs(Math.cos(q.life*.4)),1);break;}
      case 'bub':ctx.strokeStyle=q.col;ctx.lineWidth=.8;ctx.beginPath();ctx.arc(q.x+Math.sin(q.life*.2)*1.5,q.y,q.size,0,7);ctx.stroke();break;
      default:ctx.fillStyle=q.col;ctx.fillRect(q.x-q.size/2,q.y-q.size/2,q.size,q.size);
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
}
const WX=[];for(let i=0;i<80;i++)WX.push({x:Math.random()*800,y:Math.random()*VH,z:Math.random(),ph:Math.random()*6.28});
function drawWeather(th,cx,cy){
  const w=th.weather;if(w==='none')return;const t=G.t;
  for(const q of WX){
    const par=.3+q.z*.7;let sx=((q.x-cx*par)%VW+VW)%VW,sy;
    if(w==='ember'){q.y-=.25+q.z*.5;if(q.y<-5)q.y=VH+5;sy=q.y;ctx.fillStyle=q.z>.5?'#ffcf5a':'#ff6b3d';ctx.globalAlpha=.85;ctx.fillRect(sx+Math.sin(t*.03+q.ph)*5,sy,1.3+q.z*1.2,1.3+q.z*1.2);ctx.globalAlpha=1;continue;}
    q.y+=w==='snow'?.3+q.z*.8:w==='leaf'?.45+q.z*.6:w==='petal'?.35+q.z*.5:w==='wisp'?-.15:0;
    if(q.y>VH+5)q.y=-5;if(q.y<-5)q.y=VH+5;sy=(q.y-cy*par*.3+VH*2)%VH;sx+=Math.sin(t*.025+q.ph)*(w==='snow'?4:9);
    if(w==='snow'){ctx.fillStyle='rgba(255,255,255,'+(.45+q.z*.55).toFixed(2)+')';ctx.beginPath();ctx.arc(sx,sy,.6+q.z*1.5,0,7);ctx.fill();}
    else if(w==='petal'){ctx.fillStyle=q.z>.5?'#ffc2d8':'#ff8fb5';ctx.save();ctx.translate(sx,sy);ctx.rotate(t*.04+q.ph);ctx.beginPath();ctx.ellipse(0,0,2.4,1.3,0,0,7);ctx.fill();ctx.restore();}
    else if(w==='leaf'){ctx.fillStyle=['#e2761b','#b3411a','#f0b323'][(q.ph*10|0)%3];ctx.save();ctx.translate(sx,sy);ctx.rotate(t*.05+q.ph);ctx.beginPath();ctx.ellipse(0,0,3,1.6,0,0,7);ctx.fill();ctx.restore();}
    else if(w==='sparkle'){const a=.3+.7*Math.abs(Math.sin(t*.05+q.ph));ctx.fillStyle='rgba(255,220,130,'+a.toFixed(2)+')';ctx.fillRect(sx,sy,1.6,1.6);}
    else if(w==='wisp'){const a=.2+.5*Math.abs(Math.sin(t*.03+q.ph));ctx.fillStyle='rgba(190,255,220,'+a.toFixed(2)+')';ctx.beginPath();ctx.arc(sx,sy,1+q.z,0,7);ctx.fill();}
  }
}

/* ---------- HUD ---------- */
function hudText(s,x,y,size,col='#fff',align='left',alpha=1){
  ctx.globalAlpha=alpha;ctx.font='700 '+size+'px Fredoka, "Trebuchet MS", system-ui, sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
  ctx.lineWidth=size*.32;ctx.strokeStyle='rgba(42,18,48,.9)';ctx.lineJoin='round';ctx.strokeText(s,x,y);ctx.fillStyle=col;ctx.fillText(s,x,y);
  ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.globalAlpha=1;
}
function drawHUD(){
  const th=L.th,pad=10,top=11;
  // Leben
  const head=AXO.pink[0].idle[0];drawSpr(ctx,head,pad+8,top+7,false,.62);hudText('×'+G.lives,pad+20,top+1,10);
  // Münzen
  const cs=spr('coin',12,14,c=>ITEM_ART.coin(c));const cb=G.coinBump>0?1+G.coinBump*.03:1;drawSpr(ctx,cs,pad+62,top+6,false,.75*cb,.75*cb);hudText(String(G.coins).padStart(2,'0'),pad+70,top+1,10);
  // Kristallsplitter
  for(let i=0;i<3;i++){const got=G.lvShards&(1<<i);const sp=spr('shard'+th.crystal,12,14,c=>shardArt(c,th.crystal));
    ctx.globalAlpha=got?1:.3;drawSpr(ctx,sp,pad+104+i*12,top+6,false,.7);ctx.globalAlpha=1;}
  // Punkte
  hudText(String(G.score).padStart(7,'0'),VW-58,top+1,9,'#ffe9a8','right');
  // Boss
  const b=L.boss;
  if(b&&b.active&&!b.gone){const w=Math.min(160,VW*.4),x=VW/2-w/2,y=VH-20;hudText(b.name,VW/2,y-8,8,'#ffb3c0','center');
    ctx.fillStyle='rgba(30,10,40,.75)';RR(ctx,x-2,y-2,w+4,9,4);ctx.fillStyle='#ff4d6d';RR(ctx,x,y,Math.max(0,w*b.hp/b.max),5,2.5);ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(x+2,y+1,Math.max(0,w*b.hp/b.max-4),1.2);}
  if(G.card>0){const a=Math.min(1,G.card/25,(170-G.card)/15);const d=L.def;
    ctx.globalAlpha=a*.55;ctx.fillStyle='#14082a';ctx.fillRect(0,VH*.3,VW,52);ctx.globalAlpha=1;
    hudText('Welt '+d.id,VW/2,VH*.3+16,10,'#ffd166','center',a);hudText(d.name,VW/2,VH*.3+36,16,'#fff','center',a);}
  if(G.bossIntro>0){const a=Math.min(1,G.bossIntro/20);hudText(b?b.name:'',VW/2,VH*.36,14,'#ff9aac','center',a);}
}
