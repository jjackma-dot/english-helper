// ⑤ 피노키오 — 거짓말 인형극 (라이어 게임 · Spyfall식).
// 한 명만 낱말 대신 주제만 받는다(블롯의 잉크 인형). 화면에 뜬 순서대로 한 문장씩 두 바퀴 → 각자 폰으로 비밀 지목 → 동시 공개.
// 인형이 들키면 마지막 기회로 낱말을 맞혀 본다. 증거를 주고받지 않고 순서가 정해져 있어 짧고 단순하다(지난 미션의 마피아보다).
// 두 명 이하면 인형 셋(퀼의 친구들)이 한 문장씩 말하고, 그중 다른 낱말 이야기를 하는 거짓말 인형을 찾는다.

import { T, byLv, levelRank, minLevel, pick, rngFor, shuffle } from './util.js';

export const CATEGORIES = {
  food: { name: T('Food', '음식'), e: '🍽️' },
  animal: { name: T('Animals', '동물'), e: '🐾' },
  place: { name: T('Places', '장소'), e: '📍' },
  thing: { name: T('Things', '물건'), e: '🧰' },
  job: { name: T('Jobs', '직업'), e: '👷' },
};

// [낱말, 그림, 뜻, 최소 수준(0~3), 단서1, 단서2]
const X = (w, e, ko, lv, c1, c2) => ({ w, e, ko, lv, c1, c2 });
export const LIAR_WORDS = {
  food: [
    X('pizza', '🍕', '피자', 0, 'It is round with cheese on top.', 'You can share it with your friends.'),
    X('ice cream', '🍦', '아이스크림', 0, 'It is cold and sweet.', 'It can melt on a hot day.'),
    X('banana', '🍌', '바나나', 0, 'It is long and yellow.', 'Monkeys love it.'),
    X('cookie', '🍪', '쿠키', 0, 'It is small and sweet.', 'You can eat it with milk.'),
    X('carrot', '🥕', '당근', 0, 'It is long and orange.', 'Rabbits like it.'),
    X('watermelon', '🍉', '수박', 0, 'It is green outside and red inside.', 'People eat it in summer.'),
    X('soup', '🍲', '수프', 1, 'You eat it with a spoon.', 'It is hot and you can drink it.'),
    X('popcorn', '🍿', '팝콘', 1, 'People eat it at the movies.', 'It goes pop, pop, pop!'),
    X('noodles', '🍜', '국수', 1, 'They are long and thin.', 'You can eat them with chopsticks.'),
    X('sandwich', '🥪', '샌드위치', 1, 'It has bread on the top and the bottom.', 'Many people eat it for lunch.'),
  ],
  animal: [
    X('lion', '🦁', '사자', 0, 'It is the king of the animals.', 'It has a lot of hair around its face.'),
    X('rabbit', '🐰', '토끼', 0, 'It has long ears.', 'It hops.'),
    X('snake', '🐍', '뱀', 0, 'It has no legs.', 'It is long and it says hiss.'),
    X('elephant', '🐘', '코끼리', 0, 'It has a long trunk.', 'It is very big and gray.'),
    X('monkey', '🐒', '원숭이', 0, 'It climbs trees.', 'It loves bananas.'),
    X('penguin', '🐧', '펭귄', 1, 'It lives where it is very cold.', "It is a bird, but it can't fly."),
    X('owl', '🦉', '부엉이', 1, 'It is awake at night.', 'It has big round eyes.'),
    X('shark', '🦈', '상어', 1, 'It lives in the sea.', 'It has many sharp teeth.'),
    X('kangaroo', '🦘', '캥거루', 2, 'It has a pocket for its baby.', 'It jumps a lot.'),
    X('octopus', '🐙', '문어', 2, 'It has eight arms.', 'It can squirt ink.'),
  ],
  place: [
    X('school', '🏫', '학교', 0, 'Children learn here.', 'There are teachers here.'),
    X('zoo', '🦒', '동물원', 0, 'You can see many animals here.', 'Lions and monkeys live here.'),
    X('park', '🏞️', '공원', 0, 'You can play here.', 'There are trees and benches.'),
    X('farm', '🚜', '농장', 0, 'Cows and pigs live here.', 'Farmers work here.'),
    X('beach', '🏖️', '해변', 1, 'There is sand and water.', 'People swim here in summer.'),
    X('hospital', '🏥', '병원', 1, 'Doctors work here.', 'You go here when you are very sick.'),
    X('library', '📚', '도서관', 1, 'There are many books here.', 'You must be quiet here.'),
    X('airport', '🛫', '공항', 2, 'You get on a plane here.', 'People bring big bags here.'),
    X('bakery', '🥐', '빵집', 2, 'It smells like fresh bread.', 'You can buy cakes here.'),
    X('museum', '🏛️', '박물관', 3, 'You can see very old things here.', 'You must not touch the art.'),
  ],
  thing: [
    X('clock', '⏰', '시계', 0, 'It tells you the time.', 'It goes tick-tock.'),
    X('phone', '📱', '휴대폰', 0, 'You can call your friends with it.', 'It has a screen.'),
    X('bicycle', '🚲', '자전거', 0, 'It has two wheels.', 'You ride it with your legs.'),
    X('ball', '⚽', '공', 0, 'It is round.', 'You can kick it or throw it.'),
    X('umbrella', '☂️', '우산', 1, 'You use it when it rains.', 'It opens and closes.'),
    X('toothbrush', '🪥', '칫솔', 1, 'You use it every morning and night.', 'You use it with toothpaste.'),
    X('piano', '🎹', '피아노', 1, 'It has black and white keys.', 'You can play music on it.'),
    X('camera', '📷', '카메라', 1, 'You take pictures with it.', 'It goes click!'),
    X('backpack', '🎒', '책가방', 1, 'You carry books in it.', 'You wear it on your back.'),
    X('scissors', '✂️', '가위', 2, 'You cut paper with them.', 'Be careful, they are sharp.'),
  ],
  job: [
    X('teacher', '🧑‍🏫', '선생님', 0, 'This person works at a school.', 'This person helps you learn.'),
    X('doctor', '🧑‍⚕️', '의사', 1, 'This person helps sick people.', 'This person works in a hospital.'),
    X('farmer', '🧑‍🌾', '농부', 1, 'This person grows food.', 'This person works on a farm.'),
    X('police officer', '👮', '경찰관', 1, 'This person keeps people safe.', 'This person catches bad guys.'),
    X('firefighter', '🧑‍🚒', '소방관', 2, 'This person puts out fires.', 'This person drives a big red truck.'),
    X('chef', '🧑‍🍳', '요리사', 2, 'This person cooks food.', 'This person works in a kitchen.'),
    X('pilot', '🧑‍✈️', '조종사', 2, 'This person flies a plane.', 'This person works high in the sky.'),
    X('dentist', '🦷', '치과 의사', 2, 'This person checks your teeth.', 'You visit this person twice a year.'),
    X('astronaut', '🧑‍🚀', '우주비행사', 3, 'This person goes into space.', 'This person wears a big white suit.'),
  ],
};

