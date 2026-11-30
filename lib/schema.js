import { daysBetween } from './dates.js';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ITEM_FIELDS = ['id', 'title', 'summary', 'source', 'url', 'published', 'bot', 'industries', 'collected'];

const nonEmpty = (v) => typeof v === 'string' && v.trim() !== '';
const normTitle = (t) => String(t).trim().toLowerCase();
export const normUrl = (u) => String(u).trim().replace(/\/+$/, '');

export function validateItem(item, config) {
  const errors = [];
  const id = item?.id ?? '(id 없음)';
  for (const key of ITEM_FIELDS) {
    if (item?.[key] === undefined || item[key] === null) errors.push(`${id}: ${key} 필드가 없습니다`);
  }
  if (errors.length) return errors;

  for (const key of ['id', 'title', 'source']) {
    if (!nonEmpty(item[key])) errors.push(`${id}: ${key}가 비어 있습니다`);
  }
  if (!nonEmpty(item.summary)) errors.push(`${id}: 요약이 비어 있습니다`);
  else if (item.summary.length > 400) errors.push(`${id}: 요약이 400자를 넘습니다`);

  if (!/^https:\/\/[^\s]+$/.test(item.url)) errors.push(`${id}: 링크는 https 주소여야 합니다 (${item.url})`);

  const researchers = config.bots.filter((b) => b.id !== 'editor').map((b) => b.id);
  if (!researchers.includes(item.bot)) errors.push(`${id}: 알 수 없는 조사 봇 ${item.bot}`);

  const industryIds = config.industries.map((i) => i.id);
  if (!Array.isArray(item.industries) || item.industries.length === 0) {
    errors.push(`${id}: 산업 꼬리표가 없습니다`);
  } else {
    for (const ind of item.industries) {
      if (!industryIds.includes(ind)) errors.push(`${id}: 알 수 없는 산업 ${ind}`);
    }
  }

  if (!DATE.test(item.published) || !DATE.test(item.collected)) {
    errors.push(`${id}: 날짜 형식은 YYYY-MM-DD여야 합니다`);
  } else {
    const age = daysBetween(item.published, item.collected);
    if (age < 0) errors.push(`${id}: 발행일이 수집일보다 늦습니다`);
    if (age > 60) errors.push(`${id}: 발행일이 수집일보다 60일 넘게 오래됐습니다`);
  }
  return errors;
}

export function findDuplicateUrls(items) {
  const seen = new Set();
  const dups = new Set();
  for (const it of items) {
    const u = normUrl(it.url);
    if (seen.has(u)) dups.add(u);
    seen.add(u);
  }
  return [...dups];
}

// 흐름 이름표: 한글·영문·숫자 낱말을 '-'로 이은 2~20자 (예: AI-검수자)
export const TAG_RE = /^[가-힣A-Za-z0-9]+(-[가-힣A-Za-z0-9]+)*$/;

export function validateReport(report, itemsById, opts, config) {
  const errors = [];
  const id = report?.id ?? '(보고서 id 없음)';
  const { pastIdeaTitles } = opts;
  // 보고서를 쓸 때 기록한 기간 소식 수가 있으면 그것을 쓴다 (나중에 같은 날 수집이 더 돌아도 지난 보고서가 깨지지 않게).
  const windowCount = Number.isInteger(report.windowCount) ? report.windowCount : opts.windowCount;

  if (!['briefing', 'weekly'].includes(report.type)) errors.push(`${id}: 종류는 briefing 또는 weekly여야 합니다`);
  if (!DATE.test(report.date ?? '')) errors.push(`${id}: date 형식이 틀립니다`);
  if (!nonEmpty(report.headline)) errors.push(`${id}: headline이 비어 있습니다`);
  if (!nonEmpty(report.pmNote)) errors.push(`${id}: 민소민 PM 한마디(pmNote)가 비어 있습니다`);
  else if (report.pmNote.length > 300) errors.push(`${id}: 민소민 PM 한마디(pmNote)가 300자를 넘습니다`);
  for (const key of ['itemIds', 'trends', 'ideas']) {
    if (!Array.isArray(report[key])) errors.push(`${id}: ${key}는 목록이어야 합니다`);
  }
  if (errors.length) return errors;

  const refs = [
    ...report.itemIds,
    ...report.trends.flatMap((t) => t.itemIds ?? []),
    ...report.ideas.flatMap((i) => i.itemIds ?? []),
  ];
  for (const ref of refs) {
    if (!itemsById.has(ref)) errors.push(`${id}: 없는 소식 id ${ref}`);
  }

  const n = report.itemIds.length;
  const ideas = report.ideas.length;
  if (report.type === 'briefing') {
    const min = Math.min(3, windowCount);
    if (n < min || n > 7) errors.push(`${id}: 브리핑 소식은 ${min}~7개여야 합니다 (지금 ${n}개)`);
    if (ideas < 1 || ideas > 2) errors.push(`${id}: 브리핑 아이디어는 1~2개여야 합니다 (지금 ${ideas}개)`);
  } else {
    const empty = windowCount === 0;
    if (!empty && report.trends.length < 1) errors.push(`${id}: 주간 보고서에 흐름이 없습니다`);
    const tags = new Set();
    for (const t of report.trends) {
      const tag = t.tag;
      if (typeof tag !== 'string' || tag.length < 2 || tag.length > 20 || !TAG_RE.test(tag)) {
        errors.push(`${id}: 흐름 이름표가 없거나 모양이 틀립니다 (${tag ?? '없음'}) — 예: AI-검수자, 2~20자, 공백 없이`);
      } else if (tags.has(tag)) {
        errors.push(`${id}: 흐름 이름표가 겹칩니다 (${tag})`);
      }
      tags.add(tag);
    }
    const minIdeas = empty ? 1 : 2;
    if (ideas < minIdeas || ideas > 3) errors.push(`${id}: 주간 아이디어는 ${minIdeas}~3개여야 합니다 (지금 ${ideas}개)`);
    const past = new Set(pastIdeaTitles.map(normTitle));
    for (const idea of report.ideas) {
      if (past.has(normTitle(idea.title))) errors.push(`${id}: 이전에 낸 아이디어를 다시 냈습니다 (${idea.title})`);
    }
    const industryIds = config.industries.map((i) => i.id);
    for (const key of Object.keys(report.industrySummary ?? {})) {
      if (!industryIds.includes(key)) errors.push(`${id}: 산업별 요약에 알 수 없는 산업 ${key}`);
    }
  }
  for (const idea of report.ideas) {
    if (!nonEmpty(idea.title) || !nonEmpty(idea.description)) errors.push(`${id}: 아이디어 제목·설명이 비어 있습니다`);
  }
  return errors;
}
