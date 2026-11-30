import { isStale, botHasNew } from '../lib/status.js';
import { filterReports, itemsForIndustry, itemsForBot } from '../lib/feed.js';
import { seoulDate } from '../lib/dates.js';
import { COPY, DETAIL, koDate, weekdayOf } from './copy.js';
import { pmArt } from './pm-art.js';
import { pmState } from '../lib/pm.js';

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function reportKind(r) {
  return r.type === 'weekly' ? COPY.weekly : COPY.briefing(weekdayOf(r.date));
}

export function renderNav(active) {
  const tabs = [
    ['home', '#/', '🏠'], ['reports', '#/reports', '📄'], ['drawers', '#/drawers', '🗂️'], ['ideas', '#/ideas', '💡'],
  ];
  return `<nav class="tabbar">${tabs.map(([key, href, icon]) =>
    `<a href="${href}"${key === active ? ' aria-current="page"' : ''}><span aria-hidden="true">${icon}</span>${COPY.nav[key]}</a>`,
  ).join('')}</nav>`;
}

export function pmImg(pose, alt, cls = 'pm-art') {
  return `<img class="${cls}" src="${pmArt(pose)}" alt="${escapeHtml(alt)}" onerror="this.remove()">`;
}

export function renderPmCard(state, config, index) {
  const pm = config.bots.find((b) => b.id === 'editor');
  const latest = index?.reports?.[0];
  const kind = latest && state.pose !== 'alert' && state.reportId === latest.id ? ` · ${reportKind(latest)}` : '';
  const link = state.reportId
    ? `<a class="pm-link" href="#/reports/${encodeURIComponent(state.reportId)}">${COPY.pmOpen}</a>` : '';
  return `<section class="pm-card">${pmImg(state.pose, COPY.pmAlt)}`
    + `<div class="pm-body"><p class="pm-who">${escapeHtml(pm?.name ?? '')}${kind}</p>`
    + `<p class="pm-note">${escapeHtml(state.text)}</p>${link}</div></section>`;
}

function renderBots(config, index, lastSeen) {
  const team = config.bots.filter((b) => b.id !== 'editor');
  return `<h2 class="team">${COPY.teamLabel}</h2><ul class="bots" aria-label="${COPY.teamLabel}">${team.map((b) => {
    const isNew = botHasNew(index?.bots?.[b.id], lastSeen[b.id] ?? null);
    return `<li><a href="#/bots/${b.id}" data-bot="${b.id}" class="bot${isNew ? ' is-new' : ''}">`
      + `<span class="ring"><span class="face" aria-hidden="true">${escapeHtml(b.icon)}</span></span>`
      + `<span class="name">${escapeHtml(b.name)}</span>`
      + (isNew ? `<span class="sr-only">${COPY.newMark}</span>` : '')
      + '</a></li>';
  }).join('')}</ul>`;
}

function renderChips(config, industry) {
  const chips = [{ id: 'all', name: COPY.all }, ...config.industries];
  return `<div class="chips" role="group" aria-label="${COPY.industriesLabel}">${chips.map((c) =>
    `<button type="button" class="chip" data-industry="${c.id}" aria-pressed="${c.id === industry}">${escapeHtml(c.name)}</button>`,
  ).join('')}</div>`;
}

export function renderReportRow(r) {
  return `<li><a class="row" href="#/reports/${encodeURIComponent(r.id)}">`
    + `<span class="meta">${reportKind(r)} · ${koDate(r.date)}</span>`
    + `<strong class="headline">${escapeHtml(r.headline)}</strong>`
    + `<span class="counts">${COPY.counts(Number(r.itemCount) || 0, Number(r.ideaCount) || 0)}</span>`
    + '</a></li>';
}

export function renderHome({ config, index, lastSeen, industry, now, latestReport = null }) {
  const reports = index?.reports ?? [];
  const stale = index && isStale(index.lastCollectedAt, now)
    ? `<p class="stale" role="status">${COPY.stale(koDate(seoulDate(new Date(index.lastCollectedAt))))}</p>` : '';
  let feed;
  if (reports.length === 0) {
    feed = `<p class="empty">${COPY.empty}</p>`;
  } else {
    const shown = filterReports(reports, industry);
    feed = shown.length
      ? `<ul class="feed">${shown.map(renderReportRow).join('')}</ul>`
      : `<p class="empty">${COPY.emptyIndustry}</p>`;
  }
  return `<header class="top"><h1>${COPY.title}</h1><p class="tagline">${COPY.tagline}</p></header>`
    + stale
    + renderPmCard(pmState({ index, latestReport, now }), config, index)
    + renderBots(config, index, lastSeen)
    + renderChips(config, industry)
    + feed;
}

