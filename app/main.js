import {
  renderHome, renderNav, renderReport, renderReports, renderDrawers, renderDrawer, renderBot, renderIdeas, renderXPosts, renderLinkedin, setLinkedinEnabled, linkedinEnabled, setXPostsEnabled, xPostsEnabled, renderAdvice, renderInterviews,
  renderSettings, renderTour, renderUpdate, reportKind, renderCardList, renderCardMaker,
} from './views.js';
import { recentItems, layoutCard, cardFileName } from '../lib/card.js';
import { drawCard, measurer, loadFonts, loadLogo, saveCard } from './card-draw.js';
import { allIdeas } from '../lib/feed.js';
import { seenStamp } from '../lib/status.js';
import { store } from './store.js';
import { normalizeName } from '../lib/prefs.js';
import { resolveTheme } from '../lib/theme.js';
import { precacheKey, dataKeepList } from '../lib/cache.js';
import { latestCurrent } from '../lib/pm.js';
import { openPostFiles } from '../lib/posts.js';
import { openSealedFiles } from '../lib/advice.js';
import { seoulDate } from '../lib/dates.js';
import { checkForUpdate, shortVersion, shouldAutoCheck, shouldRefresh, notesOf, changedSince, isEditing } from '../lib/update.js';
import { reportMarkdown } from './markdown.js';
import { COPY, DETAIL, SETTINGS, UPDATE_UI, setLang, getLang } from './copy.js';
import { pickLang, langParam } from '../lib/lang.js';
import { overlay } from '../lib/i18n.js';
import { liOpenMode } from '../lib/linkedin.js';
import { localizeConfig } from '../lib/config-lang.js';
import { dataBase } from './params.js';

const DATA = dataBase(location.search);
const SEEN_KEY = 'cxto.lastSeen';

const state = { about: null, koConfig: null, rawIndex: null, indexAt: 0, config: null, index: null, industry: 'all', items: null, reports: new Map(), tourStep: null };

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

const callName = () => normalizeName(store.get('cxto.name', ''), getLang());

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

// 데이터 파일 하나(data/ 아래 상대 경로). 영어 화면이고 영어 덧씌우기가 있으면 겹쳐서 돌려준다.
export async function getData(base, index, rel, lang = 'ko') {
  const src = await getJson(`${base}/${rel}`);
  if (!src || lang !== 'en' || !(index?.en ?? []).includes(rel)) return src;
  return overlay(src, await getJson(`${base}/en/${rel}`));
}

// 영어 화면의 보고서 목록 제목: 번역이 있으면 영어
export function localizeIndex(index, lang) {
  if (!index || lang !== 'en') return index;
  return { ...index, reports: (index.reports ?? []).map((r) => (r.enHeadline ? { ...r, headline: r.enHeadline } : r)) };
}

export async function loadItems(base, index, lang = 'ko') {
  const files = await Promise.all((index?.itemFiles ?? []).map((f) => getData(base, index, `items/${f}`, lang)));
  return files.filter(Boolean).flatMap((f) => f.items ?? []);
}

async function items() {
  if (state.items) return state.items;
  const gen = langGen;
  const list = await loadItems(DATA, state.index, getLang());
  if (gen === langGen) state.items = list;
  return list;
}

// 지난 기록(돌아보기)이 쓰는 달의 지난 소식. 파일이 없거나 못 받으면 빈 목록.
async function archiveItems(months) {
  const files = await Promise.all((months ?? []).map((m) => getData(DATA, state.index, `archive/items/${encodeURIComponent(m)}.json`, getLang())));
  return files.flatMap((f) => f?.items ?? []);
}

async function report(id) {
  if (state.reports.has(id)) return state.reports.get(id);
  const gen = langGen;
  const rep = await getData(DATA, state.index, `reports/${encodeURIComponent(id)}.json`, getLang());
  if (gen === langGen) state.reports.set(id, rep);
  return rep;
}

async function allReports() {
  return (await Promise.all((state.index?.reports ?? []).map((r) => report(r.id)))).filter(Boolean);
}

const byId = (list) => new Map(list.map((it) => [it.id, it]));

let routeSeq = 0; // 받는 사이에 다른 화면으로 갔으면 늦게 온 화면은 버린다

