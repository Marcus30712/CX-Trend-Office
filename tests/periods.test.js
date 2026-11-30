import { test } from 'node:test';
import assert from 'node:assert/strict';
import { periodFor, prevPeriod, periodLabel, weeklyIn, flowStatus, flowTable } from '../lib/periods.js';

test('periodFor monthly: previous calendar month, year rollover, February', () => {
  assert.deepEqual(periodFor('monthly', '2027-01-01'), { from: '2026-12-01', to: '2026-12-31' });
  assert.deepEqual(periodFor('monthly', '2026-03-01'), { from: '2026-02-01', to: '2026-02-28' });
  assert.deepEqual(prevPeriod('monthly', periodFor('monthly', '2027-01-01')), { from: '2026-11-01', to: '2026-11-30' });
});

test('periodFor quarterly: previous quarter and the one before', () => {
  const q = periodFor('quarterly', '2027-01-01');
  assert.deepEqual(q, { from: '2026-10-01', to: '2026-12-31' });
  assert.deepEqual(prevPeriod('quarterly', q), { from: '2026-07-01', to: '2026-09-30' });
  assert.deepEqual(periodFor('quarterly', '2027-04-01'), { from: '2027-01-01', to: '2027-03-31' });
});

test('periodLabel', () => {
  assert.equal(periodLabel('monthly', { from: '2026-12-01', to: '2026-12-31' }), '12월');
  assert.equal(periodLabel('quarterly', { from: '2026-10-01', to: '2026-12-31' }), '2026년 4분기');
});

test('flowStatus: share difference of 0.25 either way', () => {
  assert.equal(flowStatus(2, 4, 1, 5), 'rising');
  assert.equal(flowStatus(2, 4, 2, 5), 'steady');
  assert.equal(flowStatus(1, 4, 3, 5), 'cooling');
  assert.equal(flowStatus(0, 4, 1, 5), 'cooling');
  assert.equal(flowStatus(1, 4, 0, 5), 'rising');
  assert.equal(flowStatus(1, 4, 0, 0), null);
  assert.equal(flowStatus(2, 4, 1, 4), 'rising'); // 정확히 0.25
  assert.equal(flowStatus(1, 4, 2, 4), 'cooling'); // 정확히 -0.25
});

const w = (date, tags) => ({ id: `${date}-weekly`, type: 'weekly', date, trends: tags.map((tag) => ({ tag, title: tag })) });

test('weeklyIn: weekly reports dated inside the period, both ends', () => {
  const reports = [w('2026-11-30', []), w('2026-12-01', []), w('2026-12-31', []), w('2027-01-01', []), { id: 'b', type: 'briefing', date: '2026-12-02' }];
  assert.deepEqual(weeklyIn(reports, { from: '2026-12-01', to: '2026-12-31' }).map((r) => r.date), ['2026-12-01', '2026-12-31']);
});

test('flowTable: counts per report, statuses, order, drops tags absent in both', () => {
  const reports = [
    w('2026-11-07', ['A-흐름', 'D-흐름']), w('2026-11-14', ['A-흐름', 'C-흐름']), w('2026-11-21', ['C-흐름']), w('2026-11-28', ['C-흐름']), w('2026-10-31', ['Z-흐름']),
    w('2026-12-05', ['A-흐름', 'A-흐름', 'B-흐름']), w('2026-12-12', ['A-흐름', 'D-흐름']), w('2026-12-19', ['A-흐름', 'B-흐름']), w('2026-12-26', []),
  ];
  const t = flowTable(reports, 'monthly', '2027-01-01');
  assert.equal(t.total, 4);
  assert.equal(t.prevTotal, 4);
  assert.deepEqual(t.period, { from: '2026-12-01', to: '2026-12-31' });
  assert.deepEqual(t.flows, [
    { tag: 'A-흐름', weeks: 3, total: 4, prevWeeks: 2, prevTotal: 4, status: 'rising' }, // 0.75−0.5 = 정확히 0.25
    { tag: 'B-흐름', weeks: 2, total: 4, prevWeeks: 0, prevTotal: 4, status: 'rising' },
    { tag: 'D-흐름', weeks: 1, total: 4, prevWeeks: 1, prevTotal: 4, status: 'steady' },
    { tag: 'C-흐름', weeks: 0, total: 4, prevWeeks: 3, prevTotal: 4, status: 'cooling' },
  ]);
});

test('flowTable: no weekly reports this period → no flows; no previous → status null', () => {
  assert.deepEqual(flowTable([w('2026-11-07', ['A-흐름'])], 'monthly', '2027-01-01').flows, []);
  const first = flowTable([w('2026-12-05', ['A-흐름'])], 'monthly', '2027-01-01');
  assert.deepEqual(first.flows, [{ tag: 'A-흐름', weeks: 1, total: 1, prevWeeks: 0, prevTotal: 0, status: null }]);
});
