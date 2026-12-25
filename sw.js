// CX 트렌드 오피스 오프라인 저장 장치. 이 파일은 tools/sw_list.py 가 만든다 (직접 고치지 말 것: sw.js.template 을 고친 뒤 다시 실행).
const CACHE = 'cxto-2438a9ea';
const DATA_CACHE = 'cxto-data';
const PRECACHE = [
 "./",
 "app/card-draw.js",
 "app/copy.js",
 "app/main.js",
 "app/markdown.js",
 "app/params.js",
 "app/pm-art.js",
 "app/store.js",
 "app/style.css",
 "app/views.js",
 "assets/icons/icon-192.png",
 "assets/icons/icon-512.png",
 "assets/icons/maskable-192.png",
 "assets/icons/maskable-512.png",
 "assets/logo/logo.svg",
 "assets/pm/alert.jpg",
 "assets/pm/brief.jpg",
 "assets/pm/face.jpg",
 "assets/pm/ideas.jpg",
 "assets/pm/waiting.jpg",
 "assets/pm/weekly.jpg",
 "assets/team/ai.jpg",
 "assets/team/global.jpg",
 "assets/team/guojia.jpg",
 "assets/team/jiaxu.jpg",
 "assets/team/korea.jpg",
 "assets/team/ops.jpg",
 "assets/team/people.jpg",
 "assets/team/xunyu.jpg",
 "config/office.json",
 "config/version.json",
 "index.html",
 "lib/advice.js",
 "lib/cache.js",
 "lib/card.js",
 "lib/config-lang.js",
 "lib/dates.js",
 "lib/feed.js",
 "lib/i18n.js",
 "lib/lang.js",
 "lib/linkedin.js",
 "lib/periods.js",
 "lib/pm.js",
 "lib/posts.js",
 "lib/prefs.js",
 "lib/schedule.js",
 "lib/schema.js",
 "lib/seal.js",
 "lib/status.js",
 "lib/text.js",
 "lib/theme.js",
 "lib/update.js",
 "lib/windows.js",
 "manifest.webmanifest"
];
const NETWORK_TIMEOUT_MS = 4000; // 인터넷이 아주 느리면 이 시간 뒤 저장본을 먼저 보여 줌

// ---- lib/cache.js (자동으로 복사됨) ----
// 오프라인 저장본 정리: 데이터가 있는 최근 30개 날짜만 남긴다 (오늘부터 센 30일이 아님).
const KEEP_DATES = 30;

function dataKeepList(index) {
  const keep = ['data/index.json'];
  if (!index) return keep;
  const itemDates = (index.itemFiles ?? []).map((f) => f.replace(/\.json$/, ''));
  const reportDates = (index.reports ?? []).map((r) => r.date);
  const dates = [...new Set([...itemDates, ...reportDates])].sort().reverse().slice(0, KEEP_DATES);
  const recent = new Set(dates);
  for (const d of itemDates) if (recent.has(d)) keep.push(`data/items/${d}.json`);
  const keepItems = new Set(itemDates.filter((d) => recent.has(d)));
  for (const r of index.reports ?? []) {
    // 월간·분기 보고(와 그 근거 소식 파일), 지난 기록(돌아보기)은 날짜와 상관없이 항상 남긴다
    const periodic = r.type === 'monthly' || r.type === 'quarterly' || r.type === 'review';
    if (periodic || recent.has(r.date)) keep.push(`data/reports/${r.id}.json`);
    if (periodic) for (const d of r.itemDates ?? []) if (itemDates.includes(d)) keepItems.add(d);
  }
  const archive = [...(index.archiveFiles ?? []).map((f) => `data/archive/items/${f}`), ...(index.postFiles ?? []).map((f) => `data/posts/${f}`), ...(index.linkedinFiles ?? []).map((f) => `data/linkedin/${f}`),
    // 잠긴 면접 자문은 주인만 열 수 있어 모든 방문자 휴대폰에 미리 받아 두지 않는다
    ...(index.adviceFiles ?? []).map((f) => `data/advice/${f}`)];
  const list = [keep[0], ...[...keepItems].map((d) => `data/items/${d}.json`), ...keep.slice(1).filter((p) => !p.startsWith('data/items/')), ...archive];
  // 남기는 원본의 영어 덧씌우기도 함께 (data/en/<같은 경로>)
  const en = new Set(index.en ?? []);
  return [...list, ...list.map((p) => p.slice('data/'.length)).filter((p) => en.has(p)).map((p) => `data/en/${p}`)];
}

