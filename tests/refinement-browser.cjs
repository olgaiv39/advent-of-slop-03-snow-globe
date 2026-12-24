const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require(process.env.MINSK_PLAYWRIGHT || 'playwright');

const site = process.argv[2] || 'http://127.0.0.1:4173/advent-of-slop-03-snow-globe/';
const capture = process.env.MINSK_CAPTURE === '1';
const before = process.env.MINSK_BEFORE === '1';
const prefix = before ? 'before' : 'after';
const expected = 'ПОДВИГ НАРОДА · БЕССМЕРТЕН';

async function open(browser, viewport, mobile = false, deviceScaleFactor = 1) {
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor, reducedMotion: 'reduce' });
  assert.ok((await page.goto(site + (mobile ? '?lang=be' : '?lang=en'))).ok());
  await page.waitForSelector('.stage[data-ready=true]');
  await page.waitForFunction(() => document.querySelector('canvas').width > 100);
  return page;
}

async function photo(page, name, clip) {
  await page.evaluate(() => document.activeElement?.blur());
  await page.screenshot({ path: `qa-output/${prefix}-${name}.jpg`, type: 'jpeg', quality: 94, clip });
}

async function scenes(browser) {
  const page = await open(browser, { width: 1440, height: 900 });
  const errors = [];
  page.on('pageerror', err => errors.push(String(err)));
  if (capture) await photo(page, 'victory');
  if (!before) {
    for (const language of ['en', 'be', 'ru']) {
      await page.locator(`[data-lang="${language}"]`).click();
      assert.equal(await page.locator('#roof-inscription').textContent(), expected);
      assert.equal(await page.locator('#roof-inscription').getAttribute('lang'), 'ru');
      assert.equal(await page.locator('#globe-hit').getAttribute('aria-describedby'), 'roof-inscription');
    }

    const frames = new Set();
    for (const light of ['blue', 'evening', 'midnight']) {
      await page.locator(`[data-light="${light}"]`).click();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      frames.add(await page.locator('#canvas').evaluate(canvas => canvas.toDataURL('image/jpeg', 0.4)));
    }
    assert.equal(frames.size, 3);

    await page.locator('[data-lang="en"]').click();
    await page.locator('[data-light="evening"]').click();
    await page.locator('#postcard').click();
    await page.locator('#greeting').fill('Warm winter wishes');
    for (const type of ['clean', 'personal']) {
      const pending = page.waitForEvent('download');
      await page.locator('#' + type).click();
      const download = await pending;
      const png = await fs.readFile(await download.path());
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [2400, 1800]);
      if (capture) await download.saveAs(`qa-output/victory-${type}.png`);
    }
    await page.keyboard.press('Escape');
  }

  await page.locator('[data-collection="river"]').click();
  await page.waitForSelector('.stage[data-scene="river"]');
  await page.waitForTimeout(150);
  if (!before) assert.equal(await page.locator('#globe-hit').getAttribute('aria-describedby'), null);
  if (capture) await photo(page, 'nyamiha');
  await page.locator('[data-view="upper"]').click();
  await page.waitForSelector('.stage[data-scene="upper"]');
  await page.waitForTimeout(150);
  if (capture) await photo(page, 'upper');
  assert.deepEqual(errors, []);
  await page.close();
}

async function details(browser) {
  const closeup = await open(browser, { width: 1920, height: 1140 }, false, 1.5);
  const globe = await closeup.locator('#globe-hit').boundingBox();
  await photo(closeup, 'rooftops', {
    x: globe.x + globe.width * 0.07,
    y: globe.y + globe.height * 0.24,
    width: globe.width * 0.86,
    height: globe.height * 0.25,
  });
  await closeup.close();
  const mobile = await open(browser, { width: 390, height: 844 }, true);
  await photo(mobile, 'mobile');
  await mobile.close();
}

(async () => {
  if (capture) await fs.mkdir('qa-output', { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.MINSK_CHROMIUM || undefined });
  try {
    await scenes(browser);
    if (capture) await details(browser);
  } finally {
    await browser.close();
  }
  console.log(before ? 'Captured the published baseline' : 'MINIATURE_REFINEMENT passed each locale and lighting, both Victory Square exports and both Nyamiha views');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
