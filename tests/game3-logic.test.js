// 미션 3(책 속으로! 사라진 결말) 규칙 시험: 팀 코드 9글자, 판 만들기, 챕터별 규칙,
// 그리고 자동으로 플레이하는 봇이 1~4명 모두 대기실부터 엔딩까지 가는지 (방장 규칙만으로).
import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeTeam, encodeTeam, formatCode, normalizeCode } from '../js/game/logic.js';
import { buildPlan, quizDeal } from '../js/game3/plan.js';
import { initialState, makeReducer, talkLines, totalStars, waitingFor } from '../js/game3/rules.js';
import { BLOT_STORY, BOOKS } from '../js/game3/story.js';
import { buildIto, itoAct, itoStart, itoTick, mistakesOf, itoHelp, THEMES, ITO_THEMES } from '../js/game3/ito.js';
import { DIR, STATIONS, buildMaze, dirsOf, makeOrder, panelOf, pathLen } from '../js/game3/ship.js';
import { WORDS, clueOk, isRight, survivors, guessOptions } from '../js/game3/mirror.js';
import { TELEGRAMS, chainFor, workerOf, tilesFor } from '../js/game3/relay.js';
import { LIAR_WORDS } from '../js/game3/liar.js';
import { mentions, sameWord, stem } from '../js/game3/util.js';
import { rngFor } from '../js/game/logic.js';

const TEAM = (levels) => ({
  seed: 1234,
  players: levels.map((level, i) => ({ avatar: ['rabbit', 'panda', 'fox', 'tiger'][i], level })),
  mission: 3,
});

test('팀 코드: 미션 3은 9글자, 미션 1·2는 그대로 8글자', () => {
  for (const levels of [['basic'], ['im1', 'im3'], ['basic', 'im1', 'im2', 'im3']]) {
    const team = TEAM(levels);
    const code = encodeTeam(team);
    assert.equal(code.length, 9);
    const back = decodeTeam(code);
    assert.equal(back.mission, 3);
    assert.equal(back.seed, 1234);
    assert.deepEqual(
      back.players.map((p) => p.level),
      levels
    );
    assert.equal(formatCode(code).length, 10);
    assert.equal(decodeTeam(formatCode(code).toLowerCase()).mission, 3);
  }
  const m2 = encodeTeam({ ...TEAM(['im1']), mission: 2 });
  assert.equal(m2.length, 8);
  assert.equal(decodeTeam(m2).mission, 2);
  const m1 = encodeTeam({ ...TEAM(['im1']), mission: 1 });
  assert.equal(decodeTeam(m1).mission, 1);
  // 한 글자 틀리면 거절
  const code = encodeTeam(TEAM(['im1', 'im2']));
  const wrong = code.slice(0, 3) + (code[3] === 'A' ? 'B' : 'A') + code.slice(4);
  assert.throws(() => decodeTeam(wrong));
  assert.throws(() => decodeTeam(code.slice(0, 8)));
  assert.equal(normalizeCode(' ab-cd '), 'ABCD');
});

test('판 만들기: 같은 코드면 같은 판, 사람 수마다 알맞게', () => {
  for (const levels of [['im2'], ['basic', 'im3'], ['im1', 'im1', 'basic'], ['basic', 'im1', 'im2', 'im3']]) {
    const plan = buildPlan(TEAM(levels));
    assert.equal(plan.n, levels.length);
    assert.deepEqual(buildPlan(TEAM(levels)), plan);
    // 책 입구: 조각 넷이 빠짐없이 나뉜다
    for (const q of plan.portal) assert.deepEqual(q.flat().sort(), [0, 1, 2, 3]);
    // 배역: 책마다 사람마다 다르다
    for (const c of plan.cast) assert.equal(new Set(c).size, levels.length);
    // ito: 판마다 카드 3장 이상, 숫자는 서로 다르다
    for (const round of plan.ito) {
      assert.ok(round.cards.length >= 3);
      assert.equal(new Set(round.cards.map((c) => c.num)).size, round.cards.length);
    }
    // 이벤트는 한 가지가 세 번 넘게 나오지 않는다
    const landed = plan.hub.spaces.map((s, k) => s[plan.hub.dice[k] - 1]);
    for (const e of landed) assert.ok(landed.filter((x) => x === e).length <= 2);
    // 퀴즈: 정답 보기는 꼭 한 사람에게
    const deal = quizDeal(plan, 0);
    assert.equal(deal.opts.length, 4);
    assert.ok(deal.opts.includes(deal.q.a));
  }
});

