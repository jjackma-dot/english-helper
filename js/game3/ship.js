// ② 보물섬 — 폭풍 속 갑판 (Spaceteam·KTANE식 외치기 협동).
// 폰마다 조종판(키·돛·갑판·망루)이 다르다. 내 화면에 뜬 명령의 장치는 친구 조종판에 있으니 영어로 외쳐 알려 준다.
// 친구가 장치를 움직이면 방장 폰이 맞았는지 판정한다(명령·완료는 바로 모두에게 보인다).
// 3판: 1) 잔잔한 폭풍 2) 잉크가 장치 이름을 가린다(색·자리로 설명) 3) '한 배 네 손' — 각자 한 방향만 맡아 함께 암초를 피해 섬으로.
// 명령의 말 난이도는 '외치는 사람과 받는 사람 중 낮은 수준', 장치 이름은 받는 사람 조종판의 이름 그대로다.

import { T, NUM_WORDS, byLv, levelRank, lower, pick, rngFor, shuffle } from './util.js';

/* ---------- 조종판 ---------- */

// 장치: kind btn(누르기 횟수) · sw(켜기/끄기) · dial(1~5) · lever(0 아래 · 1 가운데 · 2 위)
// on/off: 스위치의 영어 동사 (켜다/끄다, 올리다/내리다, 열다/닫다)
export const STATIONS = [
  {
    id: 'helm',
    name: T('Helm', '키'),
    emoji: '🧭',
    controls: [
      {
        id: 'wheel',
        kind: 'dial',
        emoji: '☸️',
        color: 'brown',
        label: { basic: 'big wheel', im1: 'ship wheel', im2: 'steering wheel', im3: 'helm wheel' },
        ko: '키 바퀴',
      },
      {
        id: 'horn',
        kind: 'btn',
        emoji: '📯',
        color: 'red',
        label: { basic: 'red horn', im1: 'horn', im2: 'foghorn', im3: 'signal horn' },
        ko: '나팔',
      },
      {
        id: 'lamp',
        kind: 'sw',
        emoji: '🏮',
        color: 'yellow',
        on: 'turn on',
        off: 'turn off',
        label: { basic: 'yellow lamp', im1: 'lantern', im2: 'deck lantern', im3: 'port lantern' },
        ko: '등불',
      },
      {
        id: 'speed',
        kind: 'lever',
        emoji: '🎚️',
        color: 'green',
        label: { im1: 'speed lever', im2: 'speed lever', im3: 'throttle' },
        ko: '속도 손잡이',
      },
    ],
  },
  {
    id: 'sails',
    name: T('Sails', '돛'),
    emoji: '⛵',
    controls: [
      {
        id: 'flag',
        kind: 'sw',
        emoji: '🚩',
        color: 'red',
        on: 'raise',
        off: 'lower',
        label: { basic: 'red flag', im1: 'flag', im2: 'pirate flag', im3: 'signal flag' },
        ko: '깃발',
      },
      {
        id: 'wind',
        kind: 'dial',
        emoji: '🌀',
        color: 'blue',
        label: { basic: 'blue dial', im1: 'wind dial', im2: 'wind gauge', im3: 'weather vane' },
        ko: '바람 다이얼',
      },
      {
        id: 'bell',
        kind: 'btn',
        emoji: '🔔',
        color: 'gold',
        label: { basic: 'gold bell', im1: 'bell', im2: "ship's bell", im3: 'alarm bell' },
        ko: '종',
      },
      {
        id: 'sail',
        kind: 'lever',
        emoji: '⛵',
        color: 'white',
        label: { im1: 'sail rope', im2: 'mainsail', im3: 'topsail' },
        ko: '돛 줄',
      },
    ],
  },
  {
    id: 'deck',
    name: T('Deck', '갑판'),
    emoji: '⚓',
    controls: [
      {
        id: 'pump',
        kind: 'btn',
        emoji: '💧',
        color: 'blue',
        label: { basic: 'blue button', im1: 'water pump', im2: 'water pump', im3: 'bilge pump' },
        ko: '물 펌프',
      },
      {
        id: 'hatch',
        kind: 'sw',
        emoji: '🚪',
        color: 'brown',
        on: 'open',
        off: 'close',
        label: { basic: 'brown door', im1: 'hatch', im2: 'cargo hatch', im3: 'cargo hatch' },
        ko: '짐칸 문',
      },
      {
        id: 'cannon',
        kind: 'dial',
        emoji: '💣',
        color: 'black',
        label: { basic: 'black dial', im1: 'cannon dial', im2: 'cannon angle', im3: 'cannon angle' },
        ko: '대포 각도',
      },
      {
        id: 'anchor',
        kind: 'lever',
        emoji: '⚓',
        color: 'gray',
        label: { im1: 'anchor', im2: 'anchor chain', im3: 'anchor chain' },
        ko: '닻',
      },
    ],
  },
  {
    id: 'lookout',
    name: T('Lookout', '망루'),
    emoji: '🔭',
    controls: [
      {
        id: 'scope',
        kind: 'dial',
        emoji: '🔭',
        color: 'purple',
        label: { basic: 'purple dial', im1: 'telescope', im2: 'telescope zoom', im3: 'spyglass zoom' },
        ko: '망원경',
      },
      {
        id: 'light',
        kind: 'sw',
        emoji: '💡',
        color: 'yellow',
        on: 'turn on',
        off: 'turn off',
        label: { basic: 'light', im1: 'searchlight', im2: 'searchlight', im3: 'searchlight' },
        ko: '탐조등',
      },
      {
        id: 'drum',
        kind: 'btn',
        emoji: '🥁',
        color: 'green',
        label: { basic: 'green drum', im1: 'drum', im2: 'warning drum', im3: 'warning drum' },
        ko: '북',
      },
      {
        id: 'ladder',
        kind: 'lever',
        emoji: '🪜',
        color: 'brown',
        label: { im1: 'rope ladder', im2: 'rope ladder', im3: 'rope ladder' },
        ko: '줄사다리',
      },
    ],
  },
];

