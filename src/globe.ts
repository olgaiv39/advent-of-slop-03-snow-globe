import { clamp } from './snow.js';
import type { Snowfield } from './snow.js';
import { paintRoofs } from './rooftops.js';
import { refineRiverfront, riverReflections } from './riverfront.js';
import { excludeUpperBridge, paintBridgeReflections, paintUpperBridge } from './upper-bridge.js';

export const views=['victory','river','upper'] as const;
export type View=typeof views[number];
export const lights=['blue','evening','midnight'] as const;
export type Lighting=typeof lights[number];
export type Geometry={x:number;y:number;r:number};
type Point=readonly [number,number];
type Road=readonly Point[];
type Frame={view:View;lighting:Lighting;angle:number;zoom:number;time:number;tilt:number;quality:number;static:boolean;from?:View;mix?:number};
const root=new URL('./art/',document.baseURI);
function load(name:string){
  const image=new Image();
  image.src=new URL(name+'.webp',root).href;
  return image.decode().then(()=>image);
}
const profiles={
  blue:{brightness:1.15,tint:'#769ad4',wash:.19,sky:'#5985b3',skyAlpha:.39,gold:.28,shine:.60,flake:.74,saturation:.78},
  evening:{brightness:1.01,tint:'#243763',wash:.14,sky:'#254368',skyAlpha:.30,gold:.67,shine:.73,flake:.88,saturation:.92},
  midnight:{brightness:.73,tint:'#151e45',wash:.25,sky:'#101e46',skyAlpha:.38,gold:1,shine:.89,flake:.94,saturation:.73},
} as const;
type Photo={source:HTMLImageElement;grade:HTMLCanvasElement;lighting?:Lighting};
type Placement={left:number;top:number;width:number;height:number;pan:number};
const miniatures:Record<View,{width:number;base:number;shelves:number;seed:number}> = {
  victory:{width:1.60,base:.766,shelves:0,seed:615},
  river:{width:1.83,base:.719,shelves:1,seed:348},
  upper:{width:1.75,base:.746,shelves:1,seed:495},
};
export function framing(width:number,height:number,form:'wide'|'tall'|'quiet'|'postcard'|'clean'):Geometry{
  const independent=form==='clean'||form==='quiet';
  const narrow=form==='tall';
  const short=narrow&&height<552;
  const r=Math.min(width*(narrow?.456:independent?.43:.333),height*(short?.311:narrow?.337:form==='postcard'?.347:.398));
  return {x:width*(narrow||independent?.5:form==='postcard'?.669:.656),y:height*(short?.522:narrow?.545:form==='postcard'?.479:.451),r};
}
const createLayer=()=>document.createElement('canvas');
const ease=(n:number)=>n*n*(3-2*n);
function radial(c:CanvasRenderingContext2D,x:number,y:number,r:number,stops:readonly (readonly [number,string])[]){
  const g=c.createRadialGradient(x,y,0,x,y,Math.max(1,r));
  for(const [a,b] of stops)g.addColorStop(a,b);
  return g;
}
function cover(c:CanvasRenderingContext2D,img:HTMLImageElement,w:number,h:number,align=.62){
  const scale=Math.max(w/img.width,h/img.height),iw=img.width*scale,ih=img.height*scale;
  c.drawImage(img,(w-iw)*align,(h-ih)*.69,iw,ih);
}
function orb(c:CanvasRenderingContext2D,x:number,y:number,r:number){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
}
function shadePhoto(p:Photo,lighting:Lighting,view:View){
  if(p.lighting===lighting)return p.grade;
  const {source,grade}=p,profile=profiles[lighting];
  if(grade.width!==source.naturalWidth||grade.height!==source.naturalHeight){
    grade.width=source.naturalWidth;grade.height=source.naturalHeight;
  }
  const c=grade.getContext('2d')!;
  c.clearRect(0,0,grade.width,grade.height);
  c.save();
  c.filter=`brightness(${profile.brightness}) saturate(${profile.saturation})`;
  c.drawImage(source,0,0);
  if(view==='river')refineRiverfront(c,source,grade.width,grade.height);
  if(view==='upper')paintUpperBridge(c,grade.width,grade.height,lighting);
  c.restore();
  c.save();c.globalCompositeOperation='source-atop';c.fillStyle=profile.tint;c.globalAlpha=profile.wash;
  c.fillRect(0,0,grade.width,grade.height);c.restore();
  if(view==='victory')paintRoofs(c,grade.width,grade.height,lighting);
  p.lighting=lighting;
  return grade;
}
function depthAt(v:number){
  return .37+.63*ease(clamp((v-.41)/.53,0,1));
}
function artPoint(p:Placement,u:number,v:number):Point{
  return [p.left+u*p.width+p.pan*depthAt(v),p.top+v*p.height];
}
function plane(c:CanvasRenderingContext2D,img:HTMLCanvasElement,g:Geometry,view:View,f:Frame):Placement{
  const width=miniatures[view].width*g.r*f.zoom,height=width*img.height/img.width;
  const p={left:g.x-width/2,top:g.y+miniatures[view].base*g.r-height,width,height,pan:f.angle*g.r*.115};
  if(Math.abs(f.angle)<.008){
    c.drawImage(img,p.left,p.top,width,height);
    return p;
  }
  const strips=f.quality>1?31:23;
  for(let n=0;n<strips;n++){
    const v=n/strips,end=Math.min(1,(n+1)/strips+1/img.height);
    const [x,y]=artPoint(p,0,(v+end)*.5);
    c.drawImage(img,0,v*img.height,img.width,(end-v)*img.height,x,y-(end-v)*height*.5,width,(end-v)*height);
  }
  return p;
}

