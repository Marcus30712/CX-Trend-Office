// 링크드인 글 초안을 검사하고 잠가 data/linkedin/<보고서 id>.json 에 쓴다. (X 글과 같은 열쇠)
// 사용법: node tools/seal-linkedin.mjs <초안.json(저장소 밖)> --report <보고서 id> [--data data] [--key 공개열쇠(기본: config postsKey)]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig, loadData } from './data-io.mjs';
import { checkLinkedinDrafts } from '../lib/linkedin.js';
import { sealJson } from '../lib/seal.js';

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const draftPath = args[0];
const reportId = opt('--report');
const dataDir = opt('--data', 'data');
const config = loadConfig();
const key = opt('--key', config.postsKey);
if (!draftPath || !reportId || !key) {
  console.error('사용법: node tools/seal-linkedin.mjs <초안.json> --report <보고서 id>');
  process.exit(2);
}
const { items, reports } = loadData(dataDir);
const report = reports.find((r) => r.id === reportId);
if (!report) { console.log(`보고서 ${reportId}를 찾을 수 없습니다. 보고서를 먼저 쓰세요.`); process.exit(1); }
const drafts = JSON.parse(readFileSync(draftPath, 'utf8'));
const errors = checkLinkedinDrafts(drafts, report, new Map(items.map((it) => [it.id, it])), config);
if (errors.length) { for (const e of errors) console.log(e); process.exit(1); }
const clean = drafts.map(({ text, url, itemId, krItemId, krUrl, kind, replay }) => ({ text: text.trim(), ...(url ? { url } : {}), itemId, ...(krItemId ? { krItemId, krUrl } : {}), kind, ...(replay ? { replay } : {}) }));
const out = { id: report.id, reportId: report.id, date: report.date, sealed: await sealJson(clean, key) };
mkdirSync(join(dataDir, 'linkedin'), { recursive: true });
writeFileSync(join(dataDir, 'linkedin', `${report.id}.json`), JSON.stringify(out, null, 1) + '\n');
console.log(`LinkedIn 글 ${clean.length}개를 잠가 data/linkedin/${report.id}.json 에 썼습니다`);
