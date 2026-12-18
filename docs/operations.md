# 운영 안내

CX 트렌드 오피스를 운영하고 고칠 때 보는 문서입니다. 서비스 소개는 [README](../README.md)에 있습니다.

## 오피스 구성

- 조사팀 봇 5명(AI·자동화 이소라, 운영·WFM 김지윤, 사람·코칭 박민지, 한국 시장 최은진, 글로벌 BPO 사라 젠슨)의 보고를 **민소민 PM**이 모아 사장님께 통합 보고합니다.
- **자문단**: 조조 진영 책사 3인방(순욱 기획조정실장, 곽가 전략기획팀장, 가후 위기관리팀장)이 조사팀과 PM의 보고를 읽고 자문합니다. 매주 토요일 공개 자문(`bots/advice.md`, `data/advice/`)과, 요청이 있을 때의 잠긴 면접 자문(`bots/interview.md`, `data/interview/`)이 있습니다. 화면은 아래 메뉴의 **자문실**입니다.
- 민소민 PM과 조사팀 그림은 사용자가 제공한 그림에서 잘라 쓴 것입니다(`assets/pm/`, `assets/team/`). 세 책사 그림도 사용자가 준 그림에서 잘랐습니다(`assets/team/xunyu.jpg`, `guojia.jpg`, `jiaxu.jpg`).
- 봇 데이터는 `data/` 폴더에만 자동으로 올라갑니다 (예약 작업이 묻지 않고 main에 올림). 화면 코드 등 그 밖의 변경은 사용자 승인 후 PR로 합칩니다.
- 봇이 따르는 규칙은 `bots/` 폴더에 있습니다. 공통 규칙은 `bots/common.md`, 매일 먼저 둘러볼 출처 목록은 `bots/sources.md`입니다.
- 글로벌 BPO 소식에는 대륙 꼬리표(`regions`: 아시아·태평양, 미주, 유럽, 중동·아프리카)가 붙습니다. 대륙 목록은 `config/office.json`의 `regions`입니다.

## 예약 작업과 고장 확인

- 페이지 주소: https://marcus30712.github.io/CX-Trend-Office/
- 예약 작업 (Claude 예약 작업, 서울 시간, 자동 승인):
  - 매일 06:43 — 매일 수집 (`bots/collect.md`)
  - 월~금 08:47 — 브리핑 (`bots/briefing.md`)
  - 토 08:52 — 주간 트렌드 (`bots/weekly.md`)
  - 토 09:41 — 책사 자문 (`bots/advice.md`)
  - 매월 1일 08:56 — 월간 보고 (`bots/monthly.md`)
  - 1·4·7·10월 1일 09:38 — 분기 보고 (`bots/quarterly.md`)
  - 토요일 주간 보고 끝에 영어 LinkedIn 초안 2개(`bots/linkedin.md`)를 X 글과 같은 열쇠로 잠가 `data/linkedin/`에 둡니다. 주인 휴대폰의 '아이디어 → LinkedIn' 탭에서 '복사하고 LinkedIn 열기'로 올립니다(링크드인 공유 창은 본문을 채워 주지 않아 붙여 넣기 한 번이 필요). CX 2회차 페이지 목록은 `config/office.json`의 `replay`.
  - **지금은 꺼 둠(2026-12-13).** `config/office.json`의 `linkedin.enabled`가 `false`면 소식 카드의 LinkedIn 버튼과 아이디어 화면의 LinkedIn 탭이 보이지 않고, 주간 봇도 초안을 쓰지 않는다. `true`로 바꾸면 다시 켜진다. 이미 잠가 둔 초안(`data/linkedin/`)은 그대로 남는다.
  - 매일 09:23, 15:23, 21:23 — CX 오피스 – 영어 번역 (`bots/translate.md`): 영어가 없거나 원본이 바뀐 글을 한 번에 25개까지 `data/en/`에 번역. 영어 화면은 번역이 오기 전까지 한국어 원문에 "Translation coming soon"을 붙여 보여 줍니다. `node tools/translate-todo.mjs`로 남은 일을, `node tools/validate.mjs --strict-en`으로 빠진 번역을 볼 수 있습니다.
