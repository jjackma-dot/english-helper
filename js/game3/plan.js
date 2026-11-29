// 미션 3 판 만들기 (순수 함수): 팀 코드(시드·플레이어·수준) → 모든 폰이 똑같이 계산하는 문제와 배정.
// 상태(state)에는 진행만 담고, 내용은 여기서 다시 만든다.

import { decodeTeam } from '../game/logic.js';
import { MICRO_KINDS } from '../game2/case.js';
import { BALANCE, BOOKS, BLOT_STORY, CAST, QUIZ } from './story.js';
import { buildIto } from './ito.js';
import { buildShip } from './ship.js';
import { buildMirror } from './mirror.js';
import { buildRelay } from './relay.js';
import { buildLiar } from './liar.js';
import { minLevel, pick, rngFor, shuffle } from './util.js';

export const BOOK_COUNT = BOOKS.length;
export const EVENT_KINDS = ['balance', 'quiz', 'trap', 'gift'];
export const QUIZ_NEED = 3;

const cache = new Map();

/** @param {string|{seed:number, players:any[], mission?:number}} codeOrTeam */
export function buildPlan(codeOrTeam) {
  const team = typeof codeOrTeam === 'string' ? decodeTeam(codeOrTeam) : codeOrTeam;
  const key = `${team.seed}:${team.players.map((p) => `${p.avatar}/${p.level}`).join(',')}`;
  if (cache.has(key)) return cache.get(key);
  const { seed, players } = team;
  const levels = players.map((p) => p.level);
  const n = levels.length;
  const minLv = minLevel(levels);

  // 도서관 길: 책 사이마다 칸 셋. 다섯 번 멈추는 동안 네 가지가 고루 나오게
  const spaces = [...Array(BOOK_COUNT).keys()].map((k) => shuffle(rngFor(seed, `sp${k}`), EVENT_KINDS).slice(0, 3));
  const dice = [...Array(BOOK_COUNT).keys()].map((k) => 1 + Math.floor(rngFor(seed, `dice${k}`)() * 3));
  const landed = spaces.map((s, k) => s[dice[k] - 1]);
  // 같은 이벤트가 세 번 넘게 나오지 않게 고친다
  for (let k = 0; k < BOOK_COUNT; k++) {
    if (landed.filter((x) => x === landed[k]).length > 2) {
      const miss = EVENT_KINDS.find((e) => !landed.includes(e)) ?? 'gift';
      spaces[k][dice[k] - 1] = miss;
      landed[k] = miss;
    }
  }

  const plan = {
    seed,
    n,
    players,
    levels,
    minLv,
    books: BOOKS.map((b) => b.id),
    ito: buildIto({ seed, levels }),
    itoFinal: buildIto({ seed, levels, themes: ['brave'], tag: 'itoF' })[0],
    ship: buildShip({ seed, levels }),
    mirror: buildMirror({ seed, levels }),
    relay: buildRelay({ seed, levels }),
    liar: buildLiar({ seed, levels }),
    hub: {
      spaces,
      dice,
      balance: shuffle(rngFor(seed, 'bal'), [...BALANCE.keys()]).slice(0, BOOK_COUNT),
      quiz: shuffle(rngFor(seed, 'quiz'), [...QUIZ[minLv].keys()]),
      traps: [...Array(BOOK_COUNT).keys()].map((k) =>
        levels.map((_, p) => pick(rngFor(seed, `trap${k}:${p}`), MICRO_KINDS))
      ),
    },
    // 배역: 책마다 돌아가며, 사람마다 다른 배역
    cast: BOOKS.map((b, k) => levels.map((_, p) => (p + k) % CAST[b.id].length)),
    // 책 입구: 표지 네 조각을 사람들에게 나눠 준다 (사람이 적으면 여러 조각)
    portal: BOOKS.map((_, k) => levels.map((_, p) => [0, 1, 2, 3].filter((q) => (q + k) % n === p))),
    // 피날레 이야기: 문단 넷을 돌아가며 맡는다
    finale: { paras: BLOT_STORY.map((_, k) => ({ k, owner: k % n })) },
  };
  cache.set(key, plan);
  return plan;
}

/** 퀴즈 문제 하나의 보기 배치: 보기 4개를 사람들에게 나눠 준다. 정답은 한 사람에게만 */
export function quizDeal(plan, qi) {
  const q = QUIZ[plan.minLv][plan.hub.quiz[qi % plan.hub.quiz.length]];
  const opts = shuffle(rngFor(plan.seed, `qopt${qi}`), [q.a, ...q.d]);
  return { q, opts, holder: opts.map((_, i) => i % plan.n) };
}