export const COLOR_KO = {
  brown: '갈색',
  red: '빨간',
  yellow: '노란',
  green: '초록',
  blue: '파란',
  gold: '금색',
  white: '하얀',
  black: '까만',
  gray: '회색',
  purple: '보라',
};

/** 플레이어 p의 조종판: 장치 목록 (Basic은 손잡이 없이 3개) */
export function panelOf(p, lv, n) {
  const st = STATIONS[n === 1 ? 0 : p % 4];
  const list = st.controls.filter((c) => !(c.kind === 'lever' && levelRank(lv) === 0));
  return {
    station: st.id,
    name: st.name,
    emoji: st.emoji,
    controls: list.map((c) => ({ ...c, label: byLv(c.label, lv) ?? c.label.im1, labels: undefined })),
  };
}

export const INITIAL = { btn: 0, sw: false, dial: 1, lever: 0 };

/* ---------- 명령 만들기 ---------- */

const LEVER_POS = ['down', 'middle', 'up'];
const RIDDLES = [
  { n: 1, en: 'the number of noses on your face', ko: '얼굴에 있는 코의 수' },
  { n: 2, en: 'the number of days in a weekend', ko: '주말의 날 수' },
  { n: 2, en: 'the number of wheels on a bicycle', ko: '자전거 바퀴 수' },
  { n: 3, en: 'the number of sides on a triangle', ko: '삼각형의 변 수' },
  { n: 4, en: 'the number of legs on a dog', ko: '개의 다리 수' },
  { n: 5, en: 'the number of fingers on one hand', ko: '한 손의 손가락 수' },
];
const pressWord = (k) => (k === 1 ? 'once' : k === 2 ? 'twice' : `${NUM_WORDS[k]} times`);
/** 스위치 상태 말: 등불 on/off · 깃발 up/down · 문 open/closed */
export const swState = (ctl, v) =>
  ctl.on === 'raise' ? (v ? 'up' : 'down') : ctl.on === 'open' ? (v ? 'open' : 'closed') : v ? 'on' : 'off';
