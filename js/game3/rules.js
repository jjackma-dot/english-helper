// 미션 3 진행 규칙. 방장 폰에서만 돈다: reduce(상태, 행동, 지금) → 새 상태(바뀌었으면) 또는 null.
// 흐름: 대기실 → 프롤로그 → [책 입구 → 배역 → 책 소개 → 챕터 → 책 마무리 → 결과·비밀 미션 → 도서관 보드판(주사위 → 칸 이벤트)] × 5
//        → 피날레(잉크 폭풍: 외치기 + 줄서기 → 반전 → 이야기 복원 → 함께 읽기 → 결말 쓰기 → 책 보기 → "THE END" 합창) → 엔딩 → 수료증.
// 방장은 'host.skip'으로 막힌 단계를 넘길 수 있다(폰이 꺼진 사람이 있을 때).

import { ALL_GEMS, BLOT_STORY, BOOKS, ENDING, FINALE_IN, FINALE_TWIST, FINALE_WRITE, PROLOGUE } from './story.js';
import { itoAct, itoStart, itoTick, lineOf } from './ito.js';
import { mazeAct, mazeStart, mazeTick, stormAct, stormStart, stormTick } from './ship.js';
import { mirrorAct, mirrorStars, mirrorStart, mirrorTick } from './mirror.js';
import { chainFor, relayAct, relayStars, relayStart, relayTick } from './relay.js';
import { liarAct, liarStars, liarStart, liarTick } from './liar.js';
import { BOOK_COUNT, QUIZ_NEED, quizDeal } from './plan.js';
import { clone } from './util.js';

export const MOVE_MS = 2200;
export const CHANT_LEAD = 3600;

export function initialState({ code, hostDev }) {
  return {
    v: 0,
    code,
    mission: 3,
    hostDev,
    stage: 'lobby',
    seats: {},
    talk: null,
    book: 0,
    hub: null,
    ev: null,
    portal: null,
    cast: null,
    ch: null,
    res: null,
    fin: null,
    score: { books: [], portal: 0, events: 0, missions: 0, finale: 0, sync: false },
    help: [],
    easy: {},
    said: 0,
    seq: 0,
    t0: null,
    t1: null,
  };
}

export function talkLines(id) {
  if (id === 'prologue') return PROLOGUE;
  if (id === 'fin-in') return FINALE_IN;
  if (id === 'twist') return FINALE_TWIST;
  if (id === 'write') return FINALE_WRITE;
  if (id === 'ending') return ENDING;
  const m = /^(in|out)(\d)$/.exec(id || '');
  if (m) return BOOKS[Number(m[2])]?.[m[1] === 'in' ? 'intro' : 'outro'] ?? [];
  return [];
}

export const allSeated = (s, n) => [...Array(n).keys()].every((p) => s.seats[p]);
const everyone = (n, obj) => [...Array(n).keys()].every((p) => obj?.[p] !== undefined);

export function makeReducer(plan) {
  return function reduce(state, a, now) {
    if (!a || typeof a.a !== 'string') return null;
    const s = clone(state);
    return step(s, a, now, plan) ? s : null;
  };
}

/* ---------- 단계 이동 ---------- */

function talk(s, id) {
  s.stage = 'talk';
  s.talk = { id, line: 0 };
}

function afterTalk(s, now, plan) {
  const id = s.talk?.id;
  s.talk = null;
  if (id === 'prologue') return toPortal(s, 0);
  if (id === 'fin-in') {
    s.stage = 'finale';
    s.fin = { phase: 'storm', sub: stormStart(plan, now, { finale: true }), res: {}, fill: {}, lines: {}, reader: 0 };
    return;
  }
  if (id === 'twist') {
    s.stage = 'finale';
    s.fin.phase = 'fill';
    s.fin.sub = null;
    s.fin.fill = Object.fromEntries(
      BLOT_STORY.map((_, k) => [k, { w: [null, null], tries: 0, ok: false, wrong: null }])
    );
    return;
  }
  if (id === 'write') {
    s.stage = 'finale';
    s.fin.phase = 'write';
    return;
  }
  if (id === 'ending') {
    s.stage = 'end';
    s.t1 = now;
    return;
  }
  const m = /^(in|out)(\d)$/.exec(id || '');
  if (m && m[1] === 'in') return startChapter(s, Number(m[2]), now);
  if (m && m[1] === 'out') {
    s.stage = 'result';
    return;
  }
}

