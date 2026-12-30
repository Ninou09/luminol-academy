import { chromium } from '@playwright/test';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Regenerate the static Arabic social card and icon sizes without network access.
// Install the repository's existing Playwright Chromium first. An explicitly
// configured Chromium executable can be used by a local CI sandbox.
const source = fileURLToPath(new URL('../apps/web/public/', import.meta.url));
const out = process.argv[2] ? resolve(process.argv[2]) : source;
await mkdir(out, { recursive: true });
const svg = await readFile(resolve(source, 'icon.svg'), 'utf8');
const font = (
  await readFile(resolve(source, 'fonts-noto-sans-arabic.ttf'))
).toString('base64');
const browser = await chromium.launch({
  executablePath: process.env.LUMINOL_CHROMIUM_PATH || undefined,
  args: process.env.LUMINOL_CHROMIUM_ARGS
    ? JSON.parse(process.env.LUMINOL_CHROMIUM_ARGS)
    : [],
  headless: true,
});
function packIco(frames) {
  const directory = Buffer.alloc(6 + frames.length * 16);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(frames.length, 4);
  let offset = directory.length;
  for (const [i, frame] of frames.entries()) {
    const p = 6 + i * 16;
    directory[p] = frame.size === 256 ? 0 : frame.size;
    directory[p + 1] = directory[p];
    directory.writeUInt16LE(1, p + 4);
    directory.writeUInt16LE(32, p + 6);
    directory.writeUInt32LE(frame.bytes.length, p + 8);
    directory.writeUInt32LE(offset, p + 12);
    offset += frame.bytes.length;
  }
  return Buffer.concat([directory, ...frames.map((frame) => frame.bytes)]);
}
try {
  const p = await browser.newPage({
    viewport: { width: 180, height: 180 },
    deviceScaleFactor: 1,
  });
  await p.route('**/*', (route) => route.abort());
  async function renderIcon(size) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(
      `<meta charset="utf-8"><style>html,body{margin:0;width:${size}px;height:${size}px;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
    );
    return p.screenshot({ omitBackground: true });
  }
  await writeFile(resolve(out, 'apple-touch-icon.png'), await renderIcon(180));
  const frames = [];
  for (const size of [16, 32, 48, 64, 128, 256])
    frames.push({ size, bytes: await renderIcon(size) });
  await writeFile(resolve(out, 'favicon.ico'), packIco(frames));
  await p.setViewportSize({ width: 1200, height: 630 });
  // Match the governed EN/FR social preview palette, mirroring layout for Arabic.
  // Keep the text aligned with public-localization.ts when the headline changes.
  await p.setContent(`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>
@font-face{font-family:Arabic;src:url(data:font/ttf;base64,${font}) format('truetype');font-style:normal;font-weight:100 900}*{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;background:#FAFAF8;color:#102A43;overflow:hidden}body{display:flex;align-items:stretch;padding:68px 72px;position:relative;font-family:Arabic,sans-serif}.stripe{position:absolute;inset:0 0 auto;height:8px;background:#C79A3B}.copy{width:720px;display:flex;flex-direction:column;justify-content:space-between;text-align:right}.brand{font-family:Arial,sans-serif;font-size:24px;letter-spacing:.18em;color:#8B651F;font-weight:700;direction:ltr;text-align:right}.headline{font-size:71px;font-weight:650;line-height:1.18;letter-spacing:0;margin:29px 0 15px;direction:rtl}.disciplines{color:#627D98;font-weight:500;font-size:28px;line-height:1.4;margin:0}.signals{display:flex;gap:18px;align-items:center;font-size:23px;font-weight:700;margin-bottom:3px}.signals b{color:#C79A3B;font-weight:700}.art{width:336px;position:relative;display:flex;align-items:center;justify-content:center;direction:ltr}.ring{position:absolute;border-radius:50%;width:360px;height:360px;border:2px solid #D9E2EC}.ring.inner{width:270px;height:270px;border:1px solid #C79A3B}.mark{width:188px;height:188px;border-radius:50%;background:#102A43;color:#FAFAF8;display:flex;align-items:center;justify-content:center;font:92px Georgia,serif;letter-spacing:-.06em}.dot{position:absolute;width:22px;height:22px;border-radius:50%;background:#2F6B67;left:4px;top:138px}.dot.two{background:#375A7F;right:12px;left:auto;top:222px}.dot.three{background:#8A5A32;bottom:104px;top:auto;left:70px} </style><body><div class="stripe"></div><main class="copy"><div><div class="brand">LUMINOL ACADEMY</div><h1 class="headline">استشارات نفسية<br>وبرامج تكوينية<br>في البليدة</h1><p class="disciplines">علم النفس · اللغات · التكوين المهني</p></div><div class="signals"><span>العقل</span><b>·</b><span>الصوت</span><b>·</b><span>المسار</span></div></main><div class="art" aria-hidden="true"><div class="ring"></div><div class="ring inner"></div><div class="mark">Lu</div><div class="dot"></div><div class="dot two"></div><div class="dot three"></div></div></body></html>`);
  await p.evaluate(() => document.fonts.ready);
  const layout = await p.evaluate(() => ({
    font: document.fonts.check('650 71px Arabic'),
    width: document.documentElement.scrollWidth,
    height: document.documentElement.scrollHeight,
  }));
  if (!layout.font || layout.width !== 1200 || layout.height !== 630)
    throw new Error('Social card layout or Arabic font failed');
  await p.screenshot({ path: resolve(out, 'social-preview-ar.png') });
  console.log(
    'Rendered six favicon sizes, Apple icon and Arabic social preview.',
  );
} finally {
  await browser.close();
}
