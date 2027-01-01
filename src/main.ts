import './style.css';
import { Workshop,framing,lights,views } from './globe.js';
import type { Geometry,Lighting,View } from './globe.js';
import { clamp,Snowfield } from './snow.js';
import { icon } from './icons.js';
import type { Icon } from './icons.js';
import { isLanguage,languages,words } from './locale.js';
import type { Language,Word } from './locale.js';
import { musicBox } from './music.js';
import { makePostcard } from './postcard.js';
import { roofWords } from './rooftops.js';
import type { Card } from './postcard.js';

const app=document.querySelector<HTMLElement>('#app')!;
const glyph=(id:string,name:Icon,word:Word,classes='')=>`<button id="${id}" type="button" class="${classes}" data-a="${word}">${icon(name)}</button>`;
const tab=(id:string,name:Word,key:string)=>`<button type="button" data-${key}="${id}" data-t="${name}" aria-pressed="false"></button>`;
app.innerHTML=`
<header class="mast">
  <button type="button" class="signature" id="home" data-a="reset">${icon('gem')} <span data-t="minsk"></span><span class="place-country" data-t="belarus"></span></button>
  <nav class="collections" data-a="locations">
    ${tab('victory','victory','collection')}${tab('river','river','collection')}
  </nav>
  <div class="languages" role="group" data-a="language">
    ${languages.map(lang=>`<button type="button" data-lang="${lang}" aria-pressed="false">${lang.toUpperCase()}</button>`).join('<span aria-hidden="true">·</span>')}
  </div>
</header>
<section class="stage">
  <canvas id="canvas" aria-hidden="true"></canvas>
  <div class="opening">
    <div class="opening-place" id="opening-place">${icon('gem')} <span id="place-name"></span></div>
    <h1><span data-t="titleTop"></span> <em data-t="titleBottom"></em></h1>
    <p class="subtitle" data-t="subtitle"></p>
    <button id="shake" class="shake" type="button">${icon('shake')} <span data-t="shake"></span></button>
    <p class="gesture-hint" data-t="hint"></p>
  </div>
  <button id="globe-hit" class="globe-hit" type="button" data-a="globe"></button>
  <span id="roof-inscription" class="sr-only" lang="ru">${roofWords.join(' · ')}</span>
  <div class="viewpoints" id="viewpoints" role="group" data-a="viewpoints" hidden>
    ${tab('river','waterfront','view')}${tab('upper','upper','view')}
  </div>
  <div class="load-message" id="load-message" hidden><span id="load-text"></span><button id="retry" data-t="retry" type="button" hidden></button></div>
  <button id="restore" class="restore icon-button" data-a="show" type="button" hidden>${icon('restore')}</button>
</section>
<footer class="tools">
  <div class="lighting" role="group" data-a="lighting">
    <span class="rail-label" data-t="lighting"></span>
    ${lights.map(light=>tab(light,light,'light')).join('')}
  </div>
  <p class="scene-note" id="scene-note"></p>
  <div class="actions" role="group" data-a="view">
    ${glyph('sound','key','soundOn','icon-button music')}${glyph('zoom-out','minus','zoomOut','icon-button')}${glyph('zoom-in','plus','zoomIn','icon-button')}
    ${glyph('reset','reset','reset','icon-button')}${glyph('hide','hide','hide','icon-button')}
    <button id="postcard" class="card-button" type="button" data-a="postcard">${icon('postcard')} <span data-t="postcard"></span></button>
  </div>
</footer>
<dialog id="card-dialog" aria-labelledby="card-heading">
  <div class="dialog-heading"><h2 id="card-heading" data-t="postcardTitle"></h2>${glyph('close-card','close','close','icon-button')}</div>
  <form class="card-form" onsubmit="return false">
    <div class="two-fields">
      <label><span data-t="cardPlace"></span><select id="card-place"></select></label>
      <label><span data-t="cardLight"></span><select id="card-light"></select></label>
    </div>
    <label><span data-t="greeting"></span><textarea rows="2" maxlength="96" id="greeting"></textarea></label>
    <div class="two-fields">
      <label><span data-t="recipient"></span><input id="recipient" maxlength="48"></label>
      <label><span data-t="signature"></span><input id="signature" maxlength="48"></label>
    </div>
    <label><span data-t="type"></span><select id="card-type"></select></label>
    <div class="downloads">
      <button id="clean" type="button">${icon('down')} <span data-t="clean"></span></button>
      <button id="personal" type="button">${icon('down')} <span data-t="personal"></span></button>
    </div>
  </form>
  <p class="card-status" id="card-status" role="status"></p>
</dialog>
<div id="status" class="sr-only" role="status"></div>`;

