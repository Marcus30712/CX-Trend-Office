import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { renderHome, renderBot } from '../app/views.js';
import { buildIndex } from '../lib/windows.js';
import { loadData } from '../tools/data-io.mjs';
import { fileURLToPath } from 'node:url';
import { config } from './helpers.js';

const data = loadData(fileURLToPath(new URL('fixtures/data', import.meta.url)));
const index = buildIndex(data.itemFiles, data.reports, config, new Date('2026-12-05T09:00:00+09:00'));
const team = config.bots.filter((b) => b.id !== 'editor');

test('조사팀 다섯 명에게 담당자 이름과 얼굴 그림이 있다', () => {
  assert.deepEqual(team.map((b) => [b.id, b.person]), [['ai', '이소라'], ['ops', '김지윤'], ['people', '박민지'], ['korea', '최은진'], ['global', '사라 젠슨']]);
  for (const b of team) {
    assert.equal(b.face, `assets/team/${b.id}.jpg`);
    assert.ok(b.icon, '그림을 못 불러올 때 쓸 이모지는 남긴다');
    const file = new URL(`../${b.face}`, import.meta.url);
    assert.ok(statSync(file).size <= 30 * 1024, b.id);
    assert.deepEqual([...readFileSync(file).subarray(0, 2)], [0xff, 0xd8], b.id);
  }
  assert.equal(config.bots.find((b) => b.id === 'editor').person, undefined);
});

test('홈: 조사팀 줄에 얼굴 그림이 보이고 이름표는 분야 그대로', () => {
  const html = renderHome({ config, index, lastSeen: {}, industry: 'all', now: new Date('2026-12-02T09:00:00+09:00') });
  const row = html.slice(html.indexOf('class="bots"'), html.indexOf('</ul>', html.indexOf('class="bots"')));
  for (const b of team) {
    assert.ok(row.includes(`<img class="team-face" src="${b.face}" alt=""`), b.id);
    assert.ok(row.includes(`<span class="name">${b.name}</span>`), b.id);
    assert.ok(!row.includes(b.person), '홈에는 담당자 이름을 넣지 않는다');
  }
  assert.match(row, /data-icon="🤖" onerror="this\.replaceWith\(this\.dataset\.icon\)"/);
});

test('담당자 화면: 얼굴, 이름, 맡은 분야', () => {
  const html = renderBot('ai', data.items, data.reports, config);
  assert.match(html, /<img class="team-face" src="assets\/team\/ai\.jpg" alt=""/);
  assert.match(html, /<h1>이소라<\/h1><p class="role">AI·자동화 담당<\/p><p class="tagline">/);
  assert.match(renderBot('editor', data.items, data.reports, config), /<h1>민소민 PM<\/h1><p class="tagline">/);
});

test('얼굴 그림이 없는 봇은 이모지와 분야 이름을 그대로 쓴다', () => {
  const plain = { ...config, bots: config.bots.map((b) => (b.id === 'ops' ? { id: b.id, name: b.name, icon: b.icon, topics: b.topics } : b)) };
  const html = renderBot('ops', data.items, data.reports, plain);
  assert.match(html, /<span class="face big" aria-hidden="true">📊<\/span><h1>운영·WFM<\/h1><p class="tagline">/);
  const home = renderHome({ config: plain, index, lastSeen: {}, industry: 'all', now: new Date('2026-12-02T09:00:00+09:00') });
  assert.match(home, /data-bot="ops"[^>]*><span class="ring"><span class="face" aria-hidden="true">📊<\/span>/);
});