function toPortal(s, k) {
  s.stage = 'portal';
  s.book = k;
  s.portal = { k, votes: {}, phase: 'look', ok: null };
}

function toHub(s) {
  s.stage = 'hub';
  s.hub = { k: s.book - 1, phase: 'roll', roll: null, kind: null, at: 0 };
}

function startEvent(s, plan) {
  const k = s.hub.k;
  const kind = s.hub.kind;
  s.stage = 'event';
  if (kind === 'balance') s.ev = { kind, k, q: plan.hub.balance[k], picks: {}, shown: false };
  else if (kind === 'quiz')
    s.ev = { kind, k, qi: k * 5, streak: 0, wrong: 0, asked: 0, last: null, done: false, ok: false };
  else if (kind === 'trap') s.ev = { kind, k, done: {}, ok: {} };
  else s.ev = { kind: 'gift', k };
}

function endEvent(s) {
  s.ev = null;
  s.hub = null;
  if (s.book >= BOOK_COUNT) talk(s, 'fin-in');
  else toPortal(s, s.book);
}

function startChapter(s, k, now) {
  s.stage = 'chapter';
  const kind = BOOKS[k].id;
  if (kind === 'alice') s.ch = { kind, r: 0, wins: 0, roses: 3, sub: itoStart(now) };
  else if (kind === 'island') s.ch = { kind, r: 0, wins: 0, phase: 'brief', sub: null };
  else if (kind === 'jack') s.ch = { kind, ...mirrorStart() };
  else if (kind === 'world') s.ch = { kind, ...relayStart() };
  else s.ch = { kind, ...liarStart() };
}

function chapterStars(s, plan) {
  const ch = s.ch;
  if (ch.kind === 'alice' || ch.kind === 'island') return Math.max(1, Math.min(3, ch.wins));
  if (ch.kind === 'jack') return mirrorStars(plan, ch);
  if (ch.kind === 'world') return relayStars(plan, ch);
  return liarStars(ch);
}

function finishChapter(s, plan) {
  const k = s.book;
  const stars = chapterStars(s, plan);
  s.score.books[k] = stars;
  s.res = { k, stars, missions: {} };
  s.easy = {};
  talk(s, `out${k}`);
}

/* ---------- 챕터 안 ---------- */

function chapterAct(s, a, now, plan) {
  const ch = s.ch;
  if (ch.kind === 'alice') {
    if (a.a === 'ito.next' && ch.sub.phase === 'result') {
      if (ch.r < plan.ito.length - 1) {
        ch.r++;
        ch.sub = itoStart(now);
      } else finishChapter(s, plan);
      return true;
    }
    const ok = itoAct(ch.sub, a, plan.ito[ch.r], now);
    if (ok && a.a === 'ito.lock') s.said += plan.n;
    return ok;
  }
  if (ch.kind === 'island') {
    if (a.a === 'ship.go' && ch.phase === 'brief') {
      ch.sub = ch.r < 2 ? stormStart(plan, now, { round: ch.r }) : mazeStart(plan, now);
      ch.phase = 'run';
      return true;
    }
    if (a.a === 'ship.next' && ch.phase === 'end') {
      ch.r++;
      if (ch.r >= 3) finishChapter(s, plan);
      else {
        ch.phase = 'brief';
        ch.sub = null;
      }
      return true;
    }
    if (ch.phase !== 'run') return false;
    const before = ch.sub.done ?? ch.sub.moves ?? 0;
    const ok = ch.r < 2 ? stormAct(ch.sub, a, plan, now) : mazeAct(ch.sub, a, plan);
    if (ok && ch.r < 2) s.said += Math.max(0, ch.sub.done - before);
    if (ok) shipEnded(s);
    return ok;
  }
  if (ch.kind === 'jack') {
    const before = ch.got;
    const ok = mirrorAct(ch, a, plan, now);
    if (ok && ch.got > before) s.said++;
    if (ok && ch.phase === 'done') finishChapter(s, plan);
    return ok;
  }
  if (ch.kind === 'world') {
    const ok = relayAct(ch, a, plan, now);
    if (ok && a.a === 'rel.sub' && a.text) s.said++;
    if (ok && ch.phase === 'done') finishChapter(s, plan);
    return ok;
  }
  const ok = liarAct(ch, a, plan, now);
  if (ok && a.a === 'liar.said') s.said++;
  if (ok && ch.phase === 'done') finishChapter(s, plan);
  return ok;
}