/** "turn on" → "turn it on", "raise" → "raise it" */
const verbIt = (verb) => (verb.startsWith('turn ') ? `turn it ${verb.slice(5)}` : `${verb} it`);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * 명령 하나. cur = 받는 사람 장치의 지금 값 (상대적인 명령의 목표 계산용)
 * @returns {{kind: string, target: any, n?: number, text: {en: string, ko: string}}}
 */
export function makeOrder(r, ctl, lv, cur) {
  const L = ctl.label;
  const the = `the ${L}`;
  const rank = levelRank(lv);
  if (ctl.kind === 'btn') {
    const k = rank === 0 ? 1 : 1 + Math.floor(r() * 3);
    if (rank >= 3 && k > 1 && r() < 0.6) {
      const rid = pick(
        r,
        RIDDLES.filter((x) => x.n === k)
      );
      if (rid)
        return {
          kind: 'btn',
          n: k,
          text: T(`Press ${the} — as many times as ${rid.en}!`, `${ctl.ko}를 ${rid.ko}만큼 (${k}번)`),
        };
    }
    const verb = ctl.id === 'bell' ? 'Ring' : ctl.id === 'drum' ? 'Hit' : ctl.id === 'horn' ? 'Blow' : 'Push';
    const en = rank === 0 ? `${verb} ${the}!` : `${verb} ${the} ${pressWord(k)}!`;
    return { kind: 'btn', n: k, text: T(en, `${ctl.ko} ${k}번 누르기`) };
  }
  if (ctl.kind === 'sw') {
    const want = !cur;
    const verb = want ? ctl.on : ctl.off;
    if (rank >= 3 && r() < 0.5)
      return {
        kind: 'sw',
        target: want,
        text: T(
          `If ${the} is ${swState(ctl, cur)}, ${verbIt(verb)}!`,
          `${ctl.ko}: 지금과 반대로 (${want ? '켜기/올리기/열기' : '끄기/내리기/닫기'})`
        ),
      };
    if (rank >= 2 && r() < 0.4)
      return {
        kind: 'sw',
        target: want,
        text: T(`Quick! ${cap(verb)} ${the} now!`, `${ctl.ko} ${want ? '켜기·올리기·열기' : '끄기·내리기·닫기'}`),
      };
    return {
      kind: 'sw',
      target: want,
      text: T(`${cap(verb)} ${the}!`, `${ctl.ko} ${want ? '켜기·올리기·열기' : '끄기·내리기·닫기'}`),
    };
  }
  if (ctl.kind === 'dial') {
    const choices = [1, 2, 3, 4, 5].filter((v) => v !== cur);
    if (rank >= 2 && r() < 0.45) {
      const ups = choices.filter((v) => v > cur);
      const downs = choices.filter((v) => v < cur);
      const goUp = ups.length && (!downs.length || r() < 0.5);
      const target = goUp ? pick(r, ups) : pick(r, downs);
      const d = Math.abs(target - cur);
      return {
        kind: 'dial',
        target,
        text: T(
          `Turn ${the} ${goUp ? 'up' : 'down'} by ${NUM_WORDS[d]}!`,
          `${ctl.ko}를 ${d}만큼 ${goUp ? '올리기' : '내리기'} (→ ${target})`
        ),
      };
    }
    const target = pick(r, choices);
    if (rank >= 3 && r() < 0.6) {
      const rid = pick(
        r,
        RIDDLES.filter((x) => x.n === target)
      );
      if (rid)
        return { kind: 'dial', target, text: T(`Set ${the} to ${rid.en}!`, `${ctl.ko}를 ${rid.ko}에 (→ ${target})`) };
    }
    const num = rank === 0 ? String(target) : NUM_WORDS[target];
    return { kind: 'dial', target, text: T(`Set ${the} to ${num}!`, `${ctl.ko}를 ${target}에 맞추기`) };
  }
  // lever
  const choices = [0, 1, 2].filter((v) => v !== cur);
  const target = pick(r, choices);
  const pos = LEVER_POS[target];
  let en;
  if (rank >= 3)
    en =
      target === 1
        ? `Put ${the} halfway!`
        : target === 2
          ? `Raise ${the} all the way to the top!`
          : `Lower ${the} all the way down!`;
  else if (rank >= 2)
    en = target === 1 ? `Move ${the} to the middle!` : `${target === 2 ? 'Push' : 'Pull'} ${the} ${pos}!`;
  else en = target === 1 ? `Put ${the} in the middle!` : `${target === 2 ? 'Push' : 'Pull'} ${the} ${pos}!`;
  return {
    kind: 'lever',
    target,
    text: T(en, `${ctl.ko}를 ${target === 2 ? '위로' : target === 1 ? '가운데로' : '아래로'}`),
  };
}

