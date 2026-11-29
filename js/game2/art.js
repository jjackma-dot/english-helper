// 오로라 특급 그림 (SVG를 코드로 그린다). 장면은 미션 1과 같은 크기(1800×1000)와 층(far·back·mid·front)을 써서
// 장면 엔진(js/game/scene.js)이 그대로 밀어서 둘러보기·손전등을 해 준다.
// far 층은 창밖 풍경(밤하늘·오로라·눈 덮인 산)이 천천히 흘러가 달리는 기차 느낌을 준다.
// 용의자 그림에는 추리에 쓰는 겉모습(키·부츠·장갑)이 꼭 보이게 그린다.

import { g, roundRectPath, s, starPoints, svg } from '../game/svg.js';
import { H, W } from '../game/art.js';
import { rngFor } from '../game/logic.js';
import { COLORS } from '../game/puzzles.js';
import { LOOKS } from './case.js';
import { suspect2 } from './story.js';

const FONT = 'system-ui, -apple-system, Roboto, sans-serif';
const CEIL = 120;
const FLOOR = 780;

const rect = (x, y, w, h, fill, o = {}) => s('rect', { x, y, width: w, height: h, fill, ...o });
const circ = (cx, cy, r, fill, o = {}) => s('circle', { cx, cy, r, fill, ...o });
const ell = (cx, cy, rx, ry, fill, o = {}) => s('ellipse', { cx, cy, rx, ry, fill, ...o });
const path = (d, fill, o = {}) => s('path', { d, fill, ...o });
const line = (x1, y1, x2, y2, stroke, w = 2, o = {}) =>
  s('line', { x1, y1, x2, y2, stroke, 'stroke-width': w, 'stroke-linecap': 'round', ...o });
const text = (x, y, str, o = {}) =>
  s('text', { x, y, 'font-family': FONT, 'font-weight': 800, 'text-anchor': 'middle', ...o }, String(str));
const at = (x, y, k, ...kids) => g({ transform: `translate(${x} ${y})${k && k !== 1 ? ` scale(${k})` : ''}` }, ...kids);
const hex = (k) => COLORS[k]?.hex ?? k;

/* ---------- 그러데이션 (문서에 한 번) ---------- */

