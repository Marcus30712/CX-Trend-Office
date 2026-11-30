import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  briefingWindow, weeklyWindow, itemsInWindow, collectContext, pastIdeaTitles,
} from '../lib/windows.js';
import { item } from './helpers.js';

const rep = (date, type, ideas = []) => ({ id: `${date}-${type}`, type, date, ideas });

test('briefingWindow: from previous briefing, ignoring weeklies', () => {
  const reports = [rep('2026-12-04', 'briefing'), rep('2026-12-05', 'weekly')];
  assert.deepEqual(briefingWindow('2026-12-07', reports), { from: '2026-12-04', to: '2026-12-07' });
});

test('briefingWindow: no previous briefing → 3 days back', () => {
  assert.deepEqual(briefingWindow('2026-12-02', []), { from: '2026-11-29', to: '2026-12-02' });
});

test('briefingWindow: rerun on same day keeps the same window', () => {
  const reports = [rep('2026-12-04', 'briefing'), rep('2026-12-07', 'briefing')];
  assert.deepEqual(briefingWindow('2026-12-07', reports), { from: '2026-12-04', to: '2026-12-07' });
});

test('weeklyWindow: from previous weekly, else 7 days back', () => {
  assert.deepEqual(weeklyWindow('2026-12-12', [rep('2026-12-05', 'weekly'), rep('2026-12-11', 'briefing')]),
    { from: '2026-12-05', to: '2026-12-12' });
  assert.deepEqual(weeklyWindow('2026-12-12', []), { from: '2026-12-05', to: '2026-12-12' });
});

test('itemsInWindow: excludes from-day, includes to-day', () => {
  const a = item({ id: 'a', collected: '2026-12-04' });
  const b = item({ id: 'b', collected: '2026-12-05' });
  const c = item({ id: 'c', collected: '2026-12-07' });
  const got = itemsInWindow([a, b, c], { from: '2026-12-04', to: '2026-12-07' }).map((x) => x.id);
  assert.deepEqual(got, ['b', 'c']);
});

test('collectContext: only items collected in the last 60 days', () => {
  const old = item({ id: 'old', url: 'https://x.com/old', title: '옛날', collected: '2026-10-02' }); // 61일 전
  const mid = item({ id: 'mid', url: 'https://x.com/mid', title: '40일 전', collected: '2026-10-23' });
  const recent = item({ id: 'new', url: 'https://x.com/new', title: '최근', collected: '2026-11-15' });
  const ctx = collectContext([old, mid, recent], '2026-12-02');
  assert.deepEqual(ctx.knownUrls, ['https://x.com/mid', 'https://x.com/new']);
  assert.deepEqual(ctx.knownTitles, ['40일 전', '최근']);
});

test('pastIdeaTitles: earlier reports only', () => {
  const reports = [
    rep('2026-12-05', 'weekly', [{ title: '전' }]),
    rep('2026-12-12', 'weekly', [{ title: '오늘' }]),
  ];
  assert.deepEqual(pastIdeaTitles(reports, '2026-12-12'), ['전']);
});
