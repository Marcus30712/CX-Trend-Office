import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const guide = readFileSync(new URL('../bots/translate.md', import.meta.url), 'utf8');
const ops = readFileSync(new URL('../docs/operations.md', import.meta.url), 'utf8');

test('번역 봇 지시문: 이름표, 호칭, 한 번에 25개, 엄격 검사, 영어 폴더만', () => {
  for (const s of ['PM Min Somin', 'Lee Sora', 'Kim Jiyoon', 'Park Minji', 'Choi Eunjin', 'Sarah Jensen', 'Xun Yu', 'Guo Jia', 'Jia Xu', 'Boss',
    '--max 25', '--strict-en', 'data/en/', '"_source"', '한국어 원본은 절대 고치지 않는다', 'data/posts/']) assert.ok(guide.includes(s), s);
});

test('운영 안내: 번역 예약 작업이 적혀 있다', () => {
  assert.match(ops, /CX 오피스 – 영어 번역/);
  assert.match(ops, /09:23, 15:23, 21:23/);
  assert.match(ops, /bots\/translate\.md/);
});
