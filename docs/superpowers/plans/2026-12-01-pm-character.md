# 민소민 PM 캐릭터 적용 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 편집장 봇 자리를 민소민 PM이 맡아, 홈 맨 위 보고 카드와 보고서 머리에서 "사장님"께 통합 보고(`pmNote`)를 하게 한다.

**Architecture:** 사용자 그림에서 장면을 잘라 `assets/pm/`에 둔다(잘라내는 스크립트는 저장소에 남김). 홈 상태 판단은 순수 함수 `pmState`로 두고 화면은 기존 `app/views.js` 패턴을 따른다. 보고서 형식에 필수 칸 `pmNote`를 더하고 봇 지시문에 말투 규칙을 넣는다.

**Tech Stack:** 기존과 같음 (바닐라 JS, `node --test`, Playwright 파이썬, Pillow).

**Spec:** `docs/superpowers/specs/2026-12-01-pm-character-design.md` (바탕: `2026-12-01-cx-trend-office-design.md`)

## Global Constraints

- 봇 id `editor`는 그대로. config의 이름만 "민소민 PM"으로, 주제는 "조사팀 보고를 모아 사장님께 통합 보고".
- 호칭 "사장님", 사교적이고 상냥한 존댓말.
- `pmNote`: 모든 보고서 필수, 2~3문장, 300자 이하.
- 공개되는 그림에 실제 회사 로고가 보이면 안 된다. 원본 그림(로고 포함)은 저장소에 올리지 않는다.
- 상황 문구는 설계 문서 초안을 쓰되, 사용자가 계획 검토 때 고치면 그 문구로.
- 홈 그림 우선순위: 수집 멈춤 > 보고서 없음 > 최신 보고서 종류(브리핑=present, 주간=celebrate).

## Review Focus

1. **`pmNote`가 아주 길거나 HTML이 섞인 보고서**: 화면이 넘치거나 실행하지 않는다 → Task 3 escape 테스트, Task 2 300자 검사.
2. **그림 파일이 없거나 못 불러올 때**: 카드가 깨진 그림 아이콘 대신 글만 보인다 → Task 3 `onerror` 처리 + 화면 확인.
3. **수집 멈춤과 새 보고서가 겹칠 때**: 멈춤 문구가 우선 → Task 3 `pmState` 테스트.
4. **`pmNote`가 생기기 전 형식의 보고서(앞으로 수동 데이터 등)**: 검사기가 막고 이유를 한국어로 말한다 → Task 2 테스트.
5. **로고가 남은 잘린 그림**: 스크린샷으로 직접 확인 → Task 1 확인 단계.

---

### Task 1: 장면 잘라 넣기

**Files:**
- Create: `tools/crop_pm.py`, `assets/pm/{face,present,celebrate,coffee,multi,think}.jpg`
- Test: `tests/assets.test.js`

**Interfaces:**
- Produces: `assets/pm/<pose>.jpg` (pose: `face|present|celebrate|coffee|multi|think`), `export const PM_POSES` in `app/pm-art.js` = 위 6개 이름 → 경로 `assets/pm/${pose}.jpg`

- [ ] **Step 1: 실패하는 테스트** `tests/assets.test.js`: `PM_POSES`의 6개 파일이 모두 있고, 각각 120KB 이하, JPEG 머리(`FF D8`)로 시작.
- [ ] **Step 2:** `npm test` → FAIL (모듈·파일 없음).
- [ ] **Step 3:** `tools/crop_pm.py <시트 경로> <대표 그림 경로>` 구현. 시트 칸 좌표(px): 열 x=(50,510)(555,1015)(1058,1518)(1562,2022)(2066,2526), 행 y=(447,832)(920,1317). present=1행3열, think=1행4열, celebrate=1행5열, multi=2행1열, coffee=2행4열. face=대표 그림 (1050,130)-(1480,560). multi는 노트북이 없는 윗부분만 남기고(아래 약 30% 제외), 오른쪽 위 기준으로 다시 잘라 4:3 유지. 긴 변 480px, JPEG 품질 82. `app/pm-art.js` 작성.
- [ ] **Step 4:** 업로드 원본으로 스크립트 실행 → `npm test` PASS.
- [ ] **Step 5: 로고 확인.** 6장을 한 장으로 이어 붙인 미리보기를 직접 열어 회사 로고가 없는지 본다. 있으면 좌표를 고치고 다시.

### Task 2: 보고서 칸 `pmNote`와 봇 지시문

**Files:**
- Modify: `lib/schema.js`, `config/office.json`, `tests/fixtures/data/reports/*.json`, `tests/helpers.js`, `bots/common.md`, `bots/briefing.md`, `bots/weekly.md`
- Test: `tests/schema.test.js`

**Interfaces:**
- Consumes: 기존 `validateReport(report, itemsById, opts, config)`
- Produces: 보고서 필드 `pmNote: string`

