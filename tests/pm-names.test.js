import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateReport, pmNameErrors } from '../lib/schema.js';
import { config, item, briefing, weekly } from './helpers.js';

const items = [
  item({ id: 'a1', bot: 'ai', url: 'https://example.com/a1' }),
  item({ id: 'a2', bot: 'ai', url: 'https://example.com/a2' }),
  item({ id: 'k1', bot: 'korea', url: 'https://example.com/k1' }),
  item({ id: 'o1', bot: 'ops', url: 'https://example.com/o1' }),
];
const map = new Map(items.map((x) => [x.id, x]));
const opts = { windowCount: 3, pastIdeaTitles: [] };
const note = (text) => briefing({ pmNote: text, itemIds: ['a1', 'a2', 'k1'] });

test('담당자를 부르지 않은 한마디는 그대로 통과한다', () => {
  assert.deepEqual(validateReport(note('사장님, 좋은 아침이에요! 이번 소식을 정리해 드릴게요.'), map, opts, config), []);
});

test('보고서에 그 담당자의 소식이 있으면 이름을 부를 수 있다', () => {
  assert.deepEqual(validateReport(note('사장님, 이소라 담당이 찾아온 소식부터 봐 주세요.'), map, opts, config), []);
  assert.deepEqual(validateReport(note('사장님, 이소라 담당과 최은진 담당의 소식이 같은 방향이에요.'), map, opts, config), []);
});

test('보고서에 소식이 없는 담당자를 부르면 걸린다', () => {
  const errors = validateReport(note('사장님, 박민지 담당이 찾아온 소식부터 봐 주세요.'), map, opts, config);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /박민지 담당\(사람·코칭\)이 찾아온 소식이 이 보고서에 없습니다/);
  // 기간에는 있어도 이 보고서가 고르지 않은 소식의 담당자는 부를 수 없다
  assert.equal(validateReport(note('사장님, 김지윤 담당의 소식이에요.'), map, opts, config).length, 1);
});

test('세 명 이상 부르면 걸린다', () => {
  const r = briefing({ pmNote: '사장님, 이소라 담당, 최은진 담당, 김지윤 담당이 모두 바빴어요.', itemIds: ['a1', 'k1', 'o1'] });
  const errors = validateReport(r, map, opts, config);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /담당자는 두 명까지만/);
});

test('흐름이나 아이디어의 근거 소식도 그 보고서의 소식으로 센다', () => {
  const r = weekly({
    pmNote: '사장님, 김지윤 담당이 찾아온 소식이 이번 주 흐름의 근거예요.',
    itemIds: ['a1', 'a2', 'k1'],
    trends: [{ tag: 'AI-보조', title: '흐름', body: '설명', itemIds: ['o1'] }],
  });
  assert.deepEqual(pmNameErrors(r, map, config), []);
});

test('월간 보고도 같은 검사를 받는다', () => {
  const r = { id: '2027-01-01-monthly', type: 'monthly', pmNote: '사장님, 박민지 담당의 소식이에요.', itemIds: ['a1'], flows: [], cases: [{ title: '사례', itemIds: ['k1'] }] };
  assert.equal(pmNameErrors(r, map, config).length, 1);
  assert.deepEqual(pmNameErrors({ ...r, pmNote: '사장님, 최은진 담당의 소식이에요.' }, map, config), []);
});

test('담당자 이름이 없는 설정에서는 검사하지 않는다', () => {
  const plain = { ...config, bots: config.bots.map(({ person, ...b }) => b) };
  assert.deepEqual(pmNameErrors(note('사장님, 박민지 담당의 소식이에요.'), map, plain), []);
});

test('봇 공통 규칙에 조사팀 담당자 규칙이 있다', () => {
  const guide = readFileSync(new URL('../bots/common.md', import.meta.url), 'utf8');
  assert.match(guide, /## 인물: 조사팀 담당자/);
  for (const b of config.bots.filter((x) => x.person)) assert.ok(guide.includes(`${b.name} ${b.person}`), b.person);
  assert.match(guide, /한두 명까지만/);
  assert.match(guide, /`pmNote`에만 쓰고/);
});
