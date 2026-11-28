'use strict';
/* ================= Grundkonstanten ================= */
const TS=16, ROWS=18, GY=14, VH=208;      // Kachel, Levelhöhe in Kacheln, Bodenzeile, sichtbare Höhe
const CAMDEF=ROWS*TS-VH-16;                // Standard-Kamerahöhe (Boden unten im Bild)
const at=(n,s)=>'.'.repeat(n)+s;

/* ================= Level-Bausteine =================
   g: Bodenprofil  '#'=Boden  '1'..'6'=erhöhter Boden  '.'=Abgrund  '~'=Wasserbecken
   r: Zeilen über dem Boden (r[0] = direkt über dem Boden, Zeile 13)
   u: Zeilen unter der Bodenlinie (u[0] = Zeile 14) – für Wasserbecken
   wt: Wasseroberfläche (Zeile) für '~'-Spalten, Standard 14
   Zeichen: # Block  B Ziegel  $ Münzziegel  q Münzblock  m Power-Block  s Stern-Block  u 1UP-Block
            T Brett  S Stacheln  c Münze  K Kristallsplitter  e Läufer  n Schnecke  k Igel  f Flieger
            h Hüpfer  p Fisch  W Stampfer  J Feder  H/V bewegte Plattform  v Fallplattform  C Checkpoint */
const CH={};
function chunk(name,g,r=[],o={}){CH[name]=Object.assign({g,r},o);}
const F=n=>'#'.repeat(n);
chunk('start',F(14));
chunk('goal',F(22),[at(8,'F')]);
chunk('cp',F(8),[at(3,'C')]);
chunk('intro',F(20),[at(13,'e'),'','',at(5,'q...BmBqB'),'','','',at(11,'q')]);
chunk('hill','##1122332211####',[at(13,'e'),'','','',at(5,'cccc')]);
chunk('hill2','#123344433221###',[at(14,'n'),'','','','',at(4,'ccccc')]);
chunk('gap2','######..######',['','','',at(5,'cccc')]);
chunk('gap3','#####...######',[at(11,'e'),'','',at(5,'ccc')]);
chunk('gap4','#####....#####',['','','','',at(5,'cccc')]);
chunk('pipes',F(16),[at(4,'##...e.##'),at(4,'##.....##'),at(11,'##'),at(11,'cc')]);
chunk('stairs','########..########',[at(3,'#####..####'),at(4,'####..###'),at(5,'###..##'),at(6,'##..#'),'',at(8,'cc')]);
chunk('float','###..........###',['',at(4,'TTT'),'',at(8,'TTT'),'',at(8,'ccc')]);
chunk('spikes',F(16),[at(5,'SSS...e'),'','',at(5,'ccc')]);
chunk('bricks',F(20),[at(12,'n'),'','',at(3,'BB$BBmB'),'','',at(4,'ccccc')]);
chunk('spring',F(16),[at(4,'J'),'','','','','',at(7,'TTTT'),'',at(7,'ccccK')]);
chunk('pool','####~~~~~~####',[],{u:[at(5,'c..c'),at(6,'p'),at(5,'cccc')]});
chunk('lake','225'+'~'.repeat(24)+'522',[at(20,'p'),at(12,'cccc'),at(6,'p'),'',at(14,'p')],
  {wt:9,u:[at(8,'###..ccc..##'),at(7,'#####.....####'),at(6,'#######.K.######')]});
chunk('crusher',F(18),[at(14,'e'),'','','','','','',at(5,'W....W')]);
chunk('moving','###..........###',['','',at(3,'H'),'','','',at(6,'ccc')]);
chunk('elevator',F(20),[at(4,'V'),'','','','','','',at(8,'######'),at(9,'cccc'),at(12,'K')]);
chunk('falling','##..............##',['','',at(3,'v...v...v'),'','',at(3,'c...c...c')]);
chunk('snails',F(22),[at(4,'n......e....n'),'','',at(9,'BqB')]);
chunk('hoppers',F(20),[at(6,'h......h'),'','',at(12,'TTTT'),'',at(12,'cccc')]);
chunk('flyers',F(20),[at(10,'e'),'','',at(5,'f.......f'),'','',at(9,'ccc')]);
chunk('spikybed',F(20),[at(4,'k......k'),'',at(8,'TTTT'),'',at(8,'cccc')]);
chunk('tower',F(18),['','',at(2,'TTT'),'','',at(6,'TTT'),'','',at(2,'TTT'),at(2,'ccc'),'',at(6,'TTT'),at(7,'K')]);
chunk('starblk',F(16),[at(11,'e'),'','',at(5,'BsB')]);
chunk('oneup',F(14),['','',at(3,'TTT'),'','','',at(4,'u')]);
chunk('kgap','#####....#####',['','','','',at(6,'.K')]);
chunk('kbrick',F(14),[at(10,'e'),'','',at(4,'BBBB'),'','',at(5,'K')]);
chunk('shells',F(24),[at(5,'n...e...e...e'),'','',at(16,'q')]);
chunk('mixed',F(22),[at(6,'e....k'),'','',at(4,'q..BBB..m'),'','','',at(9,'K')]);

