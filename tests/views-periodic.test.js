import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { renderReport } from '../app/views.js';
import { loadData } from '../tools/data-io.mjs';
import { config } from './helpers.js';

const data = loadData(fileURLToPath(new URL('fixtures/data', import.meta.url)));
const byId = new Map(data.items.map((it) => [it.id, it]));
const monthly = data.reports.find((r) => r.type === 'monthly');
const f0 = monthly.flows[0];
const flow = (tag, status, weeks, prevWeeks, over = {}) => ({ ...f0, tag, status, weeks, total: 4, prevWeeks, prevTotal: 5, title: `제목 ${tag}`, ...over });
const withFlows = (flows, over = {}) => ({ ...monthly, flows, ...over });

test('monthly: rising / steady / cooling sections in order, empty ones hidden', () => {
  const html = renderReport(withFlows([flow('B-흐름', 'steady', 2, 3), flow('A-흐름', 'rising', 3, 1), flow('C-흐름', 'cooling', 0, 3, { itemIds: [] })]), byId, config);
  const r = html.indexOf('떠오른 흐름'); const s = html.indexOf('이어진 흐름'); const c = html.indexOf('식은 흐름');
  assert.ok(r > 0 && s > r && c > s, `${r} ${s} ${c}`);
  assert.match(html, /4주 중 3주/);
  assert.match(html, /지난달 5주 중 1주/);
  assert.match(html, /class="flow-tag">A-흐름</);
  const onlyRising = renderReport(withFlows([flow('A-흐름', 'rising', 3, 1)]), byId, config);
  assert.doesNotMatch(onlyRising, /식은 흐름|이어진 흐름/);
});

test('monthly: no comparison → one section and a note', () => {
  const html = renderReport(monthly, byId, config);
  assert.match(html, /이번 달 흐름/);
  assert.match(html, /지난달 비교 없음/);
  assert.doesNotMatch(html, /떠오른 흐름/);
  assert.match(html, /1주 중 1주/);
});

test('monthly: industry changes, cases, items, weekly links, label', () => {
  const html = renderReport(monthly, byId, config);
  assert.match(html, /12월 월간 보고 · 1월 1일/);
  assert.match(html, /산업별 변화/);
  assert.match(html, /AI 보조가 가장 빨리 퍼진 곳/);
  assert.match(html, /강의에 쓸 사례/);
  assert.match(html, /이커머스 AI 답변 추천/);
  assert.match(html, /핵심 소식/);
  assert.match(html, /href="#\/reports\/2026-12-05-weekly"/);
  assert.doesNotMatch(html, /만들어 볼 것/);
});

test('quarterly: wording uses 분기', () => {
  const q = { ...withFlows([flow('A-흐름', 'rising', 3, 1)]), type: 'quarterly', id: '2027-01-01-quarterly', period: { from: '2026-10-01', to: '2026-12-31' } };
  const html = renderReport(q, byId, config);
  assert.match(html, /2026년 4분기 보고/);
  assert.match(html, /지난 분기 5주 중 1주/);
});

test('monthly: user text is escaped', () => {
  const evil = '<script>x</script>';
  const html = renderReport(withFlows([flow('A-흐름', 'rising', 3, 1, { title: evil, body: evil })], {
    cases: [{ title: evil, body: evil, itemIds: [] }], industryChanges: { ecommerce: evil },
  }), byId, config);
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('report row for monthly: no idea count', async () => {
  const { renderReportRow } = await import('../app/views.js');
  const html = renderReportRow({ id: '2027-01-01-monthly', type: 'monthly', date: '2027-01-01', period: monthly.period, headline: 'h', itemCount: 3, ideaCount: 0 });
  assert.match(html, /흐름 변화 · 근거 소식 3/);
  assert.doesNotMatch(html, /만들 것/);
});
