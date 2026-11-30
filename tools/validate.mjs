// 모든 데이터 파일을 검사한다. 사용법: node tools/validate.mjs [dataDir=data]
import { validateItem, validateReport, findDuplicateUrls } from '../lib/schema.js';
import { briefingWindow, weeklyWindow, itemsInWindow, pastIdeaTitles } from '../lib/windows.js';
import { loadConfig, loadData } from './data-io.mjs';

const dataDir = process.argv[2] ?? 'data';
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
for (const report of data.reports) {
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
