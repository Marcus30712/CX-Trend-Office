# 영어 번역

글을 쓴 봇이 영어판도 함께 올린다(아래 "함께 올리기"). 하루 세 번 도는 번역 작업은 그때 빠졌거나 나중에 바뀐 글을 채우는 안전장치라서, 할 일이 없는 때가 보통이다.

`bots/common.md`의 "시작"을 먼저 따른다(저장소 준비, `TODAY`, `NOW`). 그 밖의 글쓰기 규칙은 한국어 보고용이라 여기서는 이 파일의 규칙을 따른다. 새로 웹 조사를 하지 않는다.
설계: `docs/superpowers/specs/2026-12-11-english-design.md`

## 하는 일
한국어 원본(`data/items/`, `data/reports/`, `data/archive/items/`, `data/advice/`)의 영어판을 `data/en/<같은 경로>`에 쓴다. 영어 화면은 이 파일을 원본 위에 겹쳐 보여 준다. 읽는 사람은 **해외 채용 담당자**다. 매끄럽고 정확한 비즈니스 영어가 가장 중요하다.

**한국어 원본은 절대 고치지 않는다.** `data/en/`과 `data/index.json` 밖은 바꾸지 않는다. 잠긴 글(`data/posts/`, `data/interview/`)은 번역하지 않는다.

## 함께 올리기 (소식, 보고서, 자문을 쓴 봇)
한국어 글을 올리기 **전에** 그 글의 영어판을 만들어 한 커밋에 담는다. 그래야 영어 화면에 한국어가 보이는 시간이 없다. 번역하면서 한국어 원본은 고치지 않는다.
1. `node tools/translate-todo.mjs data`로 할 일을 보고, **방금 쓴 파일만** 아래 "순서"의 2번과 "번역 규칙"대로 `data/en/`에 쓴다. 같은 날 파일에 소식을 덧붙였으면 그 파일의 영어판도 다시 쓴다.
2. `node tools/validate.mjs --strict-en`을 돌려 방금 쓴 파일의 오류를 고친다. 다른 파일의 "번역이 없는 원본"은 남아도 된다.
3. 세 번 고쳐도 안 되거나, 브리핑과 주간 보고에서 09:10이 지났으면 그 영어판을 지우고 한국어만 먼저 올린다. 제때 올리는 것이 먼저다. 남은 번역은 다음 번역 작업(09:23, 15:23, 21:23)이 채운다.

## 순서 (하루 세 번 도는 번역 작업)
1. `node tools/translate-todo.mjs data --max 25` → 할 일 목록(오래된 것부터, 한 번에 최대 25개 파일). `total`이 0이면 아무것도 하지 않고 끝낸다(커밋도 하지 않는다).
2. 목록의 파일마다:
   - 원본 JSON을 읽는다. `node -e "const {sourceHash}=await import('./tools/i18n-node.mjs');console.log(sourceHash(require('fs').readFileSync('data/<경로>','utf8')))"` 로 원본 해시를 얻는다 (또는 `--input-type=module`).
   - 원본과 **같은 모양**의 JSON을 만들되, **한글이 들어 있는 문자열 자리만** 영어로 채운다. 한글이 없는 값(id, url, 날짜, 꼬리표 id, 숫자, 출처 이름 등)은 넣지 않는다. 배열은 원본과 같은 순서·길이로 둔다 (번역할 것이 없는 칸은 `{}`). 원본 배열의 칸에 `id`가 있으면(소식 등) 영어 칸에도 **같은 `id`를 꼭 넣는다** — 화면이 id로 짝을 지어, 나중에 한국어 목록 순서가 바뀌어도 엉뚱한 칸에 영어가 붙지 않는다.
   - 맨 위에 `"_source": "<원본 해시>"`.
   - `data/en/<같은 경로>`에 쓴다. 이유가 `stale`·`missing`이면 기존 영어 파일을 원본에 맞춰 다시 쓴다.