// keepPlace: 보던 화면을 새 소식으로 다시 그릴 때 읽던 자리를 지킨다. toTop: 새 보고가 왔으니 홈을 맨 위부터 보여 준다
async function route({ keepPlace = false, toTop = false } = {}) {
  const seq = ++routeSeq;
  const app = document.getElementById('app');
  const nav = document.getElementById('nav');
  const [, section, arg, sub] = (location.hash.replace(/^#/, '') || '/').split('/');
  const key = decodeURIComponent(arg ?? '');
  let html;
  let copyText;
  let tab = 'home';
  if (section === 'reports' && key) {
    tab = 'reports';
    const rep = await report(key) ?? undefined;
    const entry = state.index?.reports?.find((r) => r.id === key);
    const map = byId(rep?.type === 'review' ? await archiveItems(entry?.months) : await items());
    html = renderReport(rep, map, state.config, callName());
    // 문서용 복사 버튼이 쓸 글을 미리 만들어 둔다 (클립보드 쓰기는 클릭 순간에 바로 해야 해서)
    copyText = rep ? reportMarkdown(rep, map, state.config) : '';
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
    const share = Boolean(store.get('cxto.postsKey', ''));
    html = renderBot(key, share && linkedinEnabled() ? await withEnTitles(await items()) : await items(), await allReports(), state.config, { share });
    markSeen(key, state.index?.bots?.[key]);
  } else if (section === 'settings') {
    tab = 'settings';
    html = renderSettings({
      config: state.config, index: state.index, items: await items(),
      prefs: { lang: getLang(), name: store.get('cxto.name', ''), theme: store.get('cxto.theme', 'system'), postsKey: store.get('cxto.postsKey', ''), role: store.get('cxto.role', '') },
      offline: await offlineState(), standalone: isStandalone(), now: new Date(), ver: state.about?.ver, appVersion: await appVersion(),
    });
  } else if (section === 'advice' && key === 'me') {
    tab = 'advice';
    html = await interviewsView();
  } else if (section === 'advice') {
    tab = 'advice';
    html = await adviceView(key);
  } else if (section === 'ideas' && key === 'linkedin' && linkedinEnabled()) {
    tab = 'ideas';
    html = await linkedinView();
  } else if (section === 'ideas' && key === 'card') {
    tab = 'ideas';
    // 카드뉴스: X 글 열쇠가 있는 주인 휴대폰에서만 목록·만들기
    const hasKey = Boolean(store.get('cxto.postsKey', ''));
    const recent = hasKey ? recentItems(await items(), new Date()) : [];
    const id = decodeURIComponent(sub ?? '');
    html = id ? renderCardMaker({ hasKey, item: recent.find((i) => i.id === id) ?? null }) : renderCardList({ hasKey, items: recent });
  } else if (section === 'ideas' && key === 'x' && xPostsEnabled()) {
    tab = 'ideas';
    html = await xPostsView();
  } else if (section === 'ideas') {
    tab = 'ideas';
    html = renderIdeas(allIdeas(await allReports()));
  } else {
    const latestId = latestCurrent(state.index)?.id;
    const latestReport = latestId ? (await report(latestId)) ?? null : null;
    html = renderHome({
      config: state.config, index: state.index, lastSeen: readSeen(), industry: state.industry, now: new Date(),
      latestReport, callName: callName(),
    });
  }
  if (seq !== routeSeq) return;
  if (copyText !== undefined) state.copyText = copyText;
  const chipsLeft = document.querySelector('.chips')?.scrollLeft;
  const y = window.scrollY;
  app.innerHTML = html;
  keepChipInView(chipsLeft);
  if (document.getElementById('card-canvas')) setupCard();
  nav.innerHTML = renderNav(tab);
  if (state.tourStep !== null) showTour(state.tourStep);
  offerUpdate(); // 글을 고치던 화면에서 미뤄 둔 새 버전 창
  if (section ? !keepPlace : toTop) window.scrollTo(0, 0);
  else if (keepPlace) window.scrollTo(0, y);
}

// 카드뉴스 만들기: 글꼴·로고를 받은 뒤 그리고, 칸을 고칠 때마다 다시 그린다
async function setupCard() {
  await loadFonts(document);
  if (state.cardLogo === undefined) state.cardLogo = await loadLogo('assets/logo/logo.svg');
  redrawCard();
}

function redrawCard() {
  const canvas = document.getElementById('card-canvas');
  const box = canvas?.closest('.card-maker');
  if (!canvas || !box) return;
  const ctx = canvas.getContext('2d');
  const layout = layoutCard({
    title: document.getElementById('card-title')?.value ?? '',
    lines: [...document.querySelectorAll('.card-line')].map((t) => t.value),
    source: DETAIL.cardSource(box.dataset.source ?? '', box.dataset.date ?? ''),
  }, measurer(ctx));
  drawCard(ctx, layout, { logo: state.cardLogo ?? null, brand: DETAIL.cardBrand });
  const warn = document.getElementById('card-warn');
  if (warn) warn.textContent = layout.ok ? '' : layout.reason === 'empty' ? DETAIL.cardNoTitle : DETAIL.cardTooLong;
  const save = document.getElementById('card-save');
  if (save) save.disabled = !layout.ok;
}

function onCardSave(btn) {
  const canvas = document.getElementById('card-canvas');
  if (!canvas || btn.disabled) return;
  canvas.toBlob((blob) => { if (blob) saveCard(blob, cardFileName(new Date())); }, 'image/png');
}

// 화면을 새로 그려도 산업 칩 줄이 맨 앞으로 돌아가지 않게: 있던 자리로 되돌리고, 고른 칩이 가려져 있으면 보이게 민다
function keepChipInView(prevLeft) {
  const row = document.querySelector('.chips');
  const on = row?.querySelector('[aria-pressed="true"]');
  if (!on) return;
  if (prevLeft !== undefined) row.scrollLeft = prevLeft;
  const pad = 16;
  const r = row.getBoundingClientRect();
  const c = on.getBoundingClientRect();
  if (c.left < r.left + pad) row.scrollLeft -= r.left + pad - c.left;
  else if (c.right > r.right - pad) row.scrollLeft += c.right - (r.right - pad);
}

function isStandalone() {
  return !!(globalThis.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone);
}

async function appVersion() {
  try {
    return globalThis.caches ? shortVersion(precacheKey(await caches.keys())) : '';
  } catch {
    return '';
  }
}

async function swRegistration() {
  try {
    return 'serviceWorker' in navigator ? (await navigator.serviceWorker.getRegistration()) ?? null : null;
  } catch {
    return null;
  }
}

// 설정의 "업데이트 확인" 버튼
async function onCheckUpdate(btn) {
  const out = document.getElementById('update-status');
  btn.disabled = true;
  if (out) out.textContent = SETTINGS.update.checking;
  const result = await checkForUpdate(await swRegistration(), navigator.onLine !== false);
  if (out) out.textContent = SETTINGS.update[result];
  btn.disabled = false;
  if (result === 'updating') offerUpdate({ asked: true });
}

// ---- 새 버전 창 ----
// 새 화면 파일을 다 받아 두면 저장 장치가 기다린다(sw.js의 canAsk). 바뀐 점을 보여 주고, 누르면 다시 시작한다.
const fresh = { worker: null, about: null, later: null, asked: false };

function askAbout(worker) {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e) => resolve(e.data ?? {});
    setTimeout(resolve, 3000, {}); // 답이 없어도 다시 시작할 수는 있게
    worker.postMessage({ type: 'about' }, [port2]);
  });
}

