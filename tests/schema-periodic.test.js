import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { validateReport } from '../lib/schema.js';
import { flowTable } from '../lib/periods.js';
import { loadData } from '../tools/data-io.mjs';
import { config } from './helpers.js';
import { copyFixtures } from './validate.test.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const fx = fileURLToPath(new URL('fixtures/data', import.meta.url));
const data = loadData(fx);
const byId = new Map(data.items.map((it) => [it.id, it]));
const monthly = data.reports.find((r) => r.type === 'monthly');
const opts = { windowCount: 1, pastIdeaTitles: [], weeklyIds: ['2026-12-05-weekly'] };
const m = (over) => ({ ...structuredClone(monthly), ...over });
const errs = (r, o = opts) => validateReport(r, byId, o, config);
const has = (r, word, o) => assert.ok(errs(r, o).some((e) => e.includes(word)), `${word}: ${JSON.stringify(errs(r, o))}`);

test('monthly fixture passes shape and recompute', () => {
  assert.deepEqual(errs(monthly), []);
  const table = flowTable(data.reports, 'monthly', '2027-01-01');
  assert.deepEqual(errs(monthly, { ...opts, flowTable: table }), []);
  assert.deepEqual(errs({ ...structuredClone(monthly), type: 'quarterly', id: '2027-01-01-quarterly', period: { from: '2026-10-01', to: '2026-12-31' } }), []);
});

test('monthly shape errors', () => {
  has(m({ flows: 'x' }), 'flows');
  has(m({ cases: null }), 'cases');
  has(m({ sourceReports: undefined }), 'sourceReports');
  has(m({ period: undefined }), '기간');
  has(m({ period: { from: '2026-11-01', to: '2026-11-30' } }), '기간');
  has(m({ flows: [{ ...monthly.flows[0], status: 'up' }] }), '상태');
  has(m({ flows: [{ ...monthly.flows[0], tag: 'AI 보조' }] }), '이름표');
  has(m({ flows: [{ ...monthly.flows[0], status: 'rising', itemIds: [] }] }), '근거');
  has(m({ cases: [monthly.cases[0]] }), '사례');
  has(m({ cases: [...monthly.cases, ...monthly.cases] }), '사례');
  has(m({ industryChanges: { mars: 'x' } }), 'mars');
  has(m({ itemIds: ['nope'] }), 'nope');
  has(m({ cases: [{ ...monthly.cases[0], itemIds: ['nope2'] }, monthly.cases[1]] }), 'nope2');
  has(m({ sourceReports: ['2026-12-02-briefing'] }), '주간 보고', { ...opts, flowTable: flowTable(data.reports, 'monthly', '2027-01-01'), periodWeeklyIds: ['2026-12-05-weekly'] });
  has(m({ pmNote: 'ㄱ'.repeat(301) }), 'pmNote');
  // 식음은 근거 소식이 없어도 된다
  assert.deepEqual(errs(m({ flows: [{ ...monthly.flows[0], status: 'cooling', itemIds: [] }] })), []);
  // 주간 보고가 0개인 달: 흐름·사례 없어도 된다
  assert.deepEqual(errs(m({ flows: [], cases: [], itemIds: [], sourceReports: [], windowCount: 0 }), { ...opts, windowCount: 0 }), []);
});

test('recompute: numbers, status and missing tags must match the table', () => {
  const table = flowTable(data.reports, 'monthly', '2027-01-01');
  const o = { ...opts, flowTable: table };
  has(m({ flows: [{ ...monthly.flows[0], weeks: 2 }] }), '숫자', o);
  has(m({ flows: [{ ...monthly.flows[0], status: 'rising' }] }), '숫자', o);
  has(m({ flows: [] }), '빠졌', o);
  has(m({ flows: [monthly.flows[0], { ...monthly.flows[0], tag: '없는-흐름' }] }), '없는-흐름', o);
  const empty = { ...table, total: 0, flows: [] };
  assert.deepEqual(errs(m({ flows: [], cases: [], windowCount: 0 }), { ...opts, windowCount: 0, flowTable: empty }), []);
});

const validate = (dir, date) => spawnSync('node', ['tools/validate.mjs', dir, '--date', date], { cwd: root, encoding: 'utf8' });

test('validate.mjs: recompute only on the publish date', () => {
  const dir = copyFixtures();
  assert.equal(validate(dir, '2027-01-01').status, 0, validate(dir, '2027-01-01').stdout);
  const wf = join(dir, 'reports/2026-12-05-weekly.json');
  const w = JSON.parse(readFileSync(wf, 'utf8'));
  w.trends[0].tag = '바뀐-이름표';
  writeFileSync(wf, JSON.stringify(w));
  const onDay = validate(dir, '2027-01-01');
  assert.equal(onDay.status, 1);
  assert.match(onDay.stdout, /바뀐-이름표|빠졌/);
  assert.equal(validate(dir, '2027-01-02').status, 0, validate(dir, '2027-01-02').stdout);
});
