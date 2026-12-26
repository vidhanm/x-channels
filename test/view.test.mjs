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
before(async () => { b = await browser(); p = await b.page('https://x.com/home'); await wait(3500); });
after(() => b?.close());

test('Channels shows the posts of the page, sorted', async () => {
  assert.equal(await q('.main h2'), 'Today'); assert.ok((await q('.main')).includes('Good morning')); assert.ok(!(await q('.main')).includes('must not'));
  await click('[data-do=ch][data-v=launch]');
  const text = await q('.main');
  for (const good of ['Introducing Lantern 2', 'Pebble is now available']) assert.ok(text.includes(good), good);
  for (const bad of ['must not']) assert.ok(!text.includes(bad), bad);
  assert.ok((await q('.side')).includes('Past launches from Lantern'));
  await shot('channels');
});
test('names and texts from the page are never run as code', async () => {
  const main = p; p = await b.page('https://x.com/home', { evil: true }); await wait(3500); await click('[data-do=ch][data-v=launch]');
  assert.ok((await q('.main')).includes('<img src=x onerror=alert(1)>'));
  assert.equal(await n('img[src="x"], .main script'), 0);
  await p.close(); p = main; await p.call('Page.bringToFront');
});
test('each channel gets the right posts', async () => {
  for (const [ch, text] of [['finding', 'How to make a slow test suite'], ['take', 'Unpopular opinion'], ['show', 'tea & toast'], ['hit', 'Lantern 2'], ['other', 'Good morning']]) { await click(`[data-do=ch][data-v=${ch}]`); assert.ok((await q('.main')).includes(text), ch); }
  await click('[data-do=ch][data-v=finding]');
  assert.ok((await q('.main')).includes('June Halloran reposted'));
  assert.ok((await q('.main')).includes('example.com/slow-tests'));
});
test('a person can move a post, add a person, and go to a day', async () => {
  await click('[data-do=ch][data-v=take]');
  const id = await p.run(`${ROOT}.querySelector('.side select').dataset.move`);
  await p.run(`(() => { const s = ${ROOT}.querySelector('.side select'); s.value = 'finding'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`); await wait(150);
  assert.equal(await n(`.main [data-id="${id}"]`), 0);
  await click('[data-do=ch][data-v=finding]'); assert.equal(await n(`.main [data-id="${id}"]`), 1);
  await click(`.main [data-id="${id}"]`); await click('[data-do=my]');
  assert.equal(await n('.folk .item'), 1);
  await click('[data-do=ch][data-v=launch]'); await click('[data-do=menu]'); await click('.pop [data-do=goto][data-v="1"]');
  assert.equal(await n('.pop'), 0);
  await click('[data-do=ch][data-v=today]'); assert.ok((await q('.main')).includes('Most viewed')); await shot('today');
});
test('the page behind stays still, and moves again in normal X', async () => {
  const wheel = async (x, y) => { for (let i = 0; i < 3; i++) await p.call('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: 120 }); await wait(700); return p.run('scrollY'); };
  assert.equal(await wheel(215, 300), 0); assert.equal(await wheel(640, 400), 0);
  await click('[data-do=on][data-v="0"]'); assert.ok((await wheel(640, 400)) > 0);
  await p.run('scrollTo(0, 0)'); await click('[data-do=on][data-v="1"]');
});
test('the view switch stays in the left column', async () => assert.ok(await p.run(`${ROOT}.querySelector('.switch').getBoundingClientRect().right <= document.querySelector('main').getBoundingClientRect().left`)));
test('all five views can be chosen', async () => {
  await click('[data-do=views]'); await shot('menu'); await click('[data-do=views]');
  await view(2); assert.ok((await n('.post')) > 5); await shot('tabs');
  await click('[data-do=ch][data-v=launch]'); await click('[data-do=day][data-v="1"]'); assert.ok((await q('.main')).includes('Lantern for the web'));
  await view(3); assert.equal(await n('.col'), 7); await shot('columns');
  await view(4); assert.ok((await q('.dayp')).includes('The end.')); await shot('day');
  await click('[data-do=day][data-v="1"]'); assert.equal(await q('.dayp h2'), 'Yesterday');
  await view(5); const strip = "document.querySelector('x-strip').shadowRoot"; await shot('stories');
  await click('[data-do=story][data-v=launch]', strip); assert.equal(await n('.story'), 1); await shot('story');
  await click('[data-do=next]'); assert.match(await q('.story header'), /2 of/);
  await click('[data-do=close]'); assert.equal(await n('.story'), 0);
});
test('new posts wait for a click when a person reads', async () => {
  await view(1); await click('[data-do=ch][data-v=launch]'); await p.run(`${ROOT}.querySelector('.main').scrollTop = 200`); await wait(5000); await p.run('addPost()'); await wait(2600);
  assert.equal(await q('.fresh'), 'Show 1 new post'); assert.ok(!(await q('.main')).includes('came later'));
  await click('.fresh'); assert.ok((await q('.main')).includes('came later'));
});
test('other pages of X stay normal', async () => {
  await p.run("history.pushState(0, '', '/explore')"); await wait(800); assert.equal(await p.run(`${ROOT}.querySelector('.view').children.length`), 0);
  await p.run("history.pushState(0, '', '/home')"); await wait(800); assert.equal(await n('.main'), 1);
});
test('the view, the people and the moved post stay after a reload', async () => {
  await view(4); await wait(1800); await p.run('location.reload()'); await wait(3500);
  assert.equal(await n('.dayp'), 1); await view(1); assert.equal(await n('.folk .item'), 1);
  await click('[data-do=ch][data-v=finding]'); assert.ok((await q('.main')).includes('delete one feature'));
});
test('the toolbar popup changes the open page', async () => {
  const x = await b.page(`chrome-extension://${b.extension}/popup.html`, { w: 320, h: 560 }); await wait(500);
  assert.equal(await x.run("document.querySelectorAll('[name=view]').length"), 6);
  assert.match(await x.run("document.querySelector('#count').innerText"), /^\d+ posts? saved/);
  await x.run("document.querySelector('#name').value = 'https://x.com/TobyLind'; document.querySelector('form button').click()"); await wait(500);
  assert.equal(await n('.folk .item'), 2); assert.ok((await q('.folk')).includes('Toby Lind'));
  if (SHOTS) await x.shot(`${SHOTS}/popup.png`);
  await x.run("document.querySelector('[name=view][value=\"3\"]').click()"); await wait(500); assert.equal(await n('.col'), 7);
  await x.run("document.querySelector('#forget').click(); document.querySelector('#forget').click()"); await wait(600);
  assert.match(await x.run("document.querySelector('#count').innerText"), /^0 posts/); assert.ok((await q('.cols')).includes('No posts yet'));
  assert.deepEqual(x.errors, []); await x.close();
});
test('no error on the page', () => assert.deepEqual(p.errors, []));
