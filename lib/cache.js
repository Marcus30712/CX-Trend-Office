// 오프라인 저장본 정리: 데이터가 있는 최근 14개 날짜만 남긴다 (오늘부터 센 14일이 아님).
export const KEEP_DATES = 14;

export function dataKeepList(index) {
  const keep = ['data/index.json'];
  if (!index) return keep;
  const itemDates = (index.itemFiles ?? []).map((f) => f.replace(/\.json$/, ''));
  const reportDates = (index.reports ?? []).map((r) => r.date);
  const dates = [...new Set([...itemDates, ...reportDates])].sort().reverse().slice(0, KEEP_DATES);
  const recent = new Set(dates);
  for (const d of itemDates) if (recent.has(d)) keep.push(`data/items/${d}.json`);
  for (const r of index.reports ?? []) if (recent.has(r.date)) keep.push(`data/reports/${r.id}.json`);
  return keep;
}

// 저장본에서 지울 것인지: 사이트의 data/ 아래 파일이면서 남길 목록에 없을 때만 (화면 파일·확인용 데이터는 건드리지 않음)
export function shouldPrune(url, keep) {
  const path = new URL(url, 'https://x/').pathname;
  if (path.includes('/tests/')) return false;
  const at = path.lastIndexOf('/data/');
  if (at < 0) return false;
  return !keep.has(path.slice(at + 1));
}

// 화면 파일 저장본 이름 (데이터 저장본 cxto-data 는 제외)
export function precacheKey(keys) {
  return keys.find((k) => k.startsWith('cxto-') && k !== 'cxto-data') ?? null;
}
