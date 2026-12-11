import { isStale } from './status.js';
import { seoulDate, shortDate } from './dates.js';

export const PM_TEXT = {
  empty: '사장님, 안녕하세요! 조사팀이 매일 아침 소식을 모으고 있어요. 첫 보고는 곧 들고 올게요.',
  stale: (date) => `사장님, 조사팀 수집이 하루 넘게 멈춰 있어요. 마지막 수집은 ${date}이에요. 확인 부탁드려요!`,
};

export const PM_TEXT_EN = {
  empty: "Hi Boss! The research team gathers news every morning. I'll bring you the first report soon.",
  stale: (date) => `Boss, the research team hasn't collected anything for over a day. The last run was ${date}. Could you take a look?`,
};

export const pmText = (lang = 'ko') => (lang === 'en' ? PM_TEXT_EN : PM_TEXT);

// 지난 기록(돌아보기)을 뺀 가장 최근 보고서
export function latestCurrent(index) {
  return (index?.reports ?? []).find((r) => !r.archive) ?? null;
}

// 홈 맨 위 민소민 PM 카드의 그림·문구·링크를 정한다. 우선순위: 수집 멈춤 > 보고서 없음 > 최신 보고서.
export function pmState({ index, latestReport, now, lang = 'ko' }) {
  const latest = latestCurrent(index);
  if (index && isStale(index.lastCollectedAt, now)) {
    return { pose: 'alert', text: pmText(lang).stale(shortDate(seoulDate(new Date(index.lastCollectedAt)), lang)), reportId: latest?.id ?? null };
  }
  if (!latest) return { pose: 'waiting', text: pmText(lang).empty, reportId: null };
  return {
    pose: latest.type === 'briefing' ? 'brief' : 'weekly', // 주간·월간·분기는 트로피
    text: latestReport?.pmNote ?? latest.headline,
    reportId: latest.id,
  };
}
