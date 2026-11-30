# 월간·분기 보고와 흐름 이름표 — 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 주간 흐름에 이름표를 붙여 세고, 그 숫자로 월간·분기 보고(떠오름·이어짐·식음)를 만들며, 모든 보고서에 문서용 복사를 단다.

**Architecture:** 숫자 계산은 순수 함수(`lib/periods.js`)가 맡는다. 봇은 그 결과를 `tools/context.mjs`로 받아 글만 쓰고, `tools/validate.mjs`는 발행하는 날에만 같은 함수로 다시 계산해 맞춰 본다. 화면은 기존 `app/views.js`의 렌더 함수에 새 종류를 더하고, 복사 글은 `lib/markdown.js`가 만든다.

**Tech Stack:** vanilla ES modules, `node --test`, Python Playwright(`tests/screens.py`), Claude 예약 작업.

**Spec:** `docs/superpowers/specs/2026-12-01-monthly-quarterly-design.md`

## Global Constraints

- 1단계(Task 1)는 **12/5(토) 08:52 전에** main에 올라가야 한다. 끝나면 푸시 승인을 받고 2단계로 간다.
- 상태 판정(정수로): `rising` ⇔ `prevWeeks = 0` 또는 `4·(weeks·prevTotal − prevWeeks·total) ≥ total·prevTotal`. `cooling` ⇔ `weeks = 0` 또는 `4·(prevWeeks·total − weeks·prevTotal) ≥ total·prevTotal`. 나머지는 `steady`. `prevTotal = 0`이면 `null`. 두 기간 모두 0인 이름표는 빼고, `total = 0`이면 흐름 표는 `[]`.
- 이름표 모양: `^[가-힣A-Za-z0-9]+(-[가-힣A-Za-z0-9]+)*$`, 2~20자, 한 보고서 안에서 겹치지 않는다.
- id: `YYYY-MM-DD-monthly` / `YYYY-MM-DD-quarterly`. 날짜는 발행일(1일)이다.
- 예약 작업: 월간 `CRON_TZ=Asia/Seoul 56 8 1 * *`, 분기 `CRON_TZ=Asia/Seoul 38 9 1 1,4,7,10 *`.
- 모든 화면 문구는 한국어. 사용자 글은 `escapeHtml`을 거친다. 봇은 `data/`만 올린다.
- 커밋·푸시는 팝업 승인 뒤에만 한다.

## Review Focus

1. 해·분기 넘김: `2027-01-01` 월간 → 기간 2026-12, 앞 기간 2026-11. `2027-01-01` 분기 → 2026-10~12, 앞 기간 2026-07~09. Task 2 `periodFor` 테스트로 확인한다.
2. 한 주간 보고에 같은 이름표가 두 번 있어도 1주로 센다. 검사가 막지만 `flowTable`도 보고서 단위로 센다. Task 2 테스트로 확인한다.
3. 나중에 주간 보고를 고쳐도, 옛 월간 보고 때문에 매일 검사가 막히지 않는다. Task 3에서 발행일이 아닌 날짜로 `validate --date`를 돌려 통과하는지 테스트한다.
4. 복사 글에 `[`·`]`·줄바꿈이 섞인 제목이 들어가도 링크가 깨지지 않는다. Task 8 테스트로 확인한다.
5. 이름표·흐름 글에 `<script>`가 들어가도 화면에서 글자로만 보인다. Task 1과 Task 7의 렌더 테스트로 확인한다.

---

## 1단계

### Task 1: 흐름 이름표

**Files:**
- 고칠 곳: `lib/schema.js`(validateReport의 weekly 분기), `lib/windows.js`(+`knownTags`), `tools/context.mjs`(weekly 출력), `app/views.js`(흐름 제목 옆 칩), `app/style.css`(`.flow-tag`), `bots/weekly.md`(2번 항목), `tests/fixtures/data/reports/2026-12-05-weekly.json`(trend에 `"tag": "AI-보조"`)
- 시험: `tests/tags.test.js`

**Interfaces:**
- Produces: `TAG_RE`(schema.js에서 export). `knownTags(reports, beforeDate) → [{ tag, title, lastDate, count }]`: 주간 보고만 보고, lastDate가 최근인 것부터 정렬한다. title은 가장 최근 흐름 제목이다.

