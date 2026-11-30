// 봇이 일하기 전에 읽을 맥락을 JSON으로 출력한다.
// 사용법: node tools/context.mjs collect|briefing|weekly [--date YYYY-MM-DD] [--data data]
import { seoulDate } from '../lib/dates.js';
import {
  briefingWindow, weeklyWindow, itemsInWindow, collectContext, pastIdeaTitles, knownTags,
} from '../lib/windows.js';
import { loadData } from './data-io.mjs';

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
} else {
  console.error('사용법: node tools/context.mjs collect|briefing|weekly [--date YYYY-MM-DD] [--data 폴더]');
  process.exit(2);
}
console.log(JSON.stringify(out, null, 1));
