/**
 * Captures App Store Connect screenshots at exact required pixel sizes, from the
 * Expo web target in headless Chromium. Metro must be serving web on :8081:
 *
 *   npx expo start --web            (separately, or any running dev server)
 *   node scripts/appstore-screenshots.mjs
 *
 * Output: design/appstore/<mode>/<size>/<screen>.png at EXACT App Store sizes.
 *
 * Filters (optional, comma-separated):
 *   ONLY_MODES=dark        ONLY_SIZES=iphone-6.9      ONLY_SCREENS=1-total,3-share
 *
 * NB: the app is user-themed (defaults to dark, ignores system colorScheme), so
 * we seed billit.theme.v1 to force light/dark rather than the Playwright scheme.
 */
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';

const BASE = process.env.EXPO_URL ?? 'http://localhost:8081';
const ROOT = 'design/appstore';

// logical w/h × scale = required App Store pixel size
const ALL_SIZES = [
  { id: 'iphone-6.9', w: 440, h: 956, scale: 3 }, //  1320 × 2868  (iPhone 16 Pro Max — required)
  { id: 'iphone-6.7', w: 430, h: 932, scale: 3 }, //  1290 × 2796  (also accepted by the 6.9" slot)
  { id: 'iphone-6.5', w: 414, h: 896, scale: 3 }, //  1242 × 2688  (6.5" Display slot)
  { id: 'ipad-13', w: 1032, h: 1376, scale: 2 }, //   2064 × 2752  (iPad Pro 13" — required if iPad-supported)
];

const ALL_MODES = ['dark', 'light'];

// Mock IOU ledger (AsyncStorage web = localStorage, raw key) for the
// "Still owed to you" shot. Same friendly names as the demo snapshot.
const LEDGER = JSON.stringify([
  { id: 'l1', name: 'Maya', amountCents: 2800, currencyCode: 'USD', placeName: 'Via Carota', createdAt: Date.now() - 2 * 86400000 },
  { id: 'l2', name: 'Sam', amountCents: 3140, currencyCode: 'USD', placeName: 'Lucali', createdAt: Date.now() - 4 * 86400000 },
  { id: 'l3', name: 'Jordan', amountCents: 1600, currencyCode: 'USD', placeName: 'Via Carota', createdAt: Date.now() - 6 * 86400000 },
  { id: 'l4', name: 'Priya', amountCents: 2450, currencyCode: 'USD', placeName: 'Lucali', createdAt: Date.now() - 8 * 86400000 },
]);

const SCREENS = [
  { name: '1-total', query: 'demo=1' }, //                          hero total with tip
  { name: '2-itemized', query: 'demo=1&screen=uneven&mode=items' }, // assign items per person
  { name: '3-share', query: 'demo=1&sheet=share', wait: 4200 }, //  shareable split card (sheet needs extra settle time)
  { name: '4-history', query: 'demo=1&screen=history' }, //         saved bills
  { name: '5-iou', query: 'onboarding=0', seedLedger: true, scrollY: 360 }, // who owes you
  { name: '6-options', query: 'demo=1&sheet=options' }, //          options sheet
  { name: '7-welcome', query: 'onboarding=1' }, //                  onboarding
];

const pick = (env, all, key) => {
  const want = process.env[env];
  if (!want) return all;
  const set = new Set(want.split(',').map((s) => s.trim()));
  return all.filter((x) => set.has(key ? x[key] : x));
};

const sizes = pick('ONLY_SIZES', ALL_SIZES, 'id');
const modes = pick('ONLY_MODES', ALL_MODES);
const screens = pick('ONLY_SCREENS', SCREENS, 'name');

const NO_OUTLINE = '*:focus,*:focus-visible{outline:none !important}';

if (!process.env.ONLY_MODES && !process.env.ONLY_SIZES && !process.env.ONLY_SCREENS) {
  rmSync(ROOT, { recursive: true, force: true }); // fresh batch
}

const browser = await chromium.launch();

for (const mode of modes) {
  for (const size of sizes) {
    const dir = `${ROOT}/${mode}/${size.id}`;
    mkdirSync(dir, { recursive: true });
    for (const screen of screens) {
      const ctx = await browser.newContext({
        viewport: { width: size.w, height: size.h },
        deviceScaleFactor: size.scale,
        colorScheme: mode,
        // Snap reanimated entrances to their final state so bottom sheets sit
        // fully open (no residual entrance transform that clips the bottom).
        reducedMotion: 'reduce',
        // NB: no isMobile — it inflates window.innerHeight past the capture
        // frame (985 vs 956), pushing bottom-anchored sheets off the bottom.
        hasTouch: true,
      });
      await ctx.addInitScript(
        ([theme, ledger, seed]) => {
          window.localStorage.setItem('billit.theme.v1', theme);
          if (seed) window.localStorage.setItem('billit.ledger.v1', ledger);
        },
        [mode, LEDGER, !!screen.seedLedger],
      );
      const page = await ctx.newPage();
      await page.goto(`${BASE}/?${screen.query}`, { waitUntil: 'networkidle', timeout: 180_000 });
      await page.addStyleTag({ content: NO_OUTLINE });
      await page.waitForTimeout(screen.wait ?? 2000);
      if (screen.scrollY) {
        await page.mouse.move(size.w / 2, size.h / 2);
        await page.mouse.wheel(0, screen.scrollY);
        await page.waitForTimeout(900);
      }
      const path = `${dir}/${screen.name}.png`;
      await page.screenshot({ path });
      console.log(`✓ ${path}  (${size.w * size.scale}×${size.h * size.scale})`);
      await ctx.close();
    }
  }
}

await browser.close();
console.log('done');
