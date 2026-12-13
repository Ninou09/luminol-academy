import { chromium, devices } from '@playwright/test';
// Use a dedicated test device with a locally forwarded Chrome debug socket.
const device = process.argv.includes('--device');
const url = new URL(process.argv[2] ?? 'http://127.0.0.1:3000/en');
if (!['http:', 'https:'].includes(url.protocol))
  throw new Error('Expected HTTP(S)');
const browser = device
  ? await chromium.connectOverCDP('http://127.0.0.1:9222')
  : await chromium.launch();
try {
  const context = device
    ? browser.contexts()[0]
    : await browser.newContext({ ...devices['Pixel 5'] });
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const page = await context.newPage();
    try {
      await page.emulateMedia({ reducedMotion });
      await page.goto(url.href, { waitUntil: 'domcontentloaded' });
      await page.locator('html[data-motion-ready]').waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (const selector of ['[data-home-hero]', '[data-brain-visual]']) {
        await page.locator(selector).first().scrollIntoViewIfNeeded();
        await page.waitForTimeout(750);
        const sample = await page.evaluate(async (selector) => {
          const frames = [];
          let tasks = 0;
          const observer = new PerformanceObserver((entries) => {
            tasks += entries.getEntries().length;
          });
          observer.observe({ type: 'longtask' });
          const start = performance.now();
          let last = start;
          while (last - start < 3000) {
            const now = await new Promise((resolve) =>
              requestAnimationFrame(resolve),
            );
            if (now > last) frames.push(now - last);
            last = now;
          }
          observer.disconnect();
          frames.sort((a, b) => a - b);
          return {
            width: innerWidth,
            mode: document.documentElement.dataset.motion,
            treeRendered: document
              .querySelector(selector)
              ?.hasAttribute('data-tree-painted'),
            frames: frames.length,
            p95FrameMs: Math.round(frames[Math.floor(frames.length * 0.95)]),
            longTasks: tasks,
          };
        }, selector);
        console.log(
          JSON.stringify({
            device: device ? 'CDP' : 'Pixel 5 emulation',
            selector,
            ...sample,
          }),
        );
      }
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
