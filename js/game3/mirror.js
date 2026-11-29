// ③ 잭과 콩나무 — 거인이 깨기 전에 (Heads Up · Taboo · Just One · 몸으로 말해요).
// 돌아가며 한 명은 맞히고, 나머지는 마법 거울에 비친 낱말을 영어로 설명한다. 차례마다 규칙이 바뀐다:
//  free(자유 설명) → taboo(금지어, IM2 이상) → oneword(각자 한 단어만 쓰고 동시에 공개, 겹치면 지움) → act(말 없이 몸짓·소리).
// 낱말 난이도는 맞히는 사람의 수준. 혼자면 퀼이 힌트를 하나씩 말해 주고 맞힌다.

import { T, byLv, levelRank, mentions, norm, oneWord, rngFor, sameWord, shuffle, stem } from './util.js';

export const CATS = {
  animal: T("It's an animal.", '동물이에요'),
  food: T("It's food.", '음식이에요'),
  thing: T("It's a thing.", '물건이에요'),
  nature: T("It's in nature.", '자연에 있어요'),
  place: T("It's a place.", '장소예요'),
  job: T("It's a job.", '직업이에요'),
  idea: T("It's an idea or a feeling.", '생각이나 느낌이에요'),
};

// [낱말, 그림, 뜻, 분류, 금지어 두 개, 혼자 할 때 퀼의 설명]
const W = (w, e, ko, cat, taboo, does) => ({ w, e, ko, cat, taboo, does });
export const WORDS = {
  basic: [
    W('cat', '🐱', '고양이', 'animal', ['meow', 'pet'], 'It says meow.'),
    W('dog', '🐶', '개', 'animal', ['bark', 'puppy'], 'It says woof.'),
    W('fish', '🐟', '물고기', 'animal', ['swim', 'water'], 'It swims in the water.'),
    W('bird', '🐦', '새', 'animal', ['fly', 'wings'], 'It can fly.'),
    W('duck', '🦆', '오리', 'animal', ['quack', 'pond'], 'It says quack.'),
    W('frog', '🐸', '개구리', 'animal', ['jump', 'green'], 'It is green and it jumps.'),
    W('bee', '🐝', '벌', 'animal', ['honey', 'buzz'], 'It makes honey.'),
    W('apple', '🍎', '사과', 'food', ['red', 'fruit'], 'It is a red fruit.'),
    W('banana', '🍌', '바나나', 'food', ['yellow', 'monkey'], 'Monkeys love it.'),
    W('cake', '🎂', '케이크', 'food', ['birthday', 'sweet'], 'You eat it on your birthday.'),
    W('egg', '🥚', '달걀', 'food', ['chicken', 'white'], 'A chicken lays it.'),
    W('milk', '🥛', '우유', 'food', ['cow', 'white'], 'It is a white drink.'),
    W('sun', '☀️', '해', 'nature', ['hot', 'sky'], 'It is hot and it is in the sky.'),
    W('moon', '🌙', '달', 'nature', ['night', 'sky'], 'You see it at night.'),
    W('star', '⭐', '별', 'nature', ['night', 'shine'], 'It shines at night.'),
    W('tree', '🌳', '나무', 'nature', ['leaves', 'green'], 'It has leaves.'),
    W('ball', '⚽', '공', 'thing', ['kick', 'round'], 'It is round. You kick it.'),
    W('car', '🚗', '자동차', 'thing', ['drive', 'road'], 'It has four wheels.'),
    W('bus', '🚌', '버스', 'thing', ['school', 'ride'], 'Many people ride it.'),
    W('hat', '🎩', '모자', 'thing', ['head', 'wear'], 'You wear it on your head.'),
    W('book', '📖', '책', 'thing', ['read', 'pages'], 'You read it.'),
  ],
  im1: [
    W('rabbit', '🐰', '토끼', 'animal', ['carrot', 'ears'], 'It has long ears.'),
    W('monkey', '🐒', '원숭이', 'animal', ['banana', 'tree'], 'It climbs trees.'),
    W('elephant', '🐘', '코끼리', 'animal', ['trunk', 'big'], 'It has a long trunk.'),
    W('penguin', '🐧', '펭귄', 'animal', ['ice', 'bird'], "It can't fly, but it can swim."),
    W('chicken', '🐔', '닭', 'animal', ['egg', 'farm'], 'It lives on a farm.'),
    W('pizza', '🍕', '피자', 'food', ['cheese', 'slice'], 'It is round with cheese on top.'),
    W('sandwich', '🥪', '샌드위치', 'food', ['bread', 'lunch'], 'You make it with bread.'),
    W('carrot', '🥕', '당근', 'food', ['orange', 'rabbit'], 'It is orange. Rabbits eat it.'),
    W('ice cream', '🍦', '아이스크림', 'food', ['cold', 'sweet'], 'It is cold and sweet.'),
    W('umbrella', '☂️', '우산', 'thing', ['rain', 'wet'], 'You use it in the rain.'),
    W('pencil', '✏️', '연필', 'thing', ['write', 'paper'], 'You write with it.'),
    W('clock', '⏰', '시계', 'thing', ['time', 'hands'], 'It tells the time.'),
    W('train', '🚂', '기차', 'thing', ['track', 'ride'], 'It runs on tracks.'),
    W('robot', '🤖', '로봇', 'thing', ['machine', 'metal'], 'It is a machine that moves.'),
    W('crown', '👑', '왕관', 'thing', ['king', 'queen'], 'A king wears it.'),
    W('rainbow', '🌈', '무지개', 'nature', ['colors', 'rain'], 'You see it after rain.'),
    W('snowman', '⛄', '눈사람', 'nature', ['winter', 'snow'], 'You make it in winter.'),
    W('flower', '🌸', '꽃', 'nature', ['garden', 'smell'], 'It grows in a garden.'),
    W('bed', '🛏️', '침대', 'thing', ['sleep', 'night'], 'You sleep on it.'),
    W('doctor', '🧑‍⚕️', '의사', 'job', ['hospital', 'sick'], 'This person helps sick people.'),
  ],
  im2: [
    W('giant', '🧌', '거인', 'idea', ['big', 'tall'], 'It is a very, very big person.'),
    W('castle', '🏰', '성', 'place', ['king', 'tower'], 'A king and a queen live there.'),
    W('ladder', '🪜', '사다리', 'thing', ['climb', 'up'], 'You climb up it.'),
    W('treasure', '💰', '보물', 'thing', ['gold', 'pirate'], 'Pirates look for it.'),
    W('dragon', '🐉', '용', 'animal', ['fire', 'wings'], 'It breathes fire.'),
    W('volcano', '🌋', '화산', 'nature', ['lava', 'mountain'], 'It is a mountain with fire inside.'),
    W('library', '📚', '도서관', 'place', ['books', 'quiet'], 'You borrow books there.'),
    W('airplane', '✈️', '비행기', 'thing', ['fly', 'airport'], 'It flies people far away.'),
    W('octopus', '🐙', '문어', 'animal', ['eight', 'sea'], 'It has eight arms.'),
    W('rocket', '🚀', '로켓', 'thing', ['space', 'moon'], 'It goes into space.'),
    W('scissors', '✂️', '가위', 'thing', ['cut', 'paper'], 'You cut paper with them.'),
    W('telescope', '🔭', '망원경', 'thing', ['stars', 'look'], 'You look at stars with it.'),
    W('harp', '🎶', '하프', 'thing', ['music', 'strings'], 'It is a music instrument with many strings.'),
    W('goose', '🪿', '거위', 'animal', ['bird', 'egg'], 'It is a big white bird. One laid golden eggs!'),
    W('beanstalk', '🌱', '콩나무', 'nature', ['bean', 'grow'], 'It grows up into the sky.'),
    W('pirate', '🏴‍☠️', '해적', 'job', ['ship', 'treasure'], 'This person sails and looks for gold.'),
    W('hospital', '🏥', '병원', 'place', ['doctor', 'sick'], 'Sick people go there.'),
    W('birthday', '🎉', '생일', 'idea', ['cake', 'party'], 'You get presents on this day.'),
    W('dentist', '🦷', '치과 의사', 'job', ['teeth', 'doctor'], 'This person checks your teeth.'),
    W('kangaroo', '🦘', '캥거루', 'animal', ['jump', 'Australia'], 'It jumps and has a pocket.'),
  ],
  im3: [
    W('courage', '🦁', '용기', 'idea', ['brave', 'fear'], 'You need it when you are scared.'),
    W('shadow', '👤', '그림자', 'nature', ['dark', 'light'], 'It follows you when the sun is out.'),
    W('echo', '🗣️', '메아리', 'idea', ['sound', 'repeat'], 'Your voice comes back to you.'),
    W('lighthouse', '🗼', '등대', 'place', ['light', 'ships'], 'It helps ships at night.'),
    W('waterfall', '🏞️', '폭포', 'nature', ['river', 'fall'], 'Water falls down from high rocks.'),
    W('compass', '🧭', '나침반', 'thing', ['north', 'direction'], 'It shows you where north is.'),
    W('earthquake', '🌍', '지진', 'nature', ['shake', 'ground'], 'The ground shakes.'),
    W('nightmare', '😱', '악몽', 'idea', ['dream', 'scary'], 'It is a very bad dream.'),
    W('skeleton', '💀', '해골', 'thing', ['bones', 'body'], 'It is all the bones in a body.'),
    W('microscope', '🔬', '현미경', 'thing', ['small', 'science'], 'You see tiny things with it.'),
    W('hourglass', '⌛', '모래시계', 'thing', ['sand', 'time'], 'Sand falls inside it to show time.'),
    W('astronaut', '🧑‍🚀', '우주비행사', 'job', ['space', 'rocket'], 'This person goes into space.'),
    W('thunderstorm', '⛈️', '뇌우', 'nature', ['rain', 'lightning'], 'There is rain, wind and lightning.'),
    W('secret', '🤫', '비밀', 'idea', ['tell', 'hide'], 'You should not tell anyone.'),
    W('invention', '💡', '발명', 'idea', ['new', 'create'], 'It is something new that someone made.'),
    W('friendship', '🤝', '우정', 'idea', ['friend', 'together'], 'It is what good friends share.'),
    W('island', '🏝️', '섬', 'place', ['sea', 'sand'], 'It is land with water all around it.'),
    W('museum', '🏛️', '박물관', 'place', ['old', 'art'], 'You see old things and art there.'),
    W('firefighter', '🧑‍🚒', '소방관', 'job', ['fire', 'truck'], 'This person puts out fires.'),
    W('passport', '🛂', '여권', 'thing', ['travel', 'country'], 'You need it to travel to other countries.'),
  ],
};

