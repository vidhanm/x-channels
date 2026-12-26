// Pictures for the stores: 1280 x 800, and the tile 440 x 280. Usage: node test/store-pictures.mjs
import { browser } from './browser.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out = resolve(import.meta.dirname, '../store'), wait = (ms) => new Promise((g) => setTimeout(g, ms)); mkdirSync(out, { recursive: true });
const b = await browser({ width: 1280, height: 800 }), p = await b.page('https://x.com/home'); await wait(3500);
const ROOT = "document.querySelector('x-channels').shadowRoot", click = async (s) => { await p.run(`${ROOT}.querySelector(${JSON.stringify(s)}).click()`); await wait(300); };
const shot = async (n) => { await wait(500); await p.shot(`${out}/${n}.png`); execFileSync('sips', ['-z', '800', '1280', `${out}/${n}.png`], { stdio: 'ignore' }); };
await click('[data-do=ch][data-v=launch]'); await shot('1-channels');
for (const [v, name] of [[2, '2-tabs'], [3, '3-columns'], [4, '4-day-page'], [5, '5-stories']]) { await click('[data-do=views]'); await click(`[data-do=ver][data-v="${v}"]`); await shot(name); }
const icon = readFileSync(resolve(import.meta.dirname, '../extension/icons/128.png')).toString('base64');
await p.run(`document.open();document.write('<style>body{margin:0;width:440px;height:280px;display:grid;place-content:center;justify-items:center;gap:16px;background:#fff;color:#0f1419;font:600 30px/1 system-ui}img{width:96px}</style><img src="data:image/png;base64,${icon}">Channels for X');document.close()`);
await p.call('Emulation.setDeviceMetricsOverride', { width: 440, height: 280, deviceScaleFactor: 2, mobile: false }); await wait(400); await p.shot(`${out}/tile-440x280.png`); execFileSync('sips', ['-z', '280', '440', `${out}/tile-440x280.png`], { stdio: 'ignore' });
await b.close();
