# 토요일 주간 트렌드 (편집장)

`bots/common.md`를 먼저 읽고 그 규칙을 모두 따른다. 새로 웹 조사를 하지 않는다. 이미 쌓인 소식만 쓴다.

1. `node tools/context.mjs weekly` 를 돌린다. `items`가 이번 주 소식 전부, `pastIdeaTitles`가 이미 낸 아이디어 제목이고, `knownTags`가 지난 주간 보고들의 흐름 이름표다.
2. `trends`: 이번 주에 움직인 흐름 3개 안팎 (소식이 적으면 1~2개). **이번 주 소식이 0개면** `trends: []`, `itemIds: []`, `industrySummary: {}`, `headline`은 "이번 주에는 새 소식이 거의 없었어요", `ideas`는 지난 보고서의 흐름을 이어 받은 아이디어 1개만 쓴다 (출처 없는 흐름을 지어내지 않는다). 각 흐름은 `tag`(흐름 이름표, 아래 참고), `title`(한 줄), `body`(무엇이 움직였고 고객센터 현장에 어떤 뜻인지 2~4문장), `itemIds`(근거 소식, 가능하면 2개 이상).
   - **흐름 이름표 `tag`**: 월간·분기 보고가 이 이름표로 "몇 주 나왔나"를 센다. 이번 주 흐름이 `knownTags`의 어떤 흐름과 **같은 흐름**이면(표현이 달라도 같은 움직임이면) 그 이름표를 그대로 쓴다. 제목은 이번 주에 맞게 새로 써도 된다. 정말 새 흐름일 때만 새 이름표를 만든다. 모양: 한글·영문·숫자 낱말을 `-`로 이은 2~20자, 공백 없이 (예: `AI-검수자`, `상담사-보호`, `사람-연결`). 한 보고서 안에서 겹치면 안 된다.
3. `itemIds`: 이번 주를 대표하는 소식 3~7개 (기간 소식이 그보다 적으면 있는 만큼).
4. `ideas` 2~3개: 흐름에서 나온, **고객센터에서 일하는 사람들에게 쓸모 있는** 작은 서비스·학습 콘텐츠·도구·게임 아이디어. `description`은 한두 줄(누가, 언제 쓰는지), `itemIds`에 근거 소식. `pastIdeaTitles`와 같거나 거의 같은 아이디어는 내지 않는다.
5. `industrySummary`: 이번 주 소식이 있었던 산업마다 한 줄. 소식이 없던 산업은 넣지 않는다.
6. `pmNote`: 민소민 PM이 사장님께 드리는 한마디 2~3문장(300자 이하). 순서는 ① 이번 주 가장 중요한 흐름 ② 그게 고객센터 현장에 왜 의미 있는지 ③ 보고서에서 먼저 볼 곳이나 한 줄 권유. `bots/common.md`의 인물·말투를 따르고, 고른 소식에 없는 내용은 쓰지 않는다. 소식이 0개면 그 사실을 상냥하게 알린다.
7. `headline`: 한 주를 요약하는 한 줄 (예: "이번 주: …").
8. `windowCount`에 context 결과의 `windowCount`를 적고, `data/reports/TODAY-weekly.json`에 쓴다 (같은 날 파일이 있으면 덮어쓴다).
9. `config/office.json`의 `xPosts.enabled`가 `true`일 때만, `bots/x-posts.md`대로 X 글 초안 3개를 잠가 둔다 (보고서 id `TODAY-weekly`). `false`이거나 없으면 이 단계를 건너뛴다(X 글 기능을 꺼 둔 동안에는 초안을 쓰지 않는다).
10. `config/office.json`의 `linkedin.enabled`가 `true`일 때만, `bots/linkedin.md`대로 영어 LinkedIn 초안 2개를 잠가 둔다 (보고서 id `TODAY-weekly`). `false`이거나 없으면 이 단계를 건너뛴다(LinkedIn 기능을 꺼 둔 동안에는 초안을 쓰지 않는다).
11. `bots/common.md`의 "끝내기"(영어판 → 검사 → 올리기)를 따른다 (커밋 메시지 `data: weekly TODAY`).
