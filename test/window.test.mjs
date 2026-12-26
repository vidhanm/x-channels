import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
const { browser } = await import(process.env.BROWSER === 'firefox' ? './firefox.mjs' : './browser.mjs');

const wait = (ms) => new Promise((g) => setTimeout(g, ms)), SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
let b, p;
const ROOT = "document.querySelector('x-channels').shadowRoot";
const q = (sel, what = 'innerText') => p.run(`${ROOT}.querySelector(${JSON.stringify(sel)})?.${what}`);
const n = (sel) => p.run(`${ROOT}.querySelectorAll(${JSON.stringify(sel)}).length`);
const click = async (sel, root = ROOT) => { const ok = await p.run(`(() => { const e = ${root}.querySelector(${JSON.stringify(sel)}); e?.click(); return !!e; })()`); assert.ok(ok, `no element ${sel}`); await wait(150); };
const view = async (v) => { if (!(await n('.views'))) await click('[data-do=views]'); await click(`[data-do=ver][data-v="${v}"]`); };
const shot = async (name) => { if (SHOTS) { await wait(500); await p.shot(`${SHOTS}/${name}.png`); } };
before(async () => { b = await browser(); });
after(() => b?.close());

test('the light theme and a narrow window', async () => {
  p = await b.page('https://x.com/home', { light: true }); await wait(3500); await view(1); await click('[data-do=ch][data-v=launch]');
  assert.equal(await p.run(`getComputedStyle(${ROOT}.querySelector('.main')).backgroundColor`), 'rgb(255, 255, 255)'); await shot('light'); assert.deepEqual(p.errors, []); await p.close();
  p = await b.page('https://x.com/home', { width: 1100, w: 1100 }); await wait(3500); assert.equal(await n('.slim .switch'), 1); await shot('narrow'); await p.close();
});
test('thousands of posts stay fast', async () => {
  p = await b.page('https://x.com/home', { extra: 3000 }); await wait(5000); await view(1);
  const ms = await p.run(`(() => { const t = performance.now(); ${ROOT}.querySelector('[data-do=ch][data-v=launch]').click(); return performance.now() - t; })()`);
  assert.ok(ms < 250, `${ms} ms`); await p.close();
});
