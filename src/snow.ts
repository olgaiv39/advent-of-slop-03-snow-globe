export type Flake={x:number;y:number;z:number;vx:number;vy:number;vz:number;size:number;light:number;rest:boolean};
export const sphere=.964;
export const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const floor=(z:number)=>.67+.067*z;
function random(seed:number){
  let s=seed>>>0;
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
}
export class Snowfield {
  readonly flakes:Flake[];
  private readonly random:()=>number;
  private spawn=0;
  private quiet=0;
  private swirl=0;
  constructor(count:number,seed=9077){
    this.random=random(seed);
    this.flakes=Array.from({length:count},(_,i)=>{
      const p:Flake={x:0,y:0,z:0,vx:0,vy:0,vz:0,size:.55+this.random()**2*1.28,light:.30+.60*this.random(),rest:false};
      this.seed(p,i>count*.29);
      return p;
    });
  }
  private seed(p:Flake,rest:boolean){
    const r=this.random,theta=r()*Math.PI*2;
    const spread=rest?.63*Math.sqrt(r()):.51*Math.sqrt(r());
    p.x=Math.cos(theta)*spread;p.z=Math.sin(theta)*spread;
    p.y=rest?floor(p.z):(-.71+r()*.70);
    p.vx=0;p.vy=rest?0:.045+r()*.054;p.vz=0;p.rest=rest;
  }
  shake(force=1,direction=0){
    const amount=clamp(force,.2,1.35);
    this.quiet=0;
    this.swirl=clamp(this.swirl+.53*amount,.14,1.15);
    const r=this.random;
    for(const p of this.flakes){
      const theta=r()*Math.PI*2;
      if(p.rest){p.rest=false;p.y-=.008;}
      p.vx=clamp(p.vx*.6+Math.cos(theta)*(.16+.48*r())*amount+direction*.22,-1.35,1.35);
      p.vy=clamp(p.vy*.35-(.53+.66*r())*amount,-1.48,.2);
      p.vz=clamp(p.vz*.55+Math.sin(theta)*(.24+.43*r())*amount,-1.25,1.25);
    }
  }
  update(seconds:number,time:number){
    const dt=clamp(seconds,0,.043);
    if(dt===0)return;
    const r=this.random;
    this.quiet+=dt;
    this.swirl*=Math.exp(-dt*.36);
    const drift=time*.67,drag=Math.exp(-dt*(.82+this.swirl*.44));
    for(const p of this.flakes){
      if(p.rest)continue;
      const weight=p.size*.030+.081,force=this.swirl;
      p.vx=(p.vx+dt*(Math.sin(p.y*4+p.z*6+drift)*(.011+force*.23)-p.y*.23*force))*drag;
      p.vy=(p.vy+dt*(weight+p.x*.39*force+Math.sin(p.x*3-p.z*6+drift)*force*.16))*drag;
      p.vz=(p.vz+dt*(Math.cos(p.x*5+p.y*4-drift)*(.011+force*.24)-p.x*.31*force))*drag;
      p.x+=dt*p.vx;p.y+=dt*p.vy;p.z+=dt*p.vz;
      const d=Math.hypot(p.x,p.y,p.z);
      if(d>sphere){
        const x=p.x/d,y=p.y/d,z=p.z/d,normal=p.vx*x+p.vy*y+p.vz*z;
        p.x=x*sphere;p.y=y*sphere;p.z=z*sphere;
        if(normal>0){p.vx-=x*normal*1.23;p.vy-=y*normal*1.23;p.vz-=z*normal*1.23;}
      }
      const ground=floor(p.z);
      if(p.y>=ground){
        p.y=ground;
        if(force>.33&&p.vy>.22){p.vy*=-.23;p.vx*=.79;p.vz*=.79;}
        else{p.rest=true;p.vx=0;p.vy=0;p.vz=0;}
      }
    }
    if(this.quiet>7){
      this.spawn+=dt*(2.5+this.flakes.length*.002);
      while(this.spawn>=1){
        this.spawn--;
        for(let attempt=0;attempt<12;attempt++){
          const p=this.flakes[Math.floor(r()*this.flakes.length)];
          if(p?.rest){this.seed(p,false);break;}
        }
      }
    }
  }
}
