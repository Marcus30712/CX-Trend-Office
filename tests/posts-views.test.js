import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderIdeas, renderXPosts, renderSettings } from '../app/views.js';
import { buildIndex } from '../lib/windows.js';
import { dataKeepList } from '../lib/cache.js';
import { PLACEHOLDER } from '../lib/posts.js';
import { config, item } from './helpers.js';

test('아이디어 화면: 탭 넷(만들거리 · 카드뉴스 · X 글 · LinkedIn), 만들거리가 기본', () => {
  const html = renderIdeas([]);
  assert.match(html, /<nav class="subtabs"[^>]*><a href="#\/ideas" aria-current="page">만들거리<\/a><a href="#\/ideas\/card">카드뉴스<\/a><a href="#\/ideas\/x">X 글<\/a><a href="#\/ideas\/linkedin">LinkedIn<\/a><\/nav>/);
});

test('X 글 탭: 열쇠가 없으면 잠긴 안내만', () => {
  const html = renderXPosts({ hasKey: false, groups: [] });
  assert.match(html, /<a href="#\/ideas\/x" aria-current="page">X 글<\/a>/);
  assert.match(html, /이 칸은 오피스 주인만 볼 수 있어요/);
  assert.doesNotMatch(html, /설정/);
});

test('X 글 탭: 열쇠가 틀리면 안내', () => {
  assert.match(renderXPosts({ hasKey: true, groups: [], error: true }), /열쇠가 맞지 않아요/);
});

test('X 글 탭: 초안, 글자 수, 빈칸 강조, 버튼', () => {
  const it = item({ id: 'i1', title: 'AI 비서 민원 증가', url: 'https://example.com/n' });
  const groups = [{ reportId: '2026-12-08-briefing', date: '2026-12-08', label: '월요일 브리핑', posts: [
    { text: `${PLACEHOLDER} 상담원분들 힘내세요! #고객센터 #고객경험`, itemId: 'i1', kind: 'cheer' },
    { text: 'AI 비서도 페르소나가 있다니… 😢 #고객센터 #고객경험', url: 'https://example.com/n', itemId: 'i1', kind: 'news' },
  ] }];
  const html = renderXPosts({ hasKey: true, groups, itemsById: new Map([['i1', it]]) });
  assert.match(html, /월요일 브리핑 · 12월 8일/);
  assert.match(html, /<mark>\[내 경험 한 줄\]<\/mark>/);
  assert.match(html, /<span class="xlen">\d+\/280<\/span>/);
  assert.match(html, /<a class="btn primary" href="https:\/\/x\.com\/intent\/post\?text=[^"]+&amp;url=https%3A%2F%2Fexample\.com%2Fn" target="_blank" rel="noopener">X에서 쓰기<\/a>/);
  assert.match(html, /<button type="button" class="btn" data-copy="[^"]*상담원분들 힘내세요![^"]*">복사<\/button>/);
  assert.match(html, /근거: <a href="https:\/\/example\.com\/n"[^>]*>AI 비서 민원 증가<\/a>/);
});

test('X 글 탭: 열쇠가 있는데 초안이 없으면 안내', () => {
  assert.match(renderXPosts({ hasKey: true, groups: [] }), /아직 X 글 초안이 없어요/);
});

test('설정: X 글 열쇠 칸 (있을 때는 저장됨 표시)', () => {
  const base = { config, index: null, items: [], offline: 'wait', standalone: false, now: new Date('2026-12-08T09:00:00+09:00') };
  const off = renderSettings({ ...base, prefs: { name: '', theme: 'system', postsKey: '' } });
  assert.match(off, /<textarea id="posts-key"/);
  assert.match(off, /<button type="button" class="btn" id="posts-key-save">저장<\/button>/);
  const on = renderSettings({ ...base, prefs: { name: '', theme: 'system', postsKey: 'abc' } });
  assert.match(on, /열쇠가 이 휴대폰에 저장돼 있어요/);
  assert.match(on, /id="posts-key-clear"/);
  assert.doesNotMatch(on, /abc/, '저장된 열쇠를 화면에 다시 보여 주지 않는다');
});

test('목차와 오프라인: 잠긴 X 글 파일', () => {
  const idx = buildIndex([], [], config, new Date(), [], ['2026-12-08-briefing.json']);
  assert.deepEqual(idx.postFiles, ['2026-12-08-briefing.json']);
  assert.ok(dataKeepList(idx).includes('data/posts/2026-12-08-briefing.json'));
});
