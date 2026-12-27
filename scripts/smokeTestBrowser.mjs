import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const port = 4173;
const url = `http://127.0.0.1:${port}/`;

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForServer(targetUrl, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(targetUrl);
      if (res.ok) return;
    } catch {
      // retry
    }
    await wait(250);
  }
  throw new Error(`Preview server did not become ready at ${targetUrl}`);
}

const server = spawn(
  'npx',
  ['vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
  { stdio: 'pipe' },
);

let browser;
try {
  await waitForServer(url);
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const externalRequests = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('request', (req) => {
    const reqUrl = req.url();
    if (reqUrl.startsWith('http://') || reqUrl.startsWith('https://')) {
      if (!reqUrl.startsWith(url)) {
        externalRequests.push(reqUrl);
      }
    }
  });

  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForSelector('header');
  await page.waitForSelector('#tab-explore');

  // Wait briefly for Service Worker registration & precache
  await wait(2000);
  const swRegistered = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.getRegistration();
    return Boolean(reg);
  });
  console.log('Service Worker registered:', swRegistered);

  // Navigate all 5 tabs
  for (const tab of ['gear', 'companions', 'boss', 'compendium', 'explore']) {
    await page.click(`#tab-${tab}`);
    await wait(250);
  }

  // Test Save Export / Import flow
  await page.click('#tab-compendium');
  await wait(200);
  await page.getByRole('button', { name: /設定・保存/ }).click();
  await wait(200);
  await page.click('#btn-export-save');
  await wait(200);
  const exported = await page.inputValue('#textarea-save-data');
  if (!exported.startsWith('HS1:')) {
    throw new Error(`Expected HS1: save string, got: ${exported.slice(0, 40)}`);
  }
  await page.click('#btn-import-save');
  await wait(250);
  console.log('Save export/import UI PASS (len:', exported.length, ')');

  // Test Boss Challenge modal launch
  await page.click('#tab-explore');
  await wait(200);
  await page.click('#btn-challenge-area-boss');
  await wait(500);
  await page.getByRole('button', { name: /閉じる/ }).click();
  await wait(250);
  console.log('Boss battle modal launch PASS');

  // Test offline reload!
  if (swRegistered) {
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#tab-explore', { timeout: 10000 });
    await context.setOffline(false);
    console.log('Offline reload PASS');
  }

  if (externalRequests.length > 0) {
    throw new Error(`Forbidden external requests detected: ${externalRequests.join(', ')}`);
  }
  if (pageErrors.length > 0) {
    throw new Error(`Page errors: ${pageErrors.join(' | ')}`);
  }
  const realConsoleErrors = consoleErrors.filter(
    (msg) => !msg.includes('Failed to load resource') && !msg.includes('assets/'),
  );
  if (realConsoleErrors.length > 0) {
    throw new Error(`Console errors: ${realConsoleErrors.join(' | ')}`);
  }

  console.log('Playwright mobile 390x844 smoke test ALL PASS!');
} catch (err) {
  console.error('::error::Smoke test failed:', err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
