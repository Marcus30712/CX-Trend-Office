# 링크드인 글 초안 설계 (LinkedIn drafts)

날짜: 2026-12-11 · 상태: 사장님 승인 (팝업 "이대로 진행")

## 왜
수익화 첫 단계는 돈을 들이지 않고 **수요를 확인**하는 것이다. 링크드인에 영어 글을 꾸준히 올려 해외 채용 담당자·BPO 업계 사람들의 반응을 본다. 오피스가 이미 매주 모으는 소식으로 **자연스럽고 짧은 영어 초안**을 만들어 올리는 수고를 줄인다.

## 목표
- 토요일 주간 보고 때 봇이 영어 링크드인 초안 2개를 쓴다: `insight`(이번 주 흐름 하나에 대한 생각) 1개, `question`(업계 사람들에게 던지는 질문) 1개. 주중 두 번 나눠 올린다.
- '아이디어'에 `LinkedIn` 탭(만들 거리 · X 글 · LinkedIn). 주인 휴대폰에서만 열린다(X 글과 같은 열쇠).
- 초안마다 단어 수와 **복사하고 LinkedIn 열기** 버튼.
- '최근에 모은 소식'(주인만): X 버튼 옆 `LinkedIn` 버튼 — 영어 제목으로 짧은 틀을 복사하고 연다. 영어 번역이 없는 소식에는 숨긴다.

## 하지 않을 것
- 자동 게시(링크드인 API): 서버·OAuth·앱 심사가 필요하다.
- 비공식 본문 미리 채우기 주소(`feed/?shareActive=true&text=`): 공식이 아니라 언제 깨질지 모른다.
- 한국어 링크드인 글, 브리핑마다 초안.

## 실패로 볼 것
- 주인의 경험을 지어낸 글. 소식에 없는 숫자. 상투어 범벅의 'AI가 쓴 티'가 나는 글. 공개 화면에 초안이 보임.

## 방식
| 방식 | 판단 |
|---|---|
| **복사 + 공식 공유 창 열기 (채택)** | 공식 `https://www.linkedin.com/sharing/share-offsite/?url=<원문>`은 주소만 넘긴다. 본문은 클립보드에 복사해 두고 붙여넣는다. 원문 링크 미리보기가 붙는다. |
| 비공식 text 미리 채우기 | 편하지만 공식 아님 → 뺌 |
| API 자동 게시 | 서버·심사 필요 → 뺌 |

## 설계

### 초안 모양과 저장
- 봇이 저장소 밖 임시 파일에 `[{ "text", "url", "itemId", "kind": "insight"|"question" }, …]` 2개를 쓰고 `node tools/seal-linkedin.mjs <파일> --report <TODAY-weekly>`로 잠근다 → `data/linkedin/<보고서 id>.json` (`{ id, reportId, date, sealed }`, X 글과 같은 열쇠·방식).
- 지시문 `bots/linkedin.md`, `bots/weekly.md`에 한 단계 추가. 세 번 고쳐도 검사를 통과하지 못하면 건너뛴다(보고서는 올린다).

### 말투 규칙 (도구가 검사, `lib/linkedin.js`의 `checkLinkedinDrafts`)
- 주간 보고는 정확히 2개, `insight` 1 + `question` 1.
- 영어만 (한글 0자). "Boss" 금지 (주인의 목소리).
- 본문 60~120단어 (해시태그 줄 제외). 첫 줄 150자 이하. 빈 줄로 나뉜 문단 2~4개.
- 끝 줄은 해시태그 1~3개만 (`#CustomerExperience` 같은 낱말).
- 이모지 1개 이하.
- 상투어 금지 목록: `in today's fast-paced world`, `game-changer`, `game changer`, `delve`, `let that sink in`, `i'm thrilled`, `excited to share`, `unlock`, `revolutionize`, `landscape`, `paradigm shift`, `synergy`, `navigate the`, `in the ever-evolving`.
- `question` 글은 물음표로 끝나는 문장이 하나 이상.
- 경험담처럼 보이는 1인칭 문장(`I remember`, `when I was`, `in my experience`, `I've seen`, `I once`, `back when I`)은 `[one line from my experience]` 빈칸 없이 쓰면 오류.
- 본문의 숫자는 근거 소식(제목·요약, 한국어 원문 또는 영어 번역)에 있는 값이어야 한다 (만·억 바꿈 인정, `lib/i18n.js`의 숫자 규칙 재사용).
- 본문에 주소를 쓰지 않는다. 주소는 `url` 칸 (복사할 때 끝에 붙인다). `itemId`는 그 주간 보고가 인용한 소식.