/* ================= Themen ================= */
const THEMES={
 village:{sky:['#101a45','#3a4f96','#f2b6a0'],stars:1,moon:1,aurora:0,
   far:{k:'mountains',c:['#4a5a9a','#6b7cc0'],cap:'#eef4ff'},mid:{k:'hills',c:'#2f467f',tree:'pine',tc:'#1d3360'},
   near:['house','xtree','lamp','house','pine','snowman'],gs:'snow',
   gc:{cap:'#f7fbff',capD:'#c7d9ef',body:'#5d6f9e',bodyD:'#46557f',spot:'#7586b8',line:'#2d3560'},
   brick:['#b8483a','#7d2a20','#e07a62'],hard:['#8a9ac4','#b9c6e6','#5d6b97'],plat:['#9a6a3e','#6b4423','#c99862'],
   weather:'snow',walker:'snowman',shell:['#e84a4a','#fff'],hat:1,fly:'robin',hop:'bunny',fish:'fish',music:'xmas',crystal:'#8fe9ff',tint:'rgba(40,50,120,.12)',castle:'cabin'},
 ginger:{sky:['#2e1846','#8a3f7a','#ffb0c0'],stars:1,
   far:{k:'mountains',c:['#7a3d6e','#a2588a'],cap:'#fff0f6'},mid:{k:'hills',c:'#6a2f55',tree:'lolli',tc:'#4e2140'},
   near:['cane','lolli','gingerhouse','cane','gift','lolli'],gs:'icing',
   gc:{cap:'#fff7fb',capD:'#f2cfe0',body:'#a5642e',bodyD:'#874d1f',spot:'#7a4218',line:'#4a250c'},
   brick:['#e8344a','#a31f33','#ff8a9a'],hard:['#c98a5a','#e6b48a','#8f5a32'],plat:['#fff4f8','#e0b8cc','#ffffff'],
   weather:'snow',walker:'ginger',shell:['#ff6fa5','#fff'],hat:1,fly:'robin',hop:'bunny',fish:'fish',music:'xmas',crystal:'#8fe9ff',tint:'rgba(120,40,90,.10)',castle:'gingerhouse'},
 ice:{sky:['#04101f','#0d3550','#1f6f8e'],stars:1,aurora:1,
   far:{k:'cave',c:['#0b2c44','#134a66'],cap:'#8fe9ff'},mid:{k:'hills',c:'#0f3d58',tree:'crystal',tc:'#2a7aa0'},
   near:['crystal','icicle','crystal','pine'],gs:'ice',icicles:1,
   gc:{cap:'#e8fbff',capD:'#b5e8f7',body:'#5bb8dd',bodyD:'#3d93ba',spot:'#a9e9ff',line:'#1d5a7a'},
   brick:['#7cc6e4','#3f8fb5','#c4f0ff'],hard:['#9fdcf2','#e0f8ff','#5aa8cc'],plat:['#bfeeff','#7cc6e4','#ffffff'],
   weather:'snow',walker:'iceblob',shell:['#6fd0ff','#e8fbff'],hat:0,fly:'bat',hop:'bunny',fish:'fish',music:'ice',crystal:'#8fe9ff',tint:'rgba(20,80,140,.14)',castle:'igloo'},
 shop:{sky:['#2a160c','#5a3018','#8a5630'],indoor:1,
   far:{k:'wall',c:['#5a3520','#6e4229'],cap:'#ffd166'},mid:{k:'shelves',c:'#4a2a17',tree:'gift',tc:'#3a2012'},
   near:['xtree','gift','gear','gift','lamp'],gs:'wood',
   gc:{cap:'#c93a3a',capD:'#8f2424',body:'#a8703f',bodyD:'#8a5a30',spot:'#7a4a24',line:'#4a2a12'},
   brick:['#2e9a5a','#1d5c39','#6fd69a'],hard:['#b88a5a','#dcb385','#7d5a35'],plat:['#d7a35f','#9a6a35','#f2c98a'],
   weather:'sparkle',walker:'toy',shell:['#3b8de0','#ffd166'],hat:1,fly:'robin',hop:'bunny',fish:'fish',music:'xmas',crystal:'#8fe9ff',tint:'rgba(90,40,10,.12)',castle:'cabin'},
 cherry:{sky:['#5ab4ee','#a8dcf7','#ffe6ef'],sun:1,rays:1,
   far:{k:'fuji',c:['#8aa6d6','#a9c0e6'],cap:'#ffffff'},mid:{k:'hills',c:'#9fd1ad',tree:'cherry',tc:'#ffb7d0'},
   near:['cherry','lantern','torii','cherry','bamboo'],gs:'grass',petals:1,
   gc:{cap:'#7bc96f',capD:'#5aa84f',body:'#a9744f',bodyD:'#8a5a3a',spot:'#c08a60',line:'#5a3520'},
   brick:['#d9a066','#a8743c','#f2c896'],hard:['#c9b48a','#e8d8b0','#8f7a52'],plat:['#d9362f','#9c2420','#ff6a5a'],
   weather:'petal',walker:'beetle',shell:['#6fbf4a','#e8ffd0'],hat:0,fly:'bee',hop:'frog',fish:'koi',music:'spring',crystal:'#ff9fd0',tint:'rgba(255,170,200,.08)',castle:'pagoda'},
 bamboo:{sky:['#6cc7b0','#b8e8d4','#f8f2cc'],sun:1,rays:1,
   far:{k:'mountains',c:['#7bb8a0','#9ccdb6'],cap:0},mid:{k:'hills',c:'#5aa57f',tree:'bamboo',tc:'#3f8a5a'},
   near:['bamboo','lantern','bamboo','torii','rock'],gs:'grass',
   gc:{cap:'#5fb35a',capD:'#438f40',body:'#8c6a44',bodyD:'#70522f',spot:'#a6825a',line:'#4a331a'},
   brick:['#c9a46a','#8f6f3a','#ead09a'],hard:['#a8b890','#cdd9b8','#738460'],plat:['#7fbf4f','#4f8a2f','#b0e080'],
   weather:'petal',walker:'beetle',shell:['#e0a02a','#fff2c0'],hat:0,fly:'bee',hop:'frog',fish:'koi',music:'spring',crystal:'#ff9fd0',tint:'rgba(120,200,160,.06)',castle:'pagoda'},
 koi:{sky:['#e86a8a','#f7a7a0','#ffe9c2'],sun:1,
   far:{k:'fuji',c:['#b07aa0','#c897b8'],cap:'#fff4f8'},mid:{k:'hills',c:'#a8728f',tree:'cherry',tc:'#ff9fc0'},
   near:['torii','lantern','cherry','rock'],gs:'grass',petals:1,
   gc:{cap:'#6dbf7a',capD:'#4f9d5c',body:'#8a5f45',bodyD:'#6e4a33',spot:'#a37656',line:'#4a2e1d'},
   brick:['#d96b5a','#9c3f33','#f59a88'],hard:['#b89aa8','#dcc4d0','#836877'],plat:['#d9362f','#9c2420','#ff6a5a'],
   weather:'petal',walker:'beetle',shell:['#4ab0e0','#e0f6ff'],hat:0,fly:'bee',hop:'frog',fish:'koi',music:'spring',crystal:'#ff9fd0',tint:'rgba(255,140,120,.08)',castle:'pagoda'},
 beach:{sky:['#2aa0ef','#7fd0ff','#e6f8ff'],sun:1,
   far:{k:'sea',c:['#2f9fd8','#56c1ee'],cap:'#ffffff'},mid:{k:'dunes',c:'#f0d590',tree:'palm',tc:'#2f9a4f'},
   near:['palm','umbrella','rock','palm','shell'],gs:'sand',
   gc:{cap:'#fbe9b4',capD:'#efd28a',body:'#e9c877',bodyD:'#d4ac58',spot:'#f6dfa0',line:'#9a7a32'},
   brick:['#e08a3c','#a8601f','#ffb86a'],hard:['#d9b98a','#f2dcb5','#a8865a'],plat:['#b07a44','#7a5028','#d9a46a'],
   weather:'none',walker:'crab',shell:['#ff9a6a','#fff0e0'],hat:0,fly:'gull',hop:'frog',fish:'puffer',music:'summer',crystal:'#ffe066',tint:'rgba(255,230,150,.06)',castle:'hut'},
 jungle:{sky:['#1d6b55','#4fa07a','#f7d37a'],rays:1,
   far:{k:'volcano',c:['#4a3a3a','#6a4a42'],cap:'#ff7a3d'},mid:{k:'hills',c:'#1f6b4f',tree:'palm',tc:'#145a3c'},
   near:['fern','palm','tiki','fern','rock'],gs:'jungle',lava:1,
   gc:{cap:'#4caf50',capD:'#2f8a3a',body:'#6b4a2b',bodyD:'#52371d',spot:'#84603a',line:'#2e1d0d'},
   brick:['#b9773e','#7e4d22','#e0a26a'],hard:['#8a7a6a','#b0a090','#5e5044'],plat:['#8a5a32','#5a3a1f','#b07a48'],
   weather:'ember',walker:'tiki',shell:['#e04a3a','#ffd166'],hat:0,fly:'parrot',hop:'frog',fish:'puffer',music:'summer',crystal:'#ffe066',tint:'rgba(255,140,60,.07)',castle:'hut'},
 pirate:{sky:['#e8603c','#ff9a6a','#ffd9a0'],sun:1,
   far:{k:'sea',c:['#3a6a9a','#5a8ab8'],cap:'#ffd9a0',ship:1},mid:{k:'dunes',c:'#c99a5a',tree:'palm',tc:'#2c6a3a'},
   near:['palm','barrel','rock','umbrella'],gs:'sand',
   gc:{cap:'#e9c98a',capD:'#d4ac68',body:'#9a6a3a',bodyD:'#7a5028',spot:'#b07a48',line:'#4a2a12'},
   brick:['#8a5a2a','#5a3a17','#b88a50'],hard:['#9a8a7a','#c0b0a0','#6a5a4a'],plat:['#8a5a32','#5a3a1f','#b07a48'],
   weather:'none',walker:'crab',shell:['#ff9a6a','#fff0e0'],hat:0,fly:'gull',hop:'frog',fish:'puffer',music:'summer',crystal:'#ffe066',tint:'rgba(255,120,60,.08)',castle:'hut'},
 mush:{sky:['#a8401f','#e07a3a','#f7cf86'],sun:1,rays:1,
   far:{k:'mountains',c:['#8a3f2a','#a8553a'],cap:0},mid:{k:'hills',c:'#7a3520',tree:'otree',tc:'#c4561c'},
   near:['otree','mush','pumpkin','otree','mush'],gs:'leaves',
   gc:{cap:'#e0882b',capD:'#b5601c',body:'#6b4528',bodyD:'#53341c',spot:'#82583a',line:'#2e1a0a'},
   brick:['#a8602f','#6f3d18','#d88a50'],hard:['#9a7a5a','#c0a080','#6a5038'],plat:['#d9482f','#9a2a1a','#ff7a5a'],
   weather:'leaf',walker:'shroom',shell:['#c4561c','#ffe0b0'],hat:0,fly:'bee',hop:'bunny',fish:'fish',music:'autumn',crystal:'#d9a0ff',tint:'rgba(200,90,20,.08)',castle:'castle'},
 haunt:{sky:['#120c24','#3a2456','#6a4a80'],stars:1,moon:1,fog:1,
   far:{k:'castle',c:['#2a2044','#3a2d5a'],cap:'#ffd166'},mid:{k:'hills',c:'#271d40',tree:'dead',tc:'#1a1230'},
   near:['tomb','pumpkin','deadtree','tomb','lamp'],gs:'stone',
   gc:{cap:'#7d74a8',capD:'#5d5488',body:'#4d4070',bodyD:'#3c315a',spot:'#635690',line:'#1e1636'},
   brick:['#6a5a8a','#3f3260','#9080b8'],hard:['#7a7090','#a49ab8','#514865'],plat:['#5a4a3a','#3a2d22','#7a6a55'],
   weather:'wisp',walker:'ghost',shell:['#8a5ac0','#e8d8ff'],hat:0,fly:'bat',hop:'frog',fish:'fish',music:'haunt',crystal:'#d9a0ff',tint:'rgba(60,20,90,.16)',castle:'castle'},
 tower:{sky:['#080b26','#24205a','#5a4a8a'],stars:1,
   far:{k:'spires',c:['#1c1844','#2a2560'],cap:'#ffd166'},mid:{k:'gears',c:'#201a4a',tree:'gear',tc:'#3a2f6a'},
   near:['gear','clock','gear','lamp'],gs:'brass',
   gc:{cap:'#e6c35c',capD:'#b8963a',body:'#6b5530',bodyD:'#54421f',spot:'#8a6d3f',line:'#2e2210'},
   brick:['#8a6d2f','#5a4519','#c4a050'],hard:['#a08a5a','#c8b282','#6e5c35'],plat:['#c9a24a','#8a6a22','#f2d27a'],
   weather:'sparkle',walker:'gear',shell:['#c9a24a','#fff2c0'],hat:0,fly:'crow',hop:'bunny',fish:'fish',music:'boss2',crystal:'#ffd166',tint:'rgba(40,20,90,.14)',castle:'castle'},
};
const WORLDS=[
 {name:'Winter',sub:'Heiligabend',col:'#bfe0ff'},
 {name:'Frühling',sub:'Kirschblütenland',col:'#ffc4dc'},
 {name:'Sommer',sub:'Sonnenküste',col:'#ffe08a'},
 {name:'Herbst',sub:'Nebelwald',col:'#ffb070'}];
