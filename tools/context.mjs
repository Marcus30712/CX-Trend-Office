// 봇이 일하기 전에 읽을 맥락을 JSON으로 출력한다.
// 사용법: node tools/context.mjs collect|briefing|weekly|monthly|quarterly [--date YYYY-MM-DD] [--data data]
import { seoulDate } from '../lib/dates.js';
import {
  briefingWindow, weeklyWindow, itemsInWindow, collectContext, pastIdeaTitles, knownTags,
} from '../lib/windows.js';
import { loadData } from './data-io.mjs';
import { flowTable, periodLabel, weeklyIn } from '../lib/periods.js';

const args = process.argv.slice(2);
const mode = args[0];
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const date = opt('--date', seoulDate(new Date()));
const { items, reports } = loadData(opt('--data', 'data'));

let out;
if (mode === 'collect') {
  out = { date, ...collectContext(items, date) };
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
} else {
  console.error('사용법: node tools/context.mjs collect|briefing|weekly|monthly|quarterly [--date YYYY-MM-DD] [--data 폴더]');
  process.exit(2);
}
console.log(JSON.stringify(out, null, 1));
