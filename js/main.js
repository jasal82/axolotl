'use strict';
/* ================= Ablauf, Eingabe, Menüs ================= */
const $=s=>document.querySelector(s);
const SAVE={d:{unlocked:0,shards:[],best:0,music:true,sfx:true,vib:true,ctrl:'joy',cur:0,seen:{}},
  load(){try{const s=localStorage.getItem('axel-save-v2');if(s)Object.assign(this.d,JSON.parse(s));}catch(e){}},
  store(){try{localStorage.setItem('axel-save-v2',JSON.stringify(this.d));}catch(e){}}};
SAVE.load();setAudio(SAVE.d.music,SAVE.d.sfx);

/* ---------- Sichere Ränder ---------- */
const SA={l:0,r:0,t:0,b:0};
function readSA(){const s=getComputedStyle($('#sa'));SA.t=parseFloat(s.paddingTop)||0;SA.r=parseFloat(s.paddingRight)||0;SA.b=parseFloat(s.paddingBottom)||0;SA.l=parseFloat(s.paddingLeft)||0;}

/* ---------- Touch-Steuerung ---------- */
const T={joy:null,jump:new Set(),act:new Set(),dir:new Map(),lastTouch:0};
function btnA(){const r=Math.min(50,CH_*.13);return {x:CW-SA.r-r-26,y:CH_-SA.b-r-22,r};}
function btnB(){const a=btnA(),r=a.r*.78;return {x:a.x-a.r-r-26,y:a.y+a.r-r-6,r};}
function joyR(){return Math.min(56,CH_*.14);}
function joyHome(){const R=joyR();return {x:SA.l+R+34,y:CH_-SA.b-R-26};}
function refreshIN(){
  if(SAVE.d.ctrl==='btn'){let x=0;for(const v of T.dir.values())x+=v;IN.x=clamp(x,-1,1);IN.down=false;}
  else if(T.joy){const j=T.joy,R=joyR();let dx=j.x-j.ox,dy=j.y-j.oy;IN.x=clamp(dx/R,-1,1);if(Math.abs(IN.x)<.16)IN.x=0;IN.down=dy/R>.6&&Math.abs(dx)<R*.6;}
  else if(!KEY.l&&!KEY.r){IN.x=0;IN.down=KEY.d;}
  IN.jump=T.jump.size>0||KEY.j;IN.act=T.act.size>0||KEY.a;
}
function ptrDown(e){
  e.preventDefault();audioInit();T.lastTouch=performance.now();
  if(G.mode==='map'){mapTap(e.clientX,e.clientY);return;}
  if(G.mode!=='play'||G.paused)return;
  try{cv.setPointerCapture(e.pointerId);}catch(_){}
  const x=e.clientX,y=e.clientY,id=e.pointerId;
  if(x<CW*.45){
    if(SAVE.d.ctrl==='btn'){T.dir.set(id,x<SA.l+CW*.2?-1:1);}
    else if(!T.joy){let ox=x,oy=y;T.joy={id,ox,oy,x,y};}
  }else{
    const b=btnB();if(Math.hypot(x-b.x,y-b.y)<b.r*1.45){T.act.add(id);IN.actP=true;vib(8);}
    else{T.jump.add(id);IN.jumpP=true;vib(6);}
  }
  refreshIN();
}
function ptrMove(e){
  if(G.mode!=='play')return;const id=e.pointerId;
  if(T.joy&&T.joy.id===id){const j=T.joy,R=joyR();j.x=e.clientX;j.y=e.clientY;const dx=j.x-j.ox,dy=j.y-j.oy,d=Math.hypot(dx,dy);
    if(d>R*1.15){j.ox=j.x-dx/d*R*1.15;j.oy=j.y-dy/d*R*1.15;}}
  if(T.dir.has(id))T.dir.set(id,e.clientX<SA.l+CW*.2?-1:1);
  refreshIN();
}
function ptrUp(e){const id=e.pointerId;if(T.joy&&T.joy.id===id)T.joy=null;T.jump.delete(id);T.act.delete(id);T.dir.delete(id);refreshIN();}
cv.addEventListener('pointerdown',ptrDown);cv.addEventListener('pointermove',ptrMove);
cv.addEventListener('pointerup',ptrUp);cv.addEventListener('pointercancel',ptrUp);cv.addEventListener('lostpointercapture',ptrUp);
cv.addEventListener('contextmenu',e=>e.preventDefault());
function clearInput(){T.joy=null;T.jump.clear();T.act.clear();T.dir.clear();for(const k in KEY)KEY[k]=false;IN.x=0;IN.jump=IN.act=IN.jumpP=IN.actP=IN.down=false;}
/* Tastatur */
const KEY={l:false,r:false,j:false,a:false,d:false,run:false};
const KMAP={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowDown:'d',KeyS:'d',Space:'j',ArrowUp:'j',KeyW:'j',KeyZ:'j',KeyX:'a',KeyK:'a',ShiftLeft:'run',ShiftRight:'run'};
addEventListener('keydown',e=>{
  if(e.code==='Escape'||e.code==='KeyP'){if(G.mode==='play')togglePause();return;}
  const k=KMAP[e.code];if(!k)return;audioInit();e.preventDefault();if(e.repeat)return;
  if(G.mode==='map'){if(k==='l')mapStep(-1);if(k==='r')mapStep(1);if(k==='j')mapPlay();return;}
  if(k==='j')IN.jumpP=true;if(k==='a')IN.actP=true;KEY[k]=true;keyAxis();refreshIN();
});
addEventListener('keyup',e=>{const k=KMAP[e.code];if(!k)return;KEY[k]=false;keyAxis();refreshIN();});
function keyAxis(){if(KEY.l||KEY.r){IN.x=((KEY.r?1:0)-(KEY.l?1:0))*(KEY.run?1:.7);}else if(!T.joy&&!T.dir.size)IN.x=0;}