- [ ] **Step 1: 실패하는 시험 쓰기** (`tests/tags.test.js`)
  - `validateReport(weekly({trends:[{title,body,itemIds,…}]}))`(tag 없음) → 오류에 `이름표` 포함
  - tag `'AI 검수'`(공백), `'A'`(1자), 21자 → 오류
  - 같은 tag 두 개 → 오류에 `겹칩니다` 포함
  - `'AI-검수자'` → 오류 없음
  - `knownTags([w('2026-12-05',['AI-검수자','사람-연결']), w('2026-12-12',['AI-검수자'])], '2026-12-19')` → `[{tag:'AI-검수자',lastDate:'2026-12-12',count:2,…},{tag:'사람-연결',lastDate:'2026-12-05',count:1,…}]`. beforeDate 당일 보고는 빼고 브리핑은 무시한다.
  - `renderReport`에 tag `'<b>x</b>'`를 넣으면 결과에 `&lt;b&gt;`가 있고 `<b>x</b>`는 없다. 정상 tag는 `class="flow-tag"` 칩으로 보인다.
  - `node tools/context.mjs weekly --data tests/fixtures/data --date 2026-12-12` 출력에 `knownTags`가 있고, 첫 항목 tag는 `AI-보조`다.
- [ ] **Step 2: 실행해서 실패 확인** — `node --test tests/tags.test.js` → 위 항목들이 실패
- [ ] **Step 3: 구현** — weekly 분기에 tag 검사, `knownTags`, context 출력, 뷰 칩, 픽스처 tag, `bots/weekly.md` 2번에 이름표 규칙(knownTags에 같은 흐름이 있으면 그대로 쓰고, 새 흐름일 때만 새로 만든다. 모양 규칙도 적는다)
- [ ] **Step 4: 실행해서 통과 확인** — `npm test` → fail 0. `python3 tests/screens.py` → OK
- [ ] **Step 5: LOG.md 11번 쓰기 → 푸시 승인 팝업 → 푸시** (12/5 전에 올라가야 함)

---

## 2단계

### Task 2: 기간과 흐름 표 계산

**Files:** 새로 만들 곳: `lib/periods.js` · 시험: `tests/periods.test.js`

**Interfaces:**
- Produces:
  - `periodFor(type, date) → { from, to }`: `type`은 `'monthly'|'quarterly'`, 날짜는 발행일
  - `prevPeriod(type, period) → { from, to }`
  - `periodLabel(type, period) → '12월' | '2026년 4분기'`
  - `weeklyIn(reports, period) → weekly[]`: 날짜가 기간 안(양 끝 포함)
  - `flowStatus(weeks, total, prevWeeks, prevTotal) → 'rising'|'steady'|'cooling'|null`
  - `flowTable(reports, type, date) → { period, prev, total, prevTotal, flows: [{ tag, weeks, total, prevWeeks, prevTotal, status }] }`: weeks 많은 순, 같으면 tag 순

- [ ] **Step 1: 실패하는 시험 쓰기**
  - `periodFor('monthly','2027-01-01')` = `{from:'2026-12-01',to:'2026-12-31'}`. `periodFor('monthly','2026-03-01')` = 2월 1~28일
  - `periodFor('quarterly','2027-01-01')` = `2026-10-01~2026-12-31`, 그 `prevPeriod` = `2026-07-01~2026-09-30`
  - `periodLabel('monthly', {from:'2026-12-01',…})` = `'12월'`, `periodLabel('quarterly', {from:'2026-10-01',…})` = `'2026년 4분기'`
  - `flowStatus(2,4,1,5)` = `'rising'`(0.5−0.2=0.3). `flowStatus(2,4,2,5)` = `'steady'`. `flowStatus(1,4,3,5)` = `'cooling'`. `flowStatus(0,4,1,5)` = `'cooling'`. `flowStatus(1,4,0,5)` = `'rising'`. `flowStatus(1,4,0,0)` = `null`
  - 경계값: `flowStatus(2,4,1,4)` = `'rising'`(정확히 0.25). `flowStatus(2,4,2,5)`의 차이 0.1은 `'steady'`
  - `flowTable`: 12월 주간 4개 + 11월 주간 5개 픽스처로 상태와 정렬을 확인한다. 한 보고에 같은 tag가 두 번 있어도 weeks는 1이다. 두 기간 모두 0인 tag는 없다. 12월 주간이 0개면 `flows: []`
