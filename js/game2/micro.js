// 단서를 얻을 때 하는 아주 짧은 손 미니게임 (5~20초, 통과/실패가 있다). 영어 없이 하는 재미.
// Among Us의 작업(카드 긁기·전선·숫자 순서·불빛 따라 하기), WarioWare식 순간 게임(멈춰!·다른 것 찾기)에서 따왔다.
// 수준이 높을수록 아주 조금 어렵고, 1~3번 안에 통과할 수 있게 맞췄다. 방장이 수락하면 쉬운 모드로 다시 한다.
// 화면 크기를 잴 수 없으면(테스트 등) 시작하자마자 통과한다. stage.__microPass()는 개발·시험용 통과 단추.

import { h, clear } from '../ui.js';
import { sfx } from '../game/sfx.js';
import { s, svg } from '../game/svg.js';

export const MICRO_INFO = {
  ticket: {
    ico: '🎫',
    en: 'Swipe the ticket!',
    ko: '승차권을 알맞은 빠르기로 끝까지 쓱 밀어요. 너무 빠르거나 느리면 안 돼요!',
  },
  order: { ico: '🔢', en: 'Tap 1, 2, 3... in order!', ko: '숫자를 1부터 차례대로 빨리 눌러요!' },
  wires: { ico: '🔌', en: 'Fix the wires!', ko: '왼쪽 전선을 누르고, 같은 색 오른쪽 전선을 눌러 이어요!' },
  simon: { ico: '💡', en: 'Repeat the lights!', ko: '불빛이 켜지는 순서를 잘 보고 똑같이 눌러요!' },
  needle: { ico: '🎯', en: 'Stop in the green!', ko: '바늘이 초록 칸에 들어올 때 멈춰! 버튼을 3번 맞혀요.' },
  pairs: { ico: '🃏', en: 'Find the pairs!', ko: '잠깐 보여 주는 그림을 기억했다가 같은 그림 짝을 모두 찾아요!' },
  odd: { ico: '🔍', en: 'Find the odd one!', ko: '하나만 다르게 생긴 그림을 찾아 눌러요! (세 번)' },
  code: { ico: '🔑', en: 'Remember the code!', ko: '잠깐 보이는 비밀번호를 기억했다가 그대로 눌러요!' },
};

const WHY = {
  time: '시간이 다 됐어요!',
  wrong: '앗, 틀렸어요!',
  fast: '너무 빨라요! 조금 천천히 밀어요.',
  slow: '너무 느려요! 조금 빠르게 밀어요.',
  miss: '초록 칸을 너무 많이 놓쳤어요!',
};
export const whyText = (why) => WHY[why] || '다시 해 봐요!';

const L = { basic: 0, im1: 1, im2: 2, im3: 3 };
/** CSS 변수 넣기 (h()의 style 객체로는 --이름이 들어가지 않는다) */
const cssVar = (el, name, value) => {
  el.style.setProperty?.(name, String(value));
  return el;
};
/** 수준별 값 [basic, im1, im2, im3]과 쉬운 모드 값 */
const lv4 = (level, list, easyVal, easy) => (easy ? easyVal : list[L[level] ?? 1]);

/**
 * @param {string} kind MICRO_INFO의 키
 * @param {HTMLElement} stage 그릴 자리 (화면에 붙어 있어야 크기를 잰다)
 * @param {{level?: string, easy?: boolean, rng?: () => number, onResult: (pass: boolean, why?: string) => void}} o
 * @returns {() => void} 멈추기
 */
