import { periodFor } from './periods.js';
import { daysBetween } from './dates.js';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ITEM_FIELDS = ['id', 'title', 'summary', 'source', 'url', 'published', 'bot', 'industries', 'collected'];

const nonEmpty = (v) => typeof v === 'string' && v.trim() !== '';
const normTitle = (t) => String(t).trim().toLowerCase();
export const normUrl = (u) => String(u).trim().replace(/\/+$/, '');

export function validateItem(item, config, { archive = false } = {}) {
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

  // 대륙 꼬리표: 글로벌 BPO 소식에는 꼭, 다른 소식에는 붙일 때만 목록 안의 것으로
  const regionIds = (config.regions ?? []).map((r) => r.id);
  if (item.regions !== undefined && !Array.isArray(item.regions)) {
    errors.push(`${id}: 대륙 꼬리표는 목록이어야 합니다`);
  } else {
    const regions = item.regions ?? [];
    if (item.bot === 'global' && regions.length === 0) errors.push(`${id}: 글로벌 BPO 소식에 대륙 꼬리표가 없습니다`);
    for (const r of regions) if (!regionIds.includes(r)) errors.push(`${id}: 알 수 없는 대륙 ${r}`);
  }

  if (!DATE.test(item.published) || !DATE.test(item.collected)) {
    errors.push(`${id}: 날짜 형식은 YYYY-MM-DD여야 합니다`);
  } else {
    const age = daysBetween(item.published, item.collected);
    if (age < 0) errors.push(`${id}: 발행일이 수집일보다 늦습니다`);
    if (age > 60 && !archive) errors.push(`${id}: 발행일이 수집일보다 60일 넘게 오래됐습니다`);
  }
  return errors;
}

// 지난 기록(올해 1~11월) 소식: data/archive/items/YYYY-MM.json 안의 한 건
export const ARCHIVE_ID = /^(\d{4}-\d{2})-arc-([a-z]+)-\d{2}$/;

