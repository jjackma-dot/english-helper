// ② 보물섬 폭풍 갑판 화면: 내 명령(외칠 것) + 내 조종판. 셋째 판은 '한 배 네 손' 바다 지도.
// 피날레의 잉크 폭풍도 같은 화면(finale=true).

import { h, clear } from '../ui.js';
import { sfx } from '../game/sfx.js';
import { say } from '../game/voice.js';
import { levelRank } from '../game/logic.js';
import { COLOR_KO, DIR_KO, blotted, dirsOf, swState } from './ship.js';
import { ARROW, mazeArt } from './art.js';
import { bi, chip, nameOf, phrase, timeBar, put } from './kit.js';

const BRIEF = [
  {
    en: 'Read your order and shout it to the right friend! When the order is done, a new one comes.',
    ko: '내 명령을 읽고 그 장치가 있는 친구에게 외쳐요! 해내면 새 명령이 와요. 시간 안에 못 하면 배가 다쳐요.',
  },
  {
    en: 'Watch out! Ink will cover some names. Then say the color and the place: "the red one on the left!"',
    ko: '조심! 잉크가 장치 이름을 가려요. 그땐 색과 자리로 말해요: "the red one on the left!"',
  },
  {
    en: 'Four hands, one ship! Each of you moves the ship in only one direction. Talk and reach the island!',
    ko: '한 배 네 손! 각자 한 방향만 움직일 수 있어요. "Go up! Stop! Left!" 하고 말하며 섬까지 가요. 암초는 피해요.',
  },
];

/**
 * @param {object} ctx
 * @param {{sub: () => object, round: number, finale?: boolean, phase: () => string}} o
 */
