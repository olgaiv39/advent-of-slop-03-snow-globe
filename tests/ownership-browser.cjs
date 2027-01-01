const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium}=require(process.env.MINSK_PLAYWRIGHT||'playwright');
const url=process.argv[2];
const original=process.env.MINSK_ORIGINAL==='1';

async function setup(browser, init){
  const page=await browser.newPage({reducedMotion:'reduce',acceptDownloads:true});
  if(init)await page.addInitScript(init);
  await page.goto(url);
  return page;
}
const ready=page=>page.waitForSelector('.stage[data-ready=true]');
async function postcard(browser,mutate){
  const page=await setup(browser,()=>{
    const decode=Image.prototype.decode;
    Image.prototype.decode=function(){
      if(this.src.endsWith('/river.webp'))
        return new Promise(resolve=>{window.releaseRiver=resolve}).then(()=>decode.call(this));
      return decode.call(this);
    };
  });
  await ready(page);
  await page.locator('#postcard').click();
  await page.locator('#card-place').selectOption('river');
  const pending=page.waitForEvent('download');
  await page.locator('#clean').click();
  await page.waitForFunction(()=>typeof window.releaseRiver==='function');
  if(mutate)await page.evaluate(()=>document.querySelector('#shake').click());
  await page.evaluate(()=>window.releaseRiver());
  const image=await fs.readFile(await (await pending).path());
  assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[2400,1800]);
  await page.close();
  return image;
}
async function retry(browser){
  const page=await setup(browser,()=>{
    const decode=Image.prototype.decode;
    window.roomDecodes=0;window.baseDecodes=0;const waiting=[];
    window.releaseRoom=()=>waiting.forEach(resolve=>resolve());
    Image.prototype.decode=function(){
      if(this.src.endsWith('/room.webp')){
        window.roomDecodes++;
        return new Promise(resolve=>waiting.push(resolve)).then(()=>decode.call(this));
      }
      if(this.src.endsWith('/base.webp')&&++window.baseDecodes===1)return Promise.reject(Error('injected base failure'));
      return decode.call(this);
    };
  });
  await page.locator('#retry').waitFor();
  await page.locator('#retry').click();
  await page.waitForFunction(()=>window.baseDecodes===2);
  assert.equal(await page.evaluate(()=>window.roomDecodes),original?2:1);
  await page.evaluate(()=>window.releaseRoom());
  await ready(page);
  await page.close();
}
async function choice(browser){
  const page=await setup(browser,()=>{
    const decode=Image.prototype.decode;
    Image.prototype.decode=function(){
      if(this.src.endsWith('/river.webp'))return decode.call(this).then(()=>new Promise(resolve=>{window.releaseRiver=resolve;}));
      return decode.call(this);
    };
  });
  await ready(page);
  await page.locator('[data-collection="river"]').click();
  await page.waitForFunction(()=>typeof window.releaseRiver==='function');
  await page.locator('[data-collection="victory"]').click();
  await page.evaluate(async()=>{window.releaseRiver();await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
  assert.equal(await page.locator('.stage').getAttribute('data-scene'),original?'river':'victory');
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.MINSK_CHROMIUM||undefined});
  try{
    await retry(browser);
    await choice(browser);
    const control=await postcard(browser,false), interrupted=await postcard(browser,true);
    assert.equal(control.equals(interrupted),!original);
  }finally{await browser.close();}
  console.log(original?'Original duplicate decode, late view and mutable export reproduced.':'Shared decode retry, latest view and immutable PNG export passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