const byId=<T extends HTMLElement=HTMLElement>(name:string)=>document.getElementById(name) as T;
const canvas=byId<HTMLCanvasElement>('canvas'),ctx=canvas.getContext('2d',{alpha:false});
if(!ctx)throw new Error('Canvas 2D is unavailable');
const stage=app.querySelector<HTMLElement>('.stage')!,hit=byId<HTMLButtonElement>('globe-hit');
const cardDialog=byId<HTMLDialogElement>('card-dialog');
const workshop=new Workshop(), snow=new Snowfield(346),music=musicBox();
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const remembered='minsk-under-glass-v1';
type State={language:Language;view:View;lighting:Lighting;zoom:number;angle:number;nyamiha:'river'|'upper'};
const state:State=(()=>{
  let saved:Partial<State>={};
  try{saved=JSON.parse(localStorage.getItem(remembered)??'{}')??{};}catch{/* Storage is optional. */}
  const param=new URLSearchParams(location.search).get('lang');
  return {
    language:isLanguage(param)?param:isLanguage(saved.language)?saved.language:'en',
    view:views.find(v=>v===saved.view)??'victory',
    lighting:lights.find(v=>v===saved.lighting)??'evening',zoom:typeof saved.zoom==='number'?clamp(saved.zoom,.83,1.34):1,
    angle:typeof saved.angle==='number'?clamp(saved.angle,-1,1):0,nyamiha:saved.nyamiha==='upper'?'upper':'river',
  };
})();
let display:View='victory',requestedView:View=state.view,previousView:View|undefined;
let transition=1,selected=0,hidden=false,sound=false,ready=false,loading=false,failed=false;
let frameTime=3,tilt=0,tiltSpeed=0,angle=state.angle,zoom=state.zoom,dirty=true;
let w=1,h=1,dpr=1,g:Geometry={x:0,y:0,r:1},quality=2,slow=0;
let last=0,count=0,measure=performance.now();
const t=()=>words[state.language];
const wordFor=(view:View,detail=false):Word=>view==='victory'?(detail?'victoryNote':'victory'):(detail?(view==='upper'?'upperNote':'riverNote'):'river');

