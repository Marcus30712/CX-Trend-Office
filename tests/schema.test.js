import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateItem, validateReport, findDuplicateUrls } from '../lib/schema.js';
import { config, item, briefing, weekly, itemsMap } from './helpers.js';

test('validateItem: valid item has no errors', () => {
  assert.deepEqual(validateItem(item(), config), []);
});

test('validateItem: only https urls allowed', () => {
  assert.ok(validateItem(item({ url: 'http://example.com' }), config).length > 0);
  assert.ok(validateItem(item({ url: 'javascript:alert(1)' }), config).length > 0);
});

test('validateItem: bot must be a researcher in config', () => {
  assert.ok(validateItem(item({ bot: 'editor' }), config).length > 0);
  assert.ok(validateItem(item({ bot: 'nobody' }), config).length > 0);
});

test('validateItem: industries non-empty and known', () => {
  assert.ok(validateItem(item({ industries: [] }), config).length > 0);
  assert.ok(validateItem(item({ industries: ['space'] }), config).length > 0);
});

test('validateItem: published within 60 days before collected', () => {
  assert.ok(validateItem(item({ published: '2026-10-02' }), config).length > 0); // 61 days
  assert.deepEqual(validateItem(item({ published: '2026-10-03' }), config), []); // 60 days
  assert.deepEqual(validateItem(item({ published: '2026-11-01' }), config), []); // 31 days
  assert.ok(validateItem(item({ published: '2026-12-03' }), config).length > 0); // after collected
});

test('validateItem: summary required and at most 400 chars', () => {
  assert.ok(validateItem(item({ summary: '' }), config).length > 0);
  assert.ok(validateItem(item({ summary: 'ㄱ'.repeat(401) }), config).length > 0);
});

test('validateItem: every required field must exist', () => {
  for (const key of ['id', 'title', 'summary', 'source', 'url', 'published', 'bot', 'industries', 'collected']) {
    const it = item();
    delete it[key];
    assert.ok(validateItem(it, config).length > 0, key);
  }
});

test('findDuplicateUrls: same url and trailing-slash variant are duplicates', () => {
  const a = item({ id: 'a', url: 'https://example.com/x' });
  const b = item({ id: 'b', url: 'https://example.com/x/' });
  const c = item({ id: 'c', url: 'https://example.com/y' });
  assert.deepEqual(findDuplicateUrls([a, b, c]), ['https://example.com/x']);
  assert.deepEqual(findDuplicateUrls([a, c]), []);
});

test('validateReport briefing: 3 to 7 items when enough are available', () => {
  const { ids, map } = itemsMap(10);
  const opts = { windowCount: 10, pastIdeaTitles: [] };
  assert.ok(validateReport(briefing({ itemIds: ids.slice(0, 2) }), map, opts, config).length > 0);
  assert.deepEqual(validateReport(briefing({ itemIds: ids.slice(0, 3) }), map, opts, config), []);
  assert.deepEqual(validateReport(briefing({ itemIds: ids.slice(0, 7) }), map, opts, config), []);
  assert.ok(validateReport(briefing({ itemIds: ids.slice(0, 8) }), map, opts, config).length > 0);
});

test('validateReport briefing: fewer items allowed when window is small', () => {
  const { ids, map } = itemsMap(2);
  assert.deepEqual(validateReport(briefing({ itemIds: ids }), map, { windowCount: 2, pastIdeaTitles: [] }, config), []);
  assert.deepEqual(validateReport(briefing({ itemIds: [] }), map, { windowCount: 0, pastIdeaTitles: [] }, config), []);
});

test('validateReport: unknown item id is an error', () => {
  const { map } = itemsMap(3);
  const r = briefing({ itemIds: ['i0', 'i1', 'missing'] });
  assert.ok(validateReport(r, map, { windowCount: 3, pastIdeaTitles: [] }, config).length > 0);
});

test('validateReport briefing: 1 or 2 ideas', () => {
  const { map } = itemsMap(0);
  const opts = { windowCount: 0, pastIdeaTitles: [] };
  assert.ok(validateReport(briefing({ ideas: [] }), map, opts, config).length > 0);
  const three = [1, 2, 3].map((n) => ({ title: `t${n}`, description: 'd', itemIds: [] }));
  assert.ok(validateReport(briefing({ ideas: three }), map, opts, config).length > 0);
});

test('validateReport weekly: 2 or 3 ideas, at least one trend (week with items)', () => {
  const { map } = itemsMap(0);
  const opts = { windowCount: 5, pastIdeaTitles: [] };
  assert.deepEqual(validateReport(weekly(), map, opts, config), []);
  const one = [{ title: 'x', description: 'd', itemIds: [] }];
  const four = [1, 2, 3, 4].map((n) => ({ title: `t${n}`, description: 'd', itemIds: [] }));
  assert.ok(validateReport(weekly({ ideas: one }), map, opts, config).length > 0);
  assert.ok(validateReport(weekly({ ideas: four }), map, opts, config).length > 0);
  assert.ok(validateReport(weekly({ trends: [] }), map, opts, config).length > 0);
});

test('validateReport weekly: idea titles must not repeat past ones', () => {
  const { map } = itemsMap(0);
  const opts = { windowCount: 0, pastIdeaTitles: ['  아이디어 a '] };
  assert.ok(validateReport(weekly(), map, opts, config).length > 0);
});

test('validateReport weekly: industrySummary keys must be known industries', () => {
  const { map } = itemsMap(0);
  const opts = { windowCount: 0, pastIdeaTitles: [] };
  assert.ok(validateReport(weekly({ industrySummary: { space: 'x' } }), map, opts, config).length > 0);
});

test('validateReport: pmNote required, non-empty, at most 300 chars', () => {
  const { map } = itemsMap(0);
  const opts = { windowCount: 0, pastIdeaTitles: [] };
  const noNote = briefing();
  delete noNote.pmNote;
  assert.ok(validateReport(noNote, map, opts, config).some((e) => e.includes('민소민 PM 한마디')));
  assert.ok(validateReport(briefing({ pmNote: '  ' }), map, opts, config).length > 0);
  assert.ok(validateReport(briefing({ pmNote: 'ㄱ'.repeat(301) }), map, opts, config).length > 0);
  assert.deepEqual(validateReport(briefing({ pmNote: 'ㄱ'.repeat(300) }), map, opts, config), []);
});
