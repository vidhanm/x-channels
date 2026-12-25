// A stand-in for x.com/home, with invented people and posts. It has the parts that the extension uses: the columns, and the data store of X.
export function home({ light = false, width = 1280, extra = 0, evil = false } = {}) {
  const narrow = width < 1280;
  return `<!doctype html><meta charset="utf-8"><title>Home</title><style>
* { box-sizing: border-box; margin: 0 } body { background: ${light ? 'rgb(255, 255, 255)' : 'rgb(0, 0, 0)'}; color: ${light ? '#0f1419' : '#fff'}; font: 15px/20px -apple-system, sans-serif; }
.wrap { display: flex; width: ${narrow ? 1036 : 1280}px; margin: auto } .left { width: ${narrow ? 88 : 256}px; height: 100vh; position: sticky; top: 0; padding: 3px 12px } .left > a { color: inherit; display: grid; place-items: center; width: 50px; height: 50px } nav { padding: 12px 0; min-height: 500px } nav a { display: flex; gap: 20px; align-items: center; height: 48px; padding: 0 10px; color: inherit; text-decoration: none; font-size: ${narrow ? 0 : 17}px; font-weight: 500 } svg { width: 28px; height: 28px }
main { width: 600px; border-inline: 1px solid #8884 } header { position: sticky; top: 0; height: 57px; display: flex; align-items: center; gap: 32px; padding: 0 16px; border-bottom: 1px solid #8884; background: ${light ? '#fff' : '#000'}; font-weight: 500 } article { padding: 12px 16px; border-bottom: 1px solid #8884; min-height: 120px } article { display: flex; gap: 8px } article > div { flex: 1 } article a { color: inherit; text-decoration: none; display: block } article .f { width: 40px; height: 40px; border-radius: 50% } article .m { display: block; width: 100%; aspect-ratio: 16/9; object-fit: cover; border-radius: 16px; margin-top: 12px } aside { width: ${narrow ? 348 : 424}px; padding: 12px 24px } .s { height: 40px; border-radius: 20px; background: #8882; padding: 10px 20px }</style>
<div class="wrap"><div class="left"><a aria-label="X" href="/home"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="currentColor"/></svg></a><nav aria-label="Primary">${['Home:/home', 'Explore:/explore', 'Notifications:/notifications', 'Chat:/i/chat', 'Profile:/me'].map((x) => { const [n, u] = x.split(':'); return `<a href="${u}" aria-label="${n}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${{ Home: '<path d="M4 10 12 3.500l8 6.500v10.500H4z"/>', Explore: '<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>', Notifications: '<path d="M5 17V10a7 7 0 0 1 14 0v7zM10 20h4"/>', Chat: '<path d="M4 5h16v11H11l-4 4v-4H4z"/>', Profile: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c1-8 14-8 15 0"/>' }[n]}</svg>${n}</a>`; }).join('')}</nav></div>
<main><div><header><span>For you</span><span>Following</span></header><section></section></div></main><aside><div class="s">Search</div></aside></div>
<script>(${store})(${extra}, ${evil})</script>`;
}

function store(extra, evil) {
  const DAY = 86400e3, H = 3600e3, now = Date.now(), all = new Map();
  let next = 0;
  const put = (type, fields) => { const id = 'r' + ++next; const r = { __id: id, __typename: type }; for (const [k, v] of Object.entries(fields)) r[k] = Array.isArray(v) && v.every((x) => x?.__id) ? { __refs: v.map((x) => ({ __ref: x.__id })) } : v?.__id ? { __ref: v.__id } : v; all.set(id, r); return r; };
  const people = {}, person = (h, n, kind, hidden) => { const core = put('UserCore', { screen_name: h, name: n }); people[h] = put('User', { core, verification: put('UserVerification', { is_blue_verified: !!kind, verified_type: kind === 'gold' ? 'Business' : null }), avatar: put('UserAvatar', { image_url: 'https://pbs.twimg.com/profile_images/' + h + '.jpg' }), privacy: put('UserPrivacy', { protected: !!hidden }) }); };
  person('lanternmail', 'Lantern', 'gold'); person('miraokafor', 'Mira Okafor', 'blue'); person('tobylind', 'Toby Lind', 'blue'); person('pebbleapp', 'Pebble', 'gold'); person('anselreyes', 'Ansel Reyes', 'blue'); person('junehalloran', 'June Halloran'); person('kiteworks_lab', 'Kite Lab', 'gold'); person('secretperson', 'Secret Person', '', true); person('evilperson', '<img src=x onerror=alert(1)>', 'blue');
  let id = 1900000000000000000n;
  const tweet = (h, ago, text, views, o = {}) => {
    id += 1n; const rest = String(id);
    const media = o.pic ? [put('ApiMediaEntity', { media_url_https: 'https://pbs.twimg.com/media/' + o.pic + '.jpg', original_info: put('Info', { width: 1600, height: 900 }), video_info: o.sec ? put('Video', { duration_millis: o.sec * 1000, variants: [put('V', { content_type: 'video/mp4', bitrate: 832000, url: 'https://video.twimg.com/' + o.pic + '.mp4' })] }) : null })] : [];
    return put('Tweet', { rest_id: rest, core: put('TweetCore', { user_results: put('UserResults', { result: people[h] }) }), counts: put('ApiCounts', { reply_count: Math.round(views / 900), retweet_count: Math.round(views / 700), favorite_count: Math.round(views / 60) }), views: put('ViewCountInfo', { count: String(views) }), media_entities2: media, details: put('TBirdData', { full_text: text, created_at_ms: now - ago }), legacy: put('LegacyTweet', { retweeted_status_results: o.rt ? put('TweetResults', { result: o.rt }) : null }), url_entities: o.url ? [put('UrlEntity', { url: 'https://t.co/abc', display_url: o.url })] : [], reply_to_results: o.reply ? put('TweetResults', {}) : null, quoted_tweet_results: o.q ? put('TweetResults', { result: o.q }) : null, note_tweet: null });
  };
  const timeline = (tweets, ads = []) => put('TimelineTimeline', { entries: tweets.map((t) => put('TimelineTimelineEntry', { content: put('TimelineTimelineItem', { content: put('TimelineTweet', { tweet_results: put('TweetResults', { result: t }), promoted_metadata: ads.includes(t) ? put('Promoted', {}) : null }) }) })) });
  const kite = tweet('kiteworks_lab', 7 * H, 'Turns out our build was slow because of one log line. Here is how we found it.', 88000, { pic: 'c' });
  const ad = tweet('pebbleapp', H, 'Introducing the ad that must not show', 9000);
  const tweets = [
    tweet('lanternmail', 1 * H, 'Introducing Lantern 2: an email app that opens with only the messages that need an answer.', 1840000, { pic: 'a', sec: 42 }), ad,
    tweet('miraokafor', 1.500 * H, 'I think most teams should delete one feature before they add a new one.', 64000),
    tweet('tobylind', 2 * H, 'We just crossed 10k users! Two years, one garage and a lot of tea &amp; toast.', 120000, { pic: 'b' }), kite,
    tweet('pebbleapp', 3 * H, 'Pebble is now available on Android. Your notes come with you, also without a network.', 310000, { pic: 'd' }),
    tweet('anselreyes', 4 * H, 'How to make a slow test suite twice as fast: sort the tests by time, then look at the first ten. https://t.co/abc', 47000, { url: 'example.com/slow-tests' }),
    tweet('junehalloran', 5 * H, 'Good morning from the mountains. The coffee is cold and the view is not.', 8200, { pic: 'e' }),
    tweet('miraokafor', 6 * H, 'Unpopular opinion: a boring database is a feature.', 215000, { q: kite }),
    tweet('tobylind', 2 * H, '@miraokafor A reply that must not be on top', 990000, { reply: 1 }), tweet('secretperson', 2 * H, 'Introducing a protected post that must not be saved', 10), ...(evil ? [tweet('evilperson', 2 * H, 'Introducing <script>alert(1)<\/script> "quotes" and \'more\'', 5000)] : []),
    tweet('junehalloran', 3 * H, 'RT', 10, { rt: tweet('kiteworks_lab', 8 * H, 'A guide to small robots that fold paper birds, step by step.', 53000, { pic: 'f', sec: 75 }) }),
    ...['Lantern for the web is now live', 'Shared folders are now available for all teams', 'We just launched a dark theme'].map((t, i) => tweet('lanternmail', (i + 1) * DAY + 3 * H, t + '.', 90000 - i * 20000, { pic: 'g' + i })),
    ...['Everyone wants a roadmap, and nobody reads it', 'I tested four keyboards on the same essay', 'We released our paper bird robot as open source', 'So proud of the team this week'].map((t, i) => tweet(['miraokafor', 'anselreyes', 'kiteworks_lab', 'tobylind'][i], DAY + i * H, t + '.', 40000 + i * 9000, i === 2 ? { pic: 'h' } : {})),
    ...Array.from({ length: extra }, (_, i) => tweet('pebbleapp', 2 * DAY + i * 60e3, 'Introducing test item number ' + i + ' with a few more words.', 1000 + i)),
  ];
  timeline(tweets, [ad]);
  timeline([tweet('tobylind', H, 'Introducing a post from another page that must not show', 10)]);
  const env = { getStore: () => ({ getSource: () => ({ get: (i) => all.get(i), getRecordIDs: () => [...all.keys()] }) }) };
  const section = document.querySelector('section');
  const ref = (r, k) => all.get(r?.[k]?.__ref);
  for (const t of tweets.filter((x) => x !== ad).slice(0, 8)) { const a = document.createElement('article'), d = document.createElement('div'), l = document.createElement('a'), b = document.createElement('b'), f = document.createElement('img'), u = ref(ref(ref(t, 'core'), 'user_results'), 'result'); l.href = '/x/status/' + t.rest_id; l.textContent = ref(t, 'details').full_text.replace('&amp;', '&'); b.textContent = ref(u, 'core').name; f.src = ref(u, 'avatar').image_url; f.className = 'f'; d.append(b, l); const pic = all.get(t.media_entities2.__refs?.[0]?.__ref); if (pic) { const m = document.createElement('img'); m.className = 'm'; m.src = pic.media_url_https; d.append(m); } a.append(f, d); a['__reactFiber$test'] = { return: { memoizedProps: { value: { environment: env } }, return: null } }; section.append(a); }
  // the test adds posts later, as X does
  window.addPost = () => { const t = tweet('pebbleapp', 60e3, 'Introducing a post that came later.', 700), line = [...all.values()].find((r) => r.__typename === 'TimelineTimeline'); line.entries = { __refs: [{ __ref: put('TimelineTimelineEntry', { content: put('TimelineTimelineItem', { content: put('TimelineTweet', { tweet_results: put('TweetResults', { result: t }), promoted_metadata: null }) }) }).__id }, ...line.entries.__refs] }; };
}