function shipEnded(s) {
  const ch = s.ch;
  if (ch.phase === 'run' && ch.sub?.phase === 'end') {
    ch.phase = 'end';
    if (ch.sub.ok) ch.wins++;
  }
}

function itoRecord(sub) {
  // 결과가 막 나왔을 때 한 번만 센다
  if (sub.phase === 'result' && !sub.rec) {
    sub.rec = true;
    return true;
  }
  return false;
}

/* ---------- 피날레 ---------- */

function finAct(s, a, now, plan) {
  const f = s.fin;
  if (f.phase === 'storm') {
    const before = f.sub.done;
    const ok = stormAct(f.sub, a, plan, now);
    if (ok) s.said += Math.max(0, f.sub.done - before);
    if (ok && f.sub.phase === 'end') {
      f.res.storm = f.sub.ok;
      f.phase = 'storm-end';
    }
    return ok;
  }
  if (a.a === 'fin.next' && f.phase === 'storm-end') {
    f.phase = 'line';
    f.sub = itoStart(now);
    return true;
  }
  if (f.phase === 'line') {
    const ok = itoAct(f.sub, a, plan.itoFinal, now);
    if (ok && a.a === 'ito.lock') s.said += plan.n;
    return ok;
  }
  if (a.a === 'fin.next' && f.phase === 'line-end') {
    talk(s, 'twist');
    return true;
  }
  if (f.phase === 'fill') {
    const k = Number(a.k);
    const rec = f.fill[k];
    if (!rec) return false;
    if (a.a === 'fin.fill') {
      const b = Number(a.b);
      if (rec.ok || !(b === 0 || b === 1)) return false;
      if (a.w !== null && !ALL_GEMS.includes(a.w)) return false;
      rec.w[b] = a.w;
      rec.wrong = null;
      return true;
    }
    if (a.a === 'fin.check') {
      if (rec.ok || rec.w.some((w) => !w)) return false;
      rec.tries++;
      const ans = BLOT_STORY[k].blanks;
      rec.wrong = rec.w.filter((w, i) => w !== ans[i]).length;
      rec.ok = rec.wrong === 0;
      if (Object.values(f.fill).every((x) => x.ok)) {
        f.phase = 'read';
        f.reader = 0;
      }
      return true;
    }
    if (a.a === 'fin.reveal') {
      if (rec.ok || rec.tries < 3) return false;
      rec.w = [...BLOT_STORY[k].blanks];
      rec.ok = true;
      rec.revealed = true;
      if (Object.values(f.fill).every((x) => x.ok)) {
        f.phase = 'read';
        f.reader = 0;
      }
      return true;
    }
    return false;
  }
  if (a.a === 'fin.read' && f.phase === 'read') {
    if (Number(a.k) !== f.reader) return false;
    f.reader++;
    s.said++;
    if (f.reader >= BLOT_STORY.length) talk(s, 'write');
    return true;
  }
  if (a.a === 'fin.line' && f.phase === 'write') {
    const p = Number(a.p);
    if (!(p >= 0 && p < plan.n)) return false;
    const text = String(a.text || '')
      .trim()
      .slice(0, 220);
    if (!text) return false;
    f.lines[p] = { text, said: Boolean(a.said) };
    s.said++;
    if (everyone(plan.n, f.lines)) f.phase = 'book';
    return true;
  }
  if (a.a === 'fin.next' && f.phase === 'book') {
    f.phase = 'chant';
    f.chant = { at: null, presses: {} };
    return true;
  }
  if (f.phase === 'chant') {
    if (a.a === 'fin.go' && !f.chant.at) {
      f.chant.at = now + CHANT_LEAD;
      return true;
    }
    if (a.a === 'fin.press' && f.chant.at) {
      const p = Number(a.p);
      if (!(p >= 0 && p < plan.n) || f.chant.presses[p]) return false;
      f.chant.presses[p] = now;
      return true;
    }
  }
  return false;
}

