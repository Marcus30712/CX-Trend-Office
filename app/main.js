import {
  renderHome, renderNav, renderReport, renderReports, renderDrawers, renderDrawer, renderBot, renderIdeas,
} from './views.js';
import { allIdeas } from '../lib/feed.js';
import { seenStamp } from '../lib/status.js';

import { dataBase } from './params.js';

const DATA = dataBase(location.search);
const SEEN_KEY = 'cxto.lastSeen';

const state = { config: null, index: null, industry: 'all', items: null, reports: new Map() };

export async function loadIndex(base) {
  try {
    const res = await fetch(`${base}/index.json`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = await res.json();
    return Array.isArray(json?.reports) ? json : null;
  } catch {
    return null;
  }
}

export function readSeen() {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY)) ?? {}; } catch { return {}; }
}

export function markSeen(botId, botStatus) {
  try {
    const seen = readSeen();
    seen[botId] = seenStamp(botStatus, new Date());
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch { /* 저장 못 해도 화면은 동작 */ }
}

async function getJson(url) {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export async function loadItems(base, index) {
  const files = await Promise.all((index?.itemFiles ?? []).map((f) => getJson(`${base}/items/${f}`)));
  return files.filter(Boolean).flatMap((f) => f.items ?? []);
}

async function items() {
  if (!state.items) state.items = await loadItems(DATA, state.index);
  return state.items;
}

async function report(id) {
  if (!state.reports.has(id)) state.reports.set(id, await getJson(`${DATA}/reports/${encodeURIComponent(id)}.json`));
  return state.reports.get(id);
}

async function allReports() {
  return (await Promise.all((state.index?.reports ?? []).map((r) => report(r.id)))).filter(Boolean);
}

const byId = (list) => new Map(list.map((it) => [it.id, it]));

async function route() {
  const app = document.getElementById('app');
  const nav = document.getElementById('nav');
  const [, section, arg] = (location.hash.replace(/^#/, '') || '/').split('/');
  const key = decodeURIComponent(arg ?? '');
  let html;
  let tab = 'home';
  if (section === 'reports' && key) {
    tab = 'reports';
    html = renderReport(await report(key) ?? undefined, byId(await items()), state.config);
  } else if (section === 'reports') {
    tab = 'reports';
    html = renderReports(state.index);
  } else if (section === 'drawers' && key) {
    tab = 'drawers';
    html = renderDrawer(key, await items(), state.config);
  } else if (section === 'drawers') {
    tab = 'drawers';
    html = renderDrawers(state.config, await items());
  } else if (section === 'bots' && key) {
    html = renderBot(key, await items(), await allReports(), state.config);
    markSeen(key, state.index?.bots?.[key]);
  } else if (section === 'ideas') {
    tab = 'ideas';
    html = renderIdeas(allIdeas(await allReports()));
  } else {
    const latestId = state.index?.reports?.[0]?.id;
    const latestReport = latestId ? (await report(latestId)) ?? null : null;
    html = renderHome({
      config: state.config, index: state.index, lastSeen: readSeen(), industry: state.industry, now: new Date(),
      latestReport,
    });
  }
  app.innerHTML = html;
  nav.innerHTML = renderNav(tab);
  if (section) window.scrollTo(0, 0);
}

document.addEventListener('click', (e) => {
  const chip = e.target.closest('[data-industry]');
  if (!chip) return;
  state.industry = chip.dataset.industry;
  route();
});

async function start() {
  state.config = await (await fetch('config/office.json')).json();
  state.index = await loadIndex(DATA);
  window.addEventListener('hashchange', route);
  route();
}

start();