/* ---------- Vollbild ---------- */
function isStandalone(){return matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: standalone)').matches||navigator.standalone;}
function canFS(){return !!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)&&!isStandalone();}
function goFullscreen(){
  const el=document.documentElement;try{const p=(el.requestFullscreen||el.webkitRequestFullscreen).call(el,{navigationUI:'hide'});
    if(p&&p.then)p.then(()=>{try{screen.orientation.lock('landscape').catch(()=>{});}catch(_){}}).catch(()=>{});}catch(e){}
}

/* ---------- Bildschirme ---------- */
function screenHTML(html,cls=''){const s=$('#screen');s.innerHTML='<div class="card '+cls+'">'+html+'</div>';s.hidden=false;s.scrollTop=0;}
function hideScreen(){$('#screen').hidden=true;}
$('#screen').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;audioInit();SFX.select();const f=ACT[b.dataset.a];if(f)f(b.dataset.v,b);});
let storyQ=null;
function story(pages,done,last='Weiter'){storyQ={pages:pages.slice(),done,last};storyNext();}
function storyNext(){const q=storyQ;if(!q)return;const p=q.pages.shift();if(!p){storyQ=null;q.done();return;}
  screenHTML(`<div class="eyebrow">Geschichte</div><h2>${p.h}</h2><p>${p.t}</p><button class="btn" data-a="story">${q.pages.length?'Weiter':q.last}</button>`,'story');}