export const RULES = {
  free: { name: T('Describe it!', '영어로 자유롭게 설명'), ico: '🗣️' },
  taboo: { name: T('Taboo!', '금지어는 빼고 설명'), ico: '🚫' },
  oneword: { name: T('Just one word!', '각자 한 단어만'), ico: '☝️' },
  act: { name: T('Act it out!', '말 없이 몸짓·소리로'), ico: '🤸' },
  listen: { name: T("Listen to Quill's clues!", '퀼의 힌트 듣고 맞히기'), ico: '👂' },
};

export const SPEED_MS = { basic: 75000, im1: 70000, im2: 60000, im3: 60000 };
export const CLUE_MS = 35000;
export const GUESS_MS = 35000;

/** 설명하는 사람 말하기 틀 (설명하는 사람 수준) */
export const FRAMES = {
  basic: [
    T('It is ___. (color · big · small)', '색깔·크기로'),
    T('It is an animal / food / a thing.', '무엇의 한 종류인지'),
  ],
  im1: [
    T("It's a kind of ___.", '___의 한 종류예요'),
    T('You can ___ with it.', '그걸로 ___할 수 있어요'),
    T('It lives in ___.', '___에 살아요'),
  ],
  im2: [
    T("It's something you use when ___.", '___할 때 쓰는 거예요'),
    T('You can find it in ___.', '___에서 볼 수 있어요'),
  ],
  im3: [T("It's the opposite of ___.", '___의 반대예요'), T('People need it when ___.', '___할 때 필요해요')],
};

