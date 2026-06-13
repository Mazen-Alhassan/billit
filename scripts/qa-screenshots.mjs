/**
 * Phase-4 QA harness — renders the Expo web target across a range of device
 * sizes (iPhone SE → Pro Max → iPad) in light + dark, to catch keypad
 * overflow, sheet overflow, dark-mode issues, and reconciliation glitches.
 *
 *   npx expo start --web   (then, separately)
 *   node scripts/qa-screenshots.mjs
 *
 * Output: /tmp/billit-qa/<device>-<name>-<scheme>.png (not committed).
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.EXPO_URL ?? 'http://localhost:8081';
const OUT = '/tmp/billit-qa';

const DEVICES = [
  { id: 'se', w: 375, h: 667, scale: 2 }, // iPhone SE (smallest supported)
  { id: 'pro', w: 393, h: 852, scale: 3 }, // iPhone 15/16 Pro
  { id: 'max', w: 430, h: 932, scale: 3 }, // iPhone Pro Max
  { id: 'ipad', w: 768, h: 1024, scale: 2 }, // iPad (portrait)
];

// `only` restricts a shot to specific device ids when the full matrix isn't needed
const SHOTS = [
  { name: 'calculator', query: 'demo=1' },
  { name: 'options', query: 'demo=1&sheet=options' },
  { name: 'uneven-items', query: 'demo=1&mode=items&screen=uneven' },
  { name: 'uneven-shares', query: 'demo=1&mode=shares&screen=uneven' },
  { name: 'customtip', query: 'demo=1&sheet=customtip' },
  { name: 'history', query: 'demo=1&screen=history' },
  // Zero-decimal currency: verify the '.' key is hidden and ¥ formatting
  { name: 'jpy-calculator', query: 'demo=1&currency=JPY', only: ['se', 'max'] },
  { name: 'jpy-options', query: 'demo=1&sheet=options&currency=JPY', only: ['se'] },
];

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();

for (const device of DEVICES) {
  for (const scheme of ['light', 'dark']) {
    const context = await browser.newContext({
      viewport: { width: device.w, height: device.h },
      deviceScaleFactor: device.scale,
      colorScheme: scheme,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();

    for (const shot of SHOTS) {
      if (shot.only && !shot.only.includes(device.id)) continue;
      await page.goto(`${BASE}/?${shot.query}`, { waitUntil: 'networkidle', timeout: 180_000 });
      await page.addStyleTag({ content: '*:focus, *:focus-visible { outline: none !important; }' });
      await page.waitForTimeout(1600);
      const file = `${OUT}/${device.id}-${shot.name}-${scheme}.png`;
      await page.screenshot({ path: file });
      console.log(`✓ ${file}`);
    }
    await context.close();
  }
}

await browser.close();
console.log('done');
