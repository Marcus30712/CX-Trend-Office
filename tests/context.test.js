import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const run = (...args) => spawnSync('node', ['tools/context.mjs', ...args, '--data', 'tests/fixtures/data'], { cwd: root, encoding: 'utf8' });

test('context monthly: period, weekly reports, computed flow table', () => {
  const r = run('monthly', '--date', '2027-01-01');
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.deepEqual(out.period, { from: '2026-12-01', to: '2026-12-31' });
  assert.deepEqual(out.prev, { from: '2026-11-01', to: '2026-11-30' });
  assert.equal(out.label, '12월');
  assert.equal(out.windowCount, 1);
  assert.deepEqual(out.weekly.map((w) => w.id), ['2026-12-05-weekly']);
  assert.deepEqual(out.prevWeekly, []);
  assert.equal(out.flowTable.flows[0].tag, 'AI-보조');
  assert.equal(out.flowTable.flows[0].status, null);
  assert.equal(out.prevReport, null);
  assert.ok(Array.isArray(out.items) && out.items.some((it) => it.id === '2026-12-01-ai-01'));
});

test('context quarterly: includes monthly reports of the quarter', () => {
  const out = JSON.parse(run('quarterly', '--date', '2027-01-01').stdout);
  assert.equal(out.label, '2026년 4분기');
  assert.deepEqual(out.monthly.map((m) => m.id), ['2027-01-01-monthly']); // 기간(12월)이 4분기 안
  assert.equal(out.windowCount, 1);
});

test('context: unknown mode exits 2', () => {
  assert.equal(run('yearly').status, 2);
});