async function onNewVersion(worker) {
  const about = await askAbout(worker);
  if (worker.state !== 'installed') return; // 묻는 사이에 더 새것으로 바뀜
  Object.assign(fresh, { worker, about });
  if (document.getElementById('update-go')) closeUpdate();
  offerUpdate();
}

// asked: 설정에서 "업데이트 확인"을 눌렀을 때. 글을 고치는 화면이어도, 나중에를 눌렀어도 보여 준다
function offerUpdate({ asked = false } = {}) {
  fresh.asked ||= asked;
  if (!fresh.about || !state.config || state.tourStep !== null || document.getElementById('update')) return; // 첫 화면을 그릴 때 다시 부른다
  if (!fresh.asked && (fresh.later === fresh.worker || isEditing(location.hash))) return;
  fresh.asked = false;
  openUpdate({ from: state.about?.ver, to: fresh.about.ver, notes: notesOf(fresh.about, getLang()) });
}

function openUpdate(content) {
  document.getElementById('update')?.remove();
  const holder = document.createElement('div');
  holder.id = 'update';
  holder.innerHTML = renderUpdate(content);
  document.body.appendChild(holder);
  holder.querySelector('.update').focus(); // 버튼이 아니라 창에: 읽던 중 눌린 글쇠로 다시 시작되지 않게
}

