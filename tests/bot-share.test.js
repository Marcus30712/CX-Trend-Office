import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shareText, xLength, X_LIMIT, POST_TAGS } from '../lib/posts.js';
import { renderBot } from '../app/views.js';
import { config, item } from './helpers.js';

test('share text: title and tags, within the free-account limit with the link', () => {
  assert.equal(shareText('AI 상담 에이전트 출시'), `AI 상담 에이전트 출시 ${POST_TAGS}`);
  const long = '가'.repeat(200);
  const t = shareText(long);
  assert.ok(xLength(t, 'https://example.com/a') <= X_LIMIT, String(xLength(t, 'https://example.com/a')));
  assert.ok(t.endsWith(`… ${POST_TAGS}`));
});

test('researcher page: X share buttons only for the owner', () => {
  const items = [item({ id: '2026-12-02-ai-01', bot: 'ai', title: '보이스봇 & 상담', url: 'https://example.com/n' })];
  const pub = renderBot('ai', items, [], config);
  assert.doesNotMatch(pub, /X에서 쓰기/);
  const owner = renderBot('ai', items, [], config, { share: true });
  const m = owner.match(/<a class="btn x-share" href="([^"]+)" target="_blank" rel="noopener">X에서 쓰기<\/a>/);
  assert.ok(m, owner);
  const href = m[1].replaceAll('&amp;', '&');
  const u = new URL(href);
  assert.equal(u.origin + u.pathname, 'https://x.com/intent/post');
  assert.equal(u.searchParams.get('text'), `보이스봇 & 상담 ${POST_TAGS}`);
  assert.equal(u.searchParams.get('url'), 'https://example.com/n');
});