function setUI(mode){
  $('#bPause').hidden=mode!=='play';$('#mapbar').hidden=mode!=='map';
}
function titleScreen(){
  G.mode='title';setUI('title');music('title');musicWater(false);clearInput();
  const fsBtn=canFS()&&matchMedia('(pointer:coarse)').matches?'<button class="btn alt" data-a="fs">Vollbild</button>':'';
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)&&!isStandalone();
  screenHTML(`<div class="logo"><span>Axel</span><small>der Axolotl</small></div>
    <p class="tag">Das Abenteuer der vier Zeitkristalle</p>
    <div class="row"><button class="btn big" data-a="play">${SAVE.d.unlocked>0?'Weiterspielen':'Spielen'}</button>${fsBtn}<button class="btn alt" data-a="settings">Einstellungen</button></div>
    ${ios?'<p class="hint">Für echtes Vollbild: im Safari „Teilen“ → „Zum Home-Bildschirm“.</p>':''}`,'title');
}
function settingsScreen(back){
  const d=SAVE.d,on=v=>v?'an':'aus';
  screenHTML(`<h2>Einstellungen</h2>
   <div class="opts">
    <button class="opt" data-a="tog" data-v="music"><span>Musik</span><b>${on(d.music)}</b></button>
    <button class="opt" data-a="tog" data-v="sfx"><span>Soundeffekte</span><b>${on(d.sfx)}</b></button>
    <button class="opt" data-a="tog" data-v="vib"><span>Vibration</span><b>${on(d.vib)}</b></button>
    <button class="opt" data-a="tog" data-v="ctrl"><span>Laufen</span><b>${d.ctrl==='joy'?'Joystick':'Pfeiltasten'}</b></button>
    <button class="opt" data-a="reset"><span>Spielstand löschen</span><b>…</b></button>
   </div><button class="btn" data-a="${back}">Zurück</button>`);
}
function pauseScreen(){
  screenHTML(`<h2>Pause</h2><div class="col"><button class="btn" data-a="resume">Weiter</button><button class="btn alt" data-a="restart">Level neu starten</button>
    <button class="btn alt" data-a="tomap">Zur Weltkarte</button><button class="btn alt" data-a="psettings">Einstellungen</button></div>`);
}
const ACT={
  play(){if(!SAVE.d.seen.intro){SAVE.d.seen.intro=1;SAVE.store();hideScreen();story(STORY_INTRO,()=>toMap(),'Los geht’s');}else toMap();},
  fs(){goFullscreen();},
  settings(){settingsScreen('title');},
  psettings(){settingsScreen('pause');},
  pause(){pauseScreen();},
  title(){titleScreen();},
  tog(v){const d=SAVE.d;if(v==='ctrl')d.ctrl=d.ctrl==='joy'?'btn':'joy';else d[v]=!d[v];setAudio(d.music,d.sfx);SAVE.store();
    const back=G.mode==='play'?'pause':'title';settingsScreen(back);},
  reset(v,b){if(b.dataset.sure){SAVE.d.unlocked=0;SAVE.d.shards=[];SAVE.d.best=0;SAVE.d.cur=0;SAVE.d.seen={};SAVE.store();titleScreen();}else{b.dataset.sure=1;b.querySelector('b').textContent='Sicher? Nochmal tippen';}},
  story(){storyNext();},
  resume(){G.paused=false;hideScreen();clearInput();},
  restart(){G.paused=false;hideScreen();G.lives=Math.max(G.lives,3);beginLevel(G.idx);},
  tomap(){G.paused=false;toMap();},
  next(){const d=LV[G.idx];if(d.after){story(d.after,()=>{if(d.final)endingScreen();else toMap(true);});}else toMap(true);},
  again(){beginLevel(G.idx);},
  continue(){G.lives=5;beginLevel(G.idx);},
};
function togglePause(){if(G.mode!=='play')return;if(G.paused){ACT.resume();return;}if(P&&(P.dead||P.win))return;G.paused=true;clearInput();pauseScreen();}
$('#bPause').addEventListener('click',()=>{audioInit();togglePause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='play'&&!G.paused)togglePause();});
document.addEventListener('gesturestart',e=>e.preventDefault());