- [ ] **Step 2: 실패 확인** — `node --test tests/periods.test.js` → `Cannot find module`
- [ ] **Step 3: 구현** — 날짜 계산은 `lib/dates.js`의 `addDays`를 쓰고, 말일은 다음 달 1일 −1로 구한다
- [ ] **Step 4: 통과 확인** — `npm test` → fail 0
- [ ] **Step 5: 커밋** (브랜치 안)

### Task 3: 월간·분기 검사

**Files:** 고칠 곳: `lib/schema.js`, `tools/validate.mjs`(`--date` 옵션, 기본값 서울 오늘) · 새로 만들 곳: `tests/fixtures/data/reports/2027-01-01-monthly.json`(12/05 주간의 `AI-보조` 하나, `total 1`·`prevTotal 0`이라 `status:null`) · 시험: `tests/schema-periodic.test.js`, `tests/validate.test.js`(카운트 문구 갱신)

**Interfaces:**
- Consumes: Task 2 `flowTable`
- Produces: `validateReport(report, itemsById, opts, config)`가 `type` `monthly|quarterly`를 받는다. `opts.flowTable`이 있으면(발행일 검사) 숫자를 대조하고, 없으면 모양만 본다.

- [ ] **Step 1: 실패하는 시험 쓰기**
  - 모양 오류: `flows`·`cases`·`itemIds`·`sourceReports`가 목록이 아님. `period`가 없음. `status`가 4가지 값 밖. 식음이 아닌 흐름에 근거 소식이 0개. `cases` 개수(`total>0`이면 2~3개). `industryChanges`에 없는 산업 id. 없는 소식 id. `pmNote` 301자
  - 대조 오류(`opts.flowTable` 줄 때): weeks가 하나 다름. status가 다름. 표에 있는 tag가 빠짐. `total=0`일 때 `flows: []`면 통과
  - `validate.mjs`: 월간 픽스처를 넣은 폴더에서 `--date 2027-01-01`로 돌려 통과한다. 이어서 12월 주간 보고의 tag를 바꾸면 `--date 2027-01-01`은 실패하고 `--date 2027-01-02`는 통과한다(Review Focus 3)
- [ ] **Step 2: 실패 확인**
- [ ] **Step 3: 구현** — 배열 필수 항목을 type별로 나눈다(briefing/weekly는 기존대로, monthly/quarterly는 새 항목). validate.mjs는 `report.date === date`이고 월간·분기일 때만 `flowTable`을 넘긴다
- [ ] **Step 4: 통과 확인** — `npm test` → fail 0
- [ ] **Step 5: 커밋**

### Task 4: 봇 맥락과 안내서

**Files:** 고칠 곳: `tools/context.mjs`(모드 `monthly|quarterly`) · 새로 만들 곳: `bots/monthly.md`, `bots/quarterly.md` · 고칠 곳: `bots/common.md`(보고서 종류 목록에 월간·분기와 안내서 링크) · 시험: `tests/context.test.js`

**Interfaces:**
- Consumes: Task 2 전체
- Produces: context 출력 `{ date, period, prev, label, weekly: [...이번 기간], prevWeekly: [...], flowTable, prevReport (같은 종류 앞 보고서|null), monthly: [...] (quarterly 전용: 기간 안 월간 보고), windowCount }`

- [ ] **Step 1: 실패하는 시험** — 픽스처에서 `context.mjs monthly --date 2027-01-01`을 돌리면 `period.from==='2026-12-01'`, `windowCount===1`, `flowTable.flows[0].status===null`이다. 모르는 모드는 종료 코드 2
- [ ] **Step 2: 실패 확인**
- [ ] **Step 3: 구현 + 안내서 작성.** `bots/monthly.md`에 적을 것:
  1. context 읽기
  2. `flows`는 `flowTable.flows`의 숫자·상태를 **그대로 옮기고** `title`·`body`·`itemIds`만 쓴다
  3. `cases` 2~3개 (강의에서 설명하기 좋은 사례, 출처 소식 포함)
  4. `industryChanges`는 앞 보고서와 비교해서 쓴다
  5. `itemIds` 3~10개
  6. `sourceReports`
  7. `pmNote`
  8. `windowCount`
  9. 파일 `data/reports/TODAY-monthly.json`
  10. `total=0`일 때의 문구
  11. 끝내기는 `node tools/validate.mjs --date TODAY`로

  `quarterly.md`는 같은 틀에 `monthly` 목록을 더해 읽게 한다
