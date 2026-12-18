// X 글 숨김 스위치 (LOG 35): config/office.json 의 xPosts.enabled
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as v from '../app/views.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('X 글을 꺼 두면 아이디어 화면에 X 글 탭이 없다', () => {
  try {
    v.setXPostsEnabled(false);
    const html = v.renderIdeas([]);
    assert.ok(!html.includes('#/ideas/x'), 'X 글 탭이 남아 있음');
    assert.match(html, /<a href="#\/ideas" aria-current="page">만들거리<\/a>/);
  } finally { v.setXPostsEnabled(true); }
  assert.ok(v.renderIdeas([]).includes('#/ideas/x'), '켜면 다시 보여야 함');
});

test('X 글을 꺼 둬도 조사원 소식의 X에서 쓰기 버튼은 그대로', () => {
  const it = { id: 'a', title: '제목', summary: 's', url: 'https://example.com/a', source: 'S', published: '2026-12-01', industries: [], regions: [] };
  try {
    v.setXPostsEnabled(false);
    assert.ok(v.renderItem(it, { industries: [], regions: [] }, { share: true }).includes('x-share'));
  } finally { v.setXPostsEnabled(true); }
});

test('스위치: 설정에 xPosts.enabled가 꺼져 있고, 봇은 켜져 있을 때만 X 초안을 쓴다', () => {
  const cfg = JSON.parse(read('config/office.json'));
  assert.equal(cfg.xPosts?.enabled, false);
  for (const bot of ['bots/briefing.md', 'bots/weekly.md']) {
    assert.match(read(bot), /`xPosts\.enabled`가 `true`일 때만/, bot);
  }
  assert.match(read('docs/operations.md'), /xPosts\.enabled/);
});

test('main.js: 스위치를 읽고, 꺼져 있으면 #/ideas/x 주소도 만들거리로 보낸다', () => {
  const main = read('app/main.js');
  assert.match(main, /setXPostsEnabled\(state\.koConfig\.xPosts\?\.enabled !== false\)/);
  assert.match(main, /key === 'x' && xPostsEnabled\(\)/);
});
