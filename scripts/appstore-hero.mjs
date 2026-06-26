/**
 * Premium App Store marketing screenshots for billit: straight device frames on
 * a lively layered-jade background with Space Grotesk headlines, an honest
 * "trust" slide, a two-slot phone panorama, and a wide iPad layout (phone +
 * side headline/bullets). Rendered at exact App Store sizes.
 *
 *   node scripts/appstore-hero.mjs
 *
 * Output: design/appstore/hero/<size>/<name>.png   (gitignored build artifact)
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';

const ROOT = '/Users/mazenalhassan/PycharmProjects/billit';
const FONT_DIR = `${ROOT}/node_modules/@expo-google-fonts/space-grotesk`;
const b64 = (p) => readFileSync(p).toString('base64');
const FONT_BOLD = b64(`${FONT_DIR}/700Bold/SpaceGrotesk_700Bold.ttf`);
const FONT_MED = b64(`${FONT_DIR}/500Medium/SpaceGrotesk_500Medium.ttf`);

const PHONE_SIZES = [{ id: 'iphone-6.5', w: 1242, h: 2688, src: 'iphone-6.5' }];
const IPAD = { id: 'ipad-13', w: 2064, h: 2752, src: 'iphone-6.9' };

const shotFor = (folder, name) => b64(`${ROOT}/design/appstore/dark/${folder}/${name}.png`);
const headHtml = (segs) =>
  segs.map((s) => (s.a ? `<span class="a">${s.t}</span>` : s.t)).join('').replace(/\n/g, '<br>');
const check = (px) =>
  `<div style="flex:none;width:${px}px;height:${px}px;border-radius:50%;background:rgba(52,211,155,.16);display:flex;align-items:center;justify-content:center"><div style="width:${Math.round(px*0.42)}px;height:${Math.round(px*0.22)}px;border-left:${Math.round(px*0.09)}px solid #34D39B;border-bottom:${Math.round(px*0.09)}px solid #34D39B;transform:rotate(-45deg) translate(8%,-28%)"></div></div>`;

const PHONE_SLIDES = [
  {
    name: '1-hero', kind: 'standard', shot: '1-total',
    eyebrow: 'SPLIT · SHARE · SETTLE',
    headline: [{ t: 'Split the bill,\n' }, { t: 'keep the calm', a: true }, { t: '.' }],
  },
  {
    kind: 'panorama', base: '2-flow', shotA: '2-itemized', shotB: '3-share',
    eyebrowA: 'ITEMIZE', eyebrowB: 'SHARE',
    headlineA: [{ t: 'Down to the\n' }, { t: 'last bite', a: true }, { t: '.' }],
    headlineB: [{ t: 'Then send\n' }, { t: 'their share', a: true }, { t: '.' }],
  },
  {
    name: '4-trust', kind: 'trust',
    eyebrow: 'PRIVATE BY DESIGN',
    headline: [{ t: 'Yours ' }, { t: 'alone', a: true }, { t: '.' }],
    sub: 'No account. No ads. No tracking. Every split stays on your phone.',
    cards: [
      ['On-device', 'Nothing is ever uploaded — it works in airplane mode.'],
      ['No sign-up', 'Open it and split. No email, no password, no profile.'],
      ['Free & calm', 'No ads, no upsells. Just the fairest way to split.'],
    ],
  },
  {
    name: '5-iou', kind: 'standard', shot: '5-iou',
    eyebrow: 'A GENTLE RUNNING TAB',
    headline: [{ t: 'Never chase a\n' }, { t: 'friend', a: true }, { t: ' again.' }],
  },
  {
    name: '6-welcome', kind: 'standard', shot: '7-welcome',
    eyebrow: 'CALM MONEY',
    headline: [{ t: 'Split it. Share it.\n' }, { t: 'Settle up', a: true }, { t: '.' }],
  },
];

const IPAD_SLIDES = [
  {
    name: '1-hero', shot: '1-total', eyebrow: 'SPLIT · SHARE · SETTLE',
    headline: [{ t: 'Split the bill,\n' }, { t: 'keep the calm', a: true }, { t: '.' }],
    bullets: ['Even or itemized splits', 'Tip & tax handled for you', 'Round up to a clean total'],
  },
  {
    name: '2-iou', shot: '5-iou', eyebrow: 'A GENTLE RUNNING TAB',
    headline: [{ t: 'Never chase a\n' }, { t: 'friend', a: true }, { t: ' again.' }],
    bullets: ['See who still owes you', 'Send a friendly nudge', 'Kept only on your phone'],
  },
  {
    name: '3-trust', shot: '3-share', eyebrow: 'PRIVATE BY DESIGN',
    headline: [{ t: 'Yours ' }, { t: 'alone', a: true }, { t: '.' }],
    bullets: ['No account, ever', 'No ads, no tracking', 'Works fully offline'],
  },
];

const NOISE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
  );

function css(w, h) {
  return `
    @font-face{font-family:'SG';font-weight:700;src:url(data:font/ttf;base64,${FONT_BOLD}) format('truetype')}
    @font-face{font-family:'SG';font-weight:500;src:url(data:font/ttf;base64,${FONT_MED}) format('truetype')}
    *{margin:0;padding:0;box-sizing:border-box;-webkit-font-smoothing:antialiased}
    .stage{position:relative;width:${w}px;height:${h}px;overflow:hidden;font-family:'SG',sans-serif;
      background:
        radial-gradient(42% 30% at 16% 16%, rgba(52,211,155,.22), transparent 70%),
        radial-gradient(46% 34% at 88% 26%, rgba(22,150,112,.20), transparent 72%),
        radial-gradient(70% 55% at 50% 122%, rgba(52,211,155,.30), transparent 60%),
        linear-gradient(180deg,#0E1A16 0%,#0B100E 52%,#080B0A 100%);}
    .noise{position:absolute;inset:0;background-image:url("${NOISE}");background-size:${Math.round(w*0.18)}px;opacity:.05;mix-blend-mode:overlay;pointer-events:none}
    .vig{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 40%, transparent 55%, rgba(0,0,0,.45));pointer-events:none}
    .eyebrow{font-weight:500;color:#34D39B;letter-spacing:${Math.round(w*0.004)}px;text-transform:uppercase}
    .head{font-weight:700;color:#EAF1ED;line-height:1.02;letter-spacing:-${Math.round(w*0.0018)}px}
    .head .a{color:#34D39B}
    .phone{background:linear-gradient(155deg,#2A322E,#0B0E0D);border-radius:var(--r);padding:var(--bz);
      filter:drop-shadow(0 ${Math.round(h*0.028)}px ${Math.round(h*0.045)}px rgba(0,0,0,.6));}
    .phone img{display:block;width:100%;border-radius:calc(var(--r) - var(--bz));}
    .glow{position:absolute;border-radius:50%;background:radial-gradient(closest-side, rgba(52,211,155,.5), transparent);filter:blur(${Math.round(w*0.06)}px)}
  `;
}

function standard(slide, size) {
  const { w, h } = size;
  const r = Math.round(w * 0.075), bz = Math.round(w * 0.011);
  const phoneW = Math.round(w * 0.74);
  const left = Math.round((w - phoneW) / 2);
  return `<div class="stage"><div class="noise"></div>
    <div class="eyebrow" style="position:absolute;top:${Math.round(h*0.055)}px;left:0;width:${w}px;text-align:center;font-size:${Math.round(w*0.026)}px">${slide.eyebrow}</div>
    <div class="head" style="position:absolute;top:${Math.round(h*0.092)}px;left:0;width:${w}px;text-align:center;font-size:${Math.round(w*0.084)}px">${headHtml(slide.headline)}</div>
    <div class="glow" style="width:${Math.round(w*0.9)}px;height:${Math.round(w*0.9)}px;left:${(w-Math.round(w*0.9))/2}px;top:${Math.round(h*0.42)}px"></div>
    <div style="position:absolute;top:${Math.round(h*0.295)}px;left:${left}px;width:${phoneW}px">
      <div class="phone" style="--r:${r}px;--bz:${bz}px"><img src="data:image/png;base64,${shotFor(size.src, slide.shot)}"></div>
    </div>
    <div class="vig"></div></div>`;
}

function trust(slide, size) {
  const { w, h } = size;
  const cardW = Math.round(w * 0.82);
  const cards = slide.cards
    .map(
      ([t, d]) => `<div style="display:flex;gap:${Math.round(w*0.03)}px;align-items:center;width:${cardW}px;
        background:rgba(255,255,255,.045);border:1.5px solid rgba(52,211,155,.18);border-radius:${Math.round(w*0.04)}px;
        padding:${Math.round(w*0.04)}px ${Math.round(w*0.045)}px;margin:0 auto ${Math.round(h*0.018)}px">
        ${check(Math.round(w*0.075))}
        <div><div style="font-weight:700;color:#EAF1ED;font-size:${Math.round(w*0.038)}px">${t}</div>
          <div style="font-weight:500;color:#9FB1AA;font-size:${Math.round(w*0.026)}px;margin-top:${Math.round(h*0.004)}px;line-height:1.3">${d}</div></div></div>`,
    )
    .join('');
  return `<div class="stage"><div class="noise"></div>
    <div class="glow" style="width:${Math.round(w*0.8)}px;height:${Math.round(w*0.8)}px;left:${(w-Math.round(w*0.8))/2}px;top:${Math.round(h*0.02)}px"></div>
    <div class="eyebrow" style="position:absolute;top:${Math.round(h*0.13)}px;left:0;width:${w}px;text-align:center;font-size:${Math.round(w*0.028)}px">${slide.eyebrow}</div>
    <div class="head" style="position:absolute;top:${Math.round(h*0.17)}px;left:0;width:${w}px;text-align:center;font-size:${Math.round(w*0.12)}px">${headHtml(slide.headline)}</div>
    <div style="position:absolute;top:${Math.round(h*0.30)}px;left:${(w-Math.round(w*0.74))/2}px;width:${Math.round(w*0.74)}px;text-align:center;color:#B8C6BF;font-weight:500;font-size:${Math.round(w*0.032)}px;line-height:1.4">${slide.sub}</div>
    <div style="position:absolute;top:${Math.round(h*0.46)}px;left:0;width:${w}px">${cards}</div>
    <div class="vig"></div></div>`;
}

function panorama(slide, size) {
  const { w, h } = size;
  const W = w * 2;
  const r = Math.round(w * 0.072), bz = Math.round(w * 0.011);
  const pw = Math.round(w * 0.60);
  const aLeft = Math.round(w * 0.74 - pw / 2); // phone A centred at 0.74w
  const bLeft = Math.round(w * 1.26 - pw / 2); // phone B centred at 1.26w
  const top = Math.round(h * 0.33);
  return `<div class="stage" style="width:${W}px"><div class="noise"></div>
    <div class="glow" style="width:${Math.round(w*1.1)}px;height:${Math.round(w*1.1)}px;left:${w-Math.round(w*0.55)}px;top:${Math.round(h*0.34)}px"></div>
    <div class="eyebrow" style="position:absolute;top:${Math.round(h*0.07)}px;left:0;width:${w}px;text-align:center;font-size:${Math.round(w*0.026)}px">${slide.eyebrowA}</div>
    <div class="head" style="position:absolute;top:${Math.round(h*0.105)}px;left:0;width:${w}px;text-align:center;font-size:${Math.round(w*0.082)}px">${headHtml(slide.headlineA)}</div>
    <div class="eyebrow" style="position:absolute;top:${Math.round(h*0.07)}px;left:${w}px;width:${w}px;text-align:center;font-size:${Math.round(w*0.026)}px">${slide.eyebrowB}</div>
    <div class="head" style="position:absolute;top:${Math.round(h*0.105)}px;left:${w}px;width:${w}px;text-align:center;font-size:${Math.round(w*0.082)}px">${headHtml(slide.headlineB)}</div>
    <div style="position:absolute;top:${top}px;left:${aLeft}px;width:${pw}px">
      <div class="phone" style="--r:${r}px;--bz:${bz}px"><img src="data:image/png;base64,${shotFor(size.src, slide.shotA)}"></div></div>
    <div style="position:absolute;top:${top}px;left:${bLeft}px;width:${pw}px">
      <div class="phone" style="--r:${r}px;--bz:${bz}px"><img src="data:image/png;base64,${shotFor(size.src, slide.shotB)}"></div></div>
    <div class="vig" style="width:${W}px"></div></div>`;
}

function ipad(slide, size) {
  const { w, h } = size;
  const r = Math.round(w * 0.05), bz = Math.round(w * 0.0075);
  const pad = Math.round(w * 0.08);
  const bullets = slide.bullets
    .map(
      (t) => `<div style="display:flex;align-items:center;gap:${Math.round(w*0.02)}px;margin-top:${Math.round(h*0.024)}px">
        ${check(Math.round(w*0.034))}
        <div style="color:#C8D5CE;font-weight:500;font-size:${Math.round(w*0.026)}px">${t}</div></div>`,
    )
    .join('');
  return `<div class="stage" style="display:flex;align-items:center;padding:0 ${pad}px;gap:${Math.round(w*0.04)}px">
    <div class="noise"></div>
    <div class="glow" style="width:${Math.round(w*0.5)}px;height:${Math.round(w*0.5)}px;right:${Math.round(w*0.0)}px;left:auto;top:${Math.round(h*0.28)}px"></div>
    <div style="position:relative;z-index:2;width:46%">
      <div class="eyebrow" style="font-size:${Math.round(w*0.019)}px">${slide.eyebrow}</div>
      <div class="head" style="font-size:${Math.round(w*0.07)}px;margin-top:${Math.round(h*0.018)}px">${headHtml(slide.headline)}</div>
      <div style="margin-top:${Math.round(h*0.028)}px">${bullets}</div>
    </div>
    <div style="position:relative;z-index:2;width:54%;display:flex;justify-content:center">
      <div class="phone" style="--r:${r}px;--bz:${bz}px;width:${Math.round(w*0.42)}px"><img src="data:image/png;base64,${shotFor(size.src, slide.shot)}"></div>
    </div>
    <div class="vig"></div></div>`;
}

async function render(browser, outDir, body, viewportW, h, clips) {
  const page = await browser.newPage({ viewport: { width: viewportW, height: h }, deviceScaleFactor: 1 });
  await page.setContent(`<style>${css(clips[0].width, h)}</style>${body}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  for (const c of clips) {
    await page.screenshot({ path: `${outDir}/${c.name}.png`, clip: { x: c.x, y: 0, width: c.width, height: h } });
    console.log(`✓ ${outDir}/${c.name}.png`);
  }
  await page.close();
}

const browser = await chromium.launch();

for (const size of PHONE_SIZES) {
  const outDir = `${ROOT}/design/appstore/hero/${size.id}`;
  mkdirSync(outDir, { recursive: true });
  for (const slide of PHONE_SLIDES) {
    if (slide.kind === 'panorama') {
      await render(browser, outDir, panorama(slide, size), size.w * 2, size.h, [
        { name: `${slide.base}-a`, x: 0, width: size.w },
        { name: `${slide.base}-b`, x: size.w, width: size.w },
      ]);
    } else {
      const body = slide.kind === 'trust' ? trust(slide, size) : standard(slide, size);
      await render(browser, outDir, body, size.w, size.h, [{ name: slide.name, x: 0, width: size.w }]);
    }
  }
}

// iPad — wide layout (phone + side headline/bullets)
{
  const outDir = `${ROOT}/design/appstore/hero/${IPAD.id}`;
  mkdirSync(outDir, { recursive: true });
  for (const slide of IPAD_SLIDES) {
    await render(browser, outDir, ipad(slide, IPAD), IPAD.w, IPAD.h, [{ name: slide.name, x: 0, width: IPAD.w }]);
  }
}

await browser.close();
console.log('done');
