// ④ 80일간의 세계일주 — 지구 한 바퀴 전보 릴레이 (Gartic Phone식 그림 ↔ 문장 이어 가기).
// 각자 비밀 전보 문장을 그림으로 그린다 → 그림이 옆 사람 폰으로 간다 → 그림을 보고 문장을 쓴다 → 다음 사람이 그 문장을 그린다 …
// 주인에게 돌아오면 어떻게 변했는지 앨범으로 본다. 마지막 문장에 원래 핵심어가 몇 개 살아남았는지가 우표(별)다.
// 쓰기는 쓰는 사람 수준: Basic·IM1은 낱말 타일을 골라 문장을 만들고, IM2·IM3은 직접 쓴다. 혼자면 퀼의 그림(그림 문자)을 보고 쓴다.

import { T, levelRank, mentions, minLevel, rngFor, shuffle } from './util.js';

const TG = (en, ko, keys, scene) => ({ en, ko, keys, scene });
// keys: [[낱말, 다른 말...], ...] 3개
export const TELEGRAMS = {
  basic: [
    TG('A red fish in a hat.', '모자 속 빨간 물고기.', [['red'], ['fish'], ['hat']], '🔴🐟🎩'),
    TG('Two cats on a bus.', '버스 위 고양이 두 마리.', [['two', '2'], ['cat', 'kitty'], ['bus']], '2️⃣🐱🚌'),
    TG('A big dog eats a cake.', '큰 개가 케이크를 먹어요.', [['dog', 'puppy'], ['eat'], ['cake']], '🐶🍰'),
    TG('A blue bird on a car.', '자동차 위 파란 새.', [['blue'], ['bird'], ['car']], '🔵🐦🚗'),
    TG('A happy sun and a moon.', '웃는 해와 달.', [['happy', 'smile'], ['sun'], ['moon']], '😊☀️🌙'),
    TG('A green frog on a ball.', '공 위 초록 개구리.', [['green'], ['frog'], ['ball']], '🟢🐸⚽'),
    TG('Three apples in a tree.', '나무에 사과 세 개.', [['three', '3'], ['apple'], ['tree']], '3️⃣🍎🌳'),
    TG('A yellow duck in a boat.', '배를 탄 노란 오리.', [['yellow'], ['duck'], ['boat', 'ship']], '🟡🦆🚤'),
  ],
  im1: [
    TG(
      'A happy elephant is riding a bike.',
      '행복한 코끼리가 자전거를 타요.',
      [['elephant'], ['ride'], ['bike', 'bicycle']],
      '🐘🚲😊'
    ),
    TG(
      'Three monkeys are eating bananas.',
      '원숭이 세 마리가 바나나를 먹어요.',
      [['three', '3'], ['monkey'], ['banana']],
      '3️⃣🐒🍌'
    ),
    TG('A robot is dancing in the rain.', '로봇이 빗속에서 춤춰요.', [['robot'], ['dance'], ['rain']], '🤖💃🌧️'),
    TG('A pig is flying a kite.', '돼지가 연을 날려요.', [['pig'], ['fly'], ['kite']], '🐷🪁'),
    TG(
      'A snowman with sunglasses on the beach.',
      '해변에서 선글라스 낀 눈사람.',
      [['snowman'], ['sunglasses', 'glasses'], ['beach', 'sea']],
      '⛄🕶️🏖️'
    ),
    TG('A cat is driving a red car.', '고양이가 빨간 차를 운전해요.', [['cat'], ['drive'], ['car']], '🐱🚗🔴'),
    TG(
      'Two penguins are eating pizza.',
      '펭귄 두 마리가 피자를 먹어요.',
      [['two', '2'], ['penguin'], ['pizza']],
      '2️⃣🐧🍕'
    ),
    TG('A rabbit is reading a big book.', '토끼가 큰 책을 읽어요.', [['rabbit', 'bunny'], ['read'], ['book']], '🐰📖'),
  ],
  im2: [
    TG(
      'An old man with a long beard is sailing a tiny boat.',
      '긴 수염 할아버지가 작은 배를 타요.',
      [['man', 'grandpa'], ['beard'], ['boat', 'ship']],
      '👴🧔⛵'
    ),
    TG(
      'A giant is climbing a beanstalk with a golden harp.',
      '거인이 황금 하프를 들고 콩나무를 올라요.',
      [['giant'], ['beanstalk', 'plant', 'tree'], ['harp']],
      '🧌🌱🎶'
    ),
    TG(
      'A tiger is taking a photo of an airplane.',
      '호랑이가 비행기 사진을 찍어요.',
      [['tiger'], ['photo', 'picture', 'camera'], ['airplane', 'plane']],
      '🐯📷✈️'
    ),
    TG(
      'A crocodile is brushing its teeth in a bathtub.',
      '악어가 욕조에서 이를 닦아요.',
      [
        ['crocodile', 'alligator'],
        ['teeth', 'tooth', 'brush'],
        ['bath', 'bathtub'],
      ],
      '🐊🪥🛁'
    ),
    TG(
      'A balloon is carrying a dog over the mountains.',
      '풍선이 개를 태우고 산을 넘어요.',
      [['balloon'], ['dog'], ['mountain']],
      '🎈🐶⛰️'
    ),
    TG(
      'A queen is eating spaghetti on an elephant.',
      '여왕이 코끼리 위에서 스파게티를 먹어요.',
      [['queen'], ['spaghetti', 'noodle', 'pasta'], ['elephant']],
      '👸🍝🐘'
    ),
    TG(
      'A pirate is dancing with a parrot on the moon.',
      '해적이 달 위에서 앵무새와 춤춰요.',
      [['pirate'], ['parrot', 'bird'], ['moon']],
      '🏴‍☠️🦜🌙'
    ),
    TG(
      'A train is going through a tunnel in the snow.',
      '기차가 눈 속 터널을 지나가요.',
      [['train'], ['tunnel'], ['snow']],
      '🚂🕳️❄️'
    ),
  ],
  im3: [
    TG(
      'A clever fox is buying train tickets with gold coins.',
      '영리한 여우가 금화로 기차표를 사요.',
      [['fox'], ['ticket'], ['coin', 'gold', 'money']],
      '🦊🎫🪙'
    ),
    TG(
      'The man missed his ship because he was taking a selfie with a giraffe.',
      '남자가 기린과 셀카를 찍다가 배를 놓쳤어요.',
      [['ship', 'boat'], ['selfie', 'photo', 'picture'], ['giraffe']],
      '🚢🤳🦒'
    ),
    TG(
      'An astronaut is having a picnic next to a volcano.',
      '우주비행사가 화산 옆에서 소풍을 해요.',
      [['astronaut', 'spaceman'], ['picnic', 'lunch', 'eat'], ['volcano']],
      '🧑‍🚀🧺🌋'
    ),
    TG(
      'A detective is following footprints into a dark cave.',
      '탐정이 발자국을 따라 어두운 동굴로 가요.',
      [['detective'], ['footprint', 'foot', 'step'], ['cave']],
      '🕵️👣🕳️'
    ),
    TG(
      'Two hot air balloons are racing over the ocean.',
      '열기구 두 개가 바다 위에서 경주해요.',
      [['balloon'], ['race'], ['ocean', 'sea']],
      '🎈🎈🌊'
    ),
    TG(
      'A chef is cooking a giant omelet on a ship.',
      '요리사가 배 위에서 거대한 오믈렛을 만들어요.',
      [
        ['chef', 'cook'],
        ['omelet', 'egg'],
        ['ship', 'boat'],
      ],
      '🧑‍🍳🍳🚢'
    ),
    TG(
      'A lighthouse is shining on a sleeping whale.',
      '등대가 잠든 고래를 비춰요.',
      [['lighthouse', 'light'], ['sleep'], ['whale']],
      '🗼💤🐋'
    ),
    TG(
      'A dragon is delivering letters to a castle.',
      '용이 성에 편지를 배달해요.',
      [['dragon'], ['letter', 'mail'], ['castle']],
      '🐉✉️🏰'
    ),
  ],
};