export function shipView(ctx, o) {
  const { plan } = ctx;
  const phase = o.phase();
  const stops = [];
  if (phase === 'brief') {
    const b = BRIEF[o.round];
    return {
      el: h(
        'div',
        { class: 'bk-ship brief' },
        h(
          'div',
          { class: 'bk-head' },
          h('b', null, o.round < 2 ? `⛈️ Storm ${o.round + 1}` : '🧭 Four Hands, One Ship'),
          h('small', null, `${o.round + 1} / 3`)
        ),
        bi(b, ctx.devLv),
        o.round < 2 ? panelsPreview() : null,
        h('button', { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'ship.go' }) }, '⚓ 출발!')
      ),
    };
  }
  function panelsPreview() {
    return h(
      'div',
      { class: 'bk-preview' },
      ...ctx.local.map((p) => {
        const pn = plan.ship.panels[p];
        return h(
          'p',
          { class: 'gm-ko' },
          chip(plan, p, { level: false }),
          ` ${pn.emoji} ${pn.name.en}(${pn.name.ko}) 조종판: `,
          pn.controls.map((c) => `${c.emoji} ${c.label}`).join(' · ')
        );
      })
    );
  }

  const root = h('div', { class: 'bk-ship' });
  const isMaze = !o.finale && o.round === 2;

  if (phase === 'end') {
    const sub = o.sub();
    const ok = sub.ok;
    ok ? sfx.win?.() : sfx.bad?.();
    say(ok ? (isMaze ? 'Land ho! We made it!' : 'Well done, crew!') : 'The storm was too strong this time.', 'captain');
    put(
      root,
      h(
        'p',
        { class: `bk-big ${ok ? 'ok' : 'bad'}` },
        ok
          ? isMaze
            ? '🏝️ Land ho! 섬에 닿았어요!'
            : '🎉 Well done, crew! 폭풍을 이겼어요!'
          : '🌊 이번엔 폭풍이 너무 셌어요…'
      ),
      isMaze
        ? h('p', { class: 'gm-ko' }, `움직인 횟수 ${sub.moves} · 암초에 부딪힘 ${sub.bumps}`)
        : h('p', { class: 'gm-ko' }, `해낸 명령 ${sub.done}/${sub.need} · 배 상태 ${sub.hull}%`),
      h(
        'button',
        {
          type: 'button',
          class: 'btn primary big',
          onclick: () => ctx.act({ a: o.finale ? 'fin.next' : 'ship.next' }),
        },
        o.finale || o.round === 2 ? '다음으로' : '다음 폭풍!'
      )
    );
    return { el: root };
  }

  if (isMaze) return mazeView(ctx, o, root);

  // 폭풍 판
  const hud = h('div', { class: 'bk-hud' });
  const hullFill = h('span', { class: 'bk-barfill hull' });
  const doneFill = h('span', { class: 'bk-barfill done' });
  const doneCount = h('b', { class: 'bk-donecount' });
  const sub0 = o.sub();
  const tb = timeBar(sub0.until - (o.finale ? 45000 : 60000), sub0.until, ctx.now);
  stops.push(tb.stop);
  put(
    hud,
    h('div', { class: 'bk-hudrow' }, h('span', null, '🛳️ 배'), h('div', { class: 'bk-bar' }, hullFill)),
    h('div', { class: 'bk-hudrow' }, h('span', null, '✅ 명령'), h('div', { class: 'bk-bar' }, doneFill), doneCount),
    h('div', { class: 'bk-hudrow' }, h('span', null, '⏱️'), tb.el)
  );
  put(root, hud);
  const seats = ctx.local.map((p) => {
    const orderBox = h('div', { class: 'bk-order' });
    const panelBox = h('div', { class: 'bk-panel' });
    const sec = h(
      'section',
      { class: 'bk-station' },
      h(
        'div',
        { class: 'bk-station-who' },
        chip(plan, p),
        h('span', null, `${plan.ship.panels[p].emoji} ${plan.ship.panels[p].name.en}`)
      ),
      orderBox,
      panelBox
    );
    put(root, sec);
    return { p, orderBox, panelBox, lastOrder: undefined, bars: [] };
  });
  put(root, ctx.helpBtn(ctx.local[0], '명령 시간을 늘려 주세요'));

  const lastFlash = { id: null };
  function drawOrder(seat, sub) {
    const o2 = sub.orders[seat.p];
    if (seat.lastOrder === (o2?.id ?? null)) return;
    seat.lastOrder = o2?.id ?? null;
    for (const s of seat.bars) s();
    seat.bars = [];
    clear(seat.orderBox);
    if (!o2) {
      put(seat.orderBox, h('p', { class: 'bk-wait' }, '⏳ 새 명령을 기다려요…'));
      return;
    }
    const lv = plan.levels[seat.p];
    const bar = timeBar(o2.at, o2.until, ctx.now);
    seat.bars.push(bar.stop);
    const toSelf = o2.to === seat.p;
    put(
      seat.orderBox,
      h(
        'div',
        { class: 'bk-order-to' },
        '📣 외쳐요 → ',
        toSelf ? h('b', null, '내 조종판!') : chip(plan, o2.to, { level: false })
      ),
      h('p', { class: 'bk-order-en', lang: 'en' }, o2.text.en),
      levelRank(lv) <= 1
        ? h('p', { class: 'gm-ko' }, `${o2.text.ko} (${COLOR_KO[o2.color] ?? ''} ${o2.emoji})`)
        : h('p', { class: 'gm-ko bk-soft' }, `${o2.emoji} ${COLOR_KO[o2.color] ?? ''}`),
      bar.el
    );
    if (ctx.prefs.autoRead && ctx.local.length === 1 && levelRank(lv) === 0) say(o2.text.en, 'captain', { slow: true });
  }

  const pressFx = new Map();
  function control(p, c, sub) {
    const v = sub.ctl[p][c.id];
    const hide = blotted(sub, p, ctx.now());
    const name = hide ? '??? 🫧' : c.label;
    const send = (val) => {
      sfx.tap?.();
      ctx.act({ a: 'ship.ctl', p, c: c.id, v: val });
    };
    const head = h(
      'div',
      { class: 'bk-ctl-name' },
      h('span', { class: 'gm-emoji' }, c.emoji),
      h('b', { lang: 'en' }, name)
    );
    let body;
    if (c.kind === 'btn') {
      body = h(
        'button',
        {
          type: 'button',
          class: 'bk-push',
          'data-ctl': c.id,
          onclick: (e) => {
            send(null);
            const btnEl = e.currentTarget;
            btnEl.classList.add('hit');
            pressFx.set(
              c.id,
              setTimeout(() => btnEl.classList.remove('hit'), 160)
            );
          },
        },
        'PUSH'
      );
    } else if (c.kind === 'sw') {
      body = h(
        'button',
        {
          type: 'button',
          class: `bk-switch${v ? ' on' : ''}`,
          'data-ctl': c.id,
          'aria-pressed': String(Boolean(v)),
          onclick: () => send(!v),
        },
        swState(c, Boolean(v)).toUpperCase()
      );
    } else if (c.kind === 'dial') {
      body = h(
        'div',
        { class: 'bk-dial', 'data-ctl': c.id },
        ...[1, 2, 3, 4, 5].map((n) =>
          h(
            'button',
            {
              type: 'button',
              class: `bk-dialn${v === n ? ' on' : ''}`,
              'data-v': n,
              onclick: () => v !== n && send(n),
            },
            String(n)
          )
        )
      );
    } else {
      body = h(
        'div',
        { class: 'bk-lever', 'data-ctl': c.id },
        ...[
          [2, 'UP'],
          [1, 'MID'],
          [0, 'DOWN'],
        ].map(([n, t]) =>
          h(
            'button',
            {
              type: 'button',
              class: `bk-levern${v === n ? ' on' : ''}`,
              'data-v': n,
              onclick: () => v !== n && send(n),
            },
            t
          )
        )
      );
    }
    return h('div', { class: `bk-ctl c-${c.color}${hide ? ' blot' : ''}` }, head, body);
  }
  function drawPanel(seat, sub) {
    const key = JSON.stringify([sub.ctl[seat.p], blotted(sub, seat.p, ctx.now())]);
    if (seat.panelKey === key) return;
    seat.panelKey = key;
    put(clear(seat.panelBox), ...plan.ship.panels[seat.p].controls.map((c) => control(seat.p, c, sub)));
  }
  function draw() {
    const sub = o.sub();
    if (!sub || sub.phase !== 'run') return;
    hullFill.style.width = `${sub.hull}%`;
    hullFill.classList.toggle('warn', sub.hull < 40);
    doneFill.style.width = `${Math.min(100, (sub.done / sub.need) * 100)}%`;
    doneCount.textContent = `${sub.done}/${sub.need}`;
    for (const seat of seats) {
      drawOrder(seat, sub);
      drawPanel(seat, sub);
    }
    if (sub.last && sub.last.id !== lastFlash.id) {
      lastFlash.id = sub.last.id;
      if (sub.last.ok) sfx.ok?.();
      else sfx.bad?.();
    }
  }
  draw();
  const blotTimer = setInterval(draw, 700); // 잉크가 걷히는 때를 다시 그린다
  stops.push(() => clearInterval(blotTimer));
  return {
    el: root,
    update: draw,
    destroy() {
      for (const s of stops) s();
      for (const seat of seats) for (const s of seat.bars) s();
    },
  };
}

