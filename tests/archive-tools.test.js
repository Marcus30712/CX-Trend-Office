import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, cpSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadData } from '../tools/data-io.mjs';
import { item } from './helpers.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const fixtures = fileURLToPath(new URL('fixtures/data', import.meta.url));

function dataWith(archive) {
  const dir = mkdtempSync(join(tmpdir(), 'arc-'));
  cpSync(fixtures, dir, { recursive: true });
  mkdirSync(join(dir, 'archive', 'items'), { recursive: true });
  for (const [month, items] of Object.entries(archive)) {
    writeFileSync(join(dir, 'archive', 'items', `${month}.json`), JSON.stringify({ collectedAt: '2026-12-08T14:30:00+09:00', items }));
  }
  return dir;
}
const arc = (n, over = {}) => item({
  id: `2026-01-arc-ai-0${n}`, archive: true, published: `2026-01-1${n}`, collected: '2026-12-08', url: `https://example.com/arc${n}`, ...over,
});
const validate = (dir) => spawnSync('node', ['tools/validate.mjs', dir, '--date', '2026-12-08'], { cwd: root, encoding: 'utf8' });

test('loadData: 지난 소식은 따로 읽는다', () => {
  const d = loadData(dataWith({ '2026-01': [arc(1), arc(2)] }));
  assert.deepEqual(d.archiveFiles.map((f) => f.name), ['2026-01.json']);
  assert.deepEqual(d.archiveItems.map((x) => x.id), ['2026-01-arc-ai-01', '2026-01-arc-ai-02']);
  assert.ok(!d.items.some((x) => x.archive), '매일 소식 목록에는 섞이지 않는다');
});

test('validate: 지난 소식이 정상이면 통과', () => {
  const r = validate(dataWith({ '2026-01': [arc(1), arc(2)] }));
  assert.equal(r.status, 0, r.stdout);
});

test('validate: 파일 달과 다른 소식, 지금 소식과 같은 링크를 잡는다', () => {
  const dir = dataWith({ '2026-02': [arc(1)] });
  assert.match(validate(dir).stdout, /지난 소식 id 모양|발행일이 2026-02 안이 아닙니다/);
  const current = loadData(fixtures).items[0];
  const dup = validate(dataWith({ '2026-01': [arc(1, { url: current.url })] }));
  assert.match(dup.stdout, /같은 링크가 두 번 있습니다/);
});

test('context archive: 그 달 지난 소식과 이미 쌓인 링크', () => {
  const dir = dataWith({ '2026-01': [arc(1)] });
  const out = JSON.parse(execFileSync('node', ['tools/context.mjs', 'archive', '--month', '2026-01', '--data', dir], { cwd: root, encoding: 'utf8' }));
  assert.equal(out.month, '2026-01');
  assert.deepEqual(out.period, { from: '2026-01-01', to: '2026-01-31' });
  assert.deepEqual(out.items.map((x) => x.id), ['2026-01-arc-ai-01']);
  assert.ok(out.knownUrls.includes('https://example.com/arc1'));
  assert.ok(out.knownUrls.includes(loadData(fixtures).items[0].url));
  assert.equal(out.reviewId, '2026-01-review');
});

test('context archive-quarter: 그 분기 지난 소식과 월간 돌아보기', () => {
  const dir = dataWith({ '2026-01': [arc(1)] });
  const out = JSON.parse(execFileSync('node', ['tools/context.mjs', 'archive-quarter', '--quarter', '2026-Q1', '--data', dir], { cwd: root, encoding: 'utf8' }));
  assert.equal(out.reviewId, '2026-q1-review');
  assert.deepEqual(out.months, ['2026-01', '2026-02', '2026-03']);
  assert.deepEqual(out.items.map((x) => x.id), ['2026-01-arc-ai-01']);
  assert.deepEqual(out.monthReviews, []);
});

test('context collect: 최근 60일 안의 지난 소식 링크도 알려 준다', () => {
  const nov = item({ id: '2026-11-arc-ai-01', archive: true, published: '2026-11-20', collected: '2026-12-13', url: 'https://example.com/nov20' });
  const jan = arc(1);
  const dir = dataWith({ '2026-11': [nov], '2026-01': [jan] });
  const out = JSON.parse(execFileSync('node', ['tools/context.mjs', 'collect', '--date', '2026-12-14', '--data', dir], { cwd: root, encoding: 'utf8' }));
  assert.ok(out.knownUrls.includes('https://example.com/nov20'));
  assert.ok(!out.knownUrls.includes(jan.url), '60일보다 오래된 지난 소식은 넣지 않는다');
});

test('validate: 매일 보고서는 지난 소식을 근거로 쓸 수 없다', () => {
  const dir = dataWith({ '2026-01': [arc(1)] });
  const rep = JSON.parse(readFileSync(join(dir, 'reports', '2026-12-02-briefing.json'), 'utf8'));
  rep.itemIds = [...rep.itemIds.slice(0, -1), '2026-01-arc-ai-01'];
  writeFileSync(join(dir, 'reports', '2026-12-02-briefing.json'), JSON.stringify(rep));
  assert.match(validate(dir).stdout, /없는 소식 id 2026-01-arc-ai-01/);
});