/* ---------- Level-Ablauf ---------- */
function startLevel(idx){
  G.idx=idx;SAVE.d.cur=idx;SAVE.store();const d=LV[idx];
  if(d.intro&&!SAVE.d.seen['l'+idx]){SAVE.d.seen['l'+idx]=1;SAVE.store();story(d.intro,()=>beginLevel(idx),'Los!');return;}
  beginLevel(idx);
}
function beginLevel(idx){
  G.idx=idx;const d=LV[idx];L=buildLevel(d);P=newPlayer(2*TS,GY*TS);parts=[];G.lvShards=0;G.card=170;G.paused=false;G.hs=0;G.shake=0;G.bossIntro=0;
  G.levelStart={coins:G.coins,score:G.score};
  hideScreen();G.mode='play';setUI('play');clearInput();music(L.th.music);musicWater(false);updateCamera(true);iris('in');
}
function respawn(){
  const cp=L.cp,got=G.lvShards,d=L.def;
  L=buildLevel(d);L.cp=cp;for(const s of L.shards)if(got&(1<<s.id))s.got=1;
  if(cp)for(const c of L.cps)if(c.x<=cp.x)c.on=true;
  P=newPlayer(cp?cp.x-6:2*TS,cp?cp.y:GY*TS);parts=[];G.card=0;G.hs=0;music(L.th.music);musicWater(false);updateCamera(true);iris('in');clearInput();
}
function afterDeath(){
  iris('out',()=>{G.lives--;if(G.lives<=0){gameOver();return;}respawn();});
}
function gameOver(){
  G.mode='over';setUI('over');music(null);
  screenHTML(`<h2>Game Over</h2><p>Axel braucht eine kleine Pause. Der Kristall wartet auf ihn.</p>
    <div class="row"><button class="btn" data-a="continue">Nochmal (5 Leben)</button><button class="btn alt" data-a="tomap">Zur Weltkarte</button></div>`);
}
function finishLevel(){
  iris('out',()=>{
    const d=LV[G.idx];G.mode='clear';setUI('clear');music(null);
    SAVE.d.unlocked=Math.max(SAVE.d.unlocked,Math.min(G.idx+1,LV.length-1));if(G.idx===LV.length-1)SAVE.d.done=1;
    SAVE.d.shards[G.idx]=(SAVE.d.shards[G.idx]||0)|G.lvShards;SAVE.d.best=Math.max(SAVE.d.best,G.score);SAVE.store();
    const sh=[0,1,2].map(i=>`<i class="sh ${G.lvShards&(1<<i)?'on':''}"></i>`).join('');
    screenHTML(`<div class="eyebrow">Welt ${d.id}</div><h2>${d.boss?'Boss besiegt!':'Geschafft!'}</h2><p class="lvname">${d.name}</p>
      <div class="stats"><div><span>Münzen</span><b>${G.coins}</b></div><div><span>Punkte</span><b>${G.score}</b></div><div><span>Kristallsplitter</span><b class="shs">${sh}</b></div></div>
      <div class="row"><button class="btn" data-a="next">Weiter</button><button class="btn alt" data-a="again">Nochmal</button></div>`);
  });
}
function endingScreen(){
  G.mode='ending';setUI('ending');music('ending');
  let tot=0;for(let i=0;i<LV.length;i++){const m=SAVE.d.shards[i]||0;tot+=(m&1)+((m>>1)&1)+((m>>2)&1);}
  screenHTML(`<div class="logo small"><span>Ende</span></div><h2>Fröhliche Weihnachten!</h2><p>Du hast alle vier Zeitkristalle zurückgebracht.</p>
    <div class="stats"><div><span>Punkte</span><b>${G.score}</b></div><div><span>Kristallsplitter</span><b>${tot} / ${LV.length*3}</b></div></div>
    <p class="sub">Sammle alle Splitter, wenn du magst. Jedes Level lässt sich auf der Weltkarte erneut spielen.</p><button class="btn" data-a="title">Zum Titel</button>`);
}

/* ---------- Blende ---------- */
function iris(dir,cb){G.iris={dir,t:0,dur:dir==='out'?34:28,cb};}
function irisStep(){const r=G.iris;if(!r)return;r.t++;if(r.t>=r.dur){G.iris=null;if(r.cb)r.cb();}}
function drawIris(){
  const r=G.iris;if(!r)return;const k=r.t/r.dur,f=r.dir==='out'?1-k:k;
  const px=P&&L?(P.x+P.w/2-cam.x)*SC:cv.width/2,py=P&&L?(P.y+P.h/2-cam.y)*SC:cv.height/2;
  const R=Math.hypot(cv.width,cv.height)*f*f;
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#14081f';ctx.beginPath();ctx.rect(0,0,cv.width,cv.height);ctx.arc(px,py,Math.max(0,R),0,7,true);ctx.fill('evenodd');
}

/* ---------- Weltkarte ---------- */
const MAPW=1520;
const MAP={c:null,nodes:[],ax:0,ay:0,cur:0,path:[],cam:0,face:1,af:0,walking:false,bob:0};
const MAPSEASON=[
 {sky:['#22306e','#8aa8e0'],far:'#5a6eb0',gr:['#eef5ff','#c9dbf2'],deco:['xtree','house','pine','snowman','pine','gingerhouse','cane']},
 {sky:['#6cbcef','#ffe6ef'],far:'#9fc8e8',gr:['#a8de8c','#86c56c'],deco:['cherry','torii','bamboo','lantern','cherry','rock']},
 {sky:['#2aa6f0','#e6f8ff'],far:'#56c1ee',gr:['#f5e2a6','#e8c877'],deco:['palm','umbrella','palm','tiki','rock','shell']},
 {sky:['#5a2a5a','#f2a060'],far:'#8a4a5a',gr:['#d99248','#b8702c'],deco:['otree','mush','pumpkin','tomb','deadtree','otree']}];
