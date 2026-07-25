/**
 * Render a Lottie JSON to a filmstrip of frames so its motion can be reviewed
 * without a device. Renders each frame inside a mock of the in-app context (a
 * jade "accentSoft" circle on the surface card), in both light and dark.
 *
 *   node scripts/lottie-review.mjs <path-to-lottie.json> [frame,frame,...]
 *
 * Output: <scratchpad>/lottie-review-<light|dark>.png
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const SCRATCH =
  '/private/tmp/claude-501/-Users-mazenalhassan-PycharmProjects-billit/1ace950e-bdac-4b66-8f7f-febbd71b4389/scratchpad';

const jsonPath = process.argv[2] || 'assets/lottie/settled.json';
const frames = (process.argv[3] || '0,6,10,16,22,28,34,47').split(',').map(Number);
const animData = JSON.parse(readFileSync(jsonPath, 'utf8'));

const THEMES = {
  dark: { card: '#161C1A', soft: 'rgba(52,211,155,0.16)', label: '#9FB1AA' },
  light: { card: '#FFFFFF', soft: 'rgba(15,138,98,0.12)', label: '#5B6B64' },
};

function html(theme) {
  const cells = frames
    .map(
      (f) => `
    <div class="cell">
      <div class="card">
        <div class="circle"><div class="lot" data-frame="${f}"></div></div>
      </div>
      <div class="cap">f${f}</div>
    </div>`,
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8">
  <script src="https://unpkg.com/lottie-web@5.12.2/build/player/lottie.min.js"></script>
  <style>
    body{margin:0;background:${theme === 'dark' ? '#0C100F' : '#F6F8F7'};font-family:-apple-system,sans-serif}
    .row{display:flex;gap:16px;padding:24px}
    .cell{display:flex;flex-direction:column;align-items:center;gap:8px}
    .card{width:132px;height:132px;background:${THEMES[theme].card};border-radius:22px;
      display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(0,0,0,.18)}
    .circle{width:64px;height:64px;border-radius:32px;background:${THEMES[theme].soft};
      display:flex;align-items:center;justify-content:center}
    .lot{width:44px;height:44px}
    .cap{font-size:12px;color:${THEMES[theme].label}}
  </style></head><body>
  <div class="row">${cells}</div>
  <script>
    window.__data = ${JSON.stringify(animData)};
  </script></body></html>`;
}

const browser = await chromium.launch();
for (const theme of ['dark', 'light']) {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await page.setContent(html(theme), { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.lottie !== 'undefined', { timeout: 15000 });
  await page.evaluate(() => {
    document.querySelectorAll('.lot').forEach((el) => {
      const frame = Number(el.getAttribute('data-frame'));
      const anim = window.lottie.loadAnimation({
        container: el,
        renderer: 'svg',
        loop: false,
        autoplay: false,
        animationData: window.__data,
      });
      anim.goToAndStop(frame, true);
    });
  });
  await page.waitForTimeout(400);
  const out = `${SCRATCH}/lottie-review-${theme}.png`;
  await page.screenshot({ path: out, fullPage: true });
  console.log('wrote', out);
  await page.close();
}
await browser.close();
console.log('done');
