// 오프라인 저장본 정리: 데이터가 있는 최근 30개 날짜만 남긴다 (오늘부터 센 30일이 아님).
export const KEEP_DATES = 30;

export function dataKeepList(index) {
  const keep = ['data/index.json'];
  if (!index) return keep;
  const itemDates = (index.itemFiles ?? []).map((f) => f.replace(/\.json$/, ''));
  const reportDates = (index.reports ?? []).map((r) => r.date);
  const dates = [...new Set([...itemDates, ...reportDates])].sort().reverse().slice(0, KEEP_DATES);
  const recent = new Set(dates);
  for (const d of itemDates) if (recent.has(d)) keep.push(`data/items/${d}.json`);
  const keepItems = new Set(itemDates.filter((d) => recent.has(d)));
  for (const r of index.reports ?? []) {
    // 월간·분기 보고(와 그 근거 소식 파일), 지난 기록(돌아보기)은 날짜와 상관없이 항상 남긴다
    const periodic = r.type === 'monthly' || r.type === 'quarterly' || r.type === 'review';
    if (periodic || recent.has(r.date)) keep.push(`data/reports/${r.id}.json`);
    if (periodic) for (const d of r.itemDates ?? []) if (itemDates.includes(d)) keepItems.add(d);
  }
  const archive = [...(index.archiveFiles ?? []).map((f) => `data/archive/items/${f}`), ...(index.postFiles ?? []).map((f) => `data/posts/${f}`), ...(index.linkedinFiles ?? []).map((f) => `data/linkedin/${f}`),
    // 잠긴 면접 자문은 주인만 열 수 있어 모든 방문자 휴대폰에 미리 받아 두지 않는다
    ...(index.adviceFiles ?? []).map((f) => `data/advice/${f}`)];
  const list = [keep[0], ...[...keepItems].map((d) => `data/items/${d}.json`), ...keep.slice(1).filter((p) => !p.startsWith('data/items/')), ...archive];
  // 남기는 원본의 영어 덧씌우기도 함께 (data/en/<같은 경로>)
  const en = new Set(index.en ?? []);
  return [...list, ...list.map((p) => p.slice('data/'.length)).filter((p) => en.has(p)).map((p) => `data/en/${p}`)];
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
