import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { reportMarkdown } from '../app/markdown.js';
import { validateReport } from '../lib/schema.js';
import { flowTable } from '../lib/periods.js';
import { loadData } from '../tools/data-io.mjs';
import { config } from './helpers.js';
import { copyFixtures } from './validate.test.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const data = loadData(fileURLToPath(new URL('fixtures/data', import.meta.url)));
const byId = new Map(data.items.map((it) => [it.id, it]));
const monthly = data.reports.find((r) => r.type === 'monthly');

test('I1: markdown link survives ( ) < > and backslash', () => {
  const it = { ...byId.get('2026-12-01-ai-01'), title: 'C:\\ 경로\\', url: 'https://en.wikipedia.org/wiki/Foo_(bar)<x>' };
  const map = new Map(byId); map.set(it.id, it);
  const md = reportMarkdown(monthly, map, config);
  assert.ok(md.includes('[C:\\\\ 경로\\\\](https://en.wikipedia.org/wiki/Foo_%28bar%29%3Cx%3E)'), md);
});

test('M2: on publish day windowCount must equal the recount', () => {
  const table = flowTable(data.reports, 'monthly', '2027-01-01');
  const errs = validateReport({ ...monthly, windowCount: 0, cases: [] }, byId, { windowCount: 0, pastIdeaTitles: [], flowTable: table }, config);
  assert.ok(errs.some((e) => e.includes('windowCount')), JSON.stringify(errs));
});

test('M3: sourceReports checked only on publish day, against the period weeklies', () => {
  const table = flowTable(data.reports, 'monthly', '2027-01-01');
  const base = { windowCount: 1, pastIdeaTitles: [] };
  // 발행일: 기간 주간 보고와 같아야 함
  const wrong = validateReport({ ...monthly, sourceReports: [] }, byId, { ...base, flowTable: table, periodWeeklyIds: ['2026-12-05-weekly'] }, config);
  assert.ok(wrong.some((e) => e.includes('주간 보고')), JSON.stringify(wrong));
  // 나중에 주간 보고가 지워져도 옛 월간 보고 때문에 매일 검사가 막히지 않음
  const dir = copyFixtures();
  unlinkSync(join(dir, 'reports/2026-12-05-weekly.json'));
  const r = spawnSync('node', ['tools/validate.mjs', dir, '--date', '2027-01-02'], { cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout);
});

test('M1: quarterly runs well after the monthly and its guide waits for it', () => {
  assert.deepEqual(config.schedule.quarterly, { months: [1, 4, 7, 10], monthDays: [1], time: '09:38' });
  const guide = readFileSync(join(root, 'bots/quarterly.md'), 'utf8');
  assert.match(guide, /TODAY-monthly\.json/);
});
