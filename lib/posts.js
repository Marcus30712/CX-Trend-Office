// X 글 초안: 글자 수 세기, 잠그기 전 검사, X 글쓰기 주소.
export const PLACEHOLDER = '[내 경험 한 줄]';
export const X_LIMIT = 280; // 무료 계정
export const POST_TAGS = '#고객센터 #고객경험';
import { openJson } from './seal.js';

// 링크: http 주소(영문·숫자·기호까지만, X는 한글을 주소로 보지 않는다)와 X가 링크로 바꾸는 도메인 이름
const URL_RE = /https?:\/\/[\x21-\x7e]+|\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|co|kr|ai|me|ly|app|dev|so|tv|gov|edu|info|biz|us|uk|jp|cn)\b(?:\/[\x21-\x7e]*)?/gi;
const URL_WEIGHT = 23;

// X 방식: 링크는 23, 한글·한자·일본어 등은 2, 나머지(영문·숫자·기호·공백)는 1
export function xLength(text, url) {
  let n = 0;
  const body = String(text ?? '').replace(URL_RE, () => { n += URL_WEIGHT; return ''; });
  for (const ch of body) {
    const c = ch.codePointAt(0);
    n += (c <= 0x10ff || (c >= 0x2000 && c <= 0x200d) || (c >= 0x2010 && c <= 0x201f) || (c >= 0x2032 && c <= 0x2037)) ? 1 : 2;
  }
  if (url) n += 1 + URL_WEIGHT; // X 글쓰기 화면은 본문 뒤에 띄어 쓰고 링크를 붙인다
  return n;
}

// 경험을 말하는 듯한 1인칭 표현 (빈칸 없이 쓰면 지어낸 경험담일 수 있다)
export const EXPERIENCE_RE = /(제가|저는|저도|제\s?경험|했었|했던|였던|일했|받았을\s?때)/;

export function checkDrafts(drafts, report, itemsById) {
  const errors = [];
  const id = report?.id ?? '(보고서)';
  const want = report?.type === 'weekly' ? 3 : 2;
  const label = report?.type === 'weekly' ? '주간 보고는' : '브리핑은';
  if (!Array.isArray(drafts)) return [`${id}: 초안은 목록이어야 합니다`];
  if (drafts.length !== want) errors.push(`${id}: ${label} X 글 ${want}개여야 합니다 (지금 ${drafts.length}개)`);
  const cited = new Set([
    ...(report?.itemIds ?? []),
    ...['trends', 'ideas'].flatMap((k) => (report?.[k] ?? []).flatMap((x) => x.itemIds ?? [])),
  ]);
  drafts.forEach((p, i) => {
    const at = `${id} X 글 ${i + 1}`;
    const text = typeof p?.text === 'string' ? p.text.trim() : '';
    if (!text) { errors.push(`${at}: 본문이 비어 있습니다`); return; }
    if (!['news', 'cheer'].includes(p.kind)) errors.push(`${at}: kind는 news 또는 cheer여야 합니다`);
    if (p.url !== undefined && !/^https:\/\/\S+$/.test(p.url)) errors.push(`${at}: url은 https 주소여야 합니다`);
    if (/https?:\/\//i.test(text)) errors.push(`${at}: 본문에 주소를 쓰지 마세요. 주소는 url 칸에 넣습니다`);
    const len = xLength(text, p.url);
    if (len > X_LIMIT) errors.push(`${at}: X 글자 수 ${len}이 ${X_LIMIT}을 넘습니다`);
    if (!text.endsWith(POST_TAGS)) errors.push(`${at}: ${POST_TAGS}으로 끝나야 합니다`);
    if (!cited.has(p.itemId) || !itemsById.has(p.itemId)) errors.push(`${at}: itemId(${p.itemId})가 이 보고서의 소식이 아닙니다`);
    if (text.includes('사장님')) errors.push(`${at}: X 글은 사용자 본인의 글이라 "사장님"을 쓰지 않습니다`);
    if (EXPERIENCE_RE.test(text) && !text.includes(PLACEHOLDER)) errors.push(`${at}: 경험담처럼 보이는 문장은 지어내지 말고 ${PLACEHOLDER} 빈칸으로 두세요`);
  });
  return errors;
}

export function intentUrl(text, url) {
  return `https://x.com/intent/post?text=${encodeURIComponent(text)}${url ? `&url=${encodeURIComponent(url)}` : ''}`;
}

// 잠긴 파일들을 연다. 안 열리는 파일은 건너뛰고, 하나도 못 열었을 때만 열쇠가 틀린 것으로 본다
export async function openPostFiles(files, privateKey) {
  const opened = [];
  let failed = 0;
  for (const f of files) {
    if (!f?.sealed) continue;
    try {
      opened.push({ reportId: f.reportId, date: f.date, posts: await openJson(f.sealed, privateKey) });
    } catch {
      failed += 1;
    }
  }
  return { opened, failed, wrongKey: failed > 0 && opened.length === 0 };
}

// 조사원 화면의 "X에서 쓰기": 소식 제목 + 태그. 링크(url 칸)까지 넣어 280자를 넘으면 제목을 줄인다.
export function shareText(title, url = 'https://x.co') {
  const tail = ` ${POST_TAGS}`;
  let t = String(title).trim();
  if (xLength(t + tail, url) <= X_LIMIT) return t + tail;
  const chars = [...t];
  while (chars.length && xLength(`${chars.join('')}…${tail}`, url) > X_LIMIT) chars.pop();
  return `${chars.join('').trimEnd()}…${tail}`;
}