const leftLane:Road=[[.443,.443],[.427,.492],[.376,.511],[.299,.530],[.209,.562],[.135,.616],[.101,.690],[.121,.760],[.175,.815],[.251,.863],[.337,.902]];
const rightLane:Road=[[.689,.895],[.797,.859],[.873,.806],[.913,.728],[.898,.659],[.844,.605],[.762,.565],[.662,.533],[.584,.498],[.555,.438]];
const avenue:Road=[[.16,.728],[.31,.715],[.47,.687],[.64,.654],[.80,.627],[.91,.612]];
const upperRoad:Road=[[.14,.781],[.23,.756],[.35,.719],[.50,.675],[.65,.638],[.81,.620]];
function lane(p:Placement,path:Road,amount:number){
  const k=amount*(path.length-1),i=Math.min(path.length-2,Math.floor(k)),r=k-i;
  const before=path[Math.max(0,i-1)]!,a=path[i]!,b=path[i+1]!,after=path[Math.min(path.length-1,i+2)]!;
  const coordinate=(n:0|1)=>.5*(2*a[n]+(-before[n]+b[n])*r+
    (2*before[n]-5*a[n]+4*b[n]-after[n])*r*r+(-before[n]+3*a[n]-3*b[n]+after[n])*r*r*r);
  const velocity=(n:0|1)=>.5*((-before[n]+b[n])+2*(2*before[n]-5*a[n]+4*b[n]-after[n])*r+
    3*(-before[n]+3*a[n]-3*b[n]+after[n])*r*r);
  return {here:artPoint(p,coordinate(0),coordinate(1)),turn:Math.atan2(velocity(1)*p.height,velocity(0)*p.width),depth:coordinate(1)};
}
function vehicle(c:CanvasRenderingContext2D,p:Placement,path:Road,t:number,n:number,reverse:boolean,light:number){
  const a=(t/(n===0?19:23)+n*.317)%1,opacity=Math.min(1,a*9,(1-a)*9);
  if(opacity<.02)return;
  const {here:[x,y],turn,depth}=lane(p,path,reverse?1-a:a);
  const size=clamp(p.width*.0135*(.61+depth*.55),2,16);
  c.save();c.translate(x,y);c.rotate(turn+(reverse?Math.PI:0));c.globalAlpha=opacity;
  c.fillStyle='#19253299';c.fillRect(-size*.56,-size*.27,size*1.18,size*.65);
  c.fillStyle=n%2?'#8f8b81':'#4c5561';
  c.beginPath();c.roundRect(-size*.50,-size*.31,size,.60*size,size*.10);c.fill();
  c.fillStyle='#233541';c.fillRect(-size*.08,-size*.23,size*.24,size*.45);
  c.fillStyle='#ffe2ad';c.fillRect(size*.42,-size*.28,size*.14,size*.13);c.fillRect(size*.42,size*.12,size*.14,size*.13);
  c.fillStyle='#da7661';c.fillRect(-size*.52,-size*.25,size*.12,size*.15);c.fillRect(-size*.52,size*.10,size*.12,size*.15);
  c.globalAlpha=opacity*(.33+light*.43);c.scale(1,.34);
  c.fillStyle=radial(c,size*.68,0,size*1.10,[[0,'#ffdea983'],[1,'#eaa45700']]);
  c.fillRect(size*.30,-size*.8,size*1.50,size*1.6);
  c.fillStyle=radial(c,-size*.63,0,size*.75,[[0,'#ff746150'],[1,'#e2535100']]);
  c.fillRect(-size*1.38,-size*.75,size*1.5,size*1.5);c.restore();
}
const lampPoints:Record<View,Point[]>={
  victory:[[.20,.558],[.318,.646],[.269,.837],[.733,.826],[.805,.686],[.876,.591],[.772,.528],[.431,.439],[.577,.448]],
  river:[[.109,.791],[.226,.758],[.319,.741],[.426,.717],[.553,.687],[.667,.658],[.773,.638],[.867,.621],[.936,.607]],
  upper:[[.143,.745],[.278,.722],[.433,.692],[.534,.680],[.693,.692],[.805,.717]],
};
type Window=readonly [u:number,v:number,strength:number,phase:number];
const windowGrid=(centers:readonly [number,number,number,number,number,number][],seed:number):Window[]=>{
  let s=seed;
  const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  return centers.flatMap(([l,t,r,b,n,m])=>Array.from({length:n*m},(_,i):Window=>{
    const col=i%n,row=Math.floor(i/n);
    return [l+(r-l)*(col+.5)/n,t+(b-t)*(row+.52)/m,.45+rand()*.63,rand()*17];
  }));
};
const windows:Record<View,Window[]>={
  victory:windowGrid([[.118,.329,.291,.514,7,5],[.294,.282,.441,.450,5,4],[.59,.281,.729,.434,6,4],[.75,.338,.929,.537,7,5]],miniatures.victory.seed),
  river:windowGrid([[.109,.18,.234,.656,5,13],[.324,.325,.579,.637,9,8],[.66,.541,.927,.617,10,2]],miniatures.river.seed),
  upper:windowGrid([[.172,.575,.35,.66,7,2],[.514,.524,.644,.653,5,3],[.715,.566,.828,.658,5,2]],miniatures.upper.seed),
};
function embers(c:CanvasRenderingContext2D,p:Placement,view:View,f:Frame){
  const gold=profiles[f.lighting].gold,k=p.width*.0048;
  c.save();c.globalCompositeOperation='screen';
  for(const [u,v,s,t] of windows[view]){
    const [x,y]=artPoint(p,u,v);
    const glow=.55+.45*Math.sin(f.time*.22+t);
    if(glow<.48&&s<.88)continue;
    c.globalAlpha=gold*s*(.21+.53*glow);
    c.fillStyle='#ffbc74';
    c.fillRect(x-k*.20,y-k*.16,k*.41,k*.48);
  }
  for(const [u,v] of lampPoints[view]){
    const [x,y]=artPoint(p,u,v);
    c.globalAlpha=.32+gold*.46;
    c.fillStyle=radial(c,x,y,k*2.7,[[0,'#ffedb9df'],[.19,'#ffb5688c'],[1,'#f3a55b00']]);
    c.fillRect(x-k*2.7,y-k*2.7,k*5.4,k*5.4);
  }
  c.restore();
  if(view==='victory'){
    eternalFlame(c,p,f.time);
    if(!f.static){
      vehicle(c,p,leftLane,f.time,0,false,gold);
      vehicle(c,p,rightLane,f.time,1,false,gold);
    }
  }else if(!f.static){
    vehicle(c,p,view==='river'?avenue:upperRoad,f.time,0,false,gold);
    vehicle(c,p,view==='river'?avenue:upperRoad,f.time,2,true,gold);
  }
}
function eternalFlame(c:CanvasRenderingContext2D,p:Placement,time:number){
  const [x,y]=artPoint(p,.493,.788),size=p.width*.0104;
  const lean=Math.sin(time*5.2)*.17+Math.sin(time*9.1)*.063;
  const breath=.92+.13*Math.sin(time*7.7)+.09*Math.sin(time*13.9);
  c.save();c.translate(x,y);
  c.save();c.scale(1,.40);
  c.fillStyle=radial(c,0,0,size*3,[[0,'#f8a35d83'],[.46,'#df85422d'],[1,'#e3975200']]);
  c.fillRect(-size*3,-size*3,size*6,size*6);c.restore();
  c.fillStyle='#54433a';
  c.beginPath();c.ellipse(0,size*.17,size*.45,size*.19,0,0,Math.PI*2);c.fill();
  const heat=c.createLinearGradient(0,size*.14,0,-size*breath);
  heat.addColorStop(0,'#fff0c1');heat.addColorStop(.29,'#ffc671');
  heat.addColorStop(.72,'#f3944a');heat.addColorStop(1,'#f3a05339');
  c.fillStyle=heat;
  c.beginPath();c.moveTo(-size*.29,size*.06);
  c.bezierCurveTo(-size*.55,-size*.33,-size*.15,-size*.44,size*lean,-size*breath);
  c.bezierCurveTo(size*(lean+.29),-size*.61,size*.19,-size*.48,size*.32,-size*.27);
  c.quadraticCurveTo(size*.43,-size*.04,size*.14,size*.09);c.closePath();c.fill();
  c.fillStyle='#fff4cdb0';c.beginPath();c.moveTo(-size*.11,size*.055);
  c.quadraticCurveTo(-size*.17,-size*.22,size*lean*.58,-size*(breath*.56));
  c.quadraticCurveTo(size*.30,-size*.11,size*.12,size*.065);c.fill();
  c.restore();
}
function water(c:CanvasRenderingContext2D,p:Placement,view:View,f:Frame){
  if(view==='victory')return;
  const isUpper=view==='upper', gold=profiles[f.lighting].gold;
  const bounds:Point[]=isUpper?[[.12,.825],[.40,.784],[.74,.798],[.91,.827],[.82,.943],[.49,.979],[.21,.928]]:
    [[.06,.825],[.33,.748],[.69,.706],[.964,.657],[.925,.806],[.73,.901],[.51,.953],[.27,.948]];
  c.save();
  c.beginPath();
  bounds.forEach(([u,v],i)=>{const [x,y]=artPoint(p,u,v);if(i===0)c.moveTo(x,y);else c.lineTo(x,y);});
  c.closePath();c.clip();
  if(isUpper){
    const project=(u:number,v:number)=>artPoint(p,u,v);
    c.beginPath();c.rect(p.left-p.width*.2,p.top,p.width*1.4,p.height);
    excludeUpperBridge(c,project);c.clip('evenodd');
    paintBridgeReflections(c,project,p.width,p.height,f.time,f.lighting);
  }
  c.globalCompositeOperation='screen';
  if(!isUpper)for(const [u,start,length,width,colour] of riverReflections){
    const warm=colour==='warm',blue=colour==='blue';
    for(let n=0;n<11;n++){
      const depth=n/11, phase=u*97+n*2.83;
      const v=start+length*depth;
      const [x,y]=artPoint(p,u+(Math.sin(f.time*.70+phase)*.006+depth*.002)*(.35+depth),v);
      const half=p.width*width*(.12+depth*.45)*(1+.25*Math.sin(f.time*.61+phase));
      c.globalAlpha=(1-depth)*(.12+.26*(.5+.5*Math.sin(phase-f.time*.86)))*(warm?.37+gold*.70:.68);
      c.fillStyle=warm?'#efd09b':blue?'#8fb8df':'#ccdeeb';
      c.beginPath();c.ellipse(x,y,half,Math.max(.35,p.height*.0031*(.75+depth)),0,0,Math.PI*2);c.fill();
    }
  }
  for(let i=0;i<28;i++){
    const u=.12+((i*37)%77)/100,phase=i*2.395;
    const v=(isUpper?.805:.738-.073*u)+((i*17)%40)/185+.014*Math.sin(f.time*.67+phase);
    const [x,y]=artPoint(p,u+.009*Math.sin(f.time+phase),v);
    const k=p.width*(.0038+((i*13)%14)*.00074);
    c.globalAlpha=(.11+.28*(.5+.5*Math.sin(f.time*.77+phase)))*(.53+gold*.6);
    c.fillStyle=i%4===0?'#ead3ae':'#9ebed5';
    c.beginPath();c.ellipse(x,y,k,k*.14,-.07,0,Math.PI*2);c.fill();
    if(i%5===0){
      c.globalAlpha*=.45;
      c.beginPath();c.ellipse(x+k*.31,y+k*.55,k*1.4,k*.15,-.07,0,Math.PI*2);c.fill();
    }
  }
  c.restore();
}
function flakes(c:CanvasRenderingContext2D,g:Geometry,snow:Snowfield,front:boolean,f:Frame){
  const {x,y,r}=g;
  const count=f.quality>1?snow.flakes.length:Math.floor(snow.flakes.length*.63);
  const power=profiles[f.lighting].flake;
  for(let i=0;i<count;i++){
    const p=snow.flakes[i]!;
    if((p.z>=.025)!==front)continue;
    const perspective=1+p.z*.14;
    const xx=x+p.x*r*perspective,yy=y+p.y*r*perspective;
    if(p.rest && (Math.abs(p.x)<.47||i%4!==0))continue;
    const radius=Math.max(.31,p.size*r*.0036*(.68+p.z*.48));
    const a=power*p.light*(p.rest?.28:.65+p.z*.32);
    if(p.z>.55&&i%3===0&&f.quality>1){
      c.fillStyle=radial(c,xx,yy,radius*2.15,[[0,`rgba(245,248,255,${a*.84})`],[.45,`rgba(234,244,253,${a*.37})`],[1,'#f3f5ff00']]);
      c.fillRect(xx-radius*2.15,yy-radius*2.15,radius*4.3,radius*4.3);
    }else{
      c.beginPath();c.arc(xx,yy,radius,0,Math.PI*2);c.fillStyle=`rgba(239,246,255,${a})`;c.fill();
    }
  }
}

