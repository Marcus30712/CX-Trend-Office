import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, renderHome, renderNav } from '../app/views.js';
import { buildIndex } from '../lib/windows.js';
import { loadData } from '../tools/data-io.mjs';
import { fileURLToPath } from 'node:url';
import { config } from './helpers.js';

const fixtures = fileURLToPath(new URL('fixtures/data', import.meta.url));
const data = loadData(fixtures);
const index = buildIndex(data.itemFiles, data.reports, config, new Date('2026-12-05T09:00:00+09:00'));
const fresh = new Date('2026-12-02T09:00:00+09:00');
const home = (over = {}) => renderHome({ config, index, lastSeen: {}, industry: 'all', now: fresh, ...over });

test('escapeHtml removes markup', () => {
  const out = escapeHtml('<img onerror=x>"&\'');
  assert.ok(!out.includes('<'));
  assert.ok(!out.includes('"'));
});

test('renderHome: five bots in order', () => {
  const html = home();
  const positions = config.bots.map((b) => html.indexOf(b.name));
  assert.ok(positions.every((p) => p >= 0));
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
});

test('renderHome: bots with new findings get is-new', () => {
  const html = home();
  assert.match(html, /data-bot="ai"[^>]*class="[^"]*is-new/);
  assert.doesNotMatch(html, /data-bot="people"[^>]*class="[^"]*is-new/);
  const seen = home({ lastSeen: { ai: '2026-12-02T07:00:00+09:00' } });
  assert.doesNotMatch(seen, /data-bot="ai"[^>]*class="[^"]*is-new/);
});

test('renderHome: 9 industry chips, selected one pressed', () => {
  const html = home({ industry: 'travel' });
  assert.equal((html.match(/data-industry=/g) || []).length, 9);
  assert.match(html, /data-industry="travel" aria-pressed="true"/);
  assert.match(html, /data-industry="all" aria-pressed="false"/);
});

test('renderHome: feed cards show kind, date, headline and counts', () => {
  const html = home();
  assert.match(html, /이번 주 트렌드/);
  assert.match(html, /수요일 브리핑/);
  assert.match(html, /12월 2일/);
  assert.match(html, /AI 상담 보조가 이커머스에서 먼저 퍼지고 있어요/);
  assert.match(html, /새 소식 5 · 만들 것 1/);
  assert.match(html, /href="#\/reports\/2026-12-02-briefing"/);
});

test('renderHome: industry filter hides other reports', () => {
  const html = home({ industry: 'telecom' });
  assert.doesNotMatch(html, /2026-12-02-briefing/);
  assert.match(html, /이 산업의 보고서는 아직 없어요/);
});

test('renderHome: stale banner only after 26 hours', () => {
  assert.doesNotMatch(home(), /최근 수집 없음/);
  const late = home({ now: new Date('2026-12-04T09:00:00+09:00') });
  assert.match(late, /최근 수집 없음 \(마지막: 12월 2일\)/);
});

test('renderHome: empty state when no index or no reports', () => {
  for (const idx of [null, buildIndex([], [], config, fresh)]) {
    const html = home({ index: idx });
    assert.match(html, /아직 첫 보고서가 없어요\. 봇들이 매일 아침 7시쯤 조사를 시작해요\./);
  }
});

test('renderHome: headline markup is escaped', () => {
  const evil = structuredClone(index);
  evil.reports[0].headline = '<script>alert(1)</script>';
  const html = home({ index: evil });
  assert.ok(!html.includes('<script>alert(1)'));
});

test('renderNav marks the active tab', () => {
  const html = renderNav('ideas');
  for (const label of ['홈', '보고서', '산업 서랍', '아이디어']) assert.ok(html.includes(label));
  assert.match(html, /href="#\/ideas"[^>]*aria-current="page"/);
});
