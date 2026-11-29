// 미션 3 시험용 봇: 지금 상태에서 할 행동들을 돌려준다 (규칙 시험과 화면 시험이 함께 쓴다)
import { quizDeal } from '../js/game3/plan.js';
import { BLOT_STORY } from '../js/game3/story.js';
import { DIR, dirsOf } from '../js/game3/ship.js';
import { chainFor } from '../js/game3/relay.js';

/** 지금 상태에서 할 행동들 (null이면 시간만 흐르게) */
export function botActs(s, plan, { now }) {
  const n = plan.n;
  const all = [...Array(n).keys()];
  switch (s.stage) {
    case 'lobby':
      return Object.keys(s.seats).length < n ? [{ a: 'seat', local: all }] : [{ a: 'begin' }];
    case 'talk':
      return [{ a: 'talk.next', id: s.talk.id, line: s.talk.line }];
    case 'portal':
      return s.portal.phase === 'look'
        ? all.map((p) => ({ a: 'portal.vote', p, b: s.portal.k }))
        : [{ a: 'portal.next' }];
    case 'cast':
      return all.map((p) => ({ a: 'cast.ready', p }));
    case 'result':
      return [...all.map((p) => ({ a: 'mission', p, ok: p % 2 === 0 })), { a: 'result.next' }];
    case 'hub':
      return s.hub.phase === 'roll' ? [{ a: 'roll' }] : null;
    case 'event': {
      const ev = s.ev;
      if (ev.kind === 'balance')
        return ev.shown ? [{ a: 'ev.done' }] : all.map((p) => ({ a: 'ev.pick', p, side: p % 2 ? 'a' : 'b' }));
      if (ev.kind === 'quiz') {
        if (ev.done) return [{ a: 'ev.done' }];
        const deal = quizDeal(plan, ev.qi);
        const i = deal.opts.indexOf(deal.q.a);
        return [{ a: 'ev.ans', p: deal.holder[i], opt: deal.q.a }];
      }
      if (ev.kind === 'trap')
        return all.every((p) => ev.done[p]) ? [{ a: 'ev.done' }] : all.map((p) => ({ a: 'ev.trap', p, ok: true }));
      return [{ a: 'ev.done' }];
    }
    case 'chapter':
      return chapterBot(s, plan, now);
    case 'finale':
      return finaleBot(s, plan, now);
    default:
      return [];
  }
}

function itoBot(sub, round) {
  if (sub.phase === 'place') {
    const sorted = [...round.cards].sort((a, b) => a.num - b.num);
    const acts = sorted.map((c, i) => ({ a: 'ito.place', card: c.id, slot: i }));
    return [...acts, { a: 'ito.lock' }];
  }
  return null;
}

function stormBot(sub, plan) {
  const acts = [];
  for (const o of Object.values(sub.orders)) {
    if (!o) continue;
    if (o.kind === 'btn') for (let k = 0; k < o.n; k++) acts.push({ a: 'ship.ctl', p: o.to, c: o.c });
    else acts.push({ a: 'ship.ctl', p: o.to, c: o.c, v: o.target });
  }
  return acts.length ? acts : null;
}

function mazeBot(sub, plan) {
  const m = plan.ship.maze;
  const rocks = new Set(m.rocks);
  // 섬까지 가장 짧은 길의 첫 걸음
  const key = (x, y) => `${x},${y}`;
  const prev = new Map([[key(...sub.pos), null]]);
  const q = [sub.pos];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === m.goal[0] && y === m.goal[1]) break;
    for (const [d, [dx, dy]] of Object.entries(DIR)) {
      const nx = x + dx;
      const ny = y + dy;
      const k = key(nx, ny);
      if (nx < 0 || ny < 0 || nx >= m.size || ny >= m.size || rocks.has(k) || prev.has(k)) continue;
      prev.set(k, { from: key(x, y), d });
      q.push([nx, ny]);
    }
  }
  let k = key(...m.goal);
  let d = null;
  while (prev.get(k)) {
    d = prev.get(k).d;
    k = prev.get(k).from;
    if (k === key(...sub.pos)) break;
  }
  const p = [...Array(plan.n).keys()].find((i) => dirsOf(i, plan.n).includes(d));
  return [{ a: 'ship.move', p, d }];
}

