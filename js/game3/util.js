// 미션 3 공통 조각 (순수 함수)

import { LEVELS, levelRank, rngFor, pick, shuffle, randInt, hash32 } from '../game/logic.js';

export { LEVELS, levelRank, rngFor, pick, shuffle, randInt, hash32 };

export const T = (en, ko) => ({ en, ko });

/** 수준별 값 {basic, im1, im2, im3} → 그 수준(없으면 한 단계씩 아래) */
export function byLv(map, lv) {
  for (let r = levelRank(lv); r >= 0; r--) if (map[LEVELS[r]] !== undefined) return map[LEVELS[r]];
  return map.basic ?? map.im1 ?? map.im2 ?? map.im3;
}
export const minLevel = (levels) => levels.reduce((lo, lv) => (levelRank(lv) < levelRank(lo) ? lv : lo), 'im3');
export const maxLevel = (levels) => levels.reduce((hi, lv) => (levelRank(lv) > levelRank(hi) ? lv : hi), 'basic');
export const lower = (a, b) => (levelRank(a) <= levelRank(b) ? a : b);

export const clone = (o) => JSON.parse(JSON.stringify(o));

/** 소문자 · 글자와 숫자만 · 공백 하나 */
export const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** 아주 간단한 어간: 복수형 · ing · ed 를 떼어 비교용으로 */
export function stem(w) {
  let x = norm(w).replace(/'s$/, '');
  if (x.length > 4 && x.endsWith('ies')) return `${x.slice(0, -3)}y`;
  if (x.length > 4 && /(ches|shes|xes|sses|oes)$/.test(x)) return x.slice(0, -2);
  if (x.length > 3 && x.endsWith('s') && !x.endsWith('ss')) x = x.slice(0, -1);
  if (x.length > 5 && x.endsWith('ing')) x = x.slice(0, -3);
  else if (x.length > 4 && x.endsWith('ed')) x = x.slice(0, -2);
  return x;
}

/** 낱말이 될 수 있는 원형들: riding → rid·ride, running → runn·run, cried → cri·cry */
export function stems(w) {
  const x = norm(w).replace(/'s$/, '');
  const out = new Set([x, stem(x)]);
  if (x.length > 4 && x.endsWith('ies')) out.add(`${x.slice(0, -3)}y`);
  if (x.length > 4 && /(ches|shes|xes|sses|oes)$/.test(x)) out.add(x.slice(0, -2));
  if (x.length > 3 && x.endsWith('s') && !x.endsWith('ss')) out.add(x.slice(0, -1));
  for (const suf of ['ing', 'ed']) {
    if (x.length > suf.length + 2 && x.endsWith(suf)) {
      const b = x.slice(0, -suf.length);
      out.add(b);
      out.add(`${b}e`);
      if (/(.)\1$/.test(b)) out.add(b.slice(0, -1));
      if (suf === 'ed' && b.endsWith('i')) out.add(`${b.slice(0, -1)}y`);
    }
  }
  out.delete('');
  return out;
}

/** 두 낱말이 거의 같은가 (원형이 겹치거나, 5글자 이상에서 한 글자 차이) */
export function sameWord(a, b, { typo = true } = {}) {
  const xs = stems(a);
  const ys = stems(b);
  if (!xs.size || !ys.size) return false;
  for (const x of xs) if (ys.has(x)) return true;
  const x = stem(a);
  const y = stem(b);
  if (!typo || Math.min(x.length, y.length) < 5) return false;
  return editDistance(x, y) <= 1;
}

export function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

/** 글에 낱말(또는 비슷한 말)이 들어 있나. 여러 낱말 표현("ice cream")도 된다 */
export function mentions(text, word, alts = []) {
  const words = norm(text).split(' ').filter(Boolean);
  for (const target of [word, ...alts]) {
    const parts = norm(target).split(' ').filter(Boolean);
    if (!parts.length) continue;
    for (let i = 0; i + parts.length <= words.length; i++) {
      if (parts.every((p, k) => sameWord(words[i + k], p))) return true;
    }
  }
  return false;
}

/** 영어 낱말 하나인가 (Just One 힌트) */
export const oneWord = (s) => /^[a-z][a-z'-]{0,23}$/i.test(String(s ?? '').trim());

export const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** 사람 n명에게 k개를 돌아가며 나눔 → [[...], ...] */
export function deal(items, n) {
  const out = Array.from({ length: n }, () => []);
  items.forEach((x, i) => out[i % n].push(x));
  return out;
}

/** 0~n-1 중 i를 뺀 것들 */
export const others = (n, i) => [...Array(n).keys()].filter((k) => k !== i);
