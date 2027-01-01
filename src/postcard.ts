import { framing } from './globe.js';
import type { Lighting, View, Workshop } from './globe.js';
import type { Snowfield } from './snow.js';
import { words } from './locale.js';
import type { Language } from './locale.js';

export type Card={view:View;lighting:Lighting;greeting:string;recipient:string;signature:string;style:'serif'|'italic'|'plain';language:Language};
const serif='Georgia, "Times New Roman", "Liberation Serif", serif';
const sans='system-ui, "Segoe UI", "DejaVu Sans", sans-serif';
function wrap(c:CanvasRenderingContext2D,incoming:string,limit:number):string[]{
  const lines:string[]=[];
  let line='';
  for(const word of incoming.split(/\s+/u)){
    if(c.measureText(line?line+' '+word:word).width<=limit){line=line?line+' '+word:word;continue;}
    if(line){lines.push(line);line='';}
    for(const ch of word){
      if(line&&c.measureText(line+ch).width>limit){lines.push(line);line='';}
      line+=ch;
    }
  }
  if(line)lines.push(line);
  return lines;
}
export async function makePostcard(workshop:Workshop,snow:Snowfield,card:Card,clean:boolean,time:number,angle:number,zoom:number){
  const particles=snow.flakes.map(flake=>({...flake}));
  await workshop.ready;
  await workshop.load(card.view);
  const out=document.createElement('canvas'),t=words[card.language];
  const w=2400,h=1800;
  out.width=w;out.height=h;
  const c=out.getContext('2d')!;
  const g=framing(w,h,clean?'clean':'postcard');
  workshop.paint(c,w,h,g,{view:card.view,lighting:card.lighting,time,angle,zoom,tilt:0,quality:2,static:false},particles);
  if(clean)return out;
  const margin=106,x=159,textWidth=760;
  const ink=c.createLinearGradient(0,0,w*.5,0);
  ink.addColorStop(0,'#1b100cf7');ink.addColorStop(.57,'#1f1510dc');ink.addColorStop(1,'#21160e00');
  c.fillStyle=ink;c.fillRect(0,0,w*.52,h);
  c.lineWidth=2;c.strokeStyle='#c2a2779f';c.strokeRect(margin,margin,w-margin*2,h-margin*2);
  c.lineWidth=.9;c.strokeStyle='#ac915875';c.strokeRect(margin+13,margin+13,w-(margin+13)*2,h-(margin+13)*2);
  c.fillStyle='#c4a472';c.fillRect(x,443,86,2);
  c.font=`32px ${sans}`;c.fillText(t.minsk.toLocaleUpperCase(card.language)+'  ·  '+t.belarus.toLocaleUpperCase(card.language),x,413);
  let y=580;
  if(card.recipient){
    c.fillStyle='#e2c7a4';c.font=`italic 48px ${serif}`;
    for(const row of wrap(c,card.recipient,textWidth)){c.fillText(row,x,y);y+=61;}
    y+=35;
  }
  const family=card.style==='plain'?sans:serif;
  const style=card.style==='italic'?'italic ':'';
  let size=116,rows:string[];
  do {
    c.font=`${style}${size}px ${family}`;
    rows=wrap(c,card.greeting||t.cardCaption,textWidth);
    if(rows.length<=4)break;
    size-=8;
  }while(size>65);
  c.fillStyle='#f8ead2';
  for(const row of rows){c.fillText(row,x,y);y+=size*1.10;}
  if(card.signature){
    c.font=`italic 49px ${serif}`;c.fillStyle='#dec2a1';y+=36;
    for(const row of wrap(c,card.signature,textWidth)){c.fillText(row,x,y);y+=60;}
  }
  const location=card.view==='victory'?t.victory:`${t.river} · ${card.view==='upper'?t.upper:t.waterfront}`;
  c.font=`33px ${sans}`;c.fillStyle='#e1c49b';c.fillText(location,x,h-203);
  return out;
}
