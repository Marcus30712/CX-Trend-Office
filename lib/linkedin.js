// 링크드인 글 초안: 단어 수, 복사할 글, 공유 창 주소, 잠그기 전 검사.
// 설계: docs/superpowers/specs/2026-12-11-linkedin-design.md
import { hasHangul, numbersFoundIn } from './i18n.js';

export const LI_PLACEHOLDER = '[one line from my experience]';
export const LI_MIN_WORDS = 60;
export const LI_MAX_WORDS = 120;
export const LI_FIRST_LINE = 150;
const ITEM_TAGS = '#CustomerExperience #ContactCenter';
const TAG_LINE = /^#[A-Za-z][A-Za-z0-9]*(?:\s+#[A-Za-z][A-Za-z0-9]*){0,2}$/;
const ANY_TAG_LINE = /^(?:#\S+\s*)+$/;

// 뜻 없는 상투어 ('AI가 쓴 티')
export const CLICHES = ["in today's fast-paced world", 'game-changer', 'game changer', 'delve', 'let that sink in', "i'm thrilled",
  'excited to share', 'unlock', 'revolutionize', 'landscape', 'paradigm shift', 'synergy', 'navigate the', 'in the ever-evolving'];
// 경험담처럼 보이는 1인칭 (빈칸 없이 쓰면 지어낸 경험일 수 있다)
const EXPERIENCE_RE = /\b(I remember|when I was|in my experience|I've seen|I have seen|I once|back when I|at my last job)\b/i;
// 둥근 따옴표(’)도 곧은 따옴표로 보고 맞춰 본다
const plain = (s) => String(s).replace(/[\u2018\u2019]/g, "'");
// 상투어는 낱말 단위로 (unlock이 unlocked를, landscape가 landscaped를 잡지 않게)
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const CLICHE_RES = CLICHES.map((c) => [c, new RegExp(`(?<![A-Za-z])${escRe(c)}(?![A-Za-z])`, 'i')]);
// 이모지: 이어 붙인 이모지(👨‍💻)는 하나로, ™©® 같은 기호는 세지 않는다
const emojiCount = (s) => (String(s).replace(/[\u00a9\u00ae\u2122\u203c\u2049]/g, '').match(/\p{Extended_Pictographic}(?:\uFE0F)?(?:\u200d\p{Extended_Pictographic}(?:\uFE0F)?)*/gu) ?? []).length;

// 마지막 줄이 해시태그 줄이면 떼어 낸다
function splitTags(text) {
  const lines = String(text ?? '').trimEnd().split('\n');
  const last = lines.at(-1)?.trim() ?? '';
  return ANY_TAG_LINE.test(last) ? { body: lines.slice(0, -1).join('\n').trimEnd(), tags: last } : { body: lines.join('\n'), tags: '' };
}

export function wordCount(text) {
  return splitTags(text).body.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

export function liShareUrl(url) {
  return url ? `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` : 'https://www.linkedin.com/feed/';
}

// 복사할 글: 본문, (CX 2회차 한 줄), (원문 주소), 해시태그 줄
export function liCopyText(text, url, replay) {
  const { body, tags } = splitTags(text);
  return [body, replay, url, tags].filter(Boolean).join('\n\n');
}

// 최근에 모은 소식의 LinkedIn 버튼: 영어 제목으로 짧은 틀
export function itemLinkedinText(title, url) {
  return [title, LI_PLACEHOLDER, url, ITEM_TAGS].filter(Boolean).join('\n\n');
}

// CX 2회차 페이지로 가는 한 줄 (영어로 열리는 주소)
export function replayLine(config, id) {
  const page = config?.replay?.pages?.find((p) => p.id === id);
  if (!id || !page) return null;
  const url = `${config.replay.base}${page.path}/?lang=en`;
  return page.kind === 'lab' ? `I built a small practice lab for this: ${url}` : `I wrote a short step-by-step guide on this: ${url}`;
}

export function checkLinkedinDrafts(drafts, report, itemsById, config) {
  const errors = [];
  const id = report?.id ?? '(보고서)';
  if (!Array.isArray(drafts)) return [`${id}: 초안은 목록이어야 합니다`];
  if (drafts.length !== 2) errors.push(`${id}: 주간 보고는 LinkedIn 초안 2개여야 합니다 (지금 ${drafts.length}개)`);
  const kinds = drafts.map((d) => d?.kind).sort().join(',');
  if (drafts.length === 2 && kinds !== 'insight,question') errors.push(`${id}: insight 1개와 question 1개여야 합니다`);
  if (drafts.filter((d) => d?.replay).length > 1) errors.push(`${id}: CX 2회차 연결(replay)은 한 주에 하나까지입니다`);
  const cited = new Set([
    ...(report?.itemIds ?? []),
    ...['trends', 'ideas'].flatMap((k) => (report?.[k] ?? []).flatMap((x) => x.itemIds ?? [])),
  ]);
  drafts.forEach((d, i) => {
    const at = `${id} LinkedIn 글 ${i + 1}`;
    const text = typeof d?.text === 'string' ? d.text.trim() : '';
    if (!text) { errors.push(`${at}: 본문이 비어 있습니다`); return; }
    if (!['insight', 'question'].includes(d.kind)) errors.push(`${at}: kind는 insight 또는 question이어야 합니다`);
    const { body, tags } = splitTags(text);
    const words = wordCount(text);
    if (words < LI_MIN_WORDS || words > LI_MAX_WORDS) errors.push(`${at}: 본문은 ${LI_MIN_WORDS}~${LI_MAX_WORDS}단어여야 합니다 (지금 ${words})`);
    const first = body.split('\n')[0].trim();
    if (first.length > LI_FIRST_LINE) errors.push(`${at}: 첫 줄은 ${LI_FIRST_LINE}자 이하여야 합니다 (지금 ${first.length})`);
    const paras = body.split(/\n\s*\n/).filter((p) => p.trim()).length;
    if (paras < 2 || paras > 4) errors.push(`${at}: 빈 줄로 나뉜 문단이 2~4개여야 합니다 (지금 ${paras})`);
    if (!TAG_LINE.test(tags)) errors.push(`${at}: 마지막 줄은 해시태그 1~3개여야 합니다`);
    if (emojiCount(text) > 1) errors.push(`${at}: 이모지는 1개까지입니다`);
    if (hasHangul(text)) errors.push(`${at}: 영어 글에 한글이 있습니다`);
    if (/\bBoss\b/.test(text)) errors.push(`${at}: 주인의 목소리로 쓰는 글이라 "Boss"를 쓰지 않습니다`);
    if (/https?:\/\/|www\./i.test(text)) errors.push(`${at}: 본문에 주소를 쓰지 마세요. 주소는 url 칸에 넣습니다`);
    const cliche = CLICHE_RES.find(([, re]) => re.test(plain(text)))?.[0];
    if (cliche) errors.push(`${at}: 상투어 "${cliche}"를 빼 주세요`);
    if (EXPERIENCE_RE.test(plain(text)) && !text.includes(LI_PLACEHOLDER)) errors.push(`${at}: 경험담처럼 보이는 문장은 지어내지 말고 ${LI_PLACEHOLDER} 빈칸으로 두세요`);
    if (d.kind === 'question' && !/[A-Za-z0-9)]\?(?=\s|$)/.test(body)) errors.push(`${at}: question 글에는 물음표로 끝나는 질문이 있어야 합니다`);
    if (d.url !== undefined && !/^https:\/\/\S+$/.test(d.url)) errors.push(`${at}: url은 https 주소여야 합니다`);
    const item = itemsById.get(d.itemId);
    if (!cited.has(d.itemId) || !item) errors.push(`${at}: itemId(${d.itemId})가 이 보고서의 소식이 아닙니다`);
    else if (!numbersFoundIn(body, `${item.title} ${item.summary}`)) errors.push(`${at}: 근거 소식에 없는 숫자가 있습니다`);
    if (d.replay !== undefined) {
      if (d.kind !== 'insight') errors.push(`${at}: CX 2회차 연결(replay)은 insight 글에만 붙입니다`);
      if (!replayLine(config, d.replay)) errors.push(`${at}: replay(${d.replay})가 CX 2회차 목록에 없습니다`);
    }
  });
  return errors;
}
