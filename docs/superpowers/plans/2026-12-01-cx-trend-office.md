# CX 트렌드 봇 오피스 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 봇들이 매일 CS/CX 트렌드를 조사해 쌓고 월·수·금·토에 보고서를 내며, 누구나 휴대폰으로 읽는 스토리형 피드 웹 오피스를 만든다.

**Architecture:** 화면은 빌드 없는 정적 사이트(HTML + ES 모듈)로 GitHub Pages에 올리고, `data/`의 JSON 파일을 읽어 그린다. 봇은 Claude 예약 작업 3개이며, 저장소의 지시문(`bots/*.md`)을 따라 조사 → JSON 작성 → `tools/validate.mjs` 통과 → `tools/build-index.mjs` → main에 바로 올린다. 판단이 필요 없는 규칙(형식, 중복, 기간 계산, 오래됨 판정)은 모두 `lib/`의 순수 함수로 두고 테스트한다.

**Tech Stack:** HTML/CSS, 바닐라 JS(ES 모듈), Node 22 내장 테스트(`node --test`), Playwright(파이썬, 화면 확인용), Claude 예약 작업, GitHub Pages

**Spec:** `docs/superpowers/specs/2026-12-01-cx-trend-office-design.md`

## Global Constraints

- 화면과 보고서는 한국어만. 원문 출처는 영어여도 된다.
- 시간은 모두 서울 시간(`Asia/Seoul`). 날짜 문자열은 서울 기준 `YYYY-MM-DD`.
- 빌드 과정·npm 의존성 없음. 화면은 `index.html`을 그대로 연다.
- 원문 발행일이 수집일보다 30일 넘게 오래된 소식은 넣지 않는다.
- 같은 링크(`url`)는 전체 데이터에서 한 번만.
- 요약은 2~3문장, 봇의 말. 원문 문장 복사 금지.
- 브리핑: 소식 3~7개(쌓인 게 3개 미만이면 있는 만큼), 만들어 볼 것 1~2개. 주간: 흐름 3개 안팎, 만들어 볼 것 2~3개, 산업별 한 줄 요약, 이전에 낸 아이디어 제목 반복 금지.
- 산업: 이커머스·패션 / 여행·OTA / 금융·핀테크 / 통신 / 게임 / IT·SaaS(기술 지원) / 공공·의료 / 공통.
- 봇 주제·산업 목록은 `config/office.json` 한 곳에만 둔다.
- "CX 2회차에 넣을 것" 같은 개인 프로젝트 칸은 어디에도 없다.
- 봇(예약 작업)은 `data/` 파일만 main에 바로 올린다. 그 밖의 파일 변경은 사용자 승인("커밋"/"푸시", 선택형 질문 창)으로만 한다. 봇은 이 저장소 밖을 건드리지 않는다.
- 수집 오래됨 경고 기준: 마지막 수집에서 **26시간** 초과 (설계의 "24시간"에 예약 실행 지연 여유 2시간을 더한 계획 단계 판단. 사용자 확인 대상).

## Review Focus

1. **쌓인 소식이 적거나 없는 기간** (수집 실패 뒤 보고, 첫 보고): 보고서가 실패하지 않고 있는 만큼으로 쓰이며, 소식 0개면 "새 소식이 거의 없었어요" 브리핑이 나온다 → Task 3 `briefingWindow`·`validateReport` 테스트, Task 7 지시문.
2. **데이터가 하나도 없는 첫 방문 / `data/index.json` 없음·깨짐**: 화면이 빈 화면이나 오류 대신 "아직 첫 보고서가 없어요" 안내를 보인다 → Task 5 `renderHome` 빈 상태 테스트, `loadIndex` 실패 테스트.
3. **예약 실행이 몇 분 늦을 때**: 오래됨 경고가 잘못 뜨지 않는다 → Task 4 `isStale` 경계 테스트.
4. **같은 날 수집이 두 번 돌 때 / 같은 소식이 다른 주소로 다시 올 때**: 두 번째 실행이 같은 링크를 다시 쌓지 않는다(검증기가 막음). 주소가 다른 같은 사건은 봇 지시문의 "이미 쌓인 제목 목록" 대조로 거른다 → Task 2 중복 테스트, Task 3 `collectContext` 테스트, Task 7 재실행 확인.
5. **봇이 낸 JSON에 위험한 글자(HTML)나 `javascript:` 링크가 섞일 때**: 화면이 그대로 실행하지 않는다 → Task 2 `https`만 허용 테스트, Task 5 `escapeHtml` 테스트.