/** 장치 값이 명령을 채웠나 */
export function satisfied(order, value, presses) {
  if (order.kind === 'btn') return presses - (order.base || 0) >= order.n;
  return value === order.target;
}

/* ---------- 판 설정 ---------- */

/** 명령 제한 시간(초): 가장 낮은 수준 기준, 판마다 조금씩 짧게 */
export function orderSeconds(minLv, round) {
  const base = [15, 13, 11, 10][levelRank(minLv)];
  return Math.max(7, base - round * 1.5);
}
export const ROUND_MS = 60000;
export const MAZE_MS = 80000;
export const needOrders = (n) => (n === 1 ? 5 : n * 3);

/** '한 배 네 손': 사람마다 맡은 방향 */
export function dirsOf(p, n) {
  if (n === 1) return ['up', 'right', 'down', 'left'];
  if (n === 2) return p === 0 ? ['up', 'down'] : ['left', 'right'];
  if (n === 3) return [['up'], ['right'], ['down', 'left']][p];
  return [['up'], ['right'], ['down'], ['left']][p];
}
export const DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const DIR_KO = { up: '위', down: '아래', left: '왼쪽', right: '오른쪽' };

/** 암초 지도: 출발(왼쪽 아래) → 섬(오른쪽 위). 길이 있고 너무 짧지 않게 */
export function buildMaze(seed, size = 7, tag = 'maze') {
  const r = rngFor(seed, tag);
  const start = [0, size - 1];
  const goal = [size - 1, 0];
  for (let tries = 0; tries < 200; tries++) {
    const rocks = new Set();
    const want = Math.round(size * size * 0.27);
    while (rocks.size < want) {
      const x = Math.floor(r() * size);
      const y = Math.floor(r() * size);
      if ((x === start[0] && y === start[1]) || (x === goal[0] && y === goal[1])) continue;
      rocks.add(`${x},${y}`);
    }
    const len = pathLen(size, rocks, start, goal);
    if (len >= size * 2 - 2 && len <= size * 3) return { size, start, goal, rocks: [...rocks] };
  }
  return { size, start, goal, rocks: [] };
}

export function pathLen(size, rocks, start, goal) {
  const seen = new Map([[start.join(','), 0]]);
  const q = [start];
  while (q.length) {
    const [x, y] = q.shift();
    const d = seen.get(`${x},${y}`);
    if (x === goal[0] && y === goal[1]) return d;
    for (const [dx, dy] of Object.values(DIR)) {
      const nx = x + dx;
      const ny = y + dy;
      const k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size || rocks.has(k) || seen.has(k)) continue;
      seen.set(k, d + 1);
      q.push([nx, ny]);
    }
  }
  return Infinity;
}

/**
 * 장(章) 전체 설정: 조종판·지도
 * @param {{seed: number, levels: string[]}} team
 */