### CX 2회차 연결 (사장님 추가 요청)
- `config/office.json`의 `replay`에 CX 2회차 운영 페이지 12곳 목록(id, 경로, 영어 이름, 종류 `lab`|`guide`, 주제 낱말).
- insight 초안에만, 그 주 흐름과 맞을 때만 `"replay": "<id>"`를 붙인다 (억지로 붙이지 않음, 주에 많아야 1개). 복사할 때 해시태그 앞에 한 줄: lab → `I built a small practice lab for this: <주소>`, guide → `I wrote a short step-by-step guide on this: <주소>`.
- 주소는 `https://marcus30712.github.io/Contact-Center-Management/<경로>/?lang=en`. CX 2회차는 `?lang=en`이면 영어로 열고 저장하도록 같이 고친다(그 저장소 LOG 127).
- 검사: `replay`는 목록에 있는 id, insight에만, 초안 2개 중 많아야 1개.

### 해외 + 한국 근거 2건 (사장님 추가 요청, LOG 31)
- 초안마다 근거 2건: `itemId`·`url`(해외 소식)과 `krItemId`·`krUrl`(한국 소식 = 한국 시장 봇 `bot: "korea"`이 모은 소식). 둘 다 그 주간 보고가 인용한 소식.
- 2건짜리는 80~140단어. 숫자는 두 소식을 합친 글에 있는 값이어야 한다.
- 복사 글 끝: 해외 주소, 바로 아래 줄에 `<한국 주소> (Korean)`. 미리보기 카드는 해외 주소로 뜬다(공유 창 주소도 해외 것).
- 짝이 없는 주는 `krItemId` 없이 1건(예전 모양, 60~120단어)도 통과.
- 화면 카드에 근거 링크 2줄.

### 화면
- `#/ideas/linkedin` 탭. 열쇠가 없으면 X 글과 같은 잠금 안내.
- 초안 카드: 본문(빈칸 강조), 단어 수 `N words`, 근거 소식 링크, 버튼 `복사하고 LinkedIn 열기`(`<a href=share-offsite target=_blank data-li-text>` — 누르면 복사, 링크드인 새 창). 복사가 막힌 브라우저는 X 글처럼 글 상자를 보여 준다.
- 최근에 모은 소식(주인만): 영어 제목이 있을 때 `LinkedIn` 버튼, 복사 글은 `<영어 제목>\n\n[one line from my experience]\n\n<url>\n\n#CustomerExperience #ContactCenter`.
- 화면 글자는 한국어·영어 두 벌(`copy.js`).

### 저장 장치·검사·목록
- `data/linkedin/`은 `index.json`의 `linkedinFiles`, 오프라인 저장 목록, `validate`의 허용 경로·모양 검사(짝 보고서 존재)에 들어간다.

## 성공의 증거
- 시험: 검사 규칙 하나하나(통과·실패 예), 단어 수, 공유 주소, 잠그기 도구, 목록·검사, 화면(탭·잠금·카드·버튼·영어 제목 없을 때 숨김), 기존 시험 전부.
- 화면 점검: 열쇠로 연 LinkedIn 탭과 버튼.

## 구현자에게 맡긴 것
- 지시문의 예시 문장, 단어 세는 세부(하이픈 낱말 하나로), 카드 꾸밈.
