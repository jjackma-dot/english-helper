// 팀 → 오로라 특급 한 판 (순수 함수). 같은 팀 코드면 모든 폰이 같은 판을 만든다:
// 칸마다 문 단어·짝(단서/잠금 주인, 수준별 글), 사건(범인·붉은 청어), 회의마다 증거 카드와 받는 사람.

import { pairOwners, pick, rngFor } from '../game/logic.js';
import { CAR_PAIRS } from './puzzles.js';
import { CARS, cardContent } from './story.js';
import { MEETING_CARDS, assignRoles2, cardId, cardOwner, caseOf } from './case.js';

export const CAR_COUNT = CAR_PAIRS.length;

/**
 * @param {{seed: number, players: {avatar: string, level: string}[]}} team
 */
export function buildGame2(team) {
  const { seed, players } = team;
  const n = players.length;
  const levels = players.map((p) => p.level);
  const { roles, lead } = assignRoles2(levels);
  const kase = caseOf(seed);
  const cars = CAR_PAIRS.map((defs, r) => {
    const word = pick(rngFor(seed, `aurora-word${r}`), CARS[r].word);
    const pairs = defs.map((def, p) => {
      const token = def.token(rngFor(seed, `aurora-r${r}p${p}`));
      const own = pairOwners(r, p, n);
      const clueLv = levels[own.clue];
      const lockLv = levels[own.lock];
      const clue = def.clueView(token, clueLv);
      const lock = def.lockView(token, lockLv);
      return {
        id: def.id,
        p,
        def,
        token,
        clueOwner: own.clue,
        lockOwner: own.lock,
        clueLv,
        lockLv,
        clue,
        lock,
        ask: typeof def.ask === 'function' ? def.ask(token, lockLv) : def.ask[lockLv],
        tell: def.tell(token, clueLv),
        hints: def.hints(token, clueLv, lockLv, lock.expected),
        letter: word[p],
      };
    });
    return { ...CARS[r], index: r, word, pairs };
  });
  const meetings = MEETING_CARDS.map((kinds, m) =>
    kinds.map((kind, k) => {
      const owner = cardOwner(m, k, n);
      return { id: cardId(m, k), m, k, owner, lv: levels[owner], ...cardContent(seed, m, kind, levels[owner]) };
    })
  );
  return {
    seed,
    players,
    n,
    levels,
    roles,
    lead,
    kase,
    culprit: kase.culprit,
    herring: kase.herring,
    cars,
    meetings,
  };
}

/** 장면 물체 → 그 물체가 쓰이는 짝 (단서 또는 잠금) */
export function objectRole2(game, r, obj) {
  for (const x of game.cars[r]?.pairs ?? []) {
    if (x.def.clue.obj === obj) return { pair: x, side: 'clue', owner: x.clueOwner };
    if (x.def.lock.obj === obj) return { pair: x, side: 'lock', owner: x.lockOwner };
  }
  return null;
}

/** 이 폰이 알고 있는 문 글자 (풀어 낸 잠금의 글자만) */
export function knownLetters2(game, r, solved) {
  return game.cars[r].word.split('').map((ch, p) => (solved.includes(p) ? ch : ''));
}

/** 잠금 입력 장치에 넣을 정답 (테스트·자동 진행용) */
export function inputFor(lock) {
  return lock.expected;
}
