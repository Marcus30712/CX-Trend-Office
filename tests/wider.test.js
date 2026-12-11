import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateItem } from '../lib/schema.js';
import { renderItem } from '../app/views.js';
import { TOUR } from '../app/copy.js';
import { config, item } from './helpers.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('브리핑은 월요일부터 금요일까지 매일', () => {
  assert.deepEqual(config.schedule.briefing, { days: [1, 2, 3, 4, 5], time: '08:47' });
});

test('조사팀 다섯 번째: 글로벌 BPO 사라 젠슨', () => {
  assert.deepEqual(config.bots.map((b) => b.id), ['ai', 'ops', 'people', 'korea', 'global', 'editor']);
  const g = config.bots.find((b) => b.id === 'global');
  assert.equal(g.name, '글로벌 BPO');
  assert.equal(g.person, '사라 젠슨');
  assert.equal(g.face, 'assets/team/global.jpg');
  assert.equal(g.icon, '🌏');
});

test('대륙 목록 네 개', () => {
  assert.deepEqual(config.regions.map(({ id, name }) => ({ id, name })), [
    { id: 'apac', name: '아시아·태평양' },
    { id: 'americas', name: '미주' },
    { id: 'europe', name: '유럽' },
    { id: 'mea', name: '중동·아프리카' },
  ]);
});

test('분야별 주제가 넓어졌다', () => {
  const topics = Object.fromEntries(config.bots.map((b) => [b.id, b.topics]));
  for (const [id, words] of Object.entries({
    ai: ['보이스봇', '고객의 AI 비서', 'AI 규제'],
    ops: ['품질관리(QA)', 'CSAT', 'NPS', 'FCR'],
    people: ['채용', '온보딩', '근무 형태', '리더십'],
    korea: ['공공 고객센터', '국내 BPO'],
    global: ['아시아·태평양', '미주', '유럽', '중동·아프리카'],
  })) for (const w of words) assert.ok(topics[id].includes(w), `${id}: ${w}`);
});

test('글로벌 BPO 소식에는 대륙 꼬리표가 있어야 한다', () => {
  const g = (over) => item({ bot: 'global', industries: ['common'], ...over });
  assert.match(validateItem(g({}), config).join(), /대륙 꼬리표가 없습니다/);
  assert.match(validateItem(g({ regions: [] }), config).join(), /대륙 꼬리표가 없습니다/);
  assert.match(validateItem(g({ regions: ['mars'] }), config).join(), /알 수 없는 대륙 mars/);
  assert.deepEqual(validateItem(g({ regions: ['apac', 'europe'] }), config), []);
});

test('다른 담당자 소식은 대륙 꼬리표가 없어도 되고, 붙이면 목록 안의 것이어야 한다', () => {
  assert.deepEqual(validateItem(item(), config), []);
  assert.deepEqual(validateItem(item({ regions: ['americas'] }), config), []);
  assert.match(validateItem(item({ regions: 'apac' }), config).join(), /대륙 꼬리표는 목록이어야/);
  assert.match(validateItem(item({ regions: ['asia'] }), config).join(), /알 수 없는 대륙 asia/);
});

test('소식 화면: 대륙 꼬리표가 산업 꼬리표 앞에 보인다', () => {
  const html = renderItem(item({ bot: 'global', industries: ['common'], regions: ['apac', 'mea'] }), config);
  assert.match(html, /<span class="tag region">아시아·태평양<\/span><span class="tag region">중동·아프리카<\/span><span class="tag">공통<\/span>/);
  assert.doesNotMatch(renderItem(item(), config), /region/);
});

test('봇 안내서: 출처 목록, 글로벌 BPO, 매일 브리핑', () => {
  const sources = read('bots/sources.md');
  for (const id of ['ai', 'ops', 'people', 'korea', 'global']) assert.match(sources, new RegExp(`## \`${id}\``), id);
  for (const r of ['아시아·태평양', '미주', '유럽', '중동·아프리카']) assert.ok(sources.includes(r), r);
  const collect = read('bots/collect.md');
  assert.match(collect, /조사 봇 5명/);
  assert.match(collect, /`global` 글로벌 BPO/);
  assert.match(collect, /bots\/sources\.md/);
  assert.match(collect, /`regions`/);
  const briefing = read('bots/briefing.md');
  assert.match(briefing, /^# 월~금 브리핑/);
  assert.match(briefing, /소식이 적은 날/);
  const common = read('bots/common.md');
  assert.match(common, /"regions": \["apac"\]/);
  assert.match(common, /조사팀\(봇 5명\)/);
  assert.match(common, /글로벌 BPO 사라 젠슨/);
});

test('첫 방문 안내: 다섯 명과 매일 브리핑', () => {
  const text = TOUR.map((t) => t.body).join('\n');
  assert.match(text, /글로벌 BPO, 다섯 명의 봇/);
  assert.match(text, /월요일부터 금요일까지 아침 9시 전에 브리핑/);
});
