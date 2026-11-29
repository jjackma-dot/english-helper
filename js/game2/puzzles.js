// 오로라 특급 (미션 2) 칸마다 "단서 → 잠금" 짝 4개 (순수 함수, 단위 테스트 대상).
// 원칙: 단서 화면에는 사실(숫자·색·규칙)이 모두 있고, 단서 글의 어려움은 단서를 가진 사람의 수준을 따른다.
// 잠금은 잠금을 푸는 사람의 수준에 맞는 규칙으로 답을 요구한다. 힌트는 3단계: 1 어디를 볼지 → 2 푸는 방법 → 3 답 그대로.

import { mazePath, pick, randInt, shuffle } from '../game/logic.js';
import { COLORS, SHAPES, josa } from '../game/puzzles.js';

const T = (en, ko = null) => ({ en, ko });
/** 말하기 틀 (빈칸을 채워 말한다: 단서를 스스로 풀어야 하는 수준에 답을 주지 않으려고) */
const F = (en, ko) => ({ en, ko, frame: true });
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const NUMKO = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구', '십'];
const spell = (code) =>
  String(code)
    .split('')
    .map((d) => NUM[+d])
    .join(', ');
const spellKo = (code) =>
  String(code)
    .split('')
    .map((d) => NUMKO[+d])
    .join(', ');
const c = (k) => COLORS[k].en;
const ck = (k) => COLORS[k].ko;
const dash = (code) => String(code).split('').join('-');

/* =================== 1. 화물칸 =================== */

/** 짐표 3장 → 낡은 트렁크 (금고 다이얼) */
const tags = {
  id: 'tags',
  clue: { obj: 'tags', en: 'Luggage tags', ko: '짐표', icon: '🏷️' },
  lock: { obj: 'trunk', en: 'Old trunk', ko: '낡은 트렁크', icon: '🧳' },
  token: (r) => {
    // 세 자리 숫자 3개. 정답 짐표만 숫자 합이 10 (IM3 규칙), 별 스티커도 정답 짐표에 (IM1 규칙)
    const colors = shuffle(r, ['red', 'blue', 'green']);
    const target = randInt(r, 0, 2);
    const codes = [];
    for (let i = 0; i < 3; i++) {
      for (;;) {
        const d = [randInt(r, 1, 9), randInt(r, 0, 9), randInt(r, 1, 9)];
        const sum = d[0] + d[1] + d[2];
        if (i === target ? sum !== 10 : sum === 10) continue;
        const code = d.join('');
        if (codes.includes(code) || code === [...code].reverse().join('')) continue;
        codes.push(code);
        break;
      }
    }
    return { colors, codes, target };
  },
  clueView({ colors, codes, target }, lv) {
    const art = { type: 'tags', tags: colors.map((col, i) => ({ color: col, code: codes[i], star: i === target })) };
    const list = colors.map((col, i) => `${c(col)}: ${dash(codes[i])}`).join(' · ');
    const listKo = colors.map((col, i) => `${ck(col)}: ${dash(codes[i])}`).join(' · ');
    if (lv === 'basic') return { art, text: T(`Three tags. ${list}.`, `짐표 세 장. ${listKo}.`) };
    if (lv === 'im1')
      return {
        art,
        text: T(
          `Three luggage tags: ${list}. One tag has a gold star sticker.`,
          `짐표 세 장: ${listKo}. 한 장에는 금색 별 스티커가 붙어 있어요.`
        ),
      };
    return {
      art,
      text: T(
        `Three luggage tags hang from the trunks — ${list}. One of them has a little gold star sticker on the corner.`,
        `트렁크에 짐표 세 장이 달려 있어요. ${listKo}. 그중 한 장 모서리에 작은 금색 별 스티커가 있어요.`
      ),
    };
  },
  lockView({ colors, codes, target }, lv) {
    const col = colors[target];
    const code = codes[target];
    if (lv === 'basic')
      return {
        widget: 'safe',
        len: 3,
        expected: code,
        text: T(
          `Open the trunk! Use the numbers on the ${c(col)} tag.`,
          `트렁크를 열어요! ${ck(col)} 짐표의 숫자를 써요.`
        ),
      };
    if (lv === 'im1')
      return {
        widget: 'safe',
        len: 3,
        expected: code,
        text: T('The trunk code is on the tag with the gold star.', '트렁크 비밀번호는 금색 별이 붙은 짐표에 있어요.'),
      };
    if (lv === 'im2')
      return {
        widget: 'safe',
        len: 3,
        expected: [...code].reverse().join(''),
        text: T(
          `A label on the lock says: "Use the ${c(col)} tag, but read its numbers backwards."`,
          `자물쇠 라벨: "${ck(col)} 짐표를 쓰되, 숫자를 거꾸로 읽어요."`
        ),
      };
    return {
      widget: 'safe',
      len: 3,
      expected: code,
      text: T(
        'Scratched into the lock: "My code is the tag whose three digits add up to exactly ten."',
        '자물쇠에 새겨진 글: "내 비밀번호는 세 숫자를 더하면 딱 10이 되는 짐표다."'
      ),
    };
  },
  ask: ({ colors, target }, lv) =>
    ({
      basic: T(`What numbers are on the ${c(colors[target])} tag?`, `${ck(colors[target])} 짐표의 숫자가 뭐야?`),
      im1: T('Which tag has a gold star? What are its numbers?', '어느 짐표에 금색 별이 있어? 숫자가 뭐야?'),
      im2: T(
        `Can you read me the numbers on the ${c(colors[target])} tag?`,
        `${ck(colors[target])} 짐표의 숫자를 읽어 줄래?`
      ),
      im3: T('Could you read me all three tags, one by one?', '짐표 세 장을 하나씩 모두 읽어 줄래?'),
    })[lv],
  tell: ({ colors, codes }, lv) =>
    lv === 'basic'
      ? T(`${c(colors[0])}: ${spell(codes[0])}.`, `${ck(colors[0])}: ${spellKo(codes[0])}.`)
      : T(
          `The ${c(colors[0])} tag says ${spell(codes[0])}. The ${c(colors[1])} tag says ${spell(codes[1])}.`,
          `${ck(colors[0])} 짐표는 ${spellKo(codes[0])}, ${ck(colors[1])} 짐표는 ${spellKo(codes[1])}이에요.`
        ),
  hints({ colors, codes, target }, clueLv, lockLv, expected) {
    return [
      T(
        'The numbers are on the luggage tags. Ask the person who has the tags to read them to you.',
        '숫자는 짐표에 있어요. 짐표를 가진 사람에게 읽어 달라고 하세요.'
      ),
      {
        basic: T(`Only the ${c(colors[target])} tag matters.`, `${ck(colors[target])} 짐표만 보면 돼요.`),
        im1: T(
          'Find the tag with the gold star sticker. Use its three numbers in order.',
          '금색 별 스티커가 붙은 짐표를 찾아 그 숫자 세 개를 순서대로 써요.'
        ),
        im2: T(
          `Take the ${c(colors[target])} tag and read it from the last number to the first.`,
          `${ck(colors[target])} 짐표를 마지막 숫자부터 거꾸로 읽어요.`
        ),
        im3: T(
          'Add the three digits of each tag. Only one tag makes exactly 10.',
          '짐표마다 세 숫자를 더해 보세요. 딱 10이 되는 짐표는 하나뿐이에요.'
        ),
      }[lockLv],
      T(`Turn the dial to ${dash(expected)}.`, `다이얼을 ${dash(expected)}에 맞추세요.`),
    ];
  },
  done: T(
    'The trunk opens! Inside there is a flashlight and a key ring.',
    '트렁크가 열렸어요! 안에 손전등과 열쇠고리가 있어요.'
  ),
};

