# 1·4·7·10월 1일 분기 보고 (민소민 PM)

`bots/common.md`를 먼저 읽고 그 규칙을 모두 따른다. 새로 웹 조사를 하지 않는다. 이미 쌓인 주간 보고와 소식만 쓴다.
이 보고서는 사장님이 **강의나 문서 자료**로 쓴다. 소식을 늘어놓지 말고 **흐름이 어떻게 바뀌었는지**를 보여 준다.

1. `node tools/context.mjs quarterly` 를 돌린다. 같은 날 아침 월간 보고가 먼저 올라가 있어야 한다. `git pull origin main` 후 `data/reports/TODAY-monthly.json`이 있는지 확인하고, 없으면 5분 기다렸다가 다시 pull 한다 (최대 3번). 그래도 없으면 있는 월간 보고만으로 진행한다.
   - `period`: 이번 보고가 다루는 분기 (지난 분기 3개월), `label`: "2026년 4분기" 같은 이름
   - `weekly`: 그 분기의 주간 보고들, `prevWeekly`: 그 앞 분기의 주간 보고들
   - `monthly`: 그 분기의 월간 보고들 (흐름 설명에 참고. 숫자는 `flowTable`만 쓴다)
   - `flowTable`: **코드가 계산한 흐름 표** (이름표별로 몇 주 나왔나, 떠오름·이어짐·식음)
   - `prevReport`: 지난 분기 보고 (없으면 null), `items`: 근거로 쓸 수 있는 소식
2. `flows`: `flowTable.flows`의 **모든 항목을 같은 순서로** 옮긴다. `tag`·`status`·`weeks`·`total`·`prevWeeks`·`prevTotal`은 **한 글자도 바꾸지 않는다** (검사에서 다시 계산해 맞춰 본다). 각 항목에 아래를 더한다.
   - `title`: 이 흐름을 한 줄로 (주간 보고의 같은 이름표 흐름 제목들을 참고)
   - `body`: 2~4문장. 이 흐름이 이 분기에 **어떻게 바뀌었는지** (처음 나타남·커짐·계속됨·줄어듦)와 고객센터 현장에 어떤 뜻인지. 달마다 달라진 점이 있으면 쓴다(`monthly` 참고).
   - `itemIds`: 근거 소식 1~3개 (`items`에서). 식음(`cooling`)은 이번 분기 근거가 없으면 `[]`이어도 된다.
   - `status`가 `null`이면(비교할 지난 분기 주간 보고가 없음) 변화 대신 이 분기에 어떤 흐름이었는지를 쓴다.
3. `cases`: **강의에서 설명하기 좋은 사례** 2~3개. `title`(한 줄), `body`(무슨 일이 있었고 왜 좋은 예인지 1~3문장), `itemIds`(근거 소식 1개 이상).
4. `industryChanges`: 이 분기에 소식이 있었던 산업마다 한 줄. `prevReport`가 있으면 "지난 분기 ○○ → 이번 분기 ○○" 꼴로 변화를 쓰고, 없으면 이 분기의 모습만 쓴다. 산업 id는 `config/office.json`에 있는 것만.
5. `itemIds`: 이 분기를 대표하는 소식 3~10개 (있는 만큼).
6. `sourceReports`: `weekly`의 id 전부.
7. `period`: context의 `period` 그대로. `windowCount`: context의 `windowCount` 그대로.
8. `headline`: "4분기: …" 처럼 분기 이름으로 시작하는 한 줄.
9. `pmNote`: 민소민 PM이 사장님께 드리는 한마디 2~3문장(300자 이하). ① 이 분기 가장 큰 흐름 변화 ② 왜 의미 있는지 ③ 먼저 볼 곳. `bots/common.md`의 인물·말투를 따른다.
10. **그 분기 주간 보고가 0개면**(`windowCount` 0): `flows: []`, `cases: []`, `itemIds: []`, `sourceReports: []`, `industryChanges: {}`, `headline`은 "○분기에는 주간 보고가 없었어요", `pmNote`는 그 사실을 상냥하게 알린다. 흐름을 지어내지 않는다.
11. `data/reports/TODAY-quarterly.json`에 쓴다 (`id`는 `TODAY-quarterly`, `type`은 `quarterly`, `date`는 TODAY, `createdAt`은 NOW). 같은 날 파일이 있으면 덮어쓴다.
12. `bots/common.md`의 "끝내기"(영어판 → 검사 → 올리기)를 따른다. 검사는 `node tools/validate.mjs --date TODAY`로 돌린다. 커밋 메시지는 `data: quarterly TODAY`.

모양:
```json
{ "id": "TODAY-quarterly", "type": "quarterly", "date": "TODAY", "createdAt": "NOW",
  "period": { "from": "YYYY-MM-01", "to": "YYYY-MM-DD" },
  "headline": "", "pmNote": "",
  "flows": [{ "tag": "", "status": "rising|steady|cooling|null", "weeks": 0, "total": 0, "prevWeeks": 0, "prevTotal": 0,
              "title": "", "body": "", "itemIds": [] }],
  "industryChanges": { "산업id": "한 줄" },
  "cases": [{ "title": "", "body": "", "itemIds": [] }],
  "itemIds": [], "sourceReports": [], "windowCount": 0 }
```
