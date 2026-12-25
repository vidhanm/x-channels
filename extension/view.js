// Draws the five views over the home page of X. It only changes what this browser shows.
(() => {
  'use strict';
  const { sort, HIT } = globalThis.xChannelsSort, CSS = globalThis.xChannelsStyle;
  document.querySelectorAll('x-channels, x-strip, #x-channels-lock').forEach((e) => e.remove());

  const HOUR = 3600, DAY = 24 * HOUR, KEEP_DAYS = 30, KEEP_POSTS = 4000;
  const now = () => Math.floor(Date.now() / 1000);
  // v: the view, line: the end of the last visit, read: when each channel was opened, my: my people, moved: posts that the person put in a different channel
  const S = { v: 1, on: true, ch: 'today', open: null, day: 0, time: 2, menu: false, views: false, story: null, all: new Set(), seen: new Set(), read: {}, line: 0, my: [], moved: {} };

  const VIEWS = [
    ['Channels', 'menu', 'A list of channels at the left, as in Slack'],
    ['Tabs', 'tabs', 'X as you know it, with a tab for each channel'],
    ['Columns', 'cols', 'All channels next to each other'],
    ['Day page', 'today', 'One page for each day, with an end'],
    ['Stories', 'story', 'Normal X, with a row of circles on top'],
  ];
  const CHANNELS = [['today', 'Today'], ['launch', 'Launches'], ['finding', 'Findings'], ['take', 'Takes'], ['hit', 'Hits'], ['show', 'Show-offs'], ['other', 'The rest']];
  const NAME = Object.fromEntries(CHANNELS), TYPES = ['launch', 'finding', 'take', 'show', 'other'];

  // ---------- data
  const posts = new Map();
  let list = [], byId = posts, lastDay = 0, days_ = new Map();
  // A day starts at 5 in the morning, so a late evening is still today.
  const startOf = (t) => { const d = new Date((t - 5 * HOUR) * 1e3); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 1e3; };
  const dayOf = (p) => { let k = days_.get(p.id); if (k === undefined) days_.set(p.id, k = Math.max(0, Math.round((startOf(now()) - startOf(p.at)) / DAY))); return k; };
  function index() {
    days_ = new Map();
    for (const p of posts.values()) p.t = S.moved[p.id] ?? sort(p);
    list = [...posts.values()].sort((a, b) => b.at - a.at);
    lastDay = Math.min(KEEP_DAYS, Math.max(0, ...list.map(dayOf)));
  }
  // X names ignore capital letters.
  const same = (a, b) => a.toLowerCase() === b.toLowerCase(), mine = (h) => S.my.some((x) => same(x, h));
  const by = (h) => list.filter((p) => same(p.h, h));
  const of = (ch) => (ch === 'today' ? list.filter((p) => !p.reply) : ch === 'people' ? list.filter((p) => mine(p.h)) : ch.startsWith('@') ? by(ch.slice(1)) : ch === 'hit' ? list.filter((p) => p.vw >= HIT) : list.filter((p) => p.t === ch));
  const best = (ps) => [...ps].sort((a, b) => b.vw - a.vw);
  const onDay = (ch, k) => best(of(ch).filter((p) => dayOf(p) === k));
  const isNew = (p) => p.at > S.line;
  const news = (ch) => (ch === 'today' || !S.line ? 0 : of(ch).filter((p) => isNew(p) && p.s > (S.read[ch] ?? 0)).length);
  const face = (h) => by(h)[0] ?? { h, n: h };

  // Everything from the page is checked here, before it goes into the view.
  const URL_OK = /^https:\/\/(pbs|video)\.twimg\.com\/[\w\-./?=&%:~]+$/;
  const count = (n) => (Number.isFinite(+n) && +n > 0 ? Math.floor(+n) : 0);
  function check(p) {
    if (!/^\d{1,25}$/.test(p?.id) || !/^\w{1,20}$/.test(p.h) || !Number.isFinite(p.at) || typeof p.text !== 'string') return;
    const out = { id: p.id, h: p.h, n: String(p.n ?? p.h).slice(0, 80), at: p.at, text: p.text.slice(0, 3000), re: count(p.re), rt: count(p.rt), li: count(p.li), vw: count(p.vw) };
    for (const k of ['a', 'img', 'mp4']) if (URL_OK.test(p[k] ?? '')) out[k] = p[k];
    if (['blue', 'gold', 'grey'].includes(p.b)) out.b = p.b;
    if (p.by) out.by = String(p.by).slice(0, 80);
    if (p.reply) out.reply = 1;
    if (count(p.sec)) out.sec = count(p.sec);
    if (p.ar > 0) out.ar = +p.ar;
    if (p.q && /^\w{1,20}$/.test(p.q.h)) out.q = { n: String(p.q.n).slice(0, 80), h: p.q.h, text: String(p.q.text).slice(0, 300) };
    return out;
  }

  // ---------- text
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const cut = (n) => Math.trunc(n * 10) / 10;
  const num = (n) => (!n ? '' : n < 1e3 ? `${n}` : n < 1e4 ? `${cut(n / 1e3)}K` : n < 1e6 ? `${Math.trunc(n / 1e3)}K` : n < 1e7 ? `${cut(n / 1e6)}M` : `${Math.trunc(n / 1e6)}M`);
  const ago = (t) => { const s = now() - t; return s < HOUR ? `${Math.max(1, Math.floor(s / 60))}m` : s < DAY ? `${Math.floor(s / HOUR)}h` : new Date(t * 1e3).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
  const dayName = (k, short) => (k === 0 ? 'Today' : k === 1 ? 'Yesterday' : new Date((startOf(now()) - k * DAY) * 1e3).toLocaleDateString('en-GB', { timeZone: 'UTC', ...(short ? { weekday: 'short', day: 'numeric' } : { weekday: 'long', day: 'numeric', month: 'long' }) }));
  const clock = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  const flat = (p) => p.text.replace(/\s+/g, ' ').trim() || (p.mp4 ? 'A video' : p.img ? 'A picture' : 'A post');
  const short = (p, n = 30) => { const w = flat(p).split(' '); return w.length > n ? `${w.slice(0, n).join(' ')}…` : w.join(' '); };
  const many = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`;

  // ---------- icons: the icons of the page when it has them, else simple lines
  const line = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const fromPage = (id, d) => { const s = document.getElementById(id); return s ? `<svg viewBox="${s.getAttribute('viewBox') ?? '0 0 24 24'}" fill="currentColor">${s.innerHTML}</svg>` : line(d); };
  const I = {
    today: line('<path d="M4 4.500h12.500v15H6a2 2 0 0 1-2-2v-13ZM16.500 9H20v8.500a2 2 0 0 1-2 2h-1.500M7.500 8.500H13M7.500 12H13M7.500 15.500h3"/>'),
    launch: line('<path d="M12 2.800c3.300 2.300 4.800 5.400 4.800 8.900L15 15.800H9l-1.800-4.100c0-3.500 1.500-6.600 4.800-8.900Z"/><circle cx="12" cy="9.800" r="1.500"/><path d="m7.300 12.200-2.800 2.700v3.300l4.200-2.200M16.700 12.200l2.800 2.700v3.300l-4.200-2.200M12 18.500v2.700"/>'),
    finding: line('<path d="M9 17.800h6M10.200 21h3.600M8.700 14.700a6.200 6.200 0 1 1 6.600 0c-.6.500-.8 1.300-.8 3.100h-5c0-1.800-.2-2.600-.8-3.100Z"/>'),
    take: line('<path d="M3.200 4.200h11.600v8.300H8.700l-3 2.700v-2.700H3.200V4.200Z"/><path d="M17.800 8.700h3v8.200h-2.300v2.700l-3-2.700h-5.200v-1.400"/>'),
    hit: line('<path d="m3 17.500 6-6 3.500 3.500L21 6.500"/><path d="M15.500 6.500H21V12"/>'),
    show: line('<path d="M7.500 3.800h9v6.400a4.500 4.500 0 0 1-9 0V3.800Z"/><path d="M7.500 5.800H4v1.400a3.500 3.500 0 0 0 3.500 3.500M16.500 5.800H20v1.400a3.500 3.500 0 0 1-3.500 3.500M12 14.700v3M8.500 20.500h7M9.500 20.500c0-1.700 1-2.800 2.500-2.800s2.500 1.100 2.500 2.800"/>'),
    people: line('<circle cx="9" cy="8" r="3.600"/><path d="M2.800 19.700c.5-3.500 2.900-5.600 6.200-5.600s5.700 2.100 6.200 5.600M15.600 4.700a3.600 3.600 0 0 1 0 6.600M17.800 14.500c1.900.8 3.100 2.600 3.400 5.200"/>'),
    other: line('<path d="M4 13.500h4.500l1.500 2.500h4l1.500-2.500H20M4 13.500 6.500 5h11L20 13.500V19H4v-5.500Z"/>'),
    cols: line('<path d="M4 4.500h4.500v15H4zM9.800 4.500h4.500v15H9.800zM15.500 4.500H20v15h-4.500z"/>'),
    tabs: line('<path d="M3.500 5h17v14.500h-17zM3.500 9.500h17M9.500 5v4.500M15 5v4.500"/>'),
    story: line('<circle cx="12" cy="12" r="8.500"/><path d="M10.200 8.800v6.400l5-3.200-5-3.200Z"/>'),
    check: line('<path d="m5 12.500 4.500 4.500L19 7.500"/>'),
    menu: line('<path d="M4 6.500h3M10 6.500h10M4 12h3M10 12h10M4 17.500h3M10 17.500h10"/>'),
    home: line('<path d="M4 10.200 12 3.500l8 6.700V20.500h-5.500V15h-5v5.500H4V10.200Z"/>'),
    cal: line('<path d="M4 6h16v14H4zM4 10.500h16M8.500 3.500V7M15.500 3.500V7"/>'),
    down: line('<path d="m6 9.500 6 6 6-6"/>'), left: line('<path d="m14.500 5.500-6.500 6.500 6.500 6.500"/>'), right: line('<path d="m9.500 5.500 6.500 6.500-6.500 6.500"/>'), close: line('<path d="m6 6 12 12M18 6 6 18"/>'),
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5.200v13.600a.8.800 0 0 0 1.200.700l11-6.800a.8.800 0 0 0 0-1.400l-11-6.800a.8.800 0 0 0-1.200.700Z"/></svg>',
    get reply() { return fromPage('icon-reply', '<path d="M4 12a7 7 0 0 1 7-7h2a7 7 0 0 1 3.500 13L11 21v-2.500A7 7 0 0 1 4 12Z"/>'); },
    get repost() { return fromPage('icon-repost', '<path d="m3.500 8.500 3.500-3.500 3.500 3.500M7 5.500V15a3 3 0 0 0 3 3h3M20.500 15.500 17 19l-3.500-3.500M17 18.500V9a3 3 0 0 0-3-3h-3"/>'); },
    get heart() { return fromPage('icon-heart', '<path d="M12 20.300C5.800 16.700 3.200 13 3.200 9.600A4.700 4.700 0 0 1 12 7.200a4.700 4.700 0 0 1 8.800 2.400c0 3.400-2.600 7.100-8.800 10.700Z"/>'); },
    get views() { return fromPage('icon-bar-chart', '<path d="M5 20.500v-9M9.700 20.500v-17M14.300 20.500v-7M19 20.500V8.500"/>'); },
  };
  const badge = (p) => (p.b ? `<svg class="badge ${p.b}" viewBox="0 0 24 24"><path d="M12 1.800c1.400 0 2.600.9 3.300 2.200 1.500-.4 3-.2 3.900.8 1 1 1.200 2.500.8 3.900 1.300.7 2.200 1.900 2.200 3.300s-.9 2.600-2.200 3.300c.4 1.500.2 3-.8 3.900-1 1-2.500 1.200-3.900.8-.7 1.300-1.900 2.200-3.300 2.200s-2.600-.9-3.300-2.200c-1.500.4-3 .2-3.900-.8-1-1-1.200-2.500-.8-3.900C2.700 14.600 1.800 13.400 1.800 12s.9-2.600 2.200-3.300c-.4-1.500-.2-3 .8-3.900 1-1 2.500-1.200 3.900-.8.7-1.300 1.900-2.200 3.300-2.200Z"/><path class="tick" d="m7.800 12.300 2.900 2.900 5.500-6.100"/></svg>` : '');

  // ---------- small parts
  const small = (u, name = 'small') => (/\/media\//.test(u) ? `${u.split('?')[0]}?name=${name}` : u);
  const ava = (p, s = 40) => (p?.a ? `<img class="ava${p.b === 'gold' ? ' sq' : ''}" style="--s:${s}px" src="${esc(p.a)}" alt="" loading="lazy">` : `<i class="ava" style="--s:${s}px">${esc([...(p?.n ?? '?')][0] ?? '?')}</i>`);
  const who = (p) => `${p.by ? `<span class="rt">${esc(p.by)} reposted</span>` : ''}<span class="who"><b>${esc(p.n)}</b>${badge(p)}<span>@${p.h} · ${ago(p.at)}</span></span>`;
  const acts = (p) => `<span class="acts"><span>${I.reply}${num(p.re)}</span><span>${I.repost}${num(p.rt)}</span><span>${I.heart}${num(p.li)}</span><span>${I.views}${num(p.vw)}</span></span>`;
  const pic = (p, cls = '', size) => (p.img ? `<span class="pic ${cls}"><img src="${esc(small(p.img, size))}" alt="" loading="lazy">${p.sec ? `<i>${clock(p.sec)}</i>` : ''}</span>` : '');
  const ratio = (p) => Math.min(2.4, Math.max(1, p.ar ?? 1.78));
  const film = (p) => (p.mp4 ? `<video src="${esc(p.mp4)}" poster="${esc(small(p.img ?? ''))}" muted loop autoplay playsinline></video>` : p.img ? `<img src="${esc(small(p.img))}" alt="">` : '');
  const quote = (p) => (p.q ? `<span class="quote"><b>${esc(p.q.n)}</b> <span>@${p.q.h}</span><br>${esc(p.q.text)}</span>` : '');
  const about = (p) => (p.q ? `<span class="about"><b>${esc(p.q.n)}</b> ${esc(p.q.text.replace(/\s+/g, ' '))}</span>` : '');
  const link = (p) => `https://x.com/${p.h}/status/${p.id}`;
  const views = (p) => (p.vw ? `${num(p.vw)} views` : '');
  const dot = (...parts) => parts.filter(Boolean).join(' · ');
  const pill = (n) => (n ? `<i class="n">${n > 99 ? '99+' : n}</i>` : '');
  const seg = (items, on, act) => `<span class="seg">${items.map(([v, t]) => `<button data-do="${act}" data-v="${v}" aria-pressed="${v === on}">${t}</button>`).join('')}</span>`;
  const go = (p) => `data-do="open" data-id="${p.id}" aria-current="${S.open === p.id}"`;
  const away = (p) => `href="${link(p)}" target="_blank" rel="noopener"`;

  const row = (p) => `<button class="row" ${go(p)}>${ava(p)}<span class="body">${who(p)}<span class="txt">${esc(flat(p))}</span>${about(p)}${acts(p)}</span>${pic(p, 'thumb', '360x360')}</button>`;
  const post = (p) => `<article class="post" tabindex="0" ${go(p)}>${ava(p)}<div class="body">${who(p)}<div class="txt">${esc(p.text)}</div>${p.img ? `<div class="media">${p.mp4 ? `<video style="aspect-ratio:${ratio(p)}" src="${esc(p.mp4)}" poster="${esc(small(p.img))}" muted loop playsinline preload="none"></video>` : `<img style="aspect-ratio:${ratio(p)}" src="${esc(small(p.img))}" alt="" loading="lazy">`}</div>` : ''}${quote(p)}${acts(p)}</div></article>`;
  const narrow = (p) => `<a class="narrow" ${away(p)}><span class="top">${ava(p, 32)}<span><b>${esc(p.n)}</b>${badge(p)}<br><span>${dot(ago(p.at), views(p))}</span></span></span><span class="txt">${esc(flat(p))}</span>${about(p)}${pic(p, '', '360x360')}</a>`;
  const hit = (p) => `<button class="row hit" ${go(p)}><span class="big">${num(p.vw) || '–'}<small>views</small></span><span class="body"><span class="txt">${esc(short(p))}</span><span class="by">${ava(p, 20)}${esc(p.n)} · ${ago(p.at)}</span></span></button>`;
  const fact = (p) => `<button class="fact" ${go(p)}>${ava(p, 24)}<span><b>${esc(p.n)}</b> ${esc(short(p))}</span></button>`;
  const factA = (p) => `<a class="fact" ${away(p)}>${ava(p, 24)}<span><b>${esc(p.n)}</b> ${esc(short(p))}</span></a>`;
  const oneLine = (p) => `<button class="one" ${go(p)}>${pic({ ...p, sec: 0 }, 'tiny', '360x360') || `<span class="pic tiny">${ava(p, 24)}</span>`}<span><b>${esc(p.n)}</b><small>${esc(short(p))}</small></span><em>${num(p.vw)}</em></button>`;

  const none = (ch) => `<div class="empty">${ch === 'people' ? '<b>No people yet</b>Open a post in the Channels view and click “Add to my people”. You can also type names in the toolbar button of this extension.' : `<b>${list.length ? 'Nothing here yet' : 'No posts yet'}</b>The channels fill with the posts that X loads for you. Scroll normal X for a minute to add more.<br><button class="btn" data-do="on" data-v="0">Open normal X</button>`}</div>`;
  const tail = '<p class="start">Scroll normal X to add more posts.</p>';

  // A list with its past: one part for each day.
  function days(ps, draw, { stop = true } = {}) {
    if (!ps.length) return '';
    const m = new Map();
    for (const p of ps) { const k = dayOf(p); if (!m.has(k)) m.set(k, []); m.get(k).push(p); }
    let line = stop && S.line && ps.some(isNew);
    return [...m].sort((a, b) => a[0] - b[0]).map(([k, all]) => {
      const shown = S.all.has(k) ? all : all.slice(0, 30), rest = all.length - shown.length;
      const out = shown.map((p) => { const here = line && !isNew(p); if (here) line = false; return (here ? '<div class="stop"><span>You stopped here</span></div>' : '') + draw(p); });
      return `<section class="day" data-k="${k}"><h3>${dayName(k)}<span>${all.length}</span></h3>${out.join('')}${rest > 0 ? `<button class="more" data-do="more" data-v="${k}">Show ${rest} more</button>` : ''}</section>`;
    }).join('');
  }
  const channel = (ch) => (ch === 'today' ? today() : of(ch).length ? (ch === 'hit' ? days(best(of(ch)), hit, { stop: false }) : days(of(ch), row)) + tail : none(ch));

  // The posts of one day that a person can read in the given minutes, at 230 words a minute. The best posts of each channel come first.
  function pack(k, minutes) {
    const out = { top: onDay('today', k).slice(0, 3) }, used = new Set(out.top.map((p) => p.id));
    const cost = (p) => short(p).split(' ').length + 3;
    let left = minutes * 230 - out.top.reduce((n, p) => n + cost(p), 0);
    const queues = ['people', 'launch', 'finding', 'take', 'show', 'other'].map((ch) => [ch, onDay(ch, k).filter((p) => !p.reply)]);
    for (const [ch] of queues) out[ch] = [];
    for (let more = true; more && left > 0;) {
      more = false;
      for (const [ch, q] of queues) {
        const p = q.find((x) => !used.has(x.id));
        if (!p || left <= 0) continue;
        used.add(p.id); out[ch].push(p); left -= cost(p); more = true;
      }
    }
    return out;
  }
  const minutes = () => seg([[1, '1 min'], [2, '2 min'], [5, '5 min']], S.time, 'time');
  function today() {
    if (!onDay('today', 0).length) return none();
    const d = pack(0, S.time), block = (ch, name, ps, draw) => (ps.length ? `<section class="block"><h4>${ch ? `<button data-do="ch" data-v="${ch}">${name}${I.right}</button>` : name}</h4>${ps.map(draw).join('')}</section>` : '');
    return `<div class="page">${block('', 'Most viewed', d.top, hit)}${block('', 'My people', d.people, fact)}${block('launch', 'Launches', d.launch, oneLine)}${block('finding', 'Findings', d.finding, fact)}${block('take', 'Takes', d.take, fact)}${block('show', 'Show-offs', d.show, fact)}${block('other', 'The rest', d.other, fact)}<p class="end">The end.</p></div>`;
  }

  // The open post, with older posts of the same person.
  function detail(p) {
    if (!p) return '';
    const d = new Date(p.at * 1e3), past = by(p.h).filter((q) => q !== p && (p.t !== 'launch' || q.t === 'launch'));
    return `<div class="card">${p.img ? `<div class="media">${film(p)}</div>` : ''}<div class="in">
      <div class="by2">${ava(p)}<span><b>${esc(p.n)}</b>${badge(p)}<br><span>@${p.h}</span></span><a class="btn" ${away(p)}>Open on X</a></div>
      <p class="lead">${esc(p.text)}</p>${quote(p)}
      <p class="when">${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} · ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}${p.vw ? ` · <b>${num(p.vw)}</b> Views` : ''}</p>
      ${acts(p)}
      <div class="own"><button data-do="my" data-v="${p.h}">${mine(p.h) ? 'Remove from my people' : 'Add to my people'}</button><label>Channel <select data-move="${p.id}">${TYPES.map((t) => `<option value="${t}" ${p.t === t ? 'selected' : ''}>${NAME[t]}</option>`).join('')}</select></label></div></div></div>
      ${past.length ? `<div class="card"><h2>${p.t === 'launch' ? 'Past launches' : 'More'} from ${esc(p.n)}</h2>${past.slice(0, 6).map((q) => `<button class="past" ${go(q)}><b>${esc(short(q, 20))}</b><small>${dot(ago(q.at), views(q))}</small></button>`).join('')}</div>` : ''}`;
  }

  // ---------- the five views
  const jump = () => `<span class="jump"><button data-do="menu" aria-expanded="${S.menu}">${I.cal}Go to a day${I.down}</button>${S.menu ? `<span class="pop">${Array.from({ length: lastDay + 1 }, (_, k) => [k, of(S.ch).filter((p) => dayOf(p) === k).length]).filter(([, n]) => n).map(([k, n]) => `<button data-do="goto" data-v="${k}">${dayName(k)}<span>${n}</span></button>`).join('')}</span>` : ''}</span>`;
  const title = (ch) => (ch.startsWith('@') ? face(ch.slice(1)).n : NAME[ch]);
  const sub = (ch) => (ch === 'today' ? `${many(onDay('today', 0).length, 'post')} came today` : ch.startsWith('@') ? ch : ch === 'hit' ? 'Posts with a million views or more' : many(of(ch).length, 'post'));

  function v1() {
    const item = (ch, icon, name) => `<button class="item" data-do="ch" data-v="${ch}" aria-current="${S.ch === ch}" title="${esc(name)}">${icon}<span>${esc(name)}</span>${pill(news(ch))}</button>`;
    return `<nav class="menu">${CHANNELS.map(([c, n]) => item(c, I[c], n)).join('')}<h6>My people</h6><div class="folk scroll">${S.my.map((h) => item(`@${h}`, ava(face(h), 28), face(h).n)).join('') || '<p class="hint">Open a post and click “Add to my people”.</p>'}</div><button class="postit" data-do="post">Post</button><div class="tools"></div></nav>
      <div class="main scroll" tabindex="-1"><header><div><h2>${esc(title(S.ch))}</h2><p>${esc(sub(S.ch))}</p></div>${S.ch === 'today' ? minutes() : of(S.ch).length ? jump() : ''}</header>${channel(S.ch)}</div>
      ${wide() ? `<aside class="side scroll">${detail(byId.get(S.open))}</aside>` : ''}`;
  }

  function v2() {
    const tab = NAME[S.ch] ? S.ch : 'today', ps = tab === 'today' ? onDay('today', S.day).slice(0, 40) : of(tab).filter((p) => dayOf(p) === S.day), top = onDay('today', 0).slice(0, 6);
    return `<div class="main scroll" tabindex="-1"><header class="tabs">${CHANNELS.map(([c, n]) => `<button data-do="ch" data-v="${c}" aria-current="${tab === c}">${c === 'today' ? 'Best' : n}${pill(news(c))}</button>`).join('')}</header>
      ${lastDay ? `<div class="chips">${Array.from({ length: lastDay + 1 }, (_, k) => `<button data-do="day" data-v="${k}" aria-pressed="${S.day === k}">${dayName(k, true)}</button>`).join('')}</div>` : ''}
      ${ps.length ? ps.map(post).join('') + tail : none(tab)}</div>
      ${wide() ? `<aside class="side low scroll">${top.length ? `<div class="card"><h2>What happened today</h2>${top.map((p) => `<button class="news" ${go(p)}><b>${esc(short(p, 24))}</b><small>${ava(p, 20)}${dot(esc(p.n), ago(p.at), views(p))}</small></button>`).join('')}</div>` : ''}
      ${S.my.length ? `<div class="card"><h2>My people</h2>${S.my.filter((h) => by(h).length).slice(0, 8).map((h) => `<button class="human" style="width:100%" ${go(by(h)[0])}>${ava(face(h))}<span><b>${esc(face(h).n)}</b><small>${esc(short(by(h)[0]))}</small></span></button>`).join('')}</div>` : ''}</aside>` : ''}`;
  }

  function v3() {
    const col = (ch, name) => { const ps = of(ch); return `<section class="col"><header>${I[ch]}<h2>${name}</h2>${pill(S.line ? ps.filter(isNew).length : 0)}</header><div class="scroll" ${ch === 'launch' ? 'tabindex="-1"' : ''}>${ps.length ? days(ch === 'hit' ? best(ps) : ps, ch === 'hit' ? hit : narrow, { stop: ch !== 'hit' }) + tail : none(ch)}</div></section>`; };
    return `<div class="full"><nav class="rail"><span class="logo"></span><button data-do="views" aria-current="true" aria-expanded="${S.views}">${I.cols}Views</button><button data-do="on" data-v="0">${I.home}Normal X</button></nav>
      <div class="cols">${col('launch', 'Launches')}${col('finding', 'Findings')}${col('take', 'Takes')}${col('people', 'My people')}${col('hit', 'Hits')}${col('show', 'Show-offs')}${col('other', 'The rest')}</div></div>`;
  }

  function v4() {
    const k = S.day, all = onDay('launch', k), d = pack(k, S.time), launches = S.all.has(k) ? all : d.launch;
    const block = (name, ps) => (ps.length ? `<div><h4>${name}</h4>${ps.map(factA).join('')}</div>` : '');
    return `<div class="dayp scroll" tabindex="-1"><header><button class="round" data-do="day" data-v="${k + 1}" ${k >= lastDay ? 'disabled' : ''} aria-label="The day before">${I.left}</button><button class="round" data-do="day" data-v="${k - 1}" ${k ? '' : 'disabled'} aria-label="The next day">${I.right}</button><h2>${dayName(k)}</h2>${minutes()}</header>
      ${!d.top.length ? none() : `<div class="inner"><div class="hits">${d.top.map((p) => `<a class="card" ${away(p)}><strong>${num(p.vw) || '–'}<small>views</small></strong><p>${esc(short(p))}</p><span class="by">${ava(p, 20)}${esc(p.n)} · ${ago(p.at)}</span></a>`).join('')}</div>
      ${launches.length ? `<h4>Launches${launches.length < all.length ? ` <span>${launches.length} of ${all.length}</span>` : ''}</h4><div class="grid">${launches.map((p) => `<a ${away(p)} data-film="${p.id}">${pic(p, 'fill', 'small') || `<span class="pic fill none">${ava(p, 56)}</span>`}<b>${esc(p.n)}</b><small>${esc(short(p))}</small></a>`).join('')}</div>${launches.length < all.length ? `<button class="more" data-do="more" data-v="${k}">Show all ${all.length} launches</button>` : ''}` : ''}
      <div class="two">${block('My people', d.people)}${block('Findings', d.finding)}${block('Takes', d.take)}${block('Show-offs', d.show)}${block('The rest', d.other)}</div><p class="end">The end.</p></div>`}</div>`;
  }

  const circles = () => [...['launch', 'finding', 'take', 'hit', 'show'].map((c) => [c, NAME[c]]), ...S.my.slice(0, 12).map((h) => [`@${h}`, face(h).n])].filter(([c]) => reel(c).length);
  // The newest day of a channel that has posts, with films and pictures first.
  const reel = (c) => { const ps = of(c), k = ps.length ? Math.min(...ps.map(dayOf)) : 0; return best(ps.filter((p) => dayOf(p) === k)).sort((a, b) => !!b.mp4 - !!a.mp4 || !!b.img - !!a.img).slice(0, 10); };
  const strip = () => `<div class="strip">${circles().map(([c, n]) => `<button data-do="story" data-v="${c}"><span class="ring ${S.seen.has(c) ? 'seen' : ''}">${c.startsWith('@') ? ava(face(c.slice(1)), 56) : `<span class="disc">${I[c]}</span>`}</span><span class="who">${esc(n)}</span></button>`).join('')}</div>`;
  function story() {
    if (!S.story) return '';
    const { c, i } = S.story, ps = S.story.ps, p = ps[i];
    return `<div class="story"><div class="bars">${ps.map((_, j) => `<i class="${j < i ? 'done' : j === i ? 'now' : ''}"></i>`).join('')}</div>
      <header>${c.startsWith('@') ? ava(face(c.slice(1)), 32) : I[c]}<b>${esc(title(c))}</b><span>${i + 1} of ${ps.length}</span><button class="round" data-do="close" aria-label="Close">${I.close}</button></header>
      <div class="stage">${film(p) || `<p class="huge">${esc(short(p, 45))}</p>`}</div>
      <footer>${ava(p)}<div><b class="name">${esc(p.n)}</b><p>${p.img ? esc(short(p)) : `@${p.h}`}</p></div><span class="count">${I.views}${num(p.vw)}</span><a class="btn" ${away(p)}>Open on X</a></footer>
      <button class="round prev" data-do="prev" aria-label="Back">${I.left}</button><button class="round next" data-do="next" aria-label="Next">${I.right}</button></div>`;
  }

  // ---------- draw
  const host = document.createElement('x-channels'), root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${CSS}</style><div class="x view"></div><div class="x over"></div>`;
  const view = root.querySelector('.view'), over = root.querySelector('.over'), $ = (q) => root.querySelector(q);
  // The feed behind the view must not move, or X loads more posts. X does the same for its own dialogs.
  const lock = Object.assign(document.createElement('style'), { id: 'x-channels-lock', textContent: 'html { overflow: hidden !important; scrollbar-gutter: stable !important; }' });
  document.documentElement.append(host, lock);
  let stripHost, sideWidth = 0;

  const page = () => ({ nav: document.querySelector('nav[aria-label="Primary"]'), main: document.querySelector('main'), aside: document.querySelector('aside') });
  // On a very narrow page X moves its menu to the bottom. Then normal X stays.
  const ready = () => location.pathname === '/home' && !!page().main && (page().nav?.getBoundingClientRect().height ?? 0) > 200;
  const wide = () => sideWidth > 290;
  const light = () => { const c = [document.body, document.documentElement].map((e) => /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/.exec(getComputedStyle(e).backgroundColor)).find((m) => m && m[4] !== '0'); return !!c && +c[1] + +c[2] + +c[3] > 380; };

  // The view takes its places and its theme from the real page.
  function measure() {
    if (!ready()) return 'away';
    const { nav, main, aside } = page(), n = nav.getBoundingClientRect(), m = main.getBoundingClientRect(), a = aside?.getBoundingClientRect(), end = document.documentElement.clientWidth;
    const w = { l: n.left, lw: Math.min(n.width, m.left - n.left), m: m.left, mw: m.width, a: a?.width ? a.left : m.right, aw: (a?.width ? a.right : end) - m.right };
    for (const [k, v] of Object.entries(w)) host.style.setProperty(`--${k}`, `${v}px`);
    sideWidth = end - w.a;
    view.classList.toggle('slim', w.lw < 200);
    for (const h of [host, stripHost]) h?.toggleAttribute('light', light());
    return [...Object.values(w).map(Math.round), sideWidth > 290, light()].join();
  }

  const drawStory = () => { const on = S.on && ready(); over.innerHTML = on ? story() : ''; lock.disabled = !(on && (S.v < 5 || S.story)); };
  const switcher = () => `${S.on && S.v === 3 ? '' : `<div class="switch"><span class="seg"><button data-do="${S.on ? 'views' : 'on'}" data-v="1" aria-pressed="${S.on}" aria-expanded="${S.views}">${VIEWS[S.v - 1][0]}${S.on ? I.down : ''}</button><button data-do="on" data-v="0" aria-pressed="${!S.on}">Normal X</button></span></div>`}
    ${S.on && S.views ? `<div class="views ${S.v === 3 ? 'rails' : ''}" role="menu">${VIEWS.map(([n, icon, why], i) => `<button role="menuitemradio" data-do="ver" data-v="${i + 1}" aria-checked="${S.v === i + 1}">${I[icon]}<span><b>${n}</b><small>${why}</small></span>${S.v === i + 1 ? I.check : ''}</button>`).join('')}</div>` : ''}`;

  function draw() {
    const key = [S.v, S.on, S.ch, S.day].join(), tops = draw.key === key ? [...root.querySelectorAll('.view .scroll')].map((e) => e.scrollTop) : [], home = ready();
    draw.key = key;
    if (S.v === 1 && S.on && S.ch !== 'today') S.read[S.ch] = now();
    if (S.v === 1 && !byId.has(S.open)) S.open = (S.ch === 'today' ? onDay('today', 0) : of(S.ch))[0]?.id ?? null;
    view.innerHTML = home ? (S.on ? [v1, v2, v3, v4, () => ''][S.v - 1]() : '') + switcher() + (S.on && S.v < 5 && pending.length ? `<button class="fresh" data-do="fresh">Show ${many(pending.length, 'new post')}</button>` : '') : '';
    root.querySelectorAll('.view .scroll').forEach((e, i) => { if (tops[i]) e.scrollTop = tops[i]; });
    drawStory();

    // the logo and the menu icons are copies of the ones on the page
    const { nav, main } = page(), logo = document.querySelector('a[aria-label="X"] svg'), tools = $('.tools');
    if (logo) $('.logo')?.append(clean(logo));
    if (tools && nav) for (const a of nav.querySelectorAll('a')) {
      const name = a.getAttribute('aria-label') ?? a.textContent.trim(), path = a.getAttribute('href') ?? '';
      if (tools.children.length > 5 || path === '/home' || !a.querySelector('svg')) continue;
      const b = document.createElement('button');
      b.title = name; b.setAttribute('aria-label', name); b.append(clean(a.querySelector('svg'))); b.onclick = () => a.click();
      tools.append(b);
    }

    // the Stories view adds one row to the normal feed
    const header = main?.querySelector('header');
    if (home && S.on && S.v === 5 && header && circles().length) {
      if (!stripHost?.isConnected) { stripHost = document.createElement('x-strip'); stripHost.attachShadow({ mode: 'open' }).addEventListener('click', act); header.after(stripHost); }
      stripHost.toggleAttribute('light', light());
      stripHost.shadowRoot.innerHTML = `<style>${CSS}</style>${strip()}`;
    } else stripHost?.remove();
    eye.disconnect(); root.querySelectorAll('.post video').forEach((v) => eye.observe(v));
  }
  const clean = (svg) => { const c = svg.cloneNode(true), use = c.querySelector('use'), href = use?.getAttribute('href') ?? '', s = /^#[\w-]+$/.test(href) && document.querySelector(href); if (s) { c.innerHTML = s.innerHTML; c.setAttribute('viewBox', s.getAttribute('viewBox') ?? '0 0 24 24'); } c.removeAttribute('class'); c.removeAttribute('style'); c.setAttribute('fill', c.getAttribute('fill') ?? 'currentColor'); return c; };

  // Videos in posts play only when they are on the screen.
  const eye = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => (isIntersecting ? v.play().catch(() => {}) : v.pause())), { threshold: 0.6 });

  // An open post changes only the right column, so the list does not flicker.
  function open(id) {
    const p = byId.get(id), side = $('.side');
    if (!p) return;
    if (S.v !== 1 || !side) return void window.open(link(p), '_blank', 'noopener');
    S.open = id; S.menu = false;
    $('.pop')?.remove(); $('[data-do=menu]')?.setAttribute('aria-expanded', 'false');
    root.querySelectorAll('.main [data-do=open]').forEach((r) => r.setAttribute('aria-current', r.dataset.id === id));
    side.innerHTML = detail(p); side.scrollTop = 0;
  }
  function move(d) {
    const rows = [...root.querySelectorAll('.main [data-do=open]')], i = rows.findIndex((r) => r.dataset.id === S.open), r = rows[Math.min(rows.length - 1, Math.max(0, i + d))];
    if (r) { open(r.dataset.id); r.scrollIntoView({ block: 'nearest' }); }
  }
  const play = (c) => { const ps = reel(c); return ps.length ? { c, ps, i: 0 } : null; };
  function step(d) {
    const { c, ps, i } = S.story, all = circles(), at = all.findIndex((s) => s[0] === c), other = all[at + d];
    if (i + d >= 0 && i + d < ps.length) S.story = { c, ps, i: i + d };
    else if (d < 0 && !other) S.story = { c, ps, i: 0 };
    else { S.seen.add(c); S.story = other ? play(other[0]) : null; draw(); return; }
    drawStory();
  }

  // ---------- what the person does
  function act(e) {
    const b = e.target.closest('[data-do]'), hadMenu = S.menu, hadViews = S.views;
    if (e.target.closest('select, option, label')) return;
    if (!b) { if (hadMenu || hadViews) { S.menu = S.views = false; draw(); } return; }
    const { do: what, v, id } = b.dataset;
    S.menu = what === 'menu' && !hadMenu; S.views = what === 'views' && !hadViews;
    if (what === 'open') { open(id); if (hadViews) draw(); return; }
    if (what === 'next') return step(1);
    if (what === 'prev') return step(-1);
    if (what === 'post') return void document.querySelector('a[href="/compose/post"]')?.click();
    if (what === 'ver') { Object.assign(S, { v: +v, on: true, day: 0, story: null, open: null, ch: 'today' }); S.all.clear(); }
    if (what === 'on') Object.assign(S, { on: v === '1', story: null });
    if (what === 'ch') { Object.assign(S, { ch: v, open: null, day: 0 }); S.all.clear(); }
    if (what === 'more') S.all.add(+v);
    if (what === 'time') S.time = +v;
    if (what === 'day') S.day = Math.min(lastDay, Math.max(0, +v));
    if (what === 'story') S.story = play(v);
    if (what === 'close') { S.seen.add(S.story.c); S.story = null; }
    if (what === 'my') { S.my = mine(v) ? S.my.filter((h) => !same(h, v)) : [...S.my, v]; store.set({ my: S.my }); }
    if (what === 'fresh') { take(); draw.key = ''; }
    draw();
    if (what === 'ver' || what === 'on') store.set({ view: { v: S.v, on: S.on } });
    if (what === 'goto') { const day = $(`.day[data-k="${+v}"]`); if (day) { $('.main').scrollTop = day.offsetTop - 57; open(day.querySelector('[data-id]').dataset.id); } }
    if (S.on && S.v < 5 && !S.views) $('.main, .dayp, .col .scroll')?.focus({ preventScroll: true });
  }
  root.addEventListener('click', act);
  root.addEventListener('change', (e) => { const id = e.target.dataset?.move; if (!id) return; S.moved[id] = e.target.value; store.set({ moved: S.moved }); index(); draw(); });
  root.addEventListener('animationend', (e) => e.animationName === 'run' && S.story && step(1));
  // A launch film on the day page plays when the mouse is on it.
  root.addEventListener('mouseover', (e) => { const a = e.target.closest?.('[data-film]'), p = a && byId.get(a.dataset.film); if (!p?.mp4 || a.querySelector('video')) return; a.querySelector('.pic').insertAdjacentHTML('beforeend', `<video src="${esc(p.mp4)}" muted loop autoplay playsinline></video>`); a.onmouseleave = () => { a.querySelector('video')?.remove(); a.onmouseleave = null; }; });
  addEventListener('keydown', (e) => {
    const at = e.composedPath()[0];
    if (!S.on || !ready() || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName) || at.isContentEditable) return;
    const k = e.key;
    if (S.story && k === 'ArrowRight') step(1);
    else if (S.story && k === 'ArrowLeft') step(-1);
    else if (k === 'Escape' && (S.story || S.views || S.menu)) { S.story = null; S.views = S.menu = false; draw(); }
    else if (S.v === 1 && (k === 'j' || k === 'k')) move(k === 'j' ? 1 : -1);
    else if (k === 'Enter' && at.classList?.contains('post')) open(at.dataset.id);
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  // ---------- storage: only in this browser. Every tab of X shares it, so read before each write.
  // After an update of the extension, the old code in an open tab loses its storage. It then works until the next reload.
  const store = {
    get: async (keys) => { try { return await chrome.storage.local.get(keys); } catch { return {}; } },
    set: async (o) => { try { await chrome.storage.local.set(o); } catch (e) { console.debug('Channels for X: cannot save', e); } },
  };
  let pending = [], timer, forgotten = 0;
  const start = Date.now();
  // Puts the waiting posts into the view.
  function take() { for (const p of pending) posts.set(p.id, p); pending = []; index(); }
  function save() {
    clearTimeout(timer);
    timer = setTimeout(() => navigator.locks.request('x-channels', async () => {
      const at = forgotten, { posts: old = [] } = await store.get('posts'), all = new Map(old.map((p) => [p.id, p])), from = now() - KEEP_DAYS * DAY;
      for (const { t, ...p } of [...posts.values(), ...pending]) all.set(p.id, p);
      const keep = [...all.values()].filter((p) => p.at > from).sort((a, b) => b.at - a.at).slice(0, KEEP_POSTS);
      if (at === forgotten) await store.set({ posts: keep });
    }), 1500);
  }
  document.addEventListener('x-channels-posts', (e) => {
    let got; try { got = JSON.parse(e.detail).map(check).filter(Boolean); } catch { return; }
    const from = now() - KEEP_DAYS * DAY, waiting = new Map(pending.map((p) => [p.id, p]));
    for (const p of got) {
      if (p.at < from) continue;
      const old = posts.get(p.id) ?? waiting.get(p.id);
      if (old) Object.assign(old, p); else waiting.set(p.id, { ...p, s: now() });
    }
    const added = waiting.size - pending.length;
    pending = [...waiting.values()];
    if (!added) return;
    save();
    // In the first seconds, and when nobody reads, new posts go in directly. Later they wait for a click, so the list does not jump.
    const calm = !S.menu && !S.views && !S.story && ![...root.querySelectorAll('.view .scroll')].some((x) => x.scrollTop > 0);
    if (!S.on || S.v === 5 || (calm && (Date.now() - start < 8000 || posts.size < 20))) take();
    if (!S.story) draw();
  });
  try {
    chrome.storage.onChanged.addListener((c, area) => {
      if (area !== 'local') return;
      if (c.view?.newValue && (c.view.newValue.v !== S.v || c.view.newValue.on !== S.on)) { Object.assign(S, c.view.newValue, { story: null, views: false, day: 0, open: null, ch: 'today' }); draw(); }
      if (c.my && String(c.my.newValue ?? []) !== String(S.my)) { S.my = c.my.newValue ?? []; draw(); }
      if (c.forget) { forgotten++; clearTimeout(timer); posts.clear(); pending = []; S.moved = {}; S.open = null; index(); draw(); }
    });
  } catch { /* the extension was updated */ }

  // ---------- start
  // X changes its page without a reload, so look at the address, the columns and the theme again and again.
  let last;
  const look = () => { const is = measure(); if (is !== last || (is !== 'away' && S.on && S.v === 5 && !stripHost?.isConnected && circles().length)) { last = is; draw(); } };
  (async () => {
    const old = await store.get(['view', 'my', 'moved', 'posts', 'visit', 'line']);
    if (old.view?.v >= 1 && old.view.v <= 5) Object.assign(S, { v: old.view.v, on: old.view.on !== false });
    Object.assign(S, { my: old.my ?? [], moved: old.moved ?? {} });
    // A visit ends when X was closed for half an hour.
    S.line = old.visit && now() - old.visit > HOUR / 2 ? old.visit : old.line ?? 0;
    for (const p of old.posts ?? []) posts.set(p.id, p);
    index();
    const visit = () => { if (!document.hidden && location.pathname === '/home') store.set({ visit: now(), line: S.line }); };
    visit(); setInterval(visit, 60_000);
    look(); setInterval(look, 500); addEventListener('resize', look);
    document.dispatchEvent(new CustomEvent('x-channels-ready'));
  })();
})();