export function validateArchiveItem(item, month, config) {
  const errors = validateItem(item, config, { archive: true });
  const id = item?.id ?? '(id 없음)';
  if (item?.archive !== true) errors.push(`${id}: 지난 소식에는 archive: true가 있어야 합니다`);
  const m = ARCHIVE_ID.exec(item?.id ?? '');
  if (!m || m[1] !== month || m[2] !== item.bot) errors.push(`${id}: 지난 소식 id 모양은 ${month}-arc-<봇id>-<두 자리>입니다`);
  if (typeof item?.published === 'string' && !item.published.startsWith(`${month}-`)) errors.push(`${id}: 발행일이 ${month} 안이 아닙니다`);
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

// 민소민 PM 한마디에서 조사팀 담당자를 부를 때: 두 명까지, 그 담당자가 찾아온 소식이 이 보고서에 있을 때만.
export function pmNameErrors(report, itemsById, config) {
  const id = report?.id ?? '(보고서 id 없음)';
  const note = typeof report?.pmNote === 'string' ? report.pmNote : '';
  const called = (config?.bots ?? []).filter((b) => b.person && note.includes(b.person));
  if (!called.length) return [];
  const errors = [];
  if (called.length > 2) errors.push(`${id}: 민소민 PM 한마디(pmNote)에서 담당자는 두 명까지만 부릅니다`);
  const list = (v) => (Array.isArray(v) ? v : []);
  const cited = [
    ...list(report.itemIds),
    ...['trends', 'ideas', 'flows', 'cases', 'themes'].flatMap((key) => list(report[key]).flatMap((x) => list(x?.itemIds))),
  ];
  const finders = new Set(cited.map((itemId) => itemsById.get(itemId)?.bot));
  for (const b of called) {
    if (!finders.has(b.id)) errors.push(`${id}: ${b.person} 담당(${b.name})이 찾아온 소식이 이 보고서에 없습니다 — pmNote에서 이름을 빼거나 그 담당자의 소식을 근거로 쓰세요`);
  }
  return errors;
}

export function validateReport(report, itemsById, opts, config) {
  const errors = [];
  const id = report?.id ?? '(보고서 id 없음)';
  const { pastIdeaTitles } = opts;
  // 보고서를 쓸 때 기록한 기간 소식 수가 있으면 그것을 쓴다 (나중에 같은 날 수집이 더 돌아도 지난 보고서가 깨지지 않게).
  const windowCount = Number.isInteger(report.windowCount) ? report.windowCount : opts.windowCount;

  if (!['briefing', 'weekly', 'monthly', 'quarterly', 'review'].includes(report.type)) errors.push(`${id}: 종류는 briefing·weekly·monthly·quarterly·review 중 하나여야 합니다`);
  if (!DATE.test(report.date ?? '')) errors.push(`${id}: date 형식이 틀립니다`);
  if (!nonEmpty(report.headline)) errors.push(`${id}: headline이 비어 있습니다`);
  if (!nonEmpty(report.pmNote)) errors.push(`${id}: 민소민 PM 한마디(pmNote)가 비어 있습니다`);
  else if (report.pmNote.length > 300) errors.push(`${id}: 민소민 PM 한마디(pmNote)가 300자를 넘습니다`);
  errors.push(...pmNameErrors(report, itemsById, config));
  if (report.type === 'review') {
    if (errors.length) return errors;
    return validateReview(report, itemsById, opts, config);
  }
  if (report.type === 'monthly' || report.type === 'quarterly') {
    if (errors.length) return errors;
    return validatePeriodic(report, itemsById, { ...opts, windowCount }, config);
  }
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

const STATUSES = ['rising', 'steady', 'cooling', null];
const NUMS = ['weeks', 'total', 'prevWeeks', 'prevTotal'];

function checkIndustries(id, obj, config, label, errors) {
  const industryIds = config.industries.map((i) => i.id);
  for (const key of Object.keys(obj ?? {})) {
    if (!industryIds.includes(key)) errors.push(`${id}: ${label}에 알 수 없는 산업 ${key}`);
  }
}

// 월간·분기 보고. opts.flowTable 이 있으면(발행하는 날) 숫자를 다시 계산한 값과 맞춰 본다.
function validatePeriodic(report, itemsById, opts, config) {
  const errors = [];
  const { id } = report;
  for (const key of ['itemIds', 'flows', 'cases', 'sourceReports']) {
    if (!Array.isArray(report[key])) errors.push(`${id}: ${key}는 목록이어야 합니다`);
  }
  if (errors.length) return errors;
  const want = periodFor(report.type, report.date);
  if (report.period?.from !== want.from || report.period?.to !== want.to) {
    errors.push(`${id}: 기간(period)이 틀립니다 — ${want.from}~${want.to}여야 합니다`);
  }
  const windowCount = opts.windowCount ?? 0;

  const tags = new Set();
  for (const f of report.flows) {
    if (typeof f.tag !== 'string' || f.tag.length < 2 || f.tag.length > 20 || !TAG_RE.test(f.tag)) errors.push(`${id}: 흐름 이름표 모양이 틀립니다 (${f.tag ?? '없음'})`);
    else if (tags.has(f.tag)) errors.push(`${id}: 흐름 이름표가 겹칩니다 (${f.tag})`);
    tags.add(f.tag);
    if (!('status' in f) || !STATUSES.includes(f.status)) errors.push(`${id}: 흐름 상태가 틀립니다 (${f.tag}: ${f.status})`);
    if (!NUMS.every((k) => Number.isInteger(f[k]) && f[k] >= 0)) errors.push(`${id}: 흐름 숫자가 빠졌거나 틀립니다 (${f.tag})`);
    if (!nonEmpty(f.title) || !nonEmpty(f.body)) errors.push(`${id}: 흐름 제목·설명이 비어 있습니다 (${f.tag})`);
    if (!Array.isArray(f.itemIds)) errors.push(`${id}: 흐름 근거 소식은 목록이어야 합니다 (${f.tag})`);
    else if (f.status !== 'cooling' && f.itemIds.length < 1) errors.push(`${id}: 흐름에 근거 소식이 없습니다 (${f.tag})`);
  }

  const nCases = report.cases.length;
  if (windowCount > 0 && (nCases < 2 || nCases > 3)) errors.push(`${id}: 강의에 쓸 사례는 2~3개여야 합니다 (지금 ${nCases}개)`);
  if (nCases > 3) errors.push(`${id}: 강의에 쓸 사례는 3개까지입니다`);
  for (const c of report.cases) {
    if (!nonEmpty(c.title) || !nonEmpty(c.body)) errors.push(`${id}: 사례 제목·설명이 비어 있습니다`);
    if (!Array.isArray(c.itemIds) || c.itemIds.length < 1) errors.push(`${id}: 사례에 근거 소식이 없습니다 (${c.title})`);
  }
  if (report.itemIds.length > 10) errors.push(`${id}: 대표 소식은 10개까지입니다`);
  if (windowCount > 0 && report.itemIds.length < 1) errors.push(`${id}: 대표 소식이 없습니다`);
  checkIndustries(id, report.industryChanges, config, '산업별 변화', errors);

  const refs = [...report.itemIds, ...report.flows.flatMap((f) => f.itemIds ?? []), ...report.cases.flatMap((c) => c.itemIds ?? [])];
  for (const ref of refs) if (!itemsById.has(ref)) errors.push(`${id}: 없는 소식 id ${ref}`);
  const table = opts.flowTable;
  if (table) {
    // 발행하는 날에만: 기간 주간 보고 수·목록이 실제와 같아야 한다 (지난 보고는 나중에 주간 보고가 바뀌어도 막지 않음)
    if (report.windowCount !== table.total) errors.push(`${id}: windowCount가 이 기간 주간 보고 수(${table.total})와 다릅니다`);
    const want = [...(opts.periodWeeklyIds ?? [])].sort();
    const got = [...report.sourceReports].sort();
    if (opts.periodWeeklyIds && JSON.stringify(want) !== JSON.stringify(got)) {
      errors.push(`${id}: sourceReports가 이 기간 주간 보고(${want.join(', ') || '없음'})와 다릅니다`);
    }
    const byTag = new Map(table.flows.map((f) => [f.tag, f]));
    for (const f of report.flows) {
      const t = byTag.get(f.tag);
      if (!t) { errors.push(`${id}: 계산에 없는 흐름 이름표 ${f.tag}`); continue; }
      if (!NUMS.every((k) => f[k] === t[k]) || f.status !== t.status) {
        errors.push(`${id}: 흐름 숫자·상태가 계산과 다릅니다 (${f.tag}: ${t.weeks}/${t.total}, 지난 ${t.prevWeeks}/${t.prevTotal}, ${t.status})`);
      }
    }
    for (const t of table.flows) if (!tags.has(t.tag)) errors.push(`${id}: 흐름이 빠졌습니다 (${t.tag})`);
  }
  return errors;
}

// 돌아보기(지난 기록): 월간 YYYY-MM-review, 분기 YYYY-qN-review
const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const pad = (n) => String(n).padStart(2, '0');

export function reviewPeriod(id) {
  let m = /^(\d{4})-(\d{2})-review$/.exec(id ?? '');
  if (m) {
    const [y, mo] = [Number(m[1]), Number(m[2])];
    if (mo < 1 || mo > 12) return null;
    return { scope: 'month', from: `${m[1]}-${m[2]}-01`, to: `${m[1]}-${m[2]}-${pad(lastDay(y, mo))}`, months: [`${m[1]}-${m[2]}`] };
  }
  m = /^(\d{4})-q([1-4])-review$/.exec(id ?? '');
  if (!m) return null;
  const y = Number(m[1]); const first = (Number(m[2]) - 1) * 3 + 1;
  const months = [first, first + 1, first + 2].map((mo) => `${m[1]}-${pad(mo)}`);
  return { scope: 'quarter', from: `${months[0]}-01`, to: `${months[2]}-${pad(lastDay(y, first + 2))}`, months };
}

function validateReview(report, itemsById, opts, config) {
  const errors = [];
  const { id } = report;
  const want = reviewPeriod(id);
  if (!want) return [`${id}: 돌아보기 id는 YYYY-MM-review 또는 YYYY-qN-review여야 합니다`];
  if (report.archive !== true) errors.push(`${id}: 돌아보기에는 archive: true가 있어야 합니다`);
  if (report.scope !== want.scope) errors.push(`${id}: scope는 ${want.scope}여야 합니다`);
  if (report.period?.from !== want.from || report.period?.to !== want.to) errors.push(`${id}: 기간(period)이 틀립니다 — ${want.from}~${want.to}여야 합니다`);
  if (report.date !== want.to) errors.push(`${id}: date는 기간 마지막 날(${want.to})이어야 합니다`);
  for (const key of ['themes', 'itemIds']) if (!Array.isArray(report[key])) errors.push(`${id}: ${key}는 목록이어야 합니다`);
  if (errors.length) return errors;

  const nThemes = report.themes.length;
  if (nThemes < 3 || nThemes > 5) errors.push(`${id}: 흐름은 3~5개여야 합니다`);
  for (const t of report.themes) {
    if (!nonEmpty(t?.title) || !nonEmpty(t?.body)) errors.push(`${id}: 흐름에 제목과 설명이 있어야 합니다`);
    if (!Array.isArray(t?.itemIds) || t.itemIds.length < 1) errors.push(`${id}: 흐름에 근거 소식이 없습니다 (${t?.title ?? ''})`);
  }
  const [lo, hi] = want.scope === 'month' ? [5, 10] : [5, 12];
  if (report.itemIds.length < lo || report.itemIds.length > hi) errors.push(`${id}: 대표 소식은 ${lo}~${hi}개여야 합니다`);

  const refs = [...report.itemIds, ...report.themes.flatMap((t) => (Array.isArray(t?.itemIds) ? t.itemIds : []))];
  for (const ref of new Set(refs)) {
    const it = itemsById.get(ref);
    if (!it) errors.push(`${id}: 없는 소식을 근거로 씁니다 (${ref})`);
    else if (it.archive !== true || it.published < want.from || it.published > want.to) errors.push(`${id}: 기간 밖 소식을 근거로 씁니다 (${ref})`);
  }

  checkIndustries(id, report.industrySummary, config, '산업별 한 줄', errors);
  const regionIds = (config.regions ?? []).map((r) => r.id);
  for (const key of Object.keys(report.regionSummary ?? {})) if (!regionIds.includes(key)) errors.push(`${id}: 대륙별 한 줄에 알 수 없는 대륙 ${key}`);

  if (want.scope === 'quarter') {
    const expected = want.months.map((m) => `${m}-review`);
    const got = Array.isArray(report.sourceReports) ? report.sourceReports : [];
    if (got.length !== 3 || expected.some((e) => !got.includes(e))) errors.push(`${id}: sourceReports는 그 분기 월간 돌아보기 세 개(${expected.join(', ')})여야 합니다`);
    const have = opts.monthReviewIds ?? [];
    for (const e of expected) if (!have.includes(e)) errors.push(`${id}: 월간 돌아보기 ${e}가 아직 없습니다`);
  }
  return errors;
}