function save(){
  try{localStorage.setItem(remembered,JSON.stringify(state));}catch{/* Storage is optional. */}
}
function titleFor(view:View){
  return view==='victory'?t().victory:`${t().river} · ${view==='upper'?t().upper:t().waterfront}`;
}
function announce(text:string){byId('status').textContent=text;}
function pressed(id:string,on:boolean){byId(id).setAttribute('aria-pressed',String(on));}
function choices(el:HTMLSelectElement,entries:readonly (readonly [string,string])[]){
  const keep=el.value;
  el.replaceChildren(...entries.map(([value,name])=>new Option(name,value)));
  if(entries.some(([value])=>value===keep))el.value=keep;
}
function updateLabels(){
  const tr=t();
  document.documentElement.lang=state.language;
  document.title=tr.title;
  document.querySelectorAll<HTMLMetaElement>('meta[name=description],meta[property="og:description"]').forEach(m=>m.content=tr.shareDescription);
  const heading=document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
  if(heading)heading.content=tr.title;
  document.querySelectorAll<HTMLElement>('[data-t]').forEach(el=>{el.textContent=tr[el.dataset.t as Word];});
  document.querySelectorAll<HTMLElement>('[data-a]').forEach(el=>{
    const word=el.dataset.a as Word;
    el.setAttribute('aria-label',tr[word]);
    if(el.tagName==='BUTTON'||el===hit)el.title=tr[word];
  });
  const button=byId('sound');
  button.innerHTML=icon(sound?'mute':'key');button.classList.toggle('wound',sound);
  button.setAttribute('aria-label',tr[sound?'soundOff':'soundOn']);button.title=tr[sound?'soundOff':'soundOn'];
  pressed('sound',sound);
  byId('place-name').textContent=tr[wordFor(state.view)];
  byId('scene-note').textContent=tr[wordFor(state.view,true)];
  byId('viewpoints').hidden=state.view==='victory';
  if(state.view==='victory')hit.setAttribute('aria-describedby','roof-inscription');
  else hit.removeAttribute('aria-describedby');
  byId('load-message').hidden=!loading&&!failed;
  byId('load-text').textContent=failed?tr.readError:tr.loading;
  byId('retry').hidden=!failed;
  byId('restore').hidden=!hidden;
  for(const [attribute,current] of Object.entries({
    lang:state.language,light:state.lighting,collection:state.view==='victory'?'victory':'river',view:state.view,
  })){
    document.querySelectorAll<HTMLButtonElement>(`[data-${attribute}]`).forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset[attribute]===current)));
  }
  byId<HTMLButtonElement>('zoom-out').disabled=state.zoom<=.831;
  byId<HTMLButtonElement>('zoom-in').disabled=state.zoom>=1.339;
  choices(byId<HTMLSelectElement>('card-place'),views.map(v=>[v,titleFor(v)]));
  choices(byId<HTMLSelectElement>('card-light'),lights.map(v=>[v,tr[v]]));
  choices(byId<HTMLSelectElement>('card-type'),[['serif',tr.serif],['italic',tr.italic],['plain',tr.plain]]);
  byId<HTMLTextAreaElement>('greeting').placeholder=tr.sample;
  byId<HTMLInputElement>('recipient').placeholder=tr.sampleTo;
  byId<HTMLInputElement>('signature').placeholder=tr.sampleFrom;
  document.dispatchEvent(new Event('advent-language'));
}
function setLanguage(language:Language){
  state.language=language;save();updateLabels();
  const url=new URL(location.href);url.searchParams.set('lang',language);
  history.replaceState(null,'',url);
}
function fit(){
  w=stage.clientWidth;h=stage.clientHeight;if(!w||!h)return;
  g=framing(w,h,hidden?'quiet':w<700?'tall':'wide');
  dpr=Math.min(devicePixelRatio||1,quality>1?1.55:1.24,Math.sqrt(1_950_000/(w*h)));
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  hit.style.left=`${g.x-g.r}px`;hit.style.top=`${g.y-g.r}px`;
  hit.style.width=hit.style.height=`${2*g.r}px`;dirty=true;
}
function resize(){
  quality=stage.clientWidth<700||motion.matches?1:2;
  fit();
}
new ResizeObserver(resize).observe(stage);
function paint(){
  ctx!.setTransform(dpr,0,0,dpr,0,0);
  workshop.paint(ctx!,w,h,g,{view:display,lighting:state.lighting,angle,zoom,time:frameTime,tilt,quality,static:motion.matches,
    from:previousView,mix:transition},snow.flakes);
  dirty=false;count++;
}
function clock(now:number){
  requestAnimationFrame(clock);
  if(document.hidden){last=now;return;}
  if(!dirty&&(motion.matches||now-last<31))return;
  const elapsed=last?now-last:33;
  const dt=Math.min(.056,elapsed/1000);
  last=now;
  if(!motion.matches){
    frameTime+=dt;snow.update(dt,frameTime);
    tiltSpeed+=(-tilt*97-tiltSpeed*7.7)*dt;tilt+=tiltSpeed*dt;
    angle+=(state.angle-angle)*Math.min(1,dt*9);zoom+=(state.zoom-zoom)*Math.min(1,dt*10);
    if(transition<1){transition=Math.min(1,transition+dt/0.75);if(transition===1)previousView=undefined;}
    if(ready&&quality>1){
      slow=elapsed>48?slow+1:Math.max(0,slow-1);
      if(slow>=17){quality=1;slow=0;fit();}
    }
  }else{angle=state.angle;zoom=state.zoom;tilt=0;previousView=undefined;transition=1;}
  paint();
  if(now-measure>650){
    stage.dataset.frames=String(count);
    stage.dataset.ms=String(now);
    measure=now;
  }
}
function shake(force=1,direction=0){
  if(!ready)return;
  if(motion.matches){
    snow.shake(.31,direction);
    for(let i=0;i<16;i++)snow.update(.033,frameTime+i*.033);
  }else{
    snow.shake(force,direction);
    tiltSpeed=clamp(tiltSpeed+(direction<0?-1:1)*.52*force,-1,1);
  }
  music.shake();dirty=true;
}
async function setView(view:View,initial=false){
  if(ready&&!failed&&!loading&&!initial&&view===state.view&&view===display)return;
  requestedView=view;
  const token=++selected;
  if(initial||view!==display||!ready){loading=true;failed=false;updateLabels();}
  try{
    await workshop.ready;
    await workshop.load(view);
    if(token!==selected)return;
    if(display!==view){previousView=display;display=view;transition=motion.matches?1:0;}
    ready=true;loading=false;failed=false;
    state.view=view;
    if(view!=='victory')state.nyamiha=view;
    save();updateLabels();dirty=true;stage.dataset.ready='true';stage.dataset.scene=view;
  }catch{
    if(token!==selected)return;
    loading=false;failed=true;updateLabels();
  }
}
function setLight(light:Lighting){
  state.lighting=light;updateLabels();save();dirty=true;stage.dataset.lighting=light;
}
function setZoom(next:number,commit=true){
  state.zoom=clamp(next,.83,1.34);dirty=true;
  if(commit){save();updateLabels();}
}
function setAngle(next:number,commit=true){
  state.angle=clamp(next,-1,1);dirty=true;
  if(commit)save();
}
function reset(){
  state.angle=0;state.zoom=1;tilt=0;tiltSpeed=0;save();updateLabels();dirty=true;
}
function uiHidden(next:boolean){
  hidden=next;app.classList.toggle('unframed',hidden);updateLabels();fit();
  byId(hidden?'restore':'hide').focus();
}

