import { isStale, botHasNew } from '../lib/status.js';
import { filterReports, itemsForIndustry, itemsForBot } from '../lib/feed.js';
import { seoulDate } from '../lib/dates.js';
import { COPY, DETAIL, SETTINGS, TOUR, TOUR_UI, UPDATE_UI, ADVICE, koDate, weekdayOf, getLang } from './copy.js';
import { hasHangul } from '../lib/i18n.js';
import { ROLES } from '../lib/advice.js';
import { paragraphs } from '../lib/text.js';
import { officeStats, formatSeoul as formatSeoulIn } from '../lib/schedule.js';
import { pmArt } from './pm-art.js';
import { pmState, latestCurrent } from '../lib/pm.js';
import { PLACEHOLDER, X_LIMIT, xLength, intentUrl, shareText } from '../lib/posts.js';
import { LI_PLACEHOLDER, wordCount, liCopyText, liShareUrl, itemLinkedinText, replayLine } from '../lib/linkedin.js';
import { periodFor, periodLabel } from '../lib/periods.js';
import { splitSummary } from '../lib/card.js';
import { applyName, DEFAULT_CALL } from '../lib/prefs.js';

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function reportKind(r) {
  if (r.type === 'review') return COPY.review(r.scope, r.period?.from ?? r.date);
  if (r.type === 'monthly' || r.type === 'quarterly') {
    return COPY.periodic(r.type, periodLabel(r.type, r.period ?? periodFor(r.type, r.date), getLang()));
  }
  return r.type === 'weekly' ? COPY.weekly : COPY.briefing(weekdayOf(r.date));
}

// 아래 메뉴 아이콘: 같은 굵기의 선 그림(글자색을 따른다)
const ICONS = {
  home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  reports: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  drawers: '<rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M10 7.5h4M10 16.5h4"/>',
  ideas: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  advice: '<path d="M3 9 12 4l9 5M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
};
const icon = (key) => `<svg class="ic" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[key]}</svg>`;

// 긴 글을 두 문장씩 문단으로
const paraHtml = (text) => paragraphs(text).map((x) => `<p>${escapeHtml(x)}</p>`).join('');

export function renderNav(active) {
  const tabs = [['home', '#/'], ['reports', '#/reports'], ['drawers', '#/drawers'], ['ideas', '#/ideas'], ['advice', '#/advice'], ['settings', '#/settings']];
  return `<nav class="tabbar">${tabs.map(([key, href]) =>
    `<a href="${href}"${key === active ? ' aria-current="page"' : ''}>${icon(key)}${COPY.nav[key]}</a>`,
  ).join('')}</nav>`;
}

export function pmImg(pose, alt, cls = 'pm-art') {
  return `<img class="${cls}" src="${pmArt(pose)}" alt="${escapeHtml(alt)}" onerror="this.remove()">`;
}

export function renderPmCard(state, config, index, callName = DEFAULT_CALL) {
  const pm = config.bots.find((b) => b.id === 'editor');
  const latest = latestCurrent(index);
  const kind = latest && state.pose !== 'alert' && state.reportId === latest.id ? ` · ${reportKind(latest)}` : '';
  const link = state.reportId
    ? `<a class="pm-link" href="#/reports/${encodeURIComponent(state.reportId)}">${COPY.pmOpen}</a>` : '';
  return `<section class="pm-card">${pmImg(state.pose, COPY.pmAlt)}`
    + `<div class="pm-body"><p class="pm-who">${escapeHtml(pm?.name ?? '')}${kind}</p>`
    + `<div class="pm-note">${paraHtml(applyName(state.text, callName, getLang()))}</div>${link}</div></section>`;
}

// 조사팀 얼굴: 그림이 있으면 그림, 없거나 못 불러오면 이모지
function botFace(bot, cls = 'face') {
  const inner = bot.face
    ? `<img class="team-face" src="${escapeHtml(bot.face)}" alt="" data-icon="${escapeHtml(bot.icon)}" onerror="this.replaceWith(this.dataset.icon)">`
    : escapeHtml(bot.icon);
  return `<span class="${cls}" aria-hidden="true">${inner}</span>`;
}

function renderBots(config, index, lastSeen) {
  const team = config.bots.filter((b) => b.id !== 'editor');
  return `<h2 class="team">${COPY.teamLabel}</h2><ul class="bots" aria-label="${COPY.teamLabel}">${team.map((b) => {
    const isNew = botHasNew(index?.bots?.[b.id], lastSeen[b.id] ?? null);
    return `<li><a href="#/bots/${b.id}" data-bot="${b.id}" class="bot${isNew ? ' is-new' : ''}">`
      + `<span class="ring">${botFace(b)}</span>`
      + `<span class="name">${escapeHtml(b.short ?? b.name)}</span>`
      + (isNew ? `<span class="sr-only">${COPY.newMark}</span>` : '')
      + '</a></li>';
  }).join('')}</ul>`;
}

// 홈: 조사팀 아래 자문단 줄. 누르면 자문실.
function renderAdvisorsRow(config) {
  const list = config.advisors ?? [];
  if (!list.length) return '';
  return `<h2 class="team">${ADVICE.homeLabel}</h2><a class="advisors" href="#/advice">${list.map((a) =>
    `<span class="adv"><img class="adv-face" src="${escapeHtml(a.face)}" alt="" onerror="this.remove()">`
    + `<span class="adv-name">${escapeHtml(a.name)}</span><span class="adv-title">${escapeHtml(a.title)}</span></span>`).join('')}</a>`;
}

function renderChips(config, industry) {
  const chips = [{ id: 'all', name: COPY.all }, ...config.industries];
  return `<div class="chips" role="group" aria-label="${COPY.industriesLabel}">${chips.map((c) =>
    `<button type="button" class="chip" data-industry="${c.id}" aria-pressed="${c.id === industry}">${escapeHtml(c.name)}</button>`,
  ).join('')}</div>`;
}

