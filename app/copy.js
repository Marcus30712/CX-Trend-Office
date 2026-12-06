export const COPY = {
  title: 'CX 트렌드 오피스',
  tagline: '고객센터 업계 소식을 봇들이 매일 모아 옵니다',
  all: '전체',
  weekly: '이번 주 트렌드',
  periodicCounts: (n) => `흐름 변화 · 근거 소식 ${n}`,
  review: (scope, from) => (scope === 'quarter' ? `${Math.floor((Number(from.slice(5, 7)) - 1) / 3) + 1}분기 돌아보기` : `${Number(from.slice(5, 7))}월 돌아보기`),
  reviewCounts: (n) => `돌아본 소식 ${n}`,
  archiveBadge: '지난 기록',
  periodic: (type, label) => (type === 'quarterly' ? `${label} 보고` : `${label} 월간 보고`),
  briefing: (weekday) => `${weekday} 브리핑`,
  counts: (items, ideas) => `새 소식 ${items} · 만들 것 ${ideas}`,
  stale: (date) => `최근 수집 없음 (마지막: ${date})`,
  empty: '아직 첫 보고서가 없어요. 봇들이 매일 아침 6시 40분쯤 조사를 시작해요.',
  emptyIndustry: '이 산업의 보고서는 아직 없어요. 전체를 눌러 다른 보고서를 볼 수 있어요.',
  nav: { home: '홈', reports: '보고서', drawers: '산업 서랍', ideas: '아이디어', settings: '설정' },
  botsLabel: '봇 팀',
  teamLabel: '조사팀',
  roleSuffix: '담당',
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
  regionSummary: '대륙별 한 줄',
  reviewThemes: (scope) => (scope === 'quarter' ? '이 분기의 흐름' : '이 달의 흐름'),
  reviewItems: '대표 소식',
  reviewSources: '이 분기에 모은 월간 돌아보기',
  archiveNote: '지난 기록: 올해 지나간 소식을 나중에 모아 정리한 보고서예요. 발행일은 원문 날짜입니다.',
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
  ideasTabs: { make: '만들거리', x: 'X 글' },
  ideasTabsLabel: '아이디어 종류',
  xLead: '트렌드에서 나온, X에 올릴 짧은 글 초안이에요. 고쳐서 직접 올리세요.',
  xLocked: '이 칸은 오피스 주인만 볼 수 있어요.',
  xBadKey: '열쇠가 맞지 않아요. 설정에서 X 글 열쇠를 다시 넣어 주세요.',
  xEmpty: '아직 X 글 초안이 없어요. 다음 브리핑부터 여기에 모여요.',
  xWrite: 'X에서 쓰기',
  xCopy: '복사',
  xCopied: '복사했어요',
  xSource: '근거',
  xFill: '빈칸을 채운 뒤 올리세요.',
  fromReport: (kind, date) => `${kind} · ${date}`,
  published: (date) => `${date} 발행`,
  // 월간·분기 보고
  flowGroups: { rising: '떠오른 흐름 ▲', steady: '이어진 흐름 ●', cooling: '식은 흐름 ▼' },
  flowsAll: (type) => (type === 'quarterly' ? '이번 분기 흐름' : '이번 달 흐름'),
  noCompare: (type) => (type === 'quarterly' ? '지난 분기 비교 없음 — 첫 분기 보고라 등장한 주 수만 보여 드려요.' : '지난달 비교 없음 — 첫 월간 보고라 등장한 주 수만 보여 드려요.'),
  weeksOf: (w, t) => `${t}주 중 ${w}주`,
  prevWeeksOf: (type, w, t) => `${type === 'quarterly' ? '지난 분기' : '지난달'} ${t}주 중 ${w}주`,
  noFlows: '이 기간에는 주간 보고가 없어 흐름을 세지 못했어요.',
  industryChanges: '산업별 변화',
  cases: '강의에 쓸 사례',
  sourceReports: '이 보고서가 모은 주간 보고',
  copyButton: '문서용 복사',
  copied: '복사했어요',
  copyFallback: '자동 복사가 안 되는 환경이에요. 아래 글을 길게 눌러 복사해 주세요.',
};