function finishChant(s, now, plan) {
  const f = s.fin;
  const at = f.chant.at;
  const sync = [...Array(plan.n).keys()].every((p) => {
    const t = f.chant.presses[p];
    return t && t >= at - 500 && t <= at + 1800;
  });
  s.score.sync = sync;
  s.score.finale = Math.min(3, 1 + (f.res.storm ? 1 : 0) + (f.res.line ? 1 : 0));
  f.phase = 'done';
  talk(s, 'ending');
}

/* ---------- 칸 이벤트 ---------- */

function eventAct(s, a, plan) {
  const ev = s.ev;
  const n = plan.n;
  if (ev.kind === 'balance') {
    if (a.a === 'ev.pick' && !ev.shown) {
      const p = Number(a.p);
      if (!(p >= 0 && p < n) || !['a', 'b'].includes(a.side)) return false;
      ev.picks[p] = a.side;
      if (everyone(n, ev.picks)) {
        ev.shown = true;
        s.said += n;
      }
      return true;
    }
    if (a.a === 'ev.done' && ev.shown) {
      endEvent(s);
      return true;
    }
    return false;
  }
  if (ev.kind === 'quiz') {
    if (a.a === 'ev.ans' && !ev.done) {
      const deal = quizDeal(plan, ev.qi);
      const i = deal.opts.indexOf(a.opt);
      if (i < 0) return false;
      const ok = a.opt === deal.q.a;
      ev.last = { ok, opt: a.opt, p: Number(a.p), qi: ev.qi };
      ev.asked++;
      ev.qi++;
      if (ok) ev.streak++;
      else {
        ev.streak = 0;
        ev.wrong++;
      }
      if (ev.streak >= QUIZ_NEED) {
        ev.done = true;
        ev.ok = true;
        s.score.events++;
      } else if (ev.wrong >= 5) ev.done = true;
      return true;
    }
    if (a.a === 'ev.done' && ev.done) {
      endEvent(s);
      return true;
    }
    return false;
  }
  if (ev.kind === 'trap') {
    if (a.a === 'ev.trap') {
      const p = Number(a.p);
      if (!(p >= 0 && p < n) || ev.done[p]) return false;
      ev.done[p] = true;
      ev.ok[p] = Boolean(a.ok);
      if (everyone(n, ev.done) && Object.values(ev.ok).filter(Boolean).length * 2 >= n) s.score.events++;
      return true;
    }
    if (a.a === 'ev.done' && everyone(n, ev.done)) {
      endEvent(s);
      return true;
    }
    return false;
  }
  if (a.a === 'ev.done') {
    s.score.events++;
    endEvent(s);
    return true;
  }
  return false;
}

/* ---------- 방장: 막힌 단계 넘기기 ---------- */

