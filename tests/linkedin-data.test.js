import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, writeFileSync, readFileSync, mkdirSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { makeKeyPair, openJson } from '../lib/seal.js';
import { buildIndex } from '../lib/windows.js';
import { dataKeepList } from '../lib/cache.js';
import { loadData } from '../tools/data-io.mjs';
import { config } from './helpers.js';
import { LI_PLACEHOLDER } from '../lib/linkedin.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const fixtures = fileURLToPath(new URL('fixtures/data', import.meta.url));
const node = (args) => spawnSync('node', args, { cwd: root, encoding: 'utf8' });
const copy = () => { const d = mkdtempSync(join(tmpdir(), 'li-')); cpSync(fixtures, d, { recursive: true }); return d; };
const REPORT = '2026-12-05-weekly';
const itemId = JSON.parse(readFileSync(join(fixtures, `reports/${REPORT}.json`), 'utf8')).itemIds[0];
const para = 'Contact centers keep adding AI tools, but the work that stays with people gets harder and more emotional every week. Teams that plan for that shift early tend to keep their best agents longer and their customers calmer.';
const drafts = [
  { text: `AI is changing which calls reach people.\n\n${para}\n\n${LI_PLACEHOLDER} Planning breaks and coaching around hard calls is cheaper than hiring again.\n\n#CustomerExperience #ContactCenter`, url: 'https://example.com/a', itemId, kind: 'insight', replay: 'recovery-lab' },
  { text: `Which hard calls are left for your agents now?\n\n${para}\n\nIf you lead a team, what changed first for you when AI took the easy questions? What would you protect?\n\n#CustomerExperience #AI`, itemId, kind: 'question' },
];

test('seal-linkedin: 검사하고 잠가 data/linkedin/<보고서 id>.json에 쓴다', async () => {
  const data = copy();
  const pair = await makeKeyPair();
  const f = join(mkdtempSync(join(tmpdir(), 'lid-')), 'd.json');
  writeFileSync(f, JSON.stringify(drafts));
  const r = node(['tools/seal-linkedin.mjs', f, '--report', REPORT, '--data', data, '--key', pair.publicKey]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const file = JSON.parse(readFileSync(join(data, `linkedin/${REPORT}.json`), 'utf8'));
  assert.deepEqual(Object.keys(file).sort(), ['date', 'id', 'reportId', 'sealed']);
  const opened = await openJson(file.sealed, pair.privateKey);
  assert.equal(opened.length, 2);
  assert.equal(opened[0].replay, 'recovery-lab');
  assert.ok(!readFileSync(join(data, `linkedin/${REPORT}.json`), 'utf8').includes('AI is changing'));
  assert.equal(node(['tools/build-index.mjs', data]).status, 0);
  assert.equal(node(['tools/validate.mjs', data]).status, 0, node(['tools/validate.mjs', data]).stdout);
  assert.deepEqual(JSON.parse(readFileSync(join(data, 'index.json'), 'utf8')).linkedinFiles, [`${REPORT}.json`]);
});

test('seal-linkedin: 규칙에 어긋나면 쓰지 않는다', async () => {
  const data = copy();
  const pair = await makeKeyPair();
  const f = join(mkdtempSync(join(tmpdir(), 'lid-')), 'd.json');
  writeFileSync(f, JSON.stringify([drafts[0]]));
  const r = node(['tools/seal-linkedin.mjs', f, '--report', REPORT, '--data', data, '--key', pair.publicKey]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /2개/);
  assert.throws(() => readdirSync(join(data, 'linkedin')));
});

test('validate: 잠기지 않았거나 짝 보고서가 없는 링크드인 파일은 실패', () => {
  const data = copy();
  mkdirSync(join(data, 'linkedin'));
  writeFileSync(join(data, 'linkedin/1999-01-01-weekly.json'), JSON.stringify({ id: '1999-01-01-weekly', reportId: '1999-01-01-weekly', date: '1999-01-01', text: 'plain' }));
  const r = node(['tools/validate.mjs', data]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /linkedin\/1999-01-01-weekly\.json: 잠긴 LinkedIn 글 모양이 아닙니다/);
  assert.match(r.stdout, /linkedin\/1999-01-01-weekly\.json: 짝이 되는 보고서가 없습니다/);
});

test('buildIndex·dataKeepList: 링크드인 파일 목록과 오프라인 저장', () => {
  const d = loadData(fixtures);
  const idx = buildIndex(d.itemFiles, d.reports, config, new Date('2026-12-05T09:00:00+09:00'), [], [], [], [], new Map(), ['b.json', 'a.json']);
  assert.deepEqual(idx.linkedinFiles, ['a.json', 'b.json']);
  assert.ok(dataKeepList(idx).includes('data/linkedin/a.json'));
});

test('설정: CX 2회차 목록 12곳, 모두 영어 이름과 종류', () => {
  const cfg = JSON.parse(readFileSync(join(root, 'config/office.json'), 'utf8'));
  assert.equal(cfg.replay.base, 'https://marcus30712.github.io/Contact-Center-Management/');
  assert.equal(cfg.replay.pages.length, 12);
  for (const p of cfg.replay.pages) {
    assert.ok(['lab', 'guide'].includes(p.kind), p.id);
    assert.match(p.title, /^[A-Za-z][A-Za-z ]+$/, p.id);
    assert.ok(p.topics.length >= 2, p.id);
  }
});
