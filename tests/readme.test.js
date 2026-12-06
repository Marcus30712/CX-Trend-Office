import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

test('README: 카드뉴스 네 장이 있고 대체 글이 붙어 있다', () => {
  const cards = [...readme.matchAll(/<img src="(docs\/img\/card-ko-0\d\.png)" alt="([^"]+)"/g)];
  assert.deepEqual(cards.map((m) => m[1]), [1, 2, 3, 4].map((n) => `docs/img/card-ko-0${n}.png`));
  for (const [, src, alt] of cards) {
    const file = new URL(`../${src}`, import.meta.url);
    assert.ok(statSync(file).size <= 700 * 1024, `${src} 는 700KB 이하`);
    assert.deepEqual([...readFileSync(file).subarray(1, 4)], [0x50, 0x4e, 0x47], src);
    assert.ok(alt.length >= 20, `${src} 대체 글`);
  }
});

test('README: 짧게 유지하고, 운영 안내는 따로 둔다', () => {
  assert.ok(readme.split('\n').length <= 30, 'README 는 30줄 이하');
  assert.match(readme, /https:\/\/marcus30712\.github\.io\/CX-Trend-Office\//);
  for (const link of ['docs/operations.md', 'LOG.md']) {
    assert.ok(readme.includes(`](${link})`), link);
    assert.ok(existsSync(new URL(`../${link}`, import.meta.url)), link);
  }
  const ops = readFileSync(new URL('../docs/operations.md', import.meta.url), 'utf8');
  for (const must of ['06:43', 'tools/sw_list.py', 'npm test', 'config/office.json', '최근 수집 없음']) assert.ok(ops.includes(must), must);
});

test('README: 맨 아래에 저작권 문구가 있다', () => {
  assert.equal(readme.trimEnd().split('\n').at(-1), 'Copyright (c) 2026 Marcus30712. All rights reserved.');
  assert.ok(!readme.includes('추후 정합니다'));
});