function skip(s, now, plan) {
  const n = plan.n;
  switch (s.stage) {
    case 'lobby':
      for (let p = 0; p < n; p++) s.seats[p] ??= s.hostDev;
      s.t0 = now;
      talk(s, 'prologue');
      return true;
    case 'talk':
      afterTalk(s, now, plan);
      return true;
    case 'portal':
      if (s.portal.phase === 'look') resolvePortal(s, plan, true);
      else toCast(s);
      return true;
    case 'cast':
      talk(s, `in${s.book}`);
      return true;
    case 'result':
      resultNext(s, plan, true);
      return true;
    case 'hub':
      if (s.hub.phase === 'roll') roll(s, plan, now);
      else startEvent(s, plan);
      return true;
    case 'event':
      if (s.ev.kind === 'trap') for (let p = 0; p < n; p++) s.ev.done[p] ??= true;
      endEvent(s);
      return true;
    case 'chapter':
      return skipChapter(s, now, plan);
    case 'finale':
      return skipFinale(s, now, plan);
    default:
      return false;
  }
}

function skipChapter(s, now, plan) {
  const ch = s.ch;
  if (ch.kind === 'alice') {
    const sub = ch.sub;
    const round = plan.ito[ch.r];
    if (sub.phase === 'place') {
      // 빈자리는 아직 안 놓은 카드로 채워서 공개
      const line = lineOf(sub, round);
      const free = round.cards.map((c) => c.id).filter((id) => !(id in sub.slot));
      line.forEach((id, i) => {
        if (!id) sub.slot[free.shift()] = i;
      });
      sub.phase = 'reveal';
      sub.at = now - 99999;
      itoTick(sub, round, now);
      return true;
    }
    if (sub.phase === 'reveal') {
      sub.at = now - 99999;
      return itoTick(sub, round, now);
    }
    return chapterAct(s, { a: 'ito.next' }, now, plan);
  }
  if (ch.kind === 'island') {
    if (ch.phase === 'brief') return chapterAct(s, { a: 'ship.go' }, now, plan);
    if (ch.phase === 'run') {
      ch.sub.phase = 'end';
      ch.sub.ok = ch.r < 2 ? ch.sub.done >= ch.sub.need : false;
      shipEnded(s);
      return true;
    }
    return chapterAct(s, { a: 'ship.next' }, now, plan);
  }
  if (ch.kind === 'jack') {
    if (ch.phase === 'ready') return mirrorAct(ch, { a: 'mir.go' }, plan, now);
    if (ch.phase === 'run' || ch.phase === 'clue' || ch.phase === 'guess') {
      ch.until = now - 1;
      if (mirrorTick(ch, plan, now)) return true;
      ch.last = { w: null, ok: false, at: now };
      ch.phase = 'answer';
      return true;
    }
    if (ch.phase === 'answer') return mirrorAct(ch, { a: 'mir.word' }, plan, now);
    if (ch.phase === 'show') {
      mirrorAct(ch, { a: 'mir.next' }, plan, now);
      if (ch.phase === 'done') finishChapter(s, plan);
      return true;
    }
    return false;
  }
  if (ch.kind === 'world') {
    if (ch.phase === 'ready') return relayAct(ch, { a: 'rel.go' }, plan, now);
    if (ch.phase === 'work') {
      ch.until = now - 99999;
      return relayTick(ch, plan, now);
    }
    if (ch.phase === 'album') {
      relayAct(ch, { a: 'rel.chain', c: ch.album.c }, plan, now);
      if (ch.phase === 'done') finishChapter(s, plan);
      return true;
    }
    return false;
  }
  // liar
  if (ch.phase === 'ready') return liarAct(ch, { a: 'liar.go' }, plan, now);
  if (ch.phase === 'talk') return liarAct(ch, { a: 'liar.skip' }, plan, now);
  if (ch.phase === 'vote') {
    // 안 낸 사람은 건너뛰고 지금 표로 정한다
    const votes = Object.values(ch.votes);
    const count = {};
    for (const t of votes) count[t] = (count[t] || 0) + 1;
    const max = Math.max(0, ...Object.values(count));
    const top = Object.keys(count).filter((k) => count[k] === max);
    ch.accused = top.length === 1 ? Number(top[0]) : null;
    ch.count = count;
    ch.phase = 'reveal';
    ch.at = now - 99999;
    return true;
  }
  if (ch.phase === 'reveal') {
    ch.at = now - 99999;
    return liarTick(ch, plan, now);
  }
  if (ch.phase === 'guess') {
    const round = plan.liar.rounds[ch.r];
    return liarAct(ch, { a: 'liar.guess', p: round.spy, w: '' }, plan, now);
  }
  if (ch.phase === 'result') {
    liarAct(ch, { a: 'liar.next' }, plan, now);
    if (ch.phase === 'done') finishChapter(s, plan);
    return true;
  }
  return false;
}

