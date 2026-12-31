# REPOSITORY_MAP — CX-Trend-Office

> Claude → ChatGPT 개발환경 이전을 위한 인계 문서입니다. 작성일 2026-12-31.
> 조사 기준 커밋: `5c47251bb6a1bcc2b6bc447e0ec95574fd7d7b11` (`main`, 2026-12-31T12:39:43Z). 이 커밋의 파일과 GitHub 기록, 그리고 이날 실제로 실행한 결과만 적었습니다.
> 확인하지 못한 것은 **미확인**, 실행하지 않은 것은 **NOT RUN**으로 적었습니다.

전체 파일 373개, 5.3MB (git에 올라 있는 파일 기준). 파일 하나하나의 목록은 같은 폴더의 **`FILE_INVENTORY.csv`**에 있습니다(경로 · 유형 · 크기 · 역할 · 관리 메모).

## 폴더별 요약

| 폴더 | 파일 수 | 크기 |
|---|---:|---:|
| `data/` | 179 | 877KB |
| `tests/` | 71 | 285KB |
| `docs/` | 32 | 3.6MB |
| `lib/` | 21 | 71KB |
| `assets/` | 19 | 248KB |
| `tools/` | 14 | 37KB |
| `bots/` | 13 | 54KB |
| `(루트)` | 10 | 66KB |
| `app/` | 9 | 125KB |
| `config/` | 2 | 11KB |
| `.claude/` | 1 | 1KB |
| `.github/` | 1 | 0KB |
| `scripts/` | 1 | 1KB |

## 파일 유형별 수

| 유형 | 파일 수 |
|---|---:|
| JSON 데이터 | 189 |
| 자바스크립트 | 93 |
| 문서(Markdown) | 39 |
| 그림(PNG) | 14 |
| 그림(JPG) | 14 |
| 자바스크립트(모듈) | 10 |
| 파이썬 | 5 |
| 설정(YAML) | 1 |
| gitignore | 1 |
| CSS | 1 |
| 그림(SVG) | 1 |
| HTML | 1 |
| 앱 매니페스트 | 1 |
| 셸 스크립트 | 1 |
| 템플릿 | 1 |
| pyc | 1 |

## 역할별 묶음

| 역할 | 파일 수 | 크기 | 있는 곳 | 관리 메모 |
|---|---:|---:|---|---|
| 봇이 올린 소식·보고서 데이터 | 82 | 483KB | `data/` | 손으로 고치지 않음. validate.mjs 통과 필요 |
| 영어 번역 데이터 | 82 | 339KB | `data/` | 봇이 추가 |
| 단위 테스트·화면 확인 | 71 | 285KB | `tests/` | - |
| 운영 안내·설계·계획·README 그림 | 32 | 3.6MB | `docs/` | - |
| 화면이 쓰는 계산·규칙 코드(테스트 대상) | 21 | 71KB | `lib/` | - |
| 그림·로고·아이콘 | 19 | 248KB | `assets/` | - |
| 주인 전용 잠긴 글(공개 열쇠로 암호화) | 14 | 31KB | `data/` | 여는 열쇠는 주인 휴대폰에만 있음 |
| 데이터 검사·목차·잠그기·아이콘 도구 | 14 | 37KB | `tools/` | - |
| 봇 지시문(무엇을 어떻게 모으고 쓸지) | 13 | 54KB | `bots/` | 다른 AI 서비스에서 이어갈 때 그대로 쓸 원본 |
| 화면 코드(보기·문구·스타일) | 9 | 125KB | `app/` | 바꾸면 config/version.json 판 번호 올림 |
| 저장소 소개 | 2 | 6KB | `README.ko.md`, `README.md` | - |
| Claude Code 안전 설정(권한·훅) | 1 | 1KB | `.claude/` | ChatGPT 환경에서는 적용되지 않음. 같은 규칙을 작업 지침으로 옮길 것 |
| GitHub Actions 자동 검사 설정 | 1 | 0KB | `.github/` | 바꾸면 PR 검사 범위가 달라짐 |
| Git 제외 목록 | 1 | 0KB | `.gitignore` | - |
| AI 작업 지침(테스트·배포·지킬 것) | 1 | 3KB | `CLAUDE.md` | ChatGPT가 먼저 읽을 문서. 이름은 그대로 두고 내용 유지 |
| 작업 기록(판·변경마다) | 1 | 42KB | `LOG.md` | 변경마다 항목 추가 |
| 봇·분야 목록과 기능 스위치 | 1 | 10KB | `config/` | 이미 있는 id는 지우거나 바꾸지 않음 |
| 판 번호·바뀐 점 | 1 | 0KB | `config/` | - |
| 데이터 목차(생성물) | 1 | 24KB | `data/` | tools/build-index.mjs가 만듦 |
| 오피스 화면 한 장 | 1 | 2KB | `index.html` | 바꾸면 sw.js 다시 만들고 판 번호 올림 |
| 홈 화면 앱 정보 | 1 | 1KB | `manifest.webmanifest` | - |
| Node 설정(테스트 명령·의존성) | 1 | 0KB | `package.json` | - |
| Claude 종료 훅용 검사 스크립트 | 1 | 1KB | `scripts/` | - |
| 서비스 워커(생성물) | 1 | 8KB | `sw.js` | 직접 고치지 않음. sw.js.template을 고치고 tools/sw_list.py |
| 서비스 워커 원본 | 1 | 5KB | `sw.js.template` | - |

## 직접 고치면 안 되거나 도구로 다시 만드는 것

(같은 종류는 대표 파일 하나만 적었습니다.)

| 대표 파일 | 무엇 | 메모 |
|---|---|---|
| `data/advice/2026-12-05.json` | 봇이 올린 소식·보고서 데이터 | 손으로 고치지 않음. validate.mjs 통과 필요 |
| `data/index.json` | 데이터 목차(생성물) | tools/build-index.mjs가 만듦 |
| `index.html` | 오피스 화면 한 장 | 바꾸면 sw.js 다시 만들고 판 번호 올림 |
| `sw.js` | 서비스 워커(생성물) | 직접 고치지 않음. sw.js.template을 고치고 tools/sw_list.py |

## 큰 파일 12개

| 파일 | 크기 | 역할 |
|---|---:|---|
| `docs/img/card-ko-01.png` | 430KB | 운영 안내·설계·계획·README 그림 |
| `docs/img/card-ko-04.png` | 420KB | 운영 안내·설계·계획·README 그림 |
| `docs/img/card-en-01.png` | 394KB | 운영 안내·설계·계획·README 그림 |
| `docs/img/card-en-04.png` | 350KB | 운영 안내·설계·계획·README 그림 |
| `docs/img/card-ko-03.png` | 327KB | 운영 안내·설계·계획·README 그림 |
| `docs/img/card-en-05.png` | 316KB | 운영 안내·설계·계획·README 그림 |
| `docs/img/card-ko-05.png` | 314KB | 운영 안내·설계·계획·README 그림 |
| `docs/img/card-en-02.png` | 311KB | 운영 안내·설계·계획·README 그림 |
| `docs/img/card-en-03.png` | 309KB | 운영 안내·설계·계획·README 그림 |
| `docs/img/card-ko-02.png` | 305KB | 운영 안내·설계·계획·README 그림 |
| `tests/screens.py` | 50KB | 단위 테스트·화면 확인 |
| `LOG.md` | 42KB | 작업 기록(판·변경마다) |