- 고장 확인: 홈 위쪽에 "최근 수집 없음" 노란 띠가 뜨면 26시간 넘게 수집이 안 된 것입니다. 저장소 커밋 목록에서 `data: collect` 커밋이 이어지는지 보고, Claude 예약 작업 목록에서 마지막 실행 결과를 확인합니다.
- 주제·산업을 늘리려면 `config/office.json`과 `bots/collect.md`의 목록에 함께 **추가**합니다. 이미 있는 산업·봇 id는 지우거나 바꾸지 마세요. 예전 소식이 그 id를 쓰고 있어서, 지우면 검사기가 모든 업로드를 막습니다. 더 쓰지 않을 산업은 `bots/collect.md`에서만 빼면 됩니다.

## 지난 기록 (2026년 1월~11월)

- 지난 소식은 `data/archive/items/YYYY-MM.json`, 돌아보기는 `data/reports/YYYY-MM-review.json`(월간)과 `YYYY-qN-review.json`(분기)입니다. 안내서는 `bots/archive.md`입니다.
- 매일 소식과 따로 두어 브리핑 범위, 산업 서랍, 흐름 세기에 섞이지 않습니다. 화면에서는 보고서 목록에 "지난 기록" 표시와 함께 보입니다.
- 한 번 도는 예약 작업 6개가 12월 8일~13일 오후 2시 17분(서울)에 두 달씩 채웁니다. 실패한 날이 있으면 그 달만 다시 돌립니다.

## X 글 초안 (주인 전용)

- **지금은 꺼 둠(2026-12-18).** `config/office.json`의 `xPosts.enabled`가 `false`면 아이디어 화면의 X 글 탭이 보이지 않고(`#/ideas/x` 주소도 만들거리로 감), 브리핑·주간 봇도 X 초안을 쓰지 않는다. 조사원 화면 소식의 **X에서 쓰기** 버튼과 설정의 X 글 열쇠는 그대로다. `true`로 바꾸면 다시 켜진다. 이미 잠가 둔 초안(`data/posts/`)은 그대로 남는다.

- 아이디어 화면에 탭이 두 개입니다: **만들거리**(보고서 아이디어)와 **X 글**(주인이 X에 올릴 짧은 글 초안).
- 브리핑은 2개, 주간 보고는 3개를 씁니다. 안내서와 말투는 `bots/x-posts.md`입니다.
- 초안은 공개 저장소에 그대로 두지 않고 잠가서 `data/posts/<보고서 id>.json`에 둡니다. 봇은 공개 열쇠(`config/office.json`의 `postsKey`)로 잠그기만 하고, 여는 열쇠는 주인의 휴대폰(설정 → X 글 열쇠)에만 있습니다. 열쇠가 없으면 X 글 탭은 "이 칸은 오피스 주인만 볼 수 있어요"만 보입니다.
- 잠그기 전 검사(`tools/seal-posts.mjs`): 개수, X 글자 수 280(한글 2, 주소 23), 끝 해시태그 `#고객센터 #고객경험`, 근거 소식, "사장님" 금지, 경험담 자리는 `[내 경험 한 줄]`로 비우기. `validate.mjs`는 잠긴 파일의 모양과 짝 보고서만 봅니다.
- 여는 열쇠를 잃어버리면 지난 초안은 다시 열 수 없습니다. 새 열쇠 한 쌍을 만들고(`lib/seal.js`의 `makeKeyPair`) `postsKey`를 바꾸면 그 뒤 초안부터 새 열쇠로 열립니다.

## 내 면접 자문 (주인 전용)

