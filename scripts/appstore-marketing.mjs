/**
 * Branded App Store "marketing" screenshots: each raw app screenshot is placed
 * in a device frame on a jade "calm money" background with a Space Grotesk
 * headline — rendered at exact App Store pixel sizes via headless Chromium.
 *
 *   node scripts/appstore-marketing.mjs
 *
 * Input:  design/appstore/dark/<size>/<name>.png  (the raw shots)
 * Output: design/appstore/marketing/<size>/<name>.png
 *
 * Fonts + screenshots are base64-embedded so there are no file:// origin issues.
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';

const ROOT = '/Users/mazenalhassan/PycharmProjects/billit';
const FONT_DIR = `${ROOT}/node_modules/@expo-google-fonts/space-grotesk`;

const b64 = (p) => readFileSync(p).toString('base64');
const FONT_BOLD = b64(`${FONT_DIR}/700Bold/SpaceGrotesk_700Bold.ttf`);
const FONT_MED = b64(`${FONT_DIR}/500Medium/SpaceGrotesk_500Medium.ttf`);

// Canvas = exact App Store pixel size; src = which raw-shot folder to pull from.
const SIZES = [
  { id: 'iphone-6.9', w: 1320, h: 2868, src: 'iphone-6.9' },
  { id: 'iphone-6.5', w: 1242, h: 2688, src: 'iphone-6.5' },
];

// headline: array of segments; { a: true } marks the jade accent word(s).
const SCREENS = [
  { name: '1-total', headline: [{ t: 'Split any bill in ' }, { t: 'seconds', a: true }, { t: '.' }] },
  { name: '3-share', headline: [{ t: 'Send everyone ' }, { t: 'their share', a: true }, { t: '.' }] },
  { name: '5-iou', headline: [{ t: 'Always know ' }, { t: 'who owes you', a: true }, { t: '.' }] },
  { name: '7-welcome', headline: [{ t: 'The ' }, { t: 'calm', a: true }, { t: ' way to split up.' }] },
];

function html(screen, size, shotB64) {
  const { w, h } = size;
  const headFont = Math.round(w * 0.082);
  const headTop = Math.round(h * 0.058);
  const headWidth = Math.round(w * 0.84);
  const gap = Math.round(h * 0.034);
  const phoneW = Math.round(w * 0.8);
  const bezel = Math.round(w * 0.011);
  const rOuter = Math.round(w * 0.078);
  const rInner = rOuter - bezel;
  const headline = screen.headline
    .map((s) => (s.a ? `<span class="a">${s.t}</span>` : s.t))
    .join('');

  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face{font-family:'SG';font-weight:700;src:url(data:font/ttf;base64,${FONT_BOLD}) format('truetype')}
    @font-face{font-family:'SG';font-weight:500;src:url(data:font/ttf;base64,${FONT_MED}) format('truetype')}
    *{margin:0;padding:0;box-sizing:border-box}
    .stage{
      width:${w}px;height:${h}px;overflow:hidden;
      display:flex;flex-direction:column;align-items:center;
      background:
        radial-gradient(120% 75% at 50% 120%, rgba(52,211,155,.20), rgba(52,211,155,0) 55%),
        radial-gradient(90% 60% at 50% 8%, rgba(15,138,98,.12), rgba(15,138,98,0) 60%),
        linear-gradient(180deg,#10211B 0%,#0C100F 42%,#090C0B 100%);
      font-family:'SG',sans-serif;
    }
    .headline{
      margin-top:${headTop}px;width:${headWidth}px;text-align:center;
      font-weight:700;font-size:${headFont}px;line-height:1.04;letter-spacing:-${Math.round(w * 0.0016)}px;
      color:#EAF1ED;
    }
    .headline .a{color:#34D39B}
    .phone{
      margin-top:${gap}px;width:${phoneW}px;padding:${bezel}px;
      background:linear-gradient(160deg,#222A27,#0C0F0E);
      border-radius:${rOuter}px;
      box-shadow:0 ${Math.round(h * 0.02)}px ${Math.round(h * 0.05)}px rgba(0,0,0,.55),
                 0 0 0 1.5px rgba(255,255,255,.05),
                 0 0 ${Math.round(w * 0.12)}px rgba(52,211,155,.10);
    }
    .phone img{display:block;width:100%;border-radius:${rInner}px}
  </style></head><body>
    <div class="stage">
      <div class="headline">${headline}</div>
      <div class="phone"><img src="data:image/png;base64,${shotB64}"></div>
    </div>
  </body></html>`;
}

const browser = await chromium.launch();

for (const size of SIZES) {
  const outDir = `${ROOT}/design/appstore/marketing/${size.id}`;
  mkdirSync(outDir, { recursive: true });
  for (const screen of SCREENS) {
    const shot = b64(`${ROOT}/design/appstore/dark/${size.src}/${screen.name}.png`);
    const page = await browser.newPage({
      viewport: { width: size.w, height: size.h },
      deviceScaleFactor: 1,
    });
    await page.setContent(html(screen, size, shot), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const path = `${outDir}/${screen.name}.png`;
    await page.screenshot({ path, clip: { x: 0, y: 0, width: size.w, height: size.h } });
    console.log(`✓ ${path}  (${size.w}×${size.h})`);
    await page.close();
  }
}

await browser.close();
console.log('done');
