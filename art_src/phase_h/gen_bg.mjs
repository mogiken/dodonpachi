// Phase H: 4-layer night harbor background, dot-drawn, palette-locked (32 colors only).
// far 480x640 sky/moon/skyline; sea_tile 480x256 organic waves (no stripes, no x=400 band);
// mid_a/mid_b 480x1280 transparent harbor structures; fg_a 480x640 dark silhouettes + fog.
import { Pix, savePNG } from './png.mjs';
const OUT='assets/v2/bg';
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
// far
{const p=new Pix(480,640);const r=rng(42);
 const grad=['#10182e','#1d2a4a','#12203c','#162a48','#1e3c5c','#2a5670','#24384e','#2e4470'];
 for(let y=0;y<640;y++){const c=grad[Math.min(7,Math.floor(y/90))];for(let x=0;x<480;x++)p.set(x,y,c);}
 for(let i=0;i<220;i++){const x=Math.floor(r()*480),y=Math.floor(r()*380);p.set(x,y,r()>0.7?'#ffffff':'#cfe3f5');}
 p.ellipse(400,70,18,18,'#e8ffff');p.ellipse(400,70,14,14,'#ffffff');p.ellipse(396,66,3,3,'#cfe3f5');
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2;p.set(Math.round(400+Math.cos(a)*24),Math.round(70+Math.sin(a)*24),'#7fa3d0');}
 let x=0;while(x<480){const w=28+Math.floor(r()*40),h=28+Math.floor(r()*38);p.rect(x,640-h,w,h,'#10182e');
  for(let wy=640-h+5;wy<634;wy+=6)for(let wx=x+4;wx<x+w-4;wx+=6)if(r()>0.35)p.set(wx,wy,r()>0.5?'#ffd23c':'#ff9a3c');x+=w+10+Math.floor(r()*18);}
 for(let x2=0;x2<480;x2++){const s=x2*4,d=(639*480+x2)*4;for(let k=0;k<4;k++)p.data[d+k]=p.data[s+k];}
 savePNG(`${OUT}/far.png`,p);}
// sea: organic sine wave crests, foam, moonlight glints scattered (no vertical band)
{const p=new Pix(480,256);const r=rng(7);
 for(let y=0;y<256;y++){const c=y<85?'#12203c':y<170?'#162a48':'#1e3c5c';for(let x=0;x<480;x++)p.set(x,y,c);}
 // gradient shading bands via sine
 for(let y=0;y<256;y++)for(let x=0;x<480;x++){const v=Math.sin(x*0.02+y*0.05);if(v>0.85)p.set(x,y,'#2a5670');else if(v<-0.85)p.set(x,y,'#24384e');}
 // wave crests: sine curves, varying phase/length
 for(let row=0;row<14;row++){const base=row*18+Math.floor(r()*6),ph=r()*6.28,amp=2+Math.floor(r()*3);
  for(let x=0;x<480;x++){const y=Math.round(base+Math.sin(x*0.03+ph)*amp);if(y>=0&&y<256)p.set(x,y,row%3===0?'#4a6a9e':'#2a5670');if(r()>0.92&&y+1<256)p.set(x,y+1,'#7fa3d0');}}
 // foam speckles + moonlight glints (scattered, sine-offset, no column)
 for(let i=0;i<300;i++){const x=Math.floor(r()*480),y=Math.floor(r()*256);p.set(x,y,r()>0.5?'#7fa3d0':'#cfe3f5');}
 for(let i=0;i<80;i++){const x=Math.floor(300+Math.sin(i*0.7)*90+r()*40),y=Math.floor(r()*256);p.set(x,y,'#ffd23c');}
 for(let x=0;x<480;x++){const s=x*4,d=(255*480+x)*4;for(let k=0;k<4;k++)p.data[d+k]=p.data[s+k];}
 for(let y=0;y<256;y++){const s=(y*480)*4,d=(y*480+479)*4;for(let k=0;k<4;k++)p.data[d+k]=p.data[s+k];}
 savePNG(`${OUT}/sea_tile.png`,p);}
// mid helpers
const FACADES=['#1d2a4a','#24384e','#2e4470','#162a48','#3a4256'];
function building(p,x,y,w,h,r){const base=FACADES[Math.floor(r()*FACADES.length)];p.rect(x,y,w,h,base);
 p.rect(x,y,2,h,'#4a6a9e');p.rect(x+w-2,y,2,h,'#10182e');p.rect(x,y,w,3,'#10182e');p.rect(x,y+h-2,w,2,'#10182e');
 // roof: sloped cap + pipe + antenna
 p.rect(x+2,y-4,w-4,4,'#3a4256');p.rect(x+Math.floor(w*0.6),y-10,3,6,'#10182e');p.set(x+Math.floor(w*0.6)+1,y-11,'#ff2e6e');
 // scaffolding: cross braces
 for(let sy=y+8;sy<y+h-6;sy+=12){p.line(x+2,sy,x+w-2,sy+6,'#10182e');p.line(x+w-2,sy,x+2,sy+6,'#10182e');}
 for(let wy=y+6;wy<y+h-4;wy+=6)for(let wx=x+5;wx<x+w-4;wx+=6)if(r()>0.35){const c=r()>0.5?'#ffd23c':'#ff9a3c';p.set(wx,wy,c);p.set(wx+1,wy,c);}
 // pipes along side
 p.rect(x+w+2,y+10,3,h-20,'#4a6a9e');}
