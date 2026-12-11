import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildIndex } from '../lib/windows.js';
import { dataKeepList } from '../lib/cache.js';
import { loadData } from '../tools/data-io.mjs';
import { config } from './helpers.js';

const now = new Date('2026-12-05T09:00:00+09:00');

test('loadData: data/en 덧씌우기를 상대 경로로 읽는다', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cxen-'));
  cpSync(fileURLToPath(new URL('fixtures/data', import.meta.url)), dir, { recursive: true });
  mkdirSync(join(dir, 'en', 'reports'), { recursive: true });
  mkdirSync(join(dir, 'en', 'items'), { recursive: true });
  writeFileSync(join(dir, 'en', 'reports', '2026-12-02-briefing.json'), JSON.stringify({ _source: 'x', headline: 'English headline' }));
  writeFileSync(join(dir, 'en', 'items', '2026-12-02.json'), JSON.stringify({ _source: 'x' }));
  const d = loadData(dir);
  assert.deepEqual([...d.en.keys()].sort(), ['items/2026-12-02.json', 'reports/2026-12-02-briefing.json']);
  const idx = buildIndex(d.itemFiles, d.reports, config, now, d.archiveItems, [], [], [], d.en);
  assert.deepEqual(idx.en, ['items/2026-12-02.json', 'reports/2026-12-02-briefing.json']);
  assert.equal(idx.reports.find((r) => r.id === '2026-12-02-briefing').enHeadline, 'English headline');
  assert.equal(idx.reports.find((r) => r.id === '2026-12-05-weekly').enHeadline, undefined);
});

test('buildIndex: 영어가 없으면 en은 빈 목록', () => {
  assert.deepEqual(buildIndex([], [], config, now).en, []);
});

test('dataKeepList: 남기는 파일의 영어 덧씌우기도 남긴다', () => {
  const index = {
    itemFiles: ['2026-12-02.json'],
    reports: [{ id: '2026-12-02-briefing', date: '2026-12-02', type: 'briefing' }],
    adviceFiles: ['2026-12-05.json'],
    en: ['items/2026-12-02.json', 'reports/2026-12-02-briefing.json', 'advice/2026-12-05.json', 'items/2020-01-01.json'],
  };
  const keep = dataKeepList(index);
  for (const p of ['data/en/items/2026-12-02.json', 'data/en/reports/2026-12-02-briefing.json', 'data/en/advice/2026-12-05.json']) assert.ok(keep.includes(p), p);
  assert.ok(!keep.includes('data/en/items/2020-01-01.json'), '원본을 안 남기면 영어도 안 남김');
});
