# PROJECT_OVERVIEW — CX-Trend-Office

> Claude → ChatGPT 개발환경 이전을 위한 인계 문서입니다. 작성일 2026-12-31.
> 조사 기준 커밋: `5c47251bb6a1bcc2b6bc447e0ec95574fd7d7b11` (`main`, 2026-12-31T12:39:43Z). 이 커밋의 파일과 GitHub 기록, 그리고 이날 실제로 실행한 결과만 적었습니다.
> 확인하지 못한 것은 **미확인**, 실행하지 않은 것은 **NOT RUN**으로 적었습니다.

## CX Trend Office (CX 트렌드 오피스)

AI 봇들이 **고객센터(CS/CX) 업계 소식을 매일 모아** 산업별로 정리하고, 정해진 시각에 보고하는 작은 웹 오피스입니다. 주소를 아는 누구나 휴대폰에서 읽을 수 있고(로그인 없음), 한국어와 영어를 지원합니다.

- **사람(캐릭터)**: 조사팀 5(AI·자동화 이소라, 운영·WFM 김지윤, 사람·코칭 박민지, 한국 시장 최은진, 글로벌 BPO 사라 젠슨), 보고를 모으는 민소민 PM, 자문단 3(순욱·곽가·가후).
- **지금 쌓인 것**(`validate.mjs` 실행 결과): 소식 188건, 지난 소식(2026년 1~11월 돌아보기) 177건, 보고서 38건.
- **현재 상태**: Claude 예약 작업은 2027-01-01부터 쓰지 않기로 하고 **모두 꺼져 있습니다**(이번 조사에서 예약 작업 목록으로 확인: 매일 수집·월~금 브리핑·토요 주간·토요 자문·영어 번역·월간·분기 모두 꺼짐). 소유자 결정: 1월부터 다른 AI 서비스에서 이어감.

## 기본 정보

| 항목 | 내용 |
|---|---|
| 분류 | B. CX·업무 |
| 저장소 | https://github.com/Marcus30712/CX-Trend-Office (공개) |
| 서비스 주소 | https://marcus30712.github.io/CX-Trend-Office/ |
| 현재 판 | 화면 v1.3 (2026-12-31, LOG 43번) |
| 기본 브랜치 | `main` |
| 조사 기준 커밋 | `5c47251bb6a1bcc2b6bc447e0ec95574fd7d7b11` |
| 배포 방식 | 정적 사이트. GitHub Pages가 `main` 루트를 배포합니다. 데이터(`data/`)도 main에 직접 올라옵니다. |
| 라이선스(요약) | LICENSE 파일 없음 — README에 All rights reserved (Marcus30712) |
| 파일 수 / 크기 | 373개 / 5.3MB |
| 브랜치 / PR | 브랜치 46개 · PR 46개(합쳐짐 46, 열림 0) |
| 이전 준비 상태 | **PARTIAL — 일부 자료 또는 검증이 미완료** — 화면 코드와 테스트는 통과하지만, 매일 소식을 채우던 Claude 예약 작업이 모두 꺼졌습니다. 다른 AI 서비스에서 같은 일을 하도록 다시 세우기 전까지는 새 소식이 올라오지 않습니다. 라이선스 파일도 아직 없습니다. |

## 기술 스택

- 정적 HTML/CSS/자바스크립트(ES 모듈, 빌드 없음)
- Node 22(단위 테스트 `node --test`, 데이터 도구 `.mjs`)
- Python 3(`sw_list.py`, 아이콘·그림 자르기), Playwright(화면 확인, 선택)
- Web Crypto(주인 전용 칸 잠금)
- Pretendard 글꼴(jsDelivr CDN에서 불러옴)
- GitHub Actions, GitHub Pages
- 소식 수집·보고서 작성: AI 예약 작업(지금은 꺼짐)

## 이 폴더의 문서

| 문서 | 내용 |
|---|---|
| `PROJECT_OVERVIEW.md` | 무엇인지, 어디에 있는지, 지금 어떤 상태인지 |
| `ARCHITECTURE.md` | 코드가 어떻게 짜여 있는지와 프로젝트 고유의 구조 |
| `REPOSITORY_MAP.md` | 폴더와 파일의 지도, 손대면 안 되는 생성물 |
| `FILE_INVENTORY.csv` | 전체 파일 목록(경로·유형·크기·역할·관리 메모) |
| `DEVELOPMENT_STATUS.md` | 끝난 일, 남은 일(이관 목록), GitHub 상태 |
| `TEST_REPORT.md` | 이번에 실제로 실행한 테스트와 결과 |
| `LICENSE_AND_ASSET_REPORT.md` | 라이선스와 에셋 출처 |
| `KNOWN_ISSUES.md` | 알려진 문제와 한계 |
| `NEXT_DEVELOPMENT_PLAN.md` | 다음에 할 일의 순서 |
| `HANDOVER_TO_CHATGPT.md` | ChatGPT가 가장 먼저 읽을 한 장 |

보안 점검 결과는 공개 저장소에 올리지 않고 소유자가 가진 통합 인계 묶음에만 두었습니다.
