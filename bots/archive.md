# 지난 기록 채우기 (조사팀 5명 + 민소민 PM)

`bots/common.md`를 먼저 읽고 그 규칙을 모두 따른다. 예약 작업이 "YYYY-MM과 YYYY-MM을 채워라"처럼 달을 알려 준다. 알려 준 달을 순서대로 하나씩 끝낸다. 달마다 소식을 모은 뒤 그 달의 돌아보기를 쓴다. 예약 작업이 분기도 알려 주면 마지막에 분기 돌아보기를 쓴다.

지난 기록은 올해 지나간 소식을 나중에 모아 정리하는 일이다. 매일 수집(`data/items/`)과 섞지 않고, 지난 소식을 오늘 모은 것처럼 꾸미지 않는다.

**`bots/common.md`와 다른 점 (이 일에서는 이것이 우선한다):**
- "발행일이 TODAY보다 60일 넘게 오래된 소식은 넣지 않는다"는 이 일에 적용하지 않는다. 대신 발행일이 그 달 안이어야 한다.
- "실패했을 때"의 `data/items/TODAY.json`을 만드는 규칙은 이 일에 적용하지 않는다. `data/items/` 아래 파일은 절대 만들거나 바꾸지 않는다. 소식을 못 찾은 달은 돌아보기를 쓰지 말고 마지막 답변에 적는다.

## 1. 한 달 소식 모으기
1. `node tools/context.mjs archive --month YYYY-MM` 을 돌린다. `knownUrls`·`knownTitles`(지금 소식과 지난 소식 전부)와 같은 링크이거나 같은 사건인 소식은 넣지 않는다. `items`에 그 달 지난 소식이 이미 있으면 이어서 채운다.
2. 다섯 담당자(`ai`, `ops`, `people`, `korea`, `global`)마다 그 달에 **발행된** 업계 소식을 3~4건 찾는다. 주제와 출처는 `bots/collect.md`와 `bots/sources.md`를 따르고, 검색어에 연도와 달을 넣는다(예: "contact center AI January 2026", "콜센터 2026년 1월"). 그 달을 대표하는 큰 소식(발표, 조사 결과, 법과 제도, 큰 기업 사례)을 먼저 고른다. 좋은 소식이 없으면 그 담당자는 적게 넣어도 된다.
3. `data/archive/items/YYYY-MM.json`에 쓴다. 모양은 `{ "collectedAt": "NOW", "items": [ ... ] }`, 소식 한 건은 `bots/common.md`의 소식 모양에 아래를 더한다.
   - `"id": "YYYY-MM-arc-<봇id>-<두 자리 번호>"` (예: `2026-01-arc-ai-01`), `"archive": true`
   - `"published"`: 원문 발행일. 반드시 그 달 안.
   - `"collected"`: 실제로 조사한 오늘(TODAY).
   - 글로벌 BPO 소식은 `regions` 대륙 꼬리표 필수.
   - 파일이 이미 있으면 기존 소식은 그대로 두고 뒤에 이어 붙이며 번호를 이어 매긴다.

## 2. 월간 돌아보기 (민소민 PM)
`data/reports/YYYY-MM-review.json`:
```json
{ "id": "YYYY-MM-review", "type": "review", "scope": "month", "archive": true,
  "period": { "from": "YYYY-MM-01", "to": "YYYY-MM-마지막날" }, "date": "YYYY-MM-마지막날",
  "createdAt": "NOW", "headline": "", "pmNote": "",
  "themes": [{ "title": "", "body": "", "itemIds": [] }],
  "itemIds": [], "industrySummary": {}, "regionSummary": {}, "sourceReports": [] }
```
- `themes` 3~5개: 그 달 고객센터 업계에서 움직인 흐름. `body`는 무엇이 움직였고 현장에 어떤 뜻인지 2~4문장, `itemIds`에 근거 소식(가능하면 2개 이상).
- `itemIds`: 그 달을 대표하는 소식 5~10개.
- `headline`: "1월: …"처럼 그 달을 한 줄로.
- `pmNote`: 민소민 PM이 사장님께 그 달을 **돌아보며** 하는 한마디 2~3문장(300자 이하). 예: "사장님, 1월을 돌아보면 …". 담당자 이름 규칙은 `bots/common.md`와 같다.
- `industrySummary`: 소식이 있었던 산업마다 한 줄(키는 `config/office.json`의 산업 id), `regionSummary`: 글로벌 BPO 소식이 있었던 대륙마다 한 줄(키는 `apac`, `americas`, `europe`, `mea`).
- 근거 소식은 모두 그 달의 지난 소식이어야 한다(검사가 확인한다).

## 3. 분기 돌아보기 (예약 작업이 분기를 알려 줄 때만)
1. `node tools/context.mjs archive-quarter --quarter YYYY-QN` 을 돌린다. `monthReviews`가 그 분기 월간 돌아보기 세 개다. 세 개가 다 있지 않으면 분기 돌아보기를 쓰지 말고, 마지막 답변에 빠진 달을 적는다.
2. `data/reports/YYYY-qN-review.json`(파일 이름과 id는 소문자 q, 예: `2026-q1-review`): 모양은 월간과 같고 `"scope": "quarter"`, 기간은 분기 첫날~마지막 날, `sourceReports`에 월간 돌아보기 세 개의 id.
   - `themes` 3~5개: 석 달을 이어 본 흐름(어느 달에 시작해 어떻게 이어졌는지).
   - `itemIds` 5~12개: 그 분기 지난 소식 가운데 대표.

## 4. 끝내기
`bots/common.md`의 "끝내기"(영어판 → 검사 → 올리기)를 따른다. 달마다 따로 커밋한다: 커밋 메시지 `data: archive YYYY-MM`, 분기는 `data: archive YYYY-qN`. `node tools/validate.mjs`가 "검사 통과"여야 하고, `node tools/build-index.mjs`로 목차를 다시 만든다.
마지막 답변에는 달마다 넣은 소식 수와 커밋 해시, 쓰지 못한 돌아보기와 이유를 다섯 줄 이내로 남긴다.