function buildMap(){
  const N=[];for(let w=0;w<4;w++){const ids=LV.map((l,i)=>l.world===w?i:-1).filter(i=>i>=0);
    ids.forEach((id,j)=>{const n=ids.length;N[id]={x:80+w*370+j*(270/(n-1)),y:j===n-1?122:(j%2?112:150),boss:!!LV[id].boss};});}
  MAP.nodes=N;
  const R=2,c=mkC(MAPW*R,VH*R),x=c.getContext('2d');x.setTransform(R,0,0,R,0,0);x.lineJoin='round';
  for(let w=0;w<4;w++){
    const S=MAPSEASON[w],x0=w*370-(w?50:0),x1=w===3?MAPW:(w+1)*370+10,rw=x1-x0;
    const rc=mkC(rw*R,VH*R),r=rc.getContext('2d');r.setTransform(R,0,0,R,0,0);r.lineJoin='round';
    r.fillStyle=lg(r,0,96,S.sky);r.fillRect(0,0,rw,100);
    r.fillStyle=S.far;r.beginPath();r.moveTo(0,100);for(let xx=0;xx<=rw;xx+=6)r.lineTo(xx,88-Math.abs(Math.sin((xx+x0)*.018))*26-Math.sin((xx+x0)*.05)*5);r.lineTo(rw,100);r.fill();
    if(w===2){r.fillStyle='#3aa9e0';r.fillRect(0,86,rw,12);}
    r.fillStyle=lg(r,92,VH,S.gr);r.fillRect(0,92,rw,VH-92);
    for(let k=0;k<60;k++){r.fillStyle='rgba(255,255,255,.12)';r.beginPath();r.ellipse(hs(k+w*99)*rw,100+hs(k*3+w)*100,6+hs(k)*14,2,0,0,7);r.fill();}
    const items=[];for(let k=0;k<12;k++){const yy=hs(k*7+w*31)<.5?94+hs(k+w)*6:178+hs(k*5+w)*24;items.push([20+k*(rw-40)/12+(hs(k*11+w)-.5)*20,yy,S.deco[k%S.deco.length],k]);}
    items.sort((a,b)=>a[1]-b[1]);for(const [xx,yy,kind,k] of items)DECO[kind](r,xx,yy,yy<120?.5:.72,k);
    if(w>0){r.globalCompositeOperation='destination-in';const g=r.createLinearGradient(0,0,70,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,1)');r.fillStyle=g;r.fillRect(0,0,rw,VH);r.globalCompositeOperation='source-over';}
    x.drawImage(rc,x0,0,rw,VH);
  }
  DECO.clock(x,MAPW-40,120,1.3);
  MAP.c=c;
}
function toMap(advance){
  if(!MAP.c)buildMap();
  G.mode='map';setUI('map');hideScreen();music('map');musicWater(false);clearInput();
  let cur=clamp(SAVE.d.cur||0,0,SAVE.d.unlocked);
  if(advance&&G.idx+1<=SAVE.d.unlocked&&G.idx+1<LV.length)cur=G.idx;
  MAP.cur=cur;MAP.ax=MAP.nodes[cur].x;MAP.ay=MAP.nodes[cur].y;MAP.path=[];
  if(advance&&G.idx+1<=SAVE.d.unlocked&&G.idx+1<LV.length)mapGo(G.idx+1);
  MAP.cam=clamp(MAP.ax-VW/2,0,MAPW-VW);updateMapBar();iris('in');
}
function updateMapBar(){
  const i=MAP.cur,d=LV[i],m=SAVE.d.shards[i]||0;
  $('#mbWorld').textContent='Welt '+(d.world+1)+' · '+WORLDS[d.world].name;
  $('#mbName').textContent=d.id+'  '+d.name+(d.boss?'  ★':'');
  $('#mbShards').innerHTML=[0,1,2].map(k=>`<i class="sh ${m&(1<<k)?'on':''}"></i>`).join('');
}
function mapGo(target){if(target<0||target>SAVE.d.unlocked||target>=LV.length)return;MAP.path=[];const s=Math.sign(target-MAP.cur);for(let i=MAP.cur+s;s&&i!==target+s;i+=s)MAP.path.push(i);}
function mapStep(d){if(MAP.path.length)return;mapGo(MAP.cur+d);if(MAP.path.length)SFX.tick();}
function mapPlay(){if(MAP.path.length||G.iris)return;SFX.select();const i=MAP.cur;iris('out',()=>startLevel(i));}
function mapTap(cx,cy){
  const mx=cx/CW*VW+MAP.cam,my=cy/CH_*VH;
  for(let i=0;i<MAP.nodes.length;i++){const n=MAP.nodes[i];if(Math.hypot(mx-n.x,my-n.y)<18){if(i===MAP.cur&&!MAP.path.length)mapPlay();else if(i<=SAVE.d.unlocked){mapGo(i);SFX.tick();}return;}}
}
function mapUpdate(){
  G.t++;
  if(MAP.path.length){const n=MAP.nodes[MAP.path[0]],dx=n.x-MAP.ax,dy=n.y-MAP.ay,d=Math.hypot(dx,dy);MAP.face=dx>=0?1:-1;MAP.af+=.25;
    if(d<2.4){MAP.ax=n.x;MAP.ay=n.y;MAP.cur=MAP.path.shift();updateMapBar();SAVE.d.cur=MAP.cur;SAVE.store();if(!MAP.path.length)SFX.tick();}else{MAP.ax+=dx/d*2.4;MAP.ay+=dy/d*2.4;}}
  else if(Math.abs(IN.x)>.5&&G.t%2===0){}
  MAP.cam+=(clamp(MAP.ax-VW/2,0,Math.max(0,MAPW-VW))-MAP.cam)*.1;
}
function drawMap(){
  ctx.setTransform(SC,0,0,SC,0,0);ctx.fillStyle='#14081f';ctx.fillRect(0,0,VW,VH);
  const cx=Math.round(MAP.cam*SC)/SC;ctx.drawImage(MAP.c,-cx,0,MAPW,VH);
  ctx.setTransform(SC,0,0,SC,-cx*SC,0);
  const N=MAP.nodes,un=SAVE.d.unlocked;
  // Weg
  for(let i=0;i<N.length-1;i++){const a=N[i],b=N[i+1],open=i+1<=un;
    ctx.lineCap='round';ctx.strokeStyle='rgba(42,18,48,.65)';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+14,b.x,b.y);ctx.stroke();
    ctx.strokeStyle=open?'#fff1c8':'rgba(255,255,255,.35)';ctx.lineWidth=7;ctx.stroke();
    ctx.setLineDash([3,6]);ctx.strokeStyle=open?'#d9a85a':'rgba(120,100,120,.5)';ctx.lineWidth=2;ctx.stroke();ctx.setLineDash([]);}
  // Knoten
  for(let i=0;i<N.length;i++){const n=N[i],done=i<un||(i===un&&SAVE.d.done&&i===LV.length-1),open=i<=un;const r=n.boss?11:8;
    ctx.fillStyle='rgba(42,18,48,.85)';ctx.beginPath();ctx.ellipse(n.x,n.y+3,r+3,(r+3)*.6,0,0,7);ctx.fill();
    ctx.fillStyle=!open?'#8a8496':done?'#ffd166':'#ff5f95';ctx.beginPath();ctx.ellipse(n.x,n.y,r,r*.62,0,0,7);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.45)';ctx.beginPath();ctx.ellipse(n.x-r*.25,n.y-r*.2,r*.45,r*.22,0,0,7);ctx.fill();
    if(n.boss){const th=THEMES[LV[i].th];const cs=spr('castle'+th.castle,64,56,c=>castleArt(c,th.castle));drawSpr(ctx,cs,n.x,n.y-4,false,.5);}
    const m=SAVE.d.shards[i]||0;for(let k=0;k<3;k++){ctx.fillStyle=m&(1<<k)?'#8fe9ff':'rgba(42,18,48,.5)';ctx.fillRect(n.x-7+k*5,n.y+r*.62+5,3.4,3.4);}
    hudText(LV[i].id,n.x,n.y-r-(n.boss?28:9),7,open?'#fff':'#c8c0d0','center');}
  // Axel
  const walking=MAP.path.length>0,set=AXO.pink[0],fr=walking?set.walk[Math.floor(MAP.af)%6]:set.idle[Math.floor(G.t/30)%2];
  ctx.fillStyle='rgba(20,0,30,.25)';ctx.beginPath();ctx.ellipse(MAP.ax,MAP.ay+1,9,2.5,0,0,7);ctx.fill();
  drawSpr(ctx,fr,MAP.ax,MAP.ay+1+(walking?0:Math.sin(G.t*.08)*.5),MAP.face<0,1.25);
  if(!walking){const yy=MAP.ay-34+Math.sin(G.t*.12)*2;ctx.fillStyle='#ffd166';ctx.beginPath();ctx.moveTo(MAP.ax-5,yy);ctx.lineTo(MAP.ax+5,yy);ctx.lineTo(MAP.ax,yy+6);ctx.fill();ctx.strokeStyle=OUT;ctx.lineWidth=1;ctx.stroke();}
  ctx.setTransform(SC,0,0,SC,0,0);
  hudText('Gesamt: '+totalShards()+' / '+LV.length*3+' Splitter',VW-10,14,8,'#bfefff','right');
}
function totalShards(){let t=0;for(let i=0;i<LV.length;i++){const m=SAVE.d.shards[i]||0;t+=(m&1)+((m>>1)&1)+((m>>2)&1);}return t;}
$('#mbPlay').addEventListener('click',()=>{audioInit();mapPlay();});
$('#mbPrev').addEventListener('click',()=>{audioInit();mapStep(-1);});
$('#mbNext').addEventListener('click',()=>{audioInit();mapStep(1);});
$('#mbMenu').addEventListener('click',()=>{audioInit();SFX.select();titleScreen();});

