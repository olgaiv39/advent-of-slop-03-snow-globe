const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const { chromium } = require(process.env.MINSK_PLAYWRIGHT || 'playwright');

const site = process.argv[2] || 'http://127.0.0.1:4173/advent-of-slop-03-snow-globe/';
const capture = process.env.MINSK_CAPTURE === '1';
const before = process.env.MINSK_BEFORE === '1';
const prefix = before ? 'before' : 'after';
const size = 'qa-output';
const modes = ['blue', 'evening', 'midnight'];

async function draw(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function digest(page) {
  const png = await page.locator('#canvas').evaluate(canvas => canvas.toDataURL());
  return createHash('sha256').update(png).digest('hex');
}

async function download(page, kind) {
  const pending = page.waitForEvent('download');
  await page.locator('#' + kind).click();
  const file = await pending;
  assert.match(file.suggestedFilename(), /^minsk-upper-(globe|postcard)\.png$/);
  const bytes = await fs.readFile(await file.path());
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [2400, 1800]);
  if (capture) await file.saveAs(`${size}/upper-${kind}.png`);
}

async function check(browser, viewport, label) {
  const mobile = viewport.width < 600;
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' });
  const errors = [];
  const unaffected = {};
  page.on('pageerror', err => errors.push(String(err)));
  page.on('response', r => {
    if (r.url().startsWith(site) && !r.ok() && r.status() !== 304) errors.push(`${r.status()} ${r.url()}`);
  });
  assert.ok((await page.goto(site + '?lang=en')).ok());
  await page.waitForSelector('.stage[data-ready=true]');
  await draw(page);
  if (!mobile) unaffected.victory = await digest(page);
  await page.locator('[data-collection="river"]').click();
  await page.waitForSelector('.stage[data-scene="river"]');
  await draw(page);
  if (!mobile) unaffected.river = await digest(page);
  await page.locator('[data-view="upper"]').click();
  await page.waitForSelector('.stage[data-scene="upper"]');
  const frames = new Set();
  for (const light of modes) {
    await page.locator(`[data-light="${light}"]`).click();
    await draw(page);
    frames.add(await digest(page));
    if (capture) {
      await page.evaluate(() => document.activeElement?.blur());
      await page.screenshot({path: `${size}/${prefix}-${label}-${light}.jpg`, type: 'jpeg', quality: 93});
    }
  }
  assert.equal(frames.size, modes.length);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  assert.ok(await page.locator('#postcard').isVisible());
  if (!before && !mobile) {
    await page.locator('[data-light="evening"]').click();
    await page.locator('#postcard').click();
    assert.equal(await page.locator('#card-place').inputValue(), 'upper');
    await page.locator('#greeting').fill('Warm winter wishes');
    await download(page, 'clean');
    await download(page, 'personal');
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`UPPER_TOWN ${viewport.width}×${viewport.height} – all three lighting modes`);
  if (!mobile && capture) await fs.writeFile(`${size}/${prefix}-unchanged.json`, JSON.stringify(unaffected));
}

(async () => {
  if (capture) await fs.mkdir(size, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.MINSK_CHROMIUM || undefined });
  try {
    await check(browser, { width: 1440, height: 900 }, 'desktop');
    await check(browser, { width: 390, height: 844 }, 'mobile');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