- [ ] **Step 4: 통과 확인** — `npm test` → fail 0
- [ ] **Step 5: 커밋**

### Task 5: 목록 파일과 오프라인

**Files:** 고칠 곳: `lib/windows.js`(buildIndex), `lib/cache.js`(dataKeepList), `lib/feed.js`(allIdeas), `app/views.js`(renderBot의 `ideas` 처리) · 시험: `tests/build-index.test.js`, `tests/cache.test.js`

**Interfaces:**
- Produces:
  - index 보고서 항목에 `period`(월간·분기만)와 `itemDates`(근거 소식의 수집 날짜. itemIds·flows·cases에서 모은다)를 더한다
  - `ideaCount`는 `(r.ideas ?? []).length`로 센다
  - `dataKeepList`는 월간·분기 보고 파일과 그 `itemDates` 소식 파일을 항상 남긴다

- [ ] **Step 1: 실패하는 시험**
  - buildIndex: 월간 보고 항목의 `period`·`itemDates`가 맞고 `ideaCount===0`이다. ideas가 없는 보고서가 있어도 `allIdeas`가 터지지 않는다
  - dataKeepList: 데이터 날짜가 40개이고 월간 보고가 35일 전 소식을 근거로 달면, 그 소식 파일과 보고서가 남는다
- [ ] **Step 2: 실패 확인** · [ ] **Step 3: 구현** · [ ] **Step 4: `npm test` fail 0** · [ ] **Step 5: 커밋**

### Task 6: 일정·설정·PM 카드

**Files:** 고칠 곳: `config/office.json`(schedule에 `monthly: {monthDays:[1], time:'08:56'}`, `quarterly: {months:[1,4,7,10], monthDays:[1], time:'09:38'}`), `lib/schedule.js`, `lib/pm.js`, `app/copy.js`(SETTINGS 다음 월간·분기, 보고서 수 문구), `app/views.js`(renderSettings 행) · 시험: `tests/schedule.test.js`, `tests/pm.test.js`, `tests/settings-view.test.js`

**Interfaces:**
- Produces:
  - `nextRun(entry, now)`: `days`(요일), `monthDays`, `months`를 모두 맞춰 본다(있는 것만). 최대 400일까지 찾는다
  - `officeStats`에 `monthlyCount`·`quarterlyCount`를 더한다
  - `pmState`: weekly·monthly·quarterly는 `pose:'weekly'`

- [ ] **Step 1: 실패하는 시험**
  - `nextRun(monthly, 2026-12-01T00:00Z)`는 2027-01-01 08:56 KST(`2026-12-31T23:56:00Z`)
  - `nextRun(quarterly, 2027-01-01T00:10Z)`(08:56 KST 뒤, 09:38 전)는 같은 날 09:38 KST. 그 시각 바로 뒤의 다음 실행은 2027-04-01
  - 기존 요일 일정 시험은 그대로 통과한다
  - 최신 보고서가 월간이면 `pose==='weekly'`
  - 설정 화면에 "다음 월간 보고"·"다음 분기 보고"가 보인다
- [ ] **Step 2~4** (실패 확인 → 구현 → `npm test` fail 0) · [ ] **Step 5: 커밋**

### Task 7: 월간·분기 보고 화면

**Files:** 고칠 곳: `app/views.js`(reportKind, renderReport의 월간·분기 분기), `app/copy.js`(DETAIL: 떠오른/이어진/식은 흐름, 이번 달 흐름, 지난달 비교 없음, 산업별 변화, 강의에 쓸 사례, 모은 주간 보고, `weeksOf(w,t)`, `prevWeeksOf`), `app/style.css` (픽스처는 Task 3에서 만든 `2027-01-01-monthly.json`을 쓴다) · 고칠 곳: `tests/screens.py`(월간 보고 화면을 찍고 섹션 제목이 있는지 확인) · 시험: `tests/views-periodic.test.js`