type Finger={x:number;y:number};
const pointers=new Map<number,Finger>();
let first:Finger|undefined,pinch=0,pinchZoom=1,originAngle=0,startTime=0,moved=false,hadPinch=false;
function distance(){
  const [a,b]=pointers.values();
  return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
}
hit.addEventListener('pointerdown',e=>{
  if(e.button!==0&&e.pointerType==='mouse')return;
  if(pointers.size>=2)return;
  hit.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===1){first={x:e.clientX,y:e.clientY};originAngle=state.angle;startTime=performance.now();moved=false;hadPinch=false;}
  if(pointers.size===2){pinch=distance();pinchZoom=state.zoom;hadPinch=true;}
});
hit.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2&&pinch>0){setZoom(pinchZoom*distance()/pinch,false);return;}
  if(!first||hadPinch)return;
  const dx=e.clientX-first.x,dy=e.clientY-first.y;
  if(Math.abs(dx)+Math.abs(dy)>5)moved=true;
  if(moved)setAngle(originAngle+dx/(Math.max(150,g.r)*.88),false);
});
function endGesture(e:PointerEvent,cancelled=false){
  if(!pointers.delete(e.pointerId))return;
  if(pointers.size>0)return;
  if(!cancelled&&first&&!hadPinch){
    const dx=e.clientX-first.x,dy=e.clientY-first.y;
    const velocity=Math.hypot(dx,dy)/Math.max(45,performance.now()-startTime);
    if(!moved)shake(.83);
    else if(velocity>.48&&Math.hypot(dx,dy)>32)shake(clamp(velocity,.60,1.35),dx<0?-1:1);
  }
  first=undefined;save();updateLabels();
}
hit.addEventListener('pointerup',e=>endGesture(e));
hit.addEventListener('pointercancel',e=>endGesture(e,true));
hit.addEventListener('lostpointercapture',e=>endGesture(e,true));
hit.addEventListener('wheel',e=>{e.preventDefault();setZoom(state.zoom-Math.sign(e.deltaY)*.057);},{passive:false});
hit.addEventListener('click',e=>{if(e.detail===0)shake();});
hit.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','+','=','-','Home'].includes(e.key))return;
  e.preventDefault();
  if(e.key==='Home')reset();
  else if(e.key.startsWith('Arrow'))setAngle(state.angle+(e.key==='ArrowRight'?.14:-.14));
  else setZoom(state.zoom+(e.key==='-'?-.09:.09));
});

