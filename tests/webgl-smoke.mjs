import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import { DEV_ORIGIN } from '../dev.config.js';

const url = process.env.WEBGL_TEST_URL ?? `${DEV_ORIGIN}/`;
const minNonBlackRatio = Number(process.env.WEBGL_MIN_NON_BLACK_RATIO ?? '0.01');
const timeoutMs = Number(process.env.WEBGL_TEST_TIMEOUT_MS ?? '20000');

function nonBlackRatioFromPng(buffer) {
  const png = PNG.sync.read(buffer);
  const { data } = png;
  const totalPixels = png.width * png.height;
  let nonBlack = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a > 0 && (r > 8 || g > 8 || b > 8)) {
      nonBlack += 1;
    }
  }

  return nonBlack / totalPixels;
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

const consoleErrors = [];
page.on('console', (message) => {
  if (message.type() === 'error') {
    consoleErrors.push(message.text());
  }
});
page.on('pageerror', (error) => {
  consoleErrors.push(`pageerror: ${error.message}`);
});

await page.goto(url, { waitUntil: 'networkidle', timeout: timeoutMs });
await page.waitForTimeout(3000);

const screenshot = await page.screenshot({ fullPage: false });
const ratio = nonBlackRatioFromPng(screenshot);
await browser.close();

console.log(`URL: ${url}`);
console.log(`Non-black ratio: ${ratio.toFixed(4)}`);
if (consoleErrors.length) {
  console.log('Console errors:');
  for (const line of consoleErrors) {
    console.log(`- ${line}`);
  }
  process.exit(1);
}

if (ratio < minNonBlackRatio) {
  console.error(
    `WebGL smoke failed: non-black ratio ${ratio.toFixed(4)} < ${minNonBlackRatio.toFixed(4)}`
  );
  process.exit(1);
}

console.log('WebGL smoke passed.');
