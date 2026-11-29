// ① 이상한 나라의 앨리스 — 크기 물약 줄서기 (ito식 협동 순서 맞히기).
// 각자 비밀 숫자(1~100)를 받고, 같은 주제("How BIG?")로 숫자 대신 영어로 표현한다 → 상의해서 작은 것부터 줄을 선다 → 차례로 뒤집는다.
// 사람이 적으면 퀼(말하는 깃펜)이 카드를 들고 영어 힌트를 말한다. 3판, 틀린 줄마다 장미 하나를 잃는다(장미가 없어도 계속).

import { T, byLv, levelRank, rngFor, shuffle } from './util.js';

/** 주제: 낱말 은행은 작은 값부터. v는 1~100 위의 대략 자리 */
export const THEMES = {
  big: {
    ask: T('How BIG is it?', '얼마나 클까요?'),
    low: T('small', '작다'),
    high: T('big', '크다'),
    more: 'bigger',
    less: 'smaller',
    adj: 'big',
    bank: [
      ['ant', '개미', '🐜', 2],
      ['mouse', '생쥐', '🐭', 8],
      ['apple', '사과', '🍎', 12],
      ['cat', '고양이', '🐱', 22],
      ['dog', '개', '🐶', 32],
      ['child', '어린이', '🧒', 42],
      ['horse', '말', '🐴', 58],
      ['car', '자동차', '🚗', 66],
      ['elephant', '코끼리', '🐘', 80],
      ['house', '집', '🏠', 86],
      ['whale', '고래', '🐋', 93],
      ['mountain', '산', '⛰️', 98],
    ],
  },
  fast: {
    ask: T('How FAST is it?', '얼마나 빠를까요?'),
    low: T('slow', '느리다'),
    high: T('fast', '빠르다'),
    more: 'faster',
    less: 'slower',
    adj: 'fast',
    bank: [
      ['snail', '달팽이', '🐌', 2],
      ['turtle', '거북', '🐢', 6],
      ['duck', '오리', '🦆', 18],
      ['chicken', '닭', '🐔', 24],
      ['child', '어린이', '🧒', 33],
      ['bicycle', '자전거', '🚲', 45],
      ['horse', '말', '🐴', 58],
      ['car', '자동차', '🚗', 70],
      ['cheetah', '치타', '🐆', 82],
      ['train', '고속 열차', '🚄', 88],
      ['airplane', '비행기', '✈️', 95],
      ['rocket', '로켓', '🚀', 99],
    ],
  },
  scary: {
    ask: T('How SCARY is it?', '얼마나 무서울까요?'),
    low: T('not scary', '안 무섭다'),
    high: T('scary', '무섭다'),
    more: 'scarier',
    less: 'less scary',
    adj: 'scary',
    bank: [
      ['bunny', '아기 토끼', '🐰', 3],
      ['butterfly', '나비', '🦋', 7],
      ['puppy', '강아지', '🐶', 10],
      ['spider', '거미', '🕷️', 32],
      ['bee', '벌', '🐝', 38],
      ['dark room', '깜깜한 방', '🌑', 46],
      ['big dog', '큰 개', '🐕', 52],
      ['snake', '뱀', '🐍', 64],
      ['ghost', '유령', '👻', 72],
      ['shark', '상어', '🦈', 80],
      ['tiger', '호랑이', '🐯', 85],
      ['dragon', '용', '🐉', 95],
    ],
  },
  yummy: {
    ask: T('How YUMMY is it?', '얼마나 맛있을까요?'),
    low: T('yucky', '맛없다'),
    high: T('yummy', '맛있다'),
    more: 'yummier',
    less: 'less yummy',
    adj: 'yummy',
    bank: [
      ['mud', '진흙', '🟤', 1],
      ['soap', '비누', '🧼', 3],
      ['raw onion', '생양파', '🧅', 14],
      ['broccoli', '브로콜리', '🥦', 30],
      ['rice', '밥', '🍚', 48],
      ['apple', '사과', '🍎', 58],
      ['banana', '바나나', '🍌', 63],
      ['fried chicken', '치킨', '🍗', 80],
      ['pizza', '피자', '🍕', 85],
      ['chocolate', '초콜릿', '🍫', 89],
      ['ice cream', '아이스크림', '🍦', 93],
      ['birthday cake', '생일 케이크', '🎂', 97],
    ],
  },
  hot: {
    ask: T('How HOT is it?', '얼마나 뜨거울까요?'),
    low: T('cold', '차갑다'),
    high: T('hot', '뜨겁다'),
    more: 'hotter',
    less: 'colder',
    adj: 'hot',
    bank: [
      ['ice cube', '얼음', '🧊', 2],
      ['snowman', '눈사람', '⛄', 5],
      ['cold water', '찬물', '💧', 14],
      ['rainy day', '비 오는 날', '🌧️', 30],
      ['sunny day', '맑은 날', '☀️', 52],
      ['warm bath', '따뜻한 목욕', '🛁', 60],
      ['hot soup', '뜨거운 국', '🍲', 72],
      ['campfire', '모닥불', '🔥', 84],
      ['volcano', '화산', '🌋', 95],
      ['the sun', '태양', '🌞', 99],
    ],
  },
  old: {
    ask: T('How OLD is it?', '얼마나 오래되었을까요?'),
    low: T('young', '어리다'),
    high: T('old', '오래되다'),
    more: 'older',
    less: 'younger',
    adj: 'old',
    bank: [
      ['baby', '아기', '👶', 2],
      ['puppy', '강아지', '🐶', 5],
      ['child', '어린이', '🧒', 12],
      ['teenager', '십 대', '🧑', 22],
      ['teacher', '선생님', '🧑‍🏫', 40],
      ['grandpa', '할아버지', '👴', 75],
      ['old tree', '오래된 나무', '🌳', 85],
      ['castle', '성', '🏰', 92],
      ['dinosaur', '공룡', '🦕', 99],
    ],
  },
  loud: {
    ask: T('How LOUD is it?', '얼마나 시끄러울까요?'),
    low: T('quiet', '조용하다'),
    high: T('loud', '시끄럽다'),
    more: 'louder',
    less: 'quieter',
    adj: 'loud',
    bank: [
      ['whisper', '속삭임', '🤫', 3],
      ['cat', '고양이', '🐱', 10],
      ['talking', '말소리', '🗣️', 30],
      ['dog', '개 짖는 소리', '🐕', 48],
      ['school bell', '학교 종', '🔔', 58],
      ['crying baby', '우는 아기', '👶', 64],
      ['drum', '북', '🥁', 72],
      ['thunder', '천둥', '⛈️', 86],
      ['fireworks', '불꽃놀이', '🎆', 92],
      ['rocket', '로켓 발사', '🚀', 98],
    ],
  },
  heavy: {
    ask: T('How HEAVY is it?', '얼마나 무거울까요?'),
    low: T('light', '가볍다'),
    high: T('heavy', '무겁다'),
    more: 'heavier',
    less: 'lighter',
    adj: 'heavy',
    bank: [
      ['feather', '깃털', '🪶', 1],
      ['paper', '종이', '📄', 3],
      ['apple', '사과', '🍎', 9],
      ['book', '책', '📖', 16],
      ['cat', '고양이', '🐱', 26],
      ['child', '어린이', '🧒', 40],
      ['horse', '말', '🐴', 70],
      ['car', '자동차', '🚗', 82],
      ['elephant', '코끼리', '🐘', 92],
      ['ship', '배', '🚢', 98],
    ],
  },
  /** 피날레: 블롯의 용기 */
  brave: {
    ask: T('How BRAVE is it?', '얼마나 용감할까요?'),
    low: T('scared', '겁이 많다'),
    high: T('brave', '용감하다'),
    more: 'braver',
    less: 'less brave',
    adj: 'brave',
    bank: [
      ['mouse', '생쥐', '🐭', 4],
      ['bunny', '아기 토끼', '🐰', 9],
      ['kitten', '아기 고양이', '🐱', 15],
      ['child', '어린이', '🧒', 35],
      ['dog', '개', '🐶', 46],
      ['lion', '사자', '🦁', 70],
      ['firefighter', '소방관', '🧑‍🚒', 82],
      ['knight', '기사', '🛡️', 88],
      ['superhero', '슈퍼히어로', '🦸', 96],
    ],
  },
};