**Interfaces:**
- Consumes: Task 2 `periodLabel`
- Produces:
  - `reportKind(r)`: monthly는 `'12월 월간 보고'`, quarterly는 `'2026년 4분기 보고'`. r에 `period`가 있어야 한다(index 항목과 보고서 모두)

- [ ] **Step 1: 실패하는 시험**
  - 상태가 있으면 ▲·●·▼ 세 섹션이 순서대로 나오고 빈 섹션은 숨긴다
  - 흐름에 `4주 중 3주`와 `지난달 5주 중 1주`가 보인다(분기는 `지난 분기`)
  - `status:null`이면 "이번 달 흐름" 한 섹션과 "지난달 비교 없음"이 나온다
  - 산업별 변화, 사례, 근거 소식, 주간 보고 링크(`#/reports/<id>`)가 있다
  - title·body·tag에 넣은 `<script>`는 이스케이프된다(Review Focus 5)
- [ ] **Step 2: 실패 확인** · [ ] **Step 3: 구현** · [ ] **Step 4: `npm test` fail 0, `python3 tests/screens.py` OK, `python3 tests/screens.py tests/screens/data` OK** · [ ] **Step 5: 커밋**

### Task 8: 문서용 복사

**Files:** 새로 만들 곳: `lib/markdown.js` · 고칠 곳: `app/views.js`(renderReport 위쪽에 `<button class="copy-md" id="copy-md">` + 결과 자리 `<div id="copy-out">`), `app/main.js`(보고서 화면 버튼 처리), `app/copy.js`(`문서용 복사`, `복사했어요`, 대체 안내 문구) · 고칠 곳: `tests/screens.py`(버튼 클릭 → 클립보드 권한을 준 컨텍스트에서 내용에 제목이 있는지) · 시험: `tests/markdown.test.js`

**Interfaces:**
- Produces: `reportMarkdown(report, itemsById, config) → string`
  - 공통: `# {종류} — {headline}`, 날짜 또는 기간 줄. 끝에 `## 출처`, 소식마다 `- [제목](url) — 매체, YYYY-MM-DD`
  - 브리핑·주간: 흐름(주간), 핵심 소식, 만들어 볼 것
  - 월간·분기: `## 떠오른 흐름 ▲` 같은 섹션(흐름마다 `### title (tag) — 4주 중 3주`와 body), 산업별 변화, 강의에 쓸 사례
  - pmNote는 넣지 않는다
  - 링크 글자 속 `[`·`]`는 `\[`·`\]`로, 줄바꿈은 공백으로 바꾼다. url 속 `)`는 `%29`로 바꾼다

- [ ] **Step 1: 실패하는 시험**
  - 월간 픽스처 → `# 12월 월간 보고 — `로 시작하고, `## 출처`와 `4주 중`(또는 null일 때 `이번 달 흐름`)이 있으며, pmNote 글은 없다
  - 제목 `'A [B]\nC'` → `[A \[B\] C](`
  - url `https://x.com/a)b` → `%29`
  - 주간 픽스처에 `## 만들어 볼 것`이 있다
  - `renderReport` 결과에 `id="copy-md"`가 있다
- [ ] **Step 2: 실패 확인**
- [ ] **Step 3: 구현** — main.js 버튼 처리: `navigator.clipboard.writeText`가 성공하면 버튼 글을 2초간 `복사했어요`로 바꾼다. 실패하거나 클립보드가 없으면 `#copy-out`에 `<textarea readonly>`를 띄우고 글 전체를 선택한다
- [ ] **Step 4: `npm test` fail 0, screens 두 가지 OK** · [ ] **Step 5: 커밋**

### Task 9: 마무리

- [ ] LOG.md 12번과 README(보고서 종류·일정)를 갱신하고, `git add -A`, `python3 tools/sw_list.py`를 돌린다
- [ ] 새 리뷰어(opus)가 브랜치 전체를 리뷰한다 → Critical·Important를 고친다(각각 RED→GREEN)
- [ ] `npm test` 전체와 screens 두 가지를 돌려 출력을 확인한다
- [ ] 푸시 승인 팝업 → 푸시
- [ ] 예약 작업 2개를 만든다(월간·분기. 프롬프트는 기존 주간 작업과 같은 틀로 `bots/common.md`와 `bots/monthly.md`/`quarterly.md`를 읽게 한다). permission_mode는 기존 작업처럼 둔다