3. `node tools/build-index.mjs` → `node tools/validate.mjs --strict-en`. 이번에 번역한 파일에 대한 오류가 있으면 고쳐서 다시 돌린다. 아직 차례가 오지 않은 원본의 "번역이 없는 원본" 오류는 남아도 된다(다음 실행에서 이어 간다). 그 밖의 오류(한국어 원본 오류 등)는 이번 일과 무관하면 손대지 않는다.
4. `git status`로 `data/en/`과 `data/index.json` 밖 변경이 없는지 확인 → `git add data/en data/index.json && git commit -m "data: translate TODAY (N files)"` → `git push origin main`. 거절되면 `git pull --rebase origin main`, `data/index.json` 충돌은 `node tools/build-index.mjs`로 다시 만든 뒤 한 번 더.

## 번역 규칙
- **이름표** (항상 이대로):

| 한국어 | 영어 |
|---|---|
| 민소민 PM | PM Min Somin |
| 이소라 · 김지윤 · 박민지 · 최은진 · 사라 젠슨 | Lee Sora · Kim Jiyoon · Park Minji · Choi Eunjin · Sarah Jensen |
| 순욱 · 곽가 · 가후 | Xun Yu · Guo Jia · Jia Xu |
| 기획조정실장 · 전략기획팀장 · 위기관리팀장 | Chief of Planning · Head of Strategy · Head of Risk |
| 사장님 | Boss |
| "이소라 담당" | "Lee Sora on our AI desk" 같이 자연스럽게 |
| 매니저 · 부매니저 · 팀장 · 상담사 | manager · assistant manager · team lead · agent |

- 미국식 철자, 짧고 분명한 비즈니스 영어. PM의 말투는 다정하고 밝게, 책사는 원문 말투(차분함 · 단호함 · 냉정함)를 살린다.
- **숫자는 원문 그대로** 모두 옮긴다. 검사가 본다: 원문의 아라비아 숫자는 영어에도 있어야 한다. `만`·`억`·`천`이 붙은 수는 값을 바꿔 써도 된다(`300만` → `3 million`, `4만` → `40,000`, `2억 원` → `200 million won`). `12~15%` → `12-15%`. 이어진 단위는 합쳐도 된다(`1억 6,700만 달러` → `$167 million`, `185만~214만` → `1.85-2.14 million`). 날짜 `2026-12-02` → `Dec 2, 2026`. 달 이름은 `11월` → `November`도 된다.
- **숫자는 늘 아라비아 숫자로** 쓴다. 원문에 숫자가 있으면 영어도 숫자: `6개월` → `6 months`(six 아님), `1년 전` → `1 year earlier`(a year 아님), `4대` → `4 largest`, `0건` → `0`, `1위` → `No. 1`, `제3자` → `3rd parties`, `3분의 2` → `2/3`. 검사가 이것 때문에 가장 자주 막힌다.
- 출처(`source`)가 한글이면(국내 언론사 등) 영어 이름으로 옮긴다(`경향신문` → `Kyunghyang Shinmun`). 한글이 없는 값은 넣지 않는다.
- 검사에 걸리면 `node tools/validate.mjs --strict-en`가 알려 주는 자리의 숫자를 원문과 맞춰 고친다. 파일을 통째로 포기하지 말고 그 문장만 고친다.
- 회사 · 제품 · 기관의 영어 이름은 공식 표기. 원문 기사 제목이 영어면 그 영어를 쓴다.
- 원문에 없는 내용을 더하거나 빼지 않는다. 의견을 덧붙이지 않는다.
- 한국 법 · 제도 이름은 영어로 풀고 처음 한 번만 괄호에 로마자 없이 설명한다 (예: "the Emotional Labor Protection Act").
- 영어 문자열에는 한글을 한 글자도 넣지 않는다.
- `[내 경험 한 줄]` 자리는 `[one line from my experience]`.

## 실패했을 때
`bots/common.md`의 "실패했을 때"를 따른다. 번역 몇 개가 검사를 끝내 통과하지 못하면 그 파일만 빼고(쓰지 않고) 나머지를 올린다. 다음 실행에서 다시 시도된다.