export function buildShip({ seed, levels }) {
  const n = levels.length;
  return {
    panels: levels.map((lv, p) => panelOf(p, lv, n)),
    maze: buildMaze(seed, levels.some((lv) => levelRank(lv) === 0) ? 6 : 7),
  };
}

/* ---------- 판 진행 (방장 규칙) ---------- */

/** 폭풍 판 상태 */
export function stormStart(plan, now, { round = 0, finale = false } = {}) {
  const n = plan.n;
  const ctl = {};
  const presses = {};
  plan.ship.panels.forEach((pn, p) => {
    ctl[p] = {};
    presses[p] = {};
    for (const c of pn.controls) {
      ctl[p][c.id] = INITIAL[c.kind];
      presses[p][c.id] = 0;
    }
  });
  return {
    phase: 'run',
    round,
    finale,
    until: now + (finale ? 45000 : ROUND_MS),
    orders: {},
    nextAt: Object.fromEntries([...Array(n).keys()].map((i) => [i, now + 1200 + i * 500])),
    ctl,
    presses,
    done: 0,
    need: finale ? Math.max(3, needOrders(n) - 2) : needOrders(n),
    hull: 100,
    miss: 0,
    blot: {},
    seq: 0,
    ok: null,
  };
}

/** 명령을 받을 사람 고르기: 다른 사람 중 지금 받는 명령이 가장 적은 사람 */
function chooseTarget(sub, plan, from, r) {
  const n = plan.n;
  if (n === 1) return 0;
  const load = (j) => Object.values(sub.orders).filter((o) => o && o.to === j).length;
  const cands = [...Array(n).keys()].filter((j) => j !== from);
  const minLoad = Math.min(...cands.map(load));
  return pick(
    r,
    cands.filter((j) => load(j) === minLoad)
  );
}

function newOrder(sub, plan, from, now, easy) {
  const r = rngFor(plan.seed, `ord:${sub.round}:${sub.finale ? 'f' : ''}:${sub.seq}`);
  const to = chooseTarget(sub, plan, from, r);
  const busy = new Set(
    Object.values(sub.orders)
      .filter((o) => o && o.to === to)
      .map((o) => o.c)
  );
  const controls = plan.ship.panels[to].controls.filter((c) => !busy.has(c.id));
  if (!controls.length) return null;
  const ctl = pick(r, controls);
  const lv = lower(plan.levels[from], plan.levels[to]);
  const o = makeOrder(r, ctl, lv, sub.ctl[to][ctl.id]);
  const secs = orderSeconds(plan.minLv, sub.round) + (easy?.[to] ? 5 : 0) + (easy?.[from] ? 3 : 0);
  sub.seq++;
  return {
    id: `o${sub.seq}`,
    from,
    to,
    c: ctl.id,
    kind: o.kind,
    target: o.target ?? null,
    n: o.n ?? 0,
    base: sub.presses[to][ctl.id],
    text: o.text,
    color: ctl.color,
    emoji: ctl.emoji,
    at: now,
    until: now + secs * 1000,
  };
}

/** 장치 조작 → 명령 확인 */
export function stormAct(sub, a, plan, now) {
  if (sub.phase !== 'run' || a.a !== 'ship.ctl') return false;
  const p = Number(a.p);
  const pn = plan.ship.panels[p];
  const ctl = pn?.controls.find((c) => c.id === a.c);
  if (!ctl) return false;
  if (ctl.kind === 'btn') sub.presses[p][ctl.id]++;
  else if (ctl.kind === 'sw') sub.ctl[p][ctl.id] = Boolean(a.v);
  else if (ctl.kind === 'dial') sub.ctl[p][ctl.id] = Math.max(1, Math.min(5, Math.round(Number(a.v) || 1)));
  else sub.ctl[p][ctl.id] = Math.max(0, Math.min(2, Math.round(Number(a.v) || 0)));
  for (const [from, o] of Object.entries(sub.orders)) {
    if (!o || o.to !== p || o.c !== ctl.id) continue;
    if (satisfied(o, sub.ctl[p][ctl.id], sub.presses[p][ctl.id])) {
      sub.orders[from] = null;
      sub.nextAt[from] = now + 700;
      sub.done++;
      sub.last = { id: o.id, ok: true, at: now, to: p };
    }
  }
  if (sub.done >= sub.need) {
    sub.phase = 'end';
    sub.ok = true;
  }
  return true;
}