---

## 파일 구조

| 파일 | 맡는 일 |
|---|---|
| `config/office.json` | 봇 5명(id, 이름, 아이콘, 주제), 산업 8개(id, 이름) |
| `lib/dates.js` | 서울 날짜 계산 |
| `lib/schema.js` | 소식·보고서 형식 검사 |
| `lib/windows.js` | 보고 기간 계산, 봇에게 줄 맥락(이미 쌓인 것, 지난 아이디어) |
| `lib/status.js` | 오래됨 판정, 봇 새 소식 표시 |
| `lib/feed.js` | 산업별 거르기, 정렬, 아이디어 모으기 |
| `tools/validate.mjs` | 모든 데이터 검사, 실패 시 종료 코드 1 |
| `tools/context.mjs` | 봇 실행 전 맥락 출력 (`collect`/`briefing`/`weekly`) |
| `tools/build-index.mjs` | `data/index.json` 재생성 |
| `data/items/YYYY-MM-DD.json` | 그날 수집분 |
| `data/reports/YYYY-MM-DD-briefing.json`, `-weekly.json` | 보고서 |
| `data/index.json` | 화면이 처음 읽는 목차 (도구가 만듦, 손으로 고치지 않음) |
| `index.html`, `app/style.css` | 화면 틀, 스타일 |
| `app/main.js` | 데이터 불러오기, 주소(#) 따라 화면 고르기 |
| `app/views.js` | 화면별 HTML 문자열을 만드는 순수 함수 |
| `app/copy.js` | 화면 문구 |
| `bots/collect.md`, `bots/briefing.md`, `bots/weekly.md` | 예약 작업 지시문 원본 |
| `tests/*.test.js`, `tests/fixtures/data/` | 테스트와 예시 데이터 |
| `README.md`, `LOG.md` | 소개·운영 안내, 변경 기록 |

## 데이터 형식 (모든 Task가 따름)

```jsonc
// data/items/2026-12-02.json
{ "collectedAt": "2026-12-02T06:51:10+09:00",
  "items": [{ "id": "2026-12-02-ai-01", "title": "…", "summary": "…",
    "source": "Gartner", "url": "https://…", "published": "2026-11-30",
    "bot": "ai", "industries": ["ecommerce"], "collected": "2026-12-02" }] }

// data/reports/2026-12-02-briefing.json  (type: "briefing" | "weekly")
{ "id": "2026-12-02-briefing", "type": "briefing", "date": "2026-12-02",
  "createdAt": "…+09:00", "headline": "가장 중요한 흐름 한 줄",
  "itemIds": ["…"],
  "trends": [{ "title": "…", "body": "…", "itemIds": ["…"] }],   // weekly만, briefing은 []
  "ideas": [{ "title": "…", "description": "…", "itemIds": ["…"] }],
  "industrySummary": { "ecommerce": "…" } }                       // weekly만, briefing은 {}

// data/index.json
{ "generatedAt": "…", "lastCollectedAt": "…|null",
  "itemFiles": ["2026-12-02.json", …],            // 최신 먼저
  "reports": [{ "id", "type", "date", "headline", "itemCount", "ideaCount", "industries": [] }],
  "bots": { "ai": { "lastRun": "…|null", "newCount": 3 }, …, "editor": { "lastRun": "…|null", "newCount": 1 } } }
```

`bots.editor.newCount` = 가장 최근 보고서 1건이면 1. `reports[].industries` = 그 보고서 소식들의 산업 합집합.

---

### Task 1: 저장소 준비와 "묻지 않고 올리기" 시험 (가장 먼저)

**Files:**
- Create: `README.md`, `LOG.md`, `package.json`, `.gitignore`(`.superpowers/`)
- Add: `docs/superpowers/specs/2026-12-01-cx-trend-office-design.md`, `docs/superpowers/plans/2026-12-01-cx-trend-office.md`

**Interfaces:**
- Produces: main 브랜치가 있는 저장소 `Marcus30712/CX-Trend-Office`, `package.json`의 `"type": "module"`, `"scripts": { "test": "node --test tests/" }`

- [ ] **Step 1:** `add_repo`(owner `Marcus30712`, repo `CX-Trend-Office`, access `push`)로 연결하고, 안내된 경로에 clone한다.
- [ ] **Step 2:** 위 파일을 만든다. README는 한 문단 소개 + "봇 데이터는 `data/`에만 자동으로 올라감" + 사용자 할 일(Pages 켜기, 예약 작업 자동 승인) 자리만.
- [ ] **Step 3:** 선택형 질문 창으로 첫 커밋·푸시 승인을 받는다 (빈 저장소라 PR 없이 main에 첫 커밋이 됨을 설명). 승인 후 커밋·푸시.
- [ ] **Step 4: 시험용 예약 작업.** `create_trigger`로 `run_once_at` = 지금부터 3분 뒤, 이름 "CX 오피스 – 올리기 시험", 지시문: "저장소 Marcus30712/CX-Trend-Office를 clone하고 `data/probe.json`에 `{"probe": "<현재 서울 시각 ISO>"}`를 써서 main에 커밋(`data: probe`)·푸시하라. 실패하면 오류 전문을 그대로 남겨라." 결과의 `permission_mode`를 기록한다.
- [ ] **Step 5: 확인.** 5분 뒤 `git pull` 후 `data/probe.json`이 있고 커밋 작성 시각이 시험 작업 실행 시각과 맞는지 본다.
  Expected: 파일 있음. **없으면 여기서 멈추고** 사용자에게 상황(자동 승인 설정, 저장소 접근 오류)을 알리고 설계 6.2대로 다른 방법을 다시 정한다.

### Task 2: 설정 파일과 데이터 형식 검사기

**Files:**
- Create: `config/office.json`, `lib/dates.js`, `lib/schema.js`, `tools/validate.mjs`
- Test: `tests/schema.test.js`, `tests/validate.test.js`, `tests/fixtures/data/…`(예시 소식 파일 2개, 브리핑 1개, 주간 1개)

**Interfaces:**
- Produces:
  - `config/office.json`: `{ bots: [{id, name, icon, topics:string}], industries: [{id, name}] }`. 봇 id `ai`·`ops`·`people`·`korea`·`editor`, 이름 "AI·자동화"·"운영·WFM"·"사람·코칭"·"한국 시장"·"편집장". 산업 id `ecommerce`·`travel`·`finance`·`telecom`·`gaming`·`saas`·`public`·`common`, 이름은 Global Constraints 그대로.
  - `lib/dates.js`: `seoulDate(date: Date): string`, `daysBetween(a: string, b: string): number`, `addDays(d: string, n: number): string`
  - `lib/schema.js`: `validateItem(item, config): string[]`, `validateReport(report, itemsById: Map, opts:{windowCount:number, pastIdeaTitles:string[]}): string[]`, `findDuplicateUrls(items): string[]`
  - `tools/validate.mjs [dataDir=data]`: 모든 파일 검사, 오류를 한국어 한 줄씩 출력, 오류 있으면 종료 코드 1, 없으면 "검사 통과: 소식 n건, 보고서 n건"

- [ ] **Step 1: 실패하는 테스트 작성** (`tests/schema.test.js`)
  - `validateItem`: 올바른 예시 → `[]`; `url`이 `http://`·`javascript:` → 오류 1개 이상; `bot`이 `editor` 또는 config에 없는 값 → 오류; `industries`가 빈 배열이거나 config에 없는 id → 오류; `published`가 `collected`보다 31일 전 → 오류, 30일 전 → 통과; `published`가 `collected`보다 뒤 → 오류; `summary` 비었거나 400자 초과 → 오류; 필수 필드 하나라도 없으면 → 오류.
  - `findDuplicateUrls`: 같은 url 두 건 → `[url]`, 끝의 `/` 차이만 있는 두 url도 같은 것으로 봄.
  - `validateReport`(briefing): `windowCount: 10`에 itemIds 2개 → 오류, 3·7개 → 통과, 8개 → 오류; `windowCount: 2`에 2개 → 통과; `windowCount: 0`에 0개 → 통과; 없는 item id → 오류; ideas 0개 또는 3개 → 오류.
  - `validateReport`(weekly): ideas 1개·4개 → 오류; trends 0개 → 오류; idea 제목이 `pastIdeaTitles`에 있음(앞뒤 공백·대소문자 무시) → 오류; `industrySummary`에 config에 없는 키 → 오류.
- [ ] **Step 2:** `npm test` → 위 테스트 FAIL (모듈 없음).
- [ ] **Step 3:** `config/office.json`, `lib/dates.js`, `lib/schema.js` 구현. 날짜 계산은 `Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Seoul'})`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: 실패하는 테스트** (`tests/validate.test.js`): 예시 데이터 폴더로 `node tools/validate.mjs tests/fixtures/data` → 종료 코드 0, 출력에 "검사 통과". 같은 url을 넣은 임시 복사본 → 종료 코드 1, 출력에 해당 url.
- [ ] **Step 6:** `tools/validate.mjs` 구현. 이 단계에서는 보고서에 `windowCount: itemIds.length`, `pastIdeaTitles: []`를 넘긴다 (실제 기간 계산은 Task 3 Step 5에서 연결).
- [ ] **Step 7:** `npm test` → 전체 PASS.

### Task 3: 보고 기간 계산, 봇 맥락 도구, 목차 만들기

**Files:**
- Create: `lib/windows.js`, `tools/context.mjs`, `tools/build-index.mjs`
- Modify: `tools/validate.mjs` (보고서 검사에 기간 연결)
- Test: `tests/windows.test.js`, `tests/build-index.test.js`

**Interfaces:**
- Consumes: `lib/dates.js`, `lib/schema.js` (Task 2)
- Produces:
  - `briefingWindow(date: string, reports): {from: string|null, to: string}` — `to = date`, `from` = 이 날짜 이전 가장 최근 **브리핑** 날짜(그날 제외). 이전 브리핑이 없으면 `addDays(date, -3)`. 기간 = `from < collected ≤ to`.
  - `weeklyWindow(date, reports)` — 같은 규칙, 이전 **주간** 기준, 없으면 `addDays(date, -7)`.
  - `itemsInWindow(items, window): item[]`
  - `collectContext(items, today): {knownUrls: string[], knownTitles: string[]}` — 수집일이 최근 30일인 소식.
  - `pastIdeaTitles(reports, beforeDate): string[]`
  - `buildIndex(itemFiles: {name, collectedAt, items}[], reports, config, now): object` — 위 "데이터 형식"의 index.
  - `node tools/context.mjs collect|briefing|weekly [--date YYYY-MM-DD]` → 봇이 읽을 JSON 출력 (briefing/weekly: `{window, items, pastIdeaTitles}`)
  - `node tools/build-index.mjs [dataDir]` → `data/index.json` 덮어씀

- [ ] **Step 1: 실패하는 테스트** (`tests/windows.test.js`)
  - 브리핑이 `2026-12-04`(금)에 있으면 `briefingWindow('2026-12-07')` → `{from:'2026-12-04', to:'2026-12-07'}` (주간 보고서 `2026-12-05`는 무시).
  - 이전 브리핑 없음: `briefingWindow('2026-12-02')` → `from:'2026-11-29'`.
  - 같은 날짜 브리핑이 이미 있어도 `from`은 그 이전 브리핑 (재실행 시 같은 기간).
  - `weeklyWindow('2026-12-12')`, 이전 주간 `2026-12-05` → `from:'2026-12-05'`; 없으면 `'2026-12-05'`(7일 전).
  - `itemsInWindow`: `collected`가 `from`과 같은 소식은 제외, `to`와 같은 소식은 포함.
  - `collectContext`: 31일 전 수집 소식은 제외.
  - `pastIdeaTitles(reports, '2026-12-12')`: 그날 보고서의 아이디어는 제외, 이전 것은 포함.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** `lib/windows.js` 구현.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** `tools/validate.mjs`가 각 보고서마다 `windowCount = itemsInWindow(모든 소식, 해당 기간).length`, `pastIdeaTitles(reports, report.date)`를 넘기도록 연결. Task 2의 `validateReport` 기간 테스트가 도구 수준에서도 통과하는지 `tests/validate.test.js`에 브리핑 기간 위반 사례 1개 추가 → FAIL 확인 후 PASS.
- [ ] **Step 6: 실패하는 테스트** (`tests/build-index.test.js`): 예시 데이터로 `buildIndex` → `itemFiles` 최신 먼저; `reports` 최신 먼저, `itemCount`·`ideaCount`·`industries` 값 일치; `lastCollectedAt` = 가장 늦은 `collectedAt`; `bots.ai.newCount` = 가장 최근 소식 파일 안의 `bot:'ai'` 수, 그 파일에 없으면 0; 소식 파일이 하나도 없으면 `lastCollectedAt: null`, 모든 봇 `lastRun: null`.
- [ ] **Step 7:** `buildIndex`(`lib/windows.js`에 둠)와 `tools/build-index.mjs`, `tools/context.mjs` 구현 → `npm test` PASS. `node tools/context.mjs briefing --date 2026-12-07` (예시 데이터 폴더 지정 옵션 `--data tests/fixtures/data`)이 JSON을 출력하는지 직접 실행해 확인.

### Task 4: 오래됨 판정과 피드 거르기

**Files:**
- Create: `lib/status.js`, `lib/feed.js`
- Test: `tests/status.test.js`, `tests/feed.test.js`

**Interfaces:**
- Produces:
  - `isStale(lastCollectedAt: string|null, now: Date): boolean` — null이면 false(첫 수집 전에는 경고 대신 빈 상태 안내), 26시간 초과면 true.
  - `botHasNew(botStatus: {lastRun, newCount}, lastSeen: string|null): boolean` — `newCount > 0` 이고 (`lastSeen` 없음 또는 `lastRun > lastSeen`).
  - `filterReports(reports, industryId: string|'all'): report[]` — index의 `reports[].industries` 사용.
  - `itemsForIndustry(items, industryId): item[]` — 최신 수집 먼저, 같은 날은 `published` 최신 먼저.
  - `itemsForBot(items, botId, limit = 20)`
  - `allIdeas(reports): {idea, reportId, date}[]` — 최신 보고서 먼저.

- [ ] **Step 1: 실패하는 테스트**
  - `isStale`: 마지막 수집 25시간 59분 전 → false, 26시간 1분 전 → true, `null` → false.
  - `botHasNew`: `newCount 0` → false; `lastSeen` 없음 + `newCount 2` → true; `lastRun`이 `lastSeen`보다 이전 → false.
  - `filterReports(…, 'all')` → 전부; `'travel'` → travel이 든 보고서만; 해당 산업 보고서 없음 → `[]`.
  - `itemsForIndustry`: `common` 꼬리표 소식은 `'common'`에서만 나옴; 정렬 순서.
  - `allIdeas`: 주간 2개 + 브리핑 1개 → 3개, 날짜 최신 먼저.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** 구현.
- [ ] **Step 4:** `npm test` → PASS.

### Task 5: 화면 틀과 홈 (스토리형 피드)

**Files:**
- Create: `index.html`, `app/style.css`, `app/copy.js`, `app/views.js`, `app/main.js`
- Test: `tests/views.test.js`, `tests/screens.py` (Playwright 화면 확인)

**Interfaces:**
- Consumes: `lib/status.js`, `lib/feed.js`, `config/office.json`, `data/index.json` 형식
- Produces:
  - `escapeHtml(s: string): string`
  - `renderHome({config, index, lastSeen: {[botId]: string}, industry: string, now: Date}): string`
  - `renderNav(active: 'home'|'reports'|'drawers'|'ideas'): string`
  - `app/main.js`: `loadIndex(base): Promise<index|null>` (실패·없음이면 null), 주소 규칙 `#/`, `#/reports/:id`, `#/drawers`, `#/drawers/:industry`, `#/bots/:id`, `#/ideas`. 데이터 위치는 기본 `data/`, 주소에 `?data=경로`가 있으면 그 경로(확인용).
  - `localStorage` 키 `cxto.lastSeen` (읽기·쓰기 모두 try/catch, 실패해도 화면은 동작)

- [ ] **Step 1: 실패하는 테스트** (`tests/views.test.js`)
  - `escapeHtml('<img onerror=x>')`에 `<`가 남지 않음.
  - `renderHome`: 봇 5명 이름이 순서대로 나옴; `botHasNew`인 봇 동그라미에 `is-new` 클래스; 산업 칩 9개(전체 + 8)이고 고른 칩에 `aria-pressed="true"`; 보고서 피드 카드에 headline, "새 소식 n · 만들 것 n", 브리핑/주간 이름과 날짜; `isStale`이면 "최근 수집 없음 (마지막: M월 D일)" 문구가 있고, 아니면 없음.
  - 빈 상태: `index` null 또는 보고서 0건 → "아직 첫 보고서가 없어요. 봇들이 매일 아침 7시쯤 조사를 시작해요." 가 나오고 오류 없음.
  - 보고서 제목에 `<script>`가 있어도 결과에 그대로 나오지 않음.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** 구현. 생김새: 설계 5.6과 대화의 "A 스토리형 피드" 목업(밝은 배경, 봇 동그라미 + 이름, 가로 스크롤 칩, 줄로 나뉜 글 카드, 아래 고정 메뉴 4칸: 홈·보고서·산업 서랍·아이디어). 봇 아이콘은 `config`의 `icon`(이모지 한 글자)으로 시작. 기준 폭 390px, 글자 16px 이상. 문구는 모두 `app/copy.js`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** `tests/screens.py`: 로컬 서버(`python3 -m http.server`)로 `index.html?data=tests/fixtures/data`를 390×844로 열어 스크린샷 `tests/screens/home.png`; 콘솔 오류 0개 확인; 칩 하나 누르면 피드 카드 수가 바뀌는지 확인. `data`가 없는 경로로 열면 빈 상태 문구가 보이는지 확인.
  Run: `python3 tests/screens.py` → "OK" 와 스크린샷 파일. 스크린샷을 직접 열어 본다.

### Task 6: 보고서·산업 서랍·봇·아이디어 화면

**Files:**
- Modify: `app/views.js`, `app/main.js`, `app/copy.js`, `app/style.css`, `tests/screens.py`
- Test: `tests/views.test.js`

**Interfaces:**
- Consumes: Task 4 함수, Task 5 `escapeHtml`·`renderNav`·`loadIndex`
- Produces: `renderReport(report, itemsById, config)`, `renderDrawers(config, counts)`, `renderDrawer(industryId, items, config)`, `renderBot(bot, items, config)`, `renderIdeas(ideas)`, `loadItems(base, index): Promise<item[]>` (index의 `itemFiles` 전부)

- [ ] **Step 1: 실패하는 테스트**
  - `renderReport`(브리핑): headline, 소식마다 제목·요약·출처 이름·`<a href="https://…" target="_blank" rel="noopener">`·산업 이름, "만들어 볼 것" 칸. 소식 0개면 "이번에는 새 소식이 거의 없었어요".
  - `renderReport`(주간): 흐름 카드마다 근거 소식 링크, 아이디어 2~3개, 산업별 한 줄 요약에 산업 이름.
  - `renderReport`에 없는 id가 들어오면 "보고서를 찾을 수 없어요" + 홈 링크.
  - `renderDrawers`: 산업 8개와 쌓인 수. `renderDrawer`: 해당 소식 최신순, 0건이면 "아직 이 서랍은 비어 있어요".
  - `renderBot`: 봇 이름·주제, 최근 소식(최대 20). 편집장은 최근 보고서 목록.
  - `renderIdeas`: 아이디어 제목·설명·보고서 날짜 링크, 최신 먼저.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** 구현. 봇 화면을 열면 그 봇의 `lastSeen`을 지금으로 저장.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** `tests/screens.py`에 화면 4개 스크린샷과 "봇 화면에 다녀온 뒤 홈에서 그 봇의 `is-new`가 사라짐" 확인 추가 → `python3 tests/screens.py` OK. 스크린샷을 직접 연다.
- [ ] **Step 6: 체크포인트 승인.** Task 2~6을 작업 브랜치 `build-office`에 모아, 선택형 질문 창으로 "커밋"·"푸시" 승인을 받는다(푸시 = PR 열고 main에 합침). 함께 `data/probe.json` 삭제, LOG.md 1항목.

### Task 7: 봇 지시문과 한 번씩 직접 실행

**Files:**
- Create: `bots/collect.md`, `bots/briefing.md`, `bots/weekly.md`, `bots/common.md`(공통 규칙)
- Data: 실행 결과 `data/items/…`, `data/reports/…`, `data/index.json`

**Interfaces:**
- Consumes: `tools/context.mjs`, `tools/validate.mjs`, `tools/build-index.mjs`, 데이터 형식
- Produces: 예약 작업이 그대로 따를 지시문 3개

`bots/common.md`에 담을 규칙: 저장소 clone, 서울 날짜 확인(`node -e` 또는 `TZ=Asia/Seoul date`), 웹 검색으로 조사, 요약은 봇의 말 2~3문장, 출처 없는 내용 금지, `data/` 밖 수정 금지, 끝에 `node tools/validate.mjs` 통과 → `node tools/build-index.mjs` → `git add data && git commit -m "data: <종류> <날짜>"` → `git push origin main`(거절되면 `git pull --rebase` 후 한 번 다시). 검사 실패를 고칠 수 없으면 그 파일을 빼고 올린 뒤 실패 이유를 커밋 메시지에 적는다.

- [ ] **Step 1:** `bots/collect.md`: `node tools/context.mjs collect`의 `knownUrls`·`knownTitles`를 먼저 읽고, 봇 4명(`ai`·`ops`·`people`·`korea`) 주제별로 각 2~5건 찾기(`korea`는 한국어 출처 우선). 이미 있는 링크나 같은 사건은 넣지 않음. 오늘 파일이 이미 있으면 그 파일에 이어 붙임(`collectedAt` 갱신).
- [ ] **Step 2:** `bots/briefing.md`: `node tools/context.mjs briefing`의 소식만으로 브리핑 작성(형식은 Global Constraints). 같은 날 파일이 있으면 덮어씀.
- [ ] **Step 3:** `bots/weekly.md`: `node tools/context.mjs weekly`의 소식과 `pastIdeaTitles`로 주간 작성. 아이디어 대상은 "고객센터에서 일하는 사람들에게 쓸모 있는 작은 서비스·학습 콘텐츠·도구·게임".
- [ ] **Step 4: 직접 실행 – 수집.** 이 세션에서 `bots/collect.md`를 그대로 따라 한 번 실행(올리기 전 단계까지). `node tools/validate.mjs` → "검사 통과". 소식 몇 건의 링크를 열어 요약이 원문과 맞는지 직접 확인.
- [ ] **Step 5: 재실행 확인.** 수집을 바로 한 번 더 따라 하고 validate → 통과, 같은 url 없음.
- [ ] **Step 6: 직접 실행 – 브리핑·주간.** 각각 따라 하고 validate 통과, `python3 tests/screens.py`를 실제 `data/`로 돌려 홈 피드에 보고서가 뜨는지 스크린샷 확인.
- [ ] **Step 7: 체크포인트 승인.** 지시문은 선택형 질문 창으로 "커밋"·"푸시" 승인(PR). 시험 데이터(`data/`)는 첫 실제 데이터로 그대로 둘지 사용자에게 같은 창에서 묻는다.

### Task 8: 예약 작업 걸기, 페이지 공개, 마무리 확인

**Files:**
- Modify: `README.md`(운영 안내: 페이지 주소, 예약 작업 3개와 시간, 고장 시 확인할 곳), `LOG.md`

- [ ] **Step 1:** `list_triggers`로 겹치는 작업이 없는지 확인 후 `create_trigger` 3개 (모두 `initiation: human_request`, 지시문 = "저장소 Marcus30712/CX-Trend-Office를 clone하고 `bots/common.md`와 `bots/<종류>.md`를 읽어 그대로 수행하라"):
  - "CX 오피스 – 매일 수집": `CRON_TZ=Asia/Seoul 43 6 * * *`
  - "CX 오피스 – 월수금 브리핑": `CRON_TZ=Asia/Seoul 47 8 * * 1,3,5`
  - "CX 오피스 – 토요 주간": `CRON_TZ=Asia/Seoul 52 8 * * 6`
  (설계의 07:00·09:00에서 몇 분 앞당긴 시각: 정각 몰림을 피하고 9시 전에 보고가 준비되게 함.) 각 결과의 `permission_mode`를 기록하고, 자동 승인이 아니면 사용자에게 작업 설정에서 켜 달라고 안내.
- [ ] **Step 2:** 시험용 예약 작업 삭제(`delete_trigger`).
- [ ] **Step 3:** 사용자에게 GitHub 저장소 Settings → Pages → main 브랜치 / root 선택을 안내하고, 켜졌다는 답을 받는다.
- [ ] **Step 4:** README·LOG 갱신을 선택형 질문 창으로 "커밋"·"푸시" 승인.
- [ ] **Step 5: 최종 확인** — `npm test` 전체 출력 확인; 공개 주소를 Playwright(로그인 없는 새 브라우저, 390×844)로 열어 홈·보고서 스크린샷과 콘솔 오류 0개; `grep -r "CX 2회차" app bots data` 결과 없음; 다음 날 아침 매일 수집이 실제로 돌았는지 `git log`로 확인할 일정 안내(필요하면 `send_later`로 이 세션에 확인 알림).
