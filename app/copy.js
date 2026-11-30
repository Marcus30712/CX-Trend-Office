export const COPY = {
  title: 'CX 트렌드 오피스',
  tagline: '고객센터 업계 소식을 봇들이 매일 모아 옵니다',
  all: '전체',
  weekly: '이번 주 트렌드',
  briefing: (weekday) => `${weekday} 브리핑`,
  counts: (items, ideas) => `새 소식 ${items} · 만들 것 ${ideas}`,
  stale: (date) => `최근 수집 없음 (마지막: ${date})`,
  empty: '아직 첫 보고서가 없어요. 봇들이 매일 아침 7시쯤 조사를 시작해요.',
  emptyIndustry: '이 산업의 보고서는 아직 없어요. 전체를 눌러 다른 보고서를 볼 수 있어요.',
  nav: { home: '홈', reports: '보고서', drawers: '산업 서랍', ideas: '아이디어' },
  botsLabel: '봇 팀',
  teamLabel: '조사팀',
  pmOpen: '보고서 보기 ›',
  pmAlt: '민소민 PM',
  industriesLabel: '산업 고르기',
  newMark: '새 소식',
};

const WEEKDAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

export function weekdayOf(date) {
  const [y, m, d] = date.split('-').map(Number);
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

export function koDate(date) {
  const [, m, d] = date.split('-').map(Number);
  return `${m}월 ${d}일`;
}

export const DETAIL = {
  back: '홈으로',
  notFound: '보고서를 찾을 수 없어요. 홈에서 다른 보고서를 골라 주세요.',
  noItems: '이번에는 새 소식이 거의 없었어요. 다음 보고에서 이어서 살펴볼게요.',
  items: '핵심 소식',
  trends: '이번 주 흐름',
  ideas: '만들어 볼 것',
  industrySummary: '산업별 한 줄',
  evidence: '근거',
  reportsTitle: '보고서',
  drawersTitle: '산업 서랍',
  drawersLead: '봇들이 모은 소식을 산업별로 쌓아 둔 곳이에요.',
  count: (n) => `${n}건`,
  drawerEmpty: '아직 이 서랍은 비어 있어요. 봇들이 찾는 대로 쌓여요.',
  botNotFound: '봇을 찾을 수 없어요.',
  botItems: '최근에 모은 소식',
  botReports: '최근에 쓴 보고서',
  botEmpty: '아직 모은 소식이 없어요.',
  ideasTitle: '아이디어',
  ideasLead: '트렌드에서 나온, 고객센터 사람들에게 쓸모 있을 만한 만들 거리예요.',
  ideasEmpty: '아직 아이디어가 없어요. 첫 보고서가 나오면 여기에 모여요.',
  fromReport: (kind, date) => `${kind} · ${date}`,
  published: (date) => `${date} 발행`,
};
