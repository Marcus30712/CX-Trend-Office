# HANDOVER_TO_CHATGPT — CX-Trend-Office

> Claude → ChatGPT 개발환경 이전을 위한 인계 문서입니다. 작성일 2026-12-31.
> 조사 기준 커밋: `5c47251bb6a1bcc2b6bc447e0ec95574fd7d7b11` (`main`, 2026-12-31T12:39:43Z). 이 커밋의 파일과 GitHub 기록, 그리고 이날 실제로 실행한 결과만 적었습니다.
> 확인하지 못한 것은 **미확인**, 실행하지 않은 것은 **NOT RUN**으로 적었습니다.

## 30초 요약

- **무엇**: CX Trend Office (CX 트렌드 오피스) — AI 봇이 고객센터 업계 소식을 매일 모아 보고하는 웹 오피스(지금은 수집이 멈춤)
- **어디**: https://github.com/Marcus30712/CX-Trend-Office · https://marcus30712.github.io/CX-Trend-Office/
- **지금**: 화면 v1.3 (2026-12-31, LOG 43번). 열린 PR·이슈 없음. 기준 커밋 `5c47251`.
- **상태**: PARTIAL — 일부 자료 또는 검증이 미완료
- **가장 급한 것**: 다른 AI 서비스에서 수집·보고를 다시 세우기

## 먼저 읽을 것 (이 순서로)

1. 이 문서
2. `CLAUDE.md`
3. `docs/operations.md`(운영의 모든 것)
4. `bots/common.md` → `bots/collect.md` → `bots/briefing.md`
5. `config/office.json`
6. `LOG.md`의 마지막 항목(43번)

## 일을 시작하는 순서

1. `CLAUDE.md`와 `docs/operations.md`를 읽는다
2. `npm test && node tools/validate.mjs`
3. 봇 일을 맡게 되면 `bots/common.md` → 해당 지시문 순서로 읽고, 올리기 전에 `validate.mjs`를 통과시킨다
4. 화면을 고치면 `sw_list.py`, `config/version.json`, `LOG.md`

## 꼭 지킬 것

- 봇·산업 id를 지우거나 바꾸지 않는다
- `sw.js`를 직접 고치지 않는다(`sw.js.template`)
- 면접 자문의 회사 이름을 파일 이름·커밋·LOG에 쓰지 않는다
- 라이선스 문구를 새로 붙이지 않는다(소유자 결정 전)
- 봇은 `data/` 밖과 이 저장소 밖을 건드리지 않는다
- 소식을 지어내 채우지 않는다

## 자주 쓰는 명령

```bash
npm test                         # 단위 테스트
node tools/validate.mjs          # 봇 데이터 검사(올리기 전에 꼭)
node tools/build-index.mjs       # data/index.json 다시 만들기
node tools/translate-todo.mjs    # 영어판이 빠진 글 목록
python3 tools/sw_list.py         # 화면 파일을 바꾼 뒤(git add 뒤) sw.js 다시 만들기
python3 tests/screens.py         # 휴대폰 폭 화면 확인(Playwright 필요)
```

## 소유자와 일하는 방법

- 소유자는 프로그래머가 아닙니다. **한국어, 일상적인 말**로 설명하고, 기술 용어는 처음 나올 때 풀어 씁니다.
- 승인 단어는 둘입니다. **「커밋」** = 작업 브랜치에 저장까지. **「푸시」** = GitHub에 올리고 PR을 열어 `main`에 합쳐 사이트에 반영하는 것까지 한 번에. PR은 기록으로 남깁니다.
- 커밋, 푸시, 합치기, 배포, 삭제, 되돌릴 수 없는 일은 **하기 전에 묻습니다.** 승인 한 번은 한 가지 일에만 해당합니다.
- 브랜치 삭제, 커밋 히스토리 다시 쓰기, 강제 푸시는 하지 않습니다.
- 확인하지 않은 것을 「됐다」고 말하지 않습니다. 실행한 테스트와 문서에 적힌 기록을 구분해서 말합니다.

## 아직 확인되지 않은 것

- 저장소 전체: 확인 — 조건은 미정(소유자 결정 전)
- 캐릭터 그림(민소민 PM, 조사팀 5, 책사 3): 확인(문서 기준). 원본 그림의 제작 출처·이용 조건은 저장소에 없음 → 미확인
- 소식 본문: 확인(문서 기준). 개별 소식의 인용 범위는 재검증하지 않음 → 미확인
- Pretendard 글꼴: 미확인
- 상업적 이용: 미확인 — 임의로 가능하다고 보지 않음
- 예약 작업(수집·보고) 실제 동작: NOT RUN
- 영어판 빠짐 엄격 검사: NOT RUN
- 실제 휴대폰(아이폰·안드로이드) 확인: NOT RUN

## 이 저장소 밖의 자료

8개 저장소를 함께 다루는 통합 문서(`MASTER_PROJECT_PLAN.md`, `CHATGPT_PROJECT_GUIDE.md`, `DEVELOPMENT_WORKFLOW.md`, `CROSS_PROJECT_DEPENDENCIES.md`, `GLOBAL_SECURITY_POLICY.md`, `GLOBAL_LICENSE_POLICY.md`, `CHATGPT_HANDOVER_CHECKLIST.md`, `CHATGPT_HANDOVER_SUMMARY.md`)는 소유자가 따로 가지고 있는 **통합 인계 묶음**에 있습니다.