/** 잉크 인형(주제만 아는 사람)도 쓸 수 있는 두루뭉술한 문장 */
export const VAGUE = {
  food: ['It is yummy.', 'You can eat it.', 'I eat it sometimes.'],
  animal: ['It is an animal.', 'It has eyes.', 'I saw it once.'],
  place: ['You can go there.', 'Many people go there.', 'I went there before.'],
  thing: ['You can use it.', 'I have one at home.', 'It is useful.'],
  job: ['This person works hard.', 'This person helps people.', 'I want to meet this person.'],
};

export const FRAMES = {
  basic: [T('It is ___.', '___예요 (색·크기·맛)'), T('I like it.', '좋아해요')],
  im1: [T('You can ___ it.', '그걸 ___할 수 있어요'), T('You can find it in ___.', '___에서 볼 수 있어요')],
  im2: [T('People use it when ___.', '___할 때 써요'), T('It is usually ___.', '보통 ___해요')],
  im3: [
    T('It reminds me of ___ because ___.', '___가 떠올라요, 왜냐하면 ___'),
    T('Without it, ___.', '그게 없으면 ___'),
  ],
};

export const PUPPETS = [
  { name: 'Rosa', e: '🎎' },
  { name: 'Tito', e: '🪆' },
  { name: 'Mimi', e: '🧸' },
];

const wordsFor = (cat, lv) => LIAR_WORDS[cat].filter((x) => x.lv <= levelRank(lv));
export const liarWord = (cat, w) => LIAR_WORDS[cat].find((x) => x.w === w);

/** @param {{seed: number, levels: string[]}} team */
export function buildLiar({ seed, levels }) {
  const n = levels.length;
  const r = rngFor(seed, 'liar');
  const lv = minLevel(levels);
  // 그 수준에서 낱말이 셋 이상 있는 주제만 (거짓말 인형은 같은 주제의 다른 낱말 단서를 말한다)
  const cats = shuffle(
    r,
    Object.keys(LIAR_WORDS).filter((c) => wordsFor(c, lv).length >= 3)
  ).slice(0, 2);
  if (n <= 2) {
    return {
      npc: true,
      rounds: cats.map((cat) => {
        const pool = wordsFor(cat, lv);
        const word = pick(r, pool);
        const other = pick(
          r,
          pool.filter((x) => x.w !== word.w)
        );
        const liar = Math.floor(r() * 3);
        const honest = shuffle(r, [word.c1, word.c2]);
        const lines = [0, 1, 2].map((k) => (k === liar ? other.c1 : honest.pop()));
        return { cat, word: word.w, liar, lines, decoy: other.w };
      }),
    };
  }
  const spies = shuffle(r, [...Array(n).keys()]);
  return {
    npc: false,
    rounds: cats.map((cat, i) => {
      const word = pick(r, wordsFor(cat, lv));
      const start = Math.floor(r() * n);
      const order = [...Array(n).keys()].map((k) => (start + k) % n);
      const options = shuffle(r, [
        word.w,
        ...shuffle(
          r,
          wordsFor(cat, 'im3').filter((x) => x.w !== word.w)
        )
          .slice(0, 5)
          .map((x) => x.w),
      ]);
      return { cat, word: word.w, spy: spies[i], order, options };
    }),
  };
}