export function playMicro(kind, stage, { level = 'im1', easy = false, rng = Math.random, onResult }) {
  const info = MICRO_INFO[kind] ?? MICRO_INFO.order;
  const timers = new Set();
  const loops = new Set();
  let ended = false;
  const later = (fn, ms) => {
    const t = setTimeout(() => {
      timers.delete(t);
      if (!ended) fn();
    }, ms);
    timers.add(t);
    return t;
  };
  const stopAll = () => {
    for (const t of timers) clearTimeout(t);
    timers.clear();
    for (const l of loops) l.stop = true;
    loops.clear();
  };
  const finish = (pass, why = '') => {
    if (ended) return;
    ended = true;
    stopAll();
    pass ? sfx.ok() : sfx.bad();
    onResult(pass, why);
  };
  stage.__microPass = () => finish(true);
  const ctx = { level, easy, rng, later, finish, loops, ended: () => ended };

  const go = h('button', { type: 'button', class: 'btn primary big mc-go', onclick: () => start() }, '시작!');
  clear(stage).append(
    h(
      'div',
      { class: 'mc-ready' },
      h('div', { class: 'mc-ico' }, info.ico),
      h('b', { lang: 'en' }, info.en),
      h('p', null, info.ko),
      easy ? h('p', { class: 'mc-easy' }, '🌟 쉬운 모드 (방장 수락)') : null,
      go
    )
  );
  const headless = !(stage.getBoundingClientRect?.().width > 0);
  if (headless) later(() => finish(true), 0);

  function start() {
    if (ended) return;
    sfx.tap();
    const board = h('div', { class: `mc-board mc-k-${kind}`, 'data-kind': kind });
    clear(stage).append(board);
    (RUN[kind] ?? RUN.order)(board, ctx);
  }
  return () => {
    ended = true;
    stopAll();
  };
}

/** 줄어드는 시간 막대. 시간이 다 되면 onEnd. 돌려준 객체로 벌점(초)을 줄 수 있다 */
function timeBar(parent, ms, ctx, onEnd) {
  const fill = h('span', { class: 'mc-timefill' });
  const bar = h('div', { class: 'mc-time', role: 'timer' }, fill);
  parent.prepend(bar);
  let deadline = Date.now() + ms;
  const tick = () => {
    const left = Math.max(0, deadline - Date.now());
    fill.style.width = `${((left / ms) * 100).toFixed(1)}%`;
    fill.classList.toggle('late', left < ms * 0.25);
    if (left <= 0) return onEnd();
    ctx.later(tick, 100);
  };
  tick();
  return {
    penalty(sec) {
      deadline -= sec * 1000;
    },
  };
}

