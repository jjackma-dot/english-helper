// 오로라 특급(미션 2) 순수 로직: 사건(범인·붉은 청어·회의마다 풀려나는 사람), 증거 카드, 칸의 단서→잠금 짝,
// 방장 비밀번호, 기다려야 열리는 힌트, 수준별 말하기 규칙, 미니게임 고르기, 역할
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, levelRank, pairOwners, rngFor, sameAnswer } from '../js/game/logic.js';
import {
  HINT_WAIT,
  LOOKS,
  MEETING_CARDS,
  MICRO_KINDS,
  SPEAK_RULES,
  SUSPECT_IDS,
  TRAITS,
  assignRoles2,
  caseOf,
  clearableBy,
  hintState,
  hostPin,
  microFor,
  voiceTimer,
} from '../js/game2/case.js';
import { SUSPECTS2, answer2, cardContent, counters, defense2, ending2, timeline2 } from '../js/game2/story.js';
import { CAR_PAIRS } from '../js/game2/puzzles.js';
import { buildGame2, knownLetters2, objectRole2 } from '../js/game2/plan.js';

const team = (levels, seed = 7) => ({
  seed,
  players: levels.map((level, i) => ({ avatar: ['boar', 'monkey', 'honey', 'panda'][i], level })),
});

test('용의자 여섯 명은 겉모습(키·부츠·장갑)이 모두 다르고, 이야기 글이 다 있다', () => {
  const codes = SUSPECT_IDS.map((id) => TRAITS.map((t) => (LOOKS[id][t] ? 1 : 0)).join(''));
  assert.equal(new Set(codes).size, 6);
  assert.ok(!codes.includes('000') && !codes.includes('111'));
  for (const s of SUSPECTS2) {
    assert.ok(LOOKS[s.id], s.id);
    for (const k of [
      'claim',
      'claimEasy',
      'broken',
      'secret',
      'hint',
      'proof',
      'trace',
      'motive',
      'hideout',
      'alibi',
      'saw',
    ])
      assert.ok(s[k]?.en && s[k]?.ko, `${s.id}.${k}`);
    assert.equal(s.why.length, 2);
  }
});

test('사건: 회의 1에서 셋, 회의 2에서 하나가 풀려나 범인과 붉은 청어만 남는다 (모든 시드)', () => {
  const culprits = new Set();
  for (let seed = 0; seed < 4096; seed++) {
    const k = caseOf(seed);
    culprits.add(k.culprit);
    assert.notEqual(k.culprit, k.herring);
    const diff = TRAITS.filter((t) => LOOKS[k.culprit][t] !== LOOKS[k.herring][t]);
    assert.deepEqual(diff, [k.order[2]], '붉은 청어는 마지막 특징 하나만 다르다');
    assert.equal(new Set(k.order).size, 3);
    assert.equal(k.cleared[0].length, 3, `seed ${seed}`);
    assert.equal(k.cleared[1].length, 1, `seed ${seed}`);
    const left = SUSPECT_IDS.filter((id) => !k.cleared[0].includes(id) && !k.cleared[1].includes(id));
    assert.deepEqual(left.sort(), [k.culprit, k.herring].sort());
    // 회의마다 풀려나는 사람은 그 회의까지 밝혀진 특징이 범인과 다르다
    for (const id of k.cleared[0]) assert.notEqual(LOOKS[id][k.order[0]], LOOKS[k.culprit][k.order[0]]);
    for (const id of k.cleared[1]) assert.notEqual(LOOKS[id][k.order[1]], LOOKS[k.culprit][k.order[1]]);
    assert.deepEqual(clearableBy(k, 2).sort(), SUSPECT_IDS.filter((id) => id !== k.culprit).sort());
  }
  assert.equal(culprits.size, 6, '누구든 범인이 될 수 있다');
});

test('증거 카드: 모든 수준에 글·핵심 낱말·듣기 문제(4지선다, 정답 포함)가 있다', () => {
  for (const seed of [1, 33, 100, 777, 2024]) {
    MEETING_CARDS.forEach((kinds, m) =>
      kinds.forEach((kind) => {
        for (const lv of LEVELS) {
          const c = cardContent(seed, m, kind, lv);
          assert.ok(c.text.en && c.text.ko, `${kind} ${lv}`);
          assert.ok(c.keywords.length >= 2, kind);
          assert.equal(c.catch.options.length, 4, kind);
          assert.equal(new Set(c.catch.options).size, 4, `${kind} 보기가 겹치지 않는다`);
          assert.ok(c.catch.options.includes(c.catch.answer), kind);
        }
      })
    );
  }
  // 특징 카드는 범인의 값을 말한다
  const k = caseOf(33);
  const card = cardContent(33, 0, 'trait', 'basic');
  assert.equal(card.trait, k.order[0]);
});

