import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import {
  renderReport, renderReports, renderDrawers, renderDrawer, renderBot, renderIdeas,
} from '../app/views.js';
import { allIdeas } from '../lib/feed.js';
import { loadData } from '../tools/data-io.mjs';
import { config } from './helpers.js';

const data = loadData(fileURLToPath(new URL('fixtures/data', import.meta.url)));
const byId = new Map(data.items.map((it) => [it.id, it]));
const briefing = data.reports.find((r) => r.type === 'briefing');
const weekly = data.reports.find((r) => r.type === 'weekly');

test('renderReport briefing: items with summary, source link, industry; ideas section', () => {
  const html = renderReport(briefing, byId, config);
  assert.match(html, /AI 상담 보조가 이커머스에서 먼저 퍼지고 있어요/);
  const first = byId.get(briefing.itemIds[0]);
  assert.ok(html.includes(first.title));
  assert.ok(html.includes(first.summary));
  assert.ok(html.includes(`<a href="${first.url}" target="_blank" rel="noopener">`));
  assert.match(html, /이커머스·패션/);
  assert.match(html, /만들어 볼 것/);
  assert.match(html, /AI 답변 검수 연습장/);
});

test('renderReport briefing with no items says so', () => {
  const html = renderReport({ ...briefing, itemIds: [] }, byId, config);
  assert.match(html, /이번에는 새 소식이 거의 없었어요/);
});

test('renderReport weekly: trends with source links, ideas, industry summary', () => {
  const html = renderReport(weekly, byId, config);
  assert.match(html, /AI 보조의 확산/);
  assert.ok(html.includes(byId.get(weekly.trends[0].itemIds[0]).url));
  assert.match(html, /번아웃 체크 카드/);
  assert.match(html, /성수기 인력 계산기/);
  assert.match(html, /여행·OTA/);
  assert.match(html, /성수기 인력 준비가 화제/);
});

test('renderReport: missing report', () => {
  const html = renderReport(undefined, byId, config);
  assert.match(html, /보고서를 찾을 수 없어요/);
  assert.match(html, /href="#\/"/);
});

test('renderReport: javascript urls never become links', () => {
  const evil = new Map(byId);
  const id = briefing.itemIds[0];
  evil.set(id, { ...byId.get(id), url: 'javascript:alert(1)' });
  assert.ok(!renderReport(briefing, evil, config).includes('javascript:'));
});

test('renderReports lists all reports newest first', () => {
  const index = { reports: [
    { id: 'w', type: 'weekly', date: '2026-12-05', headline: 'W', itemCount: 1, ideaCount: 2, industries: [] },
    { id: 'b', type: 'briefing', date: '2026-12-02', headline: 'B', itemCount: 3, ideaCount: 1, industries: [] },
  ] };
  const html = renderReports(index);
  assert.ok(html.indexOf('#/reports/w') < html.indexOf('#/reports/b'));
});

test('renderDrawers: 8 industries with counts', () => {
  const html = renderDrawers(config, data.items);
  assert.equal((html.match(/href="#\/drawers\//g) || []).length, 8);
  assert.match(html, /이커머스·패션[\s\S]*?3건/);
  assert.match(html, /게임[\s\S]*?0건/);
});

test('renderDrawer: newest first, empty message', () => {
  const html = renderDrawer('ecommerce', data.items, config);
  const ids = ['2026-12-02-ai-01', '2026-12-01-ai-01'].map((id) => html.indexOf(byId.get(id).title));
  assert.ok(ids[0] >= 0 && ids[0] < ids[1]);
  assert.match(renderDrawer('gaming', data.items, config), /아직 이 서랍은 비어 있어요/);
});

test('renderBot: researcher shows topics and recent items; editor shows reports', () => {
  const ai = renderBot('ai', data.items, data.reports, config);
  assert.match(ai, /AI·자동화/);
  assert.match(ai, /AI 상담, 챗봇/);
  assert.ok(ai.includes(byId.get('2026-12-02-ai-01').title));
  assert.ok(!ai.includes(byId.get('2026-12-01-ops-01').title));
  const editor = renderBot('editor', data.items, data.reports, config);
  assert.match(editor, /#\/reports\/2026-12-05-weekly/);
  assert.match(renderBot('nobody', data.items, data.reports, config), /봇을 찾을 수 없어요/);
});

test('renderIdeas: newest first with report link', () => {
  const html = renderIdeas(allIdeas(data.reports));
  assert.ok(html.indexOf('번아웃 체크 카드') < html.indexOf('AI 답변 검수 연습장'));
  assert.match(html, /href="#\/reports\/2026-12-02-briefing"/);
  assert.match(renderIdeas([]), /아직 아이디어가 없어요/);
});

test('renderReport: PM face and pmNote at the top', () => {
  const html = renderReport(briefing, byId, config);
  const face = html.indexOf('assets/pm/face.jpg');
  assert.ok(face >= 0 && face < html.indexOf('핵심 소식'));
  assert.ok(html.indexOf(briefing.pmNote) < html.indexOf('핵심 소식'));
});

test('renderIdeas shows the thinking pose; editor page shows the face', () => {
  assert.match(renderIdeas(allIdeas(data.reports)), /assets\/pm\/ideas\.jpg/);
  assert.match(renderBot('editor', data.items, data.reports, config), /assets\/pm\/face\.jpg/);
});

test('renderReport: pmNote uses callName', () => {
  const html = renderReport(briefing, byId, config, '팀장님');
  assert.match(html, /팀장님, 좋은 아침이에요!/);
});