function mazeView(ctx, o, root) {
  const { plan } = ctx;
  const mapBox = h('div', { class: 'bk-mapbox' });
  const sub0 = o.sub();
  const tb = timeBar(sub0.until - 80000, sub0.until, ctx.now);
  put(root, h('div', { class: 'bk-hudrow' }, h('span', null, '⏱️'), tb.el), mapBox);
  const pads = h('div', { class: 'bk-arrows' });
  for (const p of ctx.local) {
    const dirs = dirsOf(p, plan.n);
    put(
      pads,
      h(
        'div',
        { class: 'bk-arrowset' },
        chip(plan, p, { level: false }),
        ...dirs.map((d) =>
          h(
            'button',
            {
              type: 'button',
              class: 'bk-arrow',
              'data-dir': d,
              onclick: () => {
                sfx.tap?.();
                ctx.act({ a: 'ship.move', p, d });
              },
            },
            ARROW[d],
            h('small', { lang: 'en' }, d.toUpperCase())
          )
        )
      )
    );
  }
  put(
    root,
    pads,
    phrase(
      '외칠 말',
      { en: 'Go up! / Go left two! / Stop! / Wait for me!', ko: '위로! / 왼쪽으로 두 칸! / 멈춰! / 기다려!' },
      ctx.devLv
    ),
    h(
      'p',
      { class: 'gm-ko' },
      '내가 맡은 방향: ',
      ctx.local
        .map(
          (p) =>
            `${nameOf(plan, p)} ${dirsOf(p, plan.n)
              .map((d) => DIR_KO[d])
              .join('·')}`
        )
        .join(' / '),
      '. 다른 방향은 친구에게 말해서 움직여 달라고 해요!'
    )
  );
  let lastBump = 0;
  function draw() {
    const sub = o.sub();
    if (!sub) return;
    put(clear(mapBox), mazeArt(plan.ship.maze, sub.pos, { trail: sub.trail, bump: sub.bumps > lastBump }));
    if (sub.bumps > lastBump) {
      lastBump = sub.bumps;
      sfx.bad?.();
    }
  }
  draw();
  return { el: root, update: draw, destroy: () => tb.stop() };
}