export function renderReportRow(r) {
  return `<li><a class="row" href="#/reports/${encodeURIComponent(r.id)}">`
    + `<span class="meta">${reportKind(r)} · ${koDate(r.date)}${r.archive ? ` <span class="badge-archive">${COPY.archiveBadge}</span>` : ''}</span>`
    + `<strong class="headline">${escapeHtml(r.headline)}</strong>`
    + `<span class="counts">${r.type === 'review' ? COPY.reviewCounts(Number(r.itemCount) || 0) : r.type === 'monthly' || r.type === 'quarterly' ? COPY.periodicCounts(Number(r.itemCount) || 0) : COPY.counts(Number(r.itemCount) || 0, Number(r.ideaCount) || 0)}</span>`
    + '</a></li>';
}

// 드롭다운 옆에 보이는 지금 언어의 국기
const LANG_FLAG = { ko: '🇰🇷', en: '🇺🇸' };

export function renderHome({ config, index, lastSeen, industry, now, latestReport = null, callName = DEFAULT_CALL }) {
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
  // 언어 고르기 드롭다운: 항목 이름은 그 언어로 쓴다 (한국어 / English)
  const cur = getLang();
  const langBtn = `<label class="lang-pick"><span class="lang-flag" aria-hidden="true">${LANG_FLAG[cur] ?? ''}</span><select id="lang-select" aria-label="${COPY.langPick}">`
    + SETTINGS.langs.map(([v, label]) => `<option value="${v}" lang="${v}"${v === cur ? ' selected' : ''}>${label}</option>`).join('')
    + '</select></label>';
  return `<header class="top home-head"><div><h1>${COPY.title}</h1><p class="tagline">${COPY.tagline}</p></div>${langBtn}</header>`
    + stale
    + renderPmCard(pmState({ index, latestReport, now, lang: getLang() }), config, index, callName)
    + renderBots(config, index, lastSeen)
    + renderAdvisorsRow(config)
    + renderChips(config, industry)
    + feed;
}