/** 화물 목록 → 화물 승강기 (상자를 아래에서 위로 쌓기: 색 4개 순서) */
const manifest = {
  id: 'manifest',
  clue: { obj: 'manifest', en: 'Cargo list', ko: '화물 목록', icon: '📋' },
  lock: { obj: 'lift', en: 'Cargo lift', ko: '화물 승강기', icon: '🏗️' },
  token: (r) => ({ order: shuffle(r, ['red', 'blue', 'yellow', 'green']) }),
  clueView({ order: [a, b, d, e] }, lv) {
    const art = { type: 'crates', order: lv === 'basic' ? [a, b, d, e] : null };
    if (lv === 'basic')
      return {
        art,
        text: T(
          `From the bottom to the top: ${c(a)}, ${c(b)}, ${c(d)}, ${c(e)}.`,
          `아래에서 위로: ${ck(a)}, ${ck(b)}, ${ck(d)}, ${ck(e)}.`
        ),
      };
    if (lv === 'im1')
      return {
        art,
        text: T(
          `The ${c(a)} crate goes at the bottom. The ${c(e)} crate goes on top. The ${c(b)} crate is on the ${c(a)} one. The ${c(d)} crate is under the ${c(e)} one.`,
          `${ck(a)} 상자는 맨 아래. ${ck(e)} 상자는 맨 위. ${ck(b)} 상자는 ${ck(a)} 위. ${ck(d)} 상자는 ${ck(e)} 아래.`
        ),
      };
    if (lv === 'im2')
      return {
        art,
        text: T(
          `Heavy crates go at the bottom. The ${c(a)} crate is the heaviest. The ${c(b)} crate is lighter than the ${c(a)} one but heavier than the ${c(d)} one. The ${c(e)} crate is the lightest.`,
          `무거운 상자가 아래로 가요. ${ck(a)} 상자가 가장 무거워요. ${ck(b)} 상자는 ${ck(a)}보다 가볍고 ${ck(d)}보다 무거워요. ${ck(e)} 상자가 가장 가벼워요.`
        ),
      };
    return {
      art,
      text: T(
        `Cargo rules: the ${c(e)} crate must be on top. The ${c(a)} crate goes directly under the ${c(b)} crate. The ${c(d)} crate must never be at the bottom.`,
        `화물 규칙: ${ck(e)} 상자는 맨 위. ${ck(a)} 상자는 ${ck(b)} 상자 바로 아래. ${ck(d)} 상자는 절대 맨 아래에 두면 안 됨.`
      ),
    };
  },
  lockView({ order }, lv) {
    return {
      widget: 'colors',
      len: 4,
      palette: ['red', 'blue', 'yellow', 'green'],
      expected: order,
      text:
        lv === 'basic'
          ? T(
              'Stack the crates! Tap the colors from the bottom to the top.',
              '상자를 쌓아요! 아래에서 위 순서로 색을 누르세요.'
            )
          : T(
              'The lift only moves when the crates are stacked in the right order. Load them from the bottom to the top.',
              '상자를 맞는 순서로 쌓아야 승강기가 움직여요. 아래에서 위 순서로 실으세요.'
            ),
    };
  },
  ask: (t, lv) =>
    lv === 'basic' || lv === 'im1'
      ? T('What color goes at the bottom?', '맨 아래는 무슨 색이야?')
      : T('What does the cargo list say about the order?', '화물 목록에 순서가 어떻게 적혀 있어?'),
  tell: ({ order: [a, b, d, e] }, lv) =>
    lv === 'basic'
      ? T(`${c(a)}, ${c(b)}, ${c(d)}, ${c(e)}.`, `${ck(a)}, ${ck(b)}, ${ck(d)}, ${ck(e)}.`)
      : lv === 'im1'
        ? T(
            `The ${c(a)} crate is at the bottom and the ${c(e)} one is on top.`,
            `${ck(a)} 상자가 맨 아래, ${ck(e)} 상자가 맨 위예요.`
          )
        : F(
            'The ___ crate goes at the bottom, then ___, then ___. The ___ crate is on top.',
            '___ 상자가 맨 아래, 그다음 ___, ___. 맨 위는 ___ 상자예요.'
          ),
  hints({ order: [a, b, d, e] }, clueLv) {
    return [
      T(
        'The order is on the cargo list. Ask the person who has it.',
        '순서는 화물 목록에 있어요. 목록을 가진 사람에게 물어보세요.'
      ),
      clueLv === 'im3'
        ? T(
            'Put the top crate first. Then the two crates that sit together. The last crate cannot be at the bottom.',
            '맨 위 상자를 먼저 정해요. 그다음 붙어 있는 두 상자, 남은 상자는 맨 아래가 아니에요.'
          )
        : clueLv === 'im2'
          ? T('Heaviest at the bottom, lightest on top.', '가장 무거운 것이 맨 아래, 가장 가벼운 것이 맨 위예요.')
          : T('Start at the bottom and go up.', '맨 아래부터 위로 차례대로 눌러요.'),
      T(`Tap: ${c(a)}, ${c(b)}, ${c(d)}, ${c(e)}.`, `${ck(a)}, ${ck(b)}, ${ck(d)}, ${ck(e)} 순서로 누르세요.`),
    ];
  },
  done: T(
    'The lift rises with a clank. Now you can reach the high shelf!',
    '승강기가 덜컹 올라가요. 이제 높은 선반에 손이 닿아요!'
  ),
};

/** 배선도 → 퓨즈판 (스위치 4개) */
const wiring = {
  id: 'wiring',
  clue: { obj: 'diagram', en: 'Wiring diagram', ko: '배선도', icon: '📐' },
  lock: { obj: 'panel', en: 'Fuse panel', ko: '퓨즈판', icon: '🔌' },
  token: (r) => {
    for (;;) {
      const p = [0, 1, 2, 3].map(() => (r() < 0.5 ? 'up' : 'down'));
      if (!p.every((x) => x === p[0])) return { pattern: p };
    }
  },
  clueView({ pattern }, lv) {
    const art = { type: 'wiring2', pattern: lv === 'basic' || lv === 'im1' ? pattern : null };
    const words = pattern.join(', ');
    if (lv === 'basic')
      return { art, text: T(`${words}.`, pattern.map((x) => (x === 'up' ? '위' : '아래')).join(', ') + '.') };
    if (lv === 'im1')
      return {
        art,
        text: T(
          pattern.map((x, i) => `Switch ${i + 1}: ${x}.`).join(' '),
          pattern.map((x, i) => `${i + 1}번: ${x === 'up' ? '위' : '아래'}.`).join(' ')
        ),
      };
    const ups = pattern.map((x, i) => (x === 'up' ? i + 1 : null)).filter(Boolean);
    if (lv === 'im2')
      return {
        art,
        text: T(
          `Only switch${ups.length > 1 ? 'es' : ''} ${ups.join(' and ')} ${ups.length > 1 ? 'are' : 'is'} up. All the others are down.`,
          `${ups.join('번과 ')}번 스위치만 위로. 나머지는 모두 아래로.`
        ),
      };
    const rel = (i) => (pattern[i] === pattern[i - 1] ? 'the same as' : 'the opposite of');
    const relKo = (i) => (pattern[i] === pattern[i - 1] ? '같게' : '반대로');
    return {
      art,
      text: T(
        `Switch 1 is ${pattern[0]}. Switch 2 is ${rel(1)} switch 1. Switch 3 is ${rel(2)} switch 2. Switch 4 is ${rel(3)} switch 3.`,
        `1번은 ${pattern[0] === 'up' ? '위' : '아래'}. 2번은 1번과 ${relKo(1)}. 3번은 2번과 ${relKo(2)}. 4번은 3번과 ${relKo(3)}.`
      ),
    };
  },
  lockView({ pattern }, lv) {
    if (lv === 'im3')
      return {
        widget: 'switches',
        n: 4,
        expected: pattern.map((x) => (x === 'up' ? 'down' : 'up')),
        text: T(
          'Careful: this fuse panel was installed upside down. When the diagram says UP, push the switch DOWN — and the other way around.',
          '조심! 이 퓨즈판은 거꾸로 달려 있어요. 배선도에 위라고 하면 스위치를 아래로, 아래라고 하면 위로.'
        ),
      };
    return {
      widget: 'switches',
      n: 4,
      expected: pattern,
      text:
        lv === 'basic'
          ? T('Set the four switches. Up or down?', '스위치 네 개를 맞춰요. 위? 아래?')
          : T('Set the four switches exactly like the wiring diagram.', '배선도와 똑같이 스위치 네 개를 맞추세요.'),
    };
  },
  ask: (t, lv) =>
    lv === 'basic'
      ? T('Up or down?', '위야, 아래야?')
      : T('Which switches are up and which are down?', '어느 스위치가 위고 어느 게 아래야?'),
  tell: ({ pattern }, lv) =>
    lv === 'basic'
      ? T(`${pattern.join(', ')}.`, pattern.map((x) => (x === 'up' ? '위' : '아래')).join(', '))
      : lv === 'im3'
        ? F(
            'Switch one is ___, switch two is ___, switch three is ___, and switch four is ___.',
            '1번은 ___, 2번은 ___, 3번은 ___, 4번은 ___.'
          )
        : T(
            `Switch one is ${pattern[0]}, switch two is ${pattern[1]}...`,
            `1번은 ${pattern[0] === 'up' ? '위' : '아래'}, 2번은 ${pattern[1] === 'up' ? '위' : '아래'}…`
          ),
  hints({ pattern }, clueLv, lockLv, expected) {
    return [
      T(
        'The wiring diagram shows each switch. Ask the person who has it.',
        '배선도에 스위치마다 위·아래가 있어요. 배선도를 가진 사람에게 물어보세요.'
      ),
      lockLv === 'im3'
        ? T(
            'Get the pattern from the diagram, then flip every switch: up becomes down, down becomes up.',
            '배선도 순서를 듣고 모두 뒤집어요. 위는 아래로, 아래는 위로.'
          )
        : clueLv === 'im3'
          ? T(
              'Work it out one switch at a time: start with switch 1, then use "same" or "opposite" for the next one.',
              '1번부터 하나씩 풀어요. "같게"면 앞과 같고, "반대"면 앞과 반대예요.'
            )
          : T('Go from switch 1 to switch 4, one by one.', '1번부터 4번까지 하나씩 맞춰요.'),
      T(
        `Set them: ${expected.map((x, i) => `${i + 1} ${x}`).join(', ')}.`,
        `${expected.map((x, i) => `${i + 1}번 ${x === 'up' ? '위' : '아래'}`).join(', ')}로 맞추세요.`
      ),
    ];
  },
  done: T('Click! The emergency lights come on.', '딸깍! 비상등이 켜졌어요.'),
};