/** 낱말 타일 (Basic·IM1 쓰기): 문장 뼈대 + 이 장의 낱말 */
const GLUE = [
  'a',
  'an',
  'the',
  'is',
  'are',
  'in',
  'on',
  'with',
  'and',
  'eats',
  'eating',
  'riding',
  'flying',
  'reading',
  'dancing',
  'driving',
];
const EXTRA = ['one', 'two', 'three', 'big', 'small', 'happy', 'red', 'blue', 'green', 'yellow', 'old', 'tiny'];

export function tilesFor(lv) {
  const pool = levelRank(lv) === 0 ? TELEGRAMS.basic : [...TELEGRAMS.basic, ...TELEGRAMS.im1];
  const nouns = new Set();
  for (const tg of pool) for (const k of tg.keys) nouns.add(k[0]);
  return [...new Set([...GLUE, ...EXTRA, ...nouns])];
}

export const DRAW_MS = { basic: 80000, im1: 70000, im2: 60000, im3: 60000 };
export const WRITE_MS = { basic: 70000, im1: 55000, im2: 50000, im3: 50000 };
export const GRACE_MS = 4000;

/** @param {{seed: number, levels: string[]}} team */
export function buildRelay({ seed, levels }) {
  const n = levels.length;
  const r = rngFor(seed, 'relay');
  if (n === 1) {
    const tgs = shuffle(r, TELEGRAMS[levels[0]]).slice(0, 3);
    return { solo: true, steps: 3, kinds: ['write', 'write', 'write'], chains: [{ owner: 0, tgs }] };
  }
  const used = new Set();
  const chains = levels.map((lv, owner) => {
    const tg = shuffle(r, TELEGRAMS[lv]).find((t) => !used.has(t.en));
    used.add(tg.en);
    return { owner, tg };
  });
  const kinds = [...Array(n).keys()].map((s) => (s % 2 === 0 ? 'draw' : 'write'));
  return { solo: false, steps: n, kinds, chains };
}

