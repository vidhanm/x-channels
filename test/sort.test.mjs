import '../extension/sort.js';
import test from 'node:test';
import assert from 'node:assert/strict';
const cases = {
  launch: ['Introducing Lantern, a calm email app', 'We just launched our Mac app', 'Version 2 is now live for all users', 'Pebble is now available on Android', "We're open-sourcing our editor today", 'I built an open-source agent for my Mac', 'My small game is ready!'],
  show: ['We just crossed 10k users!', 'My app hit $4k MRR', 'So proud of this team', 'We raised $3M to build this'],
  finding: ['Turns out the cache was slower than the disk', 'How to make a build twice as fast', 'I tested four models on the same task', 'A paper on small models: arxiv.org/abs/1'],
  take: ['Unpopular opinion: tabs are better than spaces', 'I think most apps do not need a server', 'Every team should write less code'],
  other: ['good morning from the mountains', 'lol', 'The team meeting lasted three hours'],
};
for (const [want, texts] of Object.entries(cases)) for (const text of texts) test(`${want}: ${text}`, () => assert.equal(xChannelsSort.sort({ text }), want));
test('a reply goes to the rest', () => assert.equal(xChannelsSort.sort({ text: 'Introducing something new', reply: 1 }), 'other'));