/* ---------- Titelszene ---------- */
const TITLE={x:0};
function drawTitle(){
  const th=THEMES.village;TITLE.x+=.6;const cx=TITLE.x,cy=CAMDEF;
  ctx.setTransform(SC,0,0,SC,0,0);drawBackground(th,cx,cy);
  const gy=GY*TS-cy;const off=-(cx%16);
  for(let k=0;k<VW/16+2;k++){const x=off+k*16,tx=Math.floor((cx+x)/16);
    for(let r=0;r<4;r++){const m=r===0?2|4|8:15;const v=(hs(tx*31+r*7)*3)|0;const sp=tileSpr(th,'g'+m+'_'+v,c=>groundArt(c,th,m,v));ctx.drawImage(sp.c,x-sp.pad,gy+r*16-sp.pad,16+sp.pad*2,16+sp.pad*2);}}
  const set=AXO.pink[1];const fr=set.walk[Math.floor(G.t*.2)%6];
  ctx.fillStyle='rgba(20,0,30,.25)';ctx.beginPath();ctx.ellipse(VW*.16,gy+1,22,4,0,0,7);ctx.fill();
  drawSpr(ctx,fr,VW*.16,gy+3,false,1.5);
  drawWeather(th,cx,cy);
  ctx.drawImage(vignette(),0,0,VW,VH);
}