const openChanged = () => openUpdate({ to: state.about?.ver, notes: notesOf(state.about, getLang()), done: true });

function closeUpdate() {
  document.getElementById('update')?.remove();
}

function putOffUpdate() {
  if (document.getElementById('update-go')) fresh.later = fresh.worker;
  closeUpdate();
  offerUpdate(); // 바뀐 점을 보는 사이에 더 새것이 왔을 때
}

function restart(btn) {
  btn.disabled = true;
  btn.textContent = UPDATE_UI.going;
  store.set('cxto.restarted', true);
  fresh.worker.postMessage({ type: 'restart' }); // 새 저장 장치가 맡으면 registerOffline이 새로고침한다
  setTimeout(() => location.reload(), 5000);
}

// 새 버전으로 열린 뒤 한 번: 다시 시작하기로 왔으면 짧은 알림, 창 없이 바뀌었으면 바뀐 점
function greetVersion() {
  const ver = state.about?.ver;
  if (!ver) return;
  const seen = store.get('cxto.version', null);
  const changed = changedSince({ ver, seen, used: store.get('cxto.tourDone', false) });
  const restarted = store.get('cxto.restarted', false);
  store.set('cxto.version', ver);
  store.set('cxto.restarted', false);
  if (!changed) return;
  if (restarted) toast(UPDATE_UI.done(ver)); else openChanged();
}

function toast(text) {
  const el = document.createElement('p');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  document.body.appendChild(el);
  el.textContent = text;
  setTimeout(() => el.remove(), 5000);
}

// ---- 어젯밤 켜 둔 앱을 아침에 다시 띄워도 새 보고가 보이게 ----
const haveToday = () => latestCurrent(state.index)?.date === seoulDate(new Date());

// 목차를 다시 받아, 더 새것이면 화면을 새로 그린다
async function refreshData() {
  state.indexAt = Date.now();
  const raw = await loadIndex(DATA);
  if (!raw || !(raw.generatedAt > (state.rawIndex?.generatedAt ?? ''))) return;
  const before = latestCurrent(state.index)?.id;
  state.rawIndex = raw;
  applyLang(getLang()); // 받아 둔 글을 비우고 새 목차를 쓴다
  // 글을 쓰던 화면은 다시 그리지 않는다(쓰던 글이 지워진다). 다음 화면부터 새 소식이 보인다
  if (!isEditing(location.hash)) await route({ keepPlace: true, toTop: latestCurrent(state.index)?.id !== before });
  keepOfflineCopies();
}

// 앱을 다시 띄웠거나 연결이 돌아왔을 때(now: 쉬는 시간 없이 바로 묻는다).
// 그 순간에는 인터넷이 아직 안 되어 저장본을 받기도 하므로, 연결이 막 돌아왔거나 오늘 보고가 없으면 잠시 뒤 두 번 더 묻는다.
function comeBack({ now = false } = {}) {
  if (!state.config || !(now || shouldRefresh(state.indexAt, Date.now(), haveToday()))) return;
  refreshData();
  for (const ms of [2000, 8000]) setTimeout(() => { if (now || !haveToday()) refreshData(); }, ms);
}
window.addEventListener('online', () => comeBack({ now: true }));

// 앱을 다시 띄울 때 조용히 새 보고를 묻고, 30분에 한 번은 새 화면 파일도 확인한다
let lastAutoCheck = Date.now();
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible') return;
  comeBack();
  if (!shouldAutoCheck(lastAutoCheck, Date.now())) return;
  lastAutoCheck = Date.now();
  await checkForUpdate(await swRegistration(), navigator.onLine !== false);
});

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
  offerUpdate();
}

function showCopyFallback() {
  const out = document.getElementById('copy-out');
  if (!out) return;
  out.innerHTML = `<p class="muted">${DETAIL.copyFallback}</p><textarea class="copy-text" readonly rows="10"></textarea>`;
  const ta = out.querySelector('textarea');
  ta.value = state.copyText;
  ta.focus();
  ta.select();
}

