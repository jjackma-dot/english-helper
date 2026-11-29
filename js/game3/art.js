// 미션 3 그림 (SVG, 인라인 style 없이 — CSP). 책 표지는 그림 문자 네 칸이라 '책 입구'에서 한 칸씩 나눠 보여 줄 수 있다.

import { g, s, svg } from '../game/svg.js';
import { BOOKS, SPEAKERS3 } from './story.js';
import { DIR } from './ship.js';

/* ---------- 퀼 · 블롯 · 말하는 이 ---------- */

export function quillArt(mood = 'happy') {
  return svg(
    '0 0 100 100',
    { class: 'bk-portrait bk-quill', 'aria-hidden': 'true' },
    s('circle', { cx: 50, cy: 50, r: 48, fill: '#20304f' }),
    // 깃털
    s('path', { d: 'M62 8 C86 22 84 56 56 78 L46 86 L44 74 C30 60 34 24 62 8 Z', fill: '#8fd3c8' }),
    s('path', { d: 'M62 10 C56 34 50 56 45 82', stroke: '#2b6f67', 'stroke-width': 2.5, fill: 'none' }),
    ...[22, 32, 42, 52, 62].map((y, i) =>
      s('path', {
        d: `M${60 - i * 3} ${y} l${10 - i} -4`,
        stroke: '#5fb3a7',
        'stroke-width': 2,
        'stroke-linecap': 'round',
      })
    ),
    // 펜촉
    s('path', { d: 'M40 80 L50 84 L41 96 Z', fill: '#e8c25a' }),
    // 얼굴
    s('circle', { cx: 50, cy: 44, r: 4.2, fill: '#1b2338' }),
    s('circle', { cx: 63, cy: 41, r: 4.2, fill: '#1b2338' }),
    s('circle', { cx: 51.3, cy: 42.6, r: 1.4, fill: '#fff' }),
    s('circle', { cx: 64.3, cy: 39.6, r: 1.4, fill: '#fff' }),
    s('path', {
      d: mood === 'sad' ? 'M50 58 q7 -5 13 -2' : 'M49 54 q7 7 15 -2',
      stroke: '#1b2338',
      'stroke-width': 2.6,
      fill: 'none',
      'stroke-linecap': 'round',
    })
  );
}

