import { addDays, daysBetween } from './dates.js';

function windowFrom(date, reports, type, fallbackDays) {
  const prev = reports
    .filter((r) => r.type === type && r.date < date)
    .map((r) => r.date)
    .sort()
    .pop();
  return { from: prev ?? addDays(date, -fallbackDays), to: date };
}

export function briefingWindow(date, reports) {
  return windowFrom(date, reports, 'briefing', 3);
}

export function weeklyWindow(date, reports) {
  return windowFrom(date, reports, 'weekly', 7);
}

export function itemsInWindow(items, { from, to }) {
  return items.filter((it) => (from === null || it.collected > from) && it.collected <= to);
}

export function collectContext(items, today) {
  const recent = items.filter((it) => daysBetween(it.collected, today) <= 30);
  return { knownUrls: recent.map((it) => it.url), knownTitles: recent.map((it) => it.title) };
}

export function buildIndex(itemFiles, reports, config, now) {
  const files = [...itemFiles].sort((a, b) => b.name.localeCompare(a.name));
  const newest = files[0] ?? null;
  const itemsById = new Map(itemFiles.flatMap((f) => f.items).map((it) => [it.id, it]));
  const sortedReports = [...reports].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const lastReport = sortedReports[0] ?? null;

  const bots = {};
  for (const bot of config.bots) {
    if (bot.id === 'editor') {
      bots.editor = { lastRun: lastReport?.createdAt ?? null, newCount: lastReport ? 1 : 0 };
    } else {
      bots[bot.id] = {
        lastRun: newest?.collectedAt ?? null,
        newCount: newest ? newest.items.filter((it) => it.bot === bot.id).length : 0,
      };
    }
  }

  return {
    generatedAt: now.toISOString(),
    lastCollectedAt: files.map((f) => f.collectedAt).filter(Boolean).sort().pop() ?? null,
    itemFiles: files.map((f) => f.name),
    reports: sortedReports.map((r) => ({
      id: r.id,
      type: r.type,
      date: r.date,
      headline: r.headline,
      itemCount: r.itemIds.length,
      ideaCount: r.ideas.length,
      industries: [...new Set(r.itemIds.flatMap((id) => itemsById.get(id)?.industries ?? []))],
    })),
    bots,
  };
}

export function pastIdeaTitles(reports, beforeDate) {
  return reports
    .filter((r) => r.date < beforeDate)
    .flatMap((r) => (r.ideas ?? []).map((i) => i.title));
}