test('ito: 놓기·바꾸기·확정·하나씩 뒤집기', () => {
  const [round] = buildIto({ seed: 7, levels: ['im1', 'im2'] });
  const sub = itoStart(0);
  const ids = round.cards.map((c) => c.id);
  assert.equal(itoAct(sub, { a: 'ito.lock' }, round, 0), false, '다 놓기 전에는 확정 안 됨');
  ids.forEach((id, i) => itoAct(sub, { a: 'ito.place', card: id, slot: i }, round, 0));
  // 0번 자리에 마지막 카드를 놓으면 둘이 바뀐다
  itoAct(sub, { a: 'ito.place', card: ids.at(-1), slot: 0 }, round, 0);
  assert.equal(sub.slot[ids[0]], ids.length - 1);
  assert.ok(itoAct(sub, { a: 'ito.lock' }, round, 1000));
  let t = 1000;
  while (sub.phase === 'reveal') itoTick(sub, round, (t += 500));
  assert.equal(sub.phase, 'result');
  assert.equal(sub.mistakes, mistakesOf(sub, round));
  for (const th of [...ITO_THEMES, 'brave']) {
    assert.ok(THEMES[th].bank.length >= 8);
    for (const lv of ['basic', 'im1', 'im2', 'im3']) {
      const help = itoHelp(th, 55, lv);
      assert.equal(help.hints.length, 3);
      assert.ok(!/undefined|null/.test(JSON.stringify(help)), `${th} ${lv}`);
    }
  }
});

test('보물섬: 명령 문장은 수준마다 자연스럽고, 지도에는 길이 있다', () => {
  for (const lv of ['basic', 'im1', 'im2', 'im3'])
    for (let p = 0; p < 4; p++) {
      const pn = panelOf(p, lv, 4);
      assert.equal(pn.controls.length, lv === 'basic' ? 3 : 4);
      for (const ctl of pn.controls) {
        assert.ok(typeof ctl.label === 'string' && ctl.label.length > 1, `${lv} ${ctl.id}`);
        for (let k = 0; k < 20; k++) {
          const r = rngFor(k, `${lv}${p}${ctl.id}`);
          const cur = { btn: 0, sw: k % 2 === 0, dial: 1 + (k % 5), lever: k % 3 }[ctl.kind];
          const o = makeOrder(r, ctl, lv, cur);
          assert.ok(!/undefined|null|NaN/.test(o.text.en + o.text.ko), o.text.en);
          assert.ok(o.text.en.includes(ctl.label), o.text.en);
          if (o.kind !== 'btn') assert.notEqual(o.target, cur, `${o.text.en} 은 바뀌어야 한다`);
        }
      }
    }
  assert.equal(STATIONS.length, 4);
  for (let seed = 0; seed < 60; seed++) {
    const m = buildMaze(seed, 7);
    assert.ok(pathLen(m.size, new Set(m.rocks), m.start, m.goal) < Infinity);
  }
  for (let n = 1; n <= 4; n++) {
    const dirs = [...Array(n).keys()].flatMap((p) => dirsOf(p, n));
    assert.deepEqual([...new Set(dirs)].sort(), Object.keys(DIR).sort());
  }
});

test('거울: 한 단어 힌트 규칙 · 겹치면 지우기 · 맞힘 판정', () => {
  assert.ok(clueOk('fruit', 'apple'));
  assert.equal(clueOk('apples', 'apple'), false);
  assert.equal(clueOk('red fruit', 'apple'), false);
  assert.equal(clueOk('cream', 'ice cream'), false);
  assert.deepEqual(survivors({ 1: 'Fruit', 2: 'fruits', 3: 'red' }), [3]);
  assert.ok(isRight('Ice-cream', 'ice cream'));
  assert.ok(isRight('elephants', 'elephant'));
  assert.ok(isRight('elephnt', 'elephant'));
  assert.equal(isRight('elefant', 'elephant'), false);
  assert.equal(isRight('cat', 'car'), false);
  for (const lv of Object.keys(WORDS)) {
    assert.ok(WORDS[lv].length >= 20);
    for (const w of WORDS[lv]) assert.equal(w.taboo.length, 2);
    const opts = guessOptions(3, WORDS[lv][0].w, lv);
    assert.equal(new Set(opts).size, 4);
  }
});

test('릴레이: 사슬과 사람이 단계마다 하나씩 맞물린다 · 핵심어 판정', () => {
  for (let n = 2; n <= 4; n++)
    for (let s = 0; s < n; s++) {
      const workers = [...Array(n).keys()].map((c) => workerOf(c, s, n));
      assert.equal(new Set(workers).size, n);
      for (let p = 0; p < n; p++) assert.equal(workerOf(chainFor(p, s, n), s, n), p);
    }
  for (const lv of Object.keys(TELEGRAMS)) for (const tg of TELEGRAMS[lv]) assert.equal(tg.keys.length, 3, tg.en);
  // 원문은 자기 핵심어를 모두 담는다
  for (const lv of Object.keys(TELEGRAMS))
    for (const tg of TELEGRAMS[lv])
      for (const [w, ...alts] of tg.keys) assert.ok(mentions(tg.en, w, alts), `${tg.en} / ${w}`);
  assert.ok(mentions('Two penguins eat pizza', 'penguin'));
  assert.ok(mentions('a man is riding a bicycle', 'bike', ['bicycle']));
  assert.ok(tilesFor('basic').includes('fish'));
  assert.equal(stem('cherries'), 'cherry');
  assert.ok(sameWord('dancing', 'dance') || stem('dancing') === 'danc');
});