function skipFinale(s, now, plan) {
  const f = s.fin;
  if (f.phase === 'storm') {
    f.sub.phase = 'end';
    f.sub.ok = f.sub.done >= f.sub.need;
    f.res.storm = f.sub.ok;
    f.phase = 'storm-end';
    return true;
  }
  if (f.phase === 'storm-end') return finAct(s, { a: 'fin.next' }, now, plan);
  if (f.phase === 'line') {
    const round = plan.itoFinal;
    const sub = f.sub;
    const line = lineOf(sub, round);
    const free = round.cards.map((c) => c.id).filter((id) => !(id in sub.slot));
    line.forEach((id, i) => {
      if (!id) sub.slot[free.shift()] = i;
    });
    sub.phase = 'reveal';
    sub.at = now - 99999;
    itoTick(sub, round, now);
    finTickLine(s);
    return true;
  }
  if (f.phase === 'line-end') return finAct(s, { a: 'fin.next' }, now, plan);
  if (f.phase === 'fill') {
    for (const [k, rec] of Object.entries(f.fill)) {
      if (rec.ok) continue;
      rec.w = [...BLOT_STORY[Number(k)].blanks];
      rec.ok = true;
      rec.revealed = true;
    }
    f.phase = 'read';
    f.reader = 0;
    return true;
  }
  if (f.phase === 'read') {
    talk(s, 'write');
    return true;
  }
  if (f.phase === 'write') {
    for (let p = 0; p < plan.n; p++) f.lines[p] ??= { text: '…', said: false };
    f.phase = 'book';
    return true;
  }
  if (f.phase === 'book') return finAct(s, { a: 'fin.next' }, now, plan);
  if (f.phase === 'chant') {
    if (!f.chant.at) f.chant.at = now;
    finishChant(s, now, plan);
    return true;
  }
  return false;
}

function finTickLine(s) {
  const f = s.fin;
  if (f.phase === 'line' && f.sub.phase === 'result') {
    f.res.line = f.sub.mistakes === 0;
    f.phase = 'line-end';
    return true;
  }
  return false;
}

/* ---------- 결과 · 책 입구 · 주사위 ---------- */

function resolvePortal(s, plan, force = false) {
  const P = s.portal;
  const count = {};
  for (const b of Object.values(P.votes)) count[b] = (count[b] || 0) + 1;
  const max = Math.max(0, ...Object.values(count));
  const top = Object.keys(count)
    .filter((b) => count[b] === max)
    .map(Number);
  P.ok = max > 0 && top.includes(P.k);
  P.count = count;
  if (P.ok) s.score.portal++;
  P.phase = 'result';
  return force || P.ok !== null;
}

function toCast(s) {
  s.stage = 'cast';
  s.cast = { ready: {} };
  s.easy = {};
}

function resultNext(s, plan, force = false) {
  const res = s.res;
  if (!force && !everyone(plan.n, res.missions)) return false;
  const done = Object.values(res.missions).filter(Boolean).length;
  if (done * 2 >= plan.n) s.score.missions++;
  s.res = null;
  s.ch = null;
  s.book = res.k + 1;
  toHub(s);
  return true;
}