export const VERSION = 'v1.0';

export const SETTINGS = {
  title: '설정',
  lead: '이 휴대폰에만 저장돼요.',
  nameLabel: '부를 이름',
  nameHelp: '민소민 PM이 부를 호칭이에요. 비워 두면 "사장님"이고, 끝에 "님"이 없으면 붙여 드려요.',
  namePlaceholder: '예: 팀장',
  themeLabel: '화면',
  themes: [['system', '시스템 따라가기'], ['light', '밝게'], ['dark', '어둡게']],
  statusLabel: '오피스 현황',
  lastCollect: '마지막 수집',
  noCollect: '아직 수집 전',
  staleMark: '멈춤',
  nextCollect: '다음 수집',
  nextBriefing: '다음 브리핑',
  nextWeekly: '다음 주간 보고',
  nextMonthly: '다음 월간 보고',
  nextQuarterly: '다음 분기 보고',
  items: (n) => `소식 ${n}건`,
  reports: (b, w, mo = 0, q = 0) => `보고서: 브리핑 ${b}건 · 주간 ${w}건 · 월간 ${mo}건 · 분기 ${q}건`,
  count: (n) => `${n}건`,
  tourLabel: '사용법 다시 보기',
  tourHelp: '민소민 PM의 소개 카드 네 장을 다시 봐요.',
  tourButton: '보기',
  offlineLabel: '오프라인',
  offline: {
    ready: '오프라인에서도 볼 수 있어요. 최근 30일치 보고와 소식을 이 휴대폰에 저장해 둬요.',
    wait: '오프라인 준비 중… 잠시 뒤 다시 확인해 주세요.',
    none: '이 브라우저는 오프라인을 지원하지 않아요.',
  },
  postsKeyLabel: 'X 글 열쇠',
  postsKeyHelp: '오피스 주인만 쓰는 칸이에요. 받은 열쇠를 붙여 넣으면 아이디어의 X 글 탭이 이 휴대폰에서만 열려요. 어디로도 보내지 않아요.',
  postsKeySave: '저장',
  postsKeyClear: '지우기',
  postsKeySaved: '열쇠가 이 휴대폰에 저장돼 있어요.',
  installLabel: '홈 화면에 추가',
  installHelp: '홈 화면에 추가하면 앱처럼 바로 열려요.',
  installed: '이미 홈 화면에서 열고 계세요.',
  iphone: '아이폰: 사파리 아래 가운데 공유 버튼 → "홈 화면에 추가"',
  android: '안드로이드: 크롬 오른쪽 위 ⋮ 메뉴 → "홈 화면에 추가" 또는 "앱 설치"',
  credits: `CX 트렌드 오피스 ${'v1.0'} · 그림: 사용자 제공 · 글꼴: Pretendard (SIL OFL)`,
};

export const TOUR = [
  { pose: 'brief', title: '반가워요, 민소민 PM이에요', body: '사장님, 반가워요! 저는 조사팀의 보고를 모아 사장님께 통합 보고를 드리는 민소민 PM이에요.' },
  { pose: 'ideas', title: '조사팀을 소개할게요', body: 'AI·자동화, 운영·WFM, 사람·코칭, 한국 시장, 글로벌 BPO, 다섯 명의 봇이 고객센터 업계 소식을 매일 찾아와요.' },
  { pose: 'waiting', title: '보고 일정이에요', body: '매일 아침 6시 40분쯤 조사하고, 월요일부터 금요일까지 아침 9시 전에 브리핑, 토요일 아침에 한 주 트렌드를 드려요.' },
  { pose: 'weekly', title: '이렇게 써 보세요', body: '산업 서랍에서 관심 산업 소식만 모아 보고, 아이디어 칸에서 새로 만들어 볼 거리를 확인해 보세요. 사장님, 그럼 시작해 볼까요?' },
];
export const TOUR_UI = { next: '다음', start: '시작하기', close: '닫기', step: (i, n) => `${i} / ${n}` };
