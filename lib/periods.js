// 월간·분기 보고의 기간과 흐름 표 계산. 숫자는 여기서만 정하고, 봇은 그대로 옮겨 쓴다.
import { MONTHS_EN } from './dates.js';
import { addDays } from './dates.js';

const pad = (n) => String(n).padStart(2, '0');
const first = (y, m) => `${y}-${pad(m)}-01`; // m: 1~12 (범위 밖이면 해를 넘김)
function monthStart(y, m) {
  const yy = y + Math.floor((m - 1) / 12);
  const mm = ((m - 1) % 12 + 12) % 12 + 1;
  return first(yy, mm);
}
const ym = (d) => d.split('-').map(Number);
const span = (y, m, months) => ({ from: monthStart(y, m), to: addDays(monthStart(y, m + months), -1) });
const months = (type) => (type === 'quarterly' ? 3 : 1);

// 발행일(date)이 속한 달·분기의 바로 앞 기간
export function periodFor(type, date) {
  const [y, m] = ym(date);
  const n = months(type);
  const startMonth = type === 'quarterly' ? m - ((m - 1) % 3) : m;
  return span(y, startMonth - n, n);
}

export function prevPeriod(type, period) {
  const [y, m] = ym(period.from);
  const n = months(type);
  return span(y, m - n, n);
}

export function periodLabel(type, period, lang = 'ko') {
  const [y, m] = ym(period.from);
  if (lang === 'en') return type === 'quarterly' ? `Q${Math.floor((m - 1) / 3) + 1} ${y}` : MONTHS_EN[m - 1];
  return type === 'quarterly' ? `${y}년 ${Math.floor((m - 1) / 3) + 1}분기` : `${m}월`;
}

export function weeklyIn(reports, period) {
  return reports.filter((r) => r.type === 'weekly' && r.date >= period.from && r.date <= period.to);
}

// 비중 차이(weeks/total − prevWeeks/prevTotal)가 ±0.25 이상이면 떠오름·식음. 정수로 비교해 소수 오차를 없앤다.
export function flowStatus(weeks, total, prevWeeks, prevTotal) {
  if (prevTotal === 0) return null;
  const diff4 = 4 * (weeks * prevTotal - prevWeeks * total);
  const unit = total * prevTotal;
  if (prevWeeks === 0 || diff4 >= unit) return 'rising';
  if (weeks === 0 || -diff4 >= unit) return 'cooling';
  return 'steady';
}

function countTags(weeklies) {
  const counts = new Map();
  for (const r of weeklies) {
    for (const tag of new Set((r.trends ?? []).map((t) => t.tag).filter(Boolean))) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return counts;
}

export function flowTable(reports, type, date) {
  const period = periodFor(type, date);
  const prev = prevPeriod(type, period);
  const now = weeklyIn(reports, period);
  const before = weeklyIn(reports, prev);
  const total = now.length;
  const prevTotal = before.length;
  if (total === 0) return { period, prev, total, prevTotal, flows: [] };
  const cur = countTags(now);
  const old = countTags(before);
  const tags = [...new Set([...cur.keys(), ...old.keys()])];
  const flows = tags.map((tag) => {
    const weeks = cur.get(tag) ?? 0;
    const prevWeeks = old.get(tag) ?? 0;
    return { tag, weeks, total, prevWeeks, prevTotal, status: flowStatus(weeks, total, prevWeeks, prevTotal) };
  }).sort((a, b) => b.weeks - a.weeks || a.tag.localeCompare(b.tag));
  return { period, prev, total, prevTotal, flows };
}