function roll(s, plan, now) {
  const k = s.hub.k;
  s.hub.roll = plan.hub.dice[k];
  s.hub.kind = plan.hub.spaces[k][s.hub.roll - 1];
  s.hub.phase = 'move';
  s.hub.at = now;
}

/* ---------- 한 걸음 ---------- */

function step(s, a, now, plan) {
  const n = plan.n;
  const isHost = a.dev === s.hostDev;
  switch (a.a) {
    case 'seat': {
      const local = (Array.isArray(a.local) ? a.local : []).map(Number).filter((p) => p >= 0 && p < n);
      let changed = false;
      for (let p = 0; p < n; p++) {
        if (local.includes(p) && s.seats[p] !== a.dev) {
          s.seats[p] = a.dev;
          changed = true;
        } else if (!local.includes(p) && s.seats[p] === a.dev) {
          delete s.seats[p];
          changed = true;
        }
      }
      return changed;
    }
    case 'help': {
      const p = Number(a.p);
      if (!(p >= 0 && p < n) || s.easy[p] || s.help.some((h) => h.p === p)) return false;
      s.seq++;
      s.help.push({ id: `h${s.seq}`, p, what: String(a.what || '').slice(0, 60), at: now });
      if (s.help.length > 6) s.help.shift();
      return true;
    }
    case 'help.ok':
    case 'help.no': {
      if (!isHost) return false;
      const h = s.help.find((x) => x.id === a.id);
      if (!h) return false;
      s.help = s.help.filter((x) => x.id !== a.id);
      if (a.a === 'help.ok') s.easy[h.p] = true;
      return true;
    }
    case 'host.skip':
      return isHost ? skip(s, now, plan) : false;
    case 'tick':
      return tick(s, now, plan);
    default:
      break;
  }
  switch (s.stage) {
    case 'lobby':
      if (a.a === 'begin' && isHost && allSeated(s, n)) {
        s.t0 = now;
        talk(s, 'prologue');
        return true;
      }
      return false;
    case 'talk':
      if (a.a === 'talk.next' && s.talk && a.id === s.talk.id && Number(a.line) === s.talk.line) {
        s.talk.line++;
        if (s.talk.line >= talkLines(s.talk.id).length) afterTalk(s, now, plan);
        return true;
      }
      return false;
    case 'portal':
      if (a.a === 'portal.vote' && s.portal.phase === 'look') {
        const p = Number(a.p);
        const b = Number(a.b);
        if (!(p >= 0 && p < n) || !(b >= 0 && b < BOOK_COUNT)) return false;
        s.portal.votes[p] = b;
        if (everyone(n, s.portal.votes)) resolvePortal(s, plan);
        return true;
      }
      if (a.a === 'portal.next' && s.portal.phase === 'result') {
        toCast(s);
        return true;
      }
      return false;
    case 'cast':
      if (a.a === 'cast.ready') {
        const p = Number(a.p);
        if (!(p >= 0 && p < n) || s.cast.ready[p]) return false;
        s.cast.ready[p] = true;
        if (everyone(n, s.cast.ready)) talk(s, `in${s.book}`);
        return true;
      }
      return false;
    case 'chapter':
      return chapterAct(s, a, now, plan);
    case 'result':
      if (a.a === 'mission') {
        const p = Number(a.p);
        if (!(p >= 0 && p < n)) return false;
        s.res.missions[p] = Boolean(a.ok);
        return true;
      }
      if (a.a === 'result.next') return resultNext(s, plan);
      return false;
    case 'hub':
      if (a.a === 'roll' && s.hub.phase === 'roll') {
        roll(s, plan, now);
        return true;
      }
      return false;
    case 'event':
      return eventAct(s, a, plan);
    case 'finale':
      return finAct(s, a, now, plan);
    default:
      return false;
  }
}

