import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { reportMarkdown } from '../app/markdown.js';
import { renderReport } from '../app/views.js';
import { loadData } from '../tools/data-io.mjs';
import { config } from './helpers.js';

const data = loadData(fileURLToPath(new URL('fixtures/data', import.meta.url)));
const byId = new Map(data.items.map((it) => [it.id, it]));
const get = (type) => data.reports.find((r) => r.type === type);

test('monthly markdown: title, flows, cases, sources; no pmNote', () => {
  const m = get('monthly');
  const md = reportMarkdown(m, byId, config);
  assert.ok(md.startsWith('# 12월 월간 보고 — 12월: AI 보조가 상담 현장의 기본이 되다\n'), md.slice(0, 80));
  assert.match(md, /기간: 2026-12-01 ~ 2026-12-31/);
  assert.match(md, /## 이번 달 흐름/);
  assert.match(md, /### AI 보조의 확산 \(AI-보조\) — 1주 중 1주/);
  assert.match(md, /## 산업별 변화\n\n- 이커머스·패션: AI 보조가 가장 빨리 퍼진 곳/);
  assert.match(md, /## 강의에 쓸 사례/);
  assert.match(md, /## 출처\n/);
  const it = byId.get('2026-12-01-ai-01');
  assert.ok(md.includes(`- [${it.title}](${it.url}) — ${it.source}, ${it.published}`));
  assert.ok(!md.includes(m.pmNote));
  // 출처는 한 번씩만
  assert.equal(md.split(it.url).length - 1, 1);
});

test('monthly markdown with statuses: grouped sections with previous counts', () => {
  const m = get('monthly');
  const f = { ...m.flows[0], status: 'rising', weeks: 3, total: 4, prevWeeks: 1, prevTotal: 5 };
  const md = reportMarkdown({ ...m, flows: [f] }, byId, config);
  assert.match(md, /## 떠오른 흐름 ▲/);
  assert.match(md, /4주 중 3주 \(지난달 5주 중 1주\)/);
});

test('weekly and briefing markdown', () => {
  const w = reportMarkdown(get('weekly'), byId, config);
  assert.match(w, /^# 이번 주 트렌드 — /);
  assert.match(w, /## 이번 주 흐름/);
  assert.match(w, /## 만들어 볼 것/);
  const b = reportMarkdown(get('briefing'), byId, config);
  assert.match(b, /^# 수요일 브리핑 — /);
  assert.match(b, /## 핵심 소식/);
});

test('link text and url are made safe for markdown', () => {
  const it = { ...byId.get('2026-12-01-ai-01'), title: 'A [B]\nC', url: 'https://x.com/a)b' };
  const map = new Map(byId); map.set(it.id, it);
  const md = reportMarkdown(get('monthly'), map, config);
  assert.ok(md.includes('[A \\[B\\] C](https://x.com/a%29b)'), md);
});

test('report screen has the copy button', () => {
  assert.match(renderReport(get('monthly'), byId, config), /id="copy-md"/);
  assert.match(renderReport(get('briefing'), byId, config), /문서용 복사/);
});
