import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasHangul, overlay, missingPaths, checkOverlay, sameNumbers } from '../lib/i18n.js';

const src = {
  id: 'r1', url: 'https://a.example/x', headline: '한 줄 제목',
  themes: [{ title: '첫째', body: '첫 몸' }, { title: '둘째', body: '둘 몸', tags: ['ai'] }],
  count: 3,
};

test('hasHangul', () => {
  assert.equal(hasHangul('abc 가'), true);
  assert.equal(hasHangul('abc'), false);
  assert.equal(hasHangul(42), false);
});

test('overlay: 한글 문자열 자리만 영어로 바꾸고 나머지는 원본', () => {
  const en = { _source: 'x', headline: 'Headline', url: 'https://evil.example', themes: [{}, { body: 'Second body' }] };
  const out = overlay(src, en);
  assert.equal(out.headline, 'Headline');
  assert.equal(out.url, 'https://a.example/x');
  assert.equal(out.themes[1].body, 'Second body');
  assert.equal(out.themes[0].title, '첫째');
  assert.deepEqual(out.themes[1].tags, ['ai']);
  assert.equal('_source' in out, false);
  assert.equal(src.headline, '한 줄 제목', '원본은 그대로');
});

test('overlay: 영어 파일이 없으면 원본 그대로', () => {
  assert.deepEqual(overlay(src, null), src);
});

test('missingPaths: 번역이 빠진 한글 자리', () => {
  assert.deepEqual(missingPaths(src, { headline: 'H', themes: [{ title: 'A', body: 'B' }, { title: 'C' }] }), ['themes[1].body']);
});

test('sameNumbers: 숫자는 그대로, 만·억은 바꾼 표기도 인정', () => {
  assert.equal(sameNumbers('매출의 12~15%', 'about 12-15% of revenue'), true);
  assert.equal(sameNumbers('매출의 12~15%', 'about 12-16% of revenue'), false);
  assert.equal(sameNumbers('300만 명', '3 million people'), true);
  assert.equal(sameNumbers('300만 명', '300 million people'), false);
  assert.equal(sameNumbers('2억 원', '200 million won'), true);
  assert.equal(sameNumbers('1,200건', '1,200 cases'), true);
  assert.equal(sameNumbers('4만 명', '40,000 people'), true);
  assert.equal(sameNumbers('2.5배', '2.5 times'), true);
  assert.equal(sameNumbers('2026년 11월', 'November 2026'), true);
});

test('checkOverlay: 구조를 새로 만들거나 한글을 남기면 오류', () => {
  const bad = checkOverlay(src, { _source: 'h', url: 'x', headline: '영어 아님', themes: [{ title: 'A', body: 'B' }, { title: 'C', body: 'D' }] }, { hash: 'h' });
  assert.ok(bad.errors.some((e) => e.includes('url')), bad.errors.join('\n'));
  assert.ok(bad.errors.some((e) => e.includes('headline')), bad.errors.join('\n'));
  const ok = checkOverlay(src, { _source: 'h', headline: 'H', themes: [{ title: 'A', body: 'B' }, { title: 'C', body: 'D' }] }, { hash: 'h' });
  assert.deepEqual(ok, { errors: [], stale: false, missing: [] });
  assert.equal(checkOverlay(src, { _source: 'old', headline: 'H' }, { hash: 'h' }).stale, true);
});

test('checkOverlay: 숫자가 달라지면 오류', () => {
  const s = { summary: 'AI 몫은 12~15%였다.' };
  const r = checkOverlay(s, { _source: 'h', summary: 'AI share was 12-16%.' }, { hash: 'h' });
  assert.ok(r.errors.some((e) => e.includes('summary')), r.errors.join('\n'));
});

test('overlay: 숫자가 다르거나 한글이 섞인 영어는 쓰지 않고 원본', () => {
  const s = { a: 'AI 몫은 12~15%였다.', b: '세 번째 문장' };
  const out = overlay(s, { a: 'AI share was 12-16%.', b: '한글 English' });
  assert.equal(out.a, s.a);
  assert.equal(out.b, s.b);
});

test('sameNumbers: 실제 데이터에 나오는 모양 (검토 1)', () => {
  const ok = [
    ['5G 상담', '5G support'], ['B2C 고객', 'B2C customers'], ['GPT-4o 도입', 'adopting GPT-4o'], ['응답 100ms', 'a 100ms response'],
    ['1억 6,700만 달러', '$167 million'], ['1만 2천 명', '12,000 people'],
    ['185만~214만 명', '1.85-2.14 million people'], ['433억~505억 달러', '$43.3-50.5 billion'],
    ['2026-12-02 발표', 'announced Dec 2, 2026'], ['12월 2일', 'December 2'], ['3배', '3x'],
  ];
  for (const [ko, en] of ok) assert.equal(sameNumbers(ko, en), true, `${ko} → ${en}`);
  const bad = [['3월 시장', 'the market'], ['12월 감소', 'a decline'], ['3명', '3 million people'], ['1억 6,700만 달러', '$1.67 million']];
  for (const [ko, en] of bad) assert.equal(sameNumbers(ko, en), false, `${ko} → ${en}`);
});

test('overlay: 목록은 id로 짝짓고, 길이가 달라진 묵은 목록은 쓰지 않는다 (검토 2)', () => {
  const src = { items: [{ id: 'a', title: '가' }, { id: 'b', title: '나' }] };
  assert.deepEqual(overlay(src, { items: [{ id: 'b', title: 'B' }, { id: 'a', title: 'A' }] }).items.map((x) => x.title), ['A', 'B']);
  const grown = { list: [{ t: '새 첫째' }, { t: '첫째' }, { t: '둘째' }] };
  assert.deepEqual(overlay(grown, { list: [{ t: 'First' }, { t: 'Second' }] }).list.map((x) => x.t), ['새 첫째', '첫째', '둘째']);
  assert.deepEqual(checkOverlay(src, { _source: 'h', items: [{ id: 'b', title: 'B' }, { id: 'a', title: 'A' }] }, { hash: 'h' }).errors, []);
  assert.ok(checkOverlay(src, { _source: 'h', items: [{ id: 'zz', title: 'Z' }] }, { hash: 'h' }).errors.some((e) => e.includes('zz')));
});
