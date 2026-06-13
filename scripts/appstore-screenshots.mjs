/**
 * Captures App Store Connect screenshots at every required pixel size, from
 * the Expo web target in headless Chromium. Metro must be running:
 *
 *   npx expo start --web   (separately)
 *   node scripts/appstore-screenshots.mjs
 *
 * Output: design/appstore/<size>/<screen>.png at EXACT App Store dimensions.
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.EXPO_URL ?? 'http://localhost:8081';

// logical w/h × scale = required App Store pixel size
const SIZES = [
  { id: '6.7-inch', w: 430, h: 932, scale: 3 }, //  1290 × 2796 (required)
  { id: '6.5-inch', w: 414, h: 896, scale: 3 }, //  1242 × 2688
  { id: '5.5-inch', w: 414, h: 736, scale: 3 }, //  1242 × 2208
  { id: 'ipad-12.9', w: 1024, h: 1366, scale: 2 }, // 2048 × 2732 (iPad)
];

const SCREENS = [
  { name: '1-calculator', query: 'demo=1' },
  { name: '2-uneven-items', query: 'demo=1&screen=uneven&mode=items' },
  { name: '3-share', query: 'demo=1&sheet=share' },
  { name: '4-history', query: 'demo=1&screen=history' },
  { name: '5-onboarding', query: 'onboarding=1' },
];

const browser = await chromium.launch();

for (const size of SIZES) {
  const dir = `design/appstore/${size.id}`;
  mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({
    viewport: { width: size.w, height: size.h },
    deviceScaleFactor: size.scale,
    colorScheme: 'light',
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  for (const screen of SCREENS) {
    await page.goto(`${BASE}/?${screen.query}`, { waitUntil: 'networkidle', timeout: 180_000 });
    await page.addStyleTag({ content: '*:focus, *:focus-visible { outline: none !important; }' });
    await page.waitForTimeout(1800);
    const path = `${dir}/${screen.name}.png`;
    await page.screenshot({ path });
    console.log(`✓ ${path}  (${size.w * size.scale}×${size.h * size.scale})`);
  }
  await ctx.close();
}

await browser.close();
console.log('done');