/** 찢어진 승차권 → 역 시계 (출발 시각) */
const ticket = {
  id: 'ticket',
  clue: { obj: 'ticket', en: 'Torn ticket', ko: '찢어진 승차권', icon: '🎫' },
  lock: { obj: 'clock', en: 'Station clock', ko: '역 시계', icon: '🕰️' },
  token: (r) => ({ h: randInt(r, 7, 10), m: pick(r, [0, 15, 30]), late: pick(r, [15, 30]) }),
  clueView({ h, m, late }, lv) {
    const time = `${h}:${String(m).padStart(2, '0')}`;
    const art = { type: 'ticket', time24: `${h + 12}:${String(m).padStart(2, '0')}`, time, late, h24: lv === 'im3' };
    if (lv === 'basic')
      return {
        art,
        text: T(
          `The train leaves at ${time}. It was ${late} minutes late.`,
          `기차는 ${time}에 떠나요. ${late}분 늦었어요.`
        ),
      };
    if (lv === 'im1')
      return {
        art,
        text: T(
          `Departure: ${time} PM. Someone wrote: "Late! ${late} minutes."`,
          `출발: 밤 ${time}. 누군가 적었어요: "${late}분 늦음!"`
        ),
      };
    if (lv === 'im2')
      return {
        art,
        text: T(
          `The ticket says the train leaves at ${time} PM. The conductor wrote on the back: "We left ${late} minutes late tonight."`,
          `승차권에는 밤 ${time} 출발이라고 쓰여 있어요. 차장이 뒷면에 적었어요: "오늘 밤 ${late}분 늦게 출발."`
        ),
      };
    return {
      art,
      text: T(
        `The ticket uses 24-hour time: "Departure ${h + 12}:${String(m).padStart(2, '0')}". A stamp on the back says: "DELAYED ${late} MIN".`,
        `승차권은 24시간제예요: "출발 ${h + 12}:${String(m).padStart(2, '0')}". 뒷면 도장: "${late}분 지연".`
      ),
    };
  },
  lockView({ h, m, late }, lv) {
    const real = h * 60 + m + late;
    if (lv === 'basic' || lv === 'im1')
      return {
        widget: 'clock',
        expected: { h, m },
        text:
          lv === 'basic'
            ? T('Set the clock to the time on the ticket.', '승차권에 적힌 시각으로 시계를 맞춰요.')
            : T(
                'Set the clock to the departure time printed on the ticket.',
                '승차권에 인쇄된 출발 시각으로 시계를 맞추세요.'
              ),
      };
    if (lv === 'im2')
      return {
        widget: 'clock',
        expected: { h: Math.floor(real / 60), m: real % 60 },
        text: T('Set the clock to the time the train REALLY left.', '기차가 실제로 떠난 시각으로 시계를 맞추세요.'),
      };
    return {
      widget: 'clock',
      h24: true,
      expected: { h: Math.floor(real / 60) + 12, m: real % 60 },
      text: T(
        'This is a 24-hour railway clock. Set it to the time the train actually departed tonight.',
        '24시간제 철도 시계예요. 오늘 밤 기차가 실제로 출발한 시각으로 맞추세요.'
      ),
    };
  },
  ask: (t, lv) =>
    lv === 'basic' || lv === 'im1'
      ? T('What time is on the ticket?', '승차권에 몇 시라고 적혀 있어?')
      : T('What time does the ticket say, and was the train late?', '승차권에 몇 시라고 쓰여 있고, 기차가 늦었어?'),
  tell: ({ h, m, late }, lv) =>
    T(
      `It says ${h}:${String(m).padStart(2, '0')}. The train was ${late} minutes late.`,
      `${h}:${String(m).padStart(2, '0')}이라고 쓰여 있어요. 기차는 ${late}분 늦었어요.`
    ),
  hints({ late }, clueLv, lockLv, expected) {
    const show = `${expected.h}:${String(expected.m).padStart(2, '0')}`;
    return [
      T(
        'The time is on the torn ticket. Ask the person who has it.',
        '시각은 찢어진 승차권에 있어요. 승차권을 가진 사람에게 물어보세요.'
      ),
      lockLv === 'im3'
        ? T(
            `Add ${late} minutes to the ticket time. The clock uses 24-hour time (9 PM = 21).`,
            `승차권 시각에 ${late}분을 더해요. 시계는 24시간제예요 (밤 9시 = 21시).`
          )
        : lockLv === 'im2'
          ? T(
              `The train left ${late} minutes late. Add ${late} minutes to the ticket time.`,
              `기차는 ${late}분 늦게 떠났어요. 승차권 시각에 ${late}분을 더해요.`
            )
          : T(
              'Use the time printed on the ticket. Ignore the "late" note.',
              '승차권에 인쇄된 시각을 써요. "늦음" 메모는 신경 쓰지 않아도 돼요.'
            ),
      T(`Set the clock to ${show}.`, `시계를 ${show}로 맞추세요.`),
    ];
  },
  done: T('The clock chimes. A hidden drawer slides open!', '시계가 댕 울리고 숨은 서랍이 열려요!'),
};

/* =================== 2. 식당칸 =================== */

const MENU = ['soup', 'cake', 'tea', 'pie'];
const MENU_KO = { soup: '수프', cake: '케이크', tea: '차', pie: '파이' };
const MENU_EMOJI = { soup: '🍲', cake: '🍰', tea: '🍵', pie: '🥧' };

