import type { Frame, Geometry, Point } from './geometry.js';

export function radial(c:CanvasRenderingContext2D,x:number,y:number,r:number,stops:readonly (readonly [number,string])[]){
  const g=c.createRadialGradient(x,y,0,x,y,Math.max(1,r));
  for(const [a,b] of stops)g.addColorStop(a,b);
  return g;
}
export function orb(c:CanvasRenderingContext2D,x:number,y:number,r:number){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
}
export function seat(c:CanvasRenderingContext2D,g:Geometry,front:boolean){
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
export function limitGlass(c:CanvasRenderingContext2D,g:Geometry){
  c.beginPath();c.rect(g.x-g.r-1,g.y-g.r-1,g.r*2+2,g.r*1.904+1);c.clip();
}
export function caustics(c:CanvasRenderingContext2D,g:Geometry,shine:number){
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
  c.globalAlpha=.72+shine*.22;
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
export function reflections(c:CanvasRenderingContext2D,g:Geometry,f:Frame,shine:number){
  const {x,y,r}=g;
  c.save();limitGlass(c,g);orb(c,x,y,r*.998);c.clip();
  for(const [i,[u,v]] of warmFlares.entries()){
    const k=r*(i%2?.049:.035),xx=x+r*(u-f.angle*.025),yy=y+r*v;
    c.globalAlpha=(.67+Math.sin(f.time*.58+i)*.15)*shine;
    c.fillStyle=radial(c,xx,yy,k,[[0,'#ffeabdcd'],[.22,'#f6c786a1'],[.57,'#e89d5d42'],[1,'#f3bb7800']]);
    c.fillRect(xx-k,yy-k,k*2,k*2);
  }
  c.restore();
}
export function plinth(c:CanvasRenderingContext2D,g:Geometry,img:HTMLImageElement){
  const {x,y,r}=g,v=y+r*.795,width=r*1.58,height=width*img.height/img.width;
  c.drawImage(img,x-width*.5,v,width,height);
  const lettering=Math.max(9,r*.049);
  c.save();c.textBaseline='middle';c.textAlign='center';c.font=`600 ${lettering}px Georgia,serif`;
  c.fillStyle='#bd914e66';c.fillText('M I N S K',x,v+height*.664+Math.max(1,r*.0023));
  c.fillStyle='#372815';c.fillText('M I N S K',x,v+height*.664);
  c.restore();
}
