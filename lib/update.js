// 설정의 "업데이트 확인": 새 화면 파일이 있는지 묻고, 있으면 받는다 (다 받으면 main.js가 새 버전 창을 띄운다)
export async function checkForUpdate(reg, online) {
  if (!reg) return 'none';
  if (!online) return 'offline';
  try {
    await reg.update();
  } catch {
    return 'offline';
  }
  return reg.installing || reg.waiting ? 'updating' : 'latest';
}

// 화면 저장본 이름(cxto-<해시>)에서 보여 줄 짧은 버전
export function shortVersion(cacheKey) {
  return cacheKey ? String(cacheKey).replace(/^cxto-/, '') : '';
}

// 앱을 다시 띄울 때 조용히 확인하는 간격
export const AUTO_CHECK_MS = 30 * 60 * 1000;
export function shouldAutoCheck(lastAt, now) {
  return now - lastAt >= AUTO_CHECK_MS;
}

// 앱을 다시 띄웠을 때 새 보고가 있는지 묻는 간격: 오늘 보고가 이미 떠 있으면 10분, 아직 없으면 15초
export function shouldRefresh(lastAt, now, haveToday) {
  return now - lastAt >= (haveToday ? 10 * 60 * 1000 : 15 * 1000);
}

// 판 번호 비교: v1.10은 v1.9보다 새것
export function isNewer(a, b) {
  if (!a || !b) return false;
  const [x, y] = [a, b].map((s) => String(s).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0));
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
}

// 바뀐 점(config/version.json)을 고른 언어로, 세 줄까지
export function notesOf(about, lang) {
  const list = lang === 'en' && Array.isArray(about?.note_en) ? about.note_en : about?.note;
  return (Array.isArray(list) ? list : []).filter((s) => typeof s === 'string' && s.trim()).slice(0, 3);
}

// 새 버전 창을 거치지 않고 새 버전으로 열렸는지 (앱을 완전히 닫았다 열면 그렇다).
// used: 판 번호를 적어 두기 전부터 쓰던 휴대폰인지. 처음 온 사람에게는 바뀐 점을 알리지 않는다.
export function changedSince({ ver, seen, used }) {
  if (!ver) return false;
  return seen ? isNewer(ver, seen) : Boolean(used);
}

// 사용자가 글을 쓰고 있을 수 있는 화면(설정, 카드 만들기). 새 버전 창은 이 화면을 떠날 때까지 기다린다
export function isEditing(hash) {
  const [, section, key, sub] = String(hash ?? '').split('/');
  return section === 'settings' || (section === 'ideas' && key === 'card' && Boolean(sub));
}
