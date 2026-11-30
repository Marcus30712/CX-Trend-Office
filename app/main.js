import {
  renderHome, renderNav, renderReport, renderReports, renderDrawers, renderDrawer, renderBot, renderIdeas,
  renderSettings, renderTour,
} from './views.js';
import { allIdeas } from '../lib/feed.js';
import { seenStamp } from '../lib/status.js';
import { store } from './store.js';
import { normalizeName } from '../lib/prefs.js';
import { resolveTheme } from '../lib/theme.js';
import { precacheKey } from '../lib/cache.js';

import { dataBase } from './params.js';

const DATA = dataBase(location.search);
const SEEN_KEY = 'cxto.lastSeen';

const state = { config: null, index: null, industry: 'all', items: null, reports: new Map(), tourStep: null };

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
  return store.get(SEEN_KEY, {}) ?? {};
}

export function markSeen(botId, botStatus) {
  const seen = readSeen();
  seen[botId] = seenStamp(botStatus, new Date());
  store.set(SEEN_KEY, seen);
}

const callName = () => normalizeName(store.get('cxto.name', ''));

const darkQuery = globalThis.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
export function applyTheme() {
  const theme = resolveTheme(store.get('cxto.theme', 'system'), !!darkQuery?.matches);
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#12161C' : '#F5F7FA');
}
darkQuery?.addEventListener?.('change', applyTheme);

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
    html = renderReport(await report(key) ?? undefined, byId(await items()), state.config, callName());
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
  } else if (section === 'settings') {
    tab = 'settings';
    html = renderSettings({
      config: state.config, index: state.index, items: await items(),
      prefs: { name: store.get('cxto.name', ''), theme: store.get('cxto.theme', 'system') },
      offline: await offlineState(), standalone: isStandalone(), now: new Date(),
    });
  } else if (section === 'ideas') {
    tab = 'ideas';
    html = renderIdeas(allIdeas(await allReports()));
  } else {
    const latestId = state.index?.reports?.[0]?.id;
    const latestReport = latestId ? (await report(latestId)) ?? null : null;
    html = renderHome({
      config: state.config, index: state.index, lastSeen: readSeen(), industry: state.industry, now: new Date(),
      latestReport, callName: callName(),
    });
  }
  app.innerHTML = html;
  nav.innerHTML = renderNav(tab);
  if (state.tourStep !== null) showTour(state.tourStep);
  if (section) window.scrollTo(0, 0);
}

function isStandalone() {
  return !!(globalThis.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone);
}

export async function offlineState() {
  if (!('serviceWorker' in navigator) || !globalThis.caches) return 'none';
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const key = precacheKey(await caches.keys());
    if (!reg?.active || !key) return 'wait';
    const page = await (await caches.open(key)).match('index.html', { ignoreSearch: true });
    return page ? 'ready' : 'wait';
  } catch {
    return 'wait';
  }
}

function showTour(step) {
  document.getElementById('tour')?.remove();
  const holder = document.createElement('div');
  holder.id = 'tour';
  holder.innerHTML = renderTour(step, callName());
  document.body.appendChild(holder);
  holder.querySelector('#tour-next')?.focus();
}

function closeTour() {
  state.tourStep = null;
  store.set('cxto.tourDone', true);
  document.getElementById('tour')?.remove();
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#tour-close')) { closeTour(); return; }
  const next = e.target.closest('#tour-next');
  if (next) {
    const step = Number(next.dataset.step) + 1;
    if (step >= 4) closeTour(); else { state.tourStep = step; showTour(step); }
    return;
  }
  if (e.target.closest('#tour-replay')) { state.tourStep = 0; showTour(0); return; }
  const pick = e.target.closest('[data-theme-pick]');
  if (pick) {
    store.set('cxto.theme', pick.dataset.themePick);
    applyTheme();
    document.querySelectorAll('[data-theme-pick]').forEach((b) => b.setAttribute('aria-checked', String(b === pick)));
    return;
  }
  const chip = e.target.closest('[data-industry]');
  if (!chip) return;
  state.industry = chip.dataset.industry;
  route();
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'call-name') store.set('cxto.name', e.target.value);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.getElementById('tour')) closeTour();
});

async function start() {
  applyTheme();
  state.config = await (await fetch('config/office.json')).json();
  state.index = await loadIndex(DATA);
  if (!store.get('cxto.tourDone', false)) state.tourStep = 0;
  window.addEventListener('hashchange', route);
  route();
}

// 첫 방문에는 저장 장치가 페이지를 맡기 전에 데이터를 받아 와서 저장본이 비어 있다.
// 저장 장치가 맡은 직후 한 번 더 받아 두어, 바로 오프라인이 되어도 홈과 최근 보고서가 보이게 한다.
async function warmOfflineData() {
  try {
    const index = await getJson(`${DATA}/index.json`);
    if (!index) return;
    const files = (index.itemFiles ?? []).slice(0, 14).map((f) => `${DATA}/items/${f}`);
    const reports = (index.reports ?? []).slice(0, 14).map((r) => `${DATA}/reports/${encodeURIComponent(r.id)}.json`);
    await Promise.all([...files, ...reports].map((u) => fetch(u, { cache: 'no-store' }).catch(() => null)));
  } catch { /* 실패해도 다음 방문 때 채워짐 */ }
}

function registerOffline() {
  if (!('serviceWorker' in navigator)) return;
  // 새 화면 파일이 설치되면 한 번만 새로고침해서 옛 화면에 갇히지 않게 한다
  let reloaded = false;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) { warmOfflineData(); return; }
    if (reloaded) return;
    reloaded = true;
    location.reload();
  });
  navigator.serviceWorker.register('sw.js').catch(() => { /* 오프라인 없이도 동작 */ });
}

registerOffline();
start();
