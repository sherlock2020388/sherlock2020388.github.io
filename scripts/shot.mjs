import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];

const [, , url, out, wStr, hStr, mode] = process.argv;
const width = Number(wStr || 1440);
const height = Number(hStr || 900);
const fullPage = mode !== 'viewport';

const executablePath = EDGE_CANDIDATES.find((p) => existsSync(p));

if (!executablePath) {
  console.error('找不到 Edge 可执行文件');
  process.exit(1);
}

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--font-render-hinting=none'],
});

const page = await browser.newPage();
await page.setViewport({
  width,
  height,
  deviceScaleFactor: 1,
  isMobile: width < 520,
  hasTouch: width < 520,
});

const problems = [];
page.on('pageerror', (error) => problems.push(`pageerror: ${error}`));
page.on('console', (message) => {
  if (message.type() === 'error') problems.push(`console: ${message.text()}`);
});
page.on('requestfailed', (request) =>
  problems.push(`requestfailed: ${request.url()} ${request.failure()?.errorText ?? ''}`),
);

const response = await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });

const metrics = await page.evaluate(() => {
  const doc = document.documentElement;
  const overflowing = [];
  for (const el of document.querySelectorAll('body *')) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.right > doc.clientWidth + 1) {
      overflowing.push({
        tag: el.tagName.toLowerCase(),
        cls: el.className && typeof el.className === 'string' ? el.className : '',
        right: Math.round(rect.right),
      });
    }
  }
  return {
    scrollWidth: doc.scrollWidth,
    clientWidth: doc.clientWidth,
    scrollHeight: doc.scrollHeight,
    overflowing: overflowing.slice(0, 8),
    h1: document.querySelector('h1')?.textContent?.trim() ?? null,
    title: document.title,
  };
});

await page.screenshot({ path: out, fullPage });

console.log(
  JSON.stringify(
    {
      page: url,
      status: response?.status(),
      width,
      ...metrics,
      horizontalOverflow: metrics.scrollWidth > metrics.clientWidth,
      problems,
    },
    null,
    2,
  ),
);

await browser.close();
