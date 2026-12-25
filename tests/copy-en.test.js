import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as copy from '../app/copy.js';
import { hasHangul } from '../lib/i18n.js';
import { localizeConfig } from '../lib/config-lang.js';

const config = JSON.parse(readFileSync(new URL('../config/office.json', import.meta.url), 'utf8'));
afterEach(() => copy.setLang('ko'));

const SAMPLE = ['quarter', '2026-12-09', '2026-11-01', '7', '9'];
function leaves(v, path = '', out = new Map()) {
  if (typeof v === 'function') out.set(path, String(v(...SAMPLE.slice(0, Math.max(v.length, 1)))));
  else if (Array.isArray(v)) v.forEach((x, i) => leaves(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) leaves(x, path ? `${path}.${k}` : k, out);
  else out.set(path, v);
  return out;
}
const NAMES = ['COPY', 'DETAIL', 'ADVICE', 'SETTINGS', 'TOUR', 'TOUR_UI', 'UPDATE_UI'];

test('영어 화면 글자: 한국어와 같은 모양, 한글 없음', () => {
  const ko = Object.fromEntries(NAMES.map((n) => [n, copy[n]]));
  for (const n of NAMES) assert.ok(ko[n], n);
  copy.setLang('en');
  const en = Object.fromEntries(NAMES.map((n) => [n, copy[n]]));
  assert.notEqual(en.COPY, ko.COPY);
  const kl = leaves(ko); const el = leaves(en);
  assert.deepEqual([...el.keys()].sort(), [...kl.keys()].sort());
  // 한국어로 바꾸는 버튼 이름만 일부러 한국어
  const KOREAN_ON_PURPOSE = new Set(['SETTINGS.langs[0][1]']);
  for (const [p, v] of el) if (typeof v === 'string' && !KOREAN_ON_PURPOSE.has(p)) assert.ok(!hasHangul(v), `${p}: ${v}`);
  copy.setLang('ko');
  assert.equal(copy.COPY, ko.COPY);
});

test('날짜·요일도 언어를 따른다', () => {
  assert.equal(copy.koDate('2026-12-09'), '12월 9일');
  copy.setLang('en');
  assert.equal(copy.koDate('2026-12-09'), 'Dec 9');
  assert.equal(copy.weekdayOf('2026-12-09'), 'Wednesday');
  assert.equal(copy.getLang(), 'en');
});

test('설정 파일: 모든 사람·산업·대륙·책사에 영어 이름', () => {
  const en = localizeConfig(config, 'en');
  for (const list of ['bots', 'industries', 'regions', 'advisors']) {
    for (const x of en[list]) {
      for (const k of ['name', 'person', 'title', 'topics', 'covers']) if (x[k] !== undefined) assert.ok(!hasHangul(x[k]), `${list}.${x.id}.${k}: ${x[k]}`);
    }
  }
  assert.equal(en.bots.find((b) => b.id === 'ai').person, 'Lee Sora');
  assert.equal(en.advisors.find((a) => a.id === 'xunyu').name, 'Xun Yu');
  assert.equal(en.bots.find((b) => b.id === 'editor').name, 'PM Min Somin');
  assert.equal(localizeConfig(config, 'ko'), config);
  assert.equal(config.bots[0].person, '이소라', '원본은 그대로');
});