/** 메뉴판 → 계산대 (주문 금액 입력) */
const menu = {
  id: 'menu',
  clue: { obj: 'menu', en: 'Menu board', ko: '메뉴판', icon: '🍽️' },
  lock: { obj: 'register', en: 'Cash register', ko: '계산대', icon: '🧾' },
  token: (r) => {
    const prices = shuffle(r, [2, 3, 4, 5, 6, 7]).slice(0, 4);
    return { prices: Object.fromEntries(MENU.map((k, i) => [k, prices[i]])) };
  },
  clueView({ prices }, lv) {
    const art = { type: 'menu', prices };
    const list = MENU.map((k) => `${k} $${prices[k]}`).join(', ');
    const listKo = MENU.map((k) => `${MENU_KO[k]} ${prices[k]}달러`).join(', ');
    if (lv === 'basic' || lv === 'im1') return { art, text: T(`Menu: ${list}.`, `메뉴: ${listKo}.`) };
    return {
      art,
      text: T(
        `Tonight's menu, written in chalk: ${list}. "Prices are for one."`,
        `분필로 쓴 오늘 밤 메뉴: ${listKo}. "한 개 가격입니다."`
      ),
    };
  },
  lockView({ prices }, lv) {
    const order = {
      basic: { total: prices.cake, en: 'one cake', ko: '케이크 하나' },
      im1: { total: prices.soup + prices.tea, en: 'one soup and one tea', ko: '수프 하나와 차 하나' },
      im2: { total: 2 * prices.cake + prices.tea, en: 'two cakes and one tea', ko: '케이크 둘과 차 하나' },
      im3: {
        total: 3 * prices.soup + 2 * prices.pie - 5,
        en: 'three soups and two pies, with a $5 coupon',
        ko: '수프 셋과 파이 둘, 5달러 쿠폰 사용',
      },
    }[lv];
    const code = String(order.total);
    return {
      widget: 'keypad',
      len: code.length,
      expected: code,
      text: T(
        `The register will open when you type the right total for this order: ${order.en}.`,
        `이 주문의 맞는 금액을 넣으면 계산대가 열려요: ${order.ko}.`
      ),
    };
  },
  ask: (t, lv) =>
    lv === 'basic'
      ? T('How much is the cake?', '케이크는 얼마야?')
      : T('How much are the soup, cake, tea and pie?', '수프, 케이크, 차, 파이가 각각 얼마야?'),
  tell: ({ prices }, lv) =>
    T(
      `The cake is ${prices.cake} dollars. The soup is ${prices.soup} dollars.`,
      `케이크는 ${prices.cake}달러, 수프는 ${prices.soup}달러예요.`
    ),
  hints({ prices }, clueLv, lockLv, expected) {
    return [
      T(
        'The prices are on the menu board. Ask the person who has it.',
        '가격은 메뉴판에 있어요. 메뉴판을 가진 사람에게 물어보세요.'
      ),
      {
        basic: T('Find the price of the cake.', '케이크 가격을 찾아요.'),
        im1: T('Add the price of one soup and one tea.', '수프 하나와 차 하나의 가격을 더해요.'),
        im2: T('Cake + cake + tea.', '케이크 + 케이크 + 차.'),
        im3: T('3 × soup + 2 × pie, then take away 5.', '수프 × 3 + 파이 × 2를 한 뒤 5를 빼요.'),
      }[lockLv],
      T(`Type ${expected}.`, `${josa(expected, '을', '를')} 누르세요.`),
    ];
  },
  done: T('Ka-ching! The register drawer pops open.', '찰칵! 계산대 서랍이 열려요.'),
};

const SEAT_PEOPLE = ['mia', 'max', 'han', 'leo', 'ruby', 'toby'];
const SEAT_NAME = { mia: 'Mia', max: 'Max', han: 'Dr. Han', leo: 'Leo', ruby: 'Ruby', toby: 'Toby' };
const SEAT_KO = { mia: '미아', max: '맥스', han: '한 박사', leo: '레오', ruby: '루비', toby: '토비' };
const SEAT_JOB = {
  mia: 'the conductor',
  max: 'the magician',
  han: 'the scientist',
  leo: 'the chef',
  ruby: 'the jewel expert',
  toby: 'the train fan',
};
const SEAT_JOB_KO = {
  mia: '차장',
  max: '마술사',
  han: '과학자',
  leo: '요리사',
  ruby: '보석 감정사',
  toby: '기차 덕후',
};

/** 좌석표 → 잃어버린 물건 돌려주기 (탁자 1~4 중 고르기) */
const seats = {
  id: 'seats',
  clue: { obj: 'seats', en: 'Seating chart', ko: '좌석표', icon: '🪑' },
  lock: { obj: 'bear', en: 'Lost teddy bear', ko: '잃어버린 곰 인형', icon: '🧸' },
  token: (r) => {
    const people = shuffle(r, SEAT_PEOPLE).slice(0, 4); // 탁자 1~4 (왼쪽부터)
    const owner = randInt(r, 0, 3);
    return { people, owner };
  },
  clueView({ people }, lv) {
    const art = { type: 'seats', people };
    const list = people.map((p, i) => `Table ${i + 1}: ${SEAT_NAME[p]} (${SEAT_JOB[p]})`).join(' · ');
    const listKo = people.map((p, i) => `${i + 1}번 탁자: ${SEAT_KO[p]}(${SEAT_JOB_KO[p]})`).join(' · ');
    if (lv === 'basic' || lv === 'im1') return { art, text: T(list, listKo) };
    return {
      art,
      text: T(
        `The waiter's seating chart. The tables are in a row, from Table 1 on the left to Table 4 on the right. ${list}.`,
        `웨이터의 좌석표. 탁자는 왼쪽 1번부터 오른쪽 4번까지 한 줄로 있어요. ${listKo}.`
      ),
    };
  },
  lockView({ people, owner }, lv) {
    const o = people[owner];
    const options = ['1', '2', '3', '4'];
    const labels = Object.fromEntries(options.map((x) => [x, { en: `Table ${x}`, emoji: '🍽️' }]));
    const base = { widget: 'choice', kind: 'label', options, labels, pictures: true, expected: String(owner + 1) };
    if (lv === 'basic')
      return {
        ...base,
        text: T(
          `This bear is ${SEAT_NAME[o]}'s. Which table?`,
          `이 곰 인형은 ${SEAT_KO[o]}의 것이에요. 몇 번 탁자일까요?`
        ),
      };
    if (lv === 'im1')
      return {
        ...base,
        text: T(
          `The tag says: "This bear belongs to ${SEAT_JOB[o]}." Take it to the right table.`,
          `이름표: "이 곰 인형은 ${SEAT_JOB_KO[o]}의 것." 맞는 탁자로 가져가요.`
        ),
      };
    const ref = owner < 3 ? owner + 1 : owner - 1;
    const side = owner < 3 ? 'just to the LEFT of' : 'just to the RIGHT of';
    const sideKo = owner < 3 ? '바로 왼쪽' : '바로 오른쪽';
    if (lv === 'im2')
      return {
        ...base,
        text: T(
          `The tag says: "This bear belongs to the person sitting ${side} ${SEAT_JOB[people[ref]]}."`,
          `이름표: "이 곰 인형은 ${SEAT_JOB_KO[people[ref]]}의 ${sideKo}에 앉은 사람의 것."`
        ),
      };
    if (owner === 1 || owner === 2)
      return {
        ...base,
        text: T(
          `The tag says: "My owner sat between ${SEAT_JOB[people[owner - 1]]} and ${SEAT_JOB[people[owner + 1]]}."`,
          `이름표: "내 주인은 ${josa(SEAT_JOB_KO[people[owner - 1]], '과', '와')} ${SEAT_JOB_KO[people[owner + 1]]} 사이에 앉았다."`
        ),
      };
    return {
      ...base,
      text: T(
        `The tag says: "My owner sat at the end of the row, right next to ${SEAT_JOB[people[ref]]}."`,
        `이름표: "내 주인은 줄 맨 끝, ${SEAT_JOB_KO[people[ref]]} 바로 옆에 앉았다."`
      ),
    };
  },
  ask: (t, lv) =>
    lv === 'basic'
      ? T('Who is at Table 1?', '1번 탁자에 누가 있어?')
      : T('Who sat at each table, from left to right?', '왼쪽부터 탁자마다 누가 앉았어?'),
  tell: ({ people }, lv) =>
    T(
      `Table 1 is ${SEAT_NAME[people[0]]}. Table 2 is ${SEAT_NAME[people[1]]}.`,
      `1번 탁자는 ${SEAT_KO[people[0]]}, 2번 탁자는 ${SEAT_KO[people[1]]}예요.`
    ),
  hints({ people, owner }, clueLv, lockLv, expected) {
    return [
      T(
        'The seating chart shows who sat where. Ask the person who has it.',
        '좌석표에 누가 어디 앉았는지 있어요. 좌석표를 가진 사람에게 물어보세요.'
      ),
      lockLv === 'basic' || lockLv === 'im1'
        ? T(`Find ${SEAT_NAME[people[owner]]} on the chart.`, `좌석표에서 ${SEAT_KO[people[owner]]}를 찾아요.`)
        : T(
            'Write down the four tables from left to right, then use the tag to find the right one.',
            '탁자 네 개를 왼쪽부터 적고, 이름표 설명으로 맞는 자리를 찾아요.'
          ),
      T(`Choose Table ${expected}.`, `${expected}번 탁자를 고르세요.`),
    ];
  },
  done: T('The bear is home. A key falls out of its pocket!', '곰 인형이 제자리에 왔어요. 주머니에서 열쇠가 떨어져요!'),
};

