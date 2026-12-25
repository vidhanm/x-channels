// Reads the posts that X has already loaded into the open home page, and hands them to view.js.
// It never scrolls, clicks or asks X for anything. It runs in the world of the page, because the data of X lives there.
(() => {
  'use strict';
  const sent = new Map();
  let env;

  // X keeps its data in a Relay store. The way to it goes from a post on the page up through the React tree.
  function findStore() {
    for (const article of document.querySelectorAll('article')) {
      const key = Object.keys(article).find((k) => k.startsWith('__reactFiber'));
      for (let f = article[key]; f; f = f.return) {
        const value = f.memoizedProps?.value, found = value?.environment ?? value;
        if (typeof found?.getStore === 'function') return found;
      }
    }
  }

  const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

  function slim(get, tweet, by) {
    const ref = (r, k) => get(r?.[k]?.__ref), refs = (r, k) => (r?.[k]?.__refs ?? []).map((x) => get(x?.__ref ?? x)).filter(Boolean);
    const user = ref(ref(ref(tweet, 'core'), 'user_results'), 'result'), name = ref(user, 'core'), details = ref(tweet, 'details');
    if (!name?.screen_name || !details?.created_at_ms || ref(user, 'privacy')?.protected) return;
    const original = ref(ref(ref(tweet, 'legacy'), 'retweeted_status_results'), 'result');
    if (original && !by) return slim(get, original, name.name);
    const note = ref(ref(ref(tweet, 'note_tweet'), 'note_tweet_results'), 'result');
    let text = note?.text ?? details.full_text ?? '';
    for (const u of [...refs(tweet, 'url_entities'), ...refs(ref(note, 'entity_set'), 'urls')]) if (u.url) text = text.replaceAll(u.url, u.display_url ?? '');
    text = decode(text.replace(/https:\/\/t\.co\/\w+/g, '')).trim();
    const counts = ref(tweet, 'counts') ?? {}, proof = ref(user, 'verification'), media = refs(tweet, 'media_entities2')[0], size = ref(media, 'original_info'), video = ref(media, 'video_info');
    const post = {
      id: tweet.rest_id, h: name.screen_name, n: name.name, a: ref(user, 'avatar')?.image_url, b: proof?.verified_type ? (proof.verified_type === 'Government' ? 'grey' : 'gold') : proof?.is_blue_verified ? 'blue' : undefined,
      at: Math.round(details.created_at_ms / 1000), text: text.slice(0, 3000), re: counts.reply_count, rt: counts.retweet_count, li: counts.favorite_count, vw: Number(ref(tweet, 'views')?.count ?? 0),
      by, reply: tweet.reply_to_results?.__ref ? 1 : undefined, img: media?.media_url_https, ar: size?.height ? Math.round((size.width / size.height) * 100) / 100 : undefined,
    };
    if (video) {
      const files = refs(video, 'variants').filter((v) => v.content_type === 'video/mp4').sort((x, y) => (x.bitrate ?? 0) - (y.bitrate ?? 0));
      post.mp4 = (files.filter((v) => (v.bitrate ?? 0) <= 1_000_000).at(-1) ?? files[0])?.url;
      if (video.duration_millis) post.sec = Math.round(video.duration_millis / 1000);
    }
    const quoted = !by && ref(ref(tweet, 'quoted_tweet_results'), 'result'), q = quoted && slim(get, quoted, ' ');
    if (q) post.q = { n: q.n, h: q.h, text: q.text.slice(0, 300) };
    return post;
  }

  // All posts of one timeline, without the ads.
  function postsOf(get, timeline) {
    const out = [];
    const walk = (id, depth) => {
      const r = get(id);
      if (!r || depth > 7) return;
      if (r.__typename === 'TimelineTweet') {
        const tweet = !r.promoted_metadata && get(get(r.tweet_results?.__ref)?.result?.__ref);
        if (tweet?.rest_id) out.push(tweet);
        return;
      }
      for (const key in r) {
        const v = r[key], next = v?.__refs ?? (v?.__ref ? [v] : []);
        for (const x of next) { const to = x?.__ref ?? x; if (typeof to === 'string' && /^Timeline/.test(get(to)?.__typename ?? '')) walk(to, depth + 1); }
      }
    };
    for (const e of timeline.entries?.__refs ?? []) walk(e?.__ref ?? e, 0);
    return out;
  }

  function read() {
    if (location.pathname !== '/home' || document.hidden) return;
    env ??= findStore();
    if (!env) return;
    const source = env.getStore().getSource(), get = (id) => (id ? source.get(id) : undefined);
    // The store also holds other pages, such as profiles. Take only the timelines that are on the screen now.
    const shown = new Set([...document.querySelectorAll('article a[href*="/status/"]')].map((a) => /\/status\/(\d+)/.exec(a.getAttribute('href'))?.[1]));
    const posts = [];
    for (const id of source.getRecordIDs()) {
      const r = get(id);
      if (r?.__typename !== 'TimelineTimeline' || !r.entries) continue;
      const tweets = postsOf(get, r);
      if (!tweets.some((t) => shown.has(t.rest_id))) continue;
      for (const t of tweets) {
        const p = slim(get, t);
        if (!p?.id) continue;
        const now = JSON.stringify(p);
        if (sent.get(p.id) !== now) { sent.set(p.id, now); posts.push(p); }
      }
    }
    if (posts.length) document.dispatchEvent(new CustomEvent('x-channels-posts', { detail: JSON.stringify(posts) }));
  }

  const safely = () => { try { read(); } catch (e) { env = undefined; console.debug('Channels for X: cannot read the feed', e); } };
  // view.js says when it is ready, and gets all posts again.
  document.addEventListener('x-channels-ready', () => { sent.clear(); safely(); });
  setInterval(safely, 2000);
})();