- 채팅으로 회사, 직급(매니저 · 부매니저 · 팀장), 면접 날짜를 알려 주면 `bots/interview.md`대로 세 책사가 면접 자문을 씁니다: 1분 자기소개 뼈대, 예상 질문과 답의 뼈대, 그 회사에 던질 질문, 조심할 함정.
- 초안은 저장소 밖에서 쓰고 `tools/seal-interview.mjs`가 검사한 뒤 X 글과 같은 공개 열쇠로 잠가 `data/interview/YYYY-MM-DD-N.json`에 둡니다. 잠긴 칸 밖에는 `id`, `date`, `sealed`만 남고(검사가 확인), 회사 이름은 파일 이름 · 커밋 메시지 어디에도 쓰지 않습니다.
- 자문실 **내 면접** 탭에서 X 글 열쇠로 열립니다. 면접일이 가까운 순서로 보입니다.

## 설정 화면과 오프라인

부를 이름(민소민 PM의 호칭, 이 휴대폰에만 저장), 화면(시스템·밝게·어둡게), 오피스 현황(마지막 수집, 다음 예정 시각, 산업별 소식 수), 사용법 다시 보기, 업데이트(화면 버전과 업데이트 확인 버튼), 오프라인 준비 상태, 홈 화면에 추가 안내, 버전과 출처. 개인 설정은 브라우저(localStorage)에만 저장되고 어디로도 보내지 않습니다.

- 업데이트: 화면 버전은 화면 저장본 이름(`cxto-<해시>`)의 해시입니다. 화면 파일이 바뀌면 값도 바뀝니다. 버튼을 누르거나, 앱을 다시 띄울 때(30분에 한 번) 새 `sw.js`를 확인하고, 새것이 있으면 받은 뒤 한 번 새로고침합니다.
- 오프라인: `sw.js`가 화면 파일을 미리 저장하고, 데이터는 인터넷을 먼저 시도한 뒤 안 되면 저장본(데이터가 있는 최근 30일치)을 보여 줍니다.
- **화면 파일(app/, lib/, assets/, config/, index.html, manifest)을 바꾸면 `git add` 한 뒤 `python3 tools/sw_list.py`를 꼭 다시 실행**해 `sw.js`를 새로 만듭니다(직접 고칠 곳은 `sw.js.template`). `npm test`가 최신인지 검사합니다.
- 앱 아이콘: `python3 tools/make_icons.py` (민소민 얼굴에서 생성).
- 민소민 PM 장면 그림: `python3 tools/crop_pm.py <스티커판.jpg> <대표 그림.jpg>`.
- 조사팀 얼굴: `python3 tools/crop_team.py <캐릭터 카드 4명.jpg> [글로벌 담당 카드.jpg]` (사용자가 준 카드 그림에서 얼굴만 잘라 `assets/team/`에 저장, 원본은 올리지 않음).

## 개발

- 테스트: `npm test`
- 화면 확인(휴대폰 폭 스크린샷): `python3 tests/screens.py [데이터 폴더]`
- 데이터 검사·목차: `node tools/validate.mjs`, `node tools/build-index.mjs`

## 카드뉴스

- README의 카드 5장(`docs/img/card-ko-01.png`~`05.png`, 가로 1600, 세로 1000)은 Claude 디자인 캔버스 "CX 트렌드 오피스 카드뉴스"에서 만들어 그림으로 내보낸 것입니다.
- 앱 화면이나 담당자가 바뀌면 캔버스에서 카드를 고친 뒤 그림 파일을 바꿔 넣습니다.
- 영어 README의 카드 5장(`docs/img/card-en-01.png`~`05.png`)은 한국어 카드와 같은 틀에 글을 영어로 바꾸고, 영어 화면(`?lang=en`)과 CX 2회차 실험실 영어 화면을 캡처해 넣어 만든 것입니다. `npm test`가 카드 파일과 README 길이를 확인합니다.
