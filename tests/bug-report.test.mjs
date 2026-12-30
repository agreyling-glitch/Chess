import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const source = readFileSync(new URL('../web/bug-report.js', import.meta.url), 'utf8')
  .replace('__REPORT_VERSION__', 'v0.2.1 build 12345678')
  .replace('export function openBugReport', 'window.openBugReport = function');
const receipt = { reference: 'MT-1234567890ABCDEF' };
const pgn = '[White "Private Player"]\n\n1. e4 e5 *';
const local = 'http://127.0.0.1:8788/play/';

function setup(t, { url = local, game = pgn, startup, respond } = {}) {
  const dom = new JSDOM('<body></body>', { url, runScripts: 'outside-only' });
  t.after(() => dom.window.close());
  const w = dom.window;
  w.TextEncoder = TextEncoder;
  w.matchMedia = () => ({ matches: false });
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  w.HTMLDialogElement.prototype.close = function () { this.dispatchEvent(new w.Event('close')); };
  const requests = [];
  w.fetch = async (url, options) => {
    requests.push({ url, options, body: JSON.parse(options.body) });
    return respond ? respond(requests.length) : Response.json(receipt, { status: 201 });
  };
  w.eval(source);
  w.openBugReport(startup, game);
  const form = w.document.querySelector('form');
  const status = form.querySelector('[role="status"]');
  const send = form.querySelector('[type="submit"]');
  form.elements.description.value = '  A move went missing.  ';
  const submit = async () => {
    form.dispatchEvent(new w.Event('submit', { cancelable: true }));
    await new Promise(resolve => setImmediate(resolve));
  };
  return { w, form, status, send, requests, submit };
}

test('opening, previewing, cancelling and rejecting blank input do not contact the service', async t => {
  const { w, requests, form, submit } = setup(t);
  w.openBugReport();
  assert.equal(w.document.querySelectorAll('dialog').length, 1);
  form.elements.attachPgn.click();
  assert.equal(form.querySelector('.report-pgn').textContent, pgn);
  form.elements.description.value = '   ';
  await submit();
  form.querySelector('[type="button"]').click();
  assert.equal(w.document.querySelector('dialog'), null);
  assert.equal(requests.length, 0);
});

test('board and startup dialogs link to privacy in a separate tab without sharing the referring URL', t => {
  for (const options of [{}, { game: '', startup: { startup_stage: 'wasm_init', failure_reason: 'init_error' } }]) {
    const { form } = setup(t, options);
    const link = form.querySelector('footer a');
    assert.equal(link.href, new URL('/privacy/', local).href);
    assert.equal(link.target, '_blank');
    assert.ok(link.relList.contains('noopener'));
    assert.ok(link.relList.contains('noreferrer'));
  }
});

test('loopback sends only the explicit message and build by default, then shows the service receipt', async t => {
  for (const url of [local, 'http://localhost:8788/play/?token=secret']) {
    const { requests, form, submit, status, send } = setup(t, { url });
    assert.equal(form.elements.attachPgn.checked, false);
    assert.equal(form.elements.includeDiagnostics.checked, false);
    await submit();
    const [request] = requests;
    assert.equal(request.url, 'http://127.0.0.1:8791/api/v1/reports');
    assert.equal(request.options.method, 'POST');
    assert.equal(request.options.headers['Content-Type'], 'application/json');
    assert.equal(request.options.credentials, 'omit');
    assert.equal(request.options.referrerPolicy, 'no-referrer');
    assert.equal(request.options.redirect, 'error');
    const { id, ...fields } = request.body;
    assert.match(id, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
    assert.deepEqual(fields, { app: 'ironwood-chess', kind: 'bug', description: 'A move went missing.', version: 'v0.2.1 build 12345678' });
    assert.ok(status.textContent.includes(receipt.reference));
    assert.equal(send.hidden, true);
    await submit();
    assert.equal(requests.length, 1);
  }
});

test('production hosts use the shared HTTPS service with only the selected optional fields', async t => {
  for (const host of ['ironwoodchess.com', 'www.ironwoodchess.com']) {
    const { form, requests, submit } = setup(t, { url: 'https://' + host + '/play/?game=private' });
    form.elements.attachPgn.click();
    form.elements.email.value = 'test@example.com';
    await submit();
    const [{ url, body }] = requests;
    assert.equal(url, 'https://feedback.monkeytactics.com/api/v1/reports');
    assert.deepEqual(body.attachment, { name: 'current-game.pgn', text: pgn });
    assert.equal(body.email, 'test@example.com');
    assert.equal(body.diagnostics, undefined);
  }
  const other = setup(t, { url: 'https://preview.example.com/play/' });
  await other.submit();
  assert.equal(other.requests.length, 0);
});

test('startup diagnostics share only reviewed categories and valid HTTP status', async t => {
  const startup = { startup_stage: 'wasm_fetch', failure_reason: 'http_error', http_status: 503, stack: 'private' };
  const { form, submit, requests } = setup(t, { startup, game: '' });
  assert.equal(form.elements.attachPgn, undefined);
  assert.match(form.querySelector('.report-diagnostics pre').textContent, /HTTP status: 503/);
  assert.equal(requests.length, 0);
  form.elements.includeDiagnostics.click();
  await submit();
  const { diagnostics } = requests[0].body;
  assert.deepEqual(Object.keys(diagnostics).sort(), ['area', 'browser', 'display_mode', 'failure_reason', 'http_status', 'os', 'startup_stage']);
  assert.equal(diagnostics.http_status, 503);
  assert.equal(diagnostics.area, 'Startup');
  const unknown = setup(t, { startup: { ...startup, failure_reason: 'secret value' }, game: '' });
  unknown.form.elements.includeDiagnostics.click();
  await unknown.submit();
  assert.equal(unknown.requests[0].body.diagnostics.failure_reason, undefined);
  assert.equal(unknown.requests[0].body.diagnostics.http_status, undefined);
});

test('the PGN limit is 64 KiB measured in UTF-8 bytes', async t => {
  const game = 'é'.repeat(32768);
  const allowed = setup(t, { game });
  allowed.form.elements.attachPgn.click();
  await allowed.submit();
  assert.equal(allowed.requests[0].body.attachment.text, game);
  const oversized = setup(t, { game: game + 'a' });
  assert.equal(oversized.form.elements.attachPgn.disabled, true);
  await oversized.submit();
  assert.equal(oversized.requests[0].body.attachment, undefined);
});

test('failed submissions keep the draft, suppress double submits and reuse the ID until edited', async t => {
  const { form, submit, status, requests } = setup(t, {
    respond(attempt) {
      if (attempt === 1) throw new Error('timeout');
      if (attempt === 2) return Response.json({ reference: 'invalid' });
      if (attempt === 3) return new Response('', { status: 429 });
      return Response.json(receipt, { status: 200 });
    },
  });
  await Promise.all([submit(), submit()]);
  assert.equal(requests.length, 1);
  assert.match(status.textContent, /Could not confirm/);
  await submit();
  assert.match(status.textContent, /Could not confirm/);
  await submit();
  assert.match(status.textContent, /wait a minute/);
  assert.equal(form.elements.description.value.trim(), 'A move went missing.');
  assert.equal(form.elements.description.readOnly, false);
  assert.equal(new Set(requests.map(r => r.body.id)).size, 1);
  form.elements.description.value += ' An edit.';
  await submit();
  assert.notEqual(requests[0].body.id, requests[3].body.id);
  assert.ok(status.textContent.includes(receipt.reference));
});