export function stormTick(sub, plan, now, easy) {
  if (sub.phase !== 'run') return false;
  let changed = false;
  for (let i = 0; i < plan.n; i++) {
    const o = sub.orders[i];
    if (o && now >= o.until) {
      sub.orders[i] = null;
      sub.nextAt[i] = now + 500;
      sub.hull = Math.max(0, sub.hull - (sub.finale ? 8 : 12));
      sub.miss++;
      sub.last = { id: o.id, ok: false, at: now, to: o.to };
      changed = true;
    }
    if (!sub.orders[i] && now >= (sub.nextAt[i] ?? 0)) {
      sub.orders[i] = newOrder(sub, plan, i, now, easy);
      changed = true;
    }
  }
  // 둘째 판: 잉크가 장치 이름을 잠깐 가린다 (색·자리로 설명하기)
  if (sub.round === 1 && !sub.finale) {
    const t = ROUND_MS - (sub.until - now);
    for (const [k, at] of [
      [0, 15000],
      [1, 32000],
    ]) {
      const p = (k * 2 + plan.seed) % plan.n;
      if (t >= at && !sub.blot[`${k}`]) {
        sub.blot[`${k}`] = { p, until: now + 9000 };
        changed = true;
      }
    }
  }
  if (now >= sub.until || sub.hull <= 0) {
    sub.phase = 'end';
    sub.ok = sub.done >= sub.need;
    changed = true;
  }
  return changed;
}

/** 지금 잉크에 가려진 사람인가 */
export const blotted = (sub, p, now) => Object.values(sub.blot || {}).some((b) => b.p === p && now < b.until);

/* ---------- 한 배 네 손 ---------- */

export function mazeStart(plan, now) {
  const m = plan.ship.maze;
  return {
    phase: 'run',
    pos: [...m.start],
    moves: 0,
    bumps: 0,
    until: now + MAZE_MS,
    ok: null,
    trail: [m.start.join(',')],
  };
}

export function mazeAct(sub, a, plan) {
  if (sub.phase !== 'run' || a.a !== 'ship.move') return false;
  const p = Number(a.p);
  if (!dirsOf(p, plan.n).includes(a.d)) return false;
  const m = plan.ship.maze;
  const [dx, dy] = DIR[a.d];
  const nx = sub.pos[0] + dx;
  const ny = sub.pos[1] + dy;
  sub.moves++;
  if (nx < 0 || ny < 0 || nx >= m.size || ny >= m.size || m.rocks.includes(`${nx},${ny}`)) {
    sub.bumps++;
    sub.bump = { at: sub.moves, d: a.d };
    return true;
  }
  sub.pos = [nx, ny];
  sub.trail = [...sub.trail.slice(-30), `${nx},${ny}`];
  if (nx === m.goal[0] && ny === m.goal[1]) {
    sub.phase = 'end';
    sub.ok = true;
  }
  return true;
}

export function mazeTick(sub, now) {
  if (sub.phase !== 'run' || now < sub.until) return false;
  sub.phase = 'end';
  sub.ok = false;
  return true;
}

/** 시험·도우미: 명령을 채우는 조작 (방장이 아닌 시험 코드와 혼자 모드의 '자동 손'이 쓴다) */
export function solveMoves(order, curValue) {
  if (order.kind === 'btn') return Array(order.n).fill(null);
  if (order.kind === 'sw') return curValue === order.target ? [] : [order.target];
  return [order.target];
}

export { shuffle };
