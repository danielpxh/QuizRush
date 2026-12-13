import { chromium } from 'playwright';
import { writeFileSync } from 'fs';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.setViewportSize({ width: 390, height: 844 });

// Collect console errors
const errors = [];
const logs = [];
page.on('console', msg => {
  if (msg.type() === 'error') errors.push(msg.text());
  else logs.push(`[${msg.type()}] ${msg.text()}`);
});

console.log('1. Navigate to home...');
await page.goto('http://localhost:5173/tabs/home', { waitUntil: 'networkidle', timeout: 15000 });
await page.waitForTimeout(2000);
writeFileSync('scripts/01-home.png', await page.screenshot());
console.log('   Screenshot: 01-home.png');

console.log('2. Click Start Quiz...');
const startBtn = page.locator('ion-button:has-text("Start Quiz")');
await startBtn.waitFor({ timeout: 5000 });
await startBtn.click();
// Wait longer — fetchQuestions hits backend (refused) + OpenTDB (429) before local fallback
await page.waitForTimeout(8000);
writeFileSync('scripts/02-after-start.png', await page.screenshot());
console.log('   Screenshot: 02-after-start.png');
console.log('   URL after start:', page.url());

// Dump ion-page states
const pageStates = await page.$$eval('.ion-page', els =>
  els.map(e => ({
    class: e.className,
    ariaHidden: e.getAttribute('aria-hidden'),
    zIndex: e.style.zIndex,
    display: window.getComputedStyle(e).display,
    innerHTML: e.innerHTML.slice(0, 100),
  }))
);
console.log('   ion-page states:', JSON.stringify(pageStates, null, 2));

console.log('3. Looking for X/close button in quiz toolbar...');
// The close button is the X icon in the top-left of the quiz toolbar
const closeBtn = page.locator('ion-button[aria-label="Quit quiz"]');
const closeBtnIcon = page.locator('ion-buttons[slot="start"] ion-button').first();

let found = false;
try {
  await closeBtn.waitFor({ timeout: 3000 });
  found = true;
  console.log('   Found quit button via aria-label');
} catch {
  try {
    await closeBtnIcon.waitFor({ timeout: 3000 });
    found = true;
    console.log('   Found quit button via slot=start');
  } catch {
    console.log('   Quit button NOT found — dumping visible buttons');
    const btns = await page.$$eval('ion-button', els =>
      els.map(e => ({ label: e.getAttribute('aria-label'), text: e.textContent?.trim(), slot: e.getAttribute('slot') }))
    );
    console.log('   Buttons on page:', JSON.stringify(btns));
  }
}

if (found) {
  try { await closeBtn.click(); } catch { await closeBtnIcon.click(); }
  await page.waitForTimeout(1500);
  writeFileSync('scripts/03-after-close-click.png', await page.screenshot());
  console.log('   Screenshot: 03-after-close-click.png');
  console.log('   URL after close:', page.url());

  // IonAlert should appear — click the destructive Quit button
  const alert = page.locator('ion-alert');
  try {
    await alert.waitFor({ timeout: 3000 });
    console.log('4. Alert appeared, clicking Quit...');
    // The Quit button is the destructive role button in the alert
    const quitBtn = page.locator('.alert-button-role-destructive').or(
      page.locator('button.alert-button').filter({ hasText: 'Quit' })
    );
    await quitBtn.first().click();
    await page.waitForTimeout(2000);
    writeFileSync('scripts/04-after-quit.png', await page.screenshot());
    console.log('   Screenshot: 04-after-quit.png');
    console.log('   URL after quit:', page.url());

    const finalPageStates = await page.$$eval('.ion-page', els =>
      els.map(e => ({
        class: e.className,
        ariaHidden: e.getAttribute('aria-hidden'),
        zIndex: e.style.zIndex,
        display: window.getComputedStyle(e).display,
        innerHTML: e.innerHTML.slice(0, 200),
      }))
    );
    console.log('   Final ion-page states:', JSON.stringify(finalPageStates, null, 2));
  } catch {
    console.log('   Alert did not appear');
    writeFileSync('scripts/03b-no-alert.png', await page.screenshot());
  }
}

console.log('\nConsole errors:', errors);
console.log('Relevant logs:', logs.filter(l => l.includes('router') || l.includes('quiz') || l.includes('navigate')));

await browser.close();
