// 보고서를 문서(노션·워드 등)에 붙여 넣을 마크다운 글로 바꾼다. PM 한마디는 사장님께 하는 말이라 넣지 않는다.
import { reportKind, industryName } from './views.js';
import { DETAIL } from './copy.js';

const oneLine = (s) => String(s ?? '').replace(/\s*\n\s*/g, ' ').trim();
const linkText = (s) => oneLine(s).replace(/([\\[\]])/g, '\\$1');
const URL_ESC = { '(': '%28', ')': '%29', '<': '%3C', '>': '%3E', ' ': '%20' };
const linkUrl = (u) => String(u ?? '').replace(/\s/g, ' ').replace(/[()<> ]/g, (c) => URL_ESC[c]);

function flowLine(f, type) {
  const prev = f.status === null ? '' : ` (${DETAIL.prevWeeksOf(type, f.prevWeeks, f.prevTotal)})`;
  return `### ${oneLine(f.title)} (${f.tag}) — ${DETAIL.weeksOf(f.weeks, f.total)}${prev}\n\n${oneLine(f.body)}\n`;
}

function list(title, entries) {
  return entries.length ? [`## ${title}`, '', ...entries, ''] : [];
}

export function reportMarkdown(report, itemsById, config) {
  const review = report.type === 'review';
  const periodic = report.type === 'monthly' || report.type === 'quarterly' || review;
  const out = [`# ${reportKind(report)} — ${oneLine(report.headline)}`, ''];
  out.push(periodic ? DETAIL.md.period(report.period.from, report.period.to) : DETAIL.md.date(report.date), '');
  const item = (id) => itemsById.get(id);
  const itemLine = (it) => `- **${oneLine(it.title)}** — ${oneLine(it.summary)}`;

  if (review) {
    out.push(`## ${DETAIL.reviewThemes(report.scope)}`, '', ...(report.themes ?? []).map((t) => `### ${oneLine(t.title)}\n\n${oneLine(t.body)}\n`));
    out.push(...list(DETAIL.reviewItems, (report.itemIds ?? []).map(item).filter(Boolean).map(itemLine)));
    out.push(...list(DETAIL.industrySummary, Object.entries(report.industrySummary ?? {})
      .map(([id, text]) => `- ${industryName(config, id)}: ${oneLine(text)}`)));
    out.push(...list(DETAIL.regionSummary, Object.entries(report.regionSummary ?? {})
      .map(([id, text]) => `- ${config.regions?.find((r) => r.id === id)?.name ?? id}: ${oneLine(text)}`)));
  } else if (periodic) {
    const flows = report.flows ?? [];
    if (flows.length && flows.every((f) => f.status === null)) {
      out.push(`## ${DETAIL.flowsAll(report.type)}`, '', ...flows.map((f) => flowLine(f, report.type)));
    } else {
      for (const status of ['rising', 'steady', 'cooling']) {
        const group = flows.filter((f) => f.status === status);
        if (group.length) out.push(`## ${DETAIL.flowGroups[status]}`, '', ...group.map((f) => flowLine(f, report.type)));
      }
    }
    out.push(...list(DETAIL.industryChanges, Object.entries(report.industryChanges ?? {})
      .map(([id, text]) => `- ${industryName(config, id)}: ${oneLine(text)}`)));
    out.push(...list(DETAIL.cases, (report.cases ?? []).map((c) => `- **${oneLine(c.title)}** — ${oneLine(c.body)}`)));
  } else {
    if (report.type === 'weekly' && report.trends.length) {
      out.push(`## ${DETAIL.trends}`, '', ...report.trends.map((t) => `### ${oneLine(t.title)}${t.tag ? ` (${t.tag})` : ''}\n\n${oneLine(t.body)}\n`));
    }
    out.push(...list(DETAIL.items, report.itemIds.map(item).filter(Boolean).map(itemLine)));
    out.push(...list(DETAIL.ideas, (report.ideas ?? []).map((i) => `- **${oneLine(i.title)}** — ${oneLine(i.description)}`)));
    out.push(...list(DETAIL.industrySummary, Object.entries(report.industrySummary ?? {})
      .map(([id, text]) => `- ${industryName(config, id)}: ${oneLine(text)}`)));
  }

  const ids = [
    ...report.itemIds,
    ...(report.trends ?? []).flatMap((t) => t.itemIds ?? []),
    ...(report.flows ?? []).flatMap((f) => f.itemIds ?? []),
    ...(report.cases ?? []).flatMap((c) => c.itemIds ?? []),
    ...(report.ideas ?? []).flatMap((i) => i.itemIds ?? []),
    ...(report.themes ?? []).flatMap((t) => t.itemIds ?? []),
  ];
  const sources = [...new Set(ids)].map(item).filter(Boolean)
    .map((it) => `- [${linkText(it.title)}](${linkUrl(it.url)}) — ${oneLine(it.source)}, ${it.published}`);
  out.push(...list(DETAIL.md.sources, sources));
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}
