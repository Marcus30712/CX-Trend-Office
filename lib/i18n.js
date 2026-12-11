// 영어 덧씌우기(overlay). 영어 파일은 원본과 같은 모양의 JSON이고, 원본에서 한글이 든 문자열 자리만 영어로 채운다.
// 숫자·링크·꼬리표 같은 나머지 값은 언제나 원본을 쓴다. (설계 docs/superpowers/specs/2026-12-11-english-design.md)
const HANGUL = /[ㄱ-ㆎ가-힣]/;

export function hasHangul(s) {
  return typeof s === 'string' && HANGUL.test(s);
}

const isObj = (v) => v !== null && typeof v === 'object';
const join = (path, key) => (typeof key === 'number' ? `${path}[${key}]` : path ? `${path}.${key}` : key);

export function overlay(source, en) {
  // 숫자가 어긋나거나 한글이 남은 영어는 믿지 않고 원본을 보인다 (원본이 바뀐 뒤의 묵은 번역 대비)
  if (typeof source === 'string') return hasHangul(source) && typeof en === 'string' && !hasHangul(en) && sameNumbers(source, en) ? en : source;
  if (Array.isArray(source)) return source.map((v, i) => overlay(v, Array.isArray(en) ? en[i] : undefined));
  if (isObj(source)) {
    const out = {};
    for (const [k, v] of Object.entries(source)) out[k] = overlay(v, isObj(en) && !Array.isArray(en) ? en[k] : undefined);
    return out;
  }
  return source;
}

// 원본에서 한글 문자열인데 영어가 없는 자리
export function missingPaths(source, en, path = '', out = []) {
  if (typeof source === 'string') {
    if (hasHangul(source) && typeof en !== 'string') out.push(path);
  } else if (Array.isArray(source)) {
    source.forEach((v, i) => missingPaths(v, Array.isArray(en) ? en[i] : undefined, join(path, i), out));
  } else if (isObj(source)) {
    for (const [k, v] of Object.entries(source)) missingPaths(v, isObj(en) && !Array.isArray(en) ? en[k] : undefined, join(path, k), out);
  }
  return out;
}

// ---- 숫자 맞춰 보기 ----
const KO_UNIT = { 천: 1e3, 만: 1e4, 억: 1e8, 조: 1e12 };
const EN_UNIT = { thousand: 1e3, k: 1e3, million: 1e6, m: 1e6, mn: 1e6, billion: 1e9, bn: 1e9, b: 1e9, trillion: 1e12, tn: 1e12 };
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const num = (s) => Number(s.replace(/,/g, ''));
const close = (a, b) => Math.abs(a - b) <= Math.max(1e-9, Math.abs(a) * 1e-9);

function koNumbers(s) {
  return [...String(s).matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(천|만|억|조|월)?/g)].map(([, n, u]) => ({ n: num(n), unit: u ?? '' }));
}

function enValues(s) {
  return [...String(s).matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(thousand|million|billion|trillion|bn|mn|tn|k|m|b)?(?![a-z])/gi)]
    .flatMap(([, n, u]) => {
      const v = num(n);
      return u ? [v * EN_UNIT[u.toLowerCase()], v] : [v];
    });
}

export function sameNumbers(ko, en) {
  const vals = enValues(en);
  const lower = String(en).toLowerCase();
  return koNumbers(ko).every(({ n, unit }) => {
    if (unit === '월') return vals.some((v) => close(v, n)) || (n >= 1 && n <= 12 && lower.includes(MONTHS[n - 1]));
    if (unit) return vals.some((v) => close(v, n * KO_UNIT[unit]));
    return vals.some((v) => close(v, n));
  });
}

export function checkOverlay(source, en, { hash } = {}) {
  const errors = [];
  const walk = (s, e, path) => {
    if (typeof e === 'string') {
      if (!hasHangul(s)) errors.push(`${path}: 원본 자리에 번역할 한글 문장이 없습니다`);
      else {
        if (hasHangul(e)) errors.push(`${path}: 영어에 한글이 남아 있습니다`);
        if (!sameNumbers(s, e)) errors.push(`${path}: 숫자가 원본과 다릅니다`);
      }
    } else if (Array.isArray(e)) {
      e.forEach((v, i) => walk(Array.isArray(s) ? s[i] : undefined, v, join(path, i)));
    } else if (isObj(e)) {
      for (const [k, v] of Object.entries(e)) {
        if (!path && k === '_source') continue;
        walk(isObj(s) && !Array.isArray(s) ? s[k] : undefined, v, join(path, k));
      }
    }
  };
  walk(source, en, '');
  return { errors, stale: (en?._source ?? '') !== hash, missing: missingPaths(source, en) };
}
