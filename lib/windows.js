import { overlay } from './i18n.js';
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
  const recent = items.filter((it) => daysBetween(it.collected, today) <= 60);
  return { knownUrls: recent.map((it) => it.url), knownTitles: recent.map((it) => it.title) };
}

export function buildIndex(itemFiles, reports, config, now, archiveItems = [], postFiles = [], adviceFiles = [], interviewFiles = [], en = new Map(), linkedinFiles = []) {
  const files = [...itemFiles].sort((a, b) => b.name.localeCompare(a.name));
  const newest = files[0] ?? null;
  const itemsById = new Map([...itemFiles.flatMap((f) => f.items), ...archiveItems].map((it) => [it.id, it]));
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
    postFiles: [...postFiles].sort(),
    linkedinFiles: [...linkedinFiles].sort(),
    adviceFiles: [...adviceFiles].sort(),
    interviewFiles: [...interviewFiles].sort(),
    en: [...en.keys()].sort(),
    archiveFiles: [...new Set(archiveItems.map((it) => `${it.id.slice(0, 7)}.json`))].sort(),
    reports: sortedReports.map((r) => {
      const entry = {
        id: r.id,
        type: r.type,
        date: r.date,
        headline: r.headline,
        itemCount: r.itemIds.length,
        ideaCount: (r.ideas ?? []).length,
        industries: [...new Set(r.itemIds.flatMap((id) => itemsById.get(id)?.industries ?? []))],
      };
      // 영어 화면의 보고서 목록이 쓸 제목 (번역이 있을 때만)
      const enHeadline = overlay(r.headline, en.get(`reports/${r.id}.json`)?.headline);
      if (enHeadline !== r.headline) entry.enHeadline = enHeadline;
      if (r.type === 'review') {
        // 지난 기록: 화면이 불러올 지난 소식 달 목록
        const refs = [...r.itemIds, ...(r.themes ?? []).flatMap((t) => t.itemIds ?? [])];
        entry.archive = true;
        entry.scope = r.scope;
        entry.period = r.period;
        entry.months = [...new Set(refs.map((id) => itemsById.get(id)?.id.slice(0, 7)).filter(Boolean))].sort();
        entry.industries = [...new Set(refs.flatMap((id) => itemsById.get(id)?.industries ?? []))];
      }
      if (r.type === 'monthly' || r.type === 'quarterly') {
        // 근거 소식이 있는 날짜: 오프라인에서 이 소식 파일들을 항상 남긴다
        const refs = [...r.itemIds, ...(r.flows ?? []).flatMap((f) => f.itemIds ?? []), ...(r.cases ?? []).flatMap((c) => c.itemIds ?? [])];
        entry.period = r.period;
        entry.itemDates = [...new Set(refs.map((id) => itemsById.get(id)?.collected).filter(Boolean))].sort();
      }
      return entry;
    }),
    bots,
  };
}

// 지난 주간 보고에 나온 흐름 이름표 (최근에 나온 것부터). 봇이 같은 흐름에 같은 이름표를 쓰게 한다.
export function knownTags(reports, beforeDate) {
  const byTag = new Map();
  const weeklies = reports.filter((r) => r.type === 'weekly' && r.date < beforeDate)
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const r of weeklies) {
    for (const t of r.trends ?? []) {
      if (!t.tag) continue;
      const prev = byTag.get(t.tag);
      byTag.set(t.tag, { tag: t.tag, title: t.title, lastDate: r.date, count: (prev?.count ?? 0) + 1 });
    }
  }
  return [...byTag.values()].sort((a, b) => b.lastDate.localeCompare(a.lastDate) || a.tag.localeCompare(b.tag));
}

export function pastIdeaTitles(reports, beforeDate) {
  return reports
    .filter((r) => r.date < beforeDate)
    .flatMap((r) => (r.ideas ?? []).map((i) => i.title));
}
