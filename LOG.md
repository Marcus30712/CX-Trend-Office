# 업데이트 내역

### 1. 저장소 시작 — 2026-12-01

- 설계 문서(`docs/superpowers/specs/2026-12-01-cx-trend-office-design.md`)와 구현 계획(`docs/superpowers/plans/2026-12-01-cx-trend-office.md`)을 올렸습니다.

### 2. 오피스 화면과 데이터 도구 — 2026-12-01 (브랜치 `build-office`)

- "묻지 않고 올리기" 시험: 시험용 예약 작업이 자동 승인 상태에서 `data/probe.json`을 main에 올리는 데 성공했습니다. 시험 파일은 이번에 지웠습니다.
- 데이터 도구: 형식·중복·기간 검사기(`tools/validate.mjs`), 봇 맥락 출력(`tools/context.mjs`), 목차 만들기(`tools/build-index.mjs`). 봇과 산업 목록은 `config/office.json` 한 곳에 있습니다.
- 화면(스토리형 피드): 홈(봇 상태 동그라미, 산업 칩, 보고서 피드, 수집 26시간 없음 경고), 보고서, 산업 서랍, 봇, 아이디어. 휴대폰 폭(390px)으로 확인했습니다.
- 테스트: `npm test`, 화면 확인: `python3 tests/screens.py`.

### 3. 봇 지시문과 첫 수집 — 2026-12-01 (브랜치 `bots`)

- 예약 작업이 따를 지시문: `bots/common.md`(공통 규칙), `bots/collect.md`(매일 수집), `bots/briefing.md`(월·수·금 브리핑), `bots/weekly.md`(토요 주간).
- 지시문대로 한 번씩 직접 실행해 확인했습니다. 수집 소식 4건(오늘)은 첫 데이터로 남기고, 시험용 브리핑·주간 보고서는 뺐습니다(사용자 결정). 첫 보고서는 수요일 브리핑입니다.
- 화면 확인(`tests/screens.py`)의 산업 칩 검사를 실제 데이터에서도 맞게 고쳤습니다.

### 4. 예약 작업과 공개 — 2026-12-01 (브랜치 `ops-docs`)

- 예약 작업 3개를 걸었습니다: 매일 06:43 수집, 월·수·금 08:47 브리핑, 토 08:52 주간 (모두 서울 시간, 자동 승인).
- GitHub Pages로 공개: https://marcus30712.github.io/CX-Trend-Office/
- README에 운영 안내(주소, 예약 작업, 고장 확인 방법)를 적었습니다.