/** 차례 규칙 순서 (사람 수에 따라) */
export function rulesFor(n) {
  if (n === 1) return ['listen'];
  if (n === 2) return ['free', 'oneword'];
  if (n === 3) return ['free', 'oneword', 'taboo'];
  return ['free', 'taboo', 'oneword', 'act'];
}

/** @param {{seed: number, levels: string[]}} team */
export function buildMirror({ seed, levels }) {
  const n = levels.length;
  const r = rngFor(seed, 'mirror');
  const used = new Set();
  const rules = rulesFor(n);
  const turns = rules.map((rule, t) => {
    const guesser = n === 1 ? 0 : t % n;
    const lv = levels[guesser];
    const pool = shuffle(r, WORDS[lv] ?? WORDS.im1).filter((x) => !used.has(x.w));
    const k = rule === 'oneword' ? 3 : rule === 'listen' ? 5 : 12;
    const words = pool.slice(0, k);
    for (const x of words) used.add(x.w);
    return { guesser, rule, lv, words: words.map((x) => x.w) };
  });
  return { turns };
}

export const wordInfo = (w) =>
  Object.values(WORDS)
    .flat()
    .find((x) => x.w === w);

/** 맞히는 사람 힌트 3단계: 분류 → 첫 글자·글자 수 → 그림 */
export function guesserHints(w) {
  const x = wordInfo(w);
  const letters = w.replace(/ /g, '');
  return [
    CATS[x.cat],
    T(
      `It starts with "${w[0].toUpperCase()}" · ${letters.length} letters`,
      `"${w[0].toUpperCase()}"로 시작 · ${letters.length}글자`
    ),
    T(`Picture: ${x.e}`, `그림: ${x.e}`),
  ];
}

