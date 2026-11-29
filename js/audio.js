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
    AU.lp=AU.ctx.createBiquadFilter();AU.lp.type='lowpass';AU.lp.frequency.value=18000;AU.lp.Q.value=.7;AU.lp.connect(AU.mus);
    AU.dly=AU.ctx.createDelay(1);AU.dly.delayTime.value=.27;const fb=AU.ctx.createGain();fb.gain.value=.28;const wet=AU.ctx.createGain();wet.gain.value=.22;
    const dlp=AU.ctx.createBiquadFilter();dlp.type='lowpass';dlp.frequency.value=3200;AU.dly.connect(dlp);dlp.connect(fb);fb.connect(AU.dly);dlp.connect(wet);wet.connect(AU.lp);AU.wet=wet;
    const re=new Float32Array([0,0,0]),im=new Float32Array(32);const re2=new Float32Array(32);for(let k=1;k<32;k++)re2[k]=Math.sin(Math.PI*k*.25)/(Math.PI*k)*2;
    try{AU.pulse=AU.ctx.createPeriodicWave(re2,new Float32Array(32));}catch(e){AU.pulse=null;}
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
/* ================= Musik =================
   Jeder Song besteht aus Teilen (A, B, …) mit Akkorden pro Takt und einer Melodie.
   Bass, Begleitung und Schlagzeug werden aus den Akkorden und Mustern erzeugt.
   step = Dauer einer Achtelnote in Sekunden, m = Achtel pro Takt (8 = 4/4, 6 = 3/4 bzw. 6/8). */