function tick(s, now, plan) {
  let changed = false;
  // 오래된 도움 요청은 지운다 (2분)
  if (s.help.length && s.help.some((h) => now - h.at > 120000)) {
    s.help = s.help.filter((h) => now - h.at <= 120000);
    changed = true;
  }
  if (s.stage === 'hub' && s.hub?.phase === 'move' && now - s.hub.at >= MOVE_MS) {
    startEvent(s, plan);
    return true;
  }
  if (s.stage === 'chapter') {
    const ch = s.ch;
    if (ch.kind === 'alice') {
      if (itoTick(ch.sub, plan.ito[ch.r], now)) {
        if (itoRecord(ch.sub)) {
          if (ch.sub.mistakes === 0) ch.wins++;
          ch.roses = Math.max(0, ch.roses - ch.sub.mistakes);
        }
        changed = true;
      }
    } else if (ch.kind === 'island') {
      if (ch.phase === 'run') {
        const t = ch.r < 2 ? stormTick(ch.sub, plan, now, s.easy) : mazeTick(ch.sub, now);
        if (t) {
          shipEnded(s);
          changed = true;
        }
      }
    } else if (ch.kind === 'jack') {
      if (mirrorTick(ch, plan, now)) changed = true;
    } else if (ch.kind === 'world') {
      if (relayTick(ch, plan, now)) changed = true;
    } else if (liarTick(ch, plan, now)) changed = true;
  }
  if (s.stage === 'finale') {
    const f = s.fin;
    if (f.phase === 'storm' && stormTick(f.sub, plan, now, s.easy)) {
      if (f.sub.phase === 'end') {
        f.res.storm = f.sub.ok;
        f.phase = 'storm-end';
      }
      changed = true;
    } else if (f.phase === 'line' && itoTick(f.sub, plan.itoFinal, now)) {
      finTickLine(s);
      changed = true;
    } else if (f.phase === 'chant' && f.chant.at && now >= f.chant.at + 2600) {
      finishChant(s, now, plan);
      changed = true;
    }
  }
  return changed;
}

/* ---------- 화면 도우미 ---------- */

/** 지금 이 사람이 해야 할 일이 남았나 (대기 표시용) */
export function waitingFor(s, plan) {
  const n = plan.n;
  const all = [...Array(n).keys()];
  if (s.stage === 'portal' && s.portal.phase === 'look') return all.filter((p) => s.portal.votes[p] === undefined);
  if (s.stage === 'cast') return all.filter((p) => !s.cast.ready[p]);
  if (s.stage === 'result') return all.filter((p) => s.res.missions[p] === undefined);
  if (s.stage === 'event' && s.ev?.kind === 'balance' && !s.ev.shown) return all.filter((p) => !s.ev.picks[p]);
  if (s.stage === 'event' && s.ev?.kind === 'trap') return all.filter((p) => !s.ev.done[p]);
  if (s.stage === 'chapter' && s.ch?.kind === 'world' && s.ch.phase === 'work')
    return all.filter((p) => !s.ch.items[plan.relay.solo ? 0 : chainFor(p, s.ch.step, n)]?.[s.ch.step]);
  if (s.stage === 'chapter' && s.ch?.kind === 'pinocchio' && s.ch.phase === 'vote')
    return all.filter((p) => s.ch.votes[p] === undefined);
  if (s.stage === 'finale' && s.fin?.phase === 'write') return all.filter((p) => !s.fin.lines[p]);
  return [];
}

/** 별 합계 */
export function totalStars(s) {
  const sc = s.score;
  return (
    sc.books.reduce((a, b) => a + (b || 0), 0) + sc.portal + sc.events + sc.missions + sc.finale + (sc.sync ? 1 : 0)
  );
}
export const STARS_MAX = BOOK_COUNT * 3 + BOOK_COUNT * 3 + 3 + 1;
