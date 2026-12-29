// Phase H BGM: 4 sections Intro/A/B/Bridge/A' (32 bars, 140 BPM). A' differs from A (new lead/bass/drum pattern).
// Render: fluidsynth -ni -g 1.0 -r 44100 -F bgm_stage1.wav GeneralUser-GS.sf2 bgm_stage1.mid
// then ffmpeg loudnorm -> assets/audio/bgm_stage1.ogg (intermediate WAV deleted by render script)
import fs from 'node:fs';
const BPM=140,TPQ=480; const tick=b=>Math.round(b*TPQ);
function vlq(n){const b=[];do{b.unshift(n&0x7f);n>>=7;}while(n);for(let i=0;i<b.length-1;i++)b[i]|=0x80;return b;}
function track(events,name){const data=[];const push=(...x)=>data.push(...x);
 push(...vlq(0),0xff,0x03,name.length,...Buffer.from(name));
 push(...vlq(0),0xff,0x51,3,(60000000/BPM>>16)&255,(60000000/BPM>>8)&255,(60000000/BPM)&255);
 push(...vlq(0),0xff,0x58,4,4,2,24,8);
 let last=0; for(const [t,type,ch,note,vel] of events.sort((a,b)=>a[0]-b[0]||(a[1]==='off'?-1:1))){ if(type==='prog')push(...vlq(t-last),0xC0+ch,note); else push(...vlq(t-last),type==='on'?0x90+ch:0x80+ch,note,vel); last=t; }
 push(...vlq(0),0xff,0x2f,0); const len=Buffer.alloc(4);len.writeUInt32BE(data.length); return Buffer.concat([Buffer.from('MTrk'),len,Buffer.from(data)]);}
const roots={C:48,G:43,Am:45,F:41,Dm:38,E:40}; const chordTones={maj:[0,4,7],min:[0,3,7]};
function section(start,chords,lead,bass,padVel,drumStyle){
 const ev=[];
 chords.forEach((ch,i)=>{const bar=start+i*4,root=roots[ch[0]];
  for(const iv of chordTones[ch[1]]){ev.push([tick(bar),'on',1,root+12+iv,padVel],[tick(bar+4),'off',1,root+12+iv,0]);}
  for(let e=0;e<8;e++){const n=bass[e]==='5'?root+7:bass[e]==='3'?root+4:root; ev.push([tick(bar+e*0.5),'on',2,n,90],[tick(bar+e*0.5+0.45),'off',2,n,0]);}
  for(let e=0;e<8;e++){const off=lead[e]; if(off===null)continue; const n=root+24+off; ev.push([tick(bar+e*0.5),'on',0,n,100],[tick(bar+e*0.5+0.42),'off',0,n,0]);}
 });
 return {ev,drumStyle,start,nBars:chords.length};
}
const progA=[['C','maj'],['G','maj'],['Am','min'],['F','maj']];
const progB=[['Dm','min'],['G','maj'],['C','maj'],['F','maj']];
const progBridge=[['Dm','min'],['E','maj'],['F','maj'],['G','maj']];
const secs=[
 section(0,progA,[0,4,7,12,7,4,0,null],['r','r','5','r','r','5','r','r'],55,'intro'),
 section(16,[...progA,...progA],[0,4,7,12,15,12,7,4],['r','5','r','5','r','5','r','5'],60,'main'),
 section(48,[...progB,...progB],[0,3,7,12,10,7,3,0],['r','r','3','r','r','3','r','r'],60,'main2'),
 section(80,progBridge,[12,10,7,4,0,4,7,null],['r','5','r','5','r','5','r','5'],50,'bridge'),
 section(96,[...progA,...progA],[0,7,12,15,12,7,4,0],['5','r','r','5','r','r','5','r'],50,'outro'),
];
const all=[]; const drums=[];
for(const s of secs){ all.push(...s.ev);
 for(let bar=0;bar<s.nBars;bar++){const b=s.start+bar*4;
  if(s.drumStyle==='intro'){ for(const beat of [0,2]) drums.push([tick(b+beat),'on',9,36,110],[tick(b+beat+0.2),'off',9,36,0]); for(let e=0;e<8;e+=2) drums.push([tick(b+e*0.5),'on',9,42,80],[tick(b+e*0.5+0.15),'off',9,42,0]); }
  else if(s.drumStyle==='main'){ for(const beat of [0,1,2,3]) drums.push([tick(b+beat),'on',9,36,110],[tick(b+beat+0.2),'off',9,36,0]); for(const beat of [1,3]) drums.push([tick(b+beat),'on',9,38,100],[tick(b+beat+0.2),'off',9,38,0]); for(let e=0;e<8;e++) drums.push([tick(b+e*0.5),'on',9,42,e%2?70:90],[tick(b+e*0.5+0.15),'off',9,42,0]); }
  else if(s.drumStyle==='main2'){ for(const beat of [0,2]) drums.push([tick(b+beat),'on',9,36,110],[tick(b+beat+0.2),'off',9,36,0]); for(const beat of [1,3]) drums.push([tick(b+beat),'on',9,38,100],[tick(b+beat+0.2),'off',9,38,0]); for(let e=0;e<8;e++) drums.push([tick(b+e*0.5),'on',9,46,e%2?60:85],[tick(b+e*0.5+0.15),'off',9,46,0]); }
  else if(s.drumStyle==='bridge'){ for(const beat of [0,1.5,2,3]) drums.push([tick(b+beat),'on',9,36,110],[tick(b+beat+0.2),'off',9,36,0]); for(let e=0;e<8;e++) drums.push([tick(b+e*0.5),'on',9,42,75],[tick(b+e*0.5+0.15),'off',9,42,0]); }
  else { for(const beat of [0,2]) drums.push([tick(b+beat),'on',9,36,100],[tick(b+beat+0.2),'off',9,36,0]); for(const beat of [1,3]) drums.push([tick(b+beat),'on',9,38,90],[tick(b+beat+0.2),'off',9,38,0]); }
 }
}
all.push([tick(127.5),'on',0,65,100],[tick(128),'off',0,65,0],[tick(127.5),'on',2,41,90],[tick(128),'off',2,41,0]);
for(const iv of [0,4,7]) all.push([tick(127.5),'on',1,53+iv,80],[tick(128),'off',1,53+iv,0]);
const byCh={0:[],1:[],2:[],9:[]}; for(const e of all) byCh[e[2]].push(e);
byCh[0].push([0,'prog',0,81,0]); byCh[1].push([0,'prog',1,48,0]); byCh[2].push([0,'prog',2,38,0]);
const header=Buffer.alloc(14); header.write('MThd',0); header.writeUInt32BE(6,4); header.writeUInt16BE(1,8); header.writeUInt16BE(4,10); header.writeUInt16BE(TPQ,12);
fs.writeFileSync('audio_src/phase_h/bgm_stage1.mid',Buffer.concat([header,track(byCh[0].map(e=>[e[0],e[1],0,e[3],e[4]]),'lead'),track(byCh[1].map(e=>[e[0],e[1],1,e[3],e[4]]),'pad'),track(byCh[2].map(e=>[e[0],e[1],2,e[3],e[4]]),'bass'),track(drums,'drums')]));
console.log('MIDI 32 bars, 5 sections (Intro/A/B/Bridge/A-prime)');