const safeUrl = (u) => (/^https:\/\/[^\s"'<>]+$/.test(u ?? '') ? u : null);
const industryName = (config, id) => config.industries.find((i) => i.id === id)?.name ?? id;

function sourceLink(it) {
  const url = safeUrl(it.url);
  const label = escapeHtml(it.source);
  return url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${label}</a>` : label;
}

export function renderItem(it, config) {
  const tags = it.industries.map((id) => `<span class="tag">${escapeHtml(industryName(config, id))}</span>`).join('');
  return `<li class="item"><h3>${escapeHtml(it.title)}</h3>`
    + `<p>${escapeHtml(it.summary)}</p>`
    + `<p class="src">${sourceLink(it)} · ${DETAIL.published(koDate(it.published))}</p>`
    + `<p class="tags">${tags}</p></li>`;
}

function evidence(ids, itemsById) {
  const links = ids.map((id) => itemsById.get(id)).filter(Boolean).map(sourceLink);
  return links.length ? `<p class="src">${DETAIL.evidence}: ${links.join(', ')}</p>` : '';
}

function renderIdeaList(ideas, itemsById) {
  return `<ul class="ideas">${ideas.map((i) =>
    `<li><h3>${escapeHtml(i.title)}</h3><p>${escapeHtml(i.description)}</p>${evidence(i.itemIds ?? [], itemsById)}</li>`,
  ).join('')}</ul>`;
}

const back = `<a class="back" href="#/">← ${DETAIL.back}</a>`;

export function renderReport(report, itemsById, config) {
  if (!report) return `${back}<p class="empty">${DETAIL.notFound}</p>`;
  const items = report.itemIds.map((id) => itemsById.get(id)).filter(Boolean);
  let body = '';
  if (report.type === 'weekly') {
    body += `<h2>${DETAIL.trends}</h2><ul class="trends">${report.trends.map((t) =>
      `<li><h3>${escapeHtml(t.title)}</h3><p>${escapeHtml(t.body)}</p>${evidence(t.itemIds ?? [], itemsById)}</li>`,
    ).join('')}</ul>`;
  }
  body += `<h2>${DETAIL.items}</h2>`;
  body += items.length ? `<ul class="list">${items.map((it) => renderItem(it, config)).join('')}</ul>`
    : `<p class="empty">${DETAIL.noItems}</p>`;
  body += `<h2>${DETAIL.ideas}</h2>${renderIdeaList(report.ideas, itemsById)}`;
  const summary = Object.entries(report.industrySummary ?? {});
  if (summary.length) {
    body += `<h2>${DETAIL.industrySummary}</h2><dl class="summary">${summary.map(([id, text]) =>
      `<dt>${escapeHtml(industryName(config, id))}</dt><dd>${escapeHtml(text)}</dd>`).join('')}</dl>`;
  }
  const note = report.pmNote
    ? `<section class="pm-note-box">${pmImg('face', COPY.pmAlt, 'pm-face')}<div><p class="pm-who">${escapeHtml(config.bots.find((b) => b.id === 'editor')?.name ?? '')}</p><p class="pm-note">${escapeHtml(report.pmNote)}</p></div></section>`
    : '';
  return `${back}<header class="top"><p class="meta">${reportKind(report)} · ${koDate(report.date)}</p>`
    + `<h1>${escapeHtml(report.headline)}</h1></header>${note}${body}`;
}

export function renderReports(index) {
  const reports = index?.reports ?? [];
  return `<header class="top"><h1>${DETAIL.reportsTitle}</h1></header>`
    + (reports.length ? `<ul class="feed">${reports.map(renderReportRow).join('')}</ul>` : `<p class="empty">${COPY.empty}</p>`);
}

export function renderDrawers(config, items) {
  return `<header class="top"><h1>${DETAIL.drawersTitle}</h1><p class="tagline">${DETAIL.drawersLead}</p></header>`
    + `<ul class="drawers">${config.industries.map((ind) => {
      const n = items.filter((it) => it.industries.includes(ind.id)).length;
      return `<li><a class="drawer" href="#/drawers/${ind.id}"><span>${escapeHtml(ind.name)}</span><span class="n">${DETAIL.count(n)}</span></a></li>`;
    }).join('')}</ul>`;
}

export function renderDrawer(industryId, items, config) {
  const list = itemsForIndustry(items, industryId);
  return `<a class="back" href="#/drawers">← ${DETAIL.drawersTitle}</a>`
    + `<header class="top"><h1>${escapeHtml(industryName(config, industryId))}</h1></header>`
    + (list.length ? `<ul class="list">${list.map((it) => renderItem(it, config)).join('')}</ul>`
      : `<p class="empty">${DETAIL.drawerEmpty}</p>`);
}

export function renderBot(botId, items, reports, config) {
  const bot = config.bots.find((b) => b.id === botId);
  if (!bot) return `${back}<p class="empty">${DETAIL.botNotFound}</p>`;
  const avatar = botId === 'editor' ? pmImg('face', COPY.pmAlt, 'face big pm-avatar')
    : `<span class="face big" aria-hidden="true">${escapeHtml(bot.icon)}</span>`;
  const head = `${back}<header class="top bot-head">${avatar}`
    + `<h1>${escapeHtml(bot.name)}</h1><p class="tagline">${escapeHtml(bot.topics)}</p></header>`;
  if (botId === 'editor') {
    const rows = [...reports].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20).map((r) => renderReportRow({
      id: r.id, type: r.type, date: r.date, headline: r.headline, itemCount: r.itemIds.length, ideaCount: r.ideas.length,
    }));
    return `${head}<h2>${DETAIL.botReports}</h2>`
      + (rows.length ? `<ul class="feed">${rows.join('')}</ul>` : `<p class="empty">${COPY.empty}</p>`);
  }
  const list = itemsForBot(items, botId);
  return `${head}<h2>${DETAIL.botItems}</h2>`
    + (list.length ? `<ul class="list">${list.map((it) => renderItem(it, config)).join('')}</ul>`
      : `<p class="empty">${DETAIL.botEmpty}</p>`);
}

export function renderIdeas(ideas) {
  const head = `<header class="top ideas-head">${pmImg('ideas', COPY.pmAlt, 'pm-think')}<div><h1>${DETAIL.ideasTitle}</h1><p class="tagline">${DETAIL.ideasLead}</p></div></header>`;
  if (!ideas.length) return `${head}<p class="empty">${DETAIL.ideasEmpty}</p>`;
  return `${head}<ul class="ideas">${ideas.map(({ idea, reportId, date }) =>
    `<li><h3>${escapeHtml(idea.title)}</h3><p>${escapeHtml(idea.description)}</p>`
    + `<p class="src"><a href="#/reports/${encodeURIComponent(reportId)}">${koDate(date)} 보고서</a></p></li>`,
  ).join('')}</ul>`;
}