// LinkedIn 탭: X 글과 같은 열쇠로 잠긴 영어 초안을 연다
async function linkedinView() {
  const privateKey = store.get('cxto.postsKey', '');
  if (!privateKey) return renderLinkedin({ hasKey: false, config: state.config });
  const entries = new Map((state.index?.reports ?? []).map((r) => [r.id, r]));
  const files = [...(state.index?.linkedinFiles ?? [])].sort().reverse();
  const raw = await Promise.all(files.map((f) => getJson(`${DATA}/linkedin/${encodeURIComponent(f)}`)));
  const { opened, wrongKey } = await openPostFiles(raw, privateKey);
  const groups = opened.map((o) => ({ ...o, label: entries.get(o.reportId) ? reportKind(entries.get(o.reportId)) : o.reportId }));
  return renderLinkedin({ hasKey: true, groups, error: wrongKey, itemsById: byId(await items()), config: state.config });
}

// 한국어 화면에서도 LinkedIn 버튼을 쓰도록, 번역이 있는 소식에 영어 제목(enTitle)을 붙인다
async function withEnTitles(list) {
  if (getLang() === 'en') return list;
  const en = new Set(state.index?.en ?? []);
  const files = (state.index?.itemFiles ?? []).map((f) => `items/${f}`).filter((p) => en.has(p));
  const titles = new Map();
  for (const f of await Promise.all(files.map((p) => getJson(`${DATA}/en/${p}`)))) {
    for (const x of f?.items ?? []) if (x?.id && typeof x.title === 'string') titles.set(x.id, x.title);
  }
  // overlay와 같은 검사(한글 없음, 숫자 일치)를 거친 영어 제목만 쓴다
  return list.map((it) => {
    const en = titles.has(it.id) ? overlay(it.title, titles.get(it.id)) : it.title;
    return en !== it.title ? { ...it, enTitle: en } : it;
  });
}

// X 글 탭: 이 휴대폰에 저장된 열쇠로 잠긴 초안을 연다 (열쇠가 없으면 내려받지도 않는다)
async function xPostsView() {
  const privateKey = store.get('cxto.postsKey', '');
  if (!privateKey) return renderXPosts({ hasKey: false });
  const entries = new Map((state.index?.reports ?? []).map((r) => [r.id, r]));
  const files = [...(state.index?.postFiles ?? [])].sort().reverse();
  const raw = await Promise.all(files.map((f) => getJson(`${DATA}/posts/${encodeURIComponent(f)}`)));
  const { opened, wrongKey } = await openPostFiles(raw, privateKey);
  const groups = opened.map((o) => {
    const entry = entries.get(o.reportId);
    return { ...o, label: entry ? reportKind(entry) : o.reportId };
  });
  const error = wrongKey;
  return renderXPosts({ hasKey: true, groups, error, itemsById: byId(await items()) });
}

// 자문실: 자문 파일은 작아서 모두 받아 목록을 만든다. key가 날짜면 그 자문, 없으면 가장 최근 것.
async function adviceView(key) {
  const files = [...(state.index?.adviceFiles ?? [])].sort().reverse();
  const list = (await Promise.all(files.map((f) => getData(DATA, state.index, `advice/${encodeURIComponent(f)}`, getLang())))).filter(Boolean);
  // 없는 날짜면 가장 최근 자문을 보여 준다
  const found = key ? list.find((a) => a.date === key) : null;
  const current = found || list[0] || null;
  const missing = key && !found && current ? key : '';
  return renderAdvice({ config: state.config, list, current, itemsById: byId(await items()), role: store.get('cxto.role', ''), missing });
}

// 내 면접: X 글과 같은 열쇠로 잠긴 면접 자문을 연다 (열쇠가 없으면 내려받지도 않는다)
async function interviewsView() {
  const privateKey = store.get('cxto.postsKey', '');
  if (!privateKey) return renderInterviews({ config: state.config, hasKey: false });
  const files = state.index?.interviewFiles ?? [];
  const raw = await Promise.all(files.map((f) => getJson(`${DATA}/interview/${encodeURIComponent(f)}`)));
  const { opened, wrongKey } = await openSealedFiles(raw, privateKey);
  return renderInterviews({ config: state.config, hasKey: true, error: wrongKey, cards: opened, itemsById: byId(await items()), today: seoulDate(new Date()) });
}