test('마지막 반박: 맞는 증거 둘(붉은 청어의 진짜 행동 · 다른 겉모습)과 틀린 것 하나', () => {
  for (let seed = 0; seed < 300; seed++) {
    const { culprit, herring } = caseOf(seed);
    const list = counters(culprit, herring);
    assert.deepEqual(
      list.map((x) => x.ok),
      [true, true, false]
    );
    assert.ok(defense2(culprit, herring).hard.en.includes(SUSPECTS2.find((s) => s.id === herring).short));
    assert.ok(ending2(culprit).length >= 3);
    assert.ok(timeline2(culprit, herring).some((x) => x.herring));
    assert.equal(answer2(herring, 'truth', { culprit, herring }), SUSPECTS2.find((s) => s.id === herring).secret);
  }
});

/** 잠금 장치에 정답을 넣은 것 (장치마다 입력 모양) */
const solve = (lock) => (lock.widget === 'keypad' ? lock.expected.split('') : lock.expected);

test('칸의 단서→잠금 짝: 모든 수준 조합에서 정답이 맞고, 힌트 3개 중 마지막은 답을 알려 준다', () => {
  for (let seed = 0; seed < 300; seed++)
    CAR_PAIRS.forEach((defs, r) =>
      defs.forEach((def, p) => {
        const token = def.token(rngFor(seed, `t${r}${p}`));
        for (const cl of LEVELS)
          for (const ll of LEVELS) {
            const lock = def.lockView(token, ll);
            const where = `${def.id} seed ${seed} ${cl}/${ll}`;
            assert.ok(sameAnswer(lock.widget, solve(lock), lock.expected), where);
            const hints = def.hints(token, cl, ll, lock.expected);
            assert.equal(hints.length, 3, where);
            assert.ok(
              hints.every((x) => x.en && x.ko),
              where
            );
            assert.ok(def.clueView(token, cl).text.en, where);
            if (lock.widget === 'keypad') assert.ok(hints[2].en.includes(lock.expected), where);
            if (lock.widget === 'safe') assert.ok(hints[2].en.includes(lock.expected.split('').join('-')), where);
            if (lock.widget === 'word') assert.ok(hints[2].en.includes(lock.expected), where);
          }
      })
    );
});

test('곧장 가는 길은 레이저에 막혀 있다 (지도 없이 찍어서 못 간다)', () => {
  const lasers = CAR_PAIRS[2].find((d) => d.id === 'lasers');
  for (let seed = 0; seed < 300; seed++) {
    const { maze, path } = lasers.token(rngFor(seed, 'lz'));
    const direct = Math.abs(maze.goal[0] - maze.start[0]) + Math.abs(maze.goal[1] - maze.start[1]);
    assert.ok(path.length > direct && path.length <= 10);
  }
});

test('한 판 만들기: 같은 코드면 같은 판, 카드는 사람마다 돌아가며, 모든 사람이 칸마다 임무가 있다', () => {
  for (const levels of [['im2'], ['basic', 'im3'], ['im1', 'im2', 'im3'], ['im3', 'im3', 'im2', 'basic']]) {
    const g = buildGame2(team(levels, 99));
    const g2 = buildGame2(team(levels, 99));
    assert.deepEqual(
      g.cars.map((c) => c.word),
      g2.cars.map((c) => c.word)
    );
    assert.equal(g.cars.length, 3);
    for (const car of g.cars) {
      assert.match(car.word, /^[A-Z]{4}$/);
      for (let i = 0; i < levels.length; i++) assert.ok(car.pairs.some((x) => x.lockOwner === i));
      for (const x of car.pairs) {
        assert.equal(x.clueLv, levels[x.clueOwner]);
        assert.equal(x.lockLv, levels[x.lockOwner]);
        assert.ok(x.ask.en && x.tell.en);
        assert.equal(objectRole2(g, car.index, x.def.lock.obj).pair, x);
      }
    }
    for (const cards of g.meetings) {
      assert.equal(cards.length, 4);
      for (const c of cards) {
        assert.ok(c.owner < levels.length);
        assert.equal(c.lv, levels[c.owner]);
      }
      if (levels.length === 4) assert.equal(new Set(cards.map((c) => c.owner)).size, 4, '4명이면 한 장씩');
    }
    // 핵심(특징) 카드는 회의마다 다른 사람에게
    if (levels.length >= 3)
      assert.equal(new Set(g.meetings.map((cards) => cards.find((c) => c.kind === 'trait').owner)).size, 3);
  }
  const g = buildGame2(team(['im1', 'im3'], 5));
  assert.deepEqual(knownLetters2(g, 0, [0, 2]), [g.cars[0].word[0], '', g.cars[0].word[2], '']);
  assert.deepEqual(pairOwners(0, 0, 2), { lock: g.cars[0].pairs[0].lockOwner, clue: g.cars[0].pairs[0].clueOwner });
});

