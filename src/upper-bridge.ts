import type { Lighting } from './globe.js';

type Point=readonly [number,number];
type Project=(u:number,v:number)=>Point;

// View south across the Svislach. The NNE Trinity-side landing projects nearer
// and left of the SSW city-centre landing (OSM 25379425 and 38573774).
const city:[Point,Point]=[[.800,.694],[.893,.679]];
const trinity:[Point,Point]=[[.590,.915],[.717,.905]];
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const mix=(a:Point,b:Point,t:number):Point=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
function deck(t:number,cross:number):Point{
  const [u,v]=mix(mix(...city,cross),mix(...trinity,cross),t);
  return [u,v-.011*Math.sin(Math.PI*t)];
}
const lamps=[[.10,.96],[.31,.04],[.58,.96],[.78,.04]] as const;
const warmth={blue:.62,evening:.84,midnight:1};
const grit=(n:number)=>{const a=Math.sin(n*17.57+3.46)*13482.53;return a-Math.floor(a);};

function trace(c:CanvasRenderingContext2D,points:readonly Point[]){
  c.moveTo(...points[0]!);
  for(const point of points.slice(1))c.lineTo(...point);
}
function area(c:CanvasRenderingContext2D,fill:string|CanvasGradient,points:readonly Point[]){
  c.fillStyle=fill;c.beginPath();trace(c,points);c.closePath();c.fill();
}
function line(c:CanvasRenderingContext2D,colour:string,width:number,points:readonly Point[]){
  c.strokeStyle=colour;c.lineWidth=width;c.beginPath();trace(c,points);c.stroke();
}
const edge=(side:number,dy=0):Point[]=>Array.from({length:13},(_,i)=>{
  const [u,v]=deck(i/12,side);return [u,v+dy];
});
const archDepth=(t:number)=>lerp(.057,.024,t)-.029*Math.sin(Math.PI*t)**.86;
const arch=():Point[]=>Array.from({length:19},(_,i)=>{
  const t=i/18,[u,v]=deck(t,1);
  return [u,v+archDepth(t)];
});
const fascia=[...edge(1),...arch().reverse()];
const outline=[...edge(0),...arch().reverse()];

