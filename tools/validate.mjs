// 모든 데이터 파일을 검사한다. 사용법: node tools/validate.mjs [dataDir=data] [--date YYYY-MM-DD(기본: 서울 오늘)]
// 월간·분기 보고의 흐름 숫자는 발행하는 날(보고서 날짜 = --date)에만 다시 계산해 맞춰 본다.
import { validateItem, validateReport, findDuplicateUrls } from '../lib/schema.js';
import { briefingWindow, weeklyWindow, itemsInWindow, pastIdeaTitles } from '../lib/windows.js';
import { loadConfig, loadData } from './data-io.mjs';
import { flowTable, periodFor, weeklyIn } from '../lib/periods.js';
import { seoulDate } from '../lib/dates.js';

const args = process.argv.slice(2);
const di = args.indexOf('--date');
const today = di >= 0 ? args[di + 1] : seoulDate(new Date());
const dataDir = args.filter((a, i) => !a.startsWith('--') && (di < 0 || i !== di + 1))[0] ?? 'data';
const config = loadConfig();
const errors = [];
let data;
try {
  data = loadData(dataDir);
} catch (e) {
  console.log(`JSON 파일을 읽을 수 없습니다: ${e.message}`);
  process.exit(1);
}

for (const file of data.itemFiles) {
  if (!file.collectedAt) errors.push(`items/${file.name}: collectedAt이 없습니다`);
  for (const it of file.items) {
    errors.push(...validateItem(it, config));
    if (it.collected && `${it.collected}.json` !== file.name) errors.push(`${it.id}: 수집일과 파일 이름이 다릅니다`);
  }
}
for (const url of findDuplicateUrls(data.items)) errors.push(`같은 링크가 두 번 있습니다: ${url}`);

const byId = new Map(data.items.map((it) => [it.id, it]));
const ids = data.items.map((it) => it.id);
if (new Set(ids).size !== ids.length) errors.push('같은 소식 id가 두 번 있습니다');
const weeklyIds = data.reports.filter((r) => r.type === 'weekly').map((r) => r.id);
for (const report of data.reports) {
  if (report.type === 'monthly' || report.type === 'quarterly') {
    const opts = {
      windowCount: weeklyIn(data.reports, periodFor(report.type, report.date)).length,
      pastIdeaTitles: [],
      weeklyIds,
      flowTable: report.date === today ? flowTable(data.reports, report.type, report.date) : undefined,
    };
    errors.push(...validateReport(report, byId, opts, config));
    continue;
  }
  const window = report.type === 'weekly'
    ? weeklyWindow(report.date, data.reports)
    : briefingWindow(report.date, data.reports);
  const opts = {
    windowCount: itemsInWindow(data.items, window).length,
    pastIdeaTitles: pastIdeaTitles(data.reports, report.date),
  };
  errors.push(...validateReport(report, byId, opts, config));
}

if (errors.length) {
  for (const e of errors) console.log(e);
  process.exit(1);
}
console.log(`검사 통과: 소식 ${data.items.length}건, 보고서 ${data.reports.length}건`);
