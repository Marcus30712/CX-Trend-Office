import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportKind, renderReportRow, renderReport } from '../app/views.js';
import { reportMarkdown } from '../app/markdown.js';
import { config, item } from './helpers.js';

const it1 = item({ id: '2026-01-arc-global-01', archive: true, bot: 'global', regions: ['apac'], industries: ['common'], published: '2026-01-12', collected: '2026-12-08', url: 'https://example.com/g1', title: '필리핀 BPO 고용 증가', summary: '요약 문장입니다.' });
const it2 = item({ id: '2026-01-arc-ai-01', archive: true, published: '2026-01-20', collected: '2026-12-08', url: 'https://example.com/a1', title: 'AI 상담 확대', summary: '두 번째 요약.' });
const byId = new Map([it1, it2].map((x) => [x.id, x]));
const jan = {
  id: '2026-01-review', type: 'review', scope: 'month', archive: true, period: { from: '2026-01-01', to: '2026-01-31' }, date: '2026-01-31',
  headline: '1월: 해외 거점이 넓어졌어요', pmNote: '사장님, 1월을 돌아보면 해외 거점 소식이 많았어요.',
  themes: [{ title: '아시아 거점 확대', body: '필리핀과 인도에서 채용이 늘었습니다.', itemIds: [it1.id] }],
  itemIds: [it1.id, it2.id], industrySummary: { common: '업계 전반 소식' }, regionSummary: { apac: '필리핀 중심' }, sourceReports: [],
};
const q1 = { ...jan, id: '2026-q1-review', scope: 'quarter', period: { from: '2026-01-01', to: '2026-03-31' }, date: '2026-03-31', headline: '1분기', sourceReports: ['2026-01-review', '2026-02-review', '2026-03-review'] };

test('종류 이름: 월간과 분기 돌아보기', () => {
  assert.equal(reportKind(jan), '1월 돌아보기');
  assert.equal(reportKind(q1), '1분기 돌아보기');
});

test('목록 줄: 지난 기록 표시와 소식 수', () => {
  const row = renderReportRow({ id: jan.id, type: 'review', scope: 'month', archive: true, period: jan.period, date: jan.date, headline: jan.headline, itemCount: 2 });
  assert.match(row, /<span class="meta">1월 돌아보기 · 1월 31일 <span class="badge-archive">지난 기록<\/span><\/span>/);
  assert.match(row, /<span class="counts">돌아본 소식 2<\/span>/);
});

test('돌아보기 화면: 한마디, 흐름, 대표 소식, 산업별과 대륙별', () => {
  const html = renderReport(jan, byId, config);
  assert.match(html, /지난 기록/);
  const order = ['사장님, 1월을 돌아보면', '이 달의 흐름', '아시아 거점 확대', '대표 소식', '필리핀 BPO 고용 증가', '산업별 한 줄', '업계 전반 소식', '대륙별 한 줄', '필리핀 중심'];
  const pos = order.map((t) => html.indexOf(t));
  assert.ok(pos.every((p) => p >= 0), JSON.stringify(pos));
  assert.deepEqual([...pos].sort((a, b) => a - b), pos);
  assert.match(html, /<span class="tag region">아시아·태평양<\/span>/);
});

test('분기 돌아보기: 모은 월간 돌아보기 링크', () => {
  const html = renderReport(q1, byId, config);
  assert.match(html, /이 분기의 흐름/);
  assert.match(html, /<a href="#\/reports\/2026-01-review">1월 돌아보기<\/a>/);
  assert.match(html, /<a href="#\/reports\/2026-03-review">3월 돌아보기<\/a>/);
});

test('지난 소식을 아직 못 불러와도 화면이 깨지지 않는다', () => {
  const html = renderReport(jan, new Map(), config);
  assert.match(html, /아시아 거점 확대/);
  assert.doesNotMatch(html, /대표 소식/);
});

test('문서용 복사: 돌아보기도 글로 바뀐다', () => {
  const md = reportMarkdown(jan, byId, config);
  assert.match(md, /^# 1월 돌아보기 — 1월: 해외 거점이 넓어졌어요/);
  assert.match(md, /기간: 2026-01-01 ~ 2026-01-31/);
  assert.match(md, /## 이 달의 흐름\n\n### 아시아 거점 확대\n\n필리핀과 인도에서 채용이 늘었습니다\./);
  assert.match(md, /## 대표 소식/);
  assert.match(md, /- 아시아·태평양: 필리핀 중심/);
  assert.match(md, /\[필리핀 BPO 고용 증가\]\(https:\/\/example\.com\/g1\)/);
});

test('PM 화면 목록에서도 분기 돌아보기와 지난 기록 표시', async () => {
  const { renderBot } = await import('../app/views.js');
  const html = renderBot('editor', [], [q1], config);
  assert.match(html, /1분기 돌아보기 · 3월 31일 <span class="badge-archive">지난 기록<\/span>/);
});
