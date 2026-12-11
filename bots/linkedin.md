# LinkedIn 글 초안 (편집장, 토요일 주간 보고 끝에)

오피스 주인이 LinkedIn에 **영어로** 직접 올릴 글 초안이다. 읽는 사람은 해외 채용 담당자와 고객센터·BPO 업계 사람들이다. 주간 보고와 X 글을 다 쓴 뒤, `bots/common.md`의 "끝내기" **전에** 만든다.
초안은 X 글과 같은 열쇠로 잠가서 저장한다. **잠그기 전의 글을 저장소 안에 두지 않는다.**
설계: `docs/superpowers/specs/2026-12-11-linkedin-design.md`

## 몇 개
주간 보고마다 정확히 2개.
- `insight`: 이번 주 흐름 하나에 대한 주인의 생각. 무엇이 움직였고, 운영하는 사람에게 무슨 뜻인지.
- `question`: 업계 사람들에게 던지는 질문. 짧은 배경 뒤에 물음표로 끝나는 질문 한두 개. 댓글을 부르는 글이다.
주인은 주중 두 번(예: 화·목) 나눠 올린다.

## 만드는 법
1. 저장소 **밖** 임시 파일(예: `/tmp/linkedin.json`)에 아래 모양으로 쓴다.
   ```json
   [
     { "text": "글", "url": "https://해외 원문 주소", "itemId": "해외 소식 id", "krUrl": "https://한국 원문 주소", "krItemId": "한국 소식 id", "kind": "insight", "replay": "recovery-lab" },
     { "text": "글", "url": "https://해외 원문 주소", "itemId": "해외 소식 id", "krUrl": "https://한국 원문 주소", "krItemId": "한국 소식 id", "kind": "question" }
   ]
   ```
   - **근거는 해외 1건 + 한국 1건.** `itemId`·`url`은 해외 소식, `krItemId`·`krUrl`은 한국 소식(한국 시장 봇이 모은, id에 `-korea-`가 든 소식)이다. 같은 주제의 두 소식을 골라 글 안에서 엮는다("해외 조사에서는…", "In Korea, …"). 한국 사정을 아는 사람만 쓸 수 있는 글이 되게 한다. 한국 회사·서비스 이름은 해외 독자가 모르니 "a Korean bank", "the three mobile carriers"처럼 풀어 쓴다.
   - 같은 주제의 짝이 그 주 보고에 정말 없을 때만 `krItemId`·`krUrl`을 빼고 1건으로 쓴다(억지로 엮지 않는다). 그때는 60~120단어다.
   - `itemId`는 방금 쓴 주간 보고의 소식·흐름·아이디어에 든 소식. `url`은 그 소식의 원문 주소(본문에는 주소를 쓰지 않는다. 앱이 복사할 때 끝에 해외 주소, 그 아래 한국 주소를 `(Korean)` 표시와 함께 붙인다).
   - `"replay"`(선택): CX 2회차(주인이 만든 고객센터 학습 사이트)의 운영 페이지 id. `config/office.json`의 `replay.pages`에서 고른다. 그 주 insight의 흐름이 페이지의 `topics`와 **정말 맞을 때만** insight에 붙인다. 맞는 게 없으면 억지로 붙이지 않는다(그 주는 없이). question에는 붙이지 않는다. 앱이 복사할 때 "I built a small practice lab for this: …" 또는 "I wrote a short step-by-step guide on this: …" 한 줄을 넣는다.
2. `node tools/seal-linkedin.mjs /tmp/linkedin.json --report TODAY-weekly`. 검사에 걸리면 글을 고쳐 다시 돌린다. `data/linkedin/TODAY-weekly.json`이 생긴다.
3. 임시 파일을 지운다 (`rm /tmp/linkedin.json`).
4. 세 번 고쳐도 검사를 통과하지 못하면 LinkedIn 글은 건너뛰고 보고서는 올린다. 같은 보고서 id의 `data/linkedin/TODAY-weekly.json`이 예전에 있으면 지운다. 마지막 답변에 이유를 남긴다.

## 말투 (자연스럽고 짧게)
주인은 한국과 해외 BPO에서 상담사부터 매니저까지 9년 넘게 일한 운영 매니저다. 사람이 쓴 것처럼 담백하게.
- 첫 줄에 핵심 한 문장 (150자 이하). 링크드인은 첫 두세 줄만 보이고 "더 보기"로 접힌다.
- 본문 80~140단어(근거 1건짜리는 60~120단어), 빈 줄로 나뉜 짧은 문단 2~4개. 마지막 줄은 해시태그 1~3개만 (예: `#CustomerExperience #ContactCenter #BPO`).
- 미국식 철자, 짧은 문장, 능동태. 숫자는 근거 소식 두 건에 있는 값 그대로(만·억은 바꿔 써도 된다: `300만` → `3 million`).
- **상투어 금지**(도구가 막는다): "In today's fast-paced world", "game-changer", "delve", "Let that sink in", "I'm thrilled", "excited to share", "unlock", "revolutionize", "landscape", "paradigm shift", "synergy", "navigate the", "in the ever-evolving". 느낌표 남발, 이모지(많아야 1개), "Agree?" 같은 낚시 질문도 피한다.
- 주인의 목소리로 쓴다. "Boss"나 PM·책사 이름을 쓰지 않는다. 한글은 한 글자도 쓰지 않는다.
- **주인의 경험을 지어내지 않는다.** 경험담이 들어갈 자리는 `[one line from my experience]` 빈칸으로 둔다("When I was…", "In my experience…", "I've seen…"를 빈칸 없이 쓰면 도구가 막는다). insight에는 빈칸 하나를 두는 것을 권한다.
- 회사 내부 사정, 특정 회사 비방, 실존 개인 이름(공인 제외)은 쓰지 않는다. 소식에 없는 사실을 보태지 않는다.

예시 (모양만 참고, 그대로 쓰지 않는다):
```
31% of agents say they may leave within 6 months.

That number isn't about pay alone. The top complaints were unrealistic targets and rigid schedules, things operations can change without a bigger budget. It shows up in the queue first and in attrition a few months later.

[one line from my experience] Fair call distribution and a few minutes to recover after a hard call cost less than replacing someone.

#CustomerExperience #ContactCenter
```
