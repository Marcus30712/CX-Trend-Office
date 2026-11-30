# 토요일 주간 트렌드 (편집장)

`bots/common.md`를 먼저 읽고 그 규칙을 모두 따른다. 새로 웹 조사를 하지 않는다. 이미 쌓인 소식만 쓴다.

1. `node tools/context.mjs weekly` 를 돌린다. `items`가 이번 주 소식 전부, `pastIdeaTitles`가 이미 낸 아이디어 제목이다.
2. `trends`: 이번 주에 움직인 흐름 3개 안팎 (소식이 적으면 1~2개). **이번 주 소식이 0개면** `trends: []`, `itemIds: []`, `industrySummary: {}`, `headline`은 "이번 주에는 새 소식이 거의 없었어요", `ideas`는 지난 보고서의 흐름을 이어 받은 아이디어 1개만 쓴다 (출처 없는 흐름을 지어내지 않는다). 각 흐름은 `title`(한 줄), `body`(무엇이 움직였고 고객센터 현장에 어떤 뜻인지 2~4문장), `itemIds`(근거 소식, 가능하면 2개 이상).
3. `itemIds`: 이번 주를 대표하는 소식 3~7개 (기간 소식이 그보다 적으면 있는 만큼).
4. `ideas` 2~3개: 흐름에서 나온, **고객센터에서 일하는 사람들에게 쓸모 있는** 작은 서비스·학습 콘텐츠·도구·게임 아이디어. `description`은 한두 줄(누가, 언제 쓰는지), `itemIds`에 근거 소식. `pastIdeaTitles`와 같거나 거의 같은 아이디어는 내지 않는다.
5. `industrySummary`: 이번 주 소식이 있었던 산업마다 한 줄. 소식이 없던 산업은 넣지 않는다.
6. `headline`: 한 주를 요약하는 한 줄 (예: "이번 주: …").
7. `windowCount`에 context 결과의 `windowCount`를 적고, `data/reports/TODAY-weekly.json`에 쓴다 (같은 날 파일이 있으면 덮어쓴다).
8. `bots/common.md`의 "끝내기"를 따른다 (커밋 메시지 `data: weekly TODAY`).
