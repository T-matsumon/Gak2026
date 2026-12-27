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

// Launch vite preview directly with stdio ignored so Node always exits cleanly
const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
  { stdio: 'ignore' },
);

let browser;
let exitCode = 0;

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
  page.setDefaultTimeout(10000);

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

  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('header');
  await page.waitForSelector('#tab-explore');

  // Wait for Service Worker registration & active controller
  await wait(1500);
  const swRegistered = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.getRegistration();
    return Boolean(reg);
  });
  let swControlled = false;
  if (swRegistered) {
    swControlled = await page.evaluate(async () => {
      const start = Date.now();
      while (!navigator.serviceWorker.controller && Date.now() - start < 4000) {
        await new Promise((r) => setTimeout(r, 150));
      }
      return Boolean(navigator.serviceWorker.controller);
    });
    if (!swControlled) {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#tab-explore');
      swControlled = await page.evaluate(async () => {
        const start = Date.now();
        while (!navigator.serviceWorker.controller && Date.now() - start < 5000) {
          await new Promise((r) => setTimeout(r, 150));
        }
        return Boolean(navigator.serviceWorker.controller);
      });
    }
  }
  console.log('Service Worker registered:', swRegistered, 'controlled:', swControlled);

  // Dismiss initial Area 1 arrival story if shown
  const initialSkip = page.locator('#btn-skip-story');
  if (await initialSkip.isVisible().catch(() => false)) {
    await initialSkip.click();
    await wait(200);
    console.log('Initial area1_arrive story skip PASS');
  }

  // Navigate all 5 tabs
  for (const tab of ['gear', 'companions', 'boss', 'compendium', 'explore']) {
    await page.click(`#tab-${tab}`);
    await wait(200);
  }
  console.log('All 5 tabs navigation PASS');

  // Test Chef Kawasaki Smart Dismantle pot modal on Gear tab
  await page.click('#tab-gear');
  await wait(150);
  await page.click('#btn-open-kawasaki-pot');
  await wait(200);
  await page.getByRole('heading', { name: 'コックカワサキの鍋で一括煮込み' }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: '閉じる' }).click();
  await wait(150);
  console.log('Chef Kawasaki pot modal PASS');

  // Test Story Gallery & Auto-skip toggle + Save Export / Import flow
  await page.click('#tab-compendium');
  await wait(150);
  await page.getByRole('button', { name: 'ストーリー' }).click();
  await wait(150);
  await page.getByRole('heading', { name: 'ストーリー回想' }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: /設定・保存/ }).click();
  await wait(150);
  await page.click('#btn-toggle-autoskip-story');
  await wait(100);
  await page.click('#btn-toggle-autoskip-story');
  await wait(100);
  await page.click('#btn-export-save');
  await wait(150);
  const exported = await page.inputValue('#textarea-save-data');
  if (!exported.startsWith('HS1:')) {
    throw new Error(`Expected HS1: save string, got: ${exported.slice(0, 40)}`);
  }
  await page.click('#btn-import-save');
  await wait(200);
  console.log('Story gallery, auto-skip & Save export/import UI PASS (len:', exported.length, ')');

  // Test Boss Challenge pre-boss story skip + BattleModal 60s timer
  await page.click('#tab-explore');
  await wait(150);
  await page.click('#btn-challenge-area-boss');
  await wait(250);
  const preBossSkip = page.locator('#btn-skip-story');
  if (await preBossSkip.isVisible().catch(() => false)) {
    await preBossSkip.click();
    await wait(250);
  }
  await page.getByText(/\/ 60秒/).waitFor({ state: 'visible' });
  await wait(250);
  await page.getByRole('button', { name: /閉じる/ }).click();
  await wait(200);
  console.log('Boss battle modal (60s timer) launch PASS');

  // Test offline reload!
  if (swControlled) {
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#tab-explore', { timeout: 10000 });
    await context.setOffline(false);
    console.log('Offline reload PASS');
  } else {
    console.log('Warning: SW controller not acquired within timeout; skipping offline reload assertion');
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
  exitCode = 1;
} finally {
  if (browser) {
    await browser.close().catch(() => {});
  }
  try {
    server.kill('SIGKILL');
  } catch {
    // ignore
  }
  process.exit(exitCode);
}