/** 말할 차례인 사람의 힌트 3단계 (10·20·30초) */
export function liarHints(round, p, lv) {
  const frames = byLv(FRAMES, lv);
  if (round.spy === p)
    return [
      T('Listen first! What did your friends say?', '먼저 친구들 말을 잘 들어요'),
      frames[0],
      T(VAGUE[round.cat][p % 3], '두루뭉술하게 말해요'),
    ];
  const x = liarWord(round.cat, round.word);
  return [frames[0], frames[1] ?? frames[0], T(x.c1, '이대로 말해도 돼요 (너무 쉽게 알려 주지는 말고!)')];
}

export function liarStart() {
  return {
    r: 0,
    phase: 'ready',
    speaker: 0,
    lap: 0,
    votes: {},
    accused: null,
    guess: null,
    wins: 0,
    escapes: 0,
    results: [],
  };
}

function tally(votes) {
  const count = {};
  for (const t of Object.values(votes)) count[t] = (count[t] || 0) + 1;
  const max = Math.max(...Object.values(count));
  const top = Object.keys(count).filter((k) => count[k] === max);
  return { accused: top.length === 1 ? Number(top[0]) : null, count };
}

/** @returns {boolean} */
export function liarAct(ch, a, plan, now) {
  const L = plan.liar;
  const round = L.rounds[ch.r];
  if (!round) return false;
  const n = plan.n;
  if (a.a === 'liar.go' && ch.phase === 'ready') {
    ch.votes = {};
    ch.accused = null;
    ch.guess = null;
    ch.again = false;
    if (L.npc) ch.phase = 'vote';
    else {
      ch.phase = 'talk';
      ch.speaker = 0;
      ch.lap = 0;
    }
    return true;
  }
  if (a.a === 'liar.said' && ch.phase === 'talk') {
    if (Number(a.i) !== ch.lap * n + ch.speaker) return false;
    ch.speaker++;
    if (ch.speaker >= n) {
      ch.speaker = 0;
      ch.lap++;
    }
    if (ch.lap >= 2) ch.phase = 'vote';
    return true;
  }
  if (a.a === 'liar.skip' && ch.phase === 'talk') {
    ch.phase = 'vote';
    return true;
  }
  if (a.a === 'liar.vote' && ch.phase === 'vote') {
    const p = Number(a.p);
    const t = Number(a.t);
    if (!(p >= 0 && p < n)) return false;
    if (L.npc ? !(t >= 0 && t < 3) : !(t >= 0 && t < n) || t === p) return false;
    ch.votes[p] = t;
    ch.again = false;
    if (Object.keys(ch.votes).length >= n) {
      const { accused, count } = tally(ch.votes);
      if (L.npc && accused === null) {
        ch.votes = {};
        ch.again = true; // 둘이 다르게 골랐다: 이야기하고 다시
        return true;
      }
      ch.accused = accused;
      ch.count = count;
      ch.phase = 'reveal';
      ch.at = now;
    }
    return true;
  }
  if (a.a === 'liar.guess' && ch.phase === 'guess') {
    if (Number(a.p) !== round.spy) return false;
    ch.guess = String(a.w || '');
    finish(ch, round, ch.guess !== round.word);
    return true;
  }
  if (a.a === 'liar.next' && ch.phase === 'result') {
    ch.r++;
    ch.phase = ch.r >= L.rounds.length ? 'done' : 'ready';
    return true;
  }
  return false;
}

export const REVEAL_WAIT = 4200;

export function liarTick(ch, plan, now) {
  if (ch.phase !== 'reveal' || now - ch.at < REVEAL_WAIT) return false;
  const round = plan.liar.rounds[ch.r];
  if (plan.liar.npc) finish(ch, round, ch.accused === round.liar);
  else if (ch.accused === round.spy) ch.phase = 'guess';
  else finish(ch, round, false);
  return true;
}

function finish(ch, round, teamWins) {
  if (teamWins) ch.wins++;
  else ch.escapes++;
  ch.results.push({ teamWins, accused: ch.accused, guess: ch.guess });
  ch.phase = 'result';
}

export function liarStars(ch) {
  return ch.wins >= 2 ? 3 : ch.wins === 1 ? 2 : 1;
}
