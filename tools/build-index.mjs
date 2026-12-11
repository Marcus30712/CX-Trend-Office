// data/index.json을 다시 만든다. 사용법: node tools/build-index.mjs [dataDir=data]
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildIndex } from '../lib/windows.js';
import { loadConfig, loadData } from './data-io.mjs';

const dataDir = process.argv[2] ?? 'data';
const { itemFiles, reports, archiveItems, posts, linkedin, advice, interviews, en } = loadData(dataDir);
const names = (list) => list.map((p) => p.name);
const index = buildIndex(itemFiles, reports, loadConfig(), new Date(), archiveItems, names(posts), names(advice), names(interviews), en, names(linkedin));
writeFileSync(join(dataDir, 'index.json'), JSON.stringify(index, null, 1) + '\n');
console.log(`index.json 생성: 소식 파일 ${index.itemFiles.length}개, 보고서 ${index.reports.length}건`);
