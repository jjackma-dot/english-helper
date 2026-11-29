// 그림판 (전보 릴레이): 손가락으로 그리고, 선을 작은 글자열로 줄여 다른 폰에 보낸다.
// 좌표는 0~255 격자, 선마다 [색, 굵기, 점 수(2바이트), x, y, …] 바이트 → base64. 점은 더글러스-포이커로 줄인다.

import { h, clear } from '../ui.js';

export const PALETTE = ['#1b1b1b', '#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#8d5524', '#ffffff'];
export const WIDTHS = [3, 7, 14];
const MAX_POINTS = 6000;

/** 점 줄이기 (Ramer–Douglas–Peucker) */
export function simplify(pts, eps = 1.2) {
  if (pts.length <= 4) return pts;
  const n = pts.length / 2;
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const ax = pts[a * 2];
    const ay = pts[a * 2 + 1];
    const bx = pts[b * 2];
    const by = pts[b * 2 + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    let best = -1;
    let bi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i * 2] - dx * pts[i * 2 + 1] + bx * ay - by * ax) / len;
      if (d > best) {
        best = d;
        bi = i;
      }
    }
    if (best > eps && bi > 0) {
      keep[bi] = 1;
      stack.push([a, bi], [bi, b]);
    }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i * 2], pts[i * 2 + 1]);
  return out;
}

/** 선들 → 글자열 */
export function encodeStrokes(strokes) {
  const bytes = [];
  let total = 0;
  for (const st of strokes) {
    const pts = simplify(st.pts);
    const n = pts.length / 2;
    if (!n || total + n > MAX_POINTS) continue;
    total += n;
    bytes.push(st.c & 255, st.w & 255, n & 255, (n >> 8) & 255);
    for (const v of pts) bytes.push(Math.max(0, Math.min(255, Math.round(v))));
  }
  let bin = '';
  for (let i = 0; i < bytes.length; i += 4096) bin += String.fromCharCode(...bytes.slice(i, i + 4096));
  return btoa(bin);
}

/** 글자열 → 선들 (망가진 자료는 빈 그림) */
export function decodeStrokes(data) {
  try {
    const bin = atob(String(data || ''));
    const b = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    const out = [];
    let i = 0;
    while (i + 4 <= b.length) {
      const c = b[i];
      const w = b[i + 1];
      const n = b[i + 2] | (b[i + 3] << 8);
      i += 4;
      if (i + n * 2 > b.length) break;
      out.push({ c, w, pts: [...b.slice(i, i + n * 2)] });
      i += n * 2;
    }
    return out;
  } catch {
    return [];
  }
}

function paint(ctx, strokes, size) {
  if (!ctx) return;
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(0, 0, size, size);
  const k = size / 256;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const st of strokes) {
    ctx.strokeStyle = PALETTE[st.c] ?? PALETTE[0];
    ctx.lineWidth = (WIDTHS[st.w] ?? WIDTHS[1]) * k * 1.6;
    ctx.beginPath();
    const p = st.pts;
    ctx.moveTo(p[0] * k, p[1] * k);
    if (p.length === 2) ctx.lineTo(p[0] * k + 0.1, p[1] * k + 0.1);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i] * k, p[i + 1] * k);
    ctx.stroke();
  }
}

const SIZE = 512;

/** 보기 전용 그림 */
export function sketchView(data, { cls = '' } = {}) {
  const canvas = h('canvas', {
    class: `bk-canvas view ${cls}`,
    width: SIZE,
    height: SIZE,
    role: 'img',
    'aria-label': '친구의 그림',
  });
  paint(canvas.getContext?.('2d'), decodeStrokes(data), SIZE);
  return canvas;
}

/**
 * 그림판
 * @returns {{el: HTMLElement, toData(): string, count(): number, destroy(): void}}
 */
export function sketchPad({ onChange } = {}) {
  const canvas = h('canvas', {
    class: 'bk-canvas',
    width: SIZE,
    height: SIZE,
    'aria-label': '그림판 (손가락으로 그려요)',
  });
  const ctx = canvas.getContext?.('2d');
  const strokes = [];
  let color = 0;
  let width = 1;
  let cur = null;
  const redraw = () => paint(ctx, strokes, SIZE);
  const pos = (e) => {
    const r = canvas.getBoundingClientRect?.() ?? { left: 0, top: 0, width: 256, height: 256 };
    const w = r.width || 256;
    const hgt = r.height || 256;
    return [((e.clientX - r.left) / w) * 256, ((e.clientY - r.top) / hgt) * 256];
  };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault?.();
    canvas.setPointerCapture?.(e.pointerId);
    cur = { c: color, w: width, pts: pos(e) };
    strokes.push(cur);
    redraw();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!cur) return;
    const [x, y] = pos(e);
    const n = cur.pts.length;
    if (Math.hypot(x - cur.pts[n - 2], y - cur.pts[n - 1]) < 0.8) return;
    cur.pts.push(x, y);
    redraw();
  });
  const end = () => {
    if (!cur) return;
    cur = null;
    onChange?.(strokes.length);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', end);

  const swatches = h('div', { class: 'bk-swatches' });
  const drawTools = () => {
    clear(swatches);
    PALETTE.forEach((c, i) => {
      const b = h('button', {
        type: 'button',
        class: `bk-swatch c${i}${i === color ? ' on' : ''}`,
        'aria-label': `색 ${i + 1}`,
        'aria-pressed': String(i === color),
        onclick: () => {
          color = i;
          drawTools();
        },
      });
      swatches.append(b);
    });
    WIDTHS.forEach((_, i) =>
      swatches.append(
        h(
          'button',
          {
            type: 'button',
            class: `bk-width w${i}${i === width ? ' on' : ''}`,
            'aria-label': ['가는 선', '보통 선', '굵은 선'][i],
            'aria-pressed': String(i === width),
            onclick: () => {
              width = i;
              drawTools();
            },
          },
          h('span')
        )
      )
    );
    swatches.append(
      h(
        'button',
        {
          type: 'button',
          class: 'gm-chip small',
          onclick: () => {
            strokes.pop();
            redraw();
            onChange?.(strokes.length);
          },
        },
        '↩ 되돌리기'
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'gm-chip small',
          onclick: () => {
            strokes.length = 0;
            redraw();
            onChange?.(0);
          },
        },
        '🗑 지우기'
      )
    );
  };
  drawTools();
  redraw();
  return {
    el: h('div', { class: 'bk-pad' }, canvas, swatches),
    toData: () => encodeStrokes(strokes),
    count: () => strokes.length,
    /** 시험용: 선 하나 그리기 */
    addStroke(pts, c = 0, w = 1) {
      strokes.push({ c, w, pts });
      redraw();
      onChange?.(strokes.length);
    },
    destroy() {},
  };
}