export function blotArt(mood = 'angry') {
  const eyes =
    mood === 'sad'
      ? [
          s('ellipse', { cx: 38, cy: 46, rx: 8, ry: 9, fill: '#fff' }),
          s('ellipse', { cx: 62, cy: 46, rx: 8, ry: 9, fill: '#fff' }),
        ]
      : [
          s('ellipse', { cx: 38, cy: 44, rx: 9, ry: 10, fill: '#fff' }),
          s('ellipse', { cx: 62, cy: 44, rx: 9, ry: 10, fill: '#fff' }),
        ];
  const pupils = [
    s('circle', { cx: 39, cy: mood === 'sad' ? 50 : 46, r: 4, fill: '#111' }),
    s('circle', { cx: 61, cy: mood === 'sad' ? 50 : 46, r: 4, fill: '#111' }),
  ];
  const mouth =
    {
      angry: s('path', {
        d: 'M34 70 q16 -10 32 0',
        stroke: '#fff',
        'stroke-width': 3.5,
        fill: 'none',
        'stroke-linecap': 'round',
      }),
      sad: s('path', {
        d: 'M38 72 q12 -8 24 0',
        stroke: '#9fb7ff',
        'stroke-width': 3,
        fill: 'none',
        'stroke-linecap': 'round',
      }),
      happy: s('path', {
        d: 'M34 64 q16 16 32 0',
        stroke: '#fff',
        'stroke-width': 3.5,
        fill: 'none',
        'stroke-linecap': 'round',
      }),
    }[mood] ?? s('path', { d: 'M38 68 h24', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round' });
  return svg(
    '0 0 100 100',
    { class: `bk-portrait bk-blot bk-blot-${mood}`, 'aria-hidden': 'true' },
    s('path', {
      d: 'M50 8 C66 6 70 20 80 22 C94 26 92 44 88 54 C96 66 86 84 72 82 C64 94 46 96 38 86 C22 90 8 78 14 64 C4 54 8 36 20 30 C24 16 38 8 50 8 Z',
      fill: mood === 'happy' ? '#2d2f6b' : '#121426',
    }),
    s('circle', { cx: 86, cy: 88, r: 5, fill: '#121426' }),
    s('circle', { cx: 12, cy: 84, r: 3.5, fill: '#121426' }),
    ...eyes,
    ...pupils,
    mood === 'angry'
      ? [
          s('path', { d: 'M28 32 l18 6', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round' }),
          s('path', { d: 'M72 32 l-18 6', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round' }),
        ]
      : null,
    mood === 'sad' ? s('path', { d: 'M30 56 q-3 8 0 12 q3 -4 0 -12', fill: '#7fb2ff' }) : null,
    mood === 'happy'
      ? [
          s('circle', { cx: 28, cy: 60, r: 5, fill: '#e06a9a', opacity: 0.6 }),
          s('circle', { cx: 72, cy: 60, r: 5, fill: '#e06a9a', opacity: 0.6 }),
        ]
      : null,
    mouth
  );
}

/** 대사 창의 얼굴 */
export function portrait3(who, mood) {
  if (who === 'quill') return quillArt(mood);
  if (who === 'blot') return blotArt(mood);
  const sp = SPEAKERS3[who] ?? SPEAKERS3.narrator;
  return svg(
    '0 0 100 100',
    { class: 'bk-portrait', 'aria-hidden': 'true' },
    s('circle', { cx: 50, cy: 50, r: 48, fill: who === 'narrator' ? '#3a2f22' : '#26324f' }),
    s('text', { x: 50, y: 66, 'text-anchor': 'middle', 'font-size': 46 }, sp.e)
  );
}

/* ---------- 책 표지 ---------- */

const QUAD = [
  [28, 46],
  [72, 46],
  [28, 92],
  [72, 92],
];

export function coverArt(k, { small = false } = {}) {
  const b = BOOKS[k];
  return svg(
    '0 0 100 130',
    { class: `bk-cover${small ? ' small' : ''}`, role: 'img', 'aria-label': b.title.en },
    s('rect', { x: 2, y: 2, width: 96, height: 126, rx: 8, fill: b.color }),
    s('rect', { x: 2, y: 2, width: 10, height: 126, rx: 4, fill: '#00000033' }),
    s('rect', { x: 14, y: 22, width: 80, height: 92, rx: 6, fill: '#fff6e8', opacity: 0.92 }),
    ...b.cover.map((e, i) =>
      s('text', { x: QUAD[i][0] + 4, y: QUAD[i][1] + 10, 'text-anchor': 'middle', 'font-size': 26 }, e)
    ),
    s(
      'text',
      { x: 54, y: 16, 'text-anchor': 'middle', 'font-size': 8.5, fill: '#fff', 'font-weight': 700 },
      shortTitle(b.title.en)
    ),
    s('text', { x: 54, y: 123, 'text-anchor': 'middle', 'font-size': 6.5, fill: '#fff', opacity: 0.85 }, b.author)
  );
}

const shortTitle = (t) => (t.length > 22 ? `${t.slice(0, 21)}…` : t);

/** 책 입구: 표지 한 칸 (어느 책인지 모르게, 둘레는 찢어진 종이) */
export function coverQuarter(k, q) {
  const b = BOOKS[k];
  return svg(
    '0 0 100 100',
    { class: 'bk-quarter', role: 'img', 'aria-label': '표지 조각' },
    s('path', {
      d: 'M6 10 L20 4 L34 9 L50 3 L66 8 L82 3 L95 9 L97 30 L93 50 L98 70 L94 92 L76 97 L58 93 L40 98 L22 94 L4 97 L7 72 L3 50 L8 30 Z',
      fill: '#fff6e8',
      stroke: '#c9b48c',
      'stroke-width': 1.5,
    }),
    s('text', { x: 50, y: 66, 'text-anchor': 'middle', 'font-size': 52 }, b.cover[q]),
    s('text', { x: 88, y: 92, 'text-anchor': 'middle', 'font-size': 10, fill: '#a08a62' }, `${q + 1}/4`)
  );
}

/* ---------- 책마다 머리 그림 ---------- */

export function bandArt(id) {
  const kids =
    {
      alice: [
        s('rect', { width: 400, height: 80, fill: '#3a1d33' }),
        ...[...Array(10).keys()].map((i) =>
          s('rect', { x: i * 40, y: 56, width: 20, height: 24, fill: i % 2 ? '#f1e3ef' : '#2a1426' })
        ),
        ...[...Array(10).keys()].map((i) =>
          s('rect', { x: i * 40 + 20, y: 56, width: 20, height: 24, fill: i % 2 ? '#2a1426' : '#f1e3ef' })
        ),
        s('text', { x: 50, y: 48, 'font-size': 34 }, '🐇'),
        s('text', { x: 300, y: 46, 'font-size': 30 }, '🍄'),
        s('text', { x: 180, y: 42, 'font-size': 26 }, '🫖'),
        s('text', { x: 350, y: 30, 'font-size': 20 }, '♥'),
      ],
      island: [
        s('rect', { width: 400, height: 80, fill: '#132a44' }),
        s('path', { d: 'M0 58 q25 -12 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V80 H0Z', fill: '#1f5f8c' }),
        s('path', { d: 'M0 66 q25 -10 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V80 H0Z', fill: '#2f7fb5' }),
        s('text', { x: 170, y: 54, 'font-size': 38 }, '⛵'),
        s('text', { x: 40, y: 30, 'font-size': 22 }, '⛈️'),
        s('text', { x: 330, y: 52, 'font-size': 28 }, '🏝️'),
      ],
      jack: [
        s('rect', { width: 400, height: 80, fill: '#9cc7e8' }),
        s('ellipse', { cx: 80, cy: 64, rx: 70, ry: 18, fill: '#fff' }),
        s('ellipse', { cx: 300, cy: 66, rx: 90, ry: 20, fill: '#fff' }),
        s('path', {
          d: 'M200 80 C180 60 220 40 200 20 C190 10 205 2 210 0',
          stroke: '#3f9b4f',
          'stroke-width': 8,
          fill: 'none',
        }),
        s('text', { x: 300, y: 50, 'font-size': 30 }, '🏰'),
        s('text', { x: 60, y: 50, 'font-size': 26 }, '🌱'),
      ],
      world: [
        s('rect', { width: 400, height: 80, fill: '#2b2216' }),
        s('path', {
          d: 'M20 60 C90 10 160 70 230 30 S360 40 390 20',
          stroke: '#e5b65a',
          'stroke-width': 3,
          'stroke-dasharray': '6 6',
          fill: 'none',
        }),
        s('text', { x: 14, y: 72, 'font-size': 22 }, '🎩'),
        s('text', { x: 120, y: 46, 'font-size': 24 }, '🚂'),
        s('text', { x: 220, y: 34, 'font-size': 24 }, '🐘'),
        s('text', { x: 330, y: 34, 'font-size': 26 }, '🎈'),
      ],
      pinocchio: [
        s('rect', { width: 400, height: 80, fill: '#3b1f12' }),
        s('path', { d: 'M0 0 H120 C100 30 60 60 0 80Z', fill: '#9e2f3b' }),
        s('path', { d: 'M400 0 H280 C300 30 340 60 400 80Z', fill: '#9e2f3b' }),
        s('rect', { x: 120, y: 66, width: 160, height: 14, fill: '#6b4325' }),
        s('text', { x: 170, y: 60, 'font-size': 34 }, '🤥'),
        s('text', { x: 230, y: 58, 'font-size': 24 }, '🎭'),
      ],
      library: [
        s('rect', { width: 400, height: 80, fill: '#22180f' }),
        ...[...Array(14).keys()].map((i) =>
          s('rect', {
            x: 10 + i * 28,
            y: 18 + (i % 3) * 4,
            width: 20,
            height: 52 - (i % 3) * 4,
            rx: 2,
            fill: ['#7b5bc4', '#d94f70', '#2f7fb5', '#3f9b4f', '#c58a1c'][i % 5],
          })
        ),
        s('rect', { y: 70, width: 400, height: 10, fill: '#5a3d22' }),
      ],
      last: [
        s('rect', { width: 400, height: 80, fill: '#0b0c18' }),
        ...[...Array(9).keys()].map((i) =>
          s('circle', { cx: 20 + i * 46, cy: 20 + (i % 3) * 18, r: 10 + (i % 4) * 4, fill: '#1d2040' })
        ),
        s(
          'text',
          { x: 200, y: 54, 'text-anchor': 'middle', 'font-size': 26, fill: '#e8c25a', 'font-weight': 700 },
          'THE LAST PAGE'
        ),
      ],
    }[id] ?? [];
  return svg('0 0 400 80', { class: 'bk-band', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, ...kids);
}

/* ---------- 도서관 보드판 ---------- */

// 책 5곳(0·4·8·12·16번 점) + 그 사이 칸 3개씩 + 가운데 '마지막 페이지'(20번 점)
const BOARD_PTS = [
  [40, 50],
  [85, 36],
  [130, 32],
  [175, 36],
  [220, 50],
  [262, 70],
  [292, 102],
  [300, 140],
  [285, 182],
  [250, 212],
  [205, 228],
  [160, 230],
  [112, 220],
  [72, 196],
  [46, 160],
  [44, 120],
  [72, 88],
  [114, 96],
  [152, 108],
  [186, 122],
  [214, 152],
];
const EV_E = { balance: '🔥', quiz: '❓', trap: '🖤', gift: '⭐' };

/**
 * @param {{spaces: string[][]}} hub plan.hub
 * @param {{done: number, token: {kind: 'book', k: number}|{kind: 'space', seg: number, idx: number}|{kind: 'last'}}} o
 */
export function boardArt(hub, { done = 0, token = { kind: 'book', k: 0 } } = {}) {
  const pts = BOARD_PTS;
  const path = `M${pts.map((p) => p.join(' ')).join(' L')}`;
  const kids = [s('rect', { width: 340, height: 260, rx: 14, fill: '#2a1e12' })];
  kids.push(
    s('path', {
      d: path,
      stroke: '#7a5a34',
      'stroke-width': 16,
      fill: 'none',
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
    })
  );
  kids.push(s('path', { d: path, stroke: '#c9a56b', 'stroke-width': 2, 'stroke-dasharray': '4 6', fill: 'none' }));
  for (let k = 0; k < BOOKS.length; k++) {
    // 이 책 뒤 칸 셋
    for (let i = 0; i < 3; i++) {
      const p = pts[k * 4 + 1 + i];
      const here = token.kind === 'space' && token.seg === k && token.idx === i;
      kids.push(
        g(
          { class: `bk-space${here ? ' here' : ''}` },
          s('circle', {
            cx: p[0],
            cy: p[1],
            r: 11,
            fill: here ? '#ffd76a' : '#4a3521',
            stroke: '#c9a56b',
            'stroke-width': 1.5,
          }),
          s('text', { x: p[0], y: p[1] + 4.5, 'text-anchor': 'middle', 'font-size': 11 }, EV_E[hub.spaces[k][i]] ?? '·')
        )
      );
    }
  }
  for (let k = 0; k < BOOKS.length; k++) {
    const [x, y] = pts[k * 4];
    const b = BOOKS[k];
    kids.push(
      g(
        { class: `bk-bstop${k < done ? ' done' : ''}` },
        s('rect', {
          x: x - 15,
          y: y - 19,
          width: 30,
          height: 38,
          rx: 4,
          fill: b.color,
          stroke: k < done ? '#ffd76a' : '#00000055',
          'stroke-width': k < done ? 3 : 1,
        }),
        s('text', { x, y: y + 6, 'text-anchor': 'middle', 'font-size': 16 }, b.cover[0]),
        k < done ? s('text', { x: x + 13, y: y - 13, 'font-size': 12 }, '✅') : null
      )
    );
  }
  const [lx, ly] = pts[20];
  kids.push(
    g(
      { class: 'bk-last' },
      s('rect', {
        x: lx - 30,
        y: ly - 18,
        width: 60,
        height: 36,
        rx: 6,
        fill: '#0b0c18',
        stroke: '#e8c25a',
        'stroke-width': 2,
      }),
      s('text', { x: lx, y: ly - 2, 'text-anchor': 'middle', 'font-size': 8, fill: '#e8c25a' }, 'THE LAST'),
      s('text', { x: lx, y: ly + 9, 'text-anchor': 'middle', 'font-size': 8, fill: '#e8c25a' }, 'PAGE')
    )
  );
  const tp =
    token.kind === 'space'
      ? pts[token.seg * 4 + 1 + token.idx]
      : token.kind === 'last'
        ? pts[20]
        : pts[Math.min(token.k, 4) * 4];
  kids.push(s('text', { x: tp[0], y: tp[1] - 14, 'text-anchor': 'middle', 'font-size': 22, class: 'bk-token' }, '🪶'));
  return svg('0 0 340 260', { class: 'bk-board', role: 'img', 'aria-label': '도서관 보드판' }, ...kids);
}

/** 주사위 */
export function dieArt(n = 1, { rolling = false } = {}) {
  const P = {
    1: [[50, 50]],
    2: [
      [30, 30],
      [70, 70],
    ],
    3: [
      [28, 28],
      [50, 50],
      [72, 72],
    ],
  }[n] ?? [[50, 50]];
  return svg(
    '0 0 100 100',
    { class: `bk-die${rolling ? ' rolling' : ''}`, role: 'img', 'aria-label': `주사위 ${n}` },
    s('rect', { x: 6, y: 6, width: 88, height: 88, rx: 18, fill: '#fff8ea', stroke: '#c9a56b', 'stroke-width': 3 }),
    ...P.map(([x, y]) => s('circle', { cx: x, cy: y, r: 9, fill: '#5a3d22' }))
  );
}

/* ---------- 한 배 네 손: 바다 지도 ---------- */

export function mazeArt(maze, pos, { trail = [], bump = null } = {}) {
  const N = maze.size;
  const C = 40;
  const rocks = new Set(maze.rocks);
  const kids = [s('rect', { width: N * C, height: N * C, rx: 10, fill: '#174a73' })];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if ((x + y) % 2) kids.push(s('rect', { x: x * C, y: y * C, width: C, height: C, fill: '#1b5583', opacity: 0.6 }));
      if (rocks.has(`${x},${y}`))
        kids.push(s('text', { x: x * C + C / 2, y: y * C + C * 0.72, 'text-anchor': 'middle', 'font-size': 26 }, '🪨'));
    }
  for (const t of trail.slice(0, -1)) {
    const [x, y] = t.split(',').map(Number);
    kids.push(s('circle', { cx: x * C + C / 2, cy: y * C + C / 2, r: 3, fill: '#9fe3ff', opacity: 0.7 }));
  }
  const [gx, gy] = maze.goal;
  kids.push(s('text', { x: gx * C + C / 2, y: gy * C + C * 0.72, 'text-anchor': 'middle', 'font-size': 28 }, '🏝️'));
  kids.push(
    s(
      'text',
      {
        x: gx * C + C * 0.78,
        y: gy * C + C * 0.32,
        'text-anchor': 'middle',
        'font-size': 14,
        fill: '#ff4d4d',
        'font-weight': 900,
      },
      'X'
    )
  );
  const [px, py] = pos;
  kids.push(
    s(
      'text',
      {
        x: px * C + C / 2,
        y: py * C + C * 0.74,
        'text-anchor': 'middle',
        'font-size': 30,
        class: `bk-ship${bump ? ' bump' : ''}`,
      },
      '⛵'
    )
  );
  return svg(`0 0 ${N * C} ${N * C}`, { class: 'bk-maze', role: 'img', 'aria-label': '바다 지도' }, ...kids);
}

export const ARROW = { up: '⬆️', down: '⬇️', left: '⬅️', right: '➡️' };
export { DIR };
