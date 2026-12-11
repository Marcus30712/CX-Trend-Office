import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('링크드인 지시문: 개수·종류·말투·빈칸·잠그기·CX 2회차', () => {
  const g = read('bots/linkedin.md');
  for (const s of ['2개', '`insight`', '`question`', '60~120', '[one line from my experience]', 'node tools/seal-linkedin.mjs',
    '상투어', '"replay"', 'config/office.json', '억지로', '저장소 **밖**', 'Boss', '80~140', '`krItemId`', '`krUrl`', '한국 시장']) assert.ok(g.includes(s), s);
});

test('주간 보고 지시문에 링크드인 단계', () => {
  assert.match(read('bots/weekly.md'), /bots\/linkedin\.md/);
});

test('운영 안내에 링크드인 초안', () => {
  assert.match(read('docs/operations.md'), /LinkedIn/);
});
