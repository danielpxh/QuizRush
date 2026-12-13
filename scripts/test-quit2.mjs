import { chromium } from 'playwright';
import { writeFileSync } from 'fs';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.setViewportSize({ width: 390, height: 844 });

// 1. Go to home
await page.goto('http://localhost:5173/tabs/home', { waitUntil: 'networkidle', timeout: 15000 });
await page.waitForTimeout(2000);

// 2. Start quiz
const startBtn = page.locator('ion-button:has-text("Start Quiz")');
await startBtn.waitFor({ timeout: 5000 });
await startBtn.click();
await page.waitForTimeout(8000);

console.log('URL after start:', page.url());
writeFileSync('scripts/q2-01-quiz.png', await page.screenshot());

// 3. Click the X button (slot=start button in toolbar)
const xBtn = page.locator('ion-buttons[slot="start"] ion-button').first();
await xBtn.waitFor({ timeout: 3000 });
await xBtn.click();
await page.waitForTimeout(1000);

// 4. Click Quit in alert
const quitBtn = page.locator('.alert-button-role-destructive').or(
  page.locator('button.alert-button').filter({ hasText: 'Quit' })
);
await quitBtn.first().waitFor({ timeout: 3000 });
await quitBtn.first().click();
await page.waitForTimeout(3000);

console.log('URL after quit:', page.url());
writeFileSync('scripts/q2-02-after-quit.png', await page.screenshot());

// Deep DOM inspection
const allIonPages = await page.$$eval('.ion-page', els =>
  els.map(e => {
    const style = window.getComputedStyle(e);
    return {
      class: e.className,
      ariaHidden: e.getAttribute('aria-hidden'),
      zIndex: e.style.zIndex,
      display: style.display,
      visibility: style.visibility,
      opacity: style.opacity,
      pointerEvents: style.pointerEvents,
      position: style.position,
      // What's the first visible child text
      text: e.textContent?.trim().slice(0, 80),
      parentTag: e.parentElement?.tagName,
      parentClass: e.parentElement?.className?.slice(0, 50),
    };
  })
);
console.log('\n=== ALL ION-PAGES AFTER QUIT ===');
allIonPages.forEach((p, i) => console.log(`[${i}]`, JSON.stringify(p, null, 2)));

// What element is visually on top at center of screen?
const topElement = await page.evaluate(() => {
  const el = document.elementFromPoint(195, 422);
  if (!el) return 'nothing';
  return {
    tag: el.tagName,
    class: el.className,
    id: el.id,
    text: el.textContent?.trim().slice(0, 60),
    zIndex: window.getComputedStyle(el).zIndex,
    display: window.getComputedStyle(el).display,
  };
});
console.log('\n=== TOP ELEMENT AT CENTER (195,422) ===');
console.log(JSON.stringify(topElement, null, 2));

// Walk up from center to find what's blocking
const parentChain = await page.evaluate(() => {
  let el = document.elementFromPoint(195, 422);
  const chain = [];
  while (el && el !== document.body) {
    const style = window.getComputedStyle(el);
    chain.push({
      tag: el.tagName,
      class: el.className?.slice(0, 60),
      zIndex: style.zIndex,
      display: style.display,
      bg: style.backgroundColor,
    });
    el = el.parentElement;
    if (chain.length > 10) break;
  }
  return chain;
});
console.log('\n=== PARENT CHAIN FROM CENTER ===');
parentChain.forEach((p, i) => console.log(`[${i}]`, JSON.stringify(p)));

await browser.close();
