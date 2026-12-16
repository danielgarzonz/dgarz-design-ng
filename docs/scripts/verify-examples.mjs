// Every docs example and its copyable code must use the same framework
// markup: someone who copies the code has to get what they saw.
//
// For each .doc-demo followed by a .doc-code on every built page, it compares
// the dg-* classes and data-dg-* attributes of the demo (as written in the
// HTML, before dgarz.js runs) with those of the code shown on the page.
// Left out, because they are not part of the example:
// - elements with data-doc-skip (docs controls such as "Repeat" buttons);
// - with data-code-shows="visible" on the .doc-code (a switch that shows one
//   variant at a time), the parts of the demo with the hidden attribute;
// - code that is not HTML (JS calls such as dgarz.dgAlert(...)).
// data-code-include="#id" adds those elements to the demo side, and
// data-code-own="none" leaves the demo itself out, as DocsLayout does.
// A code block left empty, or a JS error on a page, also fails.
//
//   npm run build:docs:only && node docs/scripts/verify-examples.mjs
import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const dist = fileURLToPath(new URL('../dist', import.meta.url));

const pages = [];
async function walk(dir) {
  for (const name of await readdir(dir)) {
    const path = join(dir, name);
    if ((await stat(path)).isDirectory()) { if (name !== '_astro') await walk(path); }
    else if (name === 'index.html') {
      const html = await readFile(path, 'utf8');
      if (!/http-equiv="refresh"/i.test(html)) pages.push('/' + relative(dist, dir).split(sep).join('/'));
    }
  }
}
await walk(dist);

const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
};
const server = createServer(async (request, response) => {
  try {
    let pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = resolve(dist, '.' + pathname);
    if (file !== dist && !file.startsWith(dist + sep)) { response.writeHead(403).end(); return; }
    response.setHeader('Content-Type', mime[extname(file)] ?? 'application/octet-stream');
    response.end(await readFile(file));
  } catch { response.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const origin = `http://127.0.0.1:${server.address().port}`;

const problems = [];
let pairs = 0;
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  let current = '';
  page.on('pageerror', (error) => problems.push(`${current}: JS error: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') problems.push(`${current}: console error: ${message.text()}`); });

  for (const path of pages) {
    current = path;
    await page.goto(`${origin}${path.replace(/\/?$/, '/')}`, { waitUntil: 'load' });
    const result = await page.evaluate(async () => {
      const raw = new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html');
      const signature = (root, skipHidden) => {
        const out = [];
        root.querySelectorAll('*').forEach((el) => {
          if (el.closest('[data-doc-skip]')) return;
          if (skipHidden && el.closest('[hidden]') && root.contains(el.closest('[hidden]'))) return;
          const classes = [...el.classList].filter((c) => c.startsWith('dg-')).sort();
          const attrs = [...el.attributes].map((a) => a.name).filter((n) => n.startsWith('data-dg')).sort();
          if (classes.length || attrs.length) out.push(classes.join('.') + (attrs.length ? `[${attrs.join(',')}]` : ''));
        });
        return [...new Set(out)].sort();
      };
      const liveBlocks = [...document.querySelectorAll('.doc-code')];
      const rawBlocks = [...raw.querySelectorAll('.doc-code')];
      const found = [];
      liveBlocks.forEach((block, index) => {
        const rawBlock = rawBlocks[index];
        const demo = rawBlock && rawBlock.previousElementSibling;
        if (!demo || !demo.classList.contains('doc-demo')) return;
        const pre = block.querySelector('pre');
        if (!pre) return;
        const text = pre.textContent.trim();
        const label = demo.closest('.doc-example')?.previousElementSibling?.textContent?.trim().slice(0, 60) || `block ${index + 1}`;
        if (!text) { found.push({ label, empty: true }); return; }
        if (!/<[a-z][\w-]*[\s>/]/i.test(text)) return; // not HTML (a JS call)
        let expected = rawBlock.dataset.codeOwn === 'none' ? [] : signature(demo, rawBlock.dataset.codeShows === 'visible');
        (rawBlock.dataset.codeInclude || '').split(/\s+/).filter(Boolean).forEach((sel) => {
          const el = raw.querySelector(sel);
          if (!el) return;
          const wrap = document.createElement('div');
          wrap.appendChild(el.cloneNode(true));
          expected = expected.concat(signature(wrap, false));
        });
        expected = [...new Set(expected)];
        const template = document.createElement('template');
        template.innerHTML = pre.textContent;
        const shown = signature(template.content, false);
        const onlyInCode = shown.filter((s) => !expected.includes(s));
        const onlyInDemo = expected.filter((s) => !shown.includes(s));
        if (onlyInCode.length || onlyInDemo.length) found.push({ label, onlyInCode, onlyInDemo });
      });
      return { count: liveBlocks.length, found };
    });
    pairs += result.count;
    for (const f of result.found) {
      if (f.empty) problems.push(`${path} · ${f.label}: the code block is empty`);
      else problems.push(`${path} · ${f.label}:${f.onlyInCode.length ? ` only in the code: ${f.onlyInCode.join(' ')};` : ''}${f.onlyInDemo.length ? ` only in the example: ${f.onlyInDemo.join(' ')}` : ''}`);
    }
  }
} finally {
  await browser.close();
  server.close();
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`FAIL: ${problems.length} problem(s) in ${pages.length} pages.`);
  process.exit(1);
}
console.log(`PASS: ${pairs} code blocks in ${pages.length} pages match their examples, no JS errors.`);