const SPICE = {
  red: { en: 'paprika', ko: '파프리카', riddle: 'a ripe tomato', riddleKo: '잘 익은 토마토' },
  yellow: { en: 'turmeric', ko: '강황', riddle: 'a banana', riddleKo: '바나나' },
  green: { en: 'basil', ko: '바질', riddle: 'a fresh leaf', riddleKo: '싱싱한 잎' },
  purple: { en: 'lavender', ko: '라벤더', riddle: 'a grape', riddleKo: '포도' },
};

/** 요리책 → 향신료 병 (색 3개 순서) */
const recipe = {
  id: 'recipe',
  clue: { obj: 'recipe', en: 'Recipe book', ko: '요리책', icon: '📖' },
  lock: { obj: 'spices', en: 'Spice rack', ko: '향신료 선반', icon: '🧂' },
  token: (r) => ({ order: shuffle(r, ['red', 'yellow', 'green', 'purple']).slice(0, 3) }),
  clueView({ order: [a, b, d] }, lv) {
    const art = { type: 'recipe', order: [a, b, d], names: lv !== 'im3' };
    if (lv === 'basic')
      return { art, text: T(`${c(a)}, then ${c(b)}, then ${c(d)}.`, `${ck(a)}, 그다음 ${ck(b)}, 그다음 ${ck(d)}.`) };
    if (lv === 'im1')
      return {
        art,
        text: T(
          `Aurora Soup: first ${SPICE[a].en} (${c(a)}), then ${SPICE[b].en} (${c(b)}), and last ${SPICE[d].en} (${c(d)}).`,
          `오로라 수프: 먼저 ${SPICE[a].ko}(${ck(a)}), 그다음 ${SPICE[b].ko}(${ck(b)}), 마지막 ${SPICE[d].ko}(${ck(d)}).`
        ),
      };
    if (lv === 'im2')
      return {
        art,
        text: T(
          `Chef Leo's secret soup: add ${SPICE[b].en} second and ${SPICE[d].en} last. The first spice is ${SPICE[a].en}. (Paprika is red, turmeric is yellow, basil is green, lavender is purple.)`,
          `레오의 비밀 수프: ${SPICE[b].ko}는 두 번째, ${SPICE[d].ko}는 마지막. 첫 번째는 ${SPICE[a].ko}. (파프리카 빨강, 강황 노랑, 바질 초록, 라벤더 보라)`
        ),
      };
    return {
      art,
      text: T(
        `The recipe is a riddle: "First, the color of ${SPICE[a].riddle}. Next, the color of ${SPICE[b].riddle}. Last, the color of ${SPICE[d].riddle}."`,
        `요리책은 수수께끼예요: "먼저 ${SPICE[a].riddleKo}의 색. 다음은 ${SPICE[b].riddleKo}의 색. 마지막은 ${SPICE[d].riddleKo}의 색."`
      ),
    };
  },
  lockView({ order }, lv) {
    return {
      widget: 'colors',
      len: 3,
      palette: ['red', 'yellow', 'green', 'purple'],
      expected: order,
      text:
        lv === 'basic'
          ? T('Shake the spice jars in the right order.', '향신료 병을 맞는 순서로 흔들어요.')
          : T(
              'The rack unlocks if you shake three spice jars in the recipe order.',
              '요리책 순서대로 향신료 병 세 개를 흔들면 선반이 열려요.'
            ),
    };
  },
  ask: (t, lv) =>
    lv === 'basic'
      ? T('What color is first?', '처음은 무슨 색이야?')
      : T('Which spices go in, and in what order?', '어떤 향신료를 어떤 순서로 넣어?'),
  tell: ({ order: [a, b, d] }, lv) =>
    lv === 'im3'
      ? F('First ___, then ___, and last ___.', '먼저 ___, 그다음 ___, 마지막 ___.')
      : T(`${c(a)}, then ${c(b)}, then ${c(d)}.`, `${ck(a)}, ${ck(b)}, ${ck(d)}.`),
  hints({ order: [a, b, d] }, clueLv) {
    return [
      T(
        'The order is in the recipe book. Ask the person who has it.',
        '순서는 요리책에 있어요. 요리책을 가진 사람에게 물어보세요.'
      ),
      clueLv === 'im3'
        ? T(
            'Turn each riddle into a color: tomato → red, banana → yellow, leaf → green, grape → purple.',
            '수수께끼를 색으로 바꿔요: 토마토 → 빨강, 바나나 → 노랑, 잎 → 초록, 포도 → 보라.'
          )
        : T(
            'Match each spice to its color: paprika red, turmeric yellow, basil green, lavender purple.',
            '향신료를 색으로: 파프리카 빨강, 강황 노랑, 바질 초록, 라벤더 보라.'
          ),
      T(`Tap: ${c(a)}, ${c(b)}, ${c(d)}.`, `${ck(a)}, ${ck(b)}, ${ck(d)} 순서로 누르세요.`),
    ];
  },
  done: T(
    'The spice rack swings open. Something shiny is behind it!',
    '향신료 선반이 열리고, 뒤에 반짝이는 것이 있어요!'
  ),
};

