// 2026-12-31 사이트 검수에서 찾은 것들 (LOG 43)
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as copy from '../app/copy.js';
import { localizeConfig } from '../lib/config-lang.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const html = read('index.html');
const css = read('app/style.css');
const SITE = 'https://marcus30712.github.io/CX-Trend-Office/';
afterEach(() => copy.setLang('ko'));

const meta = (key) => new RegExp(`<meta (?:property|name)="${key}" content="([^"]+)">`).exec(html)?.[1];

test('링크를 공유하면 제목, 설명, 그림이 미리보기에 나온다', () => {
  assert.equal(meta('og:title'), 'CX 트렌드 오피스');
  assert.ok(meta('og:description')?.length > 10);
  assert.equal(meta('og:type'), 'website');
  assert.equal(meta('og:url'), SITE);
  assert.equal(meta('twitter:card'), 'summary');
  const image = meta('og:image');
  assert.ok(image?.startsWith(SITE), '미리보기 그림은 전체 주소여야 한다');
  assert.ok(existsSync(new URL(`../${image.slice(SITE.length)}`, import.meta.url)), image);
});

test('컴퓨터 브라우저 탭에 아이콘이 보인다', () => {
  const icons = [...html.matchAll(/<link rel="icon"[^>]* href="([^"]+)">/g)].map((m) => m[1]);
  assert.ok(icons.length >= 1, '<link rel="icon">이 없다');
  for (const href of icons) assert.ok(existsSync(new URL(`../${href}`, import.meta.url)), href);
});

test('영어: 아이디어가 하나면 "1 idea"', () => {
  copy.setLang('en');
  assert.equal(copy.COPY.counts(2, 1), '2 new · 1 idea');
  assert.equal(copy.COPY.counts(7, 2), '7 new · 2 ideas');
  assert.equal(copy.COPY.counts(0, 0), '0 new · 0 ideas');
});

test('영어: "공통" 산업은 "All"(전체) 버튼과 헷갈리지 않는 이름', () => {
  const config = JSON.parse(read('config/office.json'));
  const en = localizeConfig(config, 'en').industries.find((x) => x.id === 'common');
  assert.equal(en.name, 'Cross-industry');
  assert.equal(config.industries.find((x) => x.id === 'common').name, '공통');
});

test('글자 링크도 손가락으로 누를 만큼 자리가 넓다', () => {
  // 글자 크기는 그대로 두고 위아래 누르는 자리만 넓힌다 (화면 검사: tests/screens.py)
  assert.match(css, /\.back, \.pm-link, \.src a, \.adv-date a \{[^}]*padding-block: 10px/);
  assert.match(css, /details\.role summary \{[^}]*padding: 8px 12px/);
  assert.match(css, /\.lang-pick select \{[^}]*padding-block: 9px/);
});