const RUN = {
  /* ---------- 숫자 순서 (Among Us: Unlock Manifolds) ---------- */
  order(board, ctx) {
    const n = lv4(ctx.level, [5, 6, 8, 9], 4, ctx.easy);
    const ms = lv4(ctx.level, [15000, 14000, 13000, 12000], 25000, ctx.easy);
    const nums = shuffle(
      ctx.rng,
      Array.from({ length: n }, (_, i) => i + 1)
    );
    let next = 1;
    const grid = cssVar(h('div', { class: 'mc-grid' }), '--cols', n > 4 ? 3 : 2);
    for (const v of nums)
      grid.append(
        h(
          'button',
          {
            type: 'button',
            class: 'mc-num',
            'data-n': String(v),
            onclick: (e) => {
              const b = e.currentTarget;
              if (v === next) {
                b.classList.add('done');
                b.disabled = true;
                sfx.key();
                next++;
                if (next > n) ctx.finish(true);
              } else {
                sfx.bad();
                b.classList.remove('shake');
                void b.offsetWidth;
                b.classList.add('shake');
                bar.penalty(1);
              }
            },
          },
          String(v)
        )
      );
    board.append(grid, h('p', { class: 'mc-note' }, `1부터 ${n}까지! 틀리면 1초가 줄어요.`));
    const bar = timeBar(board, ms, ctx, () => ctx.finish(false, 'time'));
  },

  /* ---------- 전선 잇기 (Among Us: Fix Wiring) ---------- */
  wires(board, ctx) {
    const colors = ['#ef4444', '#3b82f6', '#facc15', '#a855f7'].slice(0, lv4(ctx.level, [3, 3, 4, 4], 3, ctx.easy));
    const ms = lv4(ctx.level, [18000, 16000, 15000, 13000], 30000, ctx.easy);
    const left = shuffle(ctx.rng, colors);
    const right = shuffle(ctx.rng, colors);
    const H = colors.length * 62 + 10;
    const lines = s('g');
    let sel = null;
    let done = 0;
    const plugs = [];
    const plug = (x, y, col, side) => {
      const el = s('circle', {
        cx: x,
        cy: y,
        r: 22,
        fill: col,
        stroke: '#ffffff',
        'stroke-width': 4,
        class: 'mc-plug',
        'data-color': col,
        'data-side': side,
        onclick: () => tap(el, x, y, col, side),
      });
      plugs.push(el);
      return el;
    };
    function tap(el, x, y, col, side) {
      if (el.classList.contains('done')) return;
      if (side === 'L') {
        for (const p of plugs) p.classList.remove('sel');
        el.classList.add('sel');
        sel = { el, x, y, col };
        sfx.tap();
        return;
      }
      if (!sel) return;
      if (sel.col !== col) {
        sfx.bad();
        sel.el.classList.remove('sel');
        sel = null;
        bar.penalty(1);
        return;
      }
      lines.append(
        s('path', {
          d: `M${sel.x} ${sel.y}C150 ${sel.y} 150 ${y} ${x} ${y}`,
          fill: 'none',
          stroke: col,
          'stroke-width': 12,
          'stroke-linecap': 'round',
        })
      );
      sel.el.classList.remove('sel');
      sel.el.classList.add('done');
      el.classList.add('done');
      sel = null;
      done++;
      sfx.key();
      if (done === colors.length) ctx.later(() => ctx.finish(true), 250);
    }
    const art = svg(
      `0 0 300 ${H}`,
      { class: 'mc-wiresvg', role: 'group', 'aria-label': 'wires' },
      s('rect', { x: 0, y: 0, width: 300, height: H, rx: 16, fill: '#1b2236' }),
      lines,
      left.map((col, i) => plug(36, 36 + i * 62, col, 'L')),
      right.map((col, i) => plug(264, 36 + i * 62, col, 'R'))
    );
    board.append(art, h('p', { class: 'mc-note' }, '왼쪽 → 같은 색 오른쪽'));
    const bar = timeBar(board, ms, ctx, () => ctx.finish(false, 'time'));
  },

  /* ---------- 불빛 따라 하기 (Among Us: Start Reactor) ---------- */
  simon(board, ctx) {
    const len = lv4(ctx.level, [3, 4, 4, 5], 3, ctx.easy);
    const speed = lv4(ctx.level, [700, 650, 600, 550], 900, ctx.easy);
    const pads = ['#ef4444', '#3b82f6', '#facc15', '#22c55e'];
    const seq = Array.from({ length: len }, () => Math.floor(ctx.rng() * 4));
    let pos = 0;
    let input = false;
    let mistakes = 0;
    const note = h('p', { class: 'mc-note' }, '잘 보세요…');
    const btns = pads.map((col, i) =>
      cssVar(
        h('button', {
          type: 'button',
          class: 'mc-pad',
          'data-i': String(i),
          'aria-label': `불빛 ${i + 1}`,
          onclick: () => {
            if (!input) return;
            flash(i, 180);
            if (i === seq[pos]) {
              pos++;
              if (pos === len) {
                input = false;
                ctx.later(() => ctx.finish(true), 250);
              }
            } else if (ctx.easy && mistakes === 0) {
              mistakes++;
              pos = 0;
              input = false;
              note.textContent = '한 번 더 보여 줄게요!';
              ctx.later(show, 700);
            } else ctx.finish(false, 'wrong');
          },
        }),
        '--c',
        col
      )
    );
    const grid = h('div', { class: 'mc-pads', 'data-seq': seq.join('') }, btns);
    board.append(grid, note);
    function flash(i, ms) {
      btns[i].classList.add('lit');
      sfx.note?.(['red', 'blue', 'yellow', 'green'][i]);
      ctx.later(() => btns[i].classList.remove('lit'), ms);
    }
    function show() {
      seq.forEach((i, k) => ctx.later(() => flash(i, speed * 0.6), 500 + k * speed));
      ctx.later(
        () => {
          input = true;
          note.textContent = `이제 똑같이 눌러요! (${len}개)`;
        },
        500 + len * speed
      );
    }
    show();
  },

  /* ---------- 멈춰! (바늘이 초록 칸에 왔을 때) ---------- */
  needle(board, ctx) {
    const zone = lv4(ctx.level, [0.24, 0.2, 0.17, 0.14], 0.32, ctx.easy); // 반원에서 초록 칸 너비 (0~1)
    const period = lv4(ctx.level, [1800, 1600, 1400, 1200], 2400, ctx.easy); // 한 번 왕복하는 데 걸리는 ms
    const need = 3;
    const maxMiss = lv4(ctx.level, [3, 3, 3, 3], 5, ctx.easy);
    let hits = 0;
    let misses = 0;
    let at = 0.5;
    let z0 = 0.2 + ctx.rng() * (0.6 - zone);
    const arcPath = (a0, a1, r) => {
      const p = (a) => [150 - r * Math.cos(Math.PI * a), 150 - r * Math.sin(Math.PI * a)];
      const [x0, y0] = p(a0);
      const [x1, y1] = p(a1);
      return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    };
    const green = s('path', { d: '', fill: 'none', stroke: '#22c55e', 'stroke-width': 26 });
    const hand = s('line', {
      x1: 150,
      y1: 150,
      x2: 150,
      y2: 40,
      stroke: '#ffffff',
      'stroke-width': 6,
      'stroke-linecap': 'round',
    });
    const dots = h('div', { class: 'mc-dots' });
    const drawDots = () => {
      clear(dots);
      for (let i = 0; i < need; i++) dots.append(h('span', { class: i < hits ? 'on' : '' }, '●'));
    };
    const place = () => green.setAttribute('d', arcPath(z0, z0 + zone, 110));
    const gauge = svg(
      '0 0 300 170',
      { class: 'mc-gauge', 'aria-hidden': 'true' },
      s('path', { d: arcPath(0, 1, 110), fill: 'none', stroke: '#2b3452', 'stroke-width': 26 }),
      green,
      hand,
      s('circle', { cx: 150, cy: 150, r: 12, fill: '#ffffff' })
    );
    const stop = h(
      'button',
      {
        type: 'button',
        class: 'btn primary big mc-stop',
        onclick: () => {
          if (at >= z0 && at <= z0 + zone) {
            hits++;
            sfx.ok();
            drawDots();
            if (hits >= need) return ctx.finish(true);
            z0 = 0.1 + ctx.rng() * (0.8 - zone);
            place();
          } else {
            misses++;
            sfx.bad();
            board.classList.remove('shake');
            void board.offsetWidth;
            board.classList.add('shake');
            if (misses >= maxMiss) ctx.finish(false, 'miss');
          }
        },
      },
      '멈춰!'
    );
    place();
    drawDots();
    board.append(gauge, dots, stop);
    const loop = { stop: false };
    ctx.loops.add(loop);
    const t0 = performance.now();
    const frame = (t) => {
      if (loop.stop) return;
      const ph = ((t - t0) % period) / period;
      at = ph < 0.5 ? ph * 2 : 2 - ph * 2;
      const a = Math.PI * at;
      hand.setAttribute('x2', (150 - 110 * Math.cos(a)).toFixed(1));
      hand.setAttribute('y2', (150 - 110 * Math.sin(a)).toFixed(1));
      board.dataset.in = at >= z0 && at <= z0 + zone ? '1' : '0';
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  },

  /* ---------- 짝 맞추기 (기억) ---------- */
  pairs(board, ctx) {
    const n = lv4(ctx.level, [3, 3, 4, 4], 3, ctx.easy);
    const peek = lv4(ctx.level, [1800, 1500, 1400, 1200], 2600, ctx.easy);
    const ms = lv4(ctx.level, [30000, 28000, 26000, 24000], 45000, ctx.easy);
    const faces = shuffle(ctx.rng, ['🔑', '🎩', '🕰️', '💎', '🧳', '🎫', '🔦', '🧤']).slice(0, n);
    const deck = shuffle(ctx.rng, [...faces, ...faces]);
    let open = [];
    let matched = 0;
    let locked = true;
    const cards = deck.map((f, i) =>
      h(
        'button',
        {
          type: 'button',
          class: 'mc-card up',
          'data-face': f,
          'data-i': String(i),
          onclick: (e) => {
            const b = e.currentTarget;
            if (locked || b.classList.contains('up')) return;
            b.classList.add('up');
            sfx.tap();
            open.push(b);
            if (open.length < 2) return;
            const [a, c] = open;
            open = [];
            if (a.dataset.face === c.dataset.face) {
              a.classList.add('done');
              c.classList.add('done');
              matched++;
              sfx.key();
              if (matched === n) ctx.later(() => ctx.finish(true), 250);
            } else {
              locked = true;
              ctx.later(() => {
                a.classList.remove('up');
                c.classList.remove('up');
                locked = false;
              }, 650);
            }
          },
        },
        h('span', { class: 'mc-face' }, f)
      )
    );
    board.append(
      cssVar(h('div', { class: 'mc-cards' }, cards), '--cols', n > 3 ? 4 : 3),
      h('p', { class: 'mc-note' }, '잘 기억해요!')
    );
    ctx.later(() => {
      for (const c of cards) c.classList.remove('up');
      locked = false;
      board.querySelector?.('.mc-note') && (board.querySelector('.mc-note').textContent = '같은 그림 두 장을 찾아요!');
      timeBar(board, ms, ctx, () => ctx.finish(false, 'time'));
    }, peek);
  },

  /* ---------- 다른 것 찾기 (3번) ---------- */
  odd(board, ctx) {
    const SETS = [
      ['🔑', '🗝️'],
      ['🎩', '👒'],
      ['🕰️', '⏰'],
      ['🧤', '🧦'],
      ['🚂', '🚃'],
      ['❄️', '⭐'],
      ['🎫', '🎟️'],
      ['🔦', '🕯️'],
    ];
    const size = lv4(ctx.level, [3, 3, 4, 4], 3, ctx.easy);
    const ms = lv4(ctx.level, [8000, 7000, 7000, 6000], 12000, ctx.easy);
    const sets = shuffle(ctx.rng, SETS);
    let round = 0;
    let wrong = 0;
    const title = h('p', { class: 'mc-note' });
    const grid = cssVar(h('div', { class: 'mc-grid odd' }), '--cols', size);
    board.append(title, grid);
    let bar = null;
    const next = () => {
      if (round >= 3) return ctx.finish(true);
      const [base, other] = ctx.rng() < 0.5 ? sets[round] : [...sets[round]].reverse();
      const odd = Math.floor(ctx.rng() * size * size);
      title.textContent = `${round + 1} / 3 — 다른 하나는?`;
      clear(grid);
      for (let i = 0; i < size * size; i++)
        grid.append(
          h(
            'button',
            {
              type: 'button',
              class: 'mc-cell',
              'data-odd': i === odd ? '1' : '0',
              onclick: () => {
                if (i === odd) {
                  sfx.key();
                  round++;
                  bar?.cancel();
                  next();
                } else {
                  sfx.bad();
                  wrong++;
                  if (wrong >= 2) ctx.finish(false, 'wrong');
                }
              },
            },
            i === odd ? other : base
          )
        );
      bar?.el?.remove();
      const token = {};
      bar = { cancel: () => (token.off = true) };
      const fill = h('span', { class: 'mc-timefill' });
      bar.el = h('div', { class: 'mc-time', role: 'timer' }, fill);
      board.prepend(bar.el);
      const end = Date.now() + ms;
      const tick = () => {
        if (token.off) return;
        const left = Math.max(0, end - Date.now());
        fill.style.width = `${((left / ms) * 100).toFixed(1)}%`;
        if (left <= 0) return ctx.finish(false, 'time');
        ctx.later(tick, 100);
      };
      tick();
    };
    next();
  },

  /* ---------- 비밀번호 기억하기 ---------- */
  code(board, ctx) {
    const len = lv4(ctx.level, [3, 4, 4, 5], 3, ctx.easy);
    const show = lv4(ctx.level, [3000, 2600, 2300, 2300], 5000, ctx.easy);
    const code = Array.from({ length: len }, () => Math.floor(ctx.rng() * 10)).join('');
    const big = h('div', { class: 'mc-codeshow', 'data-code': code }, code.split('').join(' '));
    board.append(big, h('p', { class: 'mc-note' }, '기억해요!'));
    ctx.later(() => {
      let typed = '';
      const slots = h('div', { class: 'mc-slots' });
      const draw = () => {
        clear(slots);
        for (let i = 0; i < len; i++) slots.append(h('span', { class: typed[i] ? 'on' : '' }, typed[i] ?? '·'));
      };
      const keys = h(
        'div',
        { class: 'mc-keys' },
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) =>
          h(
            'button',
            {
              type: 'button',
              class: 'mc-key',
              'data-d': d,
              onclick: () => {
                if (typed.length >= len) return;
                typed += d;
                sfx.key();
                draw();
                if (typed.length === len)
                  ctx.later(() => ctx.finish(typed === code, typed === code ? '' : 'wrong'), 200);
              },
            },
            d
          )
        )
      );
      draw();
      clear(board).append(h('p', { class: 'mc-note' }, '비밀번호를 눌러요!'), slots, keys);
    }, show);
  },

  /* ---------- 승차권 긁기 (Among Us: Swipe Card) ---------- */
  ticket(board, ctx) {
    const [lo, hi] = lv4(
      ctx.level,
      [
        [250, 1500],
        [300, 1300],
        [350, 1100],
        [400, 1000],
      ],
      [120, 3000],
      ctx.easy
    );
    const card = h(
      'div',
      { class: 'mc-ticket', role: 'button', 'aria-label': '승차권 (끌어서 밀기)' },
      '🎫 AURORA EXPRESS'
    );
    const track = h('div', { class: 'mc-track' }, h('div', { class: 'mc-reader' }, '▶ READER ▶'), card);
    const note = h('p', { class: 'mc-note' }, '카드를 끝까지 쓱 밀어요!');
    board.append(track, note);
    let drag = null;
    const setX = (x) => (card.style.transform = `translateX(${x}px)`);
    card.addEventListener('pointerdown', (e) => {
      drag = { x0: e.clientX, t0: null, w: track.getBoundingClientRect().width - card.getBoundingClientRect().width };
      card.setPointerCapture?.(e.pointerId);
    });
    card.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = Math.max(0, Math.min(drag.w, e.clientX - drag.x0));
      if (dx > 4 && drag.t0 == null) drag.t0 = performance.now();
      setX(dx);
      if (dx >= drag.w * 0.95) {
        const ms = performance.now() - (drag.t0 ?? performance.now());
        drag = null;
        if (ms < lo) return ctx.finish(false, 'fast');
        if (ms > hi) return ctx.finish(false, 'slow');
        card.classList.add('ok');
        ctx.later(() => ctx.finish(true), 300);
      }
    });
    const cancel = () => {
      if (!drag) return;
      drag = null;
      setX(0);
      note.textContent = '끝까지 밀어야 해요! 다시 쓱~';
    };
    card.addEventListener('pointerup', cancel);
    card.addEventListener('pointercancel', cancel);
  },
};

function shuffle(r, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