/* ---------- Steuerungs-Overlay ---------- */
function circ(x,y,r,fill,stroke,lw=2){ctx.beginPath();ctx.arc(x,y,r,0,7);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}}
function drawControls(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const recent=performance.now()-T.lastTouch<6000||matchMedia('(pointer:coarse)').matches;if(!recent)return;
  if(SAVE.d.ctrl==='btn'){const y=CH_-SA.b-58,r=40;for(const [d,x] of [[-1,SA.l+60],[1,SA.l+60+r*2+20]]){let on=false;for(const v of T.dir.values())if(v===d)on=true;
      circ(x,y,r,on?'rgba(255,159,194,.45)':'rgba(255,255,255,.13)',on?'#fff':'rgba(255,255,255,.4)',2.5);
      ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.moveTo(x+d*14,y);ctx.lineTo(x-d*8,y-12);ctx.lineTo(x-d*8,y+12);ctx.fill();}}
  else{const R=joyR();if(T.joy){const j=T.joy;circ(j.ox,j.oy,R,'rgba(255,255,255,.12)','rgba(255,255,255,.45)',2.5);
      const dx=clamp(j.x-j.ox,-R,R),dy=clamp(j.y-j.oy,-R,R);circ(j.ox+dx,j.oy+dy,R*.48,'rgba(255,159,194,.6)','#fff',2.5);}
    else{const h=joyHome();circ(h.x,h.y,R,'rgba(255,255,255,.07)','rgba(255,255,255,.22)',2);circ(h.x,h.y,R*.45,'rgba(255,255,255,.12)','rgba(255,255,255,.3)',2);
      ctx.fillStyle='rgba(255,255,255,.35)';for(const d of [-1,1]){ctx.beginPath();ctx.moveTo(h.x+d*(R*.8),h.y);ctx.lineTo(h.x+d*(R*.6),h.y-6);ctx.lineTo(h.x+d*(R*.6),h.y+6);ctx.fill();}}}
  const a=btnA(),b=btnB(),aon=T.jump.size>0,bon=T.act.size>0;
  circ(a.x,a.y,a.r*(aon?.94:1),aon?'rgba(127,231,255,.5)':'rgba(255,255,255,.14)',aon?'#fff':'rgba(255,255,255,.45)',2.5);
  ctx.fillStyle='rgba(255,255,255,.9)';ctx.beginPath();ctx.moveTo(a.x,a.y-a.r*.42);ctx.lineTo(a.x+a.r*.36,a.y+a.r*.12);ctx.lineTo(a.x+a.r*.13,a.y+a.r*.12);ctx.lineTo(a.x+a.r*.13,a.y+a.r*.38);ctx.lineTo(a.x-a.r*.13,a.y+a.r*.38);ctx.lineTo(a.x-a.r*.13,a.y+a.r*.12);ctx.lineTo(a.x-a.r*.36,a.y+a.r*.12);ctx.closePath();ctx.fill();
  circ(b.x,b.y,b.r*(bon?.94:1),bon?'rgba(255,159,194,.5)':'rgba(255,255,255,.14)',bon?'#fff':'rgba(255,255,255,.45)',2.5);
  if(P&&P.size===2){circ(b.x,b.y,b.r*.38,'rgba(180,240,255,.35)','rgba(255,255,255,.9)',2);circ(b.x-b.r*.12,b.y-b.r*.12,b.r*.08,'#fff');}
  else{ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(b.x,b.y,b.r*.38,-.5,4.2);ctx.stroke();ctx.fillStyle='rgba(255,255,255,.9)';ctx.beginPath();const ex=b.x+Math.cos(4.2)*b.r*.38,ey=b.y+Math.sin(4.2)*b.r*.38;ctx.moveTo(ex-6,ey-2);ctx.lineTo(ex+3,ey-7);ctx.lineTo(ex+3,ey+4);ctx.fill();}
}

