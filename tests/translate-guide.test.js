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

test('쓴 글은 영어판과 함께 올린다: 영어 화면에 한국어가 보이는 시간이 없게', () => {
  const read = (n) => readFileSync(new URL(`../bots/${n}.md`, import.meta.url), 'utf8');
  const common = read('common');
  const finish = common.slice(common.indexOf('## 끝내기'), common.indexOf('## 실패했을 때'));
  assert.ok(finish.indexOf('영어판을 먼저') >= 0 && finish.indexOf('영어판을 먼저') < finish.indexOf('validate.mjs'), '끝내기: 검사하고 올리기 전에 영어판부터');
  assert.match(finish, /`bots\/translate\.md`의 "함께 올리기"/);
  // 올리는 단계마다 영어판을 다시 짚어 준다
  for (const n of ['collect', 'briefing', 'weekly', 'advice', 'monthly', 'quarterly', 'archive']) {
    const step = read(n).split('\n').find((l) => l.includes('`bots/common.md`의 "끝내기"'));
    assert.ok(step?.includes('영어판'), n);
  }
  const together = guide.slice(guide.indexOf('## 함께 올리기'), guide.indexOf('## 순서'));
  for (const must of ['방금 쓴 파일만', '--strict-en', '한국어 원본은 고치지 않는다', '09:10', '한국어만 먼저 올린다']) assert.ok(together.includes(must), must);
  assert.ok(read('interview').includes('영어판은 만들지 않는다'), '잠긴 면접 자문은 번역하지 않는다');
});
