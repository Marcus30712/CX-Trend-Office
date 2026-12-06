import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { makeKeyPair, sealJson, openJson } from '../lib/seal.js';
import { xLength, checkDrafts, PLACEHOLDER, intentUrl, openPostFiles } from '../lib/posts.js';
import { config, item } from './helpers.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const fixtures = fileURLToPath(new URL('fixtures/data', import.meta.url));

test('잠그고 연다: 맞는 열쇠만 열린다', async () => {
  const a = await makeKeyPair();
  const b = await makeKeyPair();
  const sealed = await sealJson([{ text: '안녕' }], a.publicKey);
  assert.deepEqual(Object.keys(sealed).sort(), ['data', 'iv', 'key']);
  assert.ok(!JSON.stringify(sealed).includes('안녕'));
  assert.deepEqual(await openJson(sealed, a.privateKey), [{ text: '안녕' }]);
  await assert.rejects(() => openJson(sealed, b.privateKey));
});

test('X 글자 수: 한글 2, 영문 1, 링크 23', () => {
  assert.equal(xLength('가나다'), 6);
  assert.equal(xLength('abc'), 3);
  assert.equal(xLength('가 a'), 4);
  assert.equal(xLength('가나', 'https://example.com/very/long/path?x=1'), 4 + 1 + 23);
  assert.equal(xLength('링크 https://a.co/b 끝'), 2 * 2 + 1 + 23 + 1 + 2);
});

const tags = ' #고객센터 #고객경험';
const items = new Map([['i1', item({ id: 'i1' })], ['i2', item({ id: 'i2', url: 'https://example.com/2' })]]);
const briefing = { id: '2026-12-08-briefing', type: 'briefing', itemIds: ['i1'], trends: [], ideas: [{ title: 't', description: 'd', itemIds: ['i2'] }] };
const d = (text, over = {}) => ({ text: text + tags, itemId: 'i1', kind: 'cheer', ...over });

test('초안 검사: 정상', () => {
  assert.deepEqual(checkDrafts([d('월요일 아침, 상담원분들 힘내세요!'), d('AI 상담이 늘어도 사람이 필요해요.', { kind: 'news', url: 'https://example.com/a', itemId: 'i2' })], briefing, items), []);
});

