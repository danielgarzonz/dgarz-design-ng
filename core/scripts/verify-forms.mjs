// Real-browser checks (Chromium) for behavior jsdom cannot reproduce:
// - dgarz-input / dgarz-button take part in a <form> (FormData, required,
//   submit, reset, disabled fieldset) through ElementInternals.
// - .dg-dropzone keeps the accepted files in its <input type="file">, so the
//   form submits them (picked and dropped), and removing one updates it.
// - .dg-datepicker with "required" blocks the submit while empty.
// - Escape closes the innermost layer first: combobox, date picker, dropdown
//   inside a modal close themselves and leave the modal open.
//
//   npm run build && node scripts/verify-forms.mjs
//   BROWSER=webkit node scripts/verify-forms.mjs     (also: firefox)
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as playwright from 'playwright';

const engine = process.env.BROWSER || 'chromium';
if (!['chromium', 'webkit', 'firefox'].includes(engine)) throw new Error(`Unknown BROWSER: ${engine}`);

const dist = fileURLToPath(new URL('../dist', import.meta.url));

const page = `<!doctype html><html lang="es"><head>
<link rel="stylesheet" href="/dgarz.full.css">
<script type="module">import '/index.mjs'; window.coreReady = true;</script>
<script src="/dgarz.js" defer></script>
</head><body>
<form id="wc">
  <fieldset id="fs">
    <dgarz-input name="email" type="email" label="Correo" required></dgarz-input>
    <dgarz-input name="nick" label="Alias" value="ana"></dgarz-input>
  </fieldset>
  <dgarz-button type="submit" id="send">Enviar</dgarz-button>
  <dgarz-button type="reset" id="reset">Borrar</dgarz-button>
  <dgarz-button id="plain">Nada</dgarz-button>
</form>

<form id="files">
  <label class="dg-dropzone" data-accept=".pdf,.txt">
    <input type="file" name="docs" multiple hidden>
    <span class="dg-dropzone-title">Arrastra</span>
  </label>
</form>

<form id="dates">
  <input class="dg-input dg-datepicker" name="day" id="day" required>
</form>

<button data-dg-open="#modal" id="openModal">Abrir</button>
<div class="dg-modal-backdrop" id="modal" hidden>
  <div class="dg-modal" role="dialog" aria-modal="true" aria-label="Modal">
    <div class="dg-modal-body">
      <div class="dg-combobox" data-single>
        <div class="dg-combobox-control"><input class="dg-combobox-input" aria-label="País"></div>
        <div class="dg-combobox-dropdown" hidden><div class="dg-combobox-list">
          <div class="dg-combobox-option" data-value="mx"><span class="dg-combobox-label">México</span></div>
        </div></div>
      </div>
      <input class="dg-input dg-datepicker" id="modalDay" aria-label="Fecha">
      <div class="dg-dropdown" data-dg-dropdown>
        <button type="button" id="ddTrigger">Opciones</button>
        <div class="dg-menu"><button class="dg-menu-item" type="button">Uno</button></div>
      </div>
    </div>
  </div>
</div>
</body></html>`;

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname === '/') { response.setHeader('Content-Type', 'text/html'); response.end(page); return; }
    const file = resolve(dist, '.' + pathname);
    if (!file.startsWith(dist + sep)) { response.writeHead(403).end(); return; }
    response.setHeader('Content-Type', mime[extname(file)] ?? 'application/octet-stream');
    response.end(await readFile(file));
  } catch { response.writeHead(404).end(); }
});
await new Promise((ok, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', ok); });

let browser;
try {
  browser = await playwright[engine].launch();
  const tab = await browser.newPage();
  const errors = [];
  tab.on('pageerror', (error) => errors.push(error.message));
  tab.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(`HTTP ${r.status()} ${r.url()}`); });
  await tab.goto(`http://127.0.0.1:${server.address().port}`);
  await tab.waitForFunction(() => window.coreReady && window.dgarz && document.querySelector('dgarz-input')?.shadowRoot?.querySelector('input'), null, { timeout: 10000 })
    .catch((error) => { throw new Error(`Page did not load: ${errors.join('; ') || error.message}`); });

  // ---- Web Components in a form ----
  await tab.evaluate(() => {
    window.submits = 0;
    document.getElementById('wc').addEventListener('submit', (e) => { e.preventDefault(); window.submits++; });
  });
  const data = () => tab.evaluate(() => Object.fromEntries(new FormData(document.getElementById('wc'))));
  assert.deepEqual(await data(), { email: '', nick: 'ana' }, 'dgarz-input values are in FormData');
  assert.equal(await tab.evaluate(() => document.getElementById('wc').checkValidity()), false, 'required empty input blocks the form');
  await tab.locator('#send').click();
  assert.equal(await tab.evaluate(() => window.submits), 0, 'invalid form is not submitted');
  await tab.locator('dgarz-input[name="email"] input').fill('no-es-correo');
  assert.equal(await tab.evaluate(() => document.getElementById('wc').checkValidity()), false, 'type="email" is validated');
  await tab.locator('dgarz-input[name="email"] input').fill('ana@example.com');
  assert.equal(await tab.evaluate(() => document.getElementById('wc').checkValidity()), true);
  await tab.locator('#send').click();
  await tab.waitForFunction(() => window.submits === 1);
  await tab.locator('#plain').click();
  assert.equal(await tab.evaluate(() => window.submits), 1, 'type="button" (default) does not submit');
  await tab.locator('dgarz-input[name="nick"] input').fill('otro');
  await tab.locator('#reset').click();
  await tab.waitForFunction(() => document.querySelector('dgarz-input[name="nick"]').value === 'ana');
  assert.deepEqual(await data(), { email: '', nick: 'ana' }, 'reset restores the first values');
  await tab.evaluate(() => { document.getElementById('fs').disabled = true; });
  await tab.waitForFunction(() => document.querySelector('dgarz-input[name="nick"]').shadowRoot.querySelector('input').disabled);
  assert.deepEqual(await data(), {}, 'a disabled fieldset leaves its fields out');
  await tab.evaluate(() => { document.getElementById('fs').disabled = false; });
  console.log('[forms] dgarz-input / dgarz-button: FormData, required, type, submit, reset, fieldset OK');

  // ---- Dropzone keeps the files in its input ----
  const fileInput = tab.locator('#files input[type=file]');
  await fileInput.setInputFiles([
    { name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('a') },
    { name: 'b.txt', mimeType: 'text/plain', buffer: Buffer.from('b') },
  ]);
  await fileInput.setInputFiles([{ name: 'c.png', mimeType: 'image/png', buffer: Buffer.from('c') }]); // rejected type
  await tab.evaluate(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(['d'], 'd.pdf', { type: 'application/pdf' }));
    document.querySelector('.dg-dropzone').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
  });
  const names = () => tab.evaluate(() => new FormData(document.getElementById('files')).getAll('docs').map((f) => f.name));
  assert.deepEqual(await names(), ['a.pdf', 'b.txt', 'd.pdf'], 'picked and dropped files are submitted; rejected ones are not');
  await tab.locator('.dg-file-item', { hasText: 'b.txt' }).locator('.dg-file-remove').click();
  assert.deepEqual(await names(), ['a.pdf', 'd.pdf'], 'a removed file leaves the input');
  console.log('[forms] Dropzone: picked + dropped files in FormData, rejected and removed ones out OK');

  // ---- Required date picker ----
  assert.equal(await tab.evaluate(() => document.getElementById('dates').checkValidity()), false, 'required date picker blocks the form');
  await tab.locator('#day').focus();
  await tab.keyboard.press('Enter');
  await tab.keyboard.press('ArrowRight');
  await tab.keyboard.press('Enter');
  assert.match(await tab.inputValue('#day'), /^\d{2}\/\d{2}\/\d{4}$/, 'a date picked with the keyboard');
  assert.equal(await tab.evaluate(() => document.getElementById('dates').checkValidity()), true);
  await tab.locator('#day').press('x');
  assert.match(await tab.inputValue('#day'), /^\d{2}\/\d{2}\/\d{4}$/, 'typing does not change the value');
  console.log('[forms] Date picker: required, keyboard selection, no typing OK');

  // ---- Escape closes the innermost layer first ----
  const modalOpen = () => tab.evaluate(() => !document.getElementById('modal').hidden && document.getElementById('modal').getAttribute('aria-hidden') !== 'true');
  await tab.locator('#openModal').click();
  await tab.waitForFunction(() => !document.getElementById('modal').hidden);
  await tab.locator('.dg-combobox-input').click();
  assert.equal(await tab.evaluate(() => document.querySelector('.dg-combobox').classList.contains('is-open')), true);
  await tab.keyboard.press('Escape');
  assert.equal(await tab.evaluate(() => document.querySelector('.dg-combobox').classList.contains('is-open')), false, 'combobox closed');
  assert.equal(await modalOpen(), true, 'modal still open after combobox Escape');
  await tab.locator('#modalDay').focus();
  await tab.keyboard.press('Enter');
  await tab.keyboard.press('Escape');
  assert.equal(await modalOpen(), true, 'modal still open after date picker Escape');
  await tab.locator('#ddTrigger').click();
  assert.equal(await tab.evaluate(() => !document.querySelector('.dg-menu').hidden), true);
  await tab.keyboard.press('Escape');
  assert.equal(await modalOpen(), true, 'modal still open after dropdown Escape');
  assert.equal(await tab.evaluate(() => document.activeElement.id), 'ddTrigger', 'focus back on the dropdown trigger');
  await tab.keyboard.press('Escape');
  assert.equal(await modalOpen(), false, 'next Escape closes the modal');
  console.log('[forms] Escape order: combobox, date picker, dropdown, then modal OK');

  assert.deepEqual(errors, [], 'Browser errors');
  console.log(`PASS: forms in ${engine} ${browser.version()}`);
} finally {
  if (browser) await browser.close();
  server.close();
}
