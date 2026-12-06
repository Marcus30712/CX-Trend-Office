import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { renderSettings, renderTour, renderNav, renderHome } from '../app/views.js';
import { buildIndex } from '../lib/windows.js';
import { loadData } from '../tools/data-io.mjs';
import { config } from './helpers.js';

const d = loadData(fileURLToPath(new URL('fixtures/data', import.meta.url)));
const index = buildIndex(d.itemFiles, d.reports, config, new Date());
const now = new Date('2026-12-02T09:00:00+09:00');
const base = { config, index, items: d.items, prefs: { name: '', theme: 'system' }, offline: 'ready', standalone: false, now };

test('renderNav: five tabs including settings', () => {
  const html = renderNav('settings');
  assert.equal((html.match(/<a /g) || []).length, 5);
  assert.match(html, /href="#\/settings"[^>]*aria-current="page"/);
  assert.match(html, /설정/);
});

test('renderSettings: name input, escaped value', () => {
  const html = renderSettings({ ...base, prefs: { name: '"><b>x', theme: 'system' } });
  assert.match(html, /<input[^>]*id="call-name"[^>]*maxlength="9"/);
  assert.ok(html.includes('value="&quot;&gt;&lt;b&gt;x"'));
});

test('renderSettings: theme buttons with current choice', () => {
  const html = renderSettings({ ...base, prefs: { name: '', theme: 'dark' } });
  for (const t of ['system', 'light', 'dark']) assert.match(html, new RegExp(`data-theme-pick="${t}"`));
  assert.match(html, /data-theme-pick="dark"[^>]*aria-checked="true"|aria-checked="true"[^>]*data-theme-pick="dark"/);
  assert.match(html, /시스템 따라가기/);
});

test('renderSettings: office status', () => {
  const html = renderSettings(base);
  assert.match(html, /12월 2일 \(수\) 오전 6:48/); // last collect
  assert.match(html, /12월 3일 \(목\) 오전 6:43/); // next collect
  assert.match(html, /12월 3일 \(목\) 오전 8:47/); // next briefing
  assert.match(html, /12월 5일 \(토\) 오전 8:52/); // next weekly
  assert.match(html, /다음 월간 보고/);
  assert.match(html, /1월 1일 \(금\) 오전 8:56/); // next monthly
  assert.match(html, /다음 분기 보고/);
  assert.match(html, /1월 1일 \(금\) 오전 9:38/); // next quarterly
  assert.match(html, /월간 1건 · 분기 0건/);
  assert.match(html, /소식 7건/);
  assert.match(html, /이커머스·패션[^<]*<\/span>\s*<span[^>]*>3건/);
});

test('renderSettings: tour button, offline states, install, credits', () => {
  assert.match(renderSettings(base), /id="tour-replay"/);
  assert.match(renderSettings({ ...base, offline: 'ready' }), /오프라인에서도 볼 수 있어요/);
  assert.match(renderSettings({ ...base, offline: 'wait' }), /준비 중/);
  assert.match(renderSettings({ ...base, offline: 'none' }), /이 브라우저는 오프라인을 지원하지 않아요/);
  assert.match(renderSettings({ ...base, standalone: true }), /이미 홈 화면에서 열고 계세요/);
  assert.match(renderSettings(base), /아이폰/);
  assert.ok(renderSettings(base).includes('CX 트렌드 오피스 v1.0 · 그림: 사용자 제공 · 글꼴: Pretendard (SIL OFL)'));
});

test('renderTour: four cards with art, callName applied, last says 시작하기', () => {
  for (let i = 0; i < 4; i++) {
    const html = renderTour(i, '민수님');
    assert.match(html, /role="dialog"/);
    assert.match(html, /assets\/pm\/(brief|ideas|waiting|weekly)\.jpg/);
    assert.match(html, /id="tour-close"/);
    assert.match(html, i === 3 ? /시작하기/ : /다음/);
  }
  assert.match(renderTour(0, '민수님'), /민수님/);
  assert.doesNotMatch(renderTour(0, '민수님'), /사장님(?!들)/);
});

test('empty home copy says 6시 40분쯤', () => {
  const html = renderHome({ config, index: null, lastSeen: {}, industry: 'all', now });
  assert.match(html, /6시 40분쯤/);
  assert.doesNotMatch(html, /7시쯤/);
});
