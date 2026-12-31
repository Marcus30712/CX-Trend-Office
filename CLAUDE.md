# CX Trend Office (CX 트렌드 오피스)

CS/CX 업계 소식을 봇들이 매일 모아 보고하는 웹 오피스. 정적 사이트, GitHub Pages가 `main` 루트를 배포합니다.
사이트: https://marcus30712.github.io/CX-Trend-Office/ (영어: `?lang=en`)

## 테스트

- 전체: `npm test`
- 휴대폰 폭 화면 확인: `python3 tests/screens.py [데이터 폴더]` (Python과 Playwright 필요, CI에는 없음)
- 데이터 검사·목차: `node tools/validate.mjs`, `node tools/build-index.mjs`
- CI: `.github/workflows/test.yml`이 PR과 `main`(봇 데이터 포함)에서 `npm test`와 `validate.mjs`를 돌립니다(알림만, 합치기는 막지 않음). Claude가 파일을 바꾸면 끝내기 전에 `scripts/check.sh`(Stop 훅)가 같은 검사를 돌립니다.

## 꼭 지킬 것

- 화면 파일(app/, lib/, assets/, config/, index.html, manifest)을 바꾸면 `git add` 후 `python3 tools/sw_list.py`로 `sw.js`를 다시 만듭니다. 고칠 곳은 `sw.js.template`이지 `sw.js`가 아닙니다.
- 화면 파일을 바꿔 올릴 때마다 `config/version.json`의 판 번호를 올리고 바뀐 점(1~3줄, 쉬운 말, 한국어와 영어 같은 수)을 고칩니다. 휴대폰의 새 버전 창에 그대로 나옵니다. 번호를 안 올리면 `npm test`가 막습니다.
- 변경마다 `LOG.md` 맨 아래에 번호 붙은 항목을 추가합니다.
- 승인 예외: 예약 작업 봇은 `data/` 보고서 파일을 묻지 않고 `main`에 올립니다. 화면·코드 변경은 브랜치 → PR이며 "커밋"/"푸시" 승인이 필요합니다. 봇은 이 레포 밖은 건드리지 않습니다. Claude 예약 작업은 2027-01-01부터 모두 꺼 두었고(1월부터 다른 AI 서비스에서 이어갈 예정), 여기서 다시 켜려면 사장님께 먼저 묻습니다.
- 봇 지시문은 `bots/*.md`, 봇·산업 목록은 `config/office.json` 한 곳에 있습니다. 이미 있는 봇·산업 id는 지우거나 바꾸지 않습니다 (예전 소식이 그 id를 써서, 바꾸면 `validate.mjs`가 모든 업로드를 막음). 늘릴 때는 `config/office.json`과 `bots/collect.md`에 함께 추가합니다.
- LinkedIn 기능(버튼, 탭, README 언급, 주간 초안)과 X 글 초안 탭(2026-12-18부터)은 당분간 숨김 상태입니다. 스위치는 `config/office.json`의 `linkedin.enabled`, `xPosts.enabled`(지금 `false`)이며, 코드는 지우지 않고 남겨 둡니다.
- 사장님 개인 면접 자문은 잠금 화면에만 둡니다. 회사 이름은 파일 이름·커밋 메시지·LOG 어디에도 쓰지 않습니다.
- 라이선스 파일이 아직 없습니다 (README는 "All rights reserved"). 정하기 전까지 라이선스 문구를 새로 붙이지 않습니다.

## 참고

- 운영 안내(예약 작업 시각, 고장 확인): `docs/operations.md`
- 설계·계획 문서: `docs/superpowers/specs/`, `docs/superpowers/plans/`
- 짝 레포: Marcus30712/Contact-Center-Management (CX 2회차 학습 사이트)
