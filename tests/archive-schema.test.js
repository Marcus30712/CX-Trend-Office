import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateArchiveItem, validateReport, pmNameErrors } from '../lib/schema.js';
import { config, item } from './helpers.js';

const arc = (over = {}) => item({
  id: '2026-01-arc-ai-01', archive: true, published: '2026-01-14', collected: '2026-12-08',
  url: 'https://example.com/arc-1', bot: 'ai', ...over,
});

test('지난 소식: 정상이면 통과하고, 60일 규칙은 적용하지 않는다', () => {
  assert.deepEqual(validateArchiveItem(arc(), '2026-01', config), []);
});

test('지난 소식: 발행일이 그 달 밖이면 걸린다', () => {
  assert.match(validateArchiveItem(arc({ published: '2026-02-01' }), '2026-01', config).join(), /발행일이 2026-01 안이 아닙니다/);
  assert.match(validateArchiveItem(arc({ published: '2025-12-31' }), '2026-01', config).join(), /발행일이 2026-01 안이 아닙니다/);
});

test('지난 소식: archive 표시와 id 모양', () => {
  assert.match(validateArchiveItem(arc({ archive: undefined }), '2026-01', config).join(), /archive: true/);
  assert.match(validateArchiveItem(arc({ id: '2026-01-ai-01' }), '2026-01', config).join(), /지난 소식 id 모양/);
  assert.match(validateArchiveItem(arc({ id: '2026-02-arc-ai-01' }), '2026-01', config).join(), /지난 소식 id 모양/);
  assert.match(validateArchiveItem(arc({ id: '2026-01-arc-ops-01' }), '2026-01', config).join(), /지난 소식 id 모양/, 'id의 봇과 bot 칸이 달라도 걸린다');
});

test('지난 소식: 글로벌 BPO는 대륙 꼬리표가 필요하다', () => {
  const g = arc({ id: '2026-01-arc-global-01', bot: 'global', industries: ['common'] });
  assert.match(validateArchiveItem(g, '2026-01', config).join(), /대륙 꼬리표가 없습니다/);
  assert.deepEqual(validateArchiveItem({ ...g, regions: ['apac'] }, '2026-01', config), []);
});

// --- 돌아보기 ---
const janItems = Array.from({ length: 8 }, (_, i) => arc({ id: `2026-01-arc-ai-0${i + 1}`, url: `https://example.com/j${i}`, published: `2026-01-1${i}` }));
const febItem = arc({ id: '2026-02-arc-ai-01', published: '2026-02-03', url: 'https://example.com/f1' });
const byId = new Map([...janItems, febItem].map((x) => [x.id, x]));
const ids = janItems.map((x) => x.id);
const theme = (n) => ({ title: `흐름 ${n}`, body: '설명입니다.', itemIds: [ids[n]] });
const review = (over = {}) => ({
  id: '2026-01-review', type: 'review', scope: 'month', archive: true,
  period: { from: '2026-01-01', to: '2026-01-31' }, date: '2026-01-31', createdAt: '2026-12-08T14:30:00+09:00',
  headline: '1월: AI 상담이 늘었어요', pmNote: '사장님, 1월을 돌아보면 AI 상담이 크게 늘었어요.',
  themes: [theme(0), theme(1), theme(2)], itemIds: ids.slice(0, 5), industrySummary: {}, regionSummary: {}, sourceReports: [],
  ...over,
});
const check = (r, opts = {}) => validateReport(r, byId, { pastIdeaTitles: [], ...opts }, config);

test('월간 돌아보기: 정상이면 통과', () => {
  assert.deepEqual(check(review()), []);
});

test('월간 돌아보기: 모양과 개수', () => {
  assert.match(check(review({ archive: false })).join(), /archive: true/);
  assert.match(check(review({ id: '2026-1-review' })).join(), /돌아보기 id/);
  assert.match(check(review({ period: { from: '2026-01-01', to: '2026-01-30' } })).join(), /기간\(period\)이 틀립니다/);
  assert.match(check(review({ date: '2026-01-30' })).join(), /date는 기간 마지막 날/);
  assert.match(check(review({ themes: [theme(0), theme(1)] })).join(), /흐름은 3~5개/);
  assert.match(check(review({ itemIds: ids.slice(0, 4) })).join(), /대표 소식은 5~10개/);
  assert.match(check(review({ themes: [theme(0), theme(1), { title: '흐름', body: '설명', itemIds: [] }] })).join(), /흐름에 근거 소식이 없습니다/);
});

test('월간 돌아보기: 근거는 그 달 지난 소식만', () => {
  assert.match(check(review({ itemIds: [...ids.slice(0, 4), febItem.id] })).join(), /기간 밖 소식/);
  assert.match(check(review({ itemIds: [...ids.slice(0, 4), 'nope'] })).join(), /없는 소식/);
});

test('분기 돌아보기: 개수와 월간 돌아보기 묶음', () => {
  const q = (over = {}) => review({
    id: '2026-q1-review', scope: 'quarter', period: { from: '2026-01-01', to: '2026-03-31' }, date: '2026-03-31',
    sourceReports: ['2026-01-review', '2026-02-review', '2026-03-review'], itemIds: [...ids.slice(0, 5), febItem.id], ...over,
  });
  const months = ['2026-01-review', '2026-02-review', '2026-03-review'];
  assert.deepEqual(check(q(), { monthReviewIds: months }), []);
  assert.match(check(q({ sourceReports: ['2026-01-review'] }), { monthReviewIds: months }).join(), /그 분기 월간 돌아보기 세 개/);
  assert.match(check(q(), { monthReviewIds: months.slice(0, 2) }).join(), /2026-03-review/);
  assert.match(check(q({ itemIds: [...ids.slice(0, 7), febItem.id, ids[7], ids[0], ids[1], ids[2], ids[3]] }), { monthReviewIds: months }).join(), /대표 소식은 5~12개/);
});

test('돌아보기 한마디의 담당자 이름은 흐름 근거까지 센다', () => {
  const r = review({ pmNote: '사장님, 김지윤 담당이 찾은 소식이 1월의 핵심이에요.' });
  assert.equal(pmNameErrors(r, byId, config).length, 1);
  const opsItem = arc({ id: '2026-01-arc-ops-01', bot: 'ops', url: 'https://example.com/o' });
  const m = new Map([...byId, [opsItem.id, opsItem]]);
  assert.deepEqual(pmNameErrors({ ...r, themes: [...r.themes, { title: 't', body: 'b', itemIds: [opsItem.id] }] }, m, config), []);
});

test('돌아보기: 산업별과 대륙별 한 줄의 이름은 목록 안의 것', () => {
  assert.match(check(review({ industrySummary: { 이커머스: '한 줄' } })).join(), /알 수 없는 산업 이커머스/);
  assert.match(check(review({ regionSummary: { asia: '한 줄' } })).join(), /알 수 없는 대륙 asia/);
});