/** 단계 s에 p가 맡는 사슬 */
export const chainFor = (p, s, n) => (((p - s) % n) + n) % n;
/** 사슬 c의 단계 s를 맡는 사람 */
export const workerOf = (c, s, n) => (c + s) % n;

export function relayStart() {
  return { phase: 'ready', step: 0, until: 0, items: {} };
}

const stepMs = (plan, s) => {
  const lv = minLevel(plan.levels);
  return (plan.relay.kinds[s] === 'draw' ? DRAW_MS : WRITE_MS)[lv];
};

function advance(ch, plan, now) {
  ch.step++;
  if (ch.step >= plan.relay.steps) {
    ch.phase = 'album';
    ch.album = { c: 0, s: -1 };
  } else ch.until = now + stepMs(plan, ch.step);
}

const allIn = (ch, plan) => plan.relay.chains.every((_, c) => ch.items[c]?.[ch.step]);

/** @returns {boolean} */
export function relayAct(ch, a, plan, now) {
  const n = plan.n;
  if (a.a === 'rel.go' && ch.phase === 'ready') {
    ch.phase = 'work';
    ch.step = 0;
    ch.until = now + stepMs(plan, 0);
    return true;
  }
  if (a.a === 'rel.sub' && ch.phase === 'work') {
    const p = Number(a.p);
    const s = Number(a.s);
    if (s !== ch.step) return false;
    const c = plan.relay.solo ? 0 : chainFor(p, s, n);
    const kind = plan.relay.kinds[s];
    if (plan.relay.solo ? s !== ch.step : workerOf(c, s, n) !== p) return false;
    const item = { by: p, kind };
    if (kind === 'write') item.text = String(a.text || '').slice(0, 160);
    else item.blob = String(a.blob || '');
    ch.items[c] ??= {};
    ch.items[c][s] = item;
    if (allIn(ch, plan)) advance(ch, plan, now);
    return true;
  }
  if (a.a === 'rel.flip' && ch.phase === 'album') {
    if (Number(a.c) !== ch.album.c || Number(a.s) !== ch.album.s) return false;
    ch.album.s++;
    return true;
  }
  if (a.a === 'rel.chain' && ch.phase === 'album') {
    if (Number(a.c) !== ch.album.c) return false;
    ch.album = { c: ch.album.c + 1, s: -1 };
    if (ch.album.c >= plan.relay.chains.length) ch.phase = 'done';
    return true;
  }
  return false;
}

export function relayTick(ch, plan, now) {
  if (ch.phase !== 'work' || now < ch.until + GRACE_MS) return false;
  // 시간이 다 됐는데 안 낸 사람: 빈칸으로 넘긴다
  plan.relay.chains.forEach((_, c) => {
    ch.items[c] ??= {};
    if (!ch.items[c][ch.step])
      ch.items[c][ch.step] = {
        by: plan.relay.solo ? 0 : workerOf(c, ch.step, plan.n),
        kind: plan.relay.kinds[ch.step],
        empty: true,
      };
  });
  advance(ch, plan, now);
  return true;
}

/** 사슬 c의 원래 전보 (혼자면 단계마다 다른 그림) */
export const telegramOf = (plan, c, s = 0) => (plan.relay.solo ? plan.relay.chains[0].tgs[s] : plan.relay.chains[c].tg);

/** 살아남은 핵심어: 사슬의 마지막 문장 기준 */
export function survived(plan, ch, c) {
  if (plan.relay.solo) {
    return plan.relay.chains[0].tgs.map((tg, s) => {
      const text = ch.items[0]?.[s]?.text || '';
      return tg.keys.filter(([w, ...alts]) => mentions(text, w, alts)).map((k) => k[0]);
    });
  }
  const tg = plan.relay.chains[c].tg;
  let last = '';
  for (let s = plan.relay.steps - 1; s >= 0; s--) {
    const it = ch.items[c]?.[s];
    if (it?.kind === 'write' && !it.empty) {
      last = it.text;
      break;
    }
  }
  return tg.keys.filter(([w, ...alts]) => mentions(last, w, alts)).map((k) => k[0]);
}

export function relayStars(plan, ch) {
  let got = 0;
  let total = 0;
  if (plan.relay.solo) {
    for (const keys of survived(plan, ch, 0)) got += keys.length;
    total = plan.relay.chains[0].tgs.length * 3;
  } else
    plan.relay.chains.forEach((chain, c) => {
      got += survived(plan, ch, c).length;
      total += chain.tg.keys.length;
    });
  const ratio = total ? got / total : 0;
  return ratio >= 0.6 ? 3 : ratio >= 0.3 ? 2 : 1;
}

export const KEY_HINT = T('Write what you see in the picture!', '그림에서 본 것을 영어 문장으로 써요');
