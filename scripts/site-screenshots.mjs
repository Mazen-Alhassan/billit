/**
 * Captures clean dark-mode app screenshots for the billit marketing site.
 * Metro must be serving web on :8081.
 *   node scripts/site-screenshots.mjs
 * Output: ../billit-site/screenshots/*.png
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.EXPO_URL ?? 'http://localhost:8081';
const OUT = '/Users/mazenalhassan/PycharmProjects/billit-site/screenshots';
mkdirSync(OUT, { recursive: true });

const VP = { width: 393, height: 852 };
const SCALE = 3;

// Seed the IOU ledger (AsyncStorage web = localStorage, raw key) for the
// "still owed to you" shot.
const LEDGER = JSON.stringify([
  { id: 'l1', name: 'Maya', amountCents: 2800, currencyCode: 'USD', placeName: 'Via Carota', createdAt: Date.now() - 2 * 86400000 },
  { id: 'l2', name: 'Sam', amountCents: 3140, currencyCode: 'USD', placeName: 'Lucali', createdAt: Date.now() - 4 * 86400000 },
  { id: 'l3', name: 'Jordan', amountCents: 1600, currencyCode: 'USD', placeName: 'Via Carota', createdAt: Date.now() - 6 * 86400000 },
]);

const NO_OUTLINE = '*:focus,*:focus-visible{outline:none !important}';

const browser = await chromium.launch();

async function shot({ name, query, wait = 2200, seedLedger = false, scrollY = 0, height }) {
  const ctx = await browser.newContext({
    viewport: { width: VP.width, height: height ?? VP.height },
    deviceScaleFactor: SCALE,
    colorScheme: 'dark',
    isMobile: true,
    hasTouch: true,
  });
  if (seedLedger) {
    await ctx.addInitScript((data) => {
      window.localStorage.setItem('billit.ledger.v1', data);
    }, LEDGER);
  }
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?${query}`, { waitUntil: 'networkidle', timeout: 180000 });
  await page.addStyleTag({ content: NO_OUTLINE });
  await page.waitForTimeout(wait);
  if (scrollY) {
    await page.mouse.move(VP.width / 2, VP.height / 2);
    await page.mouse.wheel(0, scrollY);
    await page.waitForTimeout(900);
  }
  const path = `${OUT}/${name}.png`;
  await page.screenshot({ path });
  console.log(`✓ ${path}`);
  await ctx.close();
}

// 1. Welcome / onboarding (rain). Skipped on re-runs to keep the good frame —
// uncomment to recapture.
// await shot({ name: '01-welcome', query: 'onboarding=1', wait: 2600 });
// 2. The split — already correct; uncomment to recapture.
// await shot({ name: '02-split', query: 'demo=1', wait: 2400 });
// 3. Share card — taller viewport so the full sheet (incl. "Share as text") fits.
await shot({ name: '03-share', query: 'demo=1&sheet=share', wait: 2000, height: 900 });
// 4. Still owed to you — 3-person ledger, taller viewport so the whole empty
// state fits with the $0.00 hero fully visible (no scroll = no clipped top).
// NOTE: the app skips onboarding with onboarding=0 (not "skip").
// await shot({ name: '04-iou', query: 'onboarding=0', wait: 2400, seedLedger: true, scrollY: 0, height: 900 });

await browser.close();
console.log('done');
