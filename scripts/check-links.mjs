import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = 'dist';
const htmlFiles = [];

(function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.html')) htmlFiles.push(full);
  }
})(DIST);

const toRoute = (file) => '/' + relative(DIST, file).replace(/\\/g, '/').replace(/index\.html$/, '');

const broken = [];
const pages = [];

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const route = toRoute(file);

  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? null;
  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) =>
    m[1].replace(/<[^>]+>/g, '').trim(),
  );
  const canonical = /rel="canonical" href="([^"]+)"/.exec(html)?.[1] ?? null;
  const hreflangs = [...html.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => m[1]);

  pages.push({ route, title, h1: h1s, canonical: Boolean(canonical), hreflangs });

  const refs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  for (const raw of refs) {
    if (/^(https?:|mailto:|#|data:|javascript:)/.test(raw)) continue;
    const clean = raw.split('#')[0].split('?')[0];
    if (!clean) continue;
    const target = clean.startsWith('/') ? join(DIST, clean) : join(DIST, route, clean);
    const candidates = [target, join(target, 'index.html'), `${target}.html`];
    if (!candidates.some((candidate) => existsSync(candidate))) {
      broken.push({ page: route, href: raw });
    }
  }
}

const pagesMissingH1 = pages.filter((page) => page.h1.length === 0).map((page) => page.route);
const pagesMissingMeta = pages
  .filter((page) => !page.canonical || page.hreflangs.length < 3)
  .map((page) => page.route);

console.log(
  JSON.stringify(
    {
      pageCount: pages.length,
      pages: pages.map((page) => ({ route: page.route, h1: page.h1, hreflangs: page.hreflangs })),
      brokenLinks: broken,
      pagesMissingH1,
      pagesMissingMeta,
    },
    null,
    2,
  ),
);

if (broken.length > 0 || pagesMissingH1.length > 0 || pagesMissingMeta.length > 0) {
  process.exitCode = 1;
}