function ledge(c:CanvasRenderingContext2D,g:Geometry,view:View){
  const {x,y,r}=g,level=y+r*(miniatures[view].base-.020);
  // A soft contact shadow ties the snow disc to the collar while the flanks stay clear.
  c.save();
  c.translate(x,level+r*.037);c.scale(1,.23);
  c.fillStyle=radial(c,0,0,r*.58,[[0,'#1b1716d4'],[.47,'#28201d94'],[.75,'#26202140'],[1,'#26202100']]);
  c.fillRect(-r*.58,-r*.58,r*1.16,r*1.16);
  c.restore();

  const collar=y+r*.889;
  c.save();c.translate(x,collar);c.scale(1,.12);
  c.fillStyle=radial(c,0,0,r*.48,[[0,'#534334a2'],[.66,'#3b2e2582'],[1,'#33282100']]);
  c.fillRect(-r*.48,-r*.48,r*.96,r*.96);c.restore();
}
function seat(c:CanvasRenderingContext2D,g:Geometry,front:boolean){
  const {x,y,r}=g,cy=y+r*.900,wide=r*.551,tall=r*.111;
  const metal=c.createLinearGradient(x-wide,cy,x+wide,cy+tall);
  metal.addColorStop(0,'#5d482b');metal.addColorStop(.26,'#a08052');metal.addColorStop(.56,'#33291e');
  metal.addColorStop(.85,'#85633e');metal.addColorStop(1,'#cc9f62');
  if(!front){
    c.fillStyle='#151311';
    c.beginPath();c.ellipse(x,cy,wide,tall,0,0,Math.PI*2);c.fill();
    c.strokeStyle=metal;c.lineWidth=r*.0085;c.stroke();
  }else{
    const lip=c.createLinearGradient(0,cy-r*.031,0,cy+tall);
    lip.addColorStop(0,'#221b16');lip.addColorStop(.45,'#2d2117');lip.addColorStop(1,'#755233');
    c.fillStyle=lip;
    c.beginPath();c.ellipse(x,cy,wide,tall,0,0,Math.PI);
    c.bezierCurveTo(x-wide*.68,cy+tall*.64,x+wide*.67,cy+tall*.60,x+wide,cy);c.fill();
    c.strokeStyle=metal;c.lineWidth=r*.0085;
    c.beginPath();c.ellipse(x,cy,wide,tall,0,.03,Math.PI-.03);c.stroke();
    c.strokeStyle='#e2bc8350';c.lineWidth=r*.0022;
    c.beginPath();c.ellipse(x,cy-r*.008,wide*.967,tall*.79,0,.03,Math.PI-.03);c.stroke();
  }
}
function limitGlass(c:CanvasRenderingContext2D,g:Geometry){
  c.beginPath();c.rect(g.x-g.r-1,g.y-g.r-1,g.r*2+2,g.r*1.904+1);c.clip();
}
function caustics(c:CanvasRenderingContext2D,g:Geometry,f:Frame){
  const {x,y,r}=g;
  c.save();limitGlass(c,g);orb(c,x,y,r);c.clip();
  // Thin outer optical zone with a curved studio reflection and a lower caustic.
  const edge=c.createRadialGradient(x,y,r*.79,x,y,r);
  edge.addColorStop(0,'#bbc7df00');edge.addColorStop(.77,'#8daed12b');
  edge.addColorStop(.895,'#0d1e2d60');edge.addColorStop(.975,'#e9f1fb74');edge.addColorStop(1,'#f1dfbf38');
  c.fillStyle=edge;c.fillRect(x-r,y-r,r*2,r*2);
  const window=c.createLinearGradient(x-r*.92,y-r*.59,x-r*.39,y-r*.21);
  window.addColorStop(0,'#f7f3e718');window.addColorStop(.25,'#e1e9fa8c');
  window.addColorStop(.62,'#c6daea49');window.addColorStop(1,'#a0b7d400');
  c.globalAlpha=.72+profiles[f.lighting].shine*.22;
  c.fillStyle=window;c.beginPath();c.moveTo(x-r*.89,y-r*.40);
  c.bezierCurveTo(x-r*.82,y-r*.69,x-r*.68,y-r*.79,x-r*.51,y-r*.855);
  c.bezierCurveTo(x-r*.65,y-r*.736,x-r*.79,y-r*.44,x-r*.855,y-r*.18);
  c.bezierCurveTo(x-r*.866,y-r*.27,x-r*.888,y-r*.32,x-r*.89,y-r*.40);c.fill();
  const reflection=radial(c,x-r*.675,y-r*.695,r*.26,[[0,'#f5f2e954'],[.46,'#dedfeb26'],[1,'#a2b3cd00']]);
  c.fillStyle=reflection;c.fillRect(x-r*.98,y-r*.98,r*.55,r*.57);
  const grad=c.createLinearGradient(x-r,y-r,x+r,y+r);
  grad.addColorStop(0,'#e6f4ffc0');grad.addColorStop(.44,'#99c1e044');grad.addColorStop(.75,'#e7b66c80');grad.addColorStop(1,'#f5d49026');
  c.strokeStyle=grad;c.lineWidth=Math.max(.9,r*.0049);c.beginPath();c.arc(x,y,r*.989,-2.36,-.37);c.stroke();
  c.strokeStyle='#ffdc9678';c.lineWidth=Math.max(.8,r*.0026);c.beginPath();c.arc(x,y,r*.973,-.23,.54);c.stroke();
  c.strokeStyle='#d5efff41';c.lineWidth=r*.004;c.beginPath();c.arc(x,y,r*.985,2.14,3.54);c.stroke();
  const contact=radial(c,x+r*.11,y+r*.84,r*.53,[[0,'#d6c1a844'],[.48,'#d7ad7831'],[1,'#b3cde000']]);
  c.save();c.translate(x,y+r*.84);c.scale(1,.25);c.translate(-x,-(y+r*.84));c.fillStyle=contact;
  c.fillRect(x-r*.50,y+r*.32,r,r*1.04);c.restore();
  const rim=c.createLinearGradient(x-r*.70,y+r*.48,x+r*.64,y+r*.80);
  rim.addColorStop(0,'#b6d0e112');rim.addColorStop(.48,'#d1e1ea65');rim.addColorStop(1,'#e2b57034');
  c.strokeStyle=rim;c.lineWidth=r*.0032;
  c.beginPath();c.arc(x,y,r*.972,.60,1.14);c.stroke();
  c.restore();
}
const warmFlares:readonly Point[]=[[.56,-.68],[.73,-.56],[.88,-.36],[.92,-.13],[.99,.05]];
function reflections(c:CanvasRenderingContext2D,g:Geometry,f:Frame){
  const {x,y,r}=g;
  c.save();limitGlass(c,g);orb(c,x,y,r*.998);c.clip();
  for(const [i,[u,v]] of warmFlares.entries()){
    const k=r*(i%2?.049:.035),xx=x+r*(u-f.angle*.025),yy=y+r*v;
    c.globalAlpha=(.67+Math.sin(f.time*.58+i)*.15)*profiles[f.lighting].shine;
    c.fillStyle=radial(c,xx,yy,k,[[0,'#ffeabdcd'],[.22,'#f6c786a1'],[.57,'#e89d5d42'],[1,'#f3bb7800']]);
    c.fillRect(xx-k,yy-k,k*2,k*2);
  }
  c.restore();
}
function plinth(c:CanvasRenderingContext2D,g:Geometry,img:HTMLImageElement){
  const {x,y,r}=g,v=y+r*.795,width=r*1.58,height=width*img.height/img.width;
  c.drawImage(img,x-width*.5,v,width,height);
  const lettering=Math.max(9,r*.049);
  c.save();c.textBaseline='middle';c.textAlign='center';c.font=`600 ${lettering}px Georgia,serif`;
  c.fillStyle='#bd914e66';c.fillText('M I N S K',x,v+height*.664+Math.max(1,r*.0023));
  c.fillStyle='#372815';c.fillText('M I N S K',x,v+height*.664);
  c.restore();
}

