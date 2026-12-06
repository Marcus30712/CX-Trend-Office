import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { nextRun, officeStats, formatSeoul } from '../lib/schedule.js';
import { buildIndex } from '../lib/windows.js';
import { loadData } from '../tools/data-io.mjs';
import { config } from './helpers.js';

const kst = (s) => new Date(`${s}+09:00`);
const iso = (d) => d.toISOString();

test('config schedule matches the times in the operations guide', () => {
  const sc = config.schedule;
  assert.deepEqual(sc.collect, { days: [0, 1, 2, 3, 4, 5, 6], time: '06:43' });
  assert.deepEqual(sc.briefing, { days: [1, 2, 3, 4, 5], time: '08:47' });
  assert.deepEqual(sc.weekly, { days: [6], time: '08:52' });
  assert.deepEqual(sc.monthly, { monthDays: [1], time: '08:56' });
  assert.deepEqual(sc.quarterly, { months: [1, 4, 7, 10], monthDays: [1], time: '09:38' });
  const readme = readFileSync(new URL('../docs/operations.md', import.meta.url), 'utf8');
  for (const t of ['06:43', '08:47', '08:52', '08:56', '09:38']) assert.ok(readme.includes(t), t);
});

test('nextRun from Tuesday 01:00 KST', () => {
  const now = kst('2026-12-01T01:00:00');
  assert.equal(iso(nextRun(config.schedule.collect, now)), iso(kst('2026-12-01T06:43:00')));
  assert.equal(iso(nextRun(config.schedule.briefing, now)), iso(kst('2026-12-01T08:47:00')));
  assert.equal(iso(nextRun(config.schedule.weekly, now)), iso(kst('2026-12-05T08:52:00')));
});

test('nextRun at the exact run time moves to the next run', () => {
  assert.equal(iso(nextRun(config.schedule.briefing, kst('2026-12-02T08:47:00'))), iso(kst('2026-12-03T08:47:00')));
  assert.equal(iso(nextRun(config.schedule.briefing, kst('2026-12-04T09:00:00'))), iso(kst('2026-12-07T08:47:00')), '금요일 다음은 월요일');
  assert.equal(iso(nextRun(config.schedule.weekly, kst('2026-12-05T23:59:00'))), iso(kst('2026-12-12T08:52:00')));
});

test('formatSeoul', () => {
  assert.equal(formatSeoul(kst('2026-12-02T08:47:00')), '12월 2일 (수) 오전 8:47');
  assert.equal(formatSeoul(kst('2026-12-05T13:05:00')), '12월 5일 (토) 오후 1:05');
});

test('officeStats from fixtures', () => {
  const d = loadData(fileURLToPath(new URL('fixtures/data', import.meta.url)));
  const index = buildIndex(d.itemFiles, d.reports, config, new Date());
  const st = officeStats(index, d.items, config, kst('2026-12-02T09:00:00'));
  assert.equal(st.itemCount, 7);
  assert.equal(st.byIndustry.ecommerce, 3);
  assert.equal(st.byIndustry.gaming, 0);
  assert.equal(st.briefingCount, 1);
  assert.equal(st.weeklyCount, 1);
  assert.equal(st.monthlyCount, 1);
  assert.equal(st.quarterlyCount, 0);
  assert.equal(st.lastCollectedAt, '2026-12-02T06:48:00+09:00');
  assert.equal(st.stale, false);
  assert.equal(iso(st.next.briefing), iso(kst('2026-12-03T08:47:00')));
  const empty = officeStats(null, [], config, kst('2026-12-02T09:00:00'));
  assert.equal(empty.itemCount, 0);
  assert.equal(empty.lastCollectedAt, null);
});

test('nextRun monthly and quarterly', () => {
  const { monthly, quarterly } = config.schedule;
  assert.equal(iso(nextRun(monthly, kst('2026-12-01T09:00:00'))), iso(kst('2027-01-01T08:56:00')));
  assert.equal(iso(nextRun(monthly, kst('2026-12-01T08:00:00'))), iso(kst('2026-12-01T08:56:00')));
  assert.equal(iso(nextRun(quarterly, kst('2026-12-01T09:00:00'))), iso(kst('2027-01-01T09:38:00')));
  assert.equal(iso(nextRun(quarterly, kst('2027-01-01T09:00:00'))), iso(kst('2027-01-01T09:38:00')));
  assert.equal(iso(nextRun(quarterly, kst('2027-01-01T09:38:00'))), iso(kst('2027-04-01T09:38:00')));
});