/* ---------- Spielszene zeichnen ---------- */
function drawGame(){
  const th=L.th;let cx=cam.x,cy=cam.y;
  if(G.shake>0){cx+=(Math.random()-.5)*G.shake;cy+=(Math.random()-.5)*G.shake;}
  cx=Math.round(cx*SC)/SC;cy=Math.round(cy*SC)/SC;
  ctx.setTransform(SC,0,0,SC,0,0);drawBackground(th,cx,cy);
  ctx.setTransform(SC,0,0,SC,-cx*SC,-cy*SC);
  drawCps();drawFlag(th);
  for(const it of L.items)if(it.rise>0)drawItem(it,th);
  drawTiles(th,cx,cy);
  if(th.lava)drawLava(cx);
  for(const q of L.plats)drawPlat(q,th);
  drawCoins(cx);drawShards(th);
  for(const it of L.items)if(!(it.rise>0))drawItem(it,th);
  for(const e of L.ents)if(e.x>cx-40&&e.x<cx+VW+40)drawEnemy(e,th);
  if(L.boss)drawBoss(L.boss);
  for(const s of L.shots)drawShot(s);
  drawPlayer();
  drawWater(cx,cy);
  drawParts();
  ctx.setTransform(SC,0,0,SC,0,0);
  ctx.fillStyle=th.tint;ctx.fillRect(0,0,VW,VH);
  drawWeather(th,cx,cy);
  ctx.drawImage(vignette(),0,0,VW,VH);
  drawHUD();
}

/* ---------- Hauptschleife ---------- */
let last=performance.now(),acc=0;
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(.1,(now-last)/1000);last=now;acc+=dt;let n=0;
  while(acc>=1/60&&n<5){
    if(G.mode==='play'&&!G.paused&&L&&P){updateWorld();}
    else if(G.mode==='map')mapUpdate();else G.t++;
    IN.jumpP=false;IN.actP=false;irisStep();acc-=1/60;n++;
  }
  if(n===5)acc=0;
  ctx.setTransform(1,0,0,1,0,0);
  if(G.mode==='map')drawMap();
  else if((G.mode==='play'||G.mode==='clear'||G.mode==='over')&&L&&P){drawGame();if(G.mode==='play'&&!G.paused&&!P.dead&&!P.win)drawControls();}
  else drawTitle();
  drawIris();
}
function boot(){
  resize();readSA();buildAxo();
  addEventListener('resize',()=>{resize();readSA();});
  addEventListener('orientationchange',()=>setTimeout(()=>{resize();readSA();},250));
  try{document.fonts&&document.fonts.load('700 16px Fredoka');}catch(e){}
  titleScreen();requestAnimationFrame(frame);
  if('serviceWorker' in navigator&&location.protocol==='https:'&&!/claude|anthropic/.test(location.hostname)){navigator.serviceWorker.register('sw.js').catch(()=>{});}
  window.__axel={G,LV,get L(){return L},get P(){return P},IN,MAP,SAVE,beginLevel,toMap,startLevel,updateWorld,
    step(){updateWorld();IN.jumpP=false;IN.actP=false;irisStep();}};
}
boot();
