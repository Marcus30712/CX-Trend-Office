import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dataKeepList, shouldPrune } from '../lib/cache.js';

const day = (n) => `2026-11-${String(n).padStart(2, '0')}`;

test('dataKeepList: 14 most recent dates that exist, with gaps', () => {
  const dates = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29];
  const index = {
    itemFiles: dates.map((d) => `${day(d)}.json`).reverse(),
    reports: [{ id: `${day(29)}-briefing`, date: day(29) }, { id: `${day(2)}-weekly`, date: day(2) }],
  };
  const keep = dataKeepList(index);
  assert.ok(keep.includes('data/index.json'));
  const items = keep.filter((p) => p.startsWith('data/items/'));
  assert.equal(items.length, 14);
  assert.ok(items.includes(`data/items/${day(29)}.json`));
  assert.ok(items.includes(`data/items/${day(7)}.json`));
  assert.ok(!items.includes(`data/items/${day(6)}.json`));
  assert.ok(keep.includes(`data/reports/${day(29)}-briefing.json`));
  assert.ok(!keep.includes(`data/reports/${day(2)}-weekly.json`));
  assert.deepEqual(dataKeepList(null), ['data/index.json']);
});

test('shouldPrune: only old data files, never app files', () => {
  const keep = new Set(['data/index.json', 'data/items/2026-11-29.json']);
  const base = 'https://marcus30712.github.io/CX-Trend-Office/';
  assert.equal(shouldPrune(`${base}app/main.js`, keep), false);
  assert.equal(shouldPrune(`${base}data/items/2026-11-29.json`, keep), false);
  assert.equal(shouldPrune(`${base}data/items/2026-11-01.json`, keep), true);
  assert.equal(shouldPrune(`${base}tests/fixtures/data/items/2026-11-01.json`, keep), false);
});
