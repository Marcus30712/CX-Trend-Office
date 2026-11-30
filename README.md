# CX 트렌드 봇 오피스

고객서비스·고객지원(CS/CX) 업계 트렌드를 봇들이 매일 조사해 산업별로 쌓고, 월·수·금 아침에 브리핑, 토요일 아침에 주간 트렌드를 보고하는 작은 웹 오피스입니다. 주소를 아는 사람은 누구나 휴대폰으로 읽을 수 있습니다.

- 봇 데이터는 `data/` 폴더에만 자동으로 올라갑니다 (예약 작업이 묻지 않고 main에 올림). 화면 코드 등 그 밖의 변경은 사용자 승인 후 PR로 합칩니다.
- 설계 문서와 계획: `docs/superpowers/`
- 업데이트 내역: [`LOG.md`](LOG.md)

## 운영 안내

- 페이지 주소: https://marcus30712.github.io/CX-Trend-Office/
- 예약 작업 (Claude 예약 작업, 서울 시간, 자동 승인):
  - 매일 06:43 — 매일 수집 (`bots/collect.md`)
  - 월·수·금 08:47 — 브리핑 (`bots/briefing.md`)
  - 토 08:52 — 주간 트렌드 (`bots/weekly.md`)
- 고장 확인: 홈 위쪽에 "최근 수집 없음" 노란 띠가 뜨면 26시간 넘게 수집이 안 된 것입니다. 저장소 커밋 목록에서 `data: collect` 커밋이 이어지는지 보고, Claude 예약 작업 목록에서 마지막 실행 결과를 확인합니다.
- 주제·산업을 늘리려면 `config/office.json`과 `bots/collect.md`의 목록에 함께 **추가**합니다. 이미 있는 산업·봇 id는 지우거나 바꾸지 마세요. 예전 소식이 그 id를 쓰고 있어서, 지우면 검사기가 모든 업로드를 막습니다. 더 쓰지 않을 산업은 `bots/collect.md`에서만 빼면 됩니다.

## 개발

- 테스트: `npm test`
- 화면 확인(휴대폰 폭 스크린샷): `python3 tests/screens.py [데이터 폴더]`
- 데이터 검사·목차: `node tools/validate.mjs`, `node tools/build-index.mjs`

## 라이선스

추후 정합니다.
