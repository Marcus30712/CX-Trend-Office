import { test } from 'node:test';
import { paragraphs } from '../lib/text.js';
import assert from 'node:assert/strict';
import { escapeHtml, renderHome, renderNav, reportKind } from '../app/views.js';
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

test('renderHome: research bots in config order', () => {
  const html = home();
  const team = html.slice(html.indexOf('class="bots"'));
  const positions = config.bots.filter((b) => b.id !== 'editor').map((b) => team.indexOf(b.name));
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
    assert.match(html, /아직 첫 보고서가 없어요\. 봇들이 매일 아침 6시 40분쯤 조사를 시작해요\./);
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

// 주간 보고가 가장 최근인 상황 (월간 픽스처는 빼고 본다)
const weeklyIndex = () => ({ ...index, reports: index.reports.filter((r) => r.type !== 'monthly') });

test('renderHome: PM card first, with pose art, note and report link', () => {
  const index = weeklyIndex();
  const latestReport = { ...data.reports.find((r) => r.id === index.reports[0].id) };
  const html = renderHome({ config, index, lastSeen: {}, industry: 'all', now: fresh, latestReport });
  const card = html.indexOf('class="pm-card"');
  assert.ok(card >= 0 && card < html.indexOf('class="bots"'));
  assert.match(html, /<img[^>]*src="assets\/pm\/weekly\.jpg"[^>]*alt="[^"]+"[^>]*onerror="this\.remove\(\)"/);
  assert.match(html, /민소민 PM/);
  for (const part of paragraphs(latestReport.pmNote)) assert.ok(html.includes(`<p>${part}</p>`), part);
  assert.match(html, /href="#\/reports\/2026-12-05-weekly"/);
});

test('renderHome: research team has 5 bots, no editor ring', () => {
  const html = home();
  assert.match(html, /조사팀/);
  assert.equal((html.match(/data-bot=/g) || []).length, 5);
  assert.doesNotMatch(html, /data-bot="editor"/);
});

test('renderHome: pmNote markup is escaped', () => {
  const latestReport = { ...data.reports[0], id: index.reports[0].id, pmNote: '<script>x</script>' };
  const html = renderHome({ config, index, lastSeen: {}, industry: 'all', now: fresh, latestReport });
  assert.ok(!html.includes('<script>x'));
});

test('renderHome: stale card shows no report-type label', () => {
  const html = renderHome({ config, index, lastSeen: {}, industry: 'all', now: new Date('2026-12-04T09:00:00+09:00'), latestReport: null });
  const card = html.slice(html.indexOf('class="pm-card"'), html.indexOf('</section>'));
  assert.match(card, /assets\/pm\/alert\.jpg/);
  assert.doesNotMatch(card, /이번 주 트렌드|브리핑/);
});

test('renderHome: PM card uses callName, escaped', () => {
  const index = weeklyIndex();
  const latestReport = { ...data.reports.find((r) => r.id === index.reports[0].id) };
  const html = renderHome({ config, index, lastSeen: {}, industry: 'all', now: fresh, latestReport, callName: '민수님' });
  assert.match(html, /민수님, 한 주 수고 많으셨어요!/);
  const evil = renderHome({ config, index, lastSeen: {}, industry: 'all', now: fresh, latestReport, callName: '<b>님' });
  assert.ok(evil.includes('&lt;b&gt;님, 한 주'));
});

test('renderHome: latest monthly report → trophy pose and "12월 월간 보고" label', () => {
  const latestReport = data.reports.find((r) => r.type === 'monthly');
  const html = renderHome({ config, index, lastSeen: {}, industry: 'all', now: fresh, latestReport });
  assert.match(html, /src="assets\/pm\/weekly\.jpg"/);
  assert.match(html, /민소민 PM · 12월 월간 보고/);
  assert.match(html, /<span class="meta">12월 월간 보고 · 1월 1일<\/span>/);
  assert.equal(reportKind({ type: 'quarterly', date: '2027-01-01', period: { from: '2026-10-01', to: '2026-12-31' } }), '2026년 4분기 보고');
  assert.equal(reportKind({ type: 'monthly', date: '2027-01-01' }), '12월 월간 보고');
});
