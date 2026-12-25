// 오프라인 장치(sw.js)를 가짜 브라우저에서 실제로 돌려 본다: 새 화면이 기다리는지, 저장본끼리 섞이지 않는지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const MINE = code.match(/const CACHE = '(cxto-[0-9a-f]{8})'/)[1];
const SCOPE = 'https://office.example/CX/';
const at = (p) => new URL(p, SCOPE).href;
const reply = (body) => new Response(JSON.stringify(body));

// stored: 이 휴대폰에 이미 있는 저장본들, 만든 순서대로 { 저장본 이름: { 파일: 내용 } }
function phone(stored = {}, network = () => { throw new TypeError('offline'); }) {
  const boxes = new Map(Object.entries(stored).map(([name, files]) => [name, new Map(Object.entries(files).map(([p, v]) => [at(p), v]))]));
  const listeners = {}; const asked = []; const told = []; let took = 0;
  const find = (files, req) => { const hit = files.get(at(req.url ?? req).split('?')[0]); return hit === undefined ? undefined : reply(hit); };
  const open = (name) => {
    if (!boxes.has(name)) boxes.set(name, new Map());
    const files = boxes.get(name);
    return {
      async addAll(reqs) { for (const r of reqs) files.set(r.url, { ver: 'v9.9', note: ['새것'] }); },
      async match(req) { return find(files, req); },
      async put(req, res) { files.set(req.url, await res.json()); },
      async keys() { return [...files.keys()].map((url) => ({ url })); },
      async delete(req) { return files.delete(req.url); },
    };
  };
  const sandbox = {
    URL, Response, Promise, Set, Map, JSON,
    setTimeout: (fn, ms, ...a) => setTimeout(fn, ms / 100, ...a), // 기다리는 시간을 100배 빠르게 (4초 → 40ms)
    Request: class { constructor(u) { this.url = at(u); this.method = 'GET'; } },
    fetch: async (req) => { const url = req.url ?? req; asked.push(url.replace(SCOPE, '')); return network(url); },
    caches: {
      async open(name) { return open(name); },
      async keys() { return [...boxes.keys()]; },
      async delete(name) { return boxes.delete(name); },
      // 진짜 브라우저처럼 먼저 만든 저장본부터 찾는다
      async match(req) { for (const files of boxes.values()) { const hit = find(files, req); if (hit) return hit; } return undefined; },
    },
    self: {
      addEventListener: (type, fn) => { listeners[type] = fn; }, skipWaiting() { took += 1; }, clients: { async claim() {} },
      registration: { scope: SCOPE }, location: { origin: new URL(SCOPE).origin },
    },
  };
  vm.runInNewContext(code, sandbox);
  return {
    asked, told, took: () => took, port: { postMessage: (m) => told.push(m) },
    async fire(type, event = {}) { const extra = []; listeners[type]({ ...event, waitUntil: (p) => extra.push(p) }); await Promise.all(extra); },
    async ask(path) { let answer; listeners.fetch({ request: new Request(at(path)), respondWith: (p) => { answer = p; } }); return (await answer).json(); },
  };
}

test('업데이트 창이 있는 화면을 쓰는 중이면, 다시 시작하기를 누를 때까지 새 화면이 기다린다', async () => {
  const p = phone({ 'cxto-data': {}, 'cxto-11111111': { 'config/version.json': { ver: 'v1.1' } }, 'aito-1a2b3c4d': {} });
  await p.fire('install');
  assert.equal(p.took(), 0);
  await p.fire('message', { data: { type: 'restart' }, ports: [] });
  assert.equal(p.took(), 1);
});

test('업데이트 창이 없던 옛 화면이나 첫 방문이면 예전처럼 바로 바뀐다 (AI 오피스의 저장본은 보지 않는다)', async () => {
  for (const stored of [{ 'cxto-data': { 'config/office.json': {} }, 'cxto-18a3be8f': { 'index.html': {} } }, {}, { 'aito-1a2b3c4d': { 'config/version.json': { ver: 'v9' } } }]) {
    const p = phone(stored);
    await p.fire('install');
    assert.equal(p.took(), 1, JSON.stringify(stored));
  }
});

test('새 화면이 들고 온 판 번호와 바뀐 점을 알려 준다', async () => {
  const p = phone({ 'cxto-11111111': { 'config/version.json': { ver: 'v1.1', note: ['옛것'] } } });
  await p.fire('install');
  await p.fire('message', { data: { type: 'about' }, ports: [p.port] });
  assert.equal(p.told.length, 1);
  assert.equal(p.told[0].ver, 'v9.9');
  assert.deepEqual([...p.told[0].note], ['새것']);
  assert.equal(p.told[0].id, MINE);
  await p.fire('message', { data: null, ports: [] });
  assert.equal(p.took(), 0, '모르는 메시지에는 아무것도 하지 않는다');
});

test('설정 파일은 지금 화면과 짝이 맞는 것을 쓴다: 예전에 데이터 저장본에 남긴 것이나 기다리는 새 화면의 것과 섞이지 않는다', async () => {
  const p = phone({
    'cxto-data': { 'config/office.json': { v: '예전' }, 'config/version.json': { v: '예전' } }, // v1.1 전에는 설정 파일도 데이터 저장본에 남겼다
    [MINE]: { 'config/office.json': { v: '지금' }, 'config/version.json': { v: '지금' } },
    'cxto-99999999': { 'config/office.json': { v: '새것' }, 'config/version.json': { v: '새것' } },
  }, () => reply({ v: '인터넷' }));
  assert.equal((await p.ask('config/office.json')).v, '지금');
  assert.equal((await p.ask('config/version.json')).v, '지금');
  assert.deepEqual(p.asked, [], '느린 인터넷을 기다리지 않는다');
});

test('보고서와 소식은 여전히 인터넷 먼저, 끊겼으면 저장본', async () => {
  const stored = { 'cxto-data': { 'data/index.json': { v: '예전' } }, [MINE]: {} };
  assert.equal((await phone(stored, () => reply({ v: '새것' })).ask('data/index.json')).v, '새것');
  assert.equal((await phone(stored).ask('data/index.json')).v, '예전');
});
