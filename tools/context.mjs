// 봇이 일하기 전에 읽을 맥락을 JSON으로 출력한다.
// 사용법: node tools/context.mjs collect|briefing|weekly|monthly|quarterly [--date YYYY-MM-DD] [--data data]
//        node tools/context.mjs archive --month YYYY-MM | archive-quarter --quarter YYYY-QN [--data data]
import { seoulDate } from '../lib/dates.js';
import {
  briefingWindow, weeklyWindow, itemsInWindow, collectContext, pastIdeaTitles, knownTags,
} from '../lib/windows.js';
import { loadData } from './data-io.mjs';
import { flowTable, periodLabel, weeklyIn } from '../lib/periods.js';
import { reviewPeriod } from '../lib/schema.js';
import { ROLES, ADVISORS } from '../lib/advice.js';
import { daysBetween } from '../lib/dates.js';

const args = process.argv.slice(2);
const mode = args[0];
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const date = opt('--date', seoulDate(new Date()));
const { items, reports, archiveItems, advice } = loadData(opt('--data', 'data'));

let out;
if (mode === 'collect') {
  // 지난 기록 가운데 최근 60일 안에 발행된 것도 같은 링크·같은 사건을 피하도록 함께 알려 준다
  out = { date, ...collectContext([...items, ...archiveItems.map((it) => ({ ...it, collected: it.published }))], date) };
} else if (mode === 'briefing' || mode === 'weekly') {
  const window = mode === 'weekly' ? weeklyWindow(date, reports) : briefingWindow(date, reports);
  const inWindow = itemsInWindow(items, window);
  out = { date, window, windowCount: inWindow.length, items: inWindow, pastIdeaTitles: pastIdeaTitles(reports, date) };
  if (mode === 'weekly') out.knownTags = knownTags(reports, date);
} else if (mode === 'monthly' || mode === 'quarterly') {
  // 숫자(flowTable)는 코드가 계산한다. 봇은 flows 의 숫자·상태를 그대로 옮기고 글만 쓴다.
  const table = flowTable(reports, mode, date);
  const inside = (p) => p && p.from >= table.period.from && p.to <= table.period.to;
  const prevReport = reports
    .filter((r) => r.type === mode && r.date < date)
    .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;
  out = {
    date,
    period: table.period,
    prev: table.prev,
    label: periodLabel(mode, table.period),
    windowCount: table.total,
    flowTable: table,
    weekly: weeklyIn(reports, table.period),
    prevWeekly: weeklyIn(reports, table.prev),
    prevReport,
    // 기간 안에 모은 소식 + 기간 주간 보고가 근거로 단 소식(달 첫 주는 앞 달 말 소식을 달 수 있음)
    items: items.filter((it) => (it.collected >= table.period.from && it.collected <= table.period.to)
      || weeklyIn(reports, table.period).some((w) => [...w.itemIds, ...(w.trends ?? []).flatMap((t) => t.itemIds ?? [])].includes(it.id))),
  };
  if (mode === 'quarterly') out.monthly = reports.filter((r) => r.type === 'monthly' && inside(r.period));
} else if (mode === 'archive' || mode === 'archive-quarter') {
  // 지난 기록: 그 달(또는 분기)의 지난 소식과, 겹치면 안 되는 이미 쌓인 링크·제목 전부
  const q = /^(\d{4})-Q([1-4])$/.exec(opt('--quarter', '') ?? '');
  const month = opt('--month', '');
  const reviewId = mode === 'archive' ? `${month}-review` : (q ? `${q[1]}-q${q[2]}-review` : '');
  const p = reviewPeriod(reviewId);
  if (!p) {
    console.error(mode === 'archive' ? '--month YYYY-MM 이 필요합니다' : '--quarter YYYY-QN 이 필요합니다');
    process.exit(2);
  }
  const all = [...items, ...archiveItems];
  out = {
    reviewId,
    period: { from: p.from, to: p.to },
    knownUrls: all.map((it) => it.url),
    knownTitles: all.map((it) => it.title),
    items: archiveItems.filter((it) => p.months.some((m) => it.id.startsWith(`${m}-arc-`))),
  };
  if (mode === 'archive') out = { month, ...out };
  else out = { quarter: opt('--quarter'), months: p.months, ...out, monthReviews: reports.filter((r) => r.type === 'review' && r.scope === 'month' && p.months.some((m) => r.id === `${m}-review`)) };
} else if (mode === 'advice') {
  // 책사 자문: 그날 주간 보고와 그 소식, 최근 60일 소식(근거 후보), 지난 자문(같은 말 되풀이 피하기)
  const weekly = reports.find((r) => r.type === 'weekly' && r.date === date) ?? null;
  const cited = new Set(weekly ? [...weekly.itemIds, ...(weekly.trends ?? []).flatMap((t) => t.itemIds ?? [])] : []);
  const prev = advice.filter((a) => a.date < date).sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;
  out = {
    date,
    weekly,
    items: items.filter((it) => cited.has(it.id)),
    recentItems: items.filter((it) => it.collected <= date && daysBetween(it.collected, date) <= 60),
    prevAdvice: prev ? (({ name, ...a }) => a)(prev) : null,
    roles: ROLES,
    advisors: ADVISORS,
  };
} else {
  console.error('사용법: node tools/context.mjs collect|briefing|weekly|monthly|quarterly [--date YYYY-MM-DD] [--data 폴더]');
  process.exit(2);
}
console.log(JSON.stringify(out, null, 1));
