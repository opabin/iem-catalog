// 使い方：node tools/ode100/render.js → dist/ode100/ に PNG を2枚書き出す（要 Playwright）
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

(async () => {
  const out = path.join(__dirname, '../../dist/ode100');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1600 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => { console.error(e); process.exitCode = 1; });
  page.on('requestfailed', r => { console.error('読み込み失敗', r.url(), r.failure().errorText); process.exitCode = 1; });
  for (const [i, name] of ['ranking', 'summary'].entries()) {
    await page.goto('file://' + path.join(__dirname, name + '.html'), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => ({
      fonts: ['Dela Gothic One', 'Jost', 'Zen Kaku Gothic New'].filter(f => ![...document.fonts].some(x => x.family.replace(/"/g, '') === f && x.status === 'loaded')),
      gap: document.querySelector('.foot').getBoundingClientRect().top - Math.max(...[...document.querySelectorAll('#app > :not(.foot):not(.inks)')].map(e => e.getBoundingClientRect().bottom)),
      right: Math.max(...[...document.querySelectorAll('h1,h1 em,span,small,p')].map(e => e.getBoundingClientRect().right)),
    }));
    await page.screenshot({ path: path.join(out, `${i + 1}-${name}.png`) });
    console.log(name, JSON.stringify(m));
  }
  await browser.close();
})();
