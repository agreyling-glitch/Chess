const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const endpoint = local ? 'http://127.0.0.1:8791/api/v1/reports'
  : ['https://ironwoodchess.com', 'https://www.ironwoodchess.com'].includes(location.origin)
    ? 'https://feedback.monkeytactics.com/api/v1/reports' : null;
const build = '__REPORT_VERSION__';
const version = build.startsWith('__') ? 'Development' : build;

const labels = {
  browser: 'Browser',
  os: 'Operating system',
  display_mode: 'Display mode',
  area: 'Area',
  startup_stage: 'Startup stage',
  failure_reason: 'Failure reason',
  http_status: 'HTTP status',
};

// A startup error may contain private URLs or game data. Only copy known categories.
const failures = new Map([
  ['app_bootstrap', ['startup_error']],
  ['js_module_load', ['module_load_error']],
  ['wasm_fetch', ['fetch_rejected', 'http_error', 'body_read_error']],
  ['wasm_compile', ['compile_error']],
  ['wasm_init', ['init_error']],
]);

function browserDiagnostics(startup) {
  const ua = navigator.userAgent;
  const browser = ua.match(/(Edg|OPR)\/(\d+)/) ??
    ua.match(/(Firefox|Chrome)\/(\d+)/) ??
    ua.match(/(Version)\/(\d+)[^]*Safari\//);
  const os = ua.match(/(Windows NT|Mac OS X|Android) ([\d._]+)/);
  const browserNames = { Edg: 'Edge', OPR: 'Opera', Version: 'Safari' };
  const details = {
    browser: browser ? `${browserNames[browser[1]] ?? browser[1]} ${browser[2]}` : 'Unknown',
    os: os ? `${os[1]} ${os[2].replaceAll('_', '.')}` : /Linux/.test(ua) ? 'Linux' : 'Unknown',
    display_mode: matchMedia('(display-mode: standalone)').matches ? 'Installed app' : 'Browser tab',
    area: startup ? 'Startup' : 'Chess app',
  };
  if (startup) {
    const { startup_stage, failure_reason, http_status } = startup;
    if (failures.get(startup_stage)?.includes(failure_reason)) {
      details.startup_stage = startup_stage;
      details.failure_reason = failure_reason;
      if (failure_reason === 'http_error' && Number.isInteger(http_status) && http_status >= 100 && http_status <= 599) {
        details.http_status = http_status;
      }
    }
  }
  return details;
}

async function sendReport(body) {
  const response = await fetch(endpoint, {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(15_000),
    body,
  });
  if (response.status === 429) return { error: 'Please wait a minute before trying again.' };
  const data = await response.json();
  if (response.status === 400 && typeof data?.error === 'string') return { error: data.error };
  if (![200, 201].includes(response.status) || typeof data?.reference !== 'string' ||
      !/^MT-[A-F0-9]{16}$/.test(data.reference)) throw new Error('Missing feedback receipt');
  return { reference: data.reference };
}

export function openBugReport(startup, pgn) {
  if (document.querySelector('#ironwood-bug-report')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'ironwood-bug-report';
  dialog.setAttribute('aria-labelledby', 'bug-report-title');
  dialog.setAttribute('aria-describedby', 'bug-report-intro');
  const canAttach = Boolean(pgn) && new TextEncoder().encode(pgn).length <= 64 * 1024;
  dialog.innerHTML = `
    <header>
      <span class="report-eyebrow">Ironwood support</span>
      <h2 id="bug-report-title">Report a bug</h2>
      <p id="bug-report-intro">Tell us what went wrong so we can reproduce it.</p>
    </header>
    <form method="dialog">
      <label class="report-field">What happened?
        <textarea name="description" rows="4" maxlength="4000" required autofocus
          placeholder="Include the steps you took and what you expected to happen."></textarea>
      </label>
      ${pgn ? `<section class="report-attachment">
        <label><input type="checkbox" name="attachPgn" aria-describedby="report-pgn-note" ${canAttach ? '' : 'disabled'}>
          Attach current game <span class="report-file-type">PGN</span></label>
        <p id="report-pgn-note">${canAttach ? 'Includes moves and any player names in the export.' : 'This game exceeds the 64 KiB attachment limit.'}</p>
        ${canAttach ? '<details hidden><summary>Preview game PGN</summary><pre class="report-pgn"></pre></details>' : ''}
      </section>` : ''}
      <label class="report-field"><span>Reply email <small>Optional</small></span>
        <input type="email" name="email" maxlength="254" autocomplete="email" placeholder="you@example.com">
      </label>
      <section class="report-attachment report-diagnostics">
        <label><input type="checkbox" name="includeDiagnostics"> Include diagnostics</label>
        <details><summary>Preview diagnostics</summary><pre></pre></details>
      </section>
      <p class="report-disclosure"><span class="report-destination"></span> Includes <code></code>. Leave out passwords and connection tokens.</p>
      <p role="status"></p>
      <footer>
        <a href="/privacy/" target="_blank" rel="noopener noreferrer" aria-label="Privacy (opens in a new tab)">Privacy <span aria-hidden="true">↗</span></a>
        <button type="button">Cancel</button>
        <button type="submit">Send report</button>
      </footer>
    </form>`;
  const form = dialog.querySelector('form');
  dialog.querySelector('.report-destination').textContent = local
    ? 'Local preview. Reports go only to the local inbox on this computer.'
    : 'MonkeyTactics stores your report privately on Cloudflare.';
  dialog.querySelector('.report-disclosure code').textContent = version;
  const preview = dialog.querySelector('.report-diagnostics pre');
  const diagnostics = browserDiagnostics(startup);
  preview.textContent = Object.entries(diagnostics).map(([key, value]) => `${labels[key]}: ${value}`).join('\n');
  const attachment = form.elements.attachPgn;
  if (canAttach) {
    const pgnPreview = dialog.querySelector('.report-pgn');
    pgnPreview.textContent = pgn;
    attachment.addEventListener('change', () => {
      pgnPreview.closest('details').hidden = !attachment.checked;
    });
  }
  const status = dialog.querySelector('[role="status"]');
  const send = dialog.querySelector('[type="submit"]');
  const close = dialog.querySelector('[type="button"]');
  if (!endpoint) {
    status.textContent = 'Reporting is unavailable on this preview host.';
    send.disabled = true;
  }
  let pending;
  close.onclick = () => dialog.close();
  dialog.addEventListener('cancel', event => { if (close.disabled) event.preventDefault(); });
  dialog.addEventListener('close', () => dialog.remove());
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (send.disabled) return;
    const description = form.elements.description.value.trim();
    if (!description) {
      status.textContent = 'Describe what happened before sending.';
      return;
    }
    const email = form.elements.email.value.trim();
    const report = {
      app: 'ironwood-chess', kind: 'bug', version, description,
      ...(email ? { email } : {}),
      ...(form.elements.includeDiagnostics.checked ? { diagnostics } : {}),
      ...(canAttach && attachment.checked ? { attachment: { name: 'current-game.pgn', text: pgn } } : {}),
    };
    // Reuse the same ID if a successful write lost its response. An edit is a new report.
    const content = JSON.stringify(report);
    if (pending?.content !== content) pending = { content, id: crypto.randomUUID() };
    form.elements.description.readOnly = form.elements.email.readOnly = true;
    form.elements.includeDiagnostics.disabled = true;
    if (attachment) attachment.disabled = true;
    send.disabled = close.disabled = true;
    status.textContent = 'Sending report…';
    try {
      const { reference, error } = await sendReport(JSON.stringify({ id: pending.id, ...report }));
      if (error) {
        status.textContent = error;
        return;
      }
      status.textContent = `Report sent. Reference: ${reference}`;
      send.hidden = true;
      close.textContent = 'Close';
    } catch {
      status.textContent = local
        ? 'Could not confirm delivery. Check the local feedback service on port 8791 and try again.'
        : 'Could not confirm delivery. Check your connection and try again.';
    } finally {
      close.disabled = false;
      if (send.hidden) {
        close.focus();
      } else {
        send.disabled = false;
        form.elements.description.readOnly = form.elements.email.readOnly = false;
        form.elements.includeDiagnostics.disabled = false;
        if (canAttach) attachment.disabled = false;
      }
    }
  });
  document.body.append(dialog);
  dialog.showModal();
}