function openCard(){
  byId<HTMLSelectElement>('card-place').value=state.view;
  byId<HTMLSelectElement>('card-light').value=state.lighting;
  byId('card-status').textContent='';
  cardDialog.showModal();
}
async function exportImage(clean:boolean){
  const card:Card={
    language:state.language,view:byId<HTMLSelectElement>('card-place').value as View,
    lighting:byId<HTMLSelectElement>('card-light').value as Lighting,
    greeting:byId<HTMLTextAreaElement>('greeting').value.trim(),recipient:byId<HTMLInputElement>('recipient').value.trim(),
    signature:byId<HTMLInputElement>('signature').value.trim(),style:byId<HTMLSelectElement>('card-type').value as Card['style'],
  };
  const cleanButton=byId<HTMLButtonElement>('clean'),personal=byId<HTMLButtonElement>('personal');
  cleanButton.disabled=personal.disabled=true;byId('card-status').textContent=t().loading;
  try{
    const pic=await makePostcard(workshop,snow,card,clean,frameTime,card.view===state.view?angle:0,card.view===state.view?zoom:1);
    const blob=await new Promise<Blob|null>(resolve=>pic.toBlob(resolve,'image/png'));
    if(!blob)throw new Error('PNG encoding failed');
    const href=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=href;a.download=`minsk-${card.view}-${clean?'globe':'postcard'}.png`;
    document.body.append(a);a.click();a.remove();
    window.setTimeout(()=>URL.revokeObjectURL(href),3000);
    byId('card-status').textContent=t().downloaded;
  }catch{byId('card-status').textContent=t().exportError;}
  finally{cleanButton.disabled=personal.disabled=false;}
}
const click=(id:string,action:()=>void)=>byId(id).addEventListener('click',action);
document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach(b=>b.addEventListener('click',()=>setLanguage(b.dataset.lang as Language)));
document.querySelectorAll<HTMLButtonElement>('[data-collection]').forEach(b=>b.addEventListener('click',()=>{void setView(b.dataset.collection==='river'?state.nyamiha:'victory');}));
document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(b=>b.addEventListener('click',()=>{void setView(b.dataset.view as View);}));
document.querySelectorAll<HTMLButtonElement>('[data-light]').forEach(b=>b.addEventListener('click',()=>setLight(b.dataset.light as Lighting)));
click('shake',()=>shake());click('home',reset);click('reset',reset);click('zoom-out',()=>setZoom(state.zoom-.13));click('zoom-in',()=>setZoom(state.zoom+.13));
click('hide',()=>uiHidden(true));click('restore',()=>uiHidden(false));
click('postcard',openCard);click('close-card',()=>cardDialog.close());click('clean',()=>{void exportImage(true);});click('personal',()=>{void exportImage(false);});
click('retry',()=>{void setView(requestedView,true);});
click('sound',()=>{
  const next=!sound;
  void music.set(next).then(()=>{sound=next;updateLabels();}).catch(()=>announce(t().audioError));
});
document.addEventListener('visibilitychange',()=>{last=performance.now();music.visibility();dirty=true;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&hidden)uiHidden(false);});
motion.addEventListener('change',()=>{resize();dirty=true;});
updateLabels();resize();requestAnimationFrame(clock);
stage.dataset.lighting=state.lighting;
void setView(state.view,true);