/** 오븐 메모 → 오븐 다이얼 3개 (1~5) */
const ovens = {
  id: 'ovens',
  clue: { obj: 'memo', en: "Chef's memo", ko: '요리사의 메모', icon: '🗒️' },
  lock: { obj: 'ovens', en: 'Oven knobs', ko: '오븐 다이얼', icon: '🔥' },
  token: (r) => {
    for (;;) {
      const a = randInt(r, 1, 5);
      const b = randInt(r, 1, 5);
      const d = a + b - 1; // IM3 규칙: 3번 = 1번 + 2번 − 1
      if (d >= 1 && d <= 5 && new Set([a, b, d]).size === 3) return { v: [a, b, d] };
    }
  },
  clueView({ v: [a, b, d] }, lv) {
    const art = { type: 'ovens', v: lv === 'basic' ? [a, b, d] : null };
    if (lv === 'basic')
      return { art, text: T(`Oven 1: ${a}. Oven 2: ${b}. Oven 3: ${d}.`, `1번 오븐: ${a}. 2번: ${b}. 3번: ${d}.`) };
    if (lv === 'im1')
      return {
        art,
        text: T(
          `Set oven 1 to ${NUM[a]}, oven 2 to ${NUM[b]} and oven 3 to ${NUM[d]}.`,
          `1번 오븐은 ${a}, 2번은 ${b}, 3번은 ${d}에 맞춰요.`
        ),
      };
    if (lv === 'im2')
      return {
        art,
        text: T(
          `Oven 2 is ${NUM[b]}. Oven 1 is ${a > b ? `${NUM[a - b]} more than` : a < b ? `${NUM[b - a]} less than` : 'the same as'} oven 2. Oven 3 is ${NUM[d]}.`,
          `2번 오븐은 ${b}. 1번은 2번보다 ${a > b ? `${a - b} 많게` : a < b ? `${b - a} 적게` : '같게'}. 3번은 ${d}.`
        ),
      };
    return {
      art,
      text: T(
        `Oven 1 is ${NUM[a]}. Oven 2 is ${NUM[b]}. For oven 3, add ovens 1 and 2 together, then take away one.`,
        `1번 오븐은 ${a}. 2번은 ${b}. 3번은 1번과 2번을 더한 뒤 1을 빼요.`
      ),
    };
  },
  lockView({ v }, lv) {
    return {
      widget: 'sliders',
      n: 3,
      min: 1,
      max: 5,
      labels: ['Oven 1', 'Oven 2', 'Oven 3'],
      expected: v,
      text:
        lv === 'basic'
          ? T('Set the three oven knobs.', '오븐 다이얼 세 개를 맞춰요.')
          : T(
              'Set all three oven knobs to the numbers in the chef’s memo.',
              '요리사 메모의 숫자대로 오븐 다이얼 세 개를 맞추세요.'
            ),
    };
  },
  ask: (t, lv) =>
    lv === 'basic'
      ? T('What number for oven 1?', '1번 오븐은 몇이야?')
      : T('What numbers does the memo give for the three ovens?', '메모에 오븐 세 개가 몇이라고 적혀 있어?'),
  tell: ({ v: [a, b, d] }, lv) =>
    lv === 'basic' || lv === 'im1'
      ? T(`Oven one is ${NUM[a]}, oven two is ${NUM[b]}, oven three is ${NUM[d]}.`, `1번 ${a}, 2번 ${b}, 3번 ${d}.`)
      : F('Oven one is ___, oven two is ___, and oven three is ___.', '1번은 ___, 2번은 ___, 3번은 ___.'),
  hints({ v: [a, b, d] }, clueLv) {
    return [
      T(
        "The numbers are in the chef's memo. Ask the person who has it.",
        '숫자는 요리사의 메모에 있어요. 메모를 가진 사람에게 물어보세요.'
      ),
      clueLv === 'im3'
        ? T(`Oven 3 = oven 1 + oven 2 − 1 = ${a} + ${b} − 1.`, `3번 = 1번 + 2번 − 1 = ${a} + ${b} − 1.`)
        : T('Set each knob one by one: oven 1, oven 2, oven 3.', '1번, 2번, 3번 차례로 하나씩 맞춰요.'),
      T(`Set oven 1 to ${a}, oven 2 to ${b}, oven 3 to ${d}.`, `1번 ${a}, 2번 ${b}, 3번 ${d}에 맞추세요.`),
    ];
  },
  done: T('The ovens hum. Warm air melts the ice on the door lock!', '오븐이 웅웅 돌아가며 문 자물쇠의 얼음이 녹아요!'),
};

/* =================== 3. 침대칸 =================== */

const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const MIRROR = { up: 'up', down: 'down', left: 'right', right: 'left' };
const DIR_KO = { up: '위', down: '아래', left: '왼쪽', right: '오른쪽' };
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const groups = (moves) =>
  moves.reduce((g, m) => {
    const last = g.at(-1);
    if (last && last[0] === m) last[1]++;
    else g.push([m, 1]);
    return g;
  }, []);

/** 레이저 지도 → 복도 레이저 (보이지 않는 미로) */
const lasers = {
  id: 'lasers',
  clue: { obj: 'lasermap', en: 'Laser map', ko: '레이저 지도', icon: '🗺️' },
  lock: { obj: 'corridor', en: 'Corridor lasers', ko: '복도 레이저', icon: '🚨' },
  token: (r) => {
    const start = [0, 4];
    for (;;) {
      const goal = [randInt(r, 2, 4), randInt(r, 0, 1)];
      const walls = [];
      while (walls.length < 7) {
        const cc = [randInt(r, 0, 4), randInt(r, 0, 4)];
        if (same(cc, start) || same(cc, goal) || walls.some((w) => same(w, cc))) continue;
        walls.push(cc);
      }
      const maze = { cols: 5, rows: 5, start, goal, walls };
      const path = mazePath(maze);
      const direct = Math.abs(goal[0] - start[0]) + Math.abs(goal[1] - start[1]);
      if (path && path.length > direct && path.length <= 10) return { maze, path };
    }
  },
  clueView({ maze, path }, lv) {
    const g = groups(path);
    const say = g.map(([d, k]) => `${d} ${k}`).join(', ');
    const sayKo = g.map(([d, k]) => `${DIR_KO[d]} ${k}칸`).join(', ');
    if (lv === 'basic')
      return { art: { type: 'lasermap', maze, path }, text: T(`Safe way: ${say}.`, `안전한 길: ${sayKo}.`) };
    if (lv === 'im1')
      return {
        art: { type: 'lasermap', maze, path },
        text: T(
          `Red squares are lasers. The blue line is the safe way: ${say}.`,
          `빨간 칸은 레이저예요. 파란 선이 안전한 길: ${sayKo}.`
        ),
      };
    return {
      art: { type: 'lasermap', maze },
      text: T(
        'The red squares are invisible lasers. Find a safe way from the door (bottom left) to the window (the star) and guide your partner square by square.',
        '빨간 칸은 보이지 않는 레이저예요. 문(왼쪽 아래)에서 창문(별)까지 안전한 길을 찾아 짝에게 한 칸씩 알려 주세요.'
      ),
    };
  },
  lockView({ maze }, lv) {
    const base = { widget: 'maze', maze, expected: 'goal' };
    if (lv === 'im2')
      return {
        ...base,
        map: MIRROR,
        text: T(
          'The controller is in MIRROR MODE: left and right are switched. Up and down are normal. Reach the star without touching a laser!',
          '조종기가 거울 모드예요: 왼쪽과 오른쪽이 바뀌어요. 위·아래는 그대로. 레이저에 닿지 말고 별까지 가요!'
        ),
      };
    if (lv === 'im3')
      return {
        ...base,
        map: OPP,
        text: T(
          'The controller is broken: every arrow moves you the OPPOSITE way. Reach the star without touching a laser!',
          '조종기가 고장 났어요: 모든 화살표가 반대로 움직여요. 레이저에 닿지 말고 별까지 가요!'
        ),
      };
    return {
      ...base,
      map: null,
      text:
        lv === 'basic'
          ? T(
              'Go to the star. Do not touch the lasers! Ask your friend the way.',
              '별까지 가요. 레이저에 닿으면 안 돼요! 친구에게 길을 물어봐요.'
            )
          : T(
              'Move to the star. The lasers are invisible, so ask your teammate which way is safe.',
              '별까지 움직여요. 레이저가 안 보이니 팀원에게 안전한 길을 물어보세요.'
            ),
    };
  },
  ask: (t, lv) =>
    lv === 'basic'
      ? T('Which way? Up or right?', '어느 쪽이야? 위? 오른쪽?')
      : T('Which way is safe from here?', '여기서 어느 쪽이 안전해?'),
  tell: ({ path }, lv) => {
    if (lv === 'im2' || lv === 'im3')
      return F('Go ___ ___ squares. Then go ___ ___ squares...', '___로 ___칸 가요. 그다음 ___로 ___칸…');
    const g = groups(path);
    return T(
      `Go ${g[0][0]} ${NUM[g[0][1]]}${g[1] ? `, then ${g[1][0]} ${NUM[g[1][1]]}` : ''}.`,
      `${DIR_KO[g[0][0]]}로 ${g[0][1]}칸${g[1] ? `, 그다음 ${DIR_KO[g[1][0]]}로 ${g[1][1]}칸` : ''}.`
    );
  },
  hints({ path }, clueLv, lockLv) {
    const g = groups(path);
    const real =
      lockLv === 'im3' ? g.map(([d, k]) => [OPP[d], k]) : lockLv === 'im2' ? g.map(([d, k]) => [MIRROR[d], k]) : g;
    return [
      T(
        'Only the laser map shows the safe way. Ask the person who has the map, one move at a time.',
        '안전한 길은 레이저 지도에만 있어요. 지도를 가진 사람에게 한 칸씩 물어보세요.'
      ),
      lockLv === 'im3'
        ? T(
            'Your arrows are reversed: to go up, press DOWN; to go right, press LEFT.',
            '화살표가 반대예요: 위로 가려면 아래, 오른쪽으로 가려면 왼쪽을 눌러요.'
          )
        : lockLv === 'im2'
          ? T(
              'Left and right are switched: to go right, press LEFT.',
              '왼쪽·오른쪽이 바뀌었어요: 오른쪽으로 가려면 왼쪽을 눌러요.'
            )
          : T(
              'If you touch a laser, you go back to the start. That is OK — try again.',
              '레이저에 닿으면 처음으로 돌아가요. 괜찮아요. 다시 해요.'
            ),
      T(
        `Press: ${real.map(([d, k]) => `${d} ×${k}`).join(', ')}.`,
        `누르기: ${real.map(([d, k]) => `${DIR_KO[d]} ×${k}`).join(', ')}.`
      ),
    ];
  },
  done: T(
    'You made it past the lasers! The window latch clicks open.',
    '레이저를 통과했어요! 창문 걸쇠가 딸깍 열려요.'
  ),
};