const BOSSES={
 nut:{name:'Nussknacker-General',hp:3,w:28,h:40},
 frog:{name:'Tempelfrosch Quakuro',hp:3,w:40,h:30},
 crab:{name:'Kapitän Zangenbart',hp:4,w:44,h:30},
 raven:{name:'Graf Krächz',hp:5,w:40,h:34}};

/* ================= Level ================= */
const LV=[
 {id:'1-1',name:'Schneedorf',world:0,th:'village',ch:['intro','hill','gap2','pipes','kbrick','bricks','gap3','hill2','oneup','stairs','kgap'],
  intro:[{h:'Welt 1 · Schneedorf',t:'Die Spur beginnt im Dorf. Linke Bildschirmhälfte: Daumen auflegen und ziehen zum Laufen, weit ziehen zum Rennen. Rechte Hälfte tippen zum Springen, länger halten springt höher. Fragezeichen-Blöcke von unten anstoßen!'}]},
 {id:'1-2',name:'Lebkuchenwald',world:0,th:'ginger',ch:['intro','snails','spring','gap3','float','flyers','bricks','hill2','kgap','shells','stairs','kbrick'],
  intro:[{h:'Schneckenhäuser',t:'Spring auf eine Schnecke, dann kannst du ihr Haus wegkicken. Es räumt alles ab, was im Weg steht. Federn schleudern dich hoch hinauf.'}]},
 {id:'1-3',name:'Eisgrotte',world:0,th:'ice',ch:['mixed','pool','crusher','gap3','lake','falling','spikybed','moving','kgap','starblk','stairs'],
  intro:[{h:'Ab ins Wasser',t:'Axel ist ein Axolotl: Im Wasser schwimmt er! Tippe mehrmals auf Springen, um nach oben zu paddeln. Die Taste B wirbelt Axel herum und schaltet nahe Gegner aus.'}]},
 {id:'1-4',name:'Weihnachtswerkstatt',world:0,th:'shop',boss:'nut',ch:['intro','crusher','moving','snails','elevator','gap4','spikybed','falling','kbrick','shells','kgap'],
  after:[{h:'Der erste Kristall!',t:'Der Nussknacker-General salutiert und gibt den Eis-Kristall frei. Aus dem Fenster weht eine schwarze Feder herein. Sie duftet nach Kirschblüten: Die Spur führt in den Frühling.'}]},
 {id:'2-1',name:'Kirschblütenhain',world:1,th:'cherry',ch:['intro','hill','hoppers','gap3','kbrick','pool','flyers','hill2','spring','stairs','kgap'],
  intro:[{h:'Welt 2 · Kirschblüte',t:'Rosa Blätter tanzen im Wind. Frösche springen dir in den Weg, und Bienen kreisen über den Teichen.'}]},
 {id:'2-2',name:'Bambustempel',world:1,th:'bamboo',ch:['mixed','elevator','gap4','tower','hoppers','falling','spikybed','moving','kbrick','snails','stairs'],},
 {id:'2-3',name:'Koi-Teich',world:1,th:'koi',boss:'frog',ch:['intro','pool','lake','hoppers','kgap','float','flyers','lake','shells'],
  after:[{h:'Der zweite Kristall!',t:'Quakuro quakt zufrieden und überreicht den Blüten-Kristall. Draußen brennt die Sonne. Eine Möwenfeder zeigt den Weg: ans Meer!'}]},
 {id:'3-1',name:'Sonnenstrand',world:2,th:'beach',ch:['intro','hill','pool','gap3','flyers','lake','spring','shells','kgap','spikybed','stairs'],
  intro:[{h:'Welt 3 · Sonnenküste',t:'Heißer Sand und kühle Wellen. Krabben zwicken, Kugelfische stechen. Unter Wasser fühlt sich Axel am wohlsten.'}]},
 {id:'3-2',name:'Vulkaninsel',world:2,th:'jungle',ch:['mixed','falling','gap4','crusher','tower','spikybed','moving','kgap','falling','elevator','hoppers','stairs'],},
 {id:'3-3',name:'Piratenbucht',world:2,th:'pirate',boss:'crab',ch:['shells','lake','moving','gap4','kbrick','falling','spring','spikybed'],
  after:[{h:'Der dritte Kristall!',t:'Kapitän Zangenbart kneift sich vor Ärger in den eigenen Bart. Der Sonnen-Kristall gehört wieder Axel. Ein welkes Blatt landet auf seiner Nase. Die Spur endet am alten Uhrturm.'}]},
 {id:'4-1',name:'Pilzwald',world:3,th:'mush',ch:['intro','hill2','spring','hoppers','snails','gap4','kbrick','tower','flyers','pool','stairs'],
  intro:[{h:'Welt 4 · Nebelwald',t:'Laub wirbelt durch den Wald. Hinter dem Spukschloss wartet der Uhrturm von Graf Krächz.'}]},
 {id:'4-2',name:'Spukschloss',world:3,th:'haunt',ch:['mixed','crusher','falling','flyers','spikybed','elevator','kgap','moving','crusher','tower','gap4','stairs']},
 {id:'4-3',name:'Der Uhrturm',world:3,th:'tower',boss:'raven',final:1,ch:['shells','crusher','elevator','falling','kbrick','moving','spikybed','kgap','starblk'],
  after:[{h:'Die Zeit tickt wieder!',t:'Graf Krächz lässt die Kristalle fallen. Axel fügt alle vier zusammen, und die große Uhr springt an. Am Himmel glüht der Weihnachtsstern auf, weicher Schnee beginnt zu fallen.'},
         {h:'Fröhliche Weihnachten!',t:'Die Jahreszeiten drehen sich wieder. Axel schwimmt müde, aber stolz zurück in seinen Teich, genau rechtzeitig zur Bescherung. Danke fürs Spielen!'}]},
];
const STORY_INTRO=[
 {h:'Heiligabend im Schneedorf',t:'Tief unter dem zugefrorenen Teich schläft Axel, der kleinste Axolotl der Welt. Heute Nacht soll der Weihnachtsstern aufgehen.'},
 {h:'Der Stern erlischt',t:'Plötzlich wird es still. Der Stern ist erloschen! Graf Krächz, eine alte Krähe mit Hang zu glänzenden Dingen, hat die vier Zeitkristalle gestohlen.'},
 {h:'Die Zeit steht still',t:'Ohne die Kristalle bleibt die Welt in dieser einen Nacht stecken. Kein Frühling, kein Sommer, kein Herbst. Nur Axel kann sie zurückholen. Seine Kiemen glühen schon.'}];
