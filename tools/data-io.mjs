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
  return { itemFiles, items: itemFiles.flatMap((f) => f.items), reports, archiveFiles, archiveItems: archiveFiles.flatMap((f) => f.items) };
}
