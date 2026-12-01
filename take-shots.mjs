// Screenshot runner: serves game/ with serve.ts, loads each shots.json scene in headless
// Chromium, fails loudly on any console error, and writes JPEGs (<=256 KiB) to screenshots/.
import { chromium } from '/home/hatch/workspace/makefun/flight-tools/node_modules/playwright-core/index.mjs';
import { spawn } from 'node:child_process';
import { readFileSync, statSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const PORT = 8931;
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
mkdirSync(join(here, 'screenshots'), { recursive: true });

const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: here, stdio: 'pipe' });
await new Promise((res, rej) => {
  server.stdout.on('data', (d) => { if (String(d).includes('localhost')) res(); });
  server.stderr.on('data', (d) => process.stderr.write(d));
  setTimeout(() => rej(new Error('server did not start')), 8000);
});

let failed = false;
try {
  const browser = await chromium.launch({
    executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  for (const shot of shots) {
    errors.length = 0;
    await page.goto(`http://localhost:${PORT}/${shot.query}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
    await page.waitForTimeout(350);
    const out = join(here, 'screenshots', shot.name);
    await page.screenshot({ path: out, type: 'jpeg', quality: 82 });
    const bytes = statSync(out).size;
    console.log(`${shot.name}: ${bytes} bytes`);
    if (bytes > 262144) { console.error(`FAIL ${shot.name} over 256 KiB`); failed = true; }
    if (errors.length) { console.error(`FAIL ${shot.name} console errors: ${errors.join(' | ')}`); failed = true; }
  }
  await browser.close();
} finally {
  server.kill();
}
if (failed) process.exit(1);
console.log('All screenshots OK, zero console errors.');