- [ ] **Step 1: 실패하는 테스트**: `pmNote` 없음 → 오류에 "민소민 PM 한마디" 포함; 빈 문자열 → 오류; 301자 → 오류; 300자 → 통과. helpers의 `briefing()`·`weekly()` 기본값에 `pmNote` 추가.
- [ ] **Step 2:** `npm test` → 새 테스트 FAIL.
- [ ] **Step 3:** `validateReport`에 검사 추가. 픽스처 보고서 2개에 `pmNote` 추가. config의 editor 이름 "민소민 PM", 아이콘 유지, 주제 위 Global Constraints 문구.
- [ ] **Step 4:** `npm test` PASS, `node tools/validate.mjs tests/fixtures/data`, `node tools/validate.mjs` 통과.
- [ ] **Step 5:** 지시문: `common.md`에 "편집장 = 민소민 PM" 인물 소개(사장님 호칭, 사교적·상냥한 존댓말, 과장·아첨 없이 사실 기반)와 데이터 형식에 `pmNote`; `briefing.md`·`weekly.md`에 `pmNote` 작성 단계(가장 중요한 흐름 → 왜 사장님께 의미 있는지 → 한 줄 권유, 2~3문장, 출처에 없는 내용 금지).

### Task 3: 홈 PM 카드, 보고서 머리, 봇·아이디어 화면

**Files:**
- Create: `lib/pm.js`
- Modify: `app/views.js`, `app/copy.js`, `app/style.css`, `app/main.js`
- Test: `tests/pm.test.js`, `tests/views.test.js`, `tests/views-detail.test.js`

**Interfaces:**
- Consumes: `isStale` (lib/status.js), `PM_POSES` (Task 1), `pmNote` (Task 2)
- Produces:
  - `pmState({ index, latestReport, now }): { pose, text, reportId }` — 수집 멈춤이면 `{pose:'multi', text: 멈춤 문구(마지막 날짜), reportId: 최신 id 또는 null}`; 보고서 없으면 `{pose:'coffee', text: 없음 문구, reportId:null}`; 아니면 `{pose: briefing→'present' / weekly→'celebrate', text: latestReport?.pmNote ?? index.reports[0].headline, reportId: index.reports[0].id}` (보고서 파일을 못 불러온 경우 headline으로 대체).
  - `renderPmCard(state): string`, `renderHome({..., latestReport})` (기존 인자에 `latestReport` 추가)

- [ ] **Step 1: 실패하는 테스트** `tests/pm.test.js`: 위 세 경우와 "멈춤 + 보고서 있음 → multi 우선"; 최신 보고서의 `pmNote`가 text; `latestReport`가 null이면 headline이 text.
- [ ] **Step 2: 실패하는 테스트** views: 홈 첫 요소가 PM 카드(`class="pm-card"`, `<img src="assets/pm/present.jpg"`, "민소민 PM", pmNote 글, `href="#/reports/<id>"`); 봇 줄은 4명이고 "조사팀" 제목, `data-bot="editor"` 없음; pmNote에 `<script>` → 이스케이프; 보고서 화면 맨 위에 `assets/pm/face.jpg`와 pmNote; 아이디어 화면에 `think.jpg`; `renderBot('editor', …)`에 `face.jpg`. 그림 `<img>`에는 `onerror="this.remove()"`와 `alt`.
- [ ] **Step 3:** `npm test` → FAIL.
- [ ] **Step 4:** 구현. `main.js`는 홈에서 `index.reports[0]`의 보고서 파일을 불러 `latestReport`로 넘긴다(실패하면 null을 넘긴다). 카드 스타일: 흰 카드, 그림 88×72 둥근 모서리 왼쪽, 오른쪽에 "민소민 PM · <보고서 종류>" 작은 줄 + 한마디 + "보고서 보기 ›".
- [ ] **Step 5:** `npm test` PASS.
- [ ] **Step 6:** `tests/screens.py`에 PM 카드 확인(카드 있음, 그림 로드됨 `naturalWidth>0`) 추가 → 픽스처·`data` 둘 다 OK. 홈·보고서·아이디어 스크린샷을 직접 열어 확인.

### Task 4: 마무리

**Files:** Modify `README.md`(PM 소개 한 줄, 그림 출처: 사용자 제공), `LOG.md`

- [ ] **Step 1:** `npm test`, `python3 tests/screens.py`, `python3 tests/screens.py data` 모두 통과 확인.
- [ ] **Step 2:** 선택형 질문 창으로 "커밋"·"푸시" 승인 → PR 열고 합침. 첫 브리핑(수 08:47) 전에 합쳐져야 새 지시문(`pmNote`)이 적용됨.
- [ ] **Step 3:** 새 검토자에게 전체 변경 검토 → 중요한 지적만 한 번에 고침.
