import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dataKeepList, shouldPrune, KEEP_DATES } from '../lib/cache.js';

const day = (n) => `2026-11-${String(n).padStart(2, '0')}`;

test('dataKeepList: 30 most recent dates that exist, with gaps', () => {
  // 10월 1~20일, 11월 1~20일 = 데이터 있는 날 40개 (중간에 빈 날 있음)
  const oct = (n) => `2026-10-${String(n).padStart(2, '0')}`;
  const dates = [...Array.from({ length: 20 }, (_, i) => oct(i + 1)), ...Array.from({ length: 20 }, (_, i) => day(i + 1))];
  const index = {
    itemFiles: dates.map((d) => `${d}.json`).reverse(),
    reports: [{ id: `${day(20)}-briefing`, date: day(20) }, { id: `${oct(11)}-weekly`, date: oct(11) }, { id: `${oct(10)}-weekly`, date: oct(10) }],
  };
  const keep = dataKeepList(index);
  assert.equal(KEEP_DATES, 30);
  assert.ok(keep.includes('data/index.json'));
  const items = keep.filter((p) => p.startsWith('data/items/'));
  assert.equal(items.length, 30);
  assert.ok(items.includes(`data/items/${day(20)}.json`));
  assert.ok(items.includes(`data/items/${oct(11)}.json`));
  assert.ok(!items.includes(`data/items/${oct(10)}.json`));
  assert.ok(keep.includes(`data/reports/${day(20)}-briefing.json`));
  assert.ok(keep.includes(`data/reports/${oct(11)}-weekly.json`));
  assert.ok(!keep.includes(`data/reports/${oct(10)}-weekly.json`));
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

test('first-visit warm-up and settings text use the same keep list', async () => {
  const { readFile } = await import('node:fs/promises');
  const main = await readFile(new URL('../app/main.js', import.meta.url), 'utf8');
  assert.match(main, /dataKeepList\(index\)/);
  assert.doesNotMatch(main, /slice\(0, 14\)/);
  const copy = await readFile(new URL('../app/copy.js', import.meta.url), 'utf8');
  assert.match(copy, /최근 30일치/);
});

test('dataKeepList: monthly/quarterly reports and the item files they cite are always kept', () => {
  const dates = Array.from({ length: 40 }, (_, i) => `2026-${i < 20 ? '10' : '11'}-${String((i % 20) + 1).padStart(2, '0')}`);
  const index = {
    itemFiles: dates.map((d) => `${d}.json`).reverse(),
    reports: [
      { id: '2026-11-01-monthly', type: 'monthly', date: '2026-11-01', itemDates: ['2026-10-02', '2026-10-15'] },
      { id: '2026-10-04-briefing', type: 'briefing', date: '2026-10-04' },
    ],
  };
  const keep = dataKeepList(index);
  assert.ok(keep.includes('data/reports/2026-11-01-monthly.json'));
  assert.ok(keep.includes('data/items/2026-10-02.json'));
  assert.ok(keep.includes('data/items/2026-10-15.json'));
  assert.ok(!keep.includes('data/items/2026-10-03.json'));
  assert.ok(!keep.includes('data/reports/2026-10-04-briefing.json'));
  assert.equal(new Set(keep).size, keep.length);
});
