# 월·수·금 브리핑 (편집장)

`bots/common.md`를 먼저 읽고 그 규칙을 모두 따른다. 새로 웹 조사를 하지 않는다. 이미 쌓인 소식만 쓴다.

1. `node tools/context.mjs briefing` 을 돌린다. `items`가 이번 브리핑 기간의 소식 전부이고, `pastIdeaTitles`는 이미 낸 아이디어 제목이다.
2. `items`에서 가장 중요한 소식을 고른다: 기간 소식이 3개 이상이면 3~7개, 그보다 적으면 있는 만큼 전부. 0개여도 브리핑은 쓴다.
   - 고르는 기준: 여러 산업·여러 출처에서 같은 방향이 보이는 것, 고객센터 현장의 일하는 방식을 바꾸는 것, 숫자로 뒷받침되는 것을 먼저.
3. `headline`: 고른 소식들이 함께 말하는 흐름 한 줄 (40자 안팎, 제목처럼). 소식이 0개면 "이번에는 새 소식이 거의 없었어요".
4. `ideas` 1~2개: 이 소식들에서 나온, **고객센터에서 일하는 사람들에게 쓸모 있는** 작은 서비스·학습 콘텐츠·도구·게임 아이디어. `description`은 한 줄, `itemIds`에 근거 소식. `pastIdeaTitles`와 같은 제목은 쓰지 않는다. 소식이 0개면 지난 흐름을 이어 받은 아이디어 1개.
5. `windowCount`에 context 결과의 `windowCount`를 적고, `data/reports/TODAY-briefing.json`에 쓴다 (같은 날 파일이 있으면 덮어쓴다).
6. `bots/common.md`의 "끝내기"를 따른다 (커밋 메시지 `data: briefing TODAY`).