export class Workshop {
  private room?:HTMLImageElement;
  private base?:HTMLImageElement;
  private readonly models=new Map<View,Photo>();
  private readonly pending=new Map<View,Promise<void>>();
  private starting?:Promise<void>;
  get ready(){
    return this.starting??=Promise.all([
      this.room?Promise.resolve():load('room').then(img=>{this.room=img;}),
      this.base?Promise.resolve():load('base').then(img=>{this.base=img;}),
      this.load('victory'),
    ]).then(()=>undefined).catch(error=>{this.starting=undefined;throw error;});
  }
  load(view:View):Promise<void>{
    if(this.models.has(view))return Promise.resolve();
    const seen=this.pending.get(view);
    if(seen)return seen;
    const task=load(view).then(source=>{this.models.set(view,{source,grade:createLayer()});}).finally(()=>this.pending.delete(view));
    this.pending.set(view,task);return task;
  }
  private miniature(c:CanvasRenderingContext2D,g:Geometry,view:View,f:Frame,opacity:number){
    const model=this.models.get(view);if(!model||opacity<.005)return;
    c.save();c.globalAlpha=opacity;
    const placement=plane(c,shadePhoto(model,f.lighting,view),g,view,f);
    water(c,placement,view,f);
    embers(c,placement,view,f);
    c.restore();
  }
  paint(c:CanvasRenderingContext2D,w:number,h:number,g:Geometry,f:Frame,snow:Snowfield){
    const {x,y,r}=g,profile=profiles[f.lighting];
    c.fillStyle='#130f0e';c.fillRect(0,0,w,h);
    if(this.room)cover(c,this.room,w,h);
    const halo=radial(c,x-r*.11,y+r*.03,r*1.51,[[0,'#667b8a33'],[.61,'#697b9114'],[1,'#737c9000']]);
    c.fillStyle=halo;c.fillRect(x-r*1.7,y-r*1.6,r*3.4,r*3.1);

    const ground=y+r*1.30;
    c.save();c.translate(x+r*.07,ground+r*.05);c.scale(1,.17);c.translate(-(x+r*.07),-(ground+r*.05));
    c.fillStyle=radial(c,x+r*.07,ground+r*.05,r*.90,[[0,'#bc7f384b'],[.52,'#ae713c21'],[1,'#c37f4400']]);
    c.fillRect(x-r,ground-r,r*2,r*2);c.restore();
    c.save();c.translate(x,ground);c.scale(1,.21);c.translate(-x,-ground);
    c.fillStyle=radial(c,x,ground,r*1.17,[[0,'#090704fb'],[.55,'#120b09b8'],[1,'#1c130a00']]);
    c.fillRect(x-r*1.2,ground-r*1.2,r*2.4,r*2.4);
    c.restore();

    c.save();
    c.translate(x,y+r*1.25);c.rotate(f.tilt);c.translate(-x,-(y+r*1.25));
    if(this.base){plinth(c,g,this.base);seat(c,g,false);}
    c.save();limitGlass(c,g);orb(c,x,y,r*.997);c.clip();
    if(this.room){
      c.save();c.globalAlpha=.71;
      c.translate(x,y);c.scale(1.075,1.035);c.translate(-x,-y);
      cover(c,this.room,w,h);c.restore();
      c.save();c.beginPath();c.arc(x,y,r*.997,0,Math.PI*2);c.arc(x,y,r*.835,0,Math.PI*2,true);c.clip('evenodd');
      c.globalAlpha=.30;
      c.translate(x,y);c.scale(1.16,1.14);c.translate(-x,-y);
      cover(c,this.room,w,h);c.restore();
    }
    const fluid=c.createRadialGradient(x-r*.12,y-r*.15,r*.04,x,y,r);
    fluid.addColorStop(0,`rgba(70,102,148,${profile.skyAlpha*.50})`);
    fluid.addColorStop(.77,`rgba(54,85,134,${profile.skyAlpha*.91})`);
    fluid.addColorStop(1,'#132c4899');
    c.fillStyle=fluid;c.fillRect(x-r,y-r,r*2,r*2);
    const sky=c.createLinearGradient(0,y-r,0,y+r*.73);
    sky.addColorStop(0,'#13274015');sky.addColorStop(.52,profile.sky+'64');
    sky.addColorStop(.72,'#9bbeda36');sky.addColorStop(1,'#9bbeda00');
    c.fillStyle=sky;c.fillRect(x-r,y-r,r*2,r*1.73);
    const back=radial(c,x+r*.11,y-r*.16,r*.86,[[0,'#b9d1e329'],[1,'#678eae00']]);
    c.fillStyle=back;c.fillRect(x-r,y-r,r*2,r*2);
    flakes(c,g,snow,false,f);
    ledge(c,g,f.view);
    if(f.from&&f.mix!==undefined&&f.mix<1){
      this.miniature(c,g,f.from,f,1-ease(f.mix));
      this.miniature(c,g,f.view,f,ease(f.mix));
    }else this.miniature(c,g,f.view,f,1);
    flakes(c,g,snow,true,f);
    c.restore();
    caustics(c,g,f);reflections(c,g,f);
    if(this.base)seat(c,g,true);
    c.restore();
  }
}
