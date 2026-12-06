import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { buildIndex, briefingWindow, itemsInWindow } from '../lib/windows.js';
import { pmState } from '../lib/pm.js';
import { dataKeepList } from '../lib/cache.js';
import { loadData } from '../tools/data-io.mjs';
import { config, item } from './helpers.js';

const d = loadData(fileURLToPath(new URL('fixtures/data', import.meta.url)));
const arcItems = [
  item({ id: '2026-01-arc-ai-01', archive: true, published: '2026-01-10', collected: '2026-12-08', url: 'https://example.com/a1', industries: ['finance'] }),
  item({ id: '2026-02-arc-ops-01', archive: true, bot: 'ops', published: '2026-02-10', collected: '2026-12-08', url: 'https://example.com/a2', industries: ['travel'] }),
];
const jan = { id: '2026-01-review', type: 'review', scope: 'month', archive: true, period: { from: '2026-01-01', to: '2026-01-31' }, date: '2026-01-31', headline: '1월', pmNote: '한마디', themes: [], itemIds: ['2026-01-arc-ai-01'] };
const q1 = { id: '2026-q1-review', type: 'review', scope: 'quarter', archive: true, period: { from: '2026-01-01', to: '2026-03-31' }, date: '2026-03-31', headline: '1분기', pmNote: '한마디', themes: [{ title: 't', body: 'b', itemIds: ['2026-02-arc-ops-01'] }], itemIds: ['2026-01-arc-ai-01'], sourceReports: [] };
const now = new Date('2026-12-08T15:00:00+09:00');
const index = buildIndex(d.itemFiles, [...d.reports, jan, q1], config, now, arcItems);

test('목차: 돌아보기는 날짜 순서대로 맨 뒤쪽, 지난 기록 정보와 함께', () => {
  const ids = index.reports.map((r) => r.id);
  assert.deepEqual(ids.slice(-2), ['2026-q1-review', '2026-01-review']);
  const e = index.reports.find((r) => r.id === '2026-q1-review');
  assert.equal(e.archive, true);
  assert.equal(e.scope, 'quarter');
  assert.deepEqual(e.period, { from: '2026-01-01', to: '2026-03-31' });
  assert.deepEqual(e.months, ['2026-01', '2026-02']);
  assert.deepEqual(e.industries.sort(), ['finance', 'travel']);
  assert.equal(e.itemCount, 1);
});

test('목차: 지난 소식 파일 목록', () => {
  assert.deepEqual(buildIndex(d.itemFiles, [], config, now, arcItems).archiveFiles, ['2026-01.json', '2026-02.json']);
  assert.deepEqual(buildIndex(d.itemFiles, [], config, now).archiveFiles, []);
});

test('PM 카드는 돌아보기를 고르지 않는다', () => {
  const onlyReviews = buildIndex(d.itemFiles, [jan], config, now, arcItems);
  const st = pmState({ index: { ...onlyReviews, lastCollectedAt: new Date(now).toISOString() }, latestReport: null, now });
  assert.equal(st.reportId, null);
  const st2 = pmState({ index: { ...index, lastCollectedAt: new Date(now).toISOString() }, latestReport: null, now });
  assert.notEqual(st2.reportId, '2026-01-review');
  assert.notEqual(st2.reportId, '2026-q1-review');
});

test('매일 브리핑 범위에는 지난 소식이 없다', () => {
  const w = briefingWindow('2026-12-09', [...d.reports, jan]);
  assert.ok(!itemsInWindow([...d.items], w).some((x) => x.archive));
});

test('오프라인: 돌아보기와 지난 소식 파일은 항상 남긴다', () => {
  const keep = dataKeepList(index);
  assert.ok(keep.includes('data/reports/2026-01-review.json'));
  assert.ok(keep.includes('data/reports/2026-q1-review.json'));
  assert.ok(keep.includes('data/archive/items/2026-01.json'));
  assert.ok(keep.includes('data/archive/items/2026-02.json'));
});