/** 벽 두드리는 소리 → 객실 문 (숫자 3개) */
const knock = {
  id: 'knock',
  clue: { obj: 'wall', en: 'Knocking wall', ko: '두드리는 벽', icon: '✊' },
  lock: { obj: 'cabin', en: 'Cabin door', ko: '객실 문', icon: '🚪' },
  token: (r) => ({ k: [randInt(r, 1, 5), randInt(r, 1, 5), randInt(r, 1, 5)] }),
  clueView({ k }, lv) {
    const art = { type: 'knock', k, dots: lv === 'basic' || lv === 'im1' };
    if (lv === 'basic')
      return { art, knocks: k, text: T(`Knock knock! Count: ${k.join(', ')}.`, `똑똑! 세어 봐요: ${k.join(', ')}.`) };
    if (lv === 'im1')
      return {
        art,
        knocks: k,
        text: T(
          'Someone is knocking on the wall in three groups. Listen and count each group.',
          '누군가 벽을 세 번 나눠 두드려요. 듣고 묶음마다 세어 봐요.'
        ),
      };
    return {
      art,
      knocks: k,
      text: T(
        'Through the wall you hear knocking in three groups, with a pause between them. Count each group carefully — the knocks are the cabin code.',
        '벽 너머로 세 묶음의 두드림이 들려요. 묶음 사이에 쉬는 틈이 있어요. 묶음마다 잘 세어 보세요. 그게 객실 비밀번호예요.'
      ),
    };
  },
  lockView({ k }, lv) {
    if (lv === 'im2')
      return {
        widget: 'keypad',
        len: 3,
        expected: [...k].reverse().join(''),
        text: T(
          'The note on the door says: "Type the knock groups in REVERSE order."',
          '문 쪽지: "두드림 묶음을 거꾸로 순서로 누르세요."'
        ),
      };
    if (lv === 'im3')
      return {
        widget: 'keypad',
        len: 3,
        expected: k.map((x) => x + 1).join(''),
        text: T(
          'The note on the door says: "Each digit is one MORE than the number of knocks in its group."',
          '문 쪽지: "숫자마다 그 묶음의 두드림 수보다 1 크다."'
        ),
      };
    return {
      widget: 'keypad',
      len: 3,
      expected: k.join(''),
      text:
        lv === 'basic'
          ? T('Type the knocks: how many in each group?', '두드린 수를 눌러요. 묶음마다 몇 번?')
          : T('Type the number of knocks in each group.', '묶음마다 두드린 횟수를 누르세요.'),
    };
  },
  ask: (t, lv) =>
    lv === 'basic'
      ? T('How many knocks?', '몇 번 두드렸어?')
      : T('How many knocks are in each group?', '묶음마다 몇 번 두드렸어?'),
  tell: ({ k }, lv) =>
    lv === 'basic'
      ? T(`${NUM[k[0]]}, ${NUM[k[1]]}, ${NUM[k[2]]}.`, `${k[0]}, ${k[1]}, ${k[2]}.`)
      : F('I heard ___ knocks, then ___ knocks, then ___ knocks.', '___번, 그다음 ___번, 그다음 ___번 두드렸어요.'),
  hints({ k }, clueLv, lockLv, expected) {
    return [
      T(
        'Someone has the knocking wall. Ask them to play it and count the knocks.',
        '두드리는 벽을 가진 사람에게 소리를 들려 달라고 하고 함께 세어 봐요.'
      ),
      lockLv === 'im2'
        ? T(
            'Write the three numbers, then type them from last to first.',
            '세 숫자를 적고, 마지막 것부터 거꾸로 눌러요.'
          )
        : lockLv === 'im3'
          ? T('Add one to each number of knocks.', '두드린 수마다 1을 더해요.')
          : T('Each group of knocks is one number.', '두드림 한 묶음이 숫자 하나예요.'),
      T(`Type ${expected}.`, `${josa(expected, '을', '를')} 누르세요.`),
    ];
  },
  done: T(
    'The cabin door swings open. A sleepy passenger points down the corridor!',
    '객실 문이 열리고, 졸린 승객이 복도를 가리켜요!'
  ),
};

const WORDS = ['STAR', 'MOON', 'SNOW', 'BEAR', 'GOLD', 'LAMP', 'RING', 'BELL'];
const shift = (w, k) => w.replace(/[A-Z]/g, (ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + k) % 26) + 65));

