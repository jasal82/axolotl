'use strict';
/* ================= Audio: Chiptune-Synth ================= */
const AU={ctx:null,master:null,mus:null,sfx:null,noise:null,musicOn:true,sfxOn:true};
function audioInit(){
  if(AU.ctx){if(AU.ctx.state==='suspended')AU.ctx.resume();return;}
  try{
    const C=window.AudioContext||window.webkitAudioContext;AU.ctx=new C();
    AU.master=AU.ctx.createGain();AU.master.gain.value=.9;
    const comp=AU.ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
    AU.master.connect(comp);comp.connect(AU.ctx.destination);
    AU.mus=AU.ctx.createGain();AU.mus.gain.value=AU.musicOn?.55:0;AU.mus.connect(AU.master);
    AU.sfx=AU.ctx.createGain();AU.sfx.gain.value=AU.sfxOn?1:0;AU.sfx.connect(AU.master);
    const len=AU.ctx.sampleRate*.5,b=AU.ctx.createBuffer(1,len,AU.ctx.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=Math.random()*2-1;AU.noise=b;
  }catch(e){AU.ctx=null;}
}
function setAudio(music,sfx){AU.musicOn=music;AU.sfxOn=sfx;if(AU.mus){AU.mus.gain.value=music?.55:0;AU.sfx.gain.value=sfx?1:0;}}
function tone(f,d,type='square',vol=.07,slide=0,delay=0,dest){
  const A=AU.ctx;if(!A||!AU.sfxOn&&!dest)return;const t=A.currentTime+delay;
  const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(dest||AU.sfx);o.start(t);o.stop(t+d+.03);
}
function noise(d,vol=.1,freq=3000,delay=0,dest,type='bandpass'){
  const A=AU.ctx;if(!A)return;const t=A.currentTime+delay;
  const s=A.createBufferSource();s.buffer=AU.noise;const f=A.createBiquadFilter();f.type=type;f.frequency.value=freq;
  const g=A.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  s.connect(f);f.connect(g);g.connect(dest||AU.sfx);s.start(t);s.stop(t+d+.02);
}
const SFX={
  jump:()=>{tone(300,.14,'square',.045,520);},
  bigjump:()=>{tone(220,.18,'square',.05,420);},
  swim:()=>{tone(500,.1,'sine',.08,300);noise(.08,.03,2000);},
  coin:()=>{tone(988,.05,'square',.04);tone(1319,.22,'square',.04,0,.05);},
  stomp:()=>{tone(180,.1,'square',.08,-90);noise(.06,.08,800);},
  kick:()=>{tone(120,.08,'square',.1,200);noise(.05,.1,1500);},
  bump:()=>{tone(130,.09,'triangle',.14,-40);},
  brk:()=>{noise(.25,.18,900);tone(160,.1,'square',.05,-80);},
  pow:()=>{[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,.09,'square',.04,0,i*.05));},
  spawn:()=>{tone(260,.3,'triangle',.12,500);},
  hurt:()=>{tone(500,.35,'sawtooth',.05,-380);},
  die:()=>{[494,440,392,330,262,196].forEach((f,i)=>tone(f,.16,'square',.05,0,.25+i*.12));},
  bubble:()=>{tone(600,.14,'sine',.12,700);},
  spin:()=>{noise(.18,.07,2500);tone(700,.15,'triangle',.05,-300);},
  up:()=>{[659,784,1319,1047,1175,1568].forEach((f,i)=>tone(f,.1,'square',.045,0,i*.08));},
  shard:()=>{[1047,1319,1568,2093].forEach((f,i)=>tone(f,.18,'triangle',.08,0,i*.06));},
  spring:()=>{tone(200,.25,'square',.05,900);},
  flag:()=>{[392,523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,.15,'square',.045,0,i*.1));},
  thud:()=>{noise(.3,.25,300,0,null,'lowpass');tone(70,.25,'sine',.25,-30);},
  boss:()=>{tone(110,.6,'sawtooth',.07,-40);tone(82,.7,'sawtooth',.07,-25,.25);},
  bhit:()=>{tone(150,.25,'sawtooth',.09,-100);noise(.15,.15,1200);},
  check:()=>{[784,988,1319].forEach((f,i)=>tone(f,.12,'square',.04,0,i*.07));},
  win:()=>{[523,523,523,659,784,659,784,1047].forEach((f,i)=>tone(f,.16,'square',.05,0,i*.12));},
  tick:()=>{tone(1200,.03,'square',.03);},
  select:()=>{tone(660,.06,'square',.04);tone(990,.08,'square',.04,0,.05);},
};
/* ---- Musik: Melodie, Bass, Schlagzeug (je 4 Takte à 16 Achtel) ---- */
const N0={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function parseSeq(s){return s.trim().split(/\s+/).map(tok=>{const [n,d]=tok.split(':');let m=0;
  if(n!=='R'){const r=/^([A-G])(#?)(\d)$/.exec(n);m=12*(+r[3]+1)+N0[r[1]]+(r[2]?1:0);}return {n:m,d:+d};});}
const TRACKS={
 xmas:{step:.15,lead:'square',
  mel:'E5:2 E5:2 E5:4 E5:2 E5:2 E5:4 E5:2 G5:2 C5:3 D5:1 E5:8 F5:2 F5:2 F5:3 F5:1 F5:2 E5:2 E5:2 E5:1 E5:1 E5:2 D5:2 D5:2 E5:2 D5:4 G5:4',
  bass:'C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 F3:2 C4:2 F3:2 C4:2 C3:2 G3:2 C3:2 G3:2 G3:2 D4:2 G3:2 D4:2 G3:2 B3:2 G3:2 B3:2',
  drum:'k.h.s.h.k.h.s.hh'},
 ice:{step:.18,lead:'triangle',
  mel:'E5:2 B4:2 E5:2 F#5:2 G5:4 F#5:4 E5:2 D5:2 B4:4 D5:4 E5:4 C5:2 E5:2 G5:2 B5:2 A5:4 G5:4 F#5:2 E5:2 D#5:4 B4:8',
  bass:'E3:8 B2:8 G3:8 D3:8 C3:8 A2:8 B2:8 B2:8',
  drum:'k...h...s...h...'},
 spring:{step:.19,lead:'square',
  mel:'D5:2 R:2 F#5:2 A5:2 B5:4 A5:4 A5:2 F#5:2 D5:4 E5:4 F#5:4 D5:2 R:2 F#5:2 A5:2 B5:4 D6:4 B5:2 A5:2 F#5:4 E5:4 D5:4',
  bass:'D3:4 A3:4 D3:4 A3:4 B2:4 F#3:4 B2:4 F#3:4 G3:4 D4:4 G3:4 D4:4 A3:4 E4:4 A3:4 A3:4',
  drum:'k.h.h.s.k.h.h.s.'},
 summer:{step:.14,lead:'square',
  mel:'C5:2 E5:2 G5:2 E5:2 C5:2 E5:2 G5:4 F5:2 A5:2 C6:2 A5:2 F5:2 A5:2 C6:4 G5:2 B5:2 D6:2 B5:2 G5:2 B5:2 D6:4 E6:2 D6:2 C6:2 B5:2 C6:4 R:2 G5:2',
  bass:'C3:2 R:2 C3:2 G3:2 C3:2 R:2 C3:2 G3:2 F3:2 R:2 F3:2 C4:2 F3:2 R:2 F3:2 C4:2 G3:2 R:2 G3:2 D4:2 G3:2 R:2 G3:2 D4:2 C3:2 R:2 C3:2 G3:2 C3:2 G3:2 C4:2 G3:2',
  drum:'k.hsk.hsk.hsk.hs'},
 autumn:{step:.17,lead:'square',
  mel:'A4:4 C5:4 E5:4 C5:4 D5:4 F5:4 A5:4 F5:4 E5:4 G#5:4 B5:4 G#5:4 A5:4 G5:2 F5:2 E5:4 R:4',
  bass:'A2:4 E3:4 A2:4 E3:4 D3:4 A3:4 D3:4 A3:4 E3:4 B3:4 E3:4 B3:4 A2:4 E3:4 A2:4 E3:4',
  drum:'k...s...k.k.s...'},
 haunt:{step:.19,lead:'triangle',
  mel:'A4:2 R:2 A4:2 C5:2 B4:4 R:4 G4:2 R:2 G4:2 B4:2 A4:4 R:4 F4:2 R:2 F4:2 A4:2 G#4:4 R:4 E4:4 G#4:4 B4:4 E5:4',
  bass:'A2:8 A2:8 G2:8 G2:8 F2:8 F2:8 E2:8 E2:8',
  drum:'k.......s.......'},
 boss:{step:.11,lead:'sawtooth',
  mel:'E4:2 E4:2 G4:2 E4:2 B4:2 E4:2 G4:2 E4:2 D4:2 D4:2 F#4:2 D4:2 A4:2 D4:2 F#4:2 D4:2 C4:2 C4:2 E4:2 C4:2 G4:2 C4:2 E4:2 C4:2 B3:2 B3:2 D#4:2 B3:2 F#4:2 B3:2 D#4:2 B3:2',
  bass:'E2:2 E3:2 E2:2 E3:2 E2:2 E3:2 E2:2 E3:2 D2:2 D3:2 D2:2 D3:2 D2:2 D3:2 D2:2 D3:2 C2:2 C3:2 C2:2 C3:2 C2:2 C3:2 C2:2 C3:2 B1:2 B2:2 B1:2 B2:2 B1:2 B2:2 B1:2 B2:2',
  drum:'k.hsk.hsk.hskkhs'},
 boss2:{step:.16,lead:'square',
  mel:'A4:2 E5:2 A5:2 E5:2 G5:2 E5:2 F5:4 F4:2 C5:2 F5:2 C5:2 E5:2 C5:2 D5:4 D4:2 A4:2 D5:2 A4:2 C5:2 A4:2 B4:4 E4:2 B4:2 E5:2 G#5:2 B5:8',
  bass:'A2:4 A2:4 A2:4 A2:4 F2:4 F2:4 F2:4 F2:4 D2:4 D2:4 D2:4 D2:4 E2:4 E2:4 E2:4 E2:4',
  drum:'k.h.s.h.k.k.s.h.'},
 map:{step:.2,lead:'triangle',
  mel:'G4:2 C5:2 E5:2 G5:4 E5:2 C5:4 A4:2 D5:2 F5:2 A5:4 F5:2 D5:4 B4:2 D5:2 G5:2 B5:4 A5:2 G5:4 E5:2 D5:2 C5:2 D5:4 R:6',
  bass:'C3:8 C3:8 D3:8 D3:8 G2:8 G2:8 C3:8 C3:8',
  drum:'k...h...s...h...'},
};
for(const k in TRACKS){const t=TRACKS[k];t.mel=parseSeq(t.mel);t.bass=parseSeq(t.bass);}
const MUS={id:null,tr:null,v:[],drumI:0,drumNext:0};
const mf=m=>440*Math.pow(2,(m-69)/12);
function music(id){
  if(MUS.id===id)return;MUS.id=id;MUS.tr=id?TRACKS[id]:null;MUS.v=[];
  if(!MUS.tr||!AU.ctx)return;
  const t0=AU.ctx.currentTime+.08,tr=MUS.tr;
  MUS.v=[{seq:tr.mel,i:0,next:t0,type:tr.lead,vol:tr.lead==='sawtooth'?.035:tr.lead==='triangle'?.09:.05,lead:1},
         {seq:tr.bass,i:0,next:t0,type:'triangle',vol:.13}];
  MUS.drumI=0;MUS.drumNext=t0;
}
function musicTick(){
  const A=AU.ctx;if(!A||!MUS.tr)return;
  if(!MUS.v.length){const id=MUS.id;MUS.id=null;music(id);return;}
  const hz=A.currentTime+.3,tr=MUS.tr;
  if(MUS.v[0].next<A.currentTime-.5){const id=MUS.id;MUS.id=null;music(id);return;} // nach Pause neu takten
  for(const v of MUS.v){
    while(v.next<hz){
      const n=v.seq[v.i%v.seq.length],dur=n.d*tr.step;
      if(n.n>0){
        const o=A.createOscillator(),g=A.createGain();o.type=v.type;o.frequency.setValueAtTime(mf(n.n),v.next);
        if(v.lead&&dur>.3){const l=A.createOscillator(),lg=A.createGain();l.frequency.value=5.5;lg.gain.value=mf(n.n)*.012;l.connect(lg);lg.connect(o.frequency);l.start(v.next+.12);l.stop(v.next+dur);}
        g.gain.setValueAtTime(0,v.next);g.gain.linearRampToValueAtTime(v.vol,v.next+.01);
        g.gain.setValueAtTime(v.vol,v.next+dur*.6);g.gain.exponentialRampToValueAtTime(.0001,v.next+dur*.97);
        o.connect(g);g.connect(AU.mus);o.start(v.next);o.stop(v.next+dur);
      }
      v.next+=dur;v.i++;
    }
  }
  while(MUS.drumNext<hz){
    const c=tr.drum[MUS.drumI%tr.drum.length],t=MUS.drumNext-A.currentTime;
    if(c==='k'){if(t>=0){tone(120,.12,'sine',.35,-80,t,AU.mus);}}
    else if(c==='s'){if(t>=0)noise(.12,.12,1800,t,AU.mus);}
    else if(c==='h'){if(t>=0)noise(.04,.05,7000,t,AU.mus,'highpass');}
    MUS.drumNext+=tr.step;MUS.drumI++;
  }
}
setInterval(musicTick,60);
