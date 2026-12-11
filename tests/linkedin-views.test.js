import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { renderLinkedin, renderXPosts, renderIdeas, renderItem } from '../app/views.js';
import { setLang } from '../app/copy.js';
import { LI_PLACEHOLDER } from '../lib/linkedin.js';
import { config as baseConfig, item } from './helpers.js';
import { readFileSync } from 'node:fs';

afterEach(() => setLang('ko'));
const office = JSON.parse(readFileSync(new URL('../config/office.json', import.meta.url), 'utf8'));
const config = { ...baseConfig, replay: office.replay };
const it = item();
const itemsById = new Map([[it.id, it]]);
const text = `First line here.\n\nSecond paragraph with ${LI_PLACEHOLDER} inside.\n\n#CustomerExperience #ContactCenter`;
const groups = [{ reportId: '2026-12-12-weekly', date: '2026-12-12', label: '주간 트렌드', posts: [
  { text, url: 'https://example.com/a', itemId: it.id, kind: 'insight', replay: 'recovery-lab' },
  { text: 'Q?\n\nMore.\n\n#AI', itemId: it.id, kind: 'question' },
] }];

test('아이디어 탭: 만들 거리 · X 글 · LinkedIn', () => {
  for (const html of [renderIdeas([]), renderXPosts({ hasKey: false }), renderLinkedin({ hasKey: false, config })]) {
    assert.match(html, /<a href="#\/ideas\/linkedin"[^>]*>LinkedIn<\/a>/);
  }
  assert.match(renderLinkedin({ hasKey: false, config }), /href="#\/ideas\/linkedin" aria-current="page"/);
});

test('LinkedIn 탭: 열쇠가 없으면 잠금 안내만, 초안은 보이지 않는다', () => {
  const html = renderLinkedin({ hasKey: false, groups, config, itemsById });
  assert.match(html, /오피스 주인만 볼 수 있어요/);
  assert.doesNotMatch(html, /First line here/);
  assert.match(renderLinkedin({ hasKey: true, error: true, config }), /열쇠가 맞지 않아요/);
  assert.match(renderLinkedin({ hasKey: true, groups: [], config }), /아직 LinkedIn 초안이 없어요/);
});

test('LinkedIn 카드: 단어 수, 빈칸 강조, CX 2회차 줄, 복사하고 열기 버튼', () => {
  const html = renderLinkedin({ hasKey: true, groups, config, itemsById });
  assert.match(html, /<span class="lilen">12 words<\/span>/);
  assert.match(html, /<mark>\[one line from my experience\]<\/mark>/);
  assert.match(html, /I built a small practice lab for this: https:\/\/marcus30712\.github\.io\/Contact-Center-Management\/recovery-lab\/\?lang=en/);
  assert.match(html, /<a class="btn primary li-open" href="https:\/\/www\.linkedin\.com\/sharing\/share-offsite\/\?url=https%3A%2F%2Fexample\.com%2Fa" target="_blank" rel="noopener" data-li-text="First line here\./);
  assert.match(html, />복사하고 LinkedIn 열기<\/a>/);
  assert.match(html, /href="https:\/\/www\.linkedin\.com\/feed\/"/, '주소 없는 초안은 피드를 연다');
  assert.match(html, /<p class="muted">빈칸을 채운 뒤 올려 주세요\.<\/p>/);
});

test('최근에 모은 소식: 영어 제목이 있을 때만 LinkedIn 버튼', () => {
  assert.doesNotMatch(renderItem(it, config, { share: true }), /li-open/, '영어 제목이 없으면 숨김');
  const html = renderItem({ ...it, enTitle: 'AI agent assist spreads' }, config, { share: true });
  assert.match(html, /class="btn li-open"[^>]*data-li-text="AI agent assist spreads/);
  assert.doesNotMatch(renderItem({ ...it, enTitle: 'AI agent assist spreads' }, config, { share: false }), /li-open/);
  setLang('en');
  const en = renderItem({ ...it, title: 'AI agent assist spreads', summary: 'English summary' }, config, { share: true });
  assert.match(en, /data-li-text="AI agent assist spreads/, '영어 화면에서는 영어 제목 그대로');
});

test('영어 화면: LinkedIn 탭 글자도 영어', () => {
  setLang('en');
  const html = renderLinkedin({ hasKey: true, groups, config, itemsById });
  assert.match(html, />Copy and open LinkedIn<\/a>/);
  assert.match(renderLinkedin({ hasKey: false, config }), /Only the office owner can see this\./);
});

test('검토 7: kind는 화면에 그대로 넣지 않는다', () => {
  const g = [{ ...groups[0], posts: [{ ...groups[0].posts[1], kind: '<img src=x onerror=alert(1)>' }] }];
  assert.doesNotMatch(renderLinkedin({ hasKey: true, groups: g, config, itemsById }), /<img src=x/);
});

test('해외+한국 2건: 두 근거가 화면에 보이고 복사 글에 한국 주소가 든다', async () => {
  const { renderLinkedin } = await import('../app/views.js');
  const itemsById = new Map([
    ['g', { id: 'g', title: '해외 소식', url: 'https://example.com/g' }],
    ['k', { id: 'k', bot: 'korea', title: '한국 소식', url: 'https://example.kr/k' }],
  ]);
  const html = renderLinkedin({ hasKey: true, itemsById, config: {}, groups: [{ label: '주간', date: '2026-12-05', reportId: 'r', posts: [
    { text: 'Hello there.\n\n#A', url: 'https://example.com/g', itemId: 'g', krItemId: 'k', krUrl: 'https://example.kr/k', kind: 'insight' },
  ] }] });
  assert.ok(html.includes('해외 소식') && html.includes('한국 소식'));
  assert.ok(html.includes('https://example.kr/k (Korean)'));
});
