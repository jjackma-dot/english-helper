// 오로라 특급 (미션 2) 사건 규칙: 순수 함수만 (화면·글 없음, 단위 테스트 대상).
// 용의자 6명은 겉모습 세 가지(키가 큰가 · 부츠를 신었나 · 장갑을 꼈나)가 모두 다르다(000·111 조합은 없음).
// 범인 c와, c와 딱 한 가지만 다른 "붉은 청어" h를 고른다. 회의 1에서 특징 t1로 셋을, 회의 2에서 특징 t2로 하나를 풀어 주면
// c와 h만 남고, 마지막 회의에서 특징 t3과 h의 비밀(엉뚱한 알리바이)로 범인이 가려진다.

import { hash32, levelRank, pick, rngFor, shuffle } from '../game/logic.js';

export const TRAITS = ['tall', 'boots', 'gloves'];

/** 겉모습 (그림·증거·추리에 함께 쓴다) */
export const LOOKS = {
  mia: { tall: true, boots: true, gloves: false },
  max: { tall: true, boots: false, gloves: true },
  han: { tall: true, boots: false, gloves: false },
  leo: { tall: false, boots: true, gloves: true },
  ruby: { tall: false, boots: false, gloves: true },
  toby: { tall: false, boots: true, gloves: false },
};
export const SUSPECT_IDS = Object.keys(LOOKS);

const diff = (a, b) => TRAITS.filter((t) => LOOKS[a][t] !== LOOKS[b][t]);

/**
 * 사건: 범인 · 붉은 청어 · 특징을 밝히는 순서 · 회의마다 풀려나는 사람
 * @returns {{culprit: string, herring: string, order: string[], cleared: string[][]}}
 */
export function caseOf(seed) {
  const r = rngFor(seed, 'aurora-case');
  const culprit = pick(r, SUSPECT_IDS);
  const herring = pick(
    r,
    SUSPECT_IDS.filter((id) => id !== culprit && diff(id, culprit).length === 1)
  );
  const t3 = diff(herring, culprit)[0];
  const [t1, t2] = shuffle(
    r,
    TRAITS.filter((t) => t !== t3)
  );
  const others = SUSPECT_IDS.filter((id) => id !== culprit && id !== herring);
  const first = others.filter((id) => LOOKS[id][t1] !== LOOKS[culprit][t1]);
  const second = others.filter((id) => !first.includes(id) && LOOKS[id][t2] !== LOOKS[culprit][t2]);
  return { culprit, herring, order: [t1, t2, t3], cleared: [first, second, [herring]] };
}

/** 회의 m(0~2)까지 밝혀진 특징으로 풀어 줄 수 있는 사람 (마지막 회의는 h의 비밀이 밝혀져 h도 풀린다) */
export function clearableBy(kase, m) {
  const out = [];
  for (let i = 0; i <= Math.min(m, 2); i++) out.push(...kase.cleared[i]);
  return out;
}

/* ---------- 회의마다 증거 카드 4장 ---------- */

// 카드 종류: trait(그 회의의 특징) · time(불이 꺼진 시각) · claimC/claimH(두 사람이 말한 알리바이)
// · breakC/breakH(그 알리바이가 거짓이라는 기록) · hintH(h의 비밀 단서) · proofH(h의 비밀 증거) · trace(범인의 소리·냄새) · motive(범인의 쪽지)
export const MEETING_CARDS = [
  ['trait', 'time', 'claimC', 'claimH'],
  ['trait', 'breakC', 'breakH', 'hintH'],
  ['trait', 'proofH', 'trace', 'motive'],
];
export const MEETINGS = MEETING_CARDS.length;

/** 회의 m의 카드 k를 받는 사람 (회의마다 한 칸씩 돌아 핵심 카드가 여러 사람에게 간다) */
export const cardOwner = (m, k, n) => (k + m) % n;

/** 카드 id (저장·비교용) */
export const cardId = (m, k) => `m${m}k${k}`;

/* ---------- 방장 비밀번호 (쉬운 모드 수락) ---------- */

/** 방장(팀을 만든 폰) 비밀번호 4자리. 모든 폰이 같은 값을 계산하지만 화면에는 방장 폰에만 보인다 */
export const hostPin = (seed) => String(1000 + (hash32(`aurora-host:${seed}`) % 9000));

