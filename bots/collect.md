# 매일 수집 (조사 봇 4명)

`bots/common.md`를 먼저 읽고 그 규칙을 모두 따른다.

1. `node tools/context.mjs collect` 를 돌려 `knownUrls`(이미 쌓인 링크)와 `knownTitles`(이미 쌓인 제목)를 읽는다. 이것과 같은 링크이거나 **같은 사건**(다른 매체가 같은 발표를 다룬 기사 등)인 소식은 넣지 않는다.
2. 아래 네 봇의 주제마다 웹 검색으로 최근 소식을 찾는다. 봇마다 2~5건. 좋은 소식이 없으면 그 봇은 0건이어도 된다 (억지로 채우지 않는다).
   - `ai` AI·자동화: AI 상담, 챗봇, 상담사 보조 AI, 자동 QA
   - `ops` 운영·WFM: 인력 산정, 슈링키지, 퇴사율, 아웃소싱/BPO 시장
   - `people` 사람·코칭: 교육, 코칭, 상담사 경험·번아웃, 커리어
   - `korea` 한국 시장: 국내 고객센터 뉴스, 감정노동 관련 법·제도, 국내 기업 사례 (한국어 출처 우선)
   검색어는 영어와 한국어를 섞고, 최근 기간으로 좁힌다 (예: "contact center AI agent assist", "BPO attrition 2026", "고객센터 상담사 감정노동", "콜센터 AI 도입").
3. 소식마다 산업 꼬리표를 붙인다: `ecommerce`(이커머스·패션), `travel`(여행·OTA), `finance`(금융·핀테크), `telecom`(통신), `gaming`(게임), `saas`(IT·SaaS 기술 지원), `public`(공공·의료). 여러 산업에 해당하면 여러 개, 어느 산업에도 특정되지 않으면 `common`.
4. `data/items/TODAY.json`에 쓴다. 파일이 이미 있으면 기존 소식은 그대로 두고 뒤에 이어 붙이며, id 번호는 그 봇의 마지막 번호 다음부터 매긴다. `collectedAt`은 NOW로 바꾼다. 새 소식이 0건이어도 이 파일은 쓴다 (`bots/common.md`의 "실패했을 때" 참고).
5. `bots/common.md`의 "끝내기"를 따른다 (커밋 메시지 `data: collect TODAY`).
