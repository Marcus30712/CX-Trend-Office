import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('지난 기록 안내서: 달 단위와 분기 단위 절차', () => {
  const g = read('bots/archive.md');
  for (const must of [
    'node tools/context.mjs archive --month', 'node tools/context.mjs archive-quarter --quarter',
    'data/archive/items/', '"archive": true', 'YYYY-MM-arc-', '3~4건', '5~10개', '5~12개', '3~5개',
    'data: archive YYYY-MM', 'data: archive YYYY-qN', '돌아보기', 'node tools/validate.mjs',
  ]) assert.ok(g.includes(must), must);
  assert.match(g, /사장님/);
  assert.match(read('bots/common.md'), /bots\/archive\.md/);
});

test('운영 안내와 README에 지난 기록', () => {
  assert.match(read('docs/operations.md'), /지난 기록/);
  assert.match(read('README.ko.md'), /지난 기록/);
  assert.match(read('README.md'), /archive/);
});
