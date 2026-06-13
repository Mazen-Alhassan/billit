/**
 * Design-review screenshot harness.
 *
 * Renders the Expo web target in headless Chromium at iPhone dimensions
 * (390x844 @3x) in both light and dark mode and saves PNGs to
 * design/screenshots/. Run `npx expo start` first, then:
 *
 *   node scripts/screenshots.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.EXPO_URL ?? 'http://localhost:8081';
const OUT = 'design/screenshots';

const SHOTS = [
  { name: 'calculator', query: 'demo=1' },
  { name: 'calculator-customtip', query: 'demo=1&sheet=customtip' },
  { name: 'calculator-options', query: 'demo=1&sheet=options' },
  { name: 'calculator-share', query: 'demo=1&sheet=share' },
  { name: 'uneven-items', query: 'demo=1&mode=items&screen=uneven' },
  { name: 'uneven-shares', query: 'demo=1&mode=shares&screen=uneven' },
  { name: 'history', query: 'demo=1&screen=history' },
];

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();

for (const scheme of ['light', 'dark']) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    colorScheme: scheme,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();

  for (const shot of SHOTS) {
    const url = `${BASE}/?${shot.query}`;
    await page.goto(url, { waitUntil: 'networkidle', timeout: 180_000 });
    // Web-only artifact: suppress the browser focus ring (does not exist on iOS)
    await page.addStyleTag({ content: '*:focus, *:focus-visible { outline: none !important; }' });
    // Let springs settle and fonts paint
    await page.waitForTimeout(1800);
    const file = `${OUT}/${shot.name}-${scheme}.png`;
    await page.screenshot({ path: file });
    console.log(`✓ ${file}`);
  }

  await context.close();
}

await browser.close();
