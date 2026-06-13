/**
 * Generates Billit's app icon and splash assets from on-brand HTML, rendered
 * crisply via headless Chromium. Run once (or whenever the mark changes):
 *
 *   node scripts/gen-assets.mjs
 *
 * Outputs (overwrites): assets/icon.png, assets/adaptive-icon.png,
 * assets/splash-icon.png, assets/splash-icon-dark.png, assets/favicon.png
 */
import { chromium } from 'playwright';

const JADE_TOP = '#13A573';
const JADE_BOT = '#0A6044';
const MINT = '#9EF0CE';

const FONT_LINK = `
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">`;

/** Full-bleed app icon: jade gradient ground + the "b." mark. No transparency. */
function iconHtml(size) {
  const glyph = Math.round(size * 0.62);
  const dot = Math.round(size * 0.14);
  return `<!doctype html><html><head>${FONT_LINK}<style>
    *{margin:0;padding:0;box-sizing:border-box}
    html,body{width:${size}px;height:${size}px}
    .icon{width:${size}px;height:${size}px;
      background:radial-gradient(120% 120% at 30% 20%, ${JADE_TOP} 0%, ${JADE_BOT} 78%);
      display:flex;align-items:center;justify-content:center;overflow:hidden}
    .mark{font-family:'Space Grotesk',sans-serif;font-weight:700;
      font-size:${glyph}px;line-height:1;color:#fff;letter-spacing:-${Math.round(size * 0.02)}px;
      display:flex;align-items:baseline;transform:translateY(${Math.round(size * 0.02)}px)}
    .dot{color:${MINT};font-size:${dot}px;margin-left:${Math.round(size * 0.005)}px}
  </style></head><body>
    <div class="icon"><div class="mark">b<span class="dot">.</span></div></div>
  </body></html>`;
}

/** Android adaptive foreground: same mark, padded into the safe zone, transparent. */
function adaptiveHtml(size) {
  const glyph = Math.round(size * 0.4);
  const dot = Math.round(size * 0.09);
  return `<!doctype html><html><head>${FONT_LINK}<style>
    *{margin:0;padding:0;box-sizing:border-box}
    html,body{width:${size}px;height:${size}px;background:transparent}
    .wrap{width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center}
    .mark{font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:${glyph}px;
      line-height:1;color:#fff;display:flex;align-items:baseline}
    .dot{color:${MINT};font-size:${dot}px}
  </style></head><body><div class="wrap"><div class="mark">b<span class="dot">.</span></div></div></body></html>`;
}

/** Splash logo: the full wordmark, transparent, centered by expo-splash-screen. */
function wordmarkHtml(w, h, textColor) {
  const size = Math.round(h * 0.42);
  return `<!doctype html><html><head>${FONT_LINK}<style>
    *{margin:0;padding:0;box-sizing:border-box}
    html,body{width:${w}px;height:${h}px;background:transparent}
    .wrap{width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center}
    .mark{font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:${size}px;
      line-height:1;color:${textColor};letter-spacing:-${Math.round(size * 0.03)}px}
    .dot{color:#13A573}
  </style></head><body>
    <div class="wrap"><div class="mark">billit<span class="dot">.</span></div></div>
  </body></html>`;
}

async function shoot(page, html, { width, height, path, transparent }) {
  await page.setViewportSize({ width, height });
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  await page.screenshot({
    path,
    omitBackground: !!transparent,
    clip: { x: 0, y: 0, width, height },
  });
  console.log(`✓ ${path}`);
}

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });

await shoot(page, iconHtml(1024), { width: 1024, height: 1024, path: 'assets/icon.png' });
await shoot(page, adaptiveHtml(1024), {
  width: 1024,
  height: 1024,
  path: 'assets/adaptive-icon.png',
  transparent: true,
});
await shoot(page, adaptiveHtml(1024), {
  width: 1024,
  height: 1024,
  path: 'assets/android-icon-foreground.png',
  transparent: true,
});
await shoot(page, iconHtml(196), { width: 196, height: 196, path: 'assets/favicon.png' });
await shoot(page, wordmarkHtml(1284, 600, '#141A17'), {
  width: 1284,
  height: 600,
  path: 'assets/splash-icon.png',
  transparent: true,
});
await shoot(page, wordmarkHtml(1284, 600, '#EAF1ED'), {
  width: 1284,
  height: 600,
  path: 'assets/splash-icon-dark.png',
  transparent: true,
});

await browser.close();