test('초안 검사: 개수, 글자 수, 해시태그, 근거, 말투', () => {
  assert.match(checkDrafts([d('하나')], briefing, items).join(), /브리핑은 X 글 2개/);
  assert.match(checkDrafts([d('가'.repeat(140)), d('둘')], briefing, items).join(), /280을 넘습니다/);
  assert.match(checkDrafts([{ ...d('하나'), text: '해시태그 없음' }, d('둘')], briefing, items).join(), /#고객센터 #고객경험으로 끝나야/);
  assert.match(checkDrafts([d('하나', { itemId: 'zz' }), d('둘')], briefing, items).join(), /이 보고서의 소식이 아닙니다/);
  assert.match(checkDrafts([d('사장님 힘내세요'), d('둘')], briefing, items).join(), /사장님/);
  assert.match(checkDrafts([d('하나', { kind: 'joke' }), d('둘')], briefing, items).join(), /kind는 news 또는 cheer/);
  assert.match(checkDrafts([d('하나', { url: 'http://x' }), d('둘')], briefing, items).join(), /https/);
});

test('초안 검사: 경험담은 빈칸으로만', () => {
  assert.match(checkDrafts([d('제가 처음 콜을 받았을 때 힘들었어요.'), d('둘')], briefing, items).join(), /경험담/);
  assert.deepEqual(checkDrafts([d(`${PLACEHOLDER} 상담원분들 힘내세요!`), d('둘')], briefing, items), []);
});

test('주간 보고는 3개', () => {
  const weekly = { ...briefing, id: '2026-12-12-weekly', type: 'weekly' };
  assert.match(checkDrafts([d('하나'), d('둘')], weekly, items).join(), /주간 보고는 X 글 3개/);
  assert.deepEqual(checkDrafts([d('하나'), d('둘'), d('셋')], weekly, items), []);
});

test('X 글쓰기 주소', () => {
  assert.equal(intentUrl('가 #고객센터'), 'https://x.com/intent/post?text=%EA%B0%80%20%23%EA%B3%A0%EA%B0%9D%EC%84%BC%ED%84%B0');
  assert.match(intentUrl('a', 'https://e.com/x'), /&url=https%3A%2F%2Fe\.com%2Fx$/);
});

test('seal-posts 도구: 검사하고 잠가 data/posts에 쓴다, validate는 모양을 본다', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'posts-'));
  cpSync(fixtures, join(dir, 'data'), { recursive: true });
  const pair = await makeKeyPair();
  const rep = JSON.parse(readFileSync(join(dir, 'data/reports/2026-12-02-briefing.json'), 'utf8'));
  const draftFile = join(dir, 'drafts.json');
  writeFileSync(draftFile, JSON.stringify([d('하나', { itemId: rep.itemIds[0] }), d('둘', { itemId: rep.itemIds[0] })]));
  const run = (args) => spawnSync('node', ['tools/seal-posts.mjs', draftFile, '--report', rep.id, '--data', join(dir, 'data'), '--key', pair.publicKey, ...args], { cwd: root, encoding: 'utf8' });
  const r = run([]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const out = JSON.parse(readFileSync(join(dir, 'data/posts', `${rep.id}.json`), 'utf8'));
  assert.equal(out.reportId, rep.id);
  assert.equal(out.date, rep.date);
  assert.deepEqual((await openJson(out.sealed, pair.privateKey)).length, 2);
  const v = spawnSync('node', ['tools/validate.mjs', join(dir, 'data')], { cwd: root, encoding: 'utf8' });
  assert.equal(v.status, 0, v.stdout);
  // 잘못된 초안은 잠그지 않는다
  writeFileSync(draftFile, JSON.stringify([d('하나')]));
  const bad = run(['--report', rep.id]);
  assert.notEqual(bad.status, 0);
  // 짝 보고서가 없는 잠긴 파일은 validate에서 걸린다
  writeFileSync(join(dir, 'data/posts/2026-12-09-briefing.json'), JSON.stringify({ ...out, id: '2026-12-09-briefing', reportId: '2026-12-09-briefing' }));
  assert.match(spawnSync('node', ['tools/validate.mjs', join(dir, 'data')], { cwd: root, encoding: 'utf8' }).stdout, /짝이 되는 보고서가 없습니다/);
  assert.ok(existsSync(join(dir, 'data/posts')));
});

test('설정에 공개 열쇠가 있다', () => {
  assert.match(config.postsKey, /^[A-Za-z0-9+/=]{300,}$/);
});

test('X 글자 수: 도메인 이름도 링크로 23', () => {
  assert.equal(xLength('naver.com'), 23);
  assert.equal(xLength('see Zendesk.com now'), 4 + 23 + 4);
  assert.equal(xLength('v1.2 버전'), 4 + 1 + 4); // 숫자 사이 점은 도메인이 아니다
});

test('초안 검사: 본문에 주소를 쓰면 걸린다 (주소는 url 칸에)', () => {
  const report = { id: 'r', type: 'briefing', itemIds: ['a'] };
  const errs = checkDrafts([
    { text: `https://ex.com/a에서 봤어요 #고객센터 #고객경험`, itemId: 'a', kind: 'news' },
    { text: `힘내세요 #고객센터 #고객경험`, itemId: 'a', kind: 'cheer' },
  ], report, new Map());
  assert.ok(errs.some((e) => e.includes('주소는 url 칸에')), errs.join('\n'));
});

test('잠긴 파일 열기: 한 파일이 안 열려도 나머지는 보이고, 하나도 안 열릴 때만 열쇠 탓', async () => {
  const k = await makeKeyPair();
  const other = await makeKeyPair();
  const good = { reportId: 'a', date: '2026-12-08', sealed: await sealJson([{ text: 'x' }], k.publicKey) };
  const old = { reportId: 'b', date: '2026-12-07', sealed: await sealJson([{ text: 'y' }], other.publicKey) };
  const r1 = await openPostFiles([good, old, null], k.privateKey);
  assert.deepEqual(r1.opened.map((o) => o.reportId), ['a']);
  assert.equal(r1.failed, 1);
  assert.equal(r1.wrongKey, false);
  const r2 = await openPostFiles([good, old], 'not-a-key');
  assert.equal(r2.opened.length, 0);
  assert.equal(r2.wrongKey, true);
  const r3 = await openPostFiles([], k.privateKey);
  assert.equal(r3.wrongKey, false);
});
