// The same driver as browser.mjs for a separate Firefox (own profile, no window). It speaks Marionette, the test protocol inside Firefox.
// Firefox gets every web page through the small proxy in this file, so nothing goes to the network.
import { spawn, execFileSync } from 'node:child_process';
import { createConnection, createServer } from 'node:net';
import { createServer as http } from 'node:http';
import { createServer as https } from 'node:https';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { home } from './home.mjs';

const FIREFOX = process.env.FIREFOX ?? '/Applications/Firefox.app/Contents/MacOS/firefox';
const ID = 'channels-for-x@vidhanm.github.io';
const wait = (ms) => new Promise((g) => setTimeout(g, ms));
const listen = async (server) => { server.listen(0, '127.0.0.1'); await new Promise((g) => server.once('listening', g)); return server.address().port; };

export async function browser({ width = 1470, height = 801 } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'x-channels-firefox-'));
  // A certificate for the invented X. Only this Firefox profile trusts it, and the profile is deleted at the end.
  const ssl = (...args) => execFileSync('openssl', args, { cwd: profile, stdio: 'ignore' });
  writeFileSync(`${profile}/names`, 'subjectAltName=DNS:x.com,DNS:pbs.twimg.com\nbasicConstraints=CA:FALSE\n');
  ssl('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=Test root', '-keyout', 'root.key', '-out', 'root.pem');
  ssl('req', '-newkey', 'rsa:2048', '-nodes', '-subj', '/CN=x.com', '-keyout', 'key.pem', '-out', 'x.csr');
  ssl('x509', '-req', '-in', 'x.csr', '-CA', 'root.pem', '-CAkey', 'root.key', '-CAcreateserial', '-days', '2', '-extfile', 'names', '-out', 'cert.pem');
  let now = {};
  const site = https({ key: readFileSync(`${profile}/key.pem`), cert: readFileSync(`${profile}/cert.pem`) }, (q, r) => {
    if (q.headers.host === 'x.com' && !/\.\w+$/.test(q.url)) r.setHeader('content-type', 'text/html; charset=utf-8').end(home({ width, ...now }));
    else if (q.headers.host === 'pbs.twimg.com') r.setHeader('content-type', 'image/svg+xml').end('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#7fb8ad"/></svg>');
    else r.writeHead(404).end();
  });
  const sitePort = await listen(site);
  const proxy = http((q, r) => r.writeHead(404).end());
  proxy.on('connect', (q, socket) => {
    if (!/^(x\.com|pbs\.twimg\.com):443$/.test(q.url)) return socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
    const to = createConnection(sitePort, '127.0.0.1', () => { socket.write('HTTP/1.1 200 OK\r\n\r\n'); to.pipe(socket).pipe(to); });
    for (const s of [to, socket]) s.on('error', () => { to.destroy(); socket.destroy(); });
  });
  const proxyPort = await listen(proxy), free = createServer(), port = await listen(free);
  await new Promise((g) => free.close(g));
  const prefs = { 'marionette.port': port, 'network.proxy.type': 1, 'network.proxy.http': '127.0.0.1', 'network.proxy.http_port': proxyPort, 'network.proxy.ssl': '127.0.0.1', 'network.proxy.ssl_port': proxyPort, 'browser.shell.checkDefaultBrowser': false, 'browser.aboutwelcome.enabled': false, 'browser.startup.homepage_override.mstone': 'ignore', 'datareporting.policy.dataSubmissionEnabled': false, 'app.update.enabled': false };
  writeFileSync(`${profile}/user.js`, Object.entries(prefs).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join('\n'));
  const child = spawn(FIREFOX, ['--headless', '--no-remote', '--profile', profile, '--marionette'], { stdio: 'ignore', env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' } });
  let socket;
  for (const end = Date.now() + 30_000; !socket; ) {
    socket = await new Promise((g) => { const s = createConnection(port, '127.0.0.1', () => g(s)).on('error', () => g(null)); });
    if (!socket && Date.now() > end) { child.kill(); throw new Error('Firefox did not start. Set FIREFOX to its path.'); }
    if (!socket) await wait(200);
  }
  const calls = new Map();
  let rest = Buffer.alloc(0), next = 0;
  socket.on('data', (data) => {
    rest = Buffer.concat([rest, data]);
    for (;;) {
      const colon = rest.indexOf(58), size = Number(rest.subarray(0, Math.max(colon, 0)));
      if (colon < 0 || rest.length < colon + 1 + size) return;
      const message = JSON.parse(rest.subarray(colon + 1, colon + 1 + size)); rest = rest.subarray(colon + 1 + size);
      if (!Array.isArray(message)) continue; // the greeting
      const [, id, error, result] = message, c = calls.get(id); calls.delete(id);
      error ? c.no(new Error(`${c.method}: ${error.error} ${error.message}`)) : c.yes(result);
    }
  });
  const send = (method, params = {}) => new Promise((yes, no) => { const id = ++next, text = JSON.stringify([0, id, method, params]); calls.set(id, { yes, no, method }); socket.write(`${Buffer.byteLength(text)}:${text}`); });
  await send('WebDriver:NewSession', {});
  const first = (await send('WebDriver:GetWindowHandle')).value;
  await send('Addon:Install', { path: resolve(import.meta.dirname, '../extension'), temporary: true });
  // Code inside Firefox itself: the address of the extension, and the errors of its scripts.
  const inside = async (script) => { await send('Marionette:SetContext', { value: 'chrome' }); try { return (await send('WebDriver:ExecuteScript', { script, args: [] })).value; } finally { await send('Marionette:SetContext', { value: 'content' }); } };
  const root = readFileSync(`${profile}/root.pem`, 'utf8').replace(/-----[^-]+-----|\s/g, '');
  await inside(`Cc['@mozilla.org/security/x509certdb;1'].getService(Ci.nsIX509CertDB).addCertFromBase64('${root}', 'C,,')`);
  const base = await inside(`return WebExtensionPolicy.getByID('${ID}').getURL('')`);
  const problems = () => inside(`return Services.console.getMessageArray().filter((m) => m instanceof Ci.nsIScriptError && !(m.flags & Ci.nsIScriptError.warningFlag) && String(m.sourceName).startsWith('${base}')).map(String)`);

  async function page(url, options = {}) {
    const { handle } = await send('WebDriver:NewWindow', { type: 'tab', focus: true }), errors = [], before = (await problems()).length;
    const front = () => send('WebDriver:SwitchToWindow', { handle, focus: true });
    const run = async (code) => {
      await front();
      const { value } = await send('WebDriver:ExecuteScript', { script: `return (${code.replace(/;\s*$/, '').includes(';') && !code.startsWith('(') ? `(() => { ${code} })()` : code})`, args: [], sandbox: null });
      errors.splice(0, Infinity, ...(await problems()).slice(before));
      return value ?? undefined;
    };
    await front();
    now = options;
    const [w, h] = [options.w ?? width, options.h ?? height], size = async () => (await send('WebDriver:ExecuteScript', { script: 'return [outerWidth - innerWidth, outerHeight - innerHeight]', args: [] })).value;
    const [dx, dy] = await size();
    await send('WebDriver:SetWindowRect', { width: w + dx, height: h + dy });
    await send('WebDriver:Navigate', { url: url.replace(`chrome-extension://${ID}/`, base) });
    const actions = {
      'Page.bringToFront': front,
      'Input.dispatchMouseEvent': async ({ x, y, deltaX, deltaY }) => { await front(); await send('WebDriver:PerformActions', { actions: [{ type: 'wheel', id: 'w', actions: [{ type: 'scroll', x, y, deltaX, deltaY, duration: 0, origin: 'viewport' }] }] }); },
    };
    return { run, errors, options, call: (method, params) => actions[method](params), shot: async (f) => { await front(); writeFileSync(f, Buffer.from((await send('WebDriver:TakeScreenshot', { full: false })).value, 'base64')); }, close: async () => { await front(); await send('WebDriver:CloseWindow'); await send('WebDriver:SwitchToWindow', { handle: first }); } };
  }
  return { page, extension: ID, close: async () => { const gone = new Promise((g) => child.once('exit', g)); await send('Marionette:Quit', { flags: ['eForceQuit'] }).catch(() => {}); await Promise.race([gone, wait(8000).then(() => child.kill('SIGKILL'))]); site.close(); proxy.close(); site.closeAllConnections(); proxy.closeAllConnections(); rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } };
}
