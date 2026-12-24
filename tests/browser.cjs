const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium}=require(process.env.MINSK_PLAYWRIGHT||'playwright');
const url=process.argv[2]||'http://127.0.0.1:4173/advent-of-slop-03-snow-globe/';
const capture=process.env.MINSK_CAPTURE==='1';
const dir='qa-output';

async function open(browser,viewport,params='',mobile=false,motion='reduce'){
  const context=await browser.newContext({viewport,reducedMotion:motion,isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
  await context.addInitScript(()=>{
    const AC=window.AudioContext;window.audioContexts=0;
    window.AudioContext=class extends AC { constructor(...args){super(...args);window.audioContexts++;} };
  });
  const page=await context.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(String(err)));
  page.on('response',resp=>{
    if(resp.status()>=400&&resp.url().startsWith(url)&&!resp.url().endsWith('/favicon.ico'))errors.push(String(resp.status())+' '+resp.url());
  });
  assert.ok((await page.goto(url+params)).ok());
  await page.waitForSelector('.stage[data-ready=true]');
  await page.waitForFunction(()=>document.querySelector('canvas').width>100);
  await page.waitForTimeout(100);
  return {context,page,errors};
}
const waitScene=(p,id)=>p.waitForSelector(`.stage[data-scene="${id}"]`);
const state=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('minsk-under-glass-v1')));
const pic=p=>p.locator('#canvas').evaluate(el=>el.toDataURL('image/jpeg',.42));
const photos=async (p,name)=>{
  if(capture){await p.evaluate(()=>document.activeElement?.blur());await p.screenshot({path:`${dir}/${name}.jpg`,type:'jpeg',quality:92,animations:'disabled'});}
};
async function download(p,id,name){
  const event=p.waitForEvent('download');await p.locator('#'+id).click();
  const d=await event,path=await d.path();
  const file=await fs.readFile(path);
  assert.equal(file.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.deepEqual([file.readUInt32BE(16),file.readUInt32BE(20)],[2400,1800]);
  if(capture)await d.saveAs(`${dir}/${name}.png`);
  return file;
}
async function desktop(browser){
  const {context,page:p,errors}=await open(browser,{width:1440,height:900});
  assert.equal(await p.locator('advent-badge[day="3"][name="Snow Globe"]').count(),1);
  assert.equal(await p.evaluate(()=>window.audioContexts),0);
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
  await waitScene(p,'victory');
  await photos(p,'01-victory-square');
  const before=await pic(p);
  await p.waitForTimeout(140);
  assert.equal(await pic(p),before,'Reduced motion holds the resting illustration still');
  await p.locator('#shake').click();await p.waitForTimeout(120);
  assert.notEqual(await pic(p),before);
  await p.locator('#globe-hit').focus();await p.keyboard.press('ArrowRight');
  assert.ok((await state(p)).angle>0);
  await p.keyboard.press('+');assert.ok((await state(p)).zoom>1);
  await p.keyboard.press('Home');assert.equal((await state(p)).zoom,1);
  const a=await p.locator('#globe-hit').boundingBox();
  await p.mouse.move(a.x+a.width/2,a.y+a.height*.55);await p.mouse.down();
  await p.mouse.move(a.x+a.width*.71,a.y+a.height*.57,{steps:10});await p.mouse.up();
  assert.ok((await state(p)).angle>.1);
  await p.locator('#globe-hit').hover();await p.mouse.wheel(0,-100);
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('minsk-under-glass-v1')).zoom>1);
  await p.locator('#reset').click();assert.equal((await state(p)).angle,0);

  await p.locator('[data-collection="river"]').click();await waitScene(p,'river');
  await photos(p,'02-nyamiha');
  await p.locator('[data-view="upper"]').click();await waitScene(p,'upper');
  await photos(p,'03-upper-town');
  await p.locator('[data-view="river"]').click();await waitScene(p,'river');
  await p.locator('[data-light="blue"]').click();await p.waitForTimeout(120);
  const blue=await pic(p);await photos(p,'04-blue-hour');
  await p.locator('[data-light="midnight"]').click();await p.waitForTimeout(120);
  assert.notEqual(await pic(p),blue);await photos(p,'05-midnight');
  assert.equal((await state(p)).lighting,'midnight');

  await p.locator('#sound').click();
  await p.waitForSelector('#sound[aria-pressed=true]');
  assert.equal(await p.evaluate(()=>window.audioContexts),1);
  await p.locator('#shake').click();
  await p.locator('#sound').click();
  await p.waitForSelector('#sound[aria-pressed=false]');
  assert.equal(await p.evaluate(()=>window.audioContexts),1);

  await p.locator('[data-lang="be"]').click();
  assert.match(p.url(),/lang=be$/);
  assert.equal(await p.title(),'Мінск пад шклом');
  assert.match(await p.locator('[data-collection="victory"]').textContent(),/Плошча Перамогі/);
  await p.locator('advent-badge').getByRole('button',{name:'Падзяліцца'}).click();
  assert.ok(await p.locator('advent-badge').getByText('LinkedIn').isVisible());
  assert.equal(await p.locator('advent-badge').getByRole('button',{name:'Скапіяваць спасылку'}).count(),1);
  await p.keyboard.press('Escape');
  await photos(p,'06-belarusian');
  await p.locator('[data-lang="ru"]').click();
  assert.equal(await p.title(),'Минск под стеклом');
  assert.match(await p.locator('[data-collection="river"]').textContent(),/Немига/);
  await p.locator('#postcard').click();
  assert.ok(await p.getByRole('heading',{name:'Создать открытку'}).isVisible());
  await p.locator('#greeting').fill('С Рождеством! Желаю тёплых зимних вечеров.');
  await p.locator('#recipient').fill('Дорогие друзья');
  await p.locator('#signature').fill('С любовью, Ольга');
  await p.locator('#card-place').selectOption('upper');
  await p.locator('#card-light').selectOption('evening');
  await p.locator('#card-type').selectOption('italic');
  const clean=await download(p,'clean','clean-globe');
  const card=await download(p,'personal','personalised-postcard');
  assert.notDeepEqual(clean,card);
  assert.equal((await state(p)).greeting,undefined);
  await p.keyboard.press('Escape');
  await p.locator('#hide').click();
  assert.ok(await p.locator('#restore').isVisible());assert.equal(await p.locator('.tools').isVisible(),false);
  await p.keyboard.press('Escape');
  assert.ok(await p.locator('.tools').isVisible());
  await p.reload();await waitScene(p,'river');
  assert.equal(await p.title(),'Минск под стеклом');
  assert.equal((await state(p)).lighting,'midnight');
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
  assert.equal(await p.evaluate(()=>window.audioContexts),0);
  assert.deepEqual(errors,[]);
  await context.close();
}
async function layouts(browser){
  const sizes=[{width:1280,height:800},{width:768,height:1024},{width:390,height:844},{width:375,height:667},{width:844,height:390}];
  for(const viewport of sizes){
    const mobile=viewport.width<600||viewport.height<440;
    const {context,page:p,errors}=await open(browser,viewport,mobile?'?lang=be':'?lang=en',mobile);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    if(mobile)assert.equal(await p.title(),'Мінск пад шклом');
    const g=await p.locator('#globe-hit').boundingBox(),region=await p.locator('.stage').boundingBox();
    assert.ok(g.width>=Math.min(viewport.width*.70,viewport.height*.48));
    assert.ok(g.y>=region.y-1&&g.y+g.height<=region.y+region.height+1);
    assert.ok(await p.locator('#postcard').isVisible());
    if(viewport.width===390){
      await photos(p,'07-mobile');
      await p.locator('#globe-hit').tap();
      const session=await context.newCDPSession(p);
      const x=g.x+g.width/2,y=g.y+g.height*.50;
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-22,y,id:1},{x:x+22,y,id:2}]});
      await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-65,y,id:1},{x:x+65,y,id:2}]});
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      assert.ok((await state(p)).zoom>1);
    }
    await p.locator('[data-collection="river"]').click();await waitScene(p,'river');
    assert.ok(await p.locator('#viewpoints').isVisible());
    await p.locator('[data-view="upper"]').click();await waitScene(p,'upper');
    assert.deepEqual(errors,[]);
    console.log(`GLOBE_VIEWPORT ${viewport.width}×${viewport.height} passed`);
    await context.close();
  }
}
async function frameRate(browser){
  const {context,page:p,errors}=await open(browser,{width:1440,height:900},'?lang=en',false,'no-preference');
  const fps=await p.evaluate(()=>new Promise((resolve,reject)=>{
    const stage=document.querySelector('.stage'), points=[];
    const timer=setTimeout(()=>{ob.disconnect();reject(new Error('Animation sample timed out'));},11000);
    const ob=new MutationObserver(()=>{
      points.push([Number(stage.dataset.frames),performance.now()]);
      if(points.length<5)return;
      ob.disconnect();clearTimeout(timer);
      resolve((points.at(-1)[0]-points[0][0])*1000/(points.at(-1)[1]-points[0][1]));
    });
    ob.observe(stage,{attributes:true,attributeFilter:['data-frames']});
  }));
  assert.ok(fps>=26,`Animation cadence ${fps.toFixed(1)} fps`);
  const stopped=await p.evaluate(()=>{
    const stage=document.querySelector('.stage'),count=stage.dataset.frames;
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
    return count;
  });
  await p.waitForTimeout(820);
  assert.equal(await p.locator('.stage').getAttribute('data-frames'),stopped);
  await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
  await p.waitForFunction(count=>document.querySelector('.stage').dataset.frames!==count,stopped);
  console.log('GLOBE_FPS',fps.toFixed(1));
  assert.deepEqual(errors,[]);
  await context.close();
}
async function social(browser){
  const {context,page:p}=await open(browser,{width:1200,height:630});
  await p.addStyleTag({content:'#app{grid-template-rows:minmax(0,1fr)}.mast,.tools,advent-badge,.shake,.gesture-hint{display:none!important}.opening{top:26%}'});
  await p.waitForTimeout(160);
  await p.screenshot({path:`${dir}/preview.png`,animations:'disabled'});
  await context.close();
}
(async()=>{
  if(capture)await fs.mkdir(dir,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.MINSK_CHROMIUM||undefined});
  try{await desktop(browser);await layouts(browser);await frameRate(browser);if(capture)await social(browser);}
  finally{await browser.close();}
  console.log('MINSK_BROWSER passed desktop, three locales, both exports, input, audio and mobile layouts');
})().catch(err=>{console.error(err);process.exitCode=1;});