/** 퀼의 힌트 (혼자 할 때): 분류 → 하는 일 → 첫 글자 */
export function quillClues(w) {
  const x = wordInfo(w);
  return [
    CATS[x.cat],
    T(x.does, ''),
    T(`It starts with "${w[0].toUpperCase()}".`, `"${w[0].toUpperCase()}"로 시작해요`),
  ];
}

/** 보기 4개 (Basic·IM1 맞히는 사람) */
export function guessOptions(seed, w, lv, tag = '') {
  const r = rngFor(seed, `opt:${w}:${tag}`);
  const pool = (WORDS[lv] ?? WORDS.im1).filter((x) => x.w !== w).map((x) => x.w);
  return shuffle(r, [w, ...shuffle(r, pool).slice(0, 3)]);
}

/** 맞혔나 ("ice cream" = "icecream" = "ice-cream") */
export function isRight(guess, w) {
  const g = norm(guess).replace(/ /g, '');
  const t = norm(w).replace(/ /g, '');
  return g === t || sameWord(guess, w) || mentions(guess, w);
}

/** 한 단어 힌트로 쓸 수 있나: 한 단어 · 그 낱말 자체가 아님 */
export function clueOk(clue, w) {
  if (!oneWord(clue)) return false;
  const c = stem(clue);
  return !norm(w)
    .split(' ')
    .some((part) => stem(part) === c || c.includes(stem(part)) || stem(part).includes(c));
}

/** 겹친 힌트 지우기 → 남은 사람 목록 */
export function survivors(clues) {
  const by = {};
  for (const [p, c] of Object.entries(clues)) {
    const k = stem(c);
    if (!k) continue;
    (by[k] ??= []).push(Number(p));
  }
  return Object.values(by)
    .filter((ps) => ps.length === 1)
    .map((ps) => ps[0]);
}

/* ---------- 진행 (방장 규칙). 장 상태 ch = {t, phase, idx, got, passes, score[], until, clues, guess, last} ---------- */

export function mirrorStart() {
  return { t: 0, phase: 'ready', idx: 0, got: 0, passes: 0, score: [], clues: {}, until: 0, last: null };
}

const turnOf = (plan, ch) => plan.mirror.turns[ch.t];
export const currentWord = (plan, ch) => turnOf(plan, ch)?.words[ch.idx] ?? null;
export const describers = (plan, ch) =>
  plan.n === 1 ? [] : [...Array(plan.n).keys()].filter((p) => p !== turnOf(plan, ch).guesser);

