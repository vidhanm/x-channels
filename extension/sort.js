// Sorts a post into one channel with simple word rules. It runs on this computer, without any AI or server.
// The first group that matches wins. A person can move a post to a different channel in the view.
(() => {
  'use strict';
  const HIT = 1_000_000;
  const RULES = {
    show: [
      /\b(MRR|ARR)\b/, /\$[\d.,]+ ?[km]?\b.{0,30}\b(revenue|profit|in sales|a month|per month)\b/i, /\b(hit|reached|passed|crossed|surpassed)\b.{0,12}\d[\d.,]* ?[km]?\+? ?(users|customers|followers|downloads|stars|subscribers|sales|signups|installs)\b/i,
      /\bmy first (\d[\d,.]*k? |hundred |thousand |million )?(user|customer|follower|download|star|subscriber|sale)s?\b/i, /\b(so|very|super|really|incredibly) (proud|hono(u)?red|grateful|humbled)\b/i, /\bproud (to|of)\b/i, /\bpersonal (news|update)\b/i,
      /\bi (just )?(quit my|sold my|graduated|got (accepted|promoted|hired))\b/i, /\bexcited to (share that i|join)\b/i, /\b(we|i)(['’]ve| have)? (just )?raised \$/i,
    ],
    launch: [
      /^\W*(introducing|announcing|meet|launching|presenting)\b/i, /\b(introducing|announcing)\b/i,
      /\b(we|i)(['’](re|m|ve)| are| am| have)? ((just|finally|now|officially|excited to be) )*(launch(ed|ing)|releas(ed|ing)|shipp(ed|ing)|open[- ]sourc(ed|ing)|unveil(ed|ing)|rolling out)\b/i,
      /\b(is|are) ((now|finally|officially) )+(live|here|out|open source|available)\b/i, /\bis (live|available (now|today))\b/i, /\bgenerally available\b/i, /\bnow (available|live|in (public |open )?(beta|preview))\b/i, /\b(launch(es|ing)?|out|available|live) (today|now)\b/i,
      /^\W*(so )?(i|we)(['’]ve)? (just )?(built|made|created|coded)\b/i, /^\W*(my|our)\b.{0,60}\b(is|are) (finally )?ready\b/i, /\bjust (launched|shipped|released|dropped)\b/i, /\b(public|open|private|closed) beta\b/i, /\bearly access\b/i, /\bjoin the waitlist\b/i, /\bnew (feature|release|version|update):/i, /\bv\d+\.\d+(\.\d+)? (is|has|adds|brings)\b/i,
    ],
    finding: [
      /\bTIL\b/, /\bhow to\b/i, /\bhere(['’]s| is| are) (how|what|the|a|my|\d)/i, /\bturns out\b/i, /\b(i|we)(['’]ve| have)? (just )?(found|discovered|learned|tested|tried|measured|benchmarked|compared)\b/i,
      /\b(paper|study|benchmarks?|tutorial|guide|cheat ?sheet|dataset|research|deep dive|walkthrough|breakdown)\b/i, /\b(github\.com|arxiv\.org|huggingface\.co)\//i, /\b(pro ?tip|quick tip|tips for|trick)\b/i, /🧵|\ba thread\b/i, /\bdid you know\b/i, /\bstep[- ]by[- ]step\b/i,
      /\b(great|good|must|worth a) (read|watch)\b/i, /\b(vulnerability|CVE-\d+|exploit)\b/i,
    ],
    take: [
      /\b(unpopular|controversial|honest|my) opinion\b/i, /\bhot take\b/i, /\bi (really |still |just |honestly |genuinely )?(think|believe|feel like|suspect|doubt|don['’]t (think|believe|understand|get))\b/i, /\b(imo|imho|tbh|ngl)\b/i,
      /\b(should|shouldn['’]t|ought to|need to stop)\b/i, /\b(overrated|underrated|the problem with|the truth is|nobody|no one|everyone|most people|people who|the future of|is dead)\b/i, /\bwill (be|replace|change|win|never)\b/i, /\b(never|always)\b/i,
    ],
  };
  function sort(p) {
    const text = p.text ?? '';
    if (p.reply || text.length < 12) return 'other';
    return Object.keys(RULES).find((t) => RULES[t].some((r) => r.test(text))) ?? 'other';
  }
  globalThis.xChannelsSort = { sort, HIT };
})();