/* ---------- 힌트: 기다려야 열린다 (10초 → 20초 → 30초) ---------- */

export const HINT_WAIT = [10, 20, 30];

/**
 * @param {{start?: number, seen?: number[]}} rec 힌트 창을 처음 연 때, 힌트를 본 때들 (ms)
 * @returns {{open: number, next: number|null, wait: number}} 볼 수 있는 힌트 수, 다음 힌트 번호, 남은 초
 */
export function hintState(rec, now) {
  const seen = rec?.seen ?? [];
  const open = seen.length;
  if (open >= HINT_WAIT.length) return { open, next: null, wait: 0 };
  const base = open === 0 ? (rec?.start ?? now) : seen[open - 1];
  const wait = Math.max(0, Math.ceil((base + HINT_WAIT[open] * 1000 - now) / 1000));
  return { open, next: open, wait };
}

/* ---------- 말하기 규칙 (수준별 최소 시간 · 꼭 넣을 낱말 수) ---------- */

export const SPEAK_RULES = {
  basic: { minSec: 3, keywords: 1 },
  im1: { minSec: 5, keywords: 2 },
  im2: { minSec: 8, keywords: 2 },
  im3: { minSec: 12, keywords: 3, reason: true },
};
export const speakRule = (lv) => SPEAK_RULES[lv] ?? SPEAK_RULES.im1;

/**
 * 말한 시간 재기. 녹음 조각이 들어올 때마다 push(그 조각의 가장 큰 소리, 지금까지 녹음한 초) → 지금까지 말한 초.
 * 목소리 조각 사이를 gap초보다 짧게 쉬었으면 쉰 틈도 말한 시간에 넣는다 (낱말 사이 숨 쉬기). 길게 쉬면 그 틈은 빼고 센다.
 */
export function voiceTimer({ threshold = 0.03, gap = 1.2 } = {}) {
  let voiced = 0;
  let last = 0;
  let lastVoice = -1;
  return {
    push(peak, seconds) {
      const dt = Math.max(0, seconds - last);
      last = seconds;
      if (peak >= threshold) {
        voiced += lastVoice >= 0 && seconds - lastVoice <= gap ? seconds - lastVoice : dt;
        lastVoice = seconds;
      }
      return voiced;
    },
    get seconds() {
      return voiced;
    },
  };
}

/* ---------- 손 미니게임 고르기 ---------- */

export const MICRO_KINDS = ['ticket', 'order', 'wires', 'simon', 'needle', 'pairs', 'odd', 'code'];

/** 단서를 열 때마다 미니게임을 무작위로 (같은 단서를 다시 해도 같은 판이면 같은 종류) */
export function microFor(seed, key, avoid = null) {
  const r = rngFor(seed, `micro:${key}`);
  const list = MICRO_KINDS.filter((k) => k !== avoid);
  return pick(r, list);
}

/* ---------- 역할 (꾸밈 + 마지막 발표) ---------- */

export const ROLES2 = {
  lead: { emoji: '🕵️', name: '수석 탐정', en: 'Lead Detective', job: '마지막 회의에서 범인을 지목하는 발표를 해요.' },
  forensic: { emoji: '🔦', name: '감식 담당', en: 'Forensics', job: '터널에서 흔적을 살펴요.' },
  interviewer: { emoji: '📒', name: '탐문 담당', en: 'Interviewer', job: '터널에서 승객의 말을 기록해요.' },
  tracker: { emoji: '🗺️', name: '추적 담당', en: 'Tracker', job: '터널에서 기록과 시간표를 확인해요.' },
};

/** 가장 높은 수준(같으면 먼저 고른 사람)이 수석 탐정, 나머지는 차례로 */
export function assignRoles2(levels) {
  const n = levels.length;
  const order = levels.map((lv, i) => ({ i, r: levelRank(lv) })).sort((a, b) => b.r - a.r || a.i - b.i);
  const roles = Array(n).fill('');
  const lead = order[0].i;
  roles[lead] = 'lead';
  const rest = ['forensic', 'interviewer', 'tracker'];
  for (const { i } of order) if (!roles[i]) roles[i] = rest.shift();
  return { roles, lead };
}
