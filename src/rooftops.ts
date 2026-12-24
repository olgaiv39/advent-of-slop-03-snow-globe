import type { Lighting } from './globe.js';

export const roofWords=['ПОДВИГ НАРОДА','БЕССМЕРТЕН'] as const;
type Point=readonly [number,number];
// Mounting feet follow the front roof curves of the existing miniature, in image coordinates.
const roofs:readonly (readonly Point[])[]=[
  [[.059,.322],[.111,.309],[.172,.281],[.230,.267],[.293,.258],[.352,.252],[.415,.249]],
  [[.593,.255],[.650,.260],[.711,.266],[.765,.275],[.820,.288],[.878,.313],[.940,.338]],
];
// Single-stroke outlines of the separate metal letters. The Cyrillic Д has a
// raised crossbar and feet, and И uses the rising diagonal of the original.
const paths:Record<string,string>={
  'П':'M.14 .93 V.08 H.84 V.93',
  'О':'M.50 .075 C.21 .075 .10 .27 .10 .5 S.21 .925 .5 .925 C.79 .925 .90 .73 .90 .5 S.79 .075 .5 .075 Z',
  'Д':'M.075 1 V.835 H.925 V1 M.20 .835 C.31 .73 .35 .40 .35 .09 H.77 V.835',
  'В':'M.15 .925 V.08 H.52 Q.86 .08 .86 .30 Q.86 .485 .54 .485 H.15 M.54 .485 Q.90 .485 .90 .70 Q.90 .925 .57 .925 H.15',
  'И':'M.14 .08 V.925 L.86 .08 V.925',
  'Г':'M.16 .925 V.08 H.87',
  'Н':'M.14 .08 V.925 M.86 .08 V.925 M.14 .48 H.86',
  'А':'M.09 .925 L.48 .075 H.55 L.93 .925 M.24 .62 H.78',
  'Р':'M.15 .925 V.08 H.54 Q.88 .08 .88 .325 Q.88 .56 .54 .56 H.15',
  'Б':'M.85 .08 H.15 V.925 H.53 Q.89 .925 .89 .685 Q.89 .455 .53 .455 H.15',
  'Е':'M.86 .08 H.15 V.925 H.87 M.15 .48 H.72',
  'С':'M.88 .205 Q.76 .075 .52 .075 C.27 .075 .105 .235 .105 .5 S.27 .93 .52 .93 Q.77 .93 .89 .785',
  'М':'M.11 .925 V.08 L.49 .61 L.89 .08 V.925',
  'Т':'M.065 .08 H.935 M.50 .08 V.925',
};
const ink={
  blue:{face:'#a6534b',edge:'#5c3833',light:'#e5a292',glow:0},
  evening:{face:'#c45c4d',edge:'#63332d',light:'#ebad95',glow:.12},
  midnight:{face:'#dc6653',edge:'#703831',light:'#f1ab8d',glow:.20},
};
export function roofMounts(){
  return roofWords.flatMap((word,side)=>{
    const anchors=roofs[side]!,count=anchors.length-1;
    const total=Array.from(word).reduce((sum,ch)=>sum+(ch===' '?.70:1),0);
    let cursor=0;
    return Array.from(word).flatMap(ch=>{
      const slot=ch===' '?.70:1;
      const t=(cursor+slot*.5)/total;
      cursor+=slot;
      if(ch===' ')return [];
      const perspective=side===0?1-(1-t)**1.17:t**1.17;
      const offset=perspective*count,index=Math.min(count-1,Math.floor(offset)),f=offset-index;
      const [x0,y0]=anchors[index]!, [x1,y1]=anchors[index+1]!;
      const near=side===0?1-t:t;
      return [{ch,side,x:x0+(x1-x0)*f,y:y0+(y1-y0)*f,
        slope:(y1-y0)/(x1-x0),size:.0275+.0055*near,
        width:(anchors[count]![0]-anchors[0]![0])/total*(.75+.17*near),path:paths[ch]!}];
    });
  });
}
export function paintRoofs(c:CanvasRenderingContext2D,w:number,h:number,lighting:Lighting){
  const colours=ink[lighting];
  for(const glyph of roofMounts()){
    const x=glyph.x*w,y=glyph.y*h,height=glyph.size*h,width=glyph.width*w;
    const side=glyph.side===0?-1:1,slant=side*height*.045;
    const foot=height*.19;
    c.save();c.translate(x-width*.5,y);
    c.lineCap='round';
    c.lineWidth=Math.max(1,width*.105);
    c.strokeStyle='#30373b';
    c.beginPath();c.moveTo(width*.21,foot*.36);c.lineTo(width*.28,-height*.29);
    c.moveTo(width*.79,foot*.36);c.lineTo(width*.72,-height*.29);c.stroke();
    c.strokeStyle='#879096bf';c.lineWidth=Math.max(.65,width*.044);
    c.beginPath();c.moveTo(width*.14,foot*.23);c.lineTo(width*.80,foot*.38);
    c.moveTo(width*.24,-height*.14);c.lineTo(width*.75,-height*.10);c.stroke();
    c.translate(slant,-height-foot*.47);
    c.transform(width,glyph.slope*width*h/w,slant,height,0,0);
    const path=new Path2D(glyph.path);
    c.lineCap='square';c.lineJoin='round';
    if(colours.glow){
      c.save();c.globalAlpha=colours.glow;
      c.lineWidth=.27;c.strokeStyle='#e87554';c.stroke(path);c.restore();
    }
    c.save();c.translate(side*.102,.032);c.lineWidth=.171;c.strokeStyle=colours.edge;c.stroke(path);c.restore();
    c.lineWidth=.129;c.strokeStyle=colours.face;c.stroke(path);
    c.save();c.translate(0,-.021);c.lineWidth=.028;c.strokeStyle=colours.light;c.stroke(path);c.restore();
    // Snow dust on selected small horizontal caps and brackets, leaving the glyph face red.
    if('ПБЕГТ'.includes(glyph.ch)&&(Math.round(glyph.x*113)%3)!==1){
      c.strokeStyle='#e8e4d8ac';c.lineWidth=.033;
      c.beginPath();c.moveTo(.28,.019);c.lineTo(.53,.018);c.stroke();
    }
    c.restore();
  }
}
