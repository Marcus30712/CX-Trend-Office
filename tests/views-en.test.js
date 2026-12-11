import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import {
  renderHome, renderNav, renderReport, renderReports, renderDrawers, renderDrawer, renderBot, renderIdeas,
  renderAdvice, renderInterviews, renderXPosts, renderSettings, renderTour, renderItem,
} from '../app/views.js';
import { setLang } from '../app/copy.js';
import { buildIndex } from '../lib/windows.js';
import { allIdeas } from '../lib/feed.js';
import { loadData } from '../tools/data-io.mjs';
import { hasHangul, overlay } from '../lib/i18n.js';
import { localizeConfig } from '../lib/config-lang.js';
import { config as koConfig, item } from './helpers.js';
import { advice } from './advice-fixtures.js';

afterEach(() => setLang('ko'));

// 시험용 영어: 한글 문장을 숫자를 지킨 영어 자리글로 바꾼다
const fakeEn = (v) => (typeof v === 'string' ? (hasHangul(v) ? `English ${(v.match(/\d+/g) ?? []).join(' ')}`.trim() : v)
  : Array.isArray(v) ? v.map(fakeEn) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fakeEn(x)])) : v);
const en = (x) => overlay(x, fakeEn(x));

const data = loadData(fileURLToPath(new URL('fixtures/data', import.meta.url)));
const items = data.items.map(en);
const reports = data.reports.map(en);
const byId = new Map(items.map((it) => [it.id, it]));
const now = new Date('2026-12-02T09:00:00+09:00');
const config = localizeConfig(koConfig, 'en');
const index = buildIndex(data.itemFiles, data.reports, koConfig, new Date('2026-12-05T09:00:00+09:00'));
const enIndex = overlay(index, fakeEn(index));
// lang="ko"로 표시한 곳(한국어로 바꾸는 버튼 등)은 일부러 한국어
const visible = (html) => html.replace(/<(\w+)[^>]*\slang="ko"[^>]*>[^<]*<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
const noHangul = (name, html) => {
  const text = visible(html);
  const m = text.match(/.{0,30}[ㄱ-ㆎ가-힣].{0,30}/);
  assert.ok(!m, `${name}: ${m?.[0]}`);
};

test('영어 화면: 번역이 다 있으면 모든 공개 화면에 한글이 없다', () => {
  setLang('en');
  const get = (type) => reports.find((r) => r.type === type);
  const adv = en(advice());
  noHangul('nav', renderNav('home'));
  noHangul('home', renderHome({ config, index: enIndex, lastSeen: {}, industry: 'all', now, latestReport: get('briefing'), callName: 'Boss' }));
  for (const type of ['briefing', 'weekly', 'monthly']) noHangul(type, renderReport(get(type), byId, config, 'Boss'));
  noHangul('reports', renderReports(enIndex));
  noHangul('drawers', renderDrawers(config, items));
  noHangul('drawer', renderDrawer('ecommerce', items, config));
  for (const b of koConfig.bots) noHangul(`bot ${b.id}`, renderBot(b.id, items, reports, config));
  noHangul('ideas', renderIdeas(allIdeas(reports)));
  noHangul('advice', renderAdvice({ config, list: [adv], current: adv, itemsById: new Map([['2026-12-02-ai-01', en(item())]]), role: 'teamlead' }));
  noHangul('advice empty', renderAdvice({ config, list: [], current: null, itemsById: new Map(), role: '' }));
  noHangul('interviews locked', renderInterviews({ config, hasKey: false }));
  noHangul('x locked', renderXPosts({ hasKey: false }));
  noHangul('settings', renderSettings({ config, index: enIndex, items, prefs: { name: '', theme: 'system', role: '' }, offline: 'ready', standalone: false, now, appVersion: 'v1.0' }));
  for (let i = 0; i < 4; i++) noHangul(`tour ${i}`, renderTour(i, 'Boss'));
});

test('영어 화면: 아직 번역 없는 소식은 한국어 그대로에 "Translation coming soon"', () => {
  setLang('en');
  const html = renderItem(item(), config);
  assert.match(html, /AI 상담 보조 도입 확산/);
  assert.match(html, /class="pending-en">Translation coming soon</);
  assert.doesNotMatch(renderItem(en(item()), config), /pending-en/);
  setLang('ko');
  assert.doesNotMatch(renderItem(item(), koConfig), /pending-en/);
});

test('영어 화면: 아직 번역 없는 보고서 머리에도 표시', () => {
  setLang('en');
  const raw = data.reports.find((r) => r.type === 'briefing');
  assert.match(renderReport(raw, byId, config, 'Boss'), /class="pending-en">Translation coming soon</);
});

test('언어 고르기: 홈 머리에 드롭다운', () => {
  setLang('en');
  const h = renderHome({ config, index: enIndex, lastSeen: {}, industry: 'all', now, callName: 'Boss' });
  // 홈 언어 고르기: 드롭다운(🌐), 지금 언어가 골라져 있고 각 항목은 그 언어로 쓴다
  // 드롭다운 옆 그림은 지금 언어의 국기 (영어 🇺🇸, 한국어 🇰🇷)
  assert.match(h, /<label class="lang-pick"><span class="lang-flag" aria-hidden="true">🇺🇸<\/span><select id="lang-select" aria-label="Language">/);
  assert.match(h, /<option value="ko" lang="ko">한국어<\/option><option value="en" lang="en" selected>English<\/option><\/select><\/label>/);
  assert.doesNotMatch(h, /lang-btn/);
  setLang('ko');
  const k = renderHome({ config: koConfig, index, lastSeen: {}, industry: 'all', now });
  assert.match(k, /<span class="lang-flag" aria-hidden="true">🇰🇷<\/span><select id="lang-select" aria-label="언어">/);
  assert.match(k, /<option value="ko" lang="ko" selected>한국어<\/option><option value="en" lang="en">English<\/option>/);
});

test('설정: 언어 고르기 줄', () => {
  setLang('en');
  const s = renderSettings({ config, index: enIndex, items, prefs: { name: '', theme: 'system', role: '', lang: 'en' }, offline: 'ready', standalone: false, now });
  assert.match(s, /data-lang-pick="en"[^>]*aria-checked="true"/);
  assert.match(s, /data-lang-pick="ko"[^>]*>한국어</);
});

test('영어 홈 조사팀 줄: 아바타 밑에는 짧은 이름', () => {
  setLang('en');
  const h = renderHome({ config, index: enIndex, lastSeen: {}, industry: 'all', now, callName: 'Boss' });
  const names = [...h.matchAll(/<span class="name">([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(names.slice(0, 5), ['AI', 'Ops &amp; WFM', 'People', 'Korea', 'Global BPO']);
});

test('영어 화면: 아이디어·흐름·자문 카드도 번역 전이면 꼬리표 (검토 5)', () => {
  setLang('en');
  const raw = data.reports.find((r) => r.type === 'weekly');
  assert.match(renderIdeas(allIdeas([raw])), /<li class="is-pending"><span class="pending-en">Translation coming soon<\/span>/);
  assert.match(renderReport(raw, new Map(), config, 'Boss'), /<li class="is-pending"><span class="pending-en">/);
  assert.match(renderAdvice({ config, list: [advice()], current: advice(), itemsById: new Map(), role: '' }), /adv-block is-pending/);
  assert.doesNotMatch(renderIdeas(allIdeas(reports)), /is-pending/);
});
