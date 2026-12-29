// Phase H SE: multi-layer offline synthesis (no runtime oscillator).
// shot: zap + click + noise tick | hit: thump + noise burst + click | die: sub-bass 55Hz + noise burst + attack click + sweep (>=3 layers)
import fs from 'node:fs';
const SR=44100;
function writeWav(path,samples){const n=samples.length,data=Buffer.alloc(44+n*2);data.write('RIFF',0);data.writeUInt32LE(36+n*2,4);data.write('WAVE',8);data.write('fmt ',12);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);data.writeUInt32LE(SR,24);data.writeUInt32LE(SR*2,28);data.writeUInt16LE(2,32);data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(n*2,40);for(let i=0;i<n;i++){const v=Math.max(-1,Math.min(1,samples[i]*0.75));data.writeInt16LE(Math.round(v*32767),44+i*2);}fs.writeFileSync(path,data);}
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296*2-1;};}
function make(dur,fn){const n=Math.floor(dur*SR),out=new Float32Array(n);for(let i=0;i<n;i++)out[i]=fn(i/SR,i);return out;}
const click=(t)=> t<0.005 ? Math.sin(2*Math.PI*3000*t)*Math.exp(-t*800)*0.5 : 0;
writeWav('assets/audio/se_shot.wav',make(0.12,(t)=>{const f=1800-t*9000;const r=rng(3)();return Math.sin(2*Math.PI*f*t)*Math.exp(-t*28)*0.55 + click(t) + r*Math.exp(-t*45)*0.2;}));
writeWav('assets/audio/se_hit.wav',make(0.12,(t)=>{const r=rng(7)();return Math.sin(2*Math.PI*90*t)*Math.exp(-t*35)*0.5 + r*Math.exp(-t*30)*0.55 + click(t)*0.7;}));
writeWav('assets/audio/se_die.wav',make(0.6,(t)=>{const f=900*Math.exp(-t*3.2);const r=rng(11)();return Math.sin(2*Math.PI*55*t)*Math.exp(-t*3)*0.5 + r*Math.exp(-t*6)*0.25 + Math.sin(2*Math.PI*f*t)*Math.exp(-t*4)*0.35 + click(t)*0.5;}));
console.log('SE done (multi-layer)');