export function paintUpperBridge(c:CanvasRenderingContext2D,w:number,h:number,lighting:Lighting){
  // Use one physical unit per pixel of source width. This keeps fine metalwork crisp.
  const k=h/w;
  c.save();c.scale(w,w);c.lineCap='round';c.lineJoin='round';
  const fit=(points:readonly Point[])=>points.map(([u,v]):Point=>[u,v*k]);
  const fill=(colour:string|CanvasGradient,points:readonly Point[])=>area(c,colour,fit(points));
  const stroke=(colour:string,width:number,points:readonly Point[])=>line(c,colour,width,fit(points));

  // Short cropped approaches join the planted embankments at the ends of the model.
  const approach=c.createLinearGradient(.849,.685*k,.893,.635*k);
  approach.addColorStop(0,'#706e6e');approach.addColorStop(.65,'#827e78b0');approach.addColorStop(1,'#8b848600');
  fill(approach,[city[0],[.831,.664],[.872,.631],[.945,.632],[.918,.653],city[1]]);
  stroke('#dedbd9bb',.0014,[[.798,.694],[.824,.674],[.850,.653]]);
  const landing=c.createLinearGradient(0,.912*k,0,.954*k);
  landing.addColorStop(0,'#555963');landing.addColorStop(.58,'#77777cba');landing.addColorStop(1,'#bfc4cc00');
  fill(landing,[trinity[0],trinity[1],[.708,.930],[.676,.942],[.618,.951],[.553,.955],[.569,.933]]);
  stroke('#e1e2e4bf',.0021,[[.558,.951],[.573,.933],[.590,.914]]);

  // The actual 1967 bridge has a shallow concrete arch under a broad road deck.
  const concrete=c.createLinearGradient(.62,.95*k,.86,.69*k);
  concrete.addColorStop(0,'#696967');concrete.addColorStop(.28,'#96938e');
  concrete.addColorStop(.57,'#9b9996');concrete.addColorStop(1,'#777272');
  fill(concrete,fascia);
  stroke('#454747',.0021,arch());
  stroke('#bec2c5',.0015,edge(1,.005));
  for(let i=0;i<88;i++){
    const t=grit(i+16), [u,v]=deck(t,1);
    const depth=archDepth(t);
    const inset=grit(i+113)*depth*.78;
    stroke(i%4===0?'#d4d1c32d':'#3e424b27',.00045,[[u,v+.004+inset],[u+.0011,v+.002+inset]]);
  }

  const road=c.createLinearGradient(.65,.92*k,.86,.68*k);
  road.addColorStop(0,'#555963');road.addColorStop(.72,'#696b6d');road.addColorStop(1,'#706e6e');
  fill(road,[...edge(0),...edge(1).reverse()]);
  for(const [outer,inner] of [[0,.105],[1,.895]] as const){
    fill('#babbbd',[...edge(outer),...edge(inner).reverse()]);
    stroke('#dadadd',.0027,edge(outer));
    stroke('#77787a',.0009,edge(inner));
  }
  for(const cross of [.235,.365,.635,.765]){
    for(let i=0;i<8;i++){
      stroke('#d8d5ca87',.0007,[deck(i/8+.015,cross),deck(i/8+.078,cross)]);
    }
  }
  stroke('#d2cfc0aa',.0008,edge(.493));stroke('#c5c3b9a2',.0008,edge(.507));

  // Scattered packed snow and sand soften the edges against the photographed miniature.
  for(let i=0;i<540;i++){
    const t=grit(i+302),snow=i%9<5,side=i%2;
    const offset=snow?grit(i+800)*.11:grit(i+800);
    const [u,v]=deck(t,side?1-offset:offset);
    c.fillStyle=snow?(i%3===0?'#eef0f195':'#cbd2d454'):'#a49d9236';
    c.beginPath();c.ellipse(u,v*k,.0004+grit(i+990)*.0011,.00023+grit(i+730)*.00048,-.2,0,Math.PI*2);c.fill();
  }
  for(const side of [0,1]){
    const railHeight=(t:number)=>lerp(.015,.021,t);
    const rail=(t:number):Point=>{const [u,v]=deck(t,side);return [u,v-railHeight(t)];};
    stroke('#40444b',.0015,Array.from({length:13},(_,i)=>rail(i/12)));
    stroke('#888a8c',.0007,edge(side,-.005));
    for(let i=0;i<=31;i++){
      const t=i/31;
      stroke(i%5===0?'#343a44':'#4b4d55',i%5===0?.00135:.0006,[deck(t,side),rail(t)]);
      if(i%3!==1){
        const [u,v]=rail(t);
        stroke('#c8cbd0',.00077,[[u-.001,v+.0008],[u+.002,v-.0013]]);
      }
    }
  }
  for(const [t,side] of lamps){
    const [u,v]=deck(t,side);
    const reach=side>.5?-.010:.012,height=lerp(.048,.076,t);
    const tip=u+reach,head=(v-height)*k;
    stroke('#383b45',.00145,[[u,v],[u,v-height+.010],[u+reach*.35,v-height+.003],[tip,v-height]]);
    const glow=c.createRadialGradient(tip,head,0,tip,head,.009);
    glow.addColorStop(0,'#ffe9b8');
    glow.addColorStop(.21,`rgba(246,198,129,${warmth[lighting]*.60})`);
    glow.addColorStop(1,'#fbd29800');
    c.fillStyle=glow;c.fillRect(tip-.009,head-.009,.018,.018);
    c.fillStyle='#ffe2ad';c.beginPath();c.ellipse(tip,head,.0018,.0009,-.10,0,Math.PI*2);c.fill();
  }
  c.restore();
}

// Clip ripples to the river and exclude the solid road and concrete fascia.
export function excludeUpperBridge(c:CanvasRenderingContext2D,project:Project){
  trace(c,outline.map(([u,v])=>project(u,v)));c.closePath();
}

export function paintBridgeReflections(c:CanvasRenderingContext2D,project:Project,width:number,height:number,time:number,lighting:Lighting){
  c.save();
  c.globalCompositeOperation='multiply';
  c.fillStyle='#24344c';
  for(let i=0;i<19;i++){
    const t=.14+i*.036,[u,v]=deck(t,1);
    const [x,y]=project(u+.014,v+archDepth(t)+.019);
    c.globalAlpha=.13*Math.sin(Math.PI*t);
    c.beginPath();c.ellipse(x,y,width*.018,height*.011,-.18,0,Math.PI*2);c.fill();
  }
  c.globalCompositeOperation='screen';
  for(const [t,side] of lamps){
    // Reflected points are vertically below each lamp, with the road occluding the far row.
    const [u,v]=deck(t,side);
    for(let i=0;i<13;i++){
      const d=i/13,phase=i*2.7+t*16;
      const [x,y]=project(u+(side>.5?-.010:.012)+Math.sin(time*.8+phase)*(.002+d*.005),v+.026+d*.074);
      const half=width*(.0018+d*.007)*(1+.25*Math.sin(time+phase));
      c.globalAlpha=(1-d)*warmth[lighting]*(.12+.32*(.5+.5*Math.sin(phase-time*.87)));
      c.fillStyle=i%3===0?'#ffdead':'#d6a468';
      c.beginPath();c.ellipse(x,y,half,height*(.0017+d*.002),0,0,Math.PI*2);c.fill();
    }
  }
  c.restore();
}
