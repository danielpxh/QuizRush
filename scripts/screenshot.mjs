import { chromium } from 'playwright';
import { writeFileSync } from 'fs';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.setViewportSize({ width: 390, height: 844 });

const urls = [
  ['home',    'http://localhost:5174/home'],
  ['quiz',    'http://localhost:5174/quiz'],
  ['account', 'http://localhost:5174/account'],
];

for (const [name, url] of urls) {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 });
  await page.waitForTimeout(1500);
  const png = await page.screenshot({ fullPage: false });
  writeFileSync(`scripts/${name}.png`, png);

  // Also dump visible ion-page classes and their aria-hidden state
  const pages = await page.$$eval('.ion-page', els =>
    els.map(e => ({
      class: e.className,
      hidden: e.getAttribute('aria-hidden'),
      zIndex: e.style.zIndex,
      display: window.getComputedStyle(e).display,
      innerHTML: e.innerHTML.slice(0, 300),
      parentTag: e.parentElement?.tagName,
      parentClass: e.parentElement?.className,
    }))
  );
  console.log(`\n=== ${url} ===`);
  console.log(JSON.stringify(pages, null, 2));

  const consoleErrors = [];
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  console.log('errors:', consoleErrors);
}

await browser.close();
