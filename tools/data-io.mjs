import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url);

export function loadConfig() {
  return JSON.parse(readFileSync(new URL('config/office.json', root), 'utf8'));
}

function readJsonDir(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((name) => ({ name, data: JSON.parse(readFileSync(join(dir, name), 'utf8')) }));
}

// Returns { itemFiles: [{name, collectedAt, items}], items, reports, archiveFiles, archiveItems }
// 지난 기록(data/archive/items/YYYY-MM.json)은 매일 소식(items)과 섞지 않고 따로 돌려준다.
export function loadData(dataDir) {
  const itemFiles = readJsonDir(join(dataDir, 'items')).map(({ name, data }) => ({
    name, collectedAt: data.collectedAt ?? null, items: data.items ?? [],
  }));
  const reports = readJsonDir(join(dataDir, 'reports')).map(({ data }) => data);
  const archiveFiles = readJsonDir(join(dataDir, 'archive', 'items')).map(({ name, data }) => ({
    name, collectedAt: data.collectedAt ?? null, items: data.items ?? [],
  }));
  // 잠긴 X 글 초안(data/posts/<보고서 id>.json): 내용은 열 수 없고 모양만 본다
  const posts = readJsonDir(join(dataDir, 'posts')).map(({ name, data }) => ({ name, ...data }));
  // 잠긴 링크드인 글 초안(data/linkedin/<보고서 id>.json)
  const linkedin = readJsonDir(join(dataDir, 'linkedin')).map(({ name, data }) => ({ name, ...data }));
  // 책사 자문(data/advice/YYYY-MM-DD.json)과 잠긴 면접 자문(data/interview/YYYY-MM-DD-N.json)
  const advice = readJsonDir(join(dataDir, 'advice')).map(({ name, data }) => ({ name, ...data }));
  const interviews = readJsonDir(join(dataDir, 'interview')).map(({ name, data }) => ({ name, ...data }));
  return { itemFiles, items: itemFiles.flatMap((f) => f.items), reports, archiveFiles, archiveItems: archiveFiles.flatMap((f) => f.items), posts, linkedin, advice, interviews, en: loadEn(dataDir) };
}

// 영어 덧씌우기(data/en/<원본과 같은 상대 경로>) → Map(상대 경로 → JSON)
export const EN_DIRS = ['items', 'reports', 'archive/items', 'advice'];
export function loadEn(dataDir) {
  const out = new Map();
  for (const sub of EN_DIRS) for (const { name, data } of readJsonDir(join(dataDir, 'en', ...sub.split('/')))) out.set(`${sub}/${name}`, data);
  return out;
}