function chapterBot(s, plan, now) {
  const ch = s.ch;
  const n = plan.n;
  if (ch.kind === 'alice') return ch.sub.phase === 'result' ? [{ a: 'ito.next' }] : itoBot(ch.sub, plan.ito[ch.r]);
  if (ch.kind === 'island') {
    if (ch.phase === 'brief') return [{ a: 'ship.go' }];
    if (ch.phase === 'end') return [{ a: 'ship.next' }];
    return ch.r < 2 ? stormBot(ch.sub, plan) : mazeBot(ch.sub, plan);
  }
  if (ch.kind === 'jack') {
    const turn = plan.mirror.turns[ch.t];
    if (ch.phase === 'ready') return [{ a: 'mir.go' }];
    if (ch.phase === 'run') return [{ a: ch.idx % 4 === 3 ? 'mir.pass' : 'mir.got', idx: ch.idx }];
    if (ch.phase === 'clue')
      return [...Array(n).keys()]
        .filter((p) => p !== turn.guesser)
        .map((p, i) => ({ a: 'mir.clue', p, w: ['zebra', 'zebra', 'yonder'][i] ?? 'quokka' }));
    if (ch.phase === 'guess') return [{ a: 'mir.guess', w: turn.words[ch.idx] }];
    if (ch.phase === 'answer') return [{ a: 'mir.word' }];
    if (ch.phase === 'show') return [{ a: 'mir.next' }];
    return null;
  }
  if (ch.kind === 'world') {
    const R = plan.relay;
    if (ch.phase === 'ready') return [{ a: 'rel.go' }];
    if (ch.phase === 'work') {
      const kind = R.kinds[ch.step];
      const people = R.solo ? [0] : [...Array(n).keys()];
      return people.map((p) => {
        const c = R.solo ? 0 : chainFor(p, ch.step, n);
        const tg = R.solo ? R.chains[0].tgs[ch.step] : R.chains[c].tg;
        return kind === 'draw'
          ? { a: 'rel.sub', p, s: ch.step, blob: `b${c}${ch.step}` }
          : { a: 'rel.sub', p, s: ch.step, text: tg.en };
      });
    }
    if (ch.phase === 'album')
      return ch.album.s < R.steps - 1
        ? [{ a: 'rel.flip', c: ch.album.c, s: ch.album.s }]
        : [{ a: 'rel.chain', c: ch.album.c }];
    return null;
  }
  // 라이어
  const round = plan.liar.rounds[ch.r];
  if (ch.phase === 'ready') return [{ a: 'liar.go' }];
  if (ch.phase === 'talk') return [{ a: 'liar.said', i: ch.lap * n + ch.speaker }];
  if (ch.phase === 'vote') {
    if (plan.liar.npc) return [...Array(n).keys()].map((p) => ({ a: 'liar.vote', p, t: round.liar }));
    return [...Array(n).keys()].map((p) => ({ a: 'liar.vote', p, t: p === round.spy ? (p + 1) % n : round.spy }));
  }
  if (ch.phase === 'guess') return [{ a: 'liar.guess', p: round.spy, w: 'nope' }];
  if (ch.phase === 'result') return [{ a: 'liar.next' }];
  return null;
}

function finaleBot(s, plan, now) {
  const f = s.fin;
  const n = plan.n;
  if (f.phase === 'storm') return stormBot(f.sub, plan);
  if (f.phase === 'storm-end' || f.phase === 'line-end' || f.phase === 'book') return [{ a: 'fin.next' }];
  if (f.phase === 'line') return itoBot(f.sub, plan.itoFinal);
  if (f.phase === 'fill')
    return BLOT_STORY.flatMap((para, k) => [
      { a: 'fin.fill', k, b: 0, w: para.blanks[0] },
      { a: 'fin.fill', k, b: 1, w: para.blanks[1] },
      { a: 'fin.check', k },
    ]);
  if (f.phase === 'read') return [{ a: 'fin.read', k: f.reader }];
  if (f.phase === 'write')
    return [...Array(n).keys()].map((p) => ({
      a: 'fin.line',
      p,
      text: 'The Blot is happy now because it has friends.',
    }));
  if (f.phase === 'chant') {
    if (!f.chant.at) return [{ a: 'fin.go' }];
    if (now < f.chant.at) return null;
    return [...Array(n).keys()].map((p) => ({ a: 'fin.press', p }));
  }
  return null;
}