/** @returns {boolean} 바뀌었나 */
export function mirrorAct(ch, a, plan, now) {
  const turn = turnOf(plan, ch);
  if (!turn) return false;
  const speed = turn.rule === 'free' || turn.rule === 'taboo' || turn.rule === 'act';
  if (a.a === 'mir.go' && ch.phase === 'ready') {
    ch.idx = 0;
    ch.got = 0;
    ch.passes = 0;
    ch.clues = {};
    ch.last = null;
    if (speed) {
      ch.phase = 'run';
      ch.until = now + SPEED_MS[turn.lv];
    } else if (turn.rule === 'oneword') {
      ch.phase = 'clue';
      ch.until = now + CLUE_MS;
    } else {
      ch.phase = 'guess';
      ch.hint = 0;
      ch.until = now + 999999;
    }
    return true;
  }
  if (speed && ch.phase === 'run' && (a.a === 'mir.got' || a.a === 'mir.pass')) {
    if (Number(a.idx) !== ch.idx) return false; // 두 사람이 동시에 눌러도 한 번만
    if (a.a === 'mir.got') ch.got++;
    else {
      if (ch.passes >= 3) return false;
      ch.passes++;
    }
    ch.last = { w: turn.words[ch.idx], ok: a.a === 'mir.got', at: now };
    ch.idx++;
    if (ch.idx >= turn.words.length) endTurn(ch);
    return true;
  }
  if (turn.rule === 'oneword' && ch.phase === 'clue' && a.a === 'mir.clue') {
    const p = Number(a.p);
    if (!describers(plan, ch).includes(p)) return false;
    const c = String(a.w || '').trim();
    if (!clueOk(c, currentWord(plan, ch))) return false;
    ch.clues[p] = c;
    if (describers(plan, ch).every((d) => ch.clues[d])) toGuess(ch, now);
    return true;
  }
  if (ch.phase === 'guess' && a.a === 'mir.guess') {
    const w = currentWord(plan, ch);
    const ok = isRight(a.w, w);
    ch.last = { w, ok, said: String(a.w || '').slice(0, 40), at: now };
    if (ok) ch.got++;
    ch.phase = 'answer';
    return true;
  }
  if (ch.phase === 'guess' && a.a === 'mir.hint' && turn.rule === 'listen') {
    if (ch.hint >= 2) return false;
    ch.hint++;
    return true;
  }
  if (ch.phase === 'answer' && a.a === 'mir.word') {
    ch.idx++;
    ch.clues = {};
    ch.hint = 0;
    if (ch.idx >= turn.words.length) endTurn(ch);
    else if (turn.rule === 'oneword') {
      ch.phase = 'clue';
      ch.until = now + CLUE_MS;
    } else {
      ch.phase = 'guess';
      ch.until = now + 999999;
    }
    return true;
  }
  if (ch.phase === 'show' && a.a === 'mir.next') {
    ch.t++;
    ch.phase = ch.t >= plan.mirror.turns.length ? 'done' : 'ready';
    return true;
  }
  return false;
}

function toGuess(ch, now) {
  ch.phase = 'guess';
  ch.until = now + GUESS_MS;
  ch.keep = survivors(ch.clues);
}

function endTurn(ch) {
  ch.score.push(ch.got);
  ch.phase = 'show';
}

export function mirrorTick(ch, plan, now) {
  const turn = turnOf(plan, ch);
  if (!turn) return false;
  if (ch.phase === 'run' && now >= ch.until) {
    endTurn(ch);
    return true;
  }
  if (ch.phase === 'clue' && now >= ch.until) {
    toGuess(ch, now);
    return true;
  }
  if (ch.phase === 'guess' && turn.rule === 'oneword' && now >= ch.until) {
    ch.last = { w: currentWord(plan, ch), ok: false, said: '', at: now };
    ch.phase = 'answer';
    return true;
  }
  return false;
}

/** 별: 차례마다 기대치(빠른 판 3개 · 한 단어 2개 · 듣기 3개) 대비 */
export function mirrorStars(plan, ch) {
  const expect = plan.mirror.turns.reduce((a, t) => a + (t.rule === 'oneword' ? 2 : 3), 0);
  const got = ch.score.reduce((a, b) => a + b, 0);
  const ratio = got / expect;
  return ratio >= 1 ? 3 : ratio >= 0.6 ? 2 : 1;
}

export { byLv, levelRank };
