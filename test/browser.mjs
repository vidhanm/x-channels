// Starts a separate Chrome for Testing with the extension. Requests to X get an answer from this file, so nothing goes to the network.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { home } from './home.mjs';

function chrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const base = join(homedir(), 'Library/Caches/ms-playwright');
  for (const d of existsSync(base) ? readdirSync(base).filter((x) => /^chromium-/.test(x)).reverse() : []) { const f = join(base, d, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'); if (existsSync(f)) return f; }
  throw new Error('Set CHROME to the path of Chrome for Testing.');
}
const COLOURS = ['#f6b26b,#cc4e5c', '#7fb8ad,#23566b', '#b9a5e2,#4a3f8f', '#ffd97a,#e07a3f', '#9ad0f5,#2f6fb2', '#c5dd9b,#4e7d3a'];
const picture = (url) => { const n = [...url.split('?')[0]].reduce((a, c) => a + c.charCodeAt(0), 0), [a, b] = COLOURS[n % COLOURS.length].split(','); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="${200 + (n % 240)}" cy="${150 + (n % 90)}" r="${60 + (n % 50)}" fill="#fff" opacity=".35"/></svg>`; };

export async function browser({ width = 1470, height = 801 } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'x-channels-'));
  const child = spawn(chrome(), ['--headless=new', `--user-data-dir=${profile}`, `--window-size=${width},${height}`, '--remote-debugging-pipe', '--enable-unsafe-extension-debugging', '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const calls = new Map(), on = [];
  let next = 0, rest = '';
  child.stdio[4].setEncoding('utf8').on('data', (d) => { const all = (rest + d).split('\0'); rest = all.pop(); for (const t of all) { const m = JSON.parse(t); if (m.id) { const c = calls.get(m.id); calls.delete(m.id); m.error ? c.no(new Error(`${c.method}: ${m.error.message}`)) : c.yes(m.result); } else on.forEach((f) => f(m)); } });
  const send = (method, params = {}, sessionId) => new Promise((yes, no) => { const id = ++next; calls.set(id, { yes, no, method }); child.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`); });
  const { id: extension } = await send('Extensions.loadUnpacked', { path: resolve(import.meta.dirname, '../extension') });

  async function page(url, options = {}) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const call = (m, p) => send(m, p, sessionId), errors = [];
    on.push((m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      if (m.method !== 'Fetch.requestPaused') return;
      const u = m.params.request.url, requestId = m.params.requestId;
      const answer = (type, body, code = 200) => call('Fetch.fulfillRequest', { requestId, responseCode: code, responseHeaders: [{ name: 'content-type', value: type }], body: Buffer.from(body).toString('base64') }).catch(() => {});
      if (/^https:\/\/x\.com\//.test(u)) answer('text/html; charset=utf-8', home({ width, ...options }));
      else if (/^https:\/\/pbs\.twimg\.com\//.test(u)) answer('image/svg+xml', picture(u));
      else if (/^https?:/.test(u)) answer('text/plain', '', 404);
      else call('Fetch.continueRequest', { requestId }).catch(() => {});
    });
    await call('Runtime.enable'); await call('Page.enable');
    await call('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
    await call('Emulation.setDeviceMetricsOverride', { width: options.w ?? width, height: options.h ?? height, deviceScaleFactor: 2, mobile: false });
    await call('Page.navigate', { url });
    const run = async (code) => { const { result, exceptionDetails: e } = await call('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true, userGesture: true }); if (e) throw new Error(e.exception?.description ?? e.text); return result.value; };
    return { call, run, errors, options, shot: async (f) => writeFileSync(f, Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64')), close: () => send('Target.closeTarget', { targetId }), tabs: async () => (await send('Target.getTargets')).targetInfos.filter((t) => t.type === 'page').map((t) => t.url) };
  }
  return { page, extension, close: async () => { const gone = new Promise((g) => child.on('exit', g)); await send('Browser.close').catch(() => {}); await gone; rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); } };
}