function container(p,x,y,w,r){const cols=['#ff9a3c','#3cb87a','#6e3cb8','#ff5a3c','#2e8a6e'];p.rect(x,y,w,14,cols[Math.floor(r()*cols.length)]);p.rect(x,y,w,2,'#10182e');p.rect(x,y+12,w,2,'#10182e');for(let dx=4;dx<w-2;dx+=6)p.rect(x+dx,y+2,1,10,'#10182e');}
function midLayer(name,seed){const p=new Pix(480,1280);const r=rng(seed);for(let i=3;i<p.data.length;i+=4)p.data[i]=0;
 for(const y1 of [640,1280]){
  let px=0;while(px<480){const seg=30+Math.floor(r()*40);p.rect(px,y1-8,seg,8,'#10182e');p.rect(px,y1-8,seg,2,'#3a4256');px+=seg+22+Math.floor(r()*30);}
  let x=8+Math.floor(r()*20);while(x<440){const w=36+Math.floor(r()*34),h=50+Math.floor(r()*60);building(p,x,y1-8-h,w,h,r);x+=w+30+Math.floor(r()*40);}
  let cx=10;while(cx<430){if(r()>0.6)container(p,cx,y1-22,30+Math.floor(r()*22),r);cx+=60+Math.floor(r()*40);}
  // crane
  const crx=60+Math.floor(r()*300);p.rect(crx,y1-150,4,142,'#3a4256');p.rect(crx-60,y1-150,120,4,'#3a4256');p.rect(crx-60,y1-150,4,30,'#3a4256');p.set(crx-60,y1-120,'#ff2e6e');p.rect(crx+26,y1-150,3,22,'#10182e');
  // bridge arc
  p.line(20,y1-90,460,y1-90,'#3a4256');p.line(20,y1-90,240,y1-130,'#3a4256');p.line(460,y1-90,240,y1-130,'#3a4256');
  // lighthouse
  const lx=40+Math.floor(r()*400);p.rect(lx,y1-110,10,102,'#1d2a4a');p.rect(lx-2,y1-118,14,8,'#10182e');p.set(lx+5,y1-120,'#ffffff');p.set(lx+4,y1-120,'#ffd23c');
  // smokestack + smoke (3-stage fog colors)
  const sx=120+Math.floor(r()*240);p.rect(sx,y1-120,12,112,'#24384e');p.rect(sx,y1-120,12,4,'#10182e');
  for(let i=0;i<8;i++)p.set(sx+6+Math.floor(r()*8)-4,y1-126-i*7,['#4a6a9e','#2e4470','#7fa3d0'][i%3]);
  // tank
  const tx=200+Math.floor(r()*180);p.ellipse(tx,y1-32,20,24,'#2e4470');p.ellipse(tx,y1-32,14,18,'#4a6a9e');p.rect(tx-14,y1-56,28,3,'#10182e');
  // 3-stage fog bands
  for(const [fy,fc] of [[y1-200,'#1d2a4a'],[y1-160,'#24384e'],[y1-120,'#2e4470']])for(let fx=0;fx<480;fx+=3)if(r()>0.6)p.set(fx,fy+Math.floor(r()*4),fc);
 }
 for(let x=0;x<480;x++){const s=x*4,d=(1279*480+x)*4;for(let k=0;k<4;k++)p.data[d+k]=p.data[s+k];}
 savePNG(`${OUT}/${name}.png`,p);}
midLayer('mid_a',11);midLayer('mid_b',23);
// fg
{const p=new Pix(480,640);const r=rng(99);for(let i=3;i<p.data.length;i+=4)p.data[i]=0;
 let x=0;while(x<480){const w=24+Math.floor(r()*24),h=10+Math.floor(r()*14);p.rect(x,640-h,w,h,'#10182e');p.rect(x,640-h,w,2,'#1d2a4a');if(r()>0.5)p.set(x+Math.floor(w/2),640-h-1,'#ff2e6e');x+=w+60+Math.floor(r()*80);}
 for(let i=0;i<6;i++){const y=Math.floor(r()*640),x0=Math.floor(r()*300),len=40+Math.floor(r()*60);for(let k=0;k<len;k++)for(const dy of [-640,0,640])p.set(x0+k,y+dy,'#1d2a4a');}
 for(let x=0;x<480;x++){const s=x*4,d=(639*480+x)*4;for(let k=0;k<4;k++)p.data[d+k]=p.data[s+k];}
 savePNG(`${OUT}/fg_a.png`,p);}
console.log('bg done');