const safeUrl = (u) => (/^https:\/\/[^\s"'<>]+$/.test(u ?? '') ? u : null);
export const industryName = (config, id) => config.industries.find((i) => i.id === id)?.name ?? id;

function sourceLink(it) {
  const url = safeUrl(it.url);
  const label = escapeHtml(it.source);
  return url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${label}</a>` : label;
}

// share: 주인 휴대폰(X 글 열쇠가 있을 때)에서만 "X에서 쓰기" 버튼을 붙인다
// 영어 화면인데 아직 번역이 없는 글: 한국어 그대로 보이고 작은 꼬리표를 붙인다
const pendingEn = (...texts) => getLang() === 'en' && texts.some(hasHangul);
const pendingTag = (...texts) => (pendingEn(...texts) ? `<span class="pending-en">${COPY.pending}</span>` : '');
// 카드 하나(<li>)를 열 때: 번역이 아직이면 is-pending과 꼬리표
const cardLi = (...texts) => (pendingEn(...texts) ? `<li class="is-pending">${pendingTag(...texts)}` : '<li>');

// LinkedIn 기능 스위치: config/office.json 의 linkedin.enabled. 꺼 두면 소식 카드 버튼과 아이디어 탭을 그리지 않는다.
let linkedinOn = true;
export function setLinkedinEnabled(on) { linkedinOn = on !== false; }
export function linkedinEnabled() { return linkedinOn; }

// X 글 스위치: config/office.json 의 xPosts.enabled. 꺼 두면 아이디어 화면의 X 글 탭을 그리지 않는다.
// 조사원 소식의 X에서 쓰기 버튼은 이 스위치와 상관없이 그대로 둔다.
let xPostsOn = true;
export function setXPostsEnabled(on) { xPostsOn = on !== false; }
export function xPostsEnabled() { return xPostsOn; }

// LinkedIn 버튼: 영어 제목이 있을 때만 (한국어 화면에서는 main.js가 붙여 준 enTitle)
function liItemButton(it) {
  if (!linkedinOn) return '';
  const title = it.enTitle ?? (hasHangul(it.title) ? null : it.title);
  if (!title) return '';
  return `<a class="btn li-open" href="${escapeHtml(liShareUrl(it.url))}" target="_blank" rel="noopener" data-li-text="${escapeHtml(itemLinkedinText(title, it.url))}">${DETAIL.liItem}</a>`;
}

export function renderItem(it, config, { share = false } = {}) {
  const regionName = (id) => config.regions?.find((r) => r.id === id)?.name ?? id;
  const regions = (Array.isArray(it.regions) ? it.regions : []).map((id) => `<span class="tag region">${escapeHtml(regionName(id))}</span>`).join('');
  const tags = regions + it.industries.map((id) => `<span class="tag">${escapeHtml(industryName(config, id))}</span>`).join('');
  return `<li class="item${pendingEn(it.title, it.summary) ? ' is-pending' : ''}">${pendingTag(it.title, it.summary)}<h3>${escapeHtml(it.title)}</h3>`
    + `<p>${escapeHtml(it.summary)}</p>`
    + `<p class="src">${sourceLink(it)} · ${DETAIL.published(koDate(it.published))}</p>`
    + `<p class="tags">${tags}</p>`
    + (share ? `<p class="xbtns"><a class="btn x-share" href="${escapeHtml(intentUrl(shareText(it.title, it.url), it.url))}" target="_blank" rel="noopener">${DETAIL.xWrite}</a>${liItemButton(it)}</p>` : '')
    + '</li>';
}

function evidence(ids, itemsById) {
  const links = ids.map((id) => itemsById.get(id)).filter(Boolean).map(sourceLink);
  return links.length ? `<p class="src">${DETAIL.evidence}: ${links.join(', ')}</p>` : '';
}

function renderIdeaList(ideas, itemsById) {
  return `<ul class="ideas">${ideas.map((i) =>
    `${cardLi(i.title, i.description)}<h3>${escapeHtml(i.title)}</h3><p>${escapeHtml(i.description)}</p>${evidence(i.itemIds ?? [], itemsById)}</li>`,
  ).join('')}</ul>`;
}

const backLink = () => `<a class="back" href="#/">← ${DETAIL.back}</a>`;

const tagChip = (tag) => (tag ? ` <span class="flow-tag">${escapeHtml(tag)}</span>` : '');

function renderFlow(f, type, itemsById) {
  const prev = f.status === null ? '' : ` · ${DETAIL.prevWeeksOf(type, f.prevWeeks, f.prevTotal)}`;
  return `${cardLi(f.title, f.body)}<h3>${escapeHtml(f.title)}${tagChip(f.tag)}</h3>`
    + `<p class="weeks">${DETAIL.weeksOf(f.weeks, f.total)}${prev}</p>`
    + `<p>${escapeHtml(f.body)}</p>${evidence(f.itemIds ?? [], itemsById)}</li>`;
}

// 월간·분기 보고: 흐름 변화(떠오름·이어짐·식음) → 산업별 변화 → 강의에 쓸 사례 → 핵심 소식 → 모은 주간 보고
function renderPeriodicBody(report, itemsById, config) {
  const flows = report.flows ?? [];
  let body = '';
  if (!flows.length) {
    body += `<p class="empty">${DETAIL.noFlows}</p>`;
  } else if (flows.every((f) => f.status === null)) {
    body += `<h2>${DETAIL.flowsAll(report.type)}</h2><p class="muted">${DETAIL.noCompare(report.type)}</p>`
      + `<ul class="trends">${flows.map((f) => renderFlow(f, report.type, itemsById)).join('')}</ul>`;
  } else {
    for (const status of ['rising', 'steady', 'cooling']) {
      const group = flows.filter((f) => f.status === status);
      if (group.length) {
        body += `<h2 class="flow-${status}">${DETAIL.flowGroups[status]}</h2>`
          + `<ul class="trends">${group.map((f) => renderFlow(f, report.type, itemsById)).join('')}</ul>`;
      }
    }
  }
  const changes = Object.entries(report.industryChanges ?? {});
  if (changes.length) {
    body += `<h2>${DETAIL.industryChanges}</h2><dl class="summary">${changes.map(([id, text]) =>
      `<dt>${escapeHtml(industryName(config, id))}</dt><dd>${escapeHtml(text)}</dd>`).join('')}</dl>`;
  }
  const cases = report.cases ?? [];
  if (cases.length) {
    body += `<h2>${DETAIL.cases}</h2><ul class="ideas">${cases.map((c) =>
      `${cardLi(c.title, c.body)}<h3>${escapeHtml(c.title)}</h3><p>${escapeHtml(c.body)}</p>${evidence(c.itemIds ?? [], itemsById)}</li>`).join('')}</ul>`;
  }
  const items = report.itemIds.map((id) => itemsById.get(id)).filter(Boolean);
  if (items.length) body += `<h2>${DETAIL.items}</h2><ul class="list">${items.map((it) => renderItem(it, config)).join('')}</ul>`;
  const sources = report.sourceReports ?? [];
  if (sources.length) {
    body += `<h2>${DETAIL.sourceReports}</h2><ul class="links">${sources.map((id) =>
      `<li><a href="#/reports/${encodeURIComponent(id)}">${escapeHtml(koDate(id.slice(0, 10)))} ${COPY.weekly}</a></li>`).join('')}</ul>`;
  }
  return body;
}

function renderReviewBody(report, itemsById, config) {
  let body = `<p class="muted archive-note">${DETAIL.archiveNote}</p>`;
  const themes = report.themes ?? [];
  if (themes.length) {
    body += `<h2>${DETAIL.reviewThemes(report.scope)}</h2><ul class="trends">${themes.map((t) =>
      `${cardLi(t.title, t.body)}<h3>${escapeHtml(t.title)}</h3>${paraHtml(t.body)}${evidence(t.itemIds ?? [], itemsById)}</li>`).join('')}</ul>`;
  }
  const items = (report.itemIds ?? []).map((id) => itemsById.get(id)).filter(Boolean);
  if (items.length) body += `<h2>${DETAIL.reviewItems}</h2><ul class="list">${items.map((it) => renderItem(it, config)).join('')}</ul>`;
  const regionName = (id) => config.regions?.find((r) => r.id === id)?.name ?? id;
  for (const [title, entries, name] of [
    [DETAIL.industrySummary, Object.entries(report.industrySummary ?? {}), (id) => industryName(config, id)],
    [DETAIL.regionSummary, Object.entries(report.regionSummary ?? {}), regionName],
  ]) {
    if (entries.length) body += `<h2>${title}</h2><dl class="summary">${entries.map(([id, text]) => `<dt>${escapeHtml(name(id))}</dt><dd>${escapeHtml(text)}</dd>`).join('')}</dl>`;
  }
  const sources = report.sourceReports ?? [];
  if (sources.length) {
    body += `<h2>${DETAIL.reviewSources}</h2><ul class="links">${sources.map((id) =>
      `<li><a href="#/reports/${encodeURIComponent(id)}">${escapeHtml(COPY.review('month', `${id.slice(0, 7)}-01`))}</a></li>`).join('')}</ul>`;
  }
  return body;
}

function renderDailyBody(report, itemsById, config) {
  const items = report.itemIds.map((id) => itemsById.get(id)).filter(Boolean);
  let body = '';
  if (report.type === 'weekly') {
    body += `<h2>${DETAIL.trends}</h2><ul class="trends">${report.trends.map((t) =>
      `${cardLi(t.title, t.body)}<h3>${escapeHtml(t.title)}${tagChip(t.tag)}</h3>${paraHtml(t.body)}${evidence(t.itemIds ?? [], itemsById)}</li>`,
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
  return body;
}

export function renderReport(report, itemsById, config, callName = DEFAULT_CALL) {
  if (!report) return `${backLink()}<p class="empty">${DETAIL.notFound}</p>`;
  const periodic = report.type === 'monthly' || report.type === 'quarterly';
  const body = report.type === 'review' ? renderReviewBody(report, itemsById, config)
    : periodic ? renderPeriodicBody(report, itemsById, config) : renderDailyBody(report, itemsById, config);
  const note = report.pmNote
    ? `<section class="pm-note-box">${pmImg('face', COPY.pmAlt, 'pm-face')}<div><p class="pm-who">${escapeHtml(config.bots.find((b) => b.id === 'editor')?.name ?? '')}</p><div class="pm-note">${paraHtml(applyName(report.pmNote, callName, getLang()))}</div></div></section>`
    : '';
  const copy = `<div class="copy-row"><button type="button" class="btn" id="copy-md">${DETAIL.copyButton}</button></div><div id="copy-out"></div>`;
  const badge = report.archive ? ` <span class="badge-archive">${COPY.archiveBadge}</span>` : '';
  return `${backLink()}<header class="top${pendingEn(report.headline, report.pmNote) ? ' is-pending' : ''}">${pendingTag(report.headline, report.pmNote)}<p class="meta">${reportKind(report)} · ${koDate(report.date)}${badge}</p>`
    + `<h1>${escapeHtml(report.headline)}</h1></header>${copy}${note}${body}`;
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
      return `<li><a class="drawer${n ? '' : ' is-empty'}" href="#/drawers/${ind.id}"><span>${escapeHtml(ind.name)}</span><span class="n">${DETAIL.count(n)}</span></a></li>`;
    }).join('')}</ul>`;
}

export function renderDrawer(industryId, items, config) {
  const list = itemsForIndustry(items, industryId);
  return `<a class="back" href="#/drawers">← ${DETAIL.drawersTitle}</a>`
    + `<header class="top"><h1>${escapeHtml(industryName(config, industryId))}</h1></header>`
    + (list.length ? `<ul class="list">${list.map((it) => renderItem(it, config)).join('')}</ul>`
      : `<p class="empty">${DETAIL.drawerEmpty}</p>`);
}

export function renderBot(botId, items, reports, config, { share = false } = {}) {
  const bot = config.bots.find((b) => b.id === botId);
  if (!bot) return `${backLink()}<p class="empty">${DETAIL.botNotFound}</p>`;
  const avatar = botId === 'editor' ? pmImg('face', COPY.pmAlt, 'face big pm-avatar')
    : botFace(bot, 'face big');
  // 담당자가 있으면 이름을 크게, 맡은 분야를 그 아래에
  const title = bot.person
    ? `<h1>${escapeHtml(bot.person)}</h1><p class="role">${escapeHtml(bot.name)} ${COPY.roleSuffix}</p>`
    : `<h1>${escapeHtml(bot.name)}</h1>`;
  const head = `${backLink()}<header class="top bot-head${bot.person ? ' has-role' : ''}">${avatar}`
    + `${title}<p class="tagline">${escapeHtml(bot.topics)}</p></header>`;
  if (botId === 'editor') {
    const rows = [...reports].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20).map((r) => renderReportRow({
      id: r.id, type: r.type, date: r.date, headline: r.headline, itemCount: r.itemIds.length, ideaCount: (r.ideas ?? []).length, period: r.period,
      scope: r.scope, archive: r.archive,
    }));
    return `${head}<h2>${DETAIL.botReports}</h2>`
      + (rows.length ? `<ul class="feed">${rows.join('')}</ul>` : `<p class="empty">${COPY.empty}</p>`);
  }
  const list = itemsForBot(items, botId);
  return `${head}<h2>${DETAIL.botItems}</h2>`
    + (list.length ? `<ul class="list">${list.map((it) => renderItem(it, config, { share })).join('')}</ul>`
      : `<p class="empty">${DETAIL.botEmpty}</p>`);
}

// ---- 자문실 ----
const mark = (s) => escapeHtml(s).replaceAll(escapeHtml(PLACEHOLDER), `<mark>${escapeHtml(PLACEHOLDER)}</mark>`);
function adviceHead(config, tab) {
  const link = (id, href) => `<a href="${href}"${tab === id ? ' aria-current="page"' : ''}>${ADVICE.tabs[id]}</a>`;
  const faces = (config.advisors ?? []).map((a) => `<img class="adv-face" src="${escapeHtml(a.face)}" alt="" onerror="this.remove()">`).join('');
  return `<header class="top advice-head"><div class="adv-faces" aria-hidden="true">${faces}</div><div><h1>${ADVICE.title}</h1>`
    + `<p class="tagline">${tab === 'me' ? ADVICE.meLead : ADVICE.lead}</p></div></header>`
    + `<nav class="subtabs" aria-label="${ADVICE.tabsLabel}">${link('week', '#/advice')}${link('me', '#/advice/me')}</nav>`;
}
const advisorOf = (config, id) => (config.advisors ?? []).find((a) => a.id === id) ?? { id, name: id, title: '', face: '' };
function sources(ids, itemsById) {
  const links = (ids ?? []).map((id) => itemsById.get(id)).filter(Boolean)
    .map((it) => `<a href="${escapeHtml(it.url)}" target="_blank" rel="noopener">${escapeHtml(it.title)}</a>`);
  return links.length ? `<p class="src">${ADVICE.basis}: ${links.join(', ')}</p>` : '';
}
function advisorBlock(config, id, body) {
  const a = advisorOf(config, id);
  const text = body.replace(/<[^>]+>/g, ' ');
  return `<section class="panel adv-block${pendingEn(text) ? ' is-pending' : ''}" data-advisor="${id}">${pendingTag(text)}<h2 class="adv-head">`
    + `<img class="adv-face" src="${escapeHtml(a.face)}" alt="" onerror="this.remove()">`
    + `<span>${escapeHtml(a.name)} · ${escapeHtml(a.title)}</span></h2>${body}</section>`;
}
const tipList = (list, itemsById) => `<ul class="tips">${(list ?? []).map((t) => `<li>${mark(t.text)}${sources(t.itemIds, itemsById)}</li>`).join('')}</ul>`;

// 이번 주 자문(또는 #/advice/<날짜>의 지난 자문). list: 날짜 내림차순, current: 보여 줄 한 편
export function renderAdvice({ config, list = [], current = null, itemsById = new Map(), role = '', missing = '' }) {
  const head = adviceHead(config, 'week');
  if (!current) return `${head}<p class="empty">${ADVICE.empty}</p>`;
  const open = (r) => (r === role && ROLES.includes(role) ? ' open' : '');
  const roleTips = ROLES.map((r) => `<details class="role"${open(r)} data-role="${r}"><summary>${ADVICE.roles[r]}</summary>`
    + `${tipList(current.xunyu?.roles?.[r], itemsById)}</details>`).join('');
  const interview = ROLES.map((r) => {
    const q = current.guojia?.interview?.[r];
    if (!q) return '';
    return `<details class="role"${open(r)} data-interview-role="${r}"><summary>${ADVICE.roles[r]}: ${escapeHtml(q.question)}</summary>`
      + `<p class="muted">${ADVICE.plot}</p><ol class="plot">${(q.plot ?? []).map((s) => `<li>${mark(s)}</li>`).join('')}</ol>`
      + `${sources(q.itemIds, itemsById)}</details>`;
  }).join('');
  const risks = (current.jiaxu?.risks ?? []).map((x) => `<li><p>${mark(x.risk)}</p><p class="prepare"><b>${ADVICE.prepare}</b> ${mark(x.prepare)}</p>${sources(x.itemIds, itemsById)}</li>`).join('');
  const past = list.filter((a) => a.date !== current.date);
  return head
    + (missing ? `<p class="stale" role="status">${escapeHtml(ADVICE.missing(missing))}</p>` : '')
    + `<p class="adv-date">${koDate(current.date)} · <a href="#/reports/${encodeURIComponent(current.weeklyId)}">${ADVICE.weekly}</a></p>`
    + `<h2 class="adv-headline">${escapeHtml(current.headline)}</h2>`
    + advisorBlock(config, 'xunyu', `<h3>${ADVICE.view}</h3>${paragraphs(current.xunyu?.view ?? '').map((x) => `<p>${mark(x)}</p>`).join('')}<h3>${ADVICE.rolesTitle}</h3>${roleTips}`)
    + advisorBlock(config, 'guojia', `<h3>${ADVICE.now}</h3>${tipList(current.guojia?.now, itemsById)}<h3>${ADVICE.watch}</h3>${tipList(current.guojia?.watch, itemsById)}`
      + `<h3>${ADVICE.interviewTitle}</h3>${interview}`)
    + advisorBlock(config, 'jiaxu', `<h3>${ADVICE.risks}</h3><ul class="tips risks">${risks}</ul>`)
    + (past.length ? `<h2 class="team">${ADVICE.past}</h2><ul class="feed">${past.map((a) =>
      `<li><a class="row" href="#/advice/${encodeURIComponent(a.date)}">${koDate(a.date)} · ${escapeHtml(a.headline)}</a></li>`).join('')}</ul>` : '');
}

// 내 면접(잠금). cards: [{ id, date, content }] 열쇠로 연 것
// today(YYYY-MM-DD)보다 면접일이 앞선 것은 접힌 "지난 면접" 칸으로 (최근 것이 위). 지우지는 않는다.
export function renderInterviews({ config, hasKey, error = false, cards = [], itemsById = new Map(), today = '' }) {
  const head = adviceHead(config, 'me');
  if (!hasKey) return `${head}<p class="empty">${ADVICE.locked}</p>`;
  if (error) return `${head}<p class="empty">${ADVICE.badKey}</p>`;
  if (!cards.length) return `${head}<p class="empty">${ADVICE.meEmpty}</p>`;
  const isPast = (c) => Boolean(today && c.content.interviewDate && c.content.interviewDate < today);
  const upcoming = cards.filter((c) => !isPast(c))
    .sort((a, b) => (a.content.interviewDate || '9999').localeCompare(b.content.interviewDate || '9999') || a.id.localeCompare(b.id));
  const past = cards.filter(isPast)
    .sort((a, b) => b.content.interviewDate.localeCompare(a.content.interviewDate) || a.id.localeCompare(b.id));
  const card = ({ id, content: c }) => {
    const qs = (c.questions ?? []).map((q) => {
      const a = advisorOf(config, q.by);
      return `<li class="iv-q" data-by="${escapeHtml(q.by)}"><p class="iv-who"><img class="adv-face sm" src="${escapeHtml(a.face)}" alt="" onerror="this.remove()">${escapeHtml(a.name)}</p>`
        + `<p class="iv-question">${escapeHtml(q.question)}</p><ol class="plot">${(q.plot ?? []).map((s) => `<li>${mark(s)}</li>`).join('')}</ol>${sources(q.itemIds, itemsById)}</li>`;
    }).join('');
    return `<article class="panel iv" data-interview="${escapeHtml(id)}"><h2 class="iv-company">${escapeHtml(c.company)}</h2>`
      + `<p class="muted">${escapeHtml(ADVICE.ivMeta(c.roleLabel, c.interviewDate ? koDate(c.interviewDate) : ''))}</p>`
      + `<h3>${ADVICE.intro}</h3><ol class="plot">${(c.intro ?? []).map((s) => `<li>${mark(s)}</li>`).join('')}</ol>`
      + `<h3>${ADVICE.questions}</h3><ul class="iv-qs">${qs}</ul>`
      + `<h3>${ADVICE.askThem}</h3><ul class="tips">${(c.askThem ?? []).map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>`
      + `<h3>${ADVICE.traps}</h3><ul class="tips risks">${(c.traps ?? []).map((t) => `<li><p>${escapeHtml(t.trap)}</p><p class="prepare"><b>${ADVICE.instead}</b> ${mark(t.instead)}</p></li>`).join('')}</ul>`
      + `<p class="muted">${ADVICE.ivBasis}: ${escapeHtml(c.basis ?? '')}</p></article>`;
  };
  return head
    + (upcoming.length ? upcoming.map(card).join('') : `<p class="empty">${ADVICE.noUpcoming}</p>`)
    + (past.length ? `<details class="iv-past"><summary>${ADVICE.pastInterviews(past.length)}</summary>${past.map(card).join('')}</details>` : '');
}

function ideasHead(tab) {
  const link = (id, href) => `<a href="${href}"${tab === id ? ' aria-current="page"' : ''}>${DETAIL.ideasTabs[id]}</a>`;
  return `<header class="top ideas-head">${pmImg('ideas', COPY.pmAlt, 'pm-think')}<div><h1>${DETAIL.ideasTitle}</h1>`
    + `<p class="tagline">${tab === 'x' ? DETAIL.xLead : tab === 'linkedin' ? DETAIL.liLead : tab === 'card' ? DETAIL.cardLead : DETAIL.ideasLead}</p></div></header>`
    + `<nav class="subtabs" aria-label="${DETAIL.ideasTabsLabel}">${link('make', '#/ideas')}${link('card', '#/ideas/card')}${xPostsOn ? link('x', '#/ideas/x') : ''}${linkedinOn ? link('linkedin', '#/ideas/linkedin') : ''}</nav>`;
}

// X 글 탭: 열쇠로 연 초안(groups)을 보고서별로 보여 준다
export function renderXPosts({ hasKey, groups = [], error = false, itemsById = new Map() }) {
  const head = ideasHead('x');
  if (!hasKey) return `${head}<p class="empty">${DETAIL.xLocked}</p>`;
  if (error) return `${head}<p class="empty">${DETAIL.xBadKey}</p>`;
  if (!groups.length) return `${head}<p class="empty">${DETAIL.xEmpty}</p>`;
  const post = (p) => {
    const it = itemsById.get(p.itemId);
    const text = escapeHtml(p.text).replaceAll(escapeHtml(PLACEHOLDER), `<mark>${escapeHtml(PLACEHOLDER)}</mark>`);
    const fill = p.text.includes(PLACEHOLDER) ? `<p class="muted">${DETAIL.xFill}</p>` : '';
    const src = it ? `<p class="src">${DETAIL.xSource}: <a href="${escapeHtml(it.url)}" target="_blank" rel="noopener">${escapeHtml(it.title)}</a></p>` : '';
    return `<li class="xpost"><p class="xtext">${text}${p.url ? `<br><span class="muted">${escapeHtml(p.url)}</span>` : ''}</p>${fill}`
      + `<p class="xmeta"><span class="xlen">${xLength(p.text, p.url)}/${X_LIMIT}</span></p>${src}`
      + `<div class="xbtns"><a class="btn primary" href="${escapeHtml(intentUrl(p.text, p.url))}" target="_blank" rel="noopener">${DETAIL.xWrite}</a>`
      + `<button type="button" class="btn" data-copy="${escapeHtml(p.url ? `${p.text} ${p.url}` : p.text)}">${DETAIL.xCopy}</button></div></li>`;
  };
  return head + '<div id="copy-out"></div>' + groups.map((g) => `<h2 class="xgroup">${escapeHtml(g.label)} · ${koDate(g.date)}</h2><ul class="xposts">${g.posts.map(post).join('')}</ul>`).join('');
}

// LinkedIn 탭: 열쇠로 연 영어 초안(groups)을 보고서별로 보여 준다
export function renderLinkedin({ hasKey, groups = [], error = false, itemsById = new Map(), config }) {
  const head = ideasHead('linkedin');
  if (!hasKey) return `${head}<p class="empty">${DETAIL.xLocked}</p>`;
  if (error) return `${head}<p class="empty">${DETAIL.xBadKey}</p>`;
  if (!groups.length) return `${head}<p class="empty">${DETAIL.liEmpty}</p>`;
  const post = (p) => {
    const it = itemsById.get(p.itemId);
    const replay = replayLine(config, p.replay);
    const full = liCopyText(p.text, p.url, replay, p.krUrl);
    const shown = escapeHtml(full).replaceAll(escapeHtml(LI_PLACEHOLDER), `<mark>${escapeHtml(LI_PLACEHOLDER)}</mark>`);
    const fill = p.text.includes(LI_PLACEHOLDER) ? `<p class="muted">${DETAIL.liFill}</p>` : '';
    const srcLine = (x) => (x ? `<p class="src">${DETAIL.xSource}: <a href="${escapeHtml(x.url)}" target="_blank" rel="noopener">${escapeHtml(x.title)}</a></p>` : '');
    const src = srcLine(it) + srcLine(itemsById.get(p.krItemId));
    return `<li class="xpost lipost"><p class="xmeta"><span class="tag">${escapeHtml(DETAIL.liKinds[p.kind] ?? p.kind)}</span> <span class="lilen">${DETAIL.liWords(wordCount(p.text))}</span></p>`
      + `<p class="xtext litext">${shown}</p>${fill}${src}`
      + `<div class="xbtns"><a class="btn primary li-open" href="${escapeHtml(liShareUrl(p.url))}" target="_blank" rel="noopener" data-li-text="${escapeHtml(full)}">${DETAIL.liOpen}</a></div></li>`;
  };
  return head + '<div id="copy-out"></div>' + groups.map((g) => `<h2 class="xgroup">${escapeHtml(g.label)} · ${koDate(g.date)}</h2><ul class="xposts">${g.posts.map(post).join('')}</ul>`).join('');
}

// 카드뉴스 탭: 주인 휴대폰(X 글 열쇠)에서만 최근 소식 목록
export function renderCardList({ hasKey, items = [] }) {
  const head = ideasHead('card');
  if (!hasKey) return `${head}<p class="empty">${DETAIL.xLocked}</p>`;
  if (!items.length) return `${head}<p class="empty">${DETAIL.cardEmpty}</p>`;
  return `${head}<ul class="cardlist">${items.map((it) =>
    `<li><h3>${escapeHtml(it.title)}</h3><p class="muted">${escapeHtml(it.source ?? '')} · ${koDate(it.published)}</p>`
    + `<a class="btn" href="#/ideas/card/${encodeURIComponent(it.id)}">${DETAIL.cardMake}</a></li>`).join('')}</ul>`;
}

// 카드 만들기: 미리 보기 캔버스와 고칠 칸 (그리기는 main.js → card-draw.js)
export function renderCardMaker({ hasKey, item }) {
  const head = ideasHead('card');
  if (!hasKey) return `${head}<p class="empty">${DETAIL.xLocked}</p>`;
  const back = `<p><a href="#/ideas/card">${DETAIL.cardBack}</a></p>`;
  if (!item) return `${head}<p class="empty">${DETAIL.cardMissing}</p>${back}`;
  const lines = splitSummary(item.summary);
  const date = koDate(item.published);
  const field = (i) => `<label class="label" for="card-line-${i}">${DETAIL.cardLineLabel(i + 1)}</label>`
    + `<textarea class="card-line" data-line="${i}" id="card-line-${i}" rows="3">${escapeHtml(lines[i] ?? '')}</textarea>`;
  return `${head}<section class="card-maker" data-item="${escapeHtml(item.id)}" data-source="${escapeHtml(item.source ?? '')}" data-date="${escapeHtml(date)}">`
    + `<canvas id="card-canvas" width="1080" height="1350" role="img" aria-label="${DETAIL.cardPreview}"></canvas>`
    + `<p id="card-warn" class="card-warn" role="status"></p>`
    + `<label class="label" for="card-title">${DETAIL.cardTitleLabel}</label><input id="card-title" type="text" value="${escapeHtml(item.title)}">`
    + [0, 1, 2].map(field).join('')
    + `<p class="muted">${escapeHtml(DETAIL.cardSource(item.source ?? '', date))}</p>`
    + `<div class="xbtns"><button type="button" class="btn primary" id="card-save">${DETAIL.cardSave}</button></div>${back}</section>`;
}

export function renderIdeas(ideas) {
  const head = ideasHead('make');
  if (!ideas.length) return `${head}<p class="empty">${DETAIL.ideasEmpty}</p>`;
  return `${head}<ul class="ideas">${ideas.map(({ idea, reportId, date }) =>
    `${cardLi(idea.title, idea.description)}<h3>${escapeHtml(idea.title)}</h3><p>${escapeHtml(idea.description)}</p>`
    + `<p class="src"><a href="#/reports/${encodeURIComponent(reportId)}">${COPY.reportLink(koDate(date))}</a></p></li>`,
  ).join('')}</ul>`;
}

const row = (label, value) => `<li class="kv"><span>${label}</span><span>${value}</span></li>`;

export function renderSettings({ config, index, items, prefs, offline, standalone, now, ver = '', appVersion = '' }) {
  const st = officeStats(index, items, config, now);
  const lang = getLang();
  const formatSeoul = (d) => formatSeoulIn(d, lang);
  const langBtns = SETTINGS.langs.map(([v, label]) =>
    `<button type="button" role="radio" data-lang-pick="${v}" aria-checked="${v === lang}" lang="${v}">${label}</button>`).join('');
  const last = st.lastCollectedAt
    ? `${formatSeoul(new Date(st.lastCollectedAt))}${st.stale ? ` <b class="warn">${SETTINGS.staleMark}</b>` : ''}`
    : SETTINGS.noCollect;
  const theme = ['system', 'light', 'dark'].includes(prefs.theme) ? prefs.theme : 'system';
  const themeBtns = SETTINGS.themes.map(([v, label]) =>
    `<button type="button" role="radio" data-theme-pick="${v}" aria-checked="${v === theme}">${label}</button>`).join('');
  const role = ROLES.includes(prefs.role) ? prefs.role : '';
  const roleBtns = [['', SETTINGS.roleNone], ...ROLES.map((r) => [r, ADVICE.roles[r]])].map(([v, label]) =>
    `<button type="button" role="radio" data-role-pick="${v}" aria-checked="${v === role}">${label}</button>`).join('');
  const industries = config.industries.map((i) => row(escapeHtml(i.name), SETTINGS.count(st.byIndustry[i.id] ?? 0))).join('');
  const off = SETTINGS.offline[offline] ?? SETTINGS.offline.wait;
  const install = standalone
    ? `<p class="muted">${SETTINGS.installed}</p>`
    : `<p class="muted">${SETTINGS.installHelp}</p><ul class="steps"><li>${SETTINGS.iphone}</li><li>${SETTINGS.android}</li></ul>`;
  return `<header class="top settings-head">${pmImg('waiting', COPY.pmAlt, 'settings-art')}<div><h1>${SETTINGS.title}</h1><p class="tagline">${SETTINGS.lead}</p></div></header>`
    + `<section class="panel"><label class="label" for="call-name">${SETTINGS.nameLabel}</label><p class="muted">${SETTINGS.nameHelp}</p>`
    + `<input id="call-name" type="text" maxlength="${lang === 'en' ? 20 : 9}" autocomplete="nickname" placeholder="${SETTINGS.namePlaceholder}" value="${escapeHtml(prefs.name ?? '')}"></section>`
    + `<section class="panel"><h2 class="label" id="role-label">${SETTINGS.roleLabel}</h2><p class="muted">${SETTINGS.roleHelp}</p><div class="seg" role="radiogroup" aria-labelledby="role-label">${roleBtns}</div></section>`
    + `<section class="panel"><h2 class="label" id="theme-label">${SETTINGS.themeLabel}</h2><div class="seg" role="radiogroup" aria-labelledby="theme-label">${themeBtns}</div></section>`
    + `<section class="panel"><h2 class="label" id="lang-label">${SETTINGS.langLabel}</h2><div class="seg" role="radiogroup" aria-labelledby="lang-label">${langBtns}</div></section>`
    + `<section class="panel"><h2 class="label">${SETTINGS.statusLabel}</h2><ul class="kvs">`
    + row(SETTINGS.lastCollect, last)
    + row(SETTINGS.nextCollect, st.next.collect ? formatSeoul(st.next.collect) : '-')
    + row(SETTINGS.nextBriefing, st.next.briefing ? formatSeoul(st.next.briefing) : '-')
    + row(SETTINGS.nextWeekly, st.next.weekly ? formatSeoul(st.next.weekly) : '-')
    + row(SETTINGS.nextMonthly, st.next.monthly ? formatSeoul(st.next.monthly) : '-')
    + row(SETTINGS.nextQuarterly, st.next.quarterly ? formatSeoul(st.next.quarterly) : '-')
    + `</ul><p class="muted">${SETTINGS.items(st.itemCount)} · ${SETTINGS.reports(st.briefingCount, st.weeklyCount, st.monthlyCount, st.quarterlyCount)}</p><ul class="kvs small">${industries}</ul></section>`
    + `<section class="panel"><h2 class="label">${SETTINGS.tourLabel}</h2><p class="muted">${SETTINGS.tourHelp}</p><button type="button" class="btn" id="tour-replay">${SETTINGS.tourButton}</button></section>`
    + `<section class="panel"><h2 class="label">${SETTINGS.updateLabel}</h2><p class="muted">${SETTINGS.updateHelp}</p>`
    + `<p>${SETTINGS.appVersion} <b id="app-version">${escapeHtml(ver || '-')}</b> <small id="app-build">${escapeHtml(appVersion)}</small></p>`
    + `<div class="btn-row"><button type="button" class="btn" id="check-update">${SETTINGS.updateButton}</button>`
    + `<button type="button" class="btn" id="whats-new">${SETTINGS.whatsNew}</button></div>`
    + `<p class="muted" id="update-status" role="status" aria-live="polite"></p></section>`
    + `<section class="panel"><h2 class="label">${SETTINGS.offlineLabel}</h2><p class="offline ${offline}" role="status">${off}</p></section>`
    + `<section class="panel"><label class="label" for="posts-key">${SETTINGS.postsKeyLabel}</label><p class="muted">${SETTINGS.postsKeyHelp}</p>`
    + (prefs.postsKey
      ? `<p class="muted" role="status">${SETTINGS.postsKeySaved}</p><button type="button" class="btn" id="posts-key-clear">${SETTINGS.postsKeyClear}</button>`
      : `<textarea id="posts-key" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea><button type="button" class="btn" id="posts-key-save">${SETTINGS.postsKeySave}</button>`)
    + `</section>`
    + `<section class="panel"><h2 class="label">${SETTINGS.installLabel}</h2>${install}</section>`
    + `<p class="credits">${escapeHtml(SETTINGS.credits)}</p>`;
}

export function renderTour(step, callName = DEFAULT_CALL) {
  const i = Math.max(0, Math.min(TOUR.length - 1, step));
  const card = TOUR[i];
  const last = i === TOUR.length - 1;
  return `<div class="tour-backdrop"><section class="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">`
    + `<button type="button" class="tour-x" id="tour-close" aria-label="${TOUR_UI.close}">✕</button>`
    + pmImg(card.pose, COPY.pmAlt, 'tour-art')
    + `<p class="tour-step">${TOUR_UI.step(i + 1, TOUR.length)}</p>`
    + `<h2 id="tour-title">${escapeHtml(applyName(card.title, callName, getLang()))}</h2>`
    + `<p>${escapeHtml(applyName(card.body, callName, getLang()))}</p>`
    + `<button type="button" class="btn primary" id="tour-next" data-step="${i}">${last ? TOUR_UI.start : TOUR_UI.next}</button>`
    + `</section></div>`;
}

// 새 버전 창. done: 이미 바뀐 뒤에 무엇이 바뀌었는지만 보여 줄 때
export function renderUpdate({ from = '', to = '', notes = [], done = false }) {
  const versions = from && to && from !== to ? `${from} → ${to}` : to;
  return `<div class="tour-backdrop"><section class="tour update" role="dialog" aria-modal="true" aria-labelledby="update-title" tabindex="-1">`
    + pmImg('brief', COPY.pmAlt, 'tour-art')
    + `<h2 id="update-title">${escapeHtml(done ? UPDATE_UI.changed(to) : UPDATE_UI.title)}</h2>`
    + (done || !versions ? '' : `<p class="tour-step">${escapeHtml(versions)}</p>`)
    + (notes.length ? `<ul class="update-notes">${notes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}</ul>` : '')
    + (done
      ? `<button type="button" class="btn primary" id="update-ok">${UPDATE_UI.ok}</button>`
      : `<p class="update-keep">${UPDATE_UI.keep}</p><button type="button" class="btn primary" id="update-go">${UPDATE_UI.go}</button>`
        + `<button type="button" class="btn" id="update-later">${UPDATE_UI.later}</button>`)
    + `</section></div>`;
}