test('라이어: 낱말에 단서 둘 · 수준 표시', () => {
  for (const cat of Object.keys(LIAR_WORDS)) {
    assert.ok(LIAR_WORDS[cat].filter((x) => x.lv === 0).length >= 1, cat);
    for (const x of LIAR_WORDS[cat]) assert.ok(x.c1 && x.c2 && x.e, x.w);
  }
});

/* ---------- 봇: 규칙만으로 끝까지 ---------- */

import { botActs } from './game3-bot.js';
const H = 'host-dev';

function playAll(levels, { seed = 99 } = {}) {
  const team = {
    seed,
    players: levels.map((level, i) => ({ avatar: ['rabbit', 'panda', 'fox', 'tiger'][i], level })),
    mission: 3,
  };
  const code = encodeTeam(team);
  const plan = buildPlan(code);
  const reduce = makeReducer(plan);
  let s = initialState({ code, hostDev: H });
  let now = 1_000_000;
  const seen = new Set();
  for (let i = 0; i < 20000 && s.stage !== 'end'; i++) {
    seen.add(`${s.stage}:${s.ch?.kind ?? s.ev?.kind ?? s.fin?.phase ?? ''}`);
    const acts = botActs(s, plan, { now });
    let moved = false;
    for (const a of acts || []) {
      const next = reduce(s, { ...a, dev: H }, now);
      if (next) {
        s = next;
        moved = true;
      }
      now += 40;
    }
    // 시간이 흐르게
    now += moved ? 60 : 700;
    const t = reduce(s, { a: 'tick', dev: H }, now);
    if (t) s = t;
    assert.ok(Array.isArray(waitingFor(s, plan)));
  }
  return { s, plan, seen };
}

for (const levels of [['im2'], ['basic', 'im3'], ['im1', 'basic', 'im2'], ['basic', 'im1', 'im2', 'im3']]) {
  test(`봇이 끝까지 플레이: ${levels.length}명 (${levels.join(', ')})`, () => {
    const { s, seen } = playAll(levels);
    assert.equal(
      s.stage,
      'end',
      `멈춘 곳: ${s.stage} ${JSON.stringify(s.ch ?? s.fin ?? s.ev ?? s.hub)?.slice(0, 300)}`
    );
    assert.equal(s.score.books.length, BOOKS.length);
    for (const b of s.score.books) assert.ok(b >= 1 && b <= 3);
    assert.ok(s.score.finale >= 1);
    assert.equal(s.score.portal, BOOKS.length, '봇은 책을 늘 맞힌다');
    assert.ok(totalStars(s) > 10);
    assert.ok(s.said > 20);
    assert.ok(seen.has('event:quiz') || seen.has('event:balance') || seen.has('event:trap') || seen.has('event:gift'));
    for (const k of ['alice', 'island', 'jack', 'world', 'pinocchio']) assert.ok(seen.has(`chapter:${k}`), k);
  });
}

test('방장만 넘기기: 다른 폰이 꺼져도 host.skip으로 끝까지 간다', () => {
  const levels = ['im1', 'im2', 'basic', 'im3'];
  const code = encodeTeam({
    seed: 5,
    players: levels.map((level, i) => ({ avatar: ['rabbit', 'panda', 'fox', 'tiger'][i], level })),
    mission: 3,
  });
  const plan = buildPlan(code);
  const reduce = makeReducer(plan);
  let s = initialState({ code, hostDev: H });
  let now = 5000;
  // 다른 폰의 행동은 무시된다(손님은 넘기기 못 함)
  assert.equal(reduce(s, { a: 'host.skip', dev: 'guest' }, now), null);
  for (let i = 0; i < 3000 && s.stage !== 'end'; i++) {
    const next = reduce(s, { a: 'host.skip', dev: H }, (now += 100));
    if (next) s = next;
    const t = reduce(s, { a: 'tick', dev: H }, (now += 300));
    if (t) s = t;
  }
  assert.equal(s.stage, 'end');
});

test('도움 요청 → 방장 수락 → 쉬운 모드, 책이 바뀌면 풀린다', () => {
  const code = encodeTeam({
    seed: 8,
    players: [
      { avatar: 'rabbit', level: 'basic' },
      { avatar: 'fox', level: 'im3' },
    ],
    mission: 3,
  });
  const plan = buildPlan(code);
  const reduce = makeReducer(plan);
  let s = initialState({ code, hostDev: H });
  s = reduce(s, { a: 'help', p: 0, what: 'easier', dev: 'g' }, 1);
  assert.equal(s.help.length, 1);
  assert.equal(reduce(s, { a: 'help.ok', id: s.help[0].id, dev: 'g' }, 2), null, '손님은 수락 못 함');
  s = reduce(s, { a: 'help.ok', id: s.help[0].id, dev: H }, 3);
  assert.equal(s.easy[0], true);
  assert.equal(s.help.length, 0);
});

test('대사 목록: 모든 장면에 한국어·영어', () => {
  for (const id of ['prologue', 'fin-in', 'twist', 'write', 'ending', 'in0', 'out0', 'in4', 'out4']) {
    const lines = talkLines(id);
    assert.ok(lines.length >= 1, id);
    for (const l of lines) for (const tier of ['easy', 'hard']) assert.ok(l[tier].en && l[tier].ko, `${id} ${tier}`);
  }
});
