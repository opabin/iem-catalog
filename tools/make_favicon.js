// favicon.svg（元データ）から apple-touch-icon.png（180px）と favicon.ico（16／32／48px）を作る。
// リポジトリ直下で `node tools/make_favicon.js` を実行する（Playwright と Python の Pillow を使う）。
// apple-touch-icon は iPhone 側で角が丸められるので、角丸なしの正方形で書き出す。
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const svg = fs.readFileSync(path.join(ROOT, 'favicon.svg'), 'utf8');
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'fav-'));
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (src, size, out) => {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${src}`);
    await p.screenshot({ path: out, omitBackground: true });
  };
  await shot(svg.replace(/ rx="[\d.]+"/, ''), 180, path.join(ROOT, 'apple-touch-icon.png'));
  for (const s of [16, 32, 48]) await shot(svg, s, path.join(tmp, `${s}.png`));
  await b.close();
  execFileSync('python3', ['-c', `
from PIL import Image
im=[Image.open(f"${tmp}/{s}.png") for s in (48,32,16)]
im[0].save("${path.join(ROOT, 'favicon.ico')}", sizes=[(48,48),(32,32),(16,16)], append_images=im[1:])
`]);
  fs.rmSync(tmp, { recursive: true });
  console.log('書き出しました：apple-touch-icon.png, favicon.ico');
})();