const N0={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function parseSeq(s){return s.trim().split(/\s+/).map(tok=>{const [n,d]=tok.split(':');let m=0;
  if(n!=='R'){const r=/^([A-G])(#?)(\d)$/.exec(n);m=12*(+r[3]+1)+N0[r[1]]+(r[2]?1:0);}return {n:m,d:+d};});}
const QUAL={'':[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11],dim:[0,3,6],sus4:[0,5,7]};
function parseChord(c){const r=/^([A-G])(#?)(.*)$/.exec(c);return {pc:N0[r[1]]+(r[2]?1:0),q:QUAL[r[3]]||QUAL['']};}
const BASSPAT={root:'R...R...',oct:'R.O.R.O.',walk:'R.3.5.O.',pump:'RRRRRRRR',gallop:'R.RRR.RR',calypso:'R..5R.5.',long:'R.......',
  waltz:'R.5.5.',w1:'R.....',six:'R..5..'};
const ARPPAT={up:'abcdabcd',alb:'acbcacbc',stab:'.x.x.x.x',reg:'..x...x.',koto:'a.c.d.c.',bell:'d...c...',pad:'x.......',
  arp6:'abcdcb',waltz6:'..x.x.',stab6:'x..x..',none:''};
const INSTR={
  square:{w:'square',v:.045,env:'sus'},pulse:{w:'pulse',v:.06,env:'sus'},triangle:{w:'triangle',v:.11,env:'sus'},
  saw:{w:'sawtooth',v:.032,env:'sus'},bell:{w:'sine',v:.12,env:'pluck',oct:1},pluck:{w:'triangle',v:.12,env:'pluck'},
  steel:{w:'triangle',v:.12,env:'pluck',oct:1},organ:{w:'square',v:.03,env:'sus',oct:1},flute:{w:'triangle',v:.1,env:'sus',vib:1}};
const SONGS={
 title:{step:.2,m:8,lead:'bell',arpI:'triangle',bass:'walk',arp:'alb',order:'AB',
  drum:{A:'k.......',B:'k...r...'},
  sec:{A:{ch:'G Em C D G Em C-D G',mel:'B4:2 D5:2 G5:3 F#5:1 E5:2 G5:2 B5:4 C6:3 B5:1 A5:2 G5:2 A5:6 R:2 B5:2 A5:2 G5:2 D5:2 E5:2 F#5:2 G5:2 B5:2 A5:2 G5:2 F#5:2 A5:2 G5:6 R:2'},
       B:{ch:'C G Am D C Bm Am-D G',mel:'E6:4 D6:2 C6:2 D6:4 B5:4 C6:2 B5:2 A5:2 C6:2 B5:4 A5:4 E6:3 D6:1 C6:2 E6:2 D6:3 C6:1 B5:2 D6:2 C6:2 B5:2 A5:2 F#5:2 G5:8'}}},
 map:{step:.17,m:8,lead:'flute',arpI:'pluck',bass:'walk',arp:'up',order:'AABA',
  drum:{A:'k.h.s.h.',B:'k.hhs.h.'},
  sec:{A:{ch:'C Am F G C Am F G',mel:'E5:2 G5:2 C6:2 G5:2 A5:4 E5:4 F5:2 A5:2 C6:2 A5:2 G5:6 R:2 E5:2 G5:2 C6:2 E6:2 D6:2 C6:2 A5:4 F5:2 G5:2 A5:2 B5:2 C6:6 R:2'},
       B:{ch:'F C Dm G F E Am-D G',mel:'A5:3 G5:1 F5:2 A5:2 G5:4 E5:4 F5:2 E5:2 D5:2 F5:2 E5:4 D5:4 A5:3 B5:1 C6:2 A5:2 G#5:4 B5:4 C6:2 B5:2 A5:2 F#5:2 G5:8'}}},
 village:{step:.135,m:8,lead:'pulse',arpI:'square',bass:'oct',arp:'stab',order:'VCC',crash:1,
  drum:{V:'kjsjkjsj',C:'kjsjkjsk'},fill:'kjsjsss.',
  sec:{V:{ch:'C C C F F G G C C C C F F G G7 C',
    mel:'G4:2 E5:2 D5:2 C5:2 G4:6 G4:1 G4:1 G4:2 E5:2 D5:2 C5:2 A4:8 A4:2 F5:2 E5:2 D5:2 B4:8 G5:2 G5:2 F5:2 D5:2 E5:8 G4:2 E5:2 D5:2 C5:2 G4:8 G4:2 E5:2 D5:2 C5:2 A4:6 A4:2 A4:2 F5:2 E5:2 D5:2 G5:2 G5:2 G5:2 G5:2 A5:2 G5:2 F5:2 D5:2 C5:4 G5:4'},
       C:{ch:'C C C C F C D7 G C C C C F C G7 C',
    mel:'E5:2 E5:2 E5:4 E5:2 E5:2 E5:4 E5:2 G5:2 C5:3 D5:1 E5:8 F5:2 F5:2 F5:3 F5:1 F5:2 E5:2 E5:2 E5:1 E5:1 E5:2 D5:2 D5:2 E5:2 D5:4 G5:4 E5:2 E5:2 E5:4 E5:2 E5:2 E5:4 E5:2 G5:2 C5:3 D5:1 E5:8 F5:2 F5:2 F5:3 F5:1 F5:2 E5:2 E5:2 E5:1 E5:1 G5:2 G5:2 F5:2 D5:2 C5:8'}}},
 ginger:{step:.15,m:6,lead:'square',arpI:'triangle',bass:'waltz',arp:'waltz6',order:'AB',crash:1,
  drum:{A:'k.h.h.',B:'k.s.s.'},
  sec:{A:{ch:'G G C A D B Em C G',mel:'R:4 D5:2 G5:2 G5:1 A5:1 G5:1 F#5:1 E5:2 E5:2 E5:2 A5:2 A5:1 B5:1 A5:1 G5:1 F#5:2 D5:2 D5:2 B5:2 B5:1 C6:1 B5:1 A5:1 G5:2 E5:2 D5:1 D5:1 E5:2 A5:2 F#5:2 G5:4 D5:2'},
       B:{ch:'G D Em D G D C-D G',mel:'G5:2 G5:2 G5:2 F#5:4 F#5:2 G5:2 F#5:2 E5:2 D5:4 A5:2 B5:2 A5:2 G5:2 D6:2 D5:2 D5:1 D5:1 E5:2 A5:2 F#5:2 G5:4 R:2'}}},
 ice:{step:.2,m:8,lead:'triangle',arpI:'bell',bass:'long',arp:'up',order:'AABA',
  drum:{A:'k...h...',B:'k.h.s.h.'},
  sec:{A:{ch:'Em C G D Em C B B',mel:'E5:2 B4:2 E5:2 F#5:2 G5:6 E5:2 D5:2 B4:2 D5:2 E5:2 F#5:6 D5:2 E5:2 G5:2 B5:4 A5:2 G5:2 E5:4 F#5:2 D#5:2 B4:4 R:8'},
       B:{ch:'Am Em C B Am Em C B',mel:'C6:4 B5:2 A5:2 B5:4 G5:4 A5:2 G5:2 E5:2 G5:2 F#5:8 A5:2 C6:2 E6:4 D6:2 B5:2 G5:4 E5:2 F#5:2 G5:2 A5:2 B5:4 D#5:4'}}},
 shop:{step:.13,m:8,lead:'square',arpI:'pluck',bass:'oct',arp:'up',order:'AB',crash:1,
  drum:{A:'kjsjkjsj',B:'k.sjk.sj'},fill:'k.s.sss.',
  sec:{A:{ch:'C C G C C C G C',mel:'G5:3 F5:1 E5:2 D5:2 C5:2 D5:2 E5:2 C5:2 D5:1 E5:1 F5:1 D5:1 E5:3 D5:1 C5:2 B4:2 C5:4 G5:3 F5:1 E5:2 D5:2 C5:2 D5:2 E5:2 C5:2 D5:1 E5:1 F5:1 D5:1 E5:3 D5:1 C5:2 B4:2 C5:4'},
       B:{ch:'G C D G C C F G-C',mel:'D5:3 E5:1 F5:2 D5:2 E5:3 F5:1 G5:2 D5:2 E5:1 F#5:1 G5:2 A5:1 B5:1 C6:2 B5:2 A5:2 G5:4 G5:3 F5:1 E5:2 D5:2 C5:2 D5:2 E5:2 C5:2 A5:1 A5:1 A5:1 A5:1 G5:3 F5:1 E5:2 D5:2 C5:4'}}},
 cherry:{step:.17,m:8,lead:'pluck',arpI:'bell',bass:'root',arp:'koto',order:'AABA',
  drum:{A:'k...r.h.',B:'k.h.r.h.'},
  sec:{A:{ch:'D A Bm G D A G D',mel:'D5:2 R:1 F#5:1 A5:2 B5:2 A5:4 F#5:2 E5:2 F#5:2 A5:2 D6:2 B5:2 A5:6 R:2 D5:2 E5:2 F#5:2 A5:2 B5:2 A5:2 F#5:2 E5:2 D5:2 E5:2 F#5:2 E5:2 D5:6 R:2'},
       B:{ch:'G D Em A G D Em A',mel:'B5:3 A5:1 B5:2 D6:2 A5:4 F#5:4 E5:2 F#5:2 A5:2 B5:2 A5:8 D6:3 B5:1 A5:2 B5:2 F#5:4 A5:4 E5:2 F#5:2 E5:2 D5:2 E5:8'}}},
 bamboo:{step:.21,m:8,lead:'flute',arpI:'bell',bass:'long',arp:'koto',order:'AB',
  drum:{A:'....r...',B:'k...r.r.'},
  sec:{A:{ch:'Am Am Am Dm Am E F Dm Am E Am Am Dm E',
    mel:'A5:2 A5:2 B5:4 A5:2 A5:2 B5:4 A5:2 B5:2 C6:2 B5:2 A5:2 B5:1 A5:1 F5:4 E5:2 C5:2 E5:2 F5:2 E5:2 E5:1 C5:1 B4:4 A5:2 B5:2 C6:2 B5:2 A5:2 B5:1 A5:1 F5:4 E5:2 C5:2 E5:2 F5:2 E5:2 E5:1 C5:1 B4:4 A5:2 A5:2 B5:4 A5:2 A5:2 B5:4 E5:2 F5:2 B5:1 A5:1 F5:2 E5:8'},
       B:{ref:'A'}}},
 koi:{step:.2,m:6,lead:'triangle',arpI:'bell',bass:'six',arp:'arp6',order:'AB',
  drum:{A:'k.....',B:'k..r..'},
  sec:{A:{ch:'F Dm A# C F Am A# C',mel:'A5:3 G5:1 F5:2 D5:4 F5:2 G5:3 F5:1 D5:2 C5:4 R:2 F5:2 A5:2 C6:2 E6:4 C6:2 D6:2 C6:2 A#5:2 G5:6'},
       B:{ch:'Dm Am A# F Gm F C C',mel:'F5:2 E5:2 D5:2 E5:4 C5:2 D5:2 F5:2 A#5:2 A5:4 F5:2 G5:2 A#5:2 D6:2 C6:4 A5:2 G5:2 A5:2 A#5:2 C6:6'}}},
 beach:{step:.14,m:8,lead:'steel',arpI:'square',bass:'calypso',arp:'reg',order:'AABA',crash:1,
  drum:{A:'k.hrk.hr',B:'k.hrkkhr'},fill:'k.r.rrr.',
  sec:{A:{ch:'C F G C C F G C',mel:'E5:1 G5:1 C6:2 G5:1 E5:1 G5:2 A5:2 F5:1 A5:1 C6:2 A5:2 B5:1 G5:1 D6:2 B5:1 A5:1 G5:2 E5:2 G5:2 C6:4 E5:1 G5:1 C6:2 D6:1 C6:1 A5:2 F5:2 A5:2 C6:2 F6:2 E6:1 D6:1 C6:1 B5:1 A5:2 B5:2 C6:6 R:2'},
       B:{ch:'Am F G C Am F G G',mel:'A5:3 B5:1 C6:2 E6:2 D6:4 C6:4 B5:3 C6:1 D6:2 G5:2 E6:4 C6:4 A5:2 C6:2 E6:2 A6:2 F6:2 E6:2 D6:2 C6:2 D6:2 B5:2 G5:2 B5:2 D6:8'}}},
 jungle:{step:.14,m:8,lead:'pulse',arpI:'pluck',bass:'pump',arp:'none',order:'AABA',crash:1,
  drum:{A:'k.t.kTt.',B:'kTtTkTtt'},fill:'tTtTtTkk',
  sec:{A:{ch:'Am Am G Am Am F G Am',mel:'A4:2 C5:1 D5:1 E5:2 G5:2 E5:2 D5:2 C5:2 A4:2 G4:2 B4:1 D5:1 G5:2 D5:2 E5:6 R:2 A5:2 G5:1 E5:1 G5:2 A5:2 C6:2 A5:2 G5:2 E5:2 D5:2 E5:2 G5:2 D5:2 A4:6 R:2'},
       B:{ch:'Am G Am E Am G F E',mel:'A5:1 A5:1 R:2 A5:1 A5:1 R:2 G5:1 G5:1 R:2 E5:2 D5:2 A5:1 A5:1 R:2 A5:1 A5:1 R:2 E5:2 G5:2 G#5:2 B5:2 C6:4 B5:2 A5:2 G5:4 E5:4 F5:2 G5:2 A5:2 C6:2 B5:8'}}},
 pirate:{step:.125,m:8,lead:'square',arpI:'pluck',bass:'gallop',arp:'stab',order:'VCVC',crash:1,
  drum:{V:'k.hsk.hs',C:'kjskkjsk'},
  sec:{V:{ch:'Dm Dm C C Dm Dm C-Am Dm',mel:'A5:2 A5:1 A5:1 A5:2 A5:1 A5:1 A5:2 D5:2 F5:2 A5:2 G5:2 G5:1 G5:1 G5:2 G5:1 G5:1 G5:2 C5:2 E5:2 G5:2 A5:2 A5:1 A5:1 A5:2 A5:1 A5:1 A5:2 B5:2 C6:2 D6:2 C6:2 A5:2 G5:2 E5:2 D5:4 D5:4'},
       C:{ch:'Dm Dm C C Dm Dm C-Am Dm',mel:'A5:6 A5:2 A5:2 D5:2 F5:2 A5:2 G5:6 G5:2 G5:2 C5:2 E5:2 G5:2 A5:6 A5:2 A5:2 B5:2 C6:2 D6:2 C6:2 A5:2 G5:2 E5:2 D5:4 D5:4'}}},
 mush:{step:.17,m:6,lead:'flute',arpI:'pluck',bass:'waltz',arp:'waltz6',order:'AABA',
  drum:{A:'k.h.h.',B:'k.h.s.'},
  sec:{A:{ch:'Am Am G G F C Dm E',mel:'E5:2 A5:2 B5:2 C6:3 B5:1 A5:2 B5:2 G5:2 D5:2 G5:4 E5:2 F5:2 A5:2 C6:2 E6:3 D6:1 C6:2 D6:2 C6:2 A5:2 B5:4 G#5:2'},
       B:{ch:'Am G F E Am Dm E Am',mel:'A5:2 C6:2 E6:2 D6:4 B5:2 C6:2 A5:2 F5:2 G#5:4 E5:2 A5:2 B5:2 C6:2 D6:2 E6:2 F6:2 E6:2 D6:2 B5:2 A5:6'}}},
 haunt:{step:.17,m:8,lead:'square',arpI:'triangle',bass:'pump',arp:'none',order:'AABA',accel:.95,minStep:.09,
  drum:{A:'k...s...',B:'k.k.s.k.'},
  sec:{A:{ch:'Am B Am C',mel:'A4:1 B4:1 C5:1 D5:1 E5:1 C5:1 E5:2 D#5:1 B4:1 D#5:2 D5:1 A#4:1 D5:2 A4:1 B4:1 C5:1 D5:1 E5:1 C5:1 E5:1 A5:1 G5:1 E5:1 C5:1 E5:1 G5:4'},
       B:{ch:'Em F# Em G',mel:'E5:1 F#5:1 G5:1 A5:1 B5:1 G5:1 B5:2 A#5:1 F#5:1 A#5:2 A5:1 F5:1 A5:2 E5:1 F#5:1 G5:1 A5:1 B5:1 G5:1 B5:1 E6:1 D6:1 B5:1 G5:1 B5:1 D6:4'}}},
 tower:{step:.15,m:8,lead:'pulse',arpI:'bell',bass:'oct',arp:'bell',order:'AB',crash:1,
  drum:{A:'khhhshhh',B:'khkhshkh'},
  sec:{A:{ch:'Am F Dm E Am F Dm E',mel:'A4:1 E5:1 A5:1 E5:1 G5:1 E5:1 F5:2 F4:1 C5:1 F5:1 C5:1 E5:1 C5:1 D5:2 D4:1 A4:1 D5:1 A4:1 C5:1 A4:1 B4:2 E4:1 B4:1 E5:1 G#5:1 B5:4 A4:1 E5:1 A5:1 E5:1 G5:1 E5:1 F5:2 F4:1 C5:1 F5:1 C5:1 E5:1 C5:1 D5:2 D4:1 A4:1 D5:1 A4:1 C5:1 A4:1 B4:2 B5:2 G#5:2 E5:4'},
       B:{ch:'F G Am E F G Am E',mel:'C6:4 A5:4 B5:4 G5:4 A5:2 B5:2 C6:2 E6:2 D6:4 B5:4 C6:2 D6:2 C6:2 A5:2 B5:2 C6:2 B5:2 G5:2 A5:2 E5:2 A5:2 C6:2 B5:8'}}},
 boss:{step:.13,m:8,lead:'saw',arpI:'square',bass:'oct',arp:'none',order:'AABB',crash:1,
  drum:{A:'k.sk.ks.',B:'kksk.ksk'},fill:'ssssssss',
  sec:{A:{ch:'Em D C B',mel:'E5:1 E5:1 G5:1 E5:1 B5:1 E5:1 G5:1 E5:1 D5:1 D5:1 F#5:1 D5:1 A5:1 D5:1 F#5:1 D5:1 C5:1 C5:1 E5:1 C5:1 G5:1 C5:1 E5:1 C5:1 B4:1 B4:1 D#5:1 B4:1 F#5:1 B4:1 D#5:1 B4:1'},
       B:{ch:'Em D C B Em D C B',mel:'B5:3 G5:1 E5:2 G5:2 A5:3 F#5:1 D5:2 F#5:2 G5:2 A5:2 B5:2 C6:2 B5:4 D#6:4 E6:2 D6:2 B5:2 G5:2 F#5:2 A5:2 D6:2 F#6:2 E6:2 C6:2 G5:2 E5:2 F#5:8'}}},
 final:{step:.13,m:8,lead:'saw',arpI:'organ',bass:'pump',arp:'up',order:'AB',crash:1,
  drum:{A:'k.sk.ksk',B:'kksskkss'},fill:'ssssssss',
  sec:{A:{ch:'Dm A# Gm A Dm A# Gm A',mel:'D5:2 F5:2 A5:2 D6:2 D6:3 C6:1 A#5:4 G5:2 A#5:2 D6:2 G6:2 E6:4 C#6:4 F6:2 E6:2 D6:2 A5:2 A#5:2 C6:2 D6:2 F6:2 E6:2 D6:2 C#6:2 A5:2 A5:8'},
       B:{ch:'Dm C A# A Dm C A# A',mel:'D6:1 D6:1 R:2 D6:1 D6:1 R:2 C6:1 C6:1 R:2 E6:2 G6:2 F6:4 D6:4 E6:4 A5:4 D5:1 F5:1 A5:1 D6:1 F6:2 D6:2 C5:1 E5:1 G5:1 C6:1 E6:2 C6:2 A#4:1 D5:1 F5:1 A#5:1 D6:2 A#5:2 C#6:4 E6:4'}}},
 star:{step:.11,m:8,lead:'square',arpI:'pulse',bass:'pump',arp:'up',order:'A',
  drum:{A:'khskkhsk'},
  sec:{A:{ch:'C A# C A#',mel:'C6:1 C6:1 R:1 C6:1 R:1 G5:1 C6:2 A#5:1 A#5:1 R:1 A#5:1 R:1 F5:1 A#5:2 C6:1 C6:1 R:1 C6:1 R:1 G5:1 C6:2 A#5:1 A#5:1 R:1 A#5:1 D6:1 C6:1 A#5:1 G5:1'}}},
 ending:{step:.24,m:6,lead:'bell',arpI:'triangle',bass:'w1',arp:'arp6',order:'A',
  drum:{A:''},
  sec:{A:{ch:'C C C C G G C C F F C C F F C C G G C C C G C C',
    mel:'G5:3 A5:1 G5:2 E5:6 G5:3 A5:1 G5:2 E5:6 D6:4 D6:2 B5:6 C6:4 C6:2 G5:6 A5:4 A5:2 C6:3 B5:1 A5:2 G5:3 A5:1 G5:2 E5:6 A5:4 A5:2 C6:3 B5:1 A5:2 G5:3 A5:1 G5:2 E5:6 D6:4 D6:2 F6:3 D6:1 B5:2 C6:6 E6:6 C6:3 G5:1 E5:2 G5:3 F5:1 D5:2 C5:6 R:6'}}},
};
/* ---- Song in eine Zeitleiste umrechnen ---- */
function buildSong(id){
  const S=SONGS[id];if(S.tl)return S.tl;
  const ev=[];let pos=0;const m=S.m;
  for(let oi=0;oi<S.order.length;oi++){
    const name=S.order[oi];let sec=S.sec[name];if(sec.ref)sec=S.sec[sec.ref];
    const chords=sec.ch.trim().split(/\s+/),mel=parseSeq(sec.mel),len=chords.length*m;
    let t=0;for(const n of mel){if(n.n)ev.push({s:pos+t,d:n.d,n:n.n,v:'lead'});t+=n.d;}
    if(t!==len&&typeof console!=='undefined')console.warn('Song',id,name,'Länge',t,'statt',len);
    const bp=BASSPAT[S.bass],ap=ARPPAT[S.arp]||'',dp=(S.drum&&S.drum[name])||'';
    chords.forEach((tok,ci)=>{
      const parts=tok.split('-'),half=m/parts.length;
      for(let s=0;s<m;s++){
        const ch=parseChord(parts[Math.min(parts.length-1,Math.floor(s/half))]);
        const broot=40+((ch.pc-4+12)%12);
        const b=bp[s%bp.length];
        if(b&&b!=='.'){let n=broot;if(b==='O')n+=12;else if(b==='5')n+=7;else if(b==='3')n+=ch.q[1];else if(b==='6')n+=9;
          let d=1;while(s+d<m&&bp[(s+d)%bp.length]==='.')d++;ev.push({s:pos+ci*m+s,d:S.bass==='pump'?.6:d,n,v:'bass'});}
        const a=ap[s%(ap.length||1)];
        if(a&&a!=='.'){const base=55+((ch.pc-7+12)%12);const tones=[...ch.q.map(i=>base+i),base+12];
          if(a==='x')for(const k of [0,1,2])ev.push({s:pos+ci*m+s,d:S.arp==='pad'?m:.8,n:tones[k],v:'arp'});
          else ev.push({s:pos+ci*m+s,d:1,n:tones['abcd'.indexOf(a)]||tones[0],v:'arp'});}
        let dch=dp[s%(dp.length||1)];
        if(S.fill&&ci===chords.length-1&&oi%2===1)dch=S.fill[s];
        if(S.crash&&ci===0&&s===0&&oi>0)ev.push({s:pos,d:1,v:'drum',k:'c'});
        if(dch&&dch!=='.')ev.push({s:pos+ci*m+s,d:1,v:'drum',k:dch});
      }
    });
    pos+=len;
  }
  ev.sort((a,b)=>a.s-b.s);
  S.tl={ev,len:pos};return S.tl;
}
/* ---- Klangerzeugung ---- */
function playNote(dest,t,dur,midi,inst){
  const A=AU.ctx,I=INSTR[inst]||INSTR.square,f=mf(midi);
  const o=A.createOscillator(),g=A.createGain();
  if(I.w==='pulse'&&AU.pulse)o.setPeriodicWave(AU.pulse);else o.type=I.w==='pulse'?'square':I.w;
  o.frequency.setValueAtTime(f,t);
  if(I.vib&&dur>.3){const l=A.createOscillator(),lg=A.createGain();l.frequency.value=5.2;lg.gain.value=f*.01;l.connect(lg);lg.connect(o.frequency);l.start(t+.15);l.stop(t+dur+.05);}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(I.v,t+.008);
  if(I.env==='pluck'){g.gain.exponentialRampToValueAtTime(I.v*.25,t+Math.min(.25,dur));g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(dur,.3)*1.2);}
  else{g.gain.setValueAtTime(I.v,t+dur*.7);g.gain.exponentialRampToValueAtTime(.0001,t+dur*.98);}
  o.connect(g);g.connect(dest);o.start(t);o.stop(t+Math.max(dur,.3)*1.25+.05);
  if(I.oct){const o2=A.createOscillator(),g2=A.createGain();o2.type='sine';o2.frequency.value=f*2;g2.gain.setValueAtTime(0,t);g2.gain.linearRampToValueAtTime(I.v*.35,t+.006);
    g2.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.2,dur*.8));o2.connect(g2);g2.connect(dest);o2.start(t);o2.stop(t+dur+.1);}
  return g;
}
function playDrum(dest,t,k){
  const A=AU.ctx;
  const nz=(d,vol,freq,type='bandpass',q=1)=>{const s=A.createBufferSource();s.buffer=AU.noise;const f=A.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;
    const g=A.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(dest);s.start(t);s.stop(t+d+.02);};
  const tn=(f0,f1,d,vol,w='sine')=>{const o=A.createOscillator(),g=A.createGain();o.type=w;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(dest);o.start(t);o.stop(t+d+.02);};
  switch(k){
    case 'k':tn(150,45,.16,.42);break;
    case 's':nz(.14,.16,1900);tn(220,150,.07,.08,'triangle');break;
    case 'h':nz(.035,.05,8000,'highpass');break;
    case 'o':nz(.18,.05,7000,'highpass');break;
    case 'j':nz(.06,.06,9000,'highpass');nz(.05,.04,5200,'bandpass',4);break;
    case 't':tn(130,70,.2,.28);break;
    case 'T':tn(210,140,.14,.22);break;
    case 'r':nz(.04,.12,2600,'bandpass',3);break;
    case 'c':nz(.7,.07,6000,'highpass');break;
  }
}
const mf=m=>440*Math.pow(2,(m-69)/12);
const MUS={id:null,bus:null,tl:null,i:0,t0:0,step:.15,loops:0};
function music(id){
  if(MUS.id===id)return;MUS.id=id;
  const A=AU.ctx;
  if(MUS.bus&&A){const b=MUS.bus;b.gain.setTargetAtTime(0,A.currentTime,.05);setTimeout(()=>{try{b.disconnect()}catch(e){}},600);}
  MUS.bus=null;MUS.tl=null;
  if(!id||!SONGS[id]||!A)return;
  const bus=A.createGain();bus.gain.value=1;bus.connect(AU.lp);
  const send=A.createGain();send.gain.value=.5;bus.leadSend=send;send.connect(AU.dly);
  MUS.bus=bus;MUS.tl=buildSong(id);MUS.i=0;MUS.step=SONGS[id].step;MUS.t0=A.currentTime+.1;MUS.loops=0;
}
function musicWater(on){if(!AU.ctx)return;AU.lp.frequency.setTargetAtTime(on?650:18000,AU.ctx.currentTime,.12);AU.wet.gain.setTargetAtTime(on?.45:.22,AU.ctx.currentTime,.2);}
function musicTick(){
  const A=AU.ctx;if(!A)return;
  if(MUS.id&&!MUS.bus){const id=MUS.id;MUS.id=null;music(id);}
  if(!MUS.tl)return;
  const S=SONGS[MUS.id],tl=MUS.tl,hz=A.currentTime+.3;
  if(MUS.t0+tl.len*MUS.step<A.currentTime-1){MUS.t0=A.currentTime+.05;MUS.i=0;} // nach langer Pause neu ansetzen
  let guard=0;
  while(guard++<400){
    if(MUS.i>=tl.ev.length){MUS.t0+=tl.len*MUS.step;MUS.i=0;MUS.loops++;if(S.accel)MUS.step=Math.max(S.minStep||.08,MUS.step*S.accel);}
    const e=tl.ev[MUS.i],t=MUS.t0+e.s*MUS.step;if(t>hz)break;MUS.i++;
    if(t<A.currentTime-.02)continue;
    const dur=e.d*MUS.step;
    if(e.v==='drum')playDrum(MUS.bus,t,e.k);
    else if(e.v==='lead'){const g=playNote(MUS.bus,t,dur,e.n,S.lead);g.connect(MUS.bus.leadSend);}
    else if(e.v==='bass')playNote(MUS.bus,t,dur,e.n,S.bassI||'triangle_b');
    else playNote(MUS.bus,t,dur,e.n,S.arpI||'pluck');
  }
}
INSTR.triangle_b={w:'triangle',v:.16,env:'sus'};
for(const k in INSTR)if(k!=='triangle_b'&&INSTR[k]){} // Platzhalter
/* Begleitung leiser als die Melodie */
const ARPVOL=.45;for(const k of ['pluck','bell','square','triangle','pulse','organ'])INSTR[k+'_a']=Object.assign({},INSTR[k],{v:INSTR[k].v*ARPVOL});
for(const id in SONGS){const S=SONGS[id];S.arpI=(S.arpI||'pluck')+'_a';}
setInterval(musicTick,50);