// 저장본에서 지울 것인지: 사이트의 data/ 아래 파일이면서 남길 목록에 없을 때만 (화면 파일·확인용 데이터는 건드리지 않음)
function shouldPrune(url, keep) {
  const path = new URL(url, 'https://x/').pathname;
  if (path.includes('/tests/')) return false;
  const at = path.lastIndexOf('/data/');
  if (at < 0) return false;
  return !keep.has(path.slice(at + 1));
}

// 화면 파일 저장본 이름 (데이터 저장본 cxto-data 는 제외)
function precacheKey(keys) {
  return keys.find((k) => k.startsWith('cxto-') && k !== 'cxto-data') ?? null;
}
// ---- 끝 ----

self.addEventListener('install', (event) => {
  // cache: 'reload' — 브라우저의 짧은 저장본(최대 10분)을 건너뛰고 새 파일만 받는다 (옛 파일과 섞이지 않게)
  event.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' }))))
    .then(canAsk)
    .then((ask) => (ask ? null : self.skipWaiting())));
});

// 지금 쓰는 화면에 새 버전 창이 있으면(v1.1부터) 사용자가 "다시 시작하기"를 누를 때까지 기다린다.
// 창이 없던 옛 화면이나 첫 방문이면 바로 맡는다.
async function canAsk() {
  for (const k of await caches.keys()) {
    if (k.startsWith('cxto-') && k !== CACHE && k !== DATA_CACHE && await (await caches.open(k)).match('config/version.json')) return true;
  }
  return false;
}

// 내가 들고 온 새 화면의 판 번호와 바뀐 점
async function about() {
  try { return { id: CACHE, ...await (await (await caches.open(CACHE)).match('config/version.json')).json() }; } catch { return { id: CACHE }; }
}

self.addEventListener('message', (event) => {
  if (event.data?.type === 'restart') self.skipWaiting();
  if (event.data?.type === 'about') event.waitUntil(about().then((a) => event.ports[0]?.postMessage(a)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('cxto-') && k !== CACHE && k !== DATA_CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function pruneData(indexResponse) {
  try {
    const index = await indexResponse.json();
    const keep = new Set(dataKeepList(index));
    const cache = await caches.open(DATA_CACHE);
    for (const req of await cache.keys()) if (shouldPrune(req.url, keep)) await cache.delete(req);
  } catch { /* 정리 실패는 무시 */ }
}

async function networkFirst(request) {
  const cache = await caches.open(DATA_CACHE);
  const network = fetch(request, { cache: 'no-store' }).then(async (res) => {
    if (res.ok) {
      await cache.put(request, res.clone());
      if (new URL(request.url).href === new URL('data/index.json', self.registration.scope).href) pruneData(res.clone());
    }
    return res;
  });
  // 모든 저장본에서 찾는다
  const stored = () => caches.match(request, { ignoreSearch: true });
  const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_TIMEOUT_MS, 'timeout'));
  try {
    const first = await Promise.race([network, timeout]);
    if (first !== 'timeout') return first;
    const hit = await stored();
    return hit || await network; // 저장본이 없으면 인터넷을 계속 기다림
  } catch (err) {
    const hit = await stored();
    if (hit) return hit;
    throw err;
  }
}

// 화면 파일은 내 저장본에서만 찾는다: 기다리는 새 화면이나, 예전에 데이터 저장본에 남긴 설정 파일과 섞이지 않게
async function cacheFirst(request) {
  const hit = await (await caches.open(CACHE)).match(request, { ignoreSearch: true });
  return hit || fetch(request);
}

// 앱 화면은 사이트 첫 주소와 index.html 뿐 (다른 파일 주소를 직접 열면 그 파일을 보여 줌)
function isAppPage(url) {
  const scope = new URL(self.registration.scope);
  return url.pathname === scope.pathname || url.pathname === `${scope.pathname}index.html`;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 글꼴 CDN 등은 건드리지 않음
  // 데이터(JSON)는 항상 인터넷 먼저: 새 보고서가 저장본에 가려지지 않게. 설정 파일(config/)은 화면 파일이라 아래에서 저장본을 쓴다
  if (url.pathname.includes('/data/') || (url.pathname.endsWith('.json') && !url.pathname.includes('/config/'))) { event.respondWith(networkFirst(req)); return; }
  if (req.mode === 'navigate' && isAppPage(url)) { event.respondWith(cacheFirst(new Request('./index.html'))); return; }
  event.respondWith(cacheFirst(req));
});
