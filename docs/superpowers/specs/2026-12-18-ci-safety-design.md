# 자동 검사(CI)와 Claude 안전 설정 — 짧은 설계

2026-12-18 · 두 레포(CX-Trend-Office, Contact-Center-Management)에 같은 방식으로 넣습니다.

## 왜
- 사용자는 프로그래머가 아니어서, Claude가 시험을 빠뜨리거나 위험한 git 명령을 써도 알아채기 어렵습니다. 글로 적은 규칙 대신 GitHub와 설정이 막도록 합니다.

## 목표
- PR이 열리거나 `main`이 바뀔 때마다 전체 시험이 자동으로 돕니다. 실패하면 빨간 X와 GitHub 메일로 알립니다.
- CX-Trend-Office는 봇이 `main`에 바로 올리는 데이터도 `validate.mjs`로 검사합니다.
- Claude가 `.env`를 읽거나, 강제 푸시하거나, `git reset --hard`를 쓰지 못하게 합니다.
- Claude가 파일을 바꿨다면 끝내기 전에 전체 시험을 돌립니다.

## 하지 않는 것
- 실패해도 합치기를 막지 않습니다(사용자 선택 "알려만 주기"). 봇의 `main` 직접 올리기는 그대로입니다.
- 브라우저 화면 점검(Playwright)은 처음에는 CI에 넣지 않습니다.

## 접근 방법
1. **알려만 주기 (선택함)**: GitHub Actions가 결과만 표시. 봇 흐름과 부딪히지 않고, "푸시" 전 시험 통과 규칙이 이미 있음.
2. 합치기 막기: 브랜치 보호 규칙으로 빨간 PR을 못 합침. 봇의 `main` 직접 올리기 예외를 따로 열어야 해서 복잡.

## 만드는 것
- `.github/workflows/test.yml`: `push`(main)·`pull_request`에서 Node 22로 시험.
- `.claude/settings.json`: deny 규칙(`.env` 읽기, `git push --force`/`-f`, `git reset --hard`)과 Stop 훅.
- `scripts/check.sh`: Stop 훅이 부르는 스크립트. 바뀐 파일이 없으면(작업 트리가 깨끗하고 `origin/main`과 같으면) 바로 끝. 바뀌었으면 전체 시험과 `node tools/validate.mjs`를 돌리고, 실패하면 종료 코드 2로 Claude에게 알림. 같은 Stop에서 이미 한 번 막았다면(`stop_hook_active`) 다시 막지 않아 끝없이 도는 것을 피함.

## 알려진 한계
- deny 규칙은 Claude가 보통 쓰는 모양의 명령만 막습니다(예: `git -C . push --force`는 못 막음). 보안 장벽이 아니라 실수 방지입니다.
- Claude 세션이 레포 바깥 폴더에서 시작되면 레포의 `.claude/settings.json`이 읽히지 않을 수 있습니다. 그때는 CI가 마지막 그물입니다.
