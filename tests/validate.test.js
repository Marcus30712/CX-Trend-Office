import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const fixtures = join(root, 'tests/fixtures/data');

export function runValidate(dir) {
  return spawnSync('node', ['tools/validate.mjs', dir], { cwd: root, encoding: 'utf8' });
}

export function copyFixtures() {
  const dir = mkdtempSync(join(tmpdir(), 'cxto-'));
  cpSync(fixtures, dir, { recursive: true });
  return dir;
}

test('validate: fixture data passes', () => {
  const r = runValidate(fixtures);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /검사 통과: 소식 7건, 지난 소식 0건, 보고서 3건/);
});

test('validate: briefing with too few items for its window fails', () => {
  const dir = copyFixtures();
  const file = join(dir, 'reports/2026-12-02-briefing.json');
  const data = JSON.parse(readFileSync(file, 'utf8'));
  data.itemIds = data.itemIds.slice(0, 2); // window has 7 items, so at least 3 are required
  writeFileSync(file, JSON.stringify(data));
  const r = runValidate(dir);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /3~7개/);
});

test('validate: weekly repeating an earlier idea title fails', () => {
  const dir = copyFixtures();
  const file = join(dir, 'reports/2026-12-05-weekly.json');
  const data = JSON.parse(readFileSync(file, 'utf8'));
  data.ideas[0].title = 'AI 답변 검수 연습장'; // already in the 12-02 briefing
  writeFileSync(file, JSON.stringify(data));
  const r = runValidate(dir);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /이전에 낸 아이디어/);
});

test('validate: duplicate url fails and names the url', () => {
  const dir = copyFixtures();
  const file = join(dir, 'items/2026-12-02.json');
  const data = JSON.parse(readFileSync(file, 'utf8'));
  data.items[0].url = 'https://example.com/2026-12-01/ai/1';
  writeFileSync(file, JSON.stringify(data));
  const r = runValidate(dir);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /https:\/\/example\.com\/2026-12-01\/ai\/1/);
});