function copyText(btn, text) {
  const label = btn.textContent;
  const done = () => { btn.textContent = DETAIL.xCopied; setTimeout(() => { btn.textContent = label; }, 2000); };
  const fallback = () => { state.copyText = text; showCopyFallback(); document.getElementById('copy-out')?.scrollIntoView({ block: 'center' }); };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, fallback);
  else fallback();
}

function copyReport(btn) {
  if (!state.copyText) return;
  const done = () => {
    btn.textContent = DETAIL.copied;
    setTimeout(() => { btn.textContent = DETAIL.copyButton; }, 2000);
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(state.copyText).then(done, showCopyFallback);
  else showCopyFallback();
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#tour-close')) { closeTour(); return; }
  const cardSave = e.target.closest('#card-save');
  if (cardSave) { onCardSave(cardSave); return; }
  const next = e.target.closest('#tour-next');
  if (next) {
    const step = Number(next.dataset.step) + 1;
    if (step >= 4) closeTour(); else { state.tourStep = step; showTour(step); }
    return;
  }
  if (e.target.closest('#tour-replay')) { state.tourStep = 0; showTour(0); return; }
  const upd = e.target.closest('#check-update');
  if (upd) { onCheckUpdate(upd); return; }
  if (e.target.closest('#whats-new')) { openChanged(); return; }
  const go = e.target.closest('#update-go');
  if (go) { restart(go); return; }
  if (e.target.closest('#update-later, #update-ok')) { putOffUpdate(); return; }
  // LinkedIn: 첫 번째 누름은 복사만(이 화면에 머물러 실패도 보인다), 두 번째 누름에 LinkedIn이 열린다
  const liOpen = e.target.closest('.li-open');
  const liMode = liOpen && liOpenMode({
    canShare: typeof navigator.share === 'function',
    coarse: window.matchMedia?.('(pointer: coarse)').matches ?? false,
    copied: Boolean(liOpen.dataset.copied),
  });
  if (liMode === 'share') {
    // 폰: 공유 창에서 LinkedIn 앱을 고른다. 앱이 글을 안 받을 때를 대비해 복사도 해 둔다
    e.preventDefault();
    const text = liOpen.dataset.liText;
    navigator.clipboard?.writeText?.(text).catch(() => {});
    liOpen.textContent = DETAIL.liShared;
    navigator.share({ text }).catch((err) => {
      if (err?.name === 'AbortError') return; // 공유 창을 그냥 닫음
      state.copyText = text; showCopyFallback(); document.getElementById('copy-out')?.scrollIntoView({ block: 'center' });
    });
    return;
  }
  if (liMode === 'copy') {
    e.preventDefault();
    const text = liOpen.dataset.liText;
    liOpen.dataset.copied = '1';
    const done = () => { liOpen.textContent = DETAIL.liCopied; };
    const fallback = () => { state.copyText = text; showCopyFallback(); document.getElementById('copy-out')?.scrollIntoView({ block: 'center' }); done(); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
    return;
  }
  if (liOpen) return; // 복사한 뒤에는 링크 그대로 열기
  const xCopy = e.target.closest('[data-copy]');
  if (xCopy) { copyText(xCopy, xCopy.dataset.copy); return; }
  if (e.target.closest('#posts-key-save')) {
    const v = document.getElementById('posts-key')?.value.trim();
    if (v) { store.set('cxto.postsKey', v); route(); }
    return;
  }
  if (e.target.closest('#posts-key-clear')) { store.set('cxto.postsKey', ''); route(); return; }
  const copyBtn = e.target.closest('#copy-md');
  if (copyBtn) { copyReport(copyBtn); return; }
  const langBtn = e.target.closest('[data-lang-pick]');
  if (langBtn) {
    const next = langBtn.dataset.langPick;
    store.set('cxto.lang', next);
    applyLang(next);
    route();
    return;
  }
  const rolePick = e.target.closest('[data-role-pick]');
  if (rolePick) {
    store.set('cxto.role', rolePick.dataset.rolePick);
    document.querySelectorAll('[data-role-pick]').forEach((b) => b.setAttribute('aria-checked', String(b === rolePick)));
    return;
  }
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

// 홈의 언어 드롭다운
document.addEventListener('change', (e) => {
  if (e.target.id !== 'lang-select') return;
  store.set('cxto.lang', e.target.value);
  applyLang(e.target.value);
  route();
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'call-name') store.set('cxto.name', e.target.value);
  if (e.target.closest('#card-title, .card-line')) redrawCard();
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (document.getElementById('update')) putOffUpdate();
  else if (document.getElementById('tour')) closeTour();
});

// 화면 언어를 바꾼다: 글자·이름·제목을 바꾸고, 받아 둔 글은 다시 받게 비운다
let langGen = 0; // 언어를 바꿀 때마다 늘린다: 바꾸기 전에 시작한 받기는 저장본에 넣지 않는다
function applyLang(lang) {
  setLang(lang);
  document.documentElement.lang = getLang();
  document.title = COPY.title;
  document.querySelector('meta[name="description"]')?.setAttribute('content', COPY.tagline);
  document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', COPY.title);
  langGen += 1;
  state.config = localizeConfig(state.koConfig, getLang());
  setLinkedinEnabled(state.koConfig.linkedin?.enabled !== false);
  setXPostsEnabled(state.koConfig.xPosts?.enabled !== false);
  state.index = localizeIndex(state.rawIndex, getLang());
  state.items = null;
  state.reports = new Map();
}

async function start() {
  applyTheme();
  [state.koConfig, state.about] = await Promise.all([fetch('config/office.json').then((r) => r.json()), getJson('config/version.json')]);
  state.rawIndex = await loadIndex(DATA);
  state.indexAt = Date.now();
  // ?lang=en 링크로 들어오면 그 선택을 저장해 다른 화면으로 가도 유지한다
  const param = langParam(location.search);
  if (param) {
    store.set('cxto.lang', param);
    // 저장했으니 주소에서는 지운다 (새로고침 때 사용자의 새 선택을 덮어쓰지 않게)
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  applyLang(pickLang({ param, saved: store.get('cxto.lang', null), navLang: navigator.language }));
  if (!store.get('cxto.tourDone', false)) state.tourStep = 0;
  window.addEventListener('hashchange', () => route());
  greetVersion();
  await route();
  keepOfflineCopies();
}

// 최근 30일치를 휴대폰에 저장해 둔다 (설정 화면의 약속). 저장 장치가 남기는 목록 가운데 아직 없는 파일과,
// 하루에 여러 번 바뀔 수 있는 오늘 파일만 받는다. 받은 파일은 저장 장치(sw.js)가 저장한다.
async function keepOfflineCopies() {
  const index = state.rawIndex;
  if (!index || !globalThis.caches || !navigator.serviceWorker?.controller) return;
  try {
    const have = new Set((await (await caches.open('cxto-data')).keys()).map((r) => r.url));
    const today = seoulDate(new Date());
    const files = dataKeepList(index).map((p) => new URL(`${DATA}/${p.slice('data/'.length)}`, location.href).href);
    await Promise.all(files.filter((u) => !have.has(u) || u.includes(today)).map((u) => fetch(u, { cache: 'no-store' }).catch(() => null)));
  } catch { /* 실패해도 다음에 앱을 열 때 채워짐 */ }
}

function registerOffline() {
  if (!('serviceWorker' in navigator)) return;
  // 새 저장 장치가 화면을 맡으면(다시 시작하기를 눌렀을 때) 한 번만 새로고침한다
  let reloaded = false;
  let first = !navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // 첫 방문에는 저장 장치가 페이지를 맡기 전에 데이터를 받아 와서 저장본이 비어 있다
    if (first) { first = false; keepOfflineCopies(); return; }
    if (reloaded) return;
    reloaded = true;
    location.reload();
  });
  navigator.serviceWorker.register('sw.js').then((reg) => { if (reg) watchVersions(reg); }).catch(() => { /* 오프라인 없이도 동작 */ });
}

// 새 화면 파일을 다 받아 두었는지 지켜본다
function watchVersions(reg) {
  const ready = (worker) => { if (worker?.state === 'installed' && navigator.serviceWorker.controller) onNewVersion(worker); };
  const follow = (worker) => worker?.addEventListener('statechange', () => ready(worker));
  ready(reg.waiting);
  follow(reg.installing);
  reg.addEventListener('updatefound', () => follow(reg.installing));
}

registerOffline();
start();
