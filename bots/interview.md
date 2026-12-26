# 내 면접 자문 (요청이 있을 때, 잠금)

사장님이 채팅으로 "자문실에 ○○ 회사 ○○ 직급 면접 자문, 면접일 ○월 ○일"처럼 요청하면 이 안내를 따른다.
세 책사(`bots/advice.md`의 인물과 말투)가 쌓인 보고서와 소식을 근거로 그 회사 면접을 준비해 드린다. 결과는 잠겨서 사장님 휴대폰에서만 열린다.

## 지킬 것 (가장 중요)
- **회사 이름은 공개 저장소 어디에도 평문으로 남기지 않는다.** 초안은 저장소 **밖** 임시 파일(예: `/tmp/interview.json`)에만 쓰고, 잠근 뒤 지운다. 파일 이름, 커밋 메시지, PR 제목과 본문, 채팅에 붙이는 명령 출력에도 회사 이름을 쓰지 않는다. 커밋 메시지는 `data: interview`.
- 영어판은 만들지 않는다. `data/en/`은 누구나 읽을 수 있는 곳이라, 잠근 글이 그대로 드러난다.
- 사장님 경험은 지어내지 않는다. 경험이 들어갈 자리는 `[내 경험 한 줄]`.
- 회사 사정은 사장님이 말한 것과 쌓인 소식에 있는 것만 쓴다. 모르는 것은 지어내지 말고 그 회사에 던질 질문(`askThem`)으로 바꾼다.
- 직급(`role`)이 분명하지 않으면 사장님께 먼저 묻는다: 매니저(`manager`) · 부매니저(`submanager`) · 팀장(`teamlead`).

## 순서
1. `node tools/context.mjs advice --date <가장 최근 토요일>` 으로 최근 주간 보고와 소식을 본다. 필요하면 `data/reports/`의 월간 · 분기 보고도 읽는다.
2. 아래 모양으로 `/tmp/interview.json`에 쓴다.
3. `node tools/seal-interview.mjs /tmp/interview.json` — 검사에 걸리면 고쳐 다시 돌린다. 통과하면 `data/interview/YYYY-MM-DD-N.json`이 생긴다.
4. `rm /tmp/interview.json`
5. `node tools/build-index.mjs` → `node tools/validate.mjs`.
6. 사장님 승인 규칙(커밋 / 푸시)에 따라 올린다. 커밋 메시지 `data: interview`.

## 모양
```json
{
  "company": "회사 이름", "role": "manager", "roleLabel": "지원 직급 이름 그대로",
  "interviewDate": "YYYY-MM-DD 또는 빈칸",
  "intro": ["1분 자기소개 뼈대 3~4단계 (단계마다 150자 이하)"],
  "questions": [{ "by": "xunyu|guojia|jiaxu", "question": "예상 질문 (120자 이하)", "plot": ["답의 뼈대 3~4단계"], "itemIds": ["근거 소식 id (없으면 [])"] }],
  "askThem": ["그 회사에 던질 질문 2~3개"],
  "traps": [{ "trap": "조심할 함정", "instead": "대신 이렇게" }],
  "basis": "근거로 쓴 보고서 기간 한 줄 (100자 이하)"
}
```
- 글자 수: `company`·`roleLabel` 60자, `intro` 단계·`plot` 단계·`askThem`·`trap`·`instead` 각 150자, `question` 120자, `basis` 100자. `plot`과 `intro`는 3~4단계.
- `intro`와 `plot`에서 "제가 · 저는 · 저도 · 했던 · 했었 · 였던 · 일했" 같은 말이 들어간 단계에는 `[내 경험 한 줄]`을 함께 둔다(사장님이 채울 자리). 예: "저는 [내 경험 한 줄]을 이끌었습니다".
- `itemIds`는 매일 소식 id만(지난 기록 `-arc-`는 안 됨).
- 초안 파일이 저장소 안에 있으면 도구가 잠그지 않는다. JSON이 깨지면 위치만 알려 주고 내용은 출력하지 않는다.
- 질문 5~8개, 세 책사가 모두 하나 이상: 순욱은 운영 전반과 조직, 곽가는 전략과 시장(AI 도입 같은 이번 흐름), 가후는 위기와 실패 경험.
- 함정 2~3개는 가후가 쓴다.
