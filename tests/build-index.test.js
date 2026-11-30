import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { buildIndex } from '../lib/windows.js';
import { loadData } from '../tools/data-io.mjs';
import { config } from './helpers.js';

const fixtures = fileURLToPath(new URL('fixtures/data', import.meta.url));
const now = new Date('2026-12-05T09:00:00+09:00');

test('buildIndex: files and reports newest first with counts', () => {
  const { itemFiles, reports } = loadData(fixtures);
  const idx = buildIndex(itemFiles, reports, config, now);
  assert.deepEqual(idx.itemFiles, ['2026-12-02.json', '2026-12-01.json']);
  assert.deepEqual(idx.reports.map((r) => r.id), ['2027-01-01-monthly', '2026-12-05-weekly', '2026-12-02-briefing']);
  const b = idx.reports[2];
  assert.equal(b.type, 'briefing');
  assert.equal(b.date, '2026-12-02');
  assert.equal(b.headline, 'AI 상담 보조가 이커머스에서 먼저 퍼지고 있어요');
  assert.equal(b.itemCount, 5);
  assert.equal(b.ideaCount, 1);
  assert.deepEqual([...b.industries].sort(), ['common', 'ecommerce', 'finance', 'saas', 'travel']);
  assert.equal(idx.generatedAt, now.toISOString());
});

test('buildIndex: lastCollectedAt and per-bot status from the newest file', () => {
  const { itemFiles, reports } = loadData(fixtures);
  const idx = buildIndex(itemFiles, reports, config, now);
  assert.equal(idx.lastCollectedAt, '2026-12-02T06:48:00+09:00');
  assert.deepEqual(idx.bots.ai, { lastRun: '2026-12-02T06:48:00+09:00', newCount: 1 });
  assert.deepEqual(idx.bots.people, { lastRun: '2026-12-02T06:48:00+09:00', newCount: 0 });
  assert.deepEqual(idx.bots.editor, { lastRun: '2027-01-01T08:58:00+09:00', newCount: 1 });
});

test('buildIndex: empty data', () => {
  const idx = buildIndex([], [], config, now);
  assert.equal(idx.lastCollectedAt, null);
  assert.deepEqual(idx.itemFiles, []);
  assert.deepEqual(idx.reports, []);
  for (const bot of config.bots) assert.deepEqual(idx.bots[bot.id], { lastRun: null, newCount: 0 });
});

test('buildIndex: monthly entry has period, itemDates and no ideas', () => {
  const { itemFiles, reports } = loadData(fixtures);
  const idx = buildIndex(itemFiles, reports, config, now);
  const m = idx.reports[0];
  assert.equal(m.type, 'monthly');
  assert.deepEqual(m.period, { from: '2026-12-01', to: '2026-12-31' });
  assert.deepEqual(m.itemDates, ['2026-12-01', '2026-12-02']);
  assert.equal(m.ideaCount, 0);
  assert.equal(m.itemCount, 3);
  assert.equal(idx.reports[2].period, undefined);
});
