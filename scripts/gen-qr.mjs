/**
 * Renders a scannable QR for the Expo Go dev URL to /tmp/billit-qr.png.
 * Usage: node scripts/gen-qr.mjs exp://192.168.1.7:8081
 */
import { chromium } from 'playwright';

const url = process.argv[2] ?? 'exp://192.168.1.7:8081';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 520, height: 640 } });
await page.setContent(`<!doctype html><html><head>
<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"></script>
</head><body style="margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;height:640px;font-family:-apple-system,Helvetica,Arial;background:#F6F8F7">
<div style="font-size:26px;font-weight:700;color:#0B6E4E;margin-bottom:18px">Scan with Expo Go (SDK 54)</div>
<div id="qr" style="background:#fff;padding:20px;border-radius:16px"></div>
<div style="margin-top:18px;font-size:18px;color:#222">${url}</div>
<div style="margin-top:6px;font-size:14px;color:#666">iPhone Camera works too — tap the banner to open Expo Go</div>
<script>
  const qr = qrcode(0, 'M');
  qr.addData(${JSON.stringify(url)});
  qr.make();
  document.getElementById('qr').innerHTML = qr.createImgTag(7, 0);
</script>
</body></html>`);
await page.waitForTimeout(800);
await page.locator('#qr img').waitFor();
await page.screenshot({ path: '/tmp/billit-qr.png' });
await browser.close();
console.log('wrote /tmp/billit-qr.png for', url);