function stops(list) {
  return list.map(([o, c, a = 1]) => s('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }));
}
const lin = (id, list, o = {}) => s('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1, ...o }, stops(list));
const rad = (id, list, o = {}) => s('radialGradient', { id, ...o }, stops(list));

export function defs2() {
  return svg(
    '0 0 1 1',
    { class: 'gm-defs', width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false' },
    s(
      'defs',
      null,
      lin('ax-night', [
        [0, '#060b1f'],
        [0.55, '#151a45'],
        [1, '#2a2160'],
      ]),
      lin(
        'ax-aurora',
        [
          [0, '#3dffb0', 0],
          [0.35, '#3dffb0', 0.75],
          [0.7, '#43d9ff', 0.45],
          [1, '#b26bff', 0],
        ],
        { x1: 0, y1: 0, x2: 0, y2: 1 }
      ),
      lin('ax-snow', [
        [0, '#f4f8ff'],
        [1, '#b9c7e6'],
      ]),
      lin('ax-mount', [
        [0, '#3b4a7d'],
        [1, '#1b2247'],
      ]),
      lin('ax-wood', [
        [0, '#7a4a2a'],
        [1, '#4a2a16'],
      ]),
      lin('ax-wood2', [
        [0, '#5e3820'],
        [1, '#2e1a0e'],
      ]),
      lin('ax-wall2', [
        [0, '#7d2234'],
        [1, '#4b1220'],
      ]),
      lin('ax-wall3', [
        [0, '#2c4a6b'],
        [1, '#17283f'],
      ]),
      lin('ax-wall4', [
        [0, '#2d2a55'],
        [1, '#171633'],
      ]),
      lin('ax-ceil', [
        [0, '#1b120b'],
        [1, '#3a2617'],
      ]),
      lin('ax-carpet', [
        [0, '#5a1424'],
        [1, '#2a0811'],
      ]),
      lin('ax-planks', [
        [0, '#4a301c'],
        [1, '#24160c'],
      ]),
      lin('ax-brass', [
        [0, '#ffe3a1'],
        [0.5, '#d8a640'],
        [1, '#8d6420'],
      ]),
      lin('ax-steel', [
        [0, '#c9d2e2'],
        [1, '#6f7a90'],
      ]),
      lin('ax-glass', [
        [0, '#c8ecff', 0.35],
        [1, '#7fb6ff', 0.12],
      ]),
      lin('ax-beam', [
        [0, '#fff1c8', 0.55],
        [1, '#fff1c8', 0],
      ]),
      rad('ax-lamp', [
        [0, '#fff4cf', 0.95],
        [0.5, '#ffcf6b', 0.35],
        [1, '#ffcf6b', 0],
      ]),
      rad('ax-gem', [
        [0, '#eafff4'],
        [0.45, '#43ffb0'],
        [1, '#0f8a6a'],
      ]),
      rad('ax-gemglow', [
        [0, '#5dffb8', 0.85],
        [1, '#5dffb8', 0],
      ])
    )
  );
}

/* ---------- 창밖 풍경 (흘러간다) ---------- */

function scenery(seed) {
  const r = rngFor(seed, 'scenery');
  const tile = (ox) => {
    const out = [];
    // 오로라 띠
    out.push(
      path(
        `M${ox - 40} 210Q${ox + 220} ${120 + r() * 60} ${ox + 520} 200T${ox + 1240} 190V330Q${ox + 900} ${260 + r() * 40} ${ox + 540} 320T${ox - 40} 330Z`,
        'url(#ax-aurora)',
        { opacity: 0.8 }
      )
    );
    for (let i = 0; i < 26; i++)
      out.push(circ(ox + r() * 1200, 40 + r() * 380, 1.2 + r() * 2.2, '#ffffff', { opacity: 0.4 + r() * 0.6 }));
    // 먼 산 (꼭대기에 살짝 눈)
    const pts = [];
    for (let x = 0; x <= 1240; x += 120) pts.push([ox + x, 470 + r() * 120], [ox + x + 60, 600 + r() * 40]);
    const ridge = (dy) => pts.map(([x, y]) => `L${x.toFixed(1)} ${(y + dy).toFixed(1)}`).join('');
    out.push(path(`M${ox - 40} 640${ridge(0)}L${ox + 1240} 700L${ox - 40} 700Z`, 'url(#ax-mount)'));
    out.push(
      path(
        `M${ox - 40} 640${ridge(0)}${ridge(26)
          .replace(/^L/, 'L')
          .split('L')
          .filter(Boolean)
          .reverse()
          .map((p) => `L${p}`)
          .join('')}Z`,
        '#ffffff',
        { opacity: 0.16 }
      )
    );
    // 눈 덮인 땅과 전나무
    out.push(rect(ox - 40, 690, 1280, 320, 'url(#ax-snow)'));
    for (let i = 0; i < 9; i++) {
      const x = ox + 40 + i * 135 + r() * 40;
      const k = 0.7 + r() * 0.7;
      out.push(
        at(
          x,
          700,
          k,
          path('M0 -150L-46 -40H-20L-60 30H60L20 -40H46Z', '#0f2b2a'),
          path('M0 -150L-22 -95H22Z', '#ffffff', { opacity: 0.85 }),
          rect(-8, 30, 16, 26, '#3a2617')
        )
      );
    }
    return out;
  };
  return g(
    null,
    rect(-400, 0, W + 800, H, 'url(#ax-night)'),
    circ(1350, 150, 42, '#f5f1d8', { opacity: 0.95 }),
    g({ class: 'ax-scroll' }, tile(-300), tile(900), tile(2100)),
    // 터널 안 (터널 시간에만 보인다)
    g(
      { class: 'ax-tunnelwall' },
      rect(-400, 0, W + 800, H, '#0b0b10'),
      g(
        { class: 'ax-tunnellights' },
        [0, 1, 2, 3, 4, 5, 6].map((i) => ell(-200 + i * 360, 300, 40, 12, '#ffcf6b', { opacity: 0.8 }))
      )
    )
  );
}

/* ---------- 객차 껍데기 ---------- */

function carShell({ wall, floor = 'ax-carpet', windows = [], lamps = [], lit = 1 }) {
  const holeD = windows.map(([x, y, w, h, r]) => roundRectPath(x, y, w, h, r)).join('');
  const out = [path(`M-500 ${CEIL}H${W + 500}V${FLOOR}H-500Z${holeD}`, `url(#${wall})`, { 'fill-rule': 'evenodd' })];
  // 나무 판자 줄
  for (let x = -480; x <= W + 480; x += 180)
    out.push(line(x, CEIL + 10, x, FLOOR - 20, '#000000', 3, { opacity: 0.18 }));
  out.push(rect(-500, 520, W + 1000, 14, 'url(#ax-brass)', { opacity: 0.85 }));
  out.push(rect(-500, FLOOR - 22, W + 1000, 22, '#1c0f08', { opacity: 0.7 }));
  // 둥근 천장
  out.push(path(`M-500 ${CEIL}Q${W / 2} 10 ${W + 500} ${CEIL}V0H-500Z`, 'url(#ax-ceil)'));
  out.push(
    path(`M-500 ${CEIL}Q${W / 2} 10 ${W + 500} ${CEIL}`, 'none', { stroke: 'url(#ax-brass)', 'stroke-width': 8 })
  );
  for (const x of lamps) {
    out.push(ell(x, 74, 40, 14, lit > 0.5 ? '#fff4cf' : '#3b3328'));
    if (lit > 0.5) out.push(circ(x, 90, 130, 'url(#ax-lamp)', { opacity: 0.6 }));
  }
  // 창틀
  for (const [x, y, w, h, rr] of windows)
    out.push(
      path(roundRectPath(x - 8, y - 8, w + 16, h + 16, rr + 6), 'none', {
        stroke: 'url(#ax-brass)',
        'stroke-width': 10,
      })
    );
  out.push(rect(-500, FLOOR, W + 1000, H - FLOOR, `url(#${floor})`));
  for (let i = 0; i < 6; i++)
    out.push(line(-500, FLOOR + 20 + i * 38, W + 500, FLOOR + 20 + i * 38, '#000', 2, { opacity: 0.12 }));
  return out;
}

/** 다음 칸으로 가는 문 + 글자판 */
function exitDoor(x, open, letters) {
  return g(
    null,
    rect(x - 14, 190, 248, 600, '#1a0d05'),
    open
      ? g(
          null,
          rect(x, 204, 220, 576, '#05060c'),
          path(`M${x} 204L${x + 70} 230V760L${x} 780Z`, 'url(#ax-wood2)'),
          text(x + 140, 470, '→', { fill: '#ffe3a1', 'font-size': 90 })
        )
      : g(
          null,
          rect(x, 204, 220, 576, 'url(#ax-wood)', { rx: 8 }),
          rect(x + 36, 240, 148, 190, 'url(#ax-glass)', { rx: 10, stroke: 'url(#ax-brass)', 'stroke-width': 6 }),
          circ(x + 190, 520, 14, 'url(#ax-brass)'),
          rect(x + 30, 470, 160, 60, '#120a04', { rx: 8, stroke: 'url(#ax-brass)', 'stroke-width': 3 }),
          (letters || ['', '', '', '']).map((ch, i) =>
            g(
              null,
              rect(x + 40 + i * 37, 480, 30, 40, ch ? '#2b1a0a' : '#1a1008', { rx: 4 }),
              text(x + 55 + i * 37, 512, ch || '·', { fill: ch ? '#ffe3a1' : '#5a4630', 'font-size': 26 })
            )
          )
        ),
    text(x + 110, 176, 'NEXT CAR', { fill: '#ffe3a1', 'font-size': 22, 'letter-spacing': 3 })
  );
}

/** 지나온 쪽 문 (닫힘) */
function backDoor(x) {
  return g(
    null,
    rect(x - 10, 200, 210, 590, '#1a0d05'),
    rect(x, 214, 190, 566, 'url(#ax-wood2)', { rx: 8 }),
    rect(x + 30, 250, 130, 160, 'url(#ax-glass)', { rx: 10, opacity: 0.6 })
  );
}

/* ---------- 소품 ---------- */

const trunk = (x, y, w, hgt, col = '#6b3d1f') =>
  g(
    null,
    rect(x, y, w, hgt, col, { rx: 12, stroke: '#2a160a', 'stroke-width': 4 }),
    rect(x, y + hgt * 0.32, w, 10, 'url(#ax-brass)'),
    rect(x + w * 0.2, y, 10, hgt, '#2a160a', { opacity: 0.6 }),
    rect(x + w * 0.8 - 10, y, 10, hgt, '#2a160a', { opacity: 0.6 })
  );

const crate = (x, y, sz, col) =>
  g(
    null,
    rect(x, y, sz, sz, col, { rx: 6, stroke: '#2a160a', 'stroke-width': 4 }),
    line(x + 6, y + 6, x + sz - 6, y + sz - 6, '#2a160a', 4, { opacity: 0.5 }),
    line(x + sz - 6, y + 6, x + 6, y + sz - 6, '#2a160a', 4, { opacity: 0.5 })
  );

const paperNote = (x, y, w, hgt, rot = 0, col = '#f3e7c8') =>
  g(
    { transform: `rotate(${rot} ${x + w / 2} ${y + hgt / 2})` },
    rect(x, y, w, hgt, col, { rx: 4 }),
    [0, 1, 2, 3, 4].map((i) =>
      line(x + 12, y + 22 + i * ((hgt - 30) / 5), x + w - 12, y + 22 + i * ((hgt - 30) / 5), '#8a7a5a', 3, {
        opacity: 0.6,
      })
    ),
    circ(x + w / 2, y + 6, 6, '#c0392b')
  );

const wallClock = (cx, cy, r) =>
  g(
    null,
    circ(cx, cy, r + 10, 'url(#ax-brass)'),
    circ(cx, cy, r, '#fbf6e6'),
    [...Array(12)].map((_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return line(
        cx + Math.sin(a) * (r - 10),
        cy - Math.cos(a) * (r - 10),
        cx + Math.sin(a) * (r - 4),
        cy - Math.cos(a) * (r - 4),
        '#333',
        3
      );
    }),
    line(cx, cy, cx, cy - r * 0.6, '#222', 5),
    line(cx, cy, cx + r * 0.45, cy, '#222', 5),
    circ(cx, cy, 6, '#222')
  );

/* =================== 1. 화물칸 =================== */

export function car1(st) {
  const lit = st.lit ?? 0;
  const solved = st.solved || [];
  const far = [scenery(1)];
  const back = [
    ...carShell({ wall: 'ax-wood', floor: 'ax-planks', windows: [[700, 230, 240, 200, 26]], lamps: [400, 1100], lit }),
    text(150, 180, 'BAGGAGE', { fill: '#ffe3a1', 'font-size': 30, 'letter-spacing': 6, opacity: 0.8 }),
    // 배선도 (벽에 붙은 종이)
    paperNote(1000, 250, 130, 170, -3, '#dfe9ff'),
    // 퓨즈판
    g(
      null,
      rect(1170, 250, 150, 220, '#2c3340', { rx: 10, stroke: '#9aa6c0', 'stroke-width': 5 }),
      [0, 1, 2, 3].map((i) => rect(1188 + i * 32, 300, 20, 60, solved.includes(2) ? '#5dffb8' : '#ffcf6b', { rx: 5 })),
      circ(1245, 420, 16, solved.includes(2) ? '#5dffb8' : '#ff4d6d')
    ),
    // 역 시계
    wallClock(560, 300, 70),
    exitDoor(1530, st.open, st.letters),
  ];
  const mid = [
    // 트렁크 더미 + 짐표
    trunk(80, 600, 260, 180, '#7a4a2a'),
    trunk(120, 470, 200, 130, '#5e3820'),
    g(
      null,
      [0, 1, 2].map((i) =>
        g(
          null,
          line(150 + i * 60, 600, 160 + i * 60, 640, '#ddd', 3),
          rect(140 + i * 60, 636, 44, 60, ['#ef4444', '#3b82f6', '#22c55e'][i], { rx: 6 })
        )
      )
    ),
    // 화물 목록 (못에 걸린 판)
    g(
      null,
      rect(400, 440, 120, 160, '#c9a46b', { rx: 8 }),
      paperNote(410, 460, 100, 130, 2),
      circ(460, 436, 8, '#555')
    ),
    // 화물 승강기 + 상자
    g(
      null,
      rect(600, 470, 260, 310, 'none', { stroke: 'url(#ax-steel)', 'stroke-width': 10 }),
      rect(600, 740 - (solved.includes(1) ? 200 : 0), 260, 20, 'url(#ax-steel)'),
      crate(620, 650 - (solved.includes(1) ? 200 : 0), 90, '#b0793f'),
      crate(720, 650 - (solved.includes(1) ? 200 : 0), 90, '#9a6735'),
      line(730, 470, 730, 650, '#888', 4)
    ),
    // 큰 트렁크 (잠금)
    g(
      null,
      trunk(920, 600, 300, 190, solved.includes(0) ? '#8a5a32' : '#6b3d1f'),
      circ(1070, 660, 26, 'url(#ax-brass)'),
      circ(1070, 660, 12, '#2a160a')
    ),
    // 승차권 (바닥)
    g(
      { transform: 'rotate(-12 1330 860)' },
      rect(1280, 830, 110, 56, '#f6d96b', { rx: 6 }),
      line(1300, 850, 1370, 850, '#8a6a20', 3),
      line(1300, 866, 1350, 866, '#8a6a20', 3)
    ),
  ];
  const front = [
    rect(-400, 900, 600, 40, '#1a0d05', { rx: 12 }),
    path('M-400 0Q-150 200 120 40', 'none', { stroke: '#120a04', 'stroke-width': 26 }),
    rect(W - 120, 920, 600, 40, '#1a0d05', { rx: 12 }),
  ];
  return {
    layers: { far, back, mid, front },
    hot: [
      { id: 'tags', layer: 'mid', x: 130, y: 590, w: 200, h: 120 },
      { id: 'manifest', layer: 'mid', x: 392, y: 424, w: 136, h: 184 },
      { id: 'lift', layer: 'mid', x: 594, y: 464, w: 272, h: 320 },
      { id: 'trunk', layer: 'mid', x: 912, y: 590, w: 316, h: 206 },
      { id: 'diagram', layer: 'back', x: 990, y: 240, w: 150, h: 190 },
      { id: 'panel', layer: 'back', x: 1164, y: 244, w: 162, h: 232 },
      { id: 'clock', layer: 'back', x: 480, y: 220, w: 160, h: 160 },
      { id: 'ticket', layer: 'mid', x: 1270, y: 800, w: 140, h: 110 },
      { id: 'door', layer: 'back', x: 1516, y: 180, w: 252, h: 610 },
    ],
    crystals: [
      { id: 's1', layer: 'mid', x: 360, y: 760 },
      { id: 's2', layer: 'back', x: 1440, y: 380 },
      { id: 's3', layer: 'mid', x: 880, y: 560 },
    ],
  };
}

/* =================== 2. 식당칸 =================== */

const table = (x, y, w, lampOn = true) =>
  g(
    null,
    rect(x, y, w, 18, '#f3ecdc', { rx: 6 }),
    path(`M${x} ${y + 18}H${x + w}L${x + w - 10} ${y + 70}H${x + 10}Z`, '#e6dcc4'),
    rect(x + w / 2 - 8, y + 70, 16, 90, '#3a2617'),
    rect(x + w / 2 - 40, y + 156, 80, 12, '#3a2617', { rx: 4 }),
    line(x + w / 2, y - 60, x + w / 2, y - 6, '#8d6420', 4),
    ell(x + w / 2, y - 64, 26, 16, lampOn ? '#ffcf6b' : '#5a4630'),
    lampOn ? circ(x + w / 2, y - 50, 70, 'url(#ax-lamp)', { opacity: 0.55 }) : null,
    circ(x + w * 0.3, y - 6, 12, '#fff'),
    circ(x + w * 0.7, y - 6, 12, '#fff')
  );

export function car2(st) {
  const lit = st.lit ?? 1;
  const solved = st.solved || [];
  const far = [scenery(2)];
  const back = [
    ...carShell({
      wall: 'ax-wall2',
      windows: [
        [260, 230, 220, 200, 24],
        [620, 230, 220, 200, 24],
        [980, 230, 220, 200, 24],
      ],
      lamps: [380, 740, 1100],
      lit,
    }),
    backDoor(40),
    // 메뉴판 (칠판)
    g(
      null,
      rect(1250, 210, 230, 170, '#1f2a24', { rx: 10, stroke: '#8d6420', 'stroke-width': 8 }),
      text(1365, 250, 'MENU', { fill: '#f3ecdc', 'font-size': 26 }),
      [0, 1, 2, 3].map((i) => line(1280, 280 + i * 24, 1450, 280 + i * 24, '#f3ecdc', 3, { opacity: 0.5 }))
    ),
    // 요리사 메모 (핀)
    paperNote(1300, 410, 110, 120, 4),
    exitDoor(1530, st.open, st.letters),
  ];
  const mid = [
    table(240, 600, 220),
    table(600, 600, 220),
    table(960, 600, 220),
    // 좌석표 (이젤)
    g(
      null,
      line(130, 520, 100, 790, '#3a2617', 8),
      line(210, 520, 240, 790, '#3a2617', 8),
      rect(100, 450, 140, 110, '#f3ecdc', { rx: 6 }),
      [0, 1, 2].map((i) => rect(116 + i * 40, 470, 30, 70, '#c9a46b', { rx: 4 }))
    ),
    // 곰 인형 (의자 위)
    g(
      null,
      rect(500, 660, 80, 120, '#5a1424', { rx: 10 }),
      circ(540, 640, 30, solved.includes(1) ? '#c08a4a' : '#a8743c'),
      circ(518, 616, 11, '#a8743c'),
      circ(562, 616, 11, '#a8743c'),
      circ(540, 690, 36, '#a8743c'),
      circ(530, 636, 4, '#222'),
      circ(550, 636, 4, '#222')
    ),
    // 계산대 + 요리책 + 향신료 선반 + 오븐
    g(
      null,
      rect(1220, 600, 300, 180, '#4a2a16', { rx: 10 }),
      rect(1240, 560, 110, 50, '#2c3340', { rx: 8 }),
      rect(1255, 570, 80, 20, solved.includes(0) ? '#5dffb8' : '#9ad0ff', { rx: 4 }),
      // 요리책
      g(
        { transform: 'rotate(-8 1420 580)' },
        rect(1380, 556, 90, 50, '#2f5bea', { rx: 4 }),
        rect(1385, 560, 80, 42, '#f3ecdc', { rx: 3 })
      )
    ),
    // 향신료 선반 (벽)
    g(
      null,
      rect(820, 420, 200, 22, '#3a2617', { rx: 4 }),
      ['#ef4444', '#facc15', '#22c55e', '#a855f7'].map((col, i) =>
        g(
          null,
          rect(832 + i * 46, 360, 34, 60, col, { rx: 8, opacity: 0.85 }),
          rect(836 + i * 46, 350, 26, 14, '#3a2617', { rx: 3 })
        )
      )
    ),
    // 오븐 (주방 쪽)
    g(
      null,
      rect(1030, 440, 170, 140, '#2c3340', { rx: 10, stroke: '#9aa6c0', 'stroke-width': 5 }),
      [0, 1, 2].map((i) => circ(1065 + i * 50, 475, 16, solved.includes(3) ? '#ff8a3d' : '#9aa6c0')),
      rect(1050, 510, 130, 54, '#111', { rx: 6 })
    ),
  ];
  const front = [rect(-400, 910, 700, 36, '#2a0811', { rx: 12 }), rect(W - 300, 920, 700, 36, '#2a0811', { rx: 12 })];
  return {
    layers: { far, back, mid, front },
    hot: [
      { id: 'seats', layer: 'mid', x: 90, y: 440, w: 160, h: 130 },
      { id: 'bear', layer: 'mid', x: 490, y: 590, w: 110, h: 200 },
      { id: 'spices', layer: 'mid', x: 816, y: 340, w: 212, h: 110 },
      { id: 'ovens', layer: 'mid', x: 1024, y: 434, w: 182, h: 152 },
      { id: 'register', layer: 'mid', x: 1230, y: 550, w: 130, h: 70 },
      { id: 'recipe', layer: 'mid', x: 1372, y: 540, w: 112, h: 80 },
      { id: 'menu', layer: 'back', x: 1244, y: 204, w: 242, h: 182 },
      { id: 'memo', layer: 'back', x: 1294, y: 404, w: 124, h: 134 },
      { id: 'door', layer: 'back', x: 1516, y: 180, w: 252, h: 610 },
    ],
    crystals: [
      { id: 's1', layer: 'mid', x: 730, y: 760 },
      { id: 's2', layer: 'back', x: 520, y: 180 },
      { id: 's3', layer: 'mid', x: 1180, y: 760 },
    ],
  };
}

/* =================== 3. 침대칸 =================== */

const cabinDoor = (x, num, glow = false) =>
  g(
    null,
    rect(x, 260, 150, 500, 'url(#ax-wood2)', { rx: 8, stroke: '#1a0d05', 'stroke-width': 6 }),
    rect(x + 30, 290, 90, 90, 'url(#ax-glass)', { rx: 45 }),
    rect(x + 50, 400, 50, 30, 'url(#ax-brass)', { rx: 4 }),
    text(x + 75, 423, num, { fill: '#2a160a', 'font-size': 22 }),
    circ(x + 128, 520, 10, 'url(#ax-brass)'),
    glow ? circ(x + 75, 335, 60, 'url(#ax-lamp)', { opacity: 0.5 }) : null
  );

export function car3(st) {
  const lit = st.lit ?? 1;
  const solved = st.solved || [];
  const far = [scenery(3)];
  const back = [
    ...carShell({ wall: 'ax-wall3', windows: [[1180, 230, 260, 220, 26]], lamps: [300, 800, 1300], lit }),
    backDoor(40),
    cabinDoor(300, '3'),
    cabinDoor(500, '5', solved.includes(1)),
    cabinDoor(700, '7'),
    g(
      null,
      rect(730, 600, 90, 44, '#3b2a1a', { rx: 8 }),
      text(775, 630, '✊ knock', { fill: '#ffe3a1', 'font-size': 18 })
    ),
    // 레이저 지도 (액자)
    g(
      null,
      rect(900, 250, 170, 140, '#0b1a28', { rx: 8, stroke: 'url(#ax-brass)', 'stroke-width': 6 }),
      [...Array(25)].map((_, i) =>
        rect(
          915 + (i % 5) * 28,
          262 + Math.floor(i / 5) * 24,
          22,
          18,
          [3, 7, 12, 16, 21].includes(i) ? '#ff4d6d' : '#1c4a66',
          { rx: 3 }
        )
      )
    ),
    // 성에 낀 창문 위 그림
    g(
      null,
      rect(1180, 230, 260, 220, '#dfefff', { rx: 26, opacity: 0.55 }),
      circ(1250, 330, 26, 'none', { stroke: '#ffffff', 'stroke-width': 5 }),
      path('M1310 360L1330 300L1350 360Z', 'none', { stroke: '#ffffff', 'stroke-width': 5 }),
      s('polygon', { points: starPoints(1395, 330, 26, 11), fill: 'none', stroke: '#ffffff', 'stroke-width': 5 })
    ),
    exitDoor(1530, st.open, st.letters),
  ];
  const mid = [
    // 복도 레이저 (빨간 빛줄기, 풀면 꺼짐)
    g(
      { class: solved.includes(0) ? null : 'ax-laser' },
      [0, 1, 2, 3].map((i) =>
        line(880, 560 + i * 50, 1160, 540 + i * 50, solved.includes(0) ? '#3a1a22' : '#ff3355', 4, {
          opacity: solved.includes(0) ? 0.3 : 0.85,
        })
      )
    ),
    // 작은 탁자 + 엽서 + 글자 금고
    g(
      null,
      rect(1220, 640, 220, 20, '#4a2a16', { rx: 6 }),
      rect(1240, 660, 16, 120, '#3a2617'),
      rect(1404, 660, 16, 120, '#3a2617'),
      g(
        { transform: 'rotate(-6 1290 625)' },
        rect(1250, 600, 90, 56, '#fdf3e0', { rx: 4 }),
        line(1300, 606, 1300, 650, '#c9a46b', 2)
      )
    ),
    g(
      null,
      rect(1360, 560, 100, 80, '#2c3340', { rx: 10, stroke: '#9aa6c0', 'stroke-width': 4 }),
      text(1410, 612, solved.includes(2) ? 'OPEN' : 'A B C', { fill: '#ffe3a1', 'font-size': 18 })
    ),
    // 모양 자물쇠 (서랍장)
    g(
      null,
      rect(980, 640, 160, 140, '#4a2a16', { rx: 8 }),
      rect(1035, 680, 50, 50, '#2c3340', { rx: 8 }),
      s('polygon', { points: starPoints(1060, 705, 16, 7), fill: solved.includes(3) ? '#5dffb8' : '#ffe3a1' })
    ),
  ];
  const front = [
    rect(-400, 900, 700, 36, '#0e1828', { rx: 12 }),
    path(`M${W - 100} 0Q${W + 100} 260 ${W + 400} 40`, 'none', { stroke: '#0e1828', 'stroke-width': 26 }),
  ];
  return {
    layers: { far, back, mid, front },
    hot: [
      { id: 'wall', layer: 'back', x: 694, y: 254, w: 162, h: 512 },
      { id: 'cabin', layer: 'back', x: 494, y: 254, w: 162, h: 512 },
      { id: 'lasermap', layer: 'back', x: 894, y: 244, w: 182, h: 152 },
      { id: 'corridor', layer: 'mid', x: 870, y: 520, w: 300, h: 210 },
      { id: 'frost', layer: 'back', x: 1172, y: 222, w: 276, h: 236 },
      { id: 'shapelock', layer: 'mid', x: 974, y: 634, w: 172, h: 152 },
      { id: 'postcard', layer: 'mid', x: 1240, y: 590, w: 110, h: 76 },
      { id: 'wordsafe', layer: 'mid', x: 1354, y: 552, w: 112, h: 94 },
      { id: 'door', layer: 'back', x: 1516, y: 180, w: 252, h: 610 },
    ],
    crystals: [
      { id: 's1', layer: 'mid', x: 420, y: 780 },
      { id: 's2', layer: 'back', x: 1100, y: 470 },
      { id: 's3', layer: 'mid', x: 1180, y: 860 },
    ],
  };
}

/* =================== 4. 전망칸 (마지막 회의) =================== */

export const FINALE2_POS = {
  mia: [260, 820],
  max: [470, 820],
  han: [680, 820],
  leo: [1120, 820],
  ruby: [1320, 820],
  toby: [1520, 820],
};

export function car4(st) {
  const cleared = st.cleared || [];
  const far = [scenery(4)];
  const back = [
    // 유리 지붕 (거의 다 창문)
    ...carShell({ wall: 'ax-wall4', windows: [[120, 160, 1560, 300, 40]], lamps: [], lit: 1 }),
    line(-500, 160, W + 500, 160, 'url(#ax-brass)', 10),
    [...Array(8)].map((_, i) => line(120 + i * 223, 160, 120 + i * 223, 460, 'url(#ax-brass)', 6)),
    text(W / 2, 520, 'OBSERVATION CAR', { fill: '#ffe3a1', 'font-size': 26, 'letter-spacing': 8, opacity: 0.85 }),
  ];
  const mid = [
    // 빈 진열장
    g(
      null,
      rect(810, 640, 180, 150, '#3a2617', { rx: 10 }),
      rect(820, 520, 160, 130, 'url(#ax-glass)', { rx: 8, stroke: 'url(#ax-brass)', 'stroke-width': 5 }),
      st.restored
        ? g(
            null,
            circ(900, 585, 60, 'url(#ax-gemglow)'),
            s('polygon', { points: '900,555 930,585 900,615 870,585', fill: 'url(#ax-gem)' })
          )
        : rect(870, 600, 60, 12, '#2a160a', { rx: 4 })
    ),
    Object.entries(FINALE2_POS).map(([id, [x, y]]) =>
      g({ class: cleared.includes(id) ? 'ax-cleared' : null }, at(x, y, 1, figure(id, st.moods?.[id])))
    ),
  ];
  const front = [rect(-400, 930, W + 800, 30, '#120f22', { rx: 12 })];
  return {
    layers: { far, back, mid, front },
    hot: [
      { id: 'case', layer: 'mid', x: 804, y: 510, w: 192, h: 290 },
      ...Object.entries(FINALE2_POS).map(([id, [x, y]]) => ({
        id,
        layer: 'mid',
        x: x - 80,
        y: y - (LOOKS[id].tall ? 330 : 250),
        w: 160,
        h: LOOKS[id].tall ? 340 : 260,
      })),
    ],
    crystals: [],
  };
}

export const CAR_ART = [car1, car2, car3, car4];

/* =================== 인물 =================== */

const SKIN = { mia: '#f1c7a0', max: '#e8b98f', han: '#d9a77c', leo: '#f3cfae', ruby: '#e6b08a', toby: '#f6d2b0' };

/**
 * 용의자 전신 (발이 0,0). 키·부츠·장갑이 보인다
 * @param {string} id
 * @param {string} [mood] calm | nervous | sad | happy
 */
export function figure(id, mood = 'calm') {
  const look = LOOKS[id];
  const sp = suspect2(id);
  const k = look.tall ? 1 : 0.76;
  const skin = SKIN[id];
  const coat = sp.color;
  const hand = look.gloves ? (id === 'leo' ? '#f5f5f5' : id === 'max' ? '#ffffff' : '#222') : skin;
  const legs = look.boots
    ? g(
        null,
        rect(-34, -70, 28, 70, '#3a2010', { rx: 6 }),
        rect(6, -70, 28, 70, '#3a2010', { rx: 6 }),
        rect(-38, -12, 34, 12, '#24130a', { rx: 4 }),
        rect(4, -12, 34, 12, '#24130a', { rx: 4 })
      )
    : g(
        null,
        rect(-30, -70, 22, 62, '#2c2c3a'),
        rect(8, -70, 22, 62, '#2c2c3a'),
        ell(-20, -6, 20, 8, '#111'),
        ell(20, -6, 20, 8, '#111')
      );
  const body = g(
    null,
    path('M-58 -240Q-62 -170 -54 -70H54Q62 -170 58 -240Q0 -268 -58 -240Z', coat, {
      stroke: '#00000033',
      'stroke-width': 3,
    }),
    // 팔과 손
    path('M-58 -230Q-86 -170 -76 -110', 'none', { stroke: coat, 'stroke-width': 26, 'stroke-linecap': 'round' }),
    path('M58 -230Q86 -170 76 -110', 'none', { stroke: coat, 'stroke-width': 26, 'stroke-linecap': 'round' }),
    circ(-76, -104, 16, hand, { stroke: '#00000044', 'stroke-width': 2 }),
    circ(76, -104, 16, hand, { stroke: '#00000044', 'stroke-width': 2 })
  );
  const face = mood === 'nervous' ? 'nervous' : mood === 'sad' ? 'sad' : mood === 'happy' ? 'happy' : 'calm';
  return g(
    { class: `ax-fig ax-${id}` },
    ell(0, 4, 70, 12, '#000', { opacity: 0.25 }),
    g({ transform: `scale(${k})` }, legs, body, head(id, face, 0, -290)),
    nameTag(id, look.tall ? -380 : -300)
  );
}

const nameTag = (id, y) =>
  g(
    null,
    rect(-62, y - 26, 124, 34, '#0b1024', { rx: 17, opacity: 0.85 }),
    text(0, y - 3, suspect2(id).short, { fill: '#ffffff', 'font-size': 20 })
  );

/** 얼굴 (가운데가 cx,cy) */
function head(id, mood, cx, cy) {
  const skin = SKIN[id];
  const eyes =
    mood === 'nervous'
      ? g(
          null,
          circ(cx - 16, cy - 4, 6, '#222'),
          circ(cx + 16, cy - 4, 6, '#222'),
          path(`M${cx - 26} ${cy - 22}l14 6M${cx + 26} ${cy - 22}l-14 6`, 'none', { stroke: '#222', 'stroke-width': 3 })
        )
      : mood === 'sad'
        ? g(
            null,
            path(`M${cx - 22} ${cy - 2}q6 -6 12 0M${cx + 10} ${cy - 2}q6 -6 12 0`, 'none', {
              stroke: '#222',
              'stroke-width': 4,
            })
          )
        : g(null, circ(cx - 16, cy - 4, 5.5, '#222'), circ(cx + 16, cy - 4, 5.5, '#222'));
  const mouth =
    mood === 'nervous'
      ? path(`M${cx - 12} ${cy + 22}q6 -6 12 0t12 0`, 'none', { stroke: '#6b2a2a', 'stroke-width': 4 })
      : mood === 'sad'
        ? path(`M${cx - 12} ${cy + 26}q12 -10 24 0`, 'none', { stroke: '#6b2a2a', 'stroke-width': 4 })
        : path(`M${cx - 14} ${cy + 18}q14 12 28 0`, 'none', { stroke: '#6b2a2a', 'stroke-width': 4 });
  const extra = {
    mia: g(
      null,
      path(`M${cx - 46} ${cy - 30}h92l-8 -26h-76z`, '#1c2a66'),
      rect(cx - 50, cy - 34, 100, 10, '#11194a', { rx: 4 }),
      circ(cx, cy - 44, 7, '#ffd23f'),
      path(`M${cx - 46} ${cy - 20}q-6 40 6 60M${cx + 46} ${cy - 20}q6 40 -6 60`, 'none', {
        stroke: '#3a2010',
        'stroke-width': 12,
      })
    ),
    max: g(
      null,
      rect(cx - 34, cy - 108, 68, 74, '#1a1030', { rx: 6 }),
      rect(cx - 54, cy - 40, 108, 12, '#1a1030', { rx: 6 }),
      rect(cx - 34, cy - 54, 68, 10, '#a855f7'),
      path(`M${cx - 18} ${cy + 30}q18 10 36 0`, 'none', { stroke: '#3a2a2a', 'stroke-width': 4 })
    ),
    han: g(
      null,
      path(`M${cx - 40} ${cy - 28}q40 -34 80 0`, 'none', { stroke: '#cfd6e0', 'stroke-width': 12 }),
      circ(cx - 16, cy - 4, 13, 'none', { stroke: '#222', 'stroke-width': 3 }),
      circ(cx + 16, cy - 4, 13, 'none', { stroke: '#222', 'stroke-width': 3 }),
      line(cx - 3, cy - 4, cx + 3, cy - 4, '#222', 3)
    ),
    leo: g(
      null,
      path(`M${cx - 34} ${cy - 34}q-10 -40 20 -46q14 -20 28 0q30 6 20 46z`, '#ffffff', {
        stroke: '#ddd',
        'stroke-width': 3,
      }),
      path(`M${cx - 16} ${cy + 12}q16 -8 32 0`, 'none', { stroke: '#5a3a1a', 'stroke-width': 6 })
    ),
    ruby: g(
      null,
      path(`M${cx - 46} ${cy - 10}q0 -56 46 -56t46 56q-8 -30 -46 -34q-38 4 -46 34z`, '#6b1020'),
      circ(cx + 16, cy - 4, 12, 'none', { stroke: '#d8a640', 'stroke-width': 3 }),
      circ(cx - 40, cy + 14, 6, '#ff4d6d')
    ),
    toby: g(
      null,
      path(`M${cx - 42} ${cy - 22}q42 -48 84 0z`, '#f2b705'),
      rect(cx - 44, cy - 26, 88, 10, '#d99c00', { rx: 4 }),
      circ(cx - 24, cy + 10, 5, '#f4a6a6', { opacity: 0.8 }),
      circ(cx + 24, cy + 10, 5, '#f4a6a6', { opacity: 0.8 })
    ),
  }[id];
  return g(null, circ(cx, cy, 44, skin, { stroke: '#00000022', 'stroke-width': 3 }), eyes, mouth, extra);
}

/** 대화 창·카드용 얼굴 (100×100) */
export function portrait2(who, mood) {
  let face;
  if (LOOKS[who]) face = at(50, 58, 0.8, head(who, mood || 'calm', 0, 0));
  else if (who === 'ivy')
    face = g(
      null,
      circ(50, 54, 34, '#f0c9a4'),
      path('M16 46q34 -46 68 0v-14q-34 -30 -68 0z', '#2c1a10'),
      rect(18, 30, 64, 12, '#1f3b73', { rx: 4 }),
      circ(38, 54, 4, '#222'),
      circ(62, 54, 4, '#222'),
      path('M40 70q10 8 20 0', 'none', { stroke: '#6b2a2a', 'stroke-width': 3 }),
      rect(76, 52, 18, 30, '#2c3340', { rx: 4 }),
      circ(85, 60, 3, '#5dffb8')
    );
  else
    face = g(
      null,
      circ(50, 50, 44, '#14123a', { stroke: '#ffd23f', 'stroke-width': 4 }),
      s('polygon', { points: '50,22 66,50 50,78 34,50', fill: 'url(#ax-gem)' }),
      circ(50, 50, 30, 'url(#ax-gemglow)', { opacity: 0.6 })
    );
  return svg('0 0 100 100', { class: 'gm-face', 'aria-hidden': 'true' }, face);
}

/** 용의자 작은 그림 (표·카드용: 전신을 줄여서) */
export function suspectMini(id, mood) {
  return svg('-90 -420 180 430', { class: 'ax-mini', 'aria-hidden': 'true' }, figure(id, mood));
}

/* =================== 단서 확대 그림 =================== */

/** 단서 그림 (없으면 null) */
export function closeup2(art) {
  if (!art) return null;
  const v = (w, hgt, ...kids) => svg(`0 0 ${w} ${hgt}`, { class: 'gm-closeup', role: 'img' }, ...kids);
  switch (art.type) {
    case 'tags':
      return v(
        420,
        220,
        rect(0, 0, 420, 220, '#2a160a', { rx: 16 }),
        art.tags.map((t, i) =>
          g(
            { transform: `translate(${20 + i * 135} 30) rotate(${(i - 1) * 4})` },
            line(55, -20, 55, 12, '#ddd', 3),
            rect(0, 10, 110, 160, hex(t.color), { rx: 12 }),
            circ(55, 26, 7, '#2a160a'),
            text(55, 100, t.code.split('').join(' '), { fill: '#fff', 'font-size': 30 }),
            t.star
              ? s('polygon', {
                  points: starPoints(88, 150, 16, 7),
                  fill: '#ffd23f',
                  stroke: '#8d6420',
                  'stroke-width': 2,
                })
              : null
          )
        )
      );
    case 'crates':
      return v(
        300,
        300,
        rect(0, 0, 300, 300, '#24160c', { rx: 16 }),
        art.order
          ? art.order.map((col, i) =>
              g(
                null,
                rect(90, 230 - i * 60, 120, 56, hex(col), { rx: 6, stroke: '#2a160a', 'stroke-width': 4 }),
                text(240, 266 - i * 60, ['1st', '2nd', '3rd', 'top'][i], { fill: '#ffe3a1', 'font-size': 18 })
              )
            )
          : paperNoteBig(300, 300, 'CARGO LIST')
      );
    case 'wiring2':
      return v(
        360,
        220,
        rect(0, 0, 360, 220, '#dfe9ff', { rx: 14 }),
        [0, 1, 2, 3].map((i) =>
          g(
            null,
            rect(30 + i * 80, 40, 60, 140, '#2c3340', { rx: 10 }),
            text(60 + i * 80, 30, String(i + 1), { fill: '#2c3340', 'font-size': 22 }),
            art.pattern
              ? text(60 + i * 80, art.pattern[i] === 'up' ? 92 : 152, art.pattern[i] === 'up' ? '▲' : '▼', {
                  fill: '#ffd23f',
                  'font-size': 40,
                })
              : text(60 + i * 80, 120, '?', { fill: '#9aa6c0', 'font-size': 36 })
          )
        )
      );
    case 'ticket':
      return v(
        420,
        200,
        rect(0, 0, 420, 200, '#f6d96b', { rx: 16 }),
        path('M300 0V200', 'none', { stroke: '#8a6a20', 'stroke-width': 3, 'stroke-dasharray': '8 8' }),
        text(150, 50, 'AURORA EXPRESS', { fill: '#5a3a08', 'font-size': 24 }),
        text(150, 110, art.h24 ? art.time24 : `${art.time} PM`, { fill: '#2a1a04', 'font-size': 52 }),
        text(150, 160, 'DEPARTURE · PLATFORM 3', { fill: '#5a3a08', 'font-size': 16 }),
        g(
          { transform: 'rotate(-14 360 100)' },
          rect(318, 70, 84, 60, 'none', { stroke: '#c0392b', 'stroke-width': 4, rx: 6 }),
          text(360, 98, 'LATE', { fill: '#c0392b', 'font-size': 18 }),
          text(360, 120, `+${art.late} min`, { fill: '#c0392b', 'font-size': 16 })
        )
      );
    case 'menu':
      return v(
        360,
        260,
        rect(0, 0, 360, 260, '#1f2a24', { rx: 16, stroke: '#8d6420', 'stroke-width': 10 }),
        text(180, 50, 'MENU', { fill: '#f3ecdc', 'font-size': 32 }),
        ['soup', 'cake', 'tea', 'pie'].map((k, i) =>
          g(
            null,
            text(70, 100 + i * 42, { soup: '🍲', cake: '🍰', tea: '🍵', pie: '🥧' }[k], { 'font-size': 30 }),
            text(160, 100 + i * 42, k.toUpperCase(), { fill: '#f3ecdc', 'font-size': 24 }),
            text(290, 100 + i * 42, `$${art.prices[k]}`, { fill: '#ffd23f', 'font-size': 28 })
          )
        )
      );
    case 'seats':
      return v(
        440,
        220,
        rect(0, 0, 440, 220, '#f3ecdc', { rx: 16 }),
        text(220, 34, 'SEATING  ← left · right →', { fill: '#5a3a08', 'font-size': 18 }),
        art.people.map((p, i) =>
          g(
            null,
            rect(14 + i * 106, 54, 96, 150, '#e6dcc4', { rx: 10 }),
            text(62 + i * 106, 84, `Table ${i + 1}`, { fill: '#5a3a08', 'font-size': 16 }),
            at(62 + i * 106, 190, 0.28, figure(p))
          )
        )
      );
    case 'recipe':
      return v(
        340,
        220,
        rect(0, 0, 340, 220, '#fdf3e0', { rx: 14 }),
        text(170, 40, 'AURORA SOUP', { fill: '#5a3a08', 'font-size': 22 }),
        art.names
          ? art.order.map((col, i) =>
              g(
                null,
                text(40, 90 + i * 44, `${i + 1}.`, { fill: '#5a3a08', 'font-size': 22 }),
                rect(70, 66 + i * 44, 34, 34, hex(col), { rx: 8 })
              )
            )
          : text(170, 130, '? ? ?', { fill: '#8a6a40', 'font-size': 40 })
      );
    case 'ovens':
      return v(
        360,
        200,
        rect(0, 0, 360, 200, '#fdf3e0', { rx: 14 }),
        text(180, 36, "CHEF'S MEMO", { fill: '#5a3a08', 'font-size': 22 }),
        [0, 1, 2].map((i) =>
          g(
            null,
            circ(70 + i * 110, 118, 40, '#2c3340'),
            text(70 + i * 110, 132, art.v ? String(art.v[i]) : '?', { fill: '#ffd23f', 'font-size': 38 }),
            text(70 + i * 110, 186, `Oven ${i + 1}`, { fill: '#5a3a08', 'font-size': 16 })
          )
        )
      );
    case 'lasermap': {
      const m = art.maze;
      const c = 50;
      const cells = [];
      for (let y = 0; y < m.rows; y++)
        for (let x = 0; x < m.cols; x++) {
          const wall = m.walls.some(([wx, wy]) => wx === x && wy === y);
          cells.push(rect(10 + x * c, 10 + y * c, c - 6, c - 6, wall ? '#ff3355' : '#1c4a66', { rx: 6 }));
        }
      let pathD = '';
      if (art.path) {
        let [px, py] = m.start;
        pathD = `M${10 + px * c + 22} ${10 + py * c + 22}`;
        for (const d of art.path) {
          px += d === 'right' ? 1 : d === 'left' ? -1 : 0;
          py += d === 'down' ? 1 : d === 'up' ? -1 : 0;
          pathD += `L${10 + px * c + 22} ${10 + py * c + 22}`;
        }
      }
      return v(
        m.cols * c + 14,
        m.rows * c + 14,
        rect(0, 0, m.cols * c + 14, m.rows * c + 14, '#0b1a28', { rx: 12 }),
        cells,
        pathD
          ? path(pathD, 'none', {
              stroke: '#7df9ff',
              'stroke-width': 8,
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
            })
          : null,
        text(10 + m.start[0] * c + 22, 10 + m.start[1] * c + 32, '🚪', { 'font-size': 26 }),
        s('polygon', { points: starPoints(10 + m.goal[0] * c + 22, 10 + m.goal[1] * c + 22, 18, 8), fill: '#ffd23f' })
      );
    }
    case 'knock':
      return v(
        360,
        160,
        rect(0, 0, 360, 160, '#3b2a1a', { rx: 14 }),
        art.k.map((n, gi) =>
          g(
            null,
            [...Array(art.dots ? n : 0)].map((_, i) =>
              circ(40 + gi * 110 + (i % 3) * 26, 60 + Math.floor(i / 3) * 30, 10, '#ffe3a1')
            ),
            art.dots ? null : text(70 + gi * 110, 96, '✊', { 'font-size': 40 })
          )
        ),
        text(180, 146, 'knock · knock', { fill: '#c9a46b', 'font-size': 16 })
      );
    case 'postcard':
      return v(
        380,
        220,
        rect(0, 0, 380, 220, '#fdf3e0', { rx: 14 }),
        rect(290, 20, 70, 80, '#9ad0ff', { rx: 6 }),
        text(325, 72, '❄', { 'font-size': 34, fill: '#2f5bea' }),
        text(150, 120, art.shown, {
          fill: '#2a1a04',
          'font-size': 54,
          'letter-spacing': 6,
          transform: art.mirror ? null : null,
        }),
        art.pic
          ? text(
              150,
              186,
              { STAR: '⭐', MOON: '🌙', SNOW: '❄️', BEAR: '🐻', GOLD: '🪙', LAMP: '🪔', RING: '💍', BELL: '🔔' }[
                art.pic
              ] ?? '',
              { 'font-size': 40 }
            )
          : null,
        art.cipher ? text(150, 186, `+${art.cipher} →`, { fill: '#8a6a40', 'font-size': 22 }) : null
      );
    case 'frost':
      return v(
        360,
        220,
        rect(0, 0, 360, 220, '#dfefff', { rx: 16 }),
        rect(0, 0, 360, 220, '#ffffff', { rx: 16, opacity: 0.35 }),
        art.shapes.map((sh, i) =>
          g(
            { opacity: i === art.glow ? 1 : 0.75 },
            i === art.glow ? circ(70 + i * 110, 110, 56, '#fff6b0', { opacity: 0.8 }) : null,
            at(70 + i * 110, 110, 1, shapeGlyph(sh))
          )
        )
      );
    default:
      return null;
  }
}

function paperNoteBig(w, hgt, title) {
  return g(
    null,
    rect(40, 30, w - 80, hgt - 60, '#f3e7c8', { rx: 8 }),
    text(w / 2, 70, title, { fill: '#5a3a08', 'font-size': 20 }),
    [0, 1, 2, 3, 4].map((i) => line(64, 100 + i * 30, w - 64, 100 + i * 30, '#8a7a5a', 3, { opacity: 0.6 }))
  );
}

function shapeGlyph(sh) {
  const st = { fill: 'none', stroke: '#2f5bea', 'stroke-width': 7, 'stroke-linejoin': 'round' };
  if (sh === 'circle') return circ(0, 0, 38, 'none', st);
  if (sh === 'triangle') return path('M0 -40L40 32H-40Z', 'none', st);
  if (sh === 'square') return rect(-34, -34, 68, 68, 'none', st);
  if (sh === 'star') return s('polygon', { points: starPoints(0, 0, 42, 18), ...st });
  return path('M0 34C-40 6 -40 -30 -14 -32C-4 -32 0 -24 0 -20C0 -24 4 -32 14 -32C40 -30 40 6 0 34Z', 'none', st);
}

/* ---------- 처음 화면 그림: 오로라 아래 다리를 건너는 기차 ---------- */

export function heroArt2() {
  return svg(
    '0 0 600 300',
    { class: 'gm-hero-art', 'aria-hidden': 'true' },
    rect(0, 0, 600, 300, 'url(#ax-night)', { rx: 22 }),
    path('M0 120Q150 40 300 110T600 90V160Q450 120 300 170T0 170Z', 'url(#ax-aurora)', { opacity: 0.85 }),
    [...Array(30)].map((_, i) => circ((i * 97) % 600, (i * 53) % 150, 1.4, '#fff', { opacity: 0.7 })),
    path('M0 230L90 150L170 210L260 130L350 220L450 150L600 230V300H0Z', 'url(#ax-mount)'),
    path('M60 170L90 150L118 172ZM232 152L260 130L290 155ZM425 170L450 150L476 170Z', '#ffffff', { opacity: 0.8 }),
    // 다리
    rect(0, 236, 600, 10, '#3a2617'),
    [...Array(7)].map((_, i) =>
      path(`M${i * 100} 246Q${i * 100 + 50} 300 ${i * 100 + 100} 246`, 'none', { stroke: '#3a2617', 'stroke-width': 6 })
    ),
    // 기차
    g(
      { class: 'ax-heroTrain' },
      rect(120, 196, 120, 40, '#7d2234', { rx: 8 }),
      rect(246, 196, 120, 40, '#2c4a6b', { rx: 8 }),
      rect(372, 192, 110, 44, '#1c2a66', { rx: 10 }),
      rect(470, 176, 30, 26, '#1c2a66', { rx: 4 }),
      [0, 1, 2, 3, 4, 5].map((i) => rect(132 + i * 40 + (i > 2 ? 6 : 0), 204, 24, 16, '#ffcf6b', { rx: 3 })),
      [...Array(9)].map((_, i) => circ(140 + i * 40, 238, 8, '#111')),
      circ(486, 214, 10, '#ffe3a1'),
      path('M470 176q-20 -30 10 -46q30 -16 50 -6', 'none', {
        stroke: '#e6ecff',
        'stroke-width': 10,
        opacity: 0.6,
        'stroke-linecap': 'round',
      })
    ),
    g(
      { transform: 'translate(300 100)' },
      circ(0, 0, 26, 'url(#ax-gemglow)'),
      s('polygon', { points: '0,-16 14,0 0,16 -14,0', fill: 'url(#ax-gem)' })
    )
  );
}