test('방장 비밀번호: 4자리, 같은 시드면 같고 시드마다 다르다', () => {
  const pins = new Set();
  for (let seed = 0; seed < 200; seed++) {
    const pin = hostPin(seed);
    assert.match(pin, /^[1-9]\d{3}$/);
    assert.equal(pin, hostPin(seed));
    pins.add(pin);
  }
  assert.ok(pins.size > 150);
});

test('힌트는 기다려야 열린다: 처음 10초, 다음 20초, 마지막 30초', () => {
  assert.deepEqual(HINT_WAIT, [10, 20, 30]);
  const t0 = 1_000_000;
  assert.deepEqual(hintState({ start: t0 }, t0), { open: 0, next: 0, wait: 10 });
  assert.equal(hintState({ start: t0 }, t0 + 9_100).wait, 1);
  assert.equal(hintState({ start: t0 }, t0 + 10_000).wait, 0);
  // 1번을 본 뒤 2번까지 20초
  assert.deepEqual(hintState({ start: t0, seen: [t0 + 12_000] }, t0 + 12_000), { open: 1, next: 1, wait: 20 });
  assert.equal(hintState({ start: t0, seen: [t0 + 12_000] }, t0 + 32_000).wait, 0);
  assert.equal(hintState({ start: t0, seen: [t0 + 12_000, t0 + 40_000] }, t0 + 45_000).wait, 25);
  assert.deepEqual(hintState({ start: t0, seen: [1, 2, 3] }, t0), { open: 3, next: null, wait: 0 });
  // 처음 여는 순간이 기록에 없으면 지금부터 센다
  assert.equal(hintState(undefined, t0).wait, 10);
});

test('말하기 규칙: 수준이 높을수록 오래, 핵심 낱말도 더 많이 (IM3은 이유까지)', () => {
  const mins = LEVELS.map((lv) => SPEAK_RULES[lv].minSec);
  assert.deepEqual(
    mins,
    [...mins].sort((a, b) => a - b)
  );
  assert.equal(SPEAK_RULES.basic.keywords, 1);
  assert.equal(SPEAK_RULES.im3.keywords, 3);
  assert.ok(SPEAK_RULES.im3.reason);
  // 말한 시간: 목소리 조각 + 짧게 쉰 틈 (1.2초 이하), 길게 쉰 틈은 빼고
  const t = voiceTimer();
  t.push(0.2, 0.1); // 말 시작
  t.push(0.2, 0.2);
  t.push(0.01, 0.6); // 잠깐 쉼
  t.push(0.3, 1.0); // 0.8초 쉬고 다시 → 쉰 틈도 넣는다
  assert.ok(Math.abs(t.seconds - 1.0) < 1e-9, String(t.seconds));
  t.push(0.01, 3.0);
  t.push(0.3, 4.0); // 3초 쉬고 다시 → 쉰 틈은 빼고 이 조각(1초)만
  assert.ok(Math.abs(t.seconds - 2.0) < 1e-9, String(t.seconds));
  assert.equal(voiceTimer().push(0.01, 5), 0, '조용하면 0');
});

test('미니게임 고르기: 늘 목록 안에서, 같은 열쇠면 같은 종류, 직전 종류는 피할 수 있다', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const k = microFor(42, `c${i}`);
    assert.ok(MICRO_KINDS.includes(k));
    assert.equal(k, microFor(42, `c${i}`));
    assert.notEqual(microFor(42, `c${i}`, k), k);
    seen.add(k);
  }
  assert.equal(seen.size, MICRO_KINDS.length, '모든 종류가 나온다');
});

test('역할: 가장 높은 수준(같으면 먼저 고른 사람)이 수석 탐정', () => {
  assert.equal(assignRoles2(['basic', 'im3', 'im2', 'im3']).lead, 1);
  assert.equal(assignRoles2(['im1']).lead, 0);
  const r = assignRoles2(['im3', 'im3', 'im1', 'basic']);
  assert.equal(r.roles[0], 'lead');
  assert.equal(new Set(r.roles).size, 4);
  for (const lv of LEVELS) assert.ok(levelRank(lv) >= 0);
});

test('핵심 낱말 세기: AI가 들은 낱말·글로 쓴 문장 (대소문자·복수형·띄어쓰기 무시)', async () => {
  const { countHeard } = await import('../js/game2/ai.js');
  const { typedKeywords } = await import('../js/game2/speak.js');
  assert.equal(countHeard(['Boots', 'door'], ['boots', 'prints', 'door']), 2);
  assert.equal(countHeard(['one minute', '10:10'], ['10:10', 'one minute', 'lights']), 2);
  assert.equal(countHeard([], ['tall']), 0);
  assert.equal(typedKeywords('The thief wore BOOTS by the back door.', ['boots', 'prints', 'door']), 2);
  assert.equal(typedKeywords('I found boot prints', ['boots', 'prints']), 2, '단수형도 센다');
  assert.equal(typedKeywords('Lights off at 10:10 for one minute', ['10:10', 'one minute', 'lights']), 3);
  assert.equal(typedKeywords('hello', ['tall']), 0);
});
