/** An original 16-bar melody in D major. Frequencies are synthesised at playback. */
const tune=[
  [69,0,1.2],[74,1.5,.9],[78,3,1.7],[76,5,1.1],[73,6.5,1.1],
  [71,8,1.5],[66,10,.9],[69,11.5,1.5],[74,13.5,1.1],[73,15,.9],
  [69,16,1.8],[71,18.3,.7],[76,19.5,1.4],[78,21.5,1.1],[81,23.2,.9],
  [83,24.5,.9],[78,26,1.1],[76,27.5,1.6],[73,29.3,.8],[74,30.5,3.8],
  [66,0,.95],[57,0,2.1],[62,4,2.3],[57,8,2.2],[64,12,2.3],[54,16,2.4],
  [57,20,2.3],[59,24,2.6],[57,28,2.6],[62,31.25,2.8],
].sort((a,b)=>a[1]!-b[1]!);
const step=.48,cycle=36*step;
export function musicBox(){
  let context:AudioContext|undefined,bus:GainNode|undefined,timer=0,enabled=false,index=0,start=0;
  function bell(pitch:number,time:number,length:number,volume:number,type:OscillatorType='sine'){
    if(!context||!bus)return;
    const o=context.createOscillator(),v=context.createGain();
    o.type=type;o.frequency.value=440*2**((pitch-69)/12);
    v.gain.setValueAtTime(.0001,time);
    v.gain.exponentialRampToValueAtTime(volume,time+.018);
    v.gain.exponentialRampToValueAtTime(.0001,time+length);
    o.connect(v);v.connect(bus);o.start(time);o.stop(time+length+.03);
  }
  function schedule(){
    if(!context||!enabled||document.hidden)return;
    const now=context.currentTime;
    while(start+tune[index]![1]!*step<now+.22){
      const [m,beat,len]=tune[index]!;
      const t=Math.max(now+.004,start+beat!*step),high=m!>65;
      bell(m!,t,len!*step+.57,high?.074:.036,high?'sine':'triangle');
      if(high){bell(m!+12,t+.009,len!*step*.45+.22,.014,'sine');bell(m!+28.3,t+.002,.18,.006);}
      index++;
      if(index===tune.length){index=0;start+=cycle;}
    }
    timer=window.setTimeout(schedule,90);
  }
  function winding(){
    if(!context)return;
    for(let i=0;i<5;i++)bell(48+i*1.2,context.currentTime+i*.053,.09,.019,'triangle');
  }
  function suspend(){
    clearTimeout(timer);
    if(context&&bus)bus.gain.setTargetAtTime(0,context.currentTime,.05);
  }
  function begin(){
    if(!context||!bus)return;
    index=0;start=context.currentTime+.36;
    bus.gain.setTargetAtTime(.67,context.currentTime,.065);
    schedule();
  }
  return {
    async set(on:boolean){
      if(on){
        if(!context){
          context=new AudioContext();bus=context.createGain();bus.gain.value=0;bus.connect(context.destination);
        }
        await context.resume();enabled=true;begin();winding();
      }else{enabled=false;suspend();}
    },
    visibility(){if(!enabled)return;if(document.hidden)suspend();else begin();},
    shake(){if(enabled&&context&&!document.hidden)bell(81,context.currentTime+.018,.40,.011);},
  };
}