export const ITO_THEMES = ['big', 'fast', 'scary', 'yummy', 'hot', 'old', 'loud', 'heavy'];

const bankOf = (theme) => THEMES[theme].bank.map(([w, ko, e, v]) => ({ w, ko, e, v }));
const art = (w) => (/^[aeiou]/.test(w) ? 'an' : 'a');
const withArt = (w) =>
  /^(the |fried |rainy |sunny |warm |hot |cold |big |old |dark |school |crying |raw |birthday )/.test(w) ||
  (/s$/.test(w) && !/ss$/.test(w))
    ? w
    : `${art(w)} ${w}`;

/** 숫자 근처 낱말 3개 (가까운 순) */
export function nearWords(theme, num, k = 3) {
  return bankOf(theme)
    .map((b) => ({ ...b, d: Math.abs(b.v - num) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, k);
}

/** 숫자 바로 아래·위 낱말 (비교 문장용) */
export function between(theme, num) {
  const bank = bankOf(theme);
  let lo = null;
  let hi = null;
  for (const b of bank) {
    if (b.v <= num) lo = b;
    else if (!hi) hi = b;
  }
  return { lo, hi };
}

/** 수준별 말하기 틀 · 힌트 3단계 (마지막은 그대로 읽을 문장) */
export function itoHelp(theme, num, lv) {
  const th = THEMES[theme];
  const near = nearWords(theme, num);
  const { lo, hi } = between(theme, num);
  const top = near[0];
  const frames = {
    basic: T(`${top.w}!`, `숫자 대신 낱말 하나: "${top.w}!"`),
    im1: T('My card is like ___.', '"My card is like ___." (내 카드는 ___ 같아요)'),
    im2: T(`My card is ${th.more} than ___ but ${th.less} than ___.`, '___보다 크고/작다고 비교해요'),
    im3: T(`I think my card is about as ${th.adj} as ___, because ___.`, '비슷한 것과 이유를 함께 말해요'),
  };
  const ready = {
    basic: T(`${top.w}!`, `${top.ko}!`),
    im1: T(`My card is like ${withArt(top.w)}.`, `내 카드는 ${top.ko} 같아요.`),
    im2:
      lo && hi
        ? T(
            `My card is ${th.more} than ${withArt(lo.w)} but ${th.less} than ${withArt(hi.w)}.`,
            `${lo.ko}보다는 ${th.high.ko}고 ${hi.ko}보다는 ${th.low.ko}요.`
          )
        : T(`My card is like ${withArt(top.w)}.`, `내 카드는 ${top.ko} 같아요.`),
    im3: T(
      `I think my card is about as ${th.adj} as ${withArt(top.w)}, because ${hi ? `it is not as ${th.adj} as ${withArt(hi.w)}` : `it is very ${th.adj}`}.`,
      `${top.ko} 정도라고 생각해요. 이유도 말해요.`
    ),
  };
  return {
    frame: byLv(frames, lv),
    hints: [
      T(
        `Words near your number: ${near.map((x) => x.w).join(', ')}`,
        `내 숫자 근처 낱말: ${near.map((x) => `${x.e} ${x.ko}`).join(', ')}`
      ),
      byLv(frames, lv),
      byLv(ready, lv),
    ],
    near,
  };
}

/** 퀼의 카드 힌트 (영어 한 문장) */
export function quillLine(theme, num) {
  const top = nearWords(theme, num, 1)[0];
  return T(`My card is like ${withArt(top.w)}.`, `내 카드는 ${top.ko} 같아요.`);
}

/**
 * 판 만들기: 카드 = {id, owner(플레이어 번호, -1 = 퀼), num}
 * @param {{seed: number, levels: string[], themes?: string[], rounds?: number}} o
 */
export function buildIto({ seed, levels, themes, tag = 'ito' }) {
  const n = levels.length;
  const r = rngFor(seed, tag);
  const pickThemes = themes ?? shuffle(r, ITO_THEMES).slice(0, 3);
  return pickThemes.map((theme, round) => {
    const per = levels.map((lv) => (round === 2 && levelRank(lv) >= 2 && n > 1 ? 2 : 1));
    const minTotal = round === 2 ? 4 : 3;
    let total = per.reduce((a, b) => a + b, 0);
    const quill = Math.max(0, minTotal - total);
    total += quill;
    const nums = shuffle(
      r,
      [...Array(98).keys()].map((x) => x + 2)
    ).slice(0, Math.min(total, 7));
    const cards = [];
    let k = 0;
    per.forEach((c, p) => {
      for (let j = 0; j < c && k < nums.length; j++) cards.push({ id: `c${round}${k}`, owner: p, num: nums[k++] });
    });
    for (let j = 0; j < quill && k < nums.length; j++) cards.push({ id: `c${round}${k}`, owner: -1, num: nums[k++] });
    return { theme, cards };
  });
}

/* ---------- 판 진행 (방장 규칙). 상태 sub = {phase, slot, shown, mistakes, at} ---------- */

export function itoStart(now) {
  return { phase: 'place', slot: {}, shown: 0, mistakes: 0, at: now };
}

/** 실제 순서(작은 수부터) */
export const sortedIds = (round) => [...round.cards].sort((a, b) => a.num - b.num).map((c) => c.id);

/** 줄에 놓인 순서대로 카드 id (빈자리는 null) */
export function lineOf(sub, round) {
  const k = round.cards.length;
  const line = Array(k).fill(null);
  for (const [id, s] of Object.entries(sub.slot || {})) if (s >= 0 && s < k) line[s] = id;
  return line;
}

/** 틀린 곳 수: 앞 카드보다 작은 카드가 나오는 자리 */
export function mistakesOf(sub, round) {
  const nums = Object.fromEntries(round.cards.map((c) => [c.id, c.num]));
  const line = lineOf(sub, round);
  let m = 0;
  for (let i = 1; i < line.length; i++) if (nums[line[i]] < nums[line[i - 1]]) m++;
  return m;
}

/** @returns {boolean} 바뀌었나 */
export function itoAct(sub, a, round, now) {
  const k = round.cards.length;
  if (a.a === 'ito.place' && sub.phase === 'place') {
    const card = round.cards.find((c) => c.id === a.card);
    const to = Number(a.slot);
    if (!card || !(to >= -1 && to < k)) return false;
    const from = sub.slot[card.id] ?? -1;
    if (from === to) return false;
    const other = Object.keys(sub.slot).find((id) => sub.slot[id] === to && id !== card.id);
    if (other && to >= 0) {
      if (from >= 0) sub.slot[other] = from;
      else delete sub.slot[other];
    }
    if (to < 0) delete sub.slot[card.id];
    else sub.slot[card.id] = to;
    return true;
  }
  if (a.a === 'ito.lock' && sub.phase === 'place') {
    if (lineOf(sub, round).some((x) => !x)) return false;
    sub.phase = 'reveal';
    sub.shown = 0;
    sub.at = now;
    return true;
  }
  return false;
}

export const REVEAL_MS = 1100;

/** 하나씩 뒤집기. 다 뒤집으면 phase=result */
export function itoTick(sub, round, now) {
  if (sub.phase !== 'reveal') return false;
  const k = round.cards.length;
  const want = Math.min(k, Math.floor((now - sub.at) / REVEAL_MS) + 1);
  if (want <= sub.shown) return false;
  sub.shown = want;
  if (sub.shown >= k) {
    sub.mistakes = mistakesOf(sub, round);
    sub.phase = 'result';
  }
  return true;
}