/** 엽서 암호 → 글자 금고 */
const postcard = {
  id: 'postcard',
  clue: { obj: 'postcard', en: 'Mystery postcard', ko: '수상한 엽서', icon: '✉️' },
  lock: { obj: 'wordsafe', en: 'Letter safe', ko: '글자 금고', icon: '🔐' },
  token: (r) => ({ word: pick(r, WORDS), k: randInt(r, 1, 3) }),
  clueView({ word, k }, lv) {
    if (lv === 'basic')
      return {
        art: { type: 'postcard', shown: word, pic: word },
        text: T(`The postcard says: ${word}.`, `엽서에 ${word}라고 쓰여 있어요.`),
      };
    if (lv === 'im1')
      return {
        art: { type: 'postcard', shown: `${word[0]}_${word[2]}_`, pic: word },
        text: T(
          `The rain smudged two letters: ${word[0]} _ ${word[2]} _. The picture shows the word.`,
          `비에 두 글자가 번졌어요: ${word[0]} _ ${word[2]} _. 그림이 그 낱말이에요.`
        ),
      };
    if (lv === 'im2')
      return {
        art: { type: 'postcard', shown: [...word].reverse().join(''), mirror: true },
        text: T(
          `The word is written backwards: ${[...word].reverse().join('')}. Read it from right to left.`,
          `낱말이 거꾸로 쓰여 있어요: ${[...word].reverse().join('')}. 오른쪽에서 왼쪽으로 읽어요.`
        ),
      };
    return {
      art: { type: 'postcard', shown: shift(word, k), cipher: k },
      text: T(
        `Secret code: "${shift(word, k)}". At the bottom: "Every letter was moved ${NUM[k]} step${k > 1 ? 's' : ''} forward in the alphabet."`,
        `비밀 암호: "${shift(word, k)}". 아래에 쓰인 글: "모든 글자를 알파벳에서 ${k}칸씩 앞으로 옮겼다."`
      ),
    };
  },
  lockView({ word }, lv) {
    return {
      widget: 'word',
      expected: word,
      tiles: lv === 'basic' || lv === 'im1' ? shuffleTiles(word) : undefined,
      text:
        lv === 'basic'
          ? T('Spell the secret word.', '비밀 낱말을 눌러요.')
          : T(
              'The safe opens with a four-letter word. Ask what the postcard says and spell it.',
              '네 글자 낱말로 금고가 열려요. 엽서 내용을 묻고 철자를 누르세요.'
            ),
    };
  },
  ask: (t, lv) =>
    lv === 'basic'
      ? T('What word is it?', '무슨 낱말이야?')
      : T('What word is on the postcard? Can you spell it?', '엽서에 무슨 낱말이 있어? 철자를 불러 줄래?'),
  tell: ({ word }, lv) =>
    lv === 'basic'
      ? T(`It is ${word}: ${word.split('').join('-')}.`, `${word}예요: ${word.split('').join('-')}.`)
      : F('The word is ___. I will spell it: ___, ___, ___, ___.', '낱말은 ___예요. 철자는 ___, ___, ___, ___.'),
  hints({ word, k }, clueLv) {
    return [
      T(
        'The word is on the mystery postcard. Ask the person who has it to spell it.',
        '낱말은 수상한 엽서에 있어요. 엽서를 가진 사람에게 철자를 불러 달라고 하세요.'
      ),
      clueLv === 'im3'
        ? T(
            `Move every letter ${k} step${k > 1 ? 's' : ''} BACK in the alphabet (for example, D → ${shift('D', 26 - k)}).`,
            `글자마다 알파벳에서 ${k}칸 뒤로 옮겨요 (예: D → ${shift('D', 26 - k)}).`
          )
        : clueLv === 'im2'
          ? T('Read the letters from right to left.', '글자를 오른쪽에서 왼쪽으로 읽어요.')
          : T('Look at the picture to guess the missing letters.', '그림을 보고 빠진 글자를 맞혀요.'),
      T(`The word is ${word}.`, `낱말은 ${word}예요.`),
    ];
  },
  done: T(
    'The letter safe clicks open. Inside: a torn photo of the Observation car!',
    '글자 금고가 열려요. 안에는 전망칸의 찢어진 사진이!'
  ),
};
function shuffleTiles(word) {
  const extra = ['A', 'E', 'O', 'T', 'S', 'R'].filter((x) => !word.includes(x)).slice(0, 2);
  const tiles = [...new Set([...word, ...extra])];
  return tiles.sort();
}

const FROST_SHAPES = ['circle', 'triangle', 'square', 'star', 'heart'];
const CORNERS = { circle: 0, heart: 1, triangle: 3, square: 4, star: 10 };

/** 성에 낀 창문 그림 → 모양 자물쇠 */
const frost = {
  id: 'frost',
  clue: { obj: 'frost', en: 'Frosty window', ko: '성에 낀 창문', icon: '❄️' },
  lock: { obj: 'shapelock', en: 'Shape lock', ko: '모양 자물쇠', icon: '🔷' },
  token: (r) => {
    // 창문에 모양 3개 (가운데 것이 빛난다). 잠금 규칙: Basic·IM1 빛나는 것, IM2 모서리가 가장 많은 것, IM3 네모보다 모서리가 하나 적은 것(세모)
    for (;;) {
      const three = shuffle(r, FROST_SHAPES).slice(0, 3);
      if (!three.includes('triangle')) continue;
      const most = three.reduce((a, b) => (CORNERS[b] > CORNERS[a] ? b : a));
      return { three, most };
    }
  },
  clueView({ three }, lv) {
    const art = { type: 'frost', shapes: three, glow: 1 };
    const names = three.map((s) => SHAPES[s].en).join(', ');
    const namesKo = three.map((s) => SHAPES[s].ko).join(', ');
    if (lv === 'basic')
      return {
        art,
        text: T(
          `${names}. The ${SHAPES[three[1]].en} glows!`,
          `${namesKo}. ${josa(SHAPES[three[1]].ko, '이', '가')} 빛나요!`
        ),
      };
    if (lv === 'im1')
      return {
        art,
        text: T(
          `Three shapes on the window: ${names}. The middle one glows.`,
          `창문에 모양 세 개: ${namesKo}. 가운데 것이 빛나요.`
        ),
      };
    return {
      art,
      text: T(
        `Someone drew three shapes in the frost: ${names}. The middle one glows faintly. Under them is written: "Only one is the key."`,
        `누군가 성에 위에 모양 세 개를 그렸어요: ${namesKo}. 가운데 것이 희미하게 빛나요. 아래에 쓰인 글: "열쇠는 하나뿐."`
      ),
    };
  },
  lockView({ three, most }, lv) {
    const base = { widget: 'shape', options: FROST_SHAPES };
    if (lv === 'basic')
      return {
        ...base,
        expected: three[1],
        text: T('Pick the shape that glows on the window.', '창문에서 빛나는 모양을 골라요.'),
      };
    if (lv === 'im1')
      return {
        ...base,
        expected: three[1],
        text: T(
          'The lock wants the shape that glows in the middle of the window.',
          '창문 가운데에서 빛나는 모양을 골라야 해요.'
        ),
      };
    if (lv === 'im2')
      return {
        ...base,
        expected: most,
        text: T(
          'The lock says: "Choose the window shape with the MOST corners or points."',
          '자물쇠 글: "창문 모양 중 모서리(뾰족한 끝)가 가장 많은 것."'
        ),
      };
    return {
      ...base,
      expected: 'triangle',
      text: T(
        'The lock says: "Choose the window shape that has one corner fewer than a square."',
        '자물쇠 글: "창문 모양 중 네모보다 모서리가 하나 적은 것."'
      ),
    };
  },
  ask: (t, lv) =>
    lv === 'basic'
      ? T('What shape is it?', '무슨 모양이야?')
      : T('What shapes are drawn on the window?', '창문에 무슨 모양들이 그려져 있어?'),
  tell: ({ three }, lv) =>
    T(
      `I see a ${SHAPES[three[0]].en}, a ${SHAPES[three[1]].en} and a ${SHAPES[three[2]].en}.`,
      `${SHAPES[three[0]].ko}, ${SHAPES[three[1]].ko}, ${SHAPES[three[2]].ko}가 보여요.`
    ),
  hints({ three }, clueLv, lockLv, expected) {
    return [
      T(
        'The shapes are on the frosty window. Ask the person who has it.',
        '모양은 성에 낀 창문에 있어요. 창문을 가진 사람에게 물어보세요.'
      ),
      lockLv === 'im3'
        ? T('A square has 4 corners. Which shape has 3?', '네모는 모서리가 4개예요. 3개인 모양은?')
        : lockLv === 'im2'
          ? T(
              'Count the corners or points of each shape. A star has the most points.',
              '모양마다 모서리나 뾰족한 끝을 세어 봐요. 별은 끝이 많아요.'
            )
          : T('Ask which shape it is, then tap the same one.', '어떤 모양인지 묻고 똑같은 것을 눌러요.'),
      T(`Choose the ${SHAPES[expected].en}.`, `${SHAPES[expected].ko}를 고르세요.`),
    ];
  },
  done: T(
    'The shape lock pops open. The way to the Observation car is clear!',
    '모양 자물쇠가 열렸어요. 전망칸으로 가는 길이 열렸어요!'
  ),
};

/* =================== 칸마다 짝 =================== */

export const CAR_PAIRS = [
  [tags, manifest, wiring, ticket],
  [menu, seats, recipe, ovens],
  [lasers, knock, postcard, frost],
];

export { MENU, MENU_EMOJI, SPICE, SEAT_NAME, FROST_SHAPES };
