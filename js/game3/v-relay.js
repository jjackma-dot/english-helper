// ④ 80일간의 세계일주 — 전보 릴레이 화면: 그리기 / 그림 보고 쓰기 / 앨범.
// 폰을 넘기지 않아도 그림과 문장이 다음 사람 폰으로 간다(방장이 차례를 정한다).

import { h, clear } from '../ui.js';
import { sfx } from '../game/sfx.js';
import { levelRank } from '../game/logic.js';
import { KEY_HINT, chainFor, survived, telegramOf, tilesFor, workerOf } from './relay.js';
import { sketchPad, sketchView } from './sketch.js';
import { bi, chip, countdown, nameOf, secret, starRow, put } from './kit.js';

const CITIES = ['London', 'Suez', 'Bombay', 'Hong Kong', 'San Francisco', 'New York'];

export function relayView(ctx) {
  const { plan } = ctx;
  const R = plan.relay;
  const ch = () => ctx.s.ch;
  const phase = ch().phase;
  const root = h('div', { class: 'bk-relay' });
  const stops = [];

  if (phase === 'ready') {
    put(
      root,
      h('div', { class: 'bk-head' }, h('b', null, '✉️ Telegram Relay'), h('small', null, '지구 한 바퀴 전보 릴레이')),
      bi(
        R.solo
          ? {
              en: "Look at Quill's picture telegrams and write what you see!",
              ko: '퀼이 그림으로 보낸 전보 세 장을 보고 영어 문장으로 써요. 원래 낱말을 많이 맞힐수록 우표를 받아요!',
            }
          : {
              en: 'Draw your secret telegram. Then write what you see in your friend’s picture!',
              ko: `내 비밀 전보를 그림으로 그려요 → 그림이 옆 사람에게 가요 → 받은 그림을 보고 문장을 써요 → … ${R.steps}단계 뒤에 앨범으로 봐요. 마지막 문장에 원래 낱말이 살아남으면 우표!`,
            },
        ctx.devLv
      ),
      R.solo ? null : h('p', { class: 'gm-ko' }, `경로: ${CITIES.slice(0, R.steps + 1).join(' → ')}`),
      h('button', { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'rel.go' }) }, '🎈 출발!')
    );
    return { el: root };
  }

  if (phase === 'album') return albumView(ctx, root);

  // 작업 단계
  const step = ch().step;
  const kind = R.kinds[step];
  const cd = countdown(ch().until, ctx.now, { label: '⏱️ ' });
  stops.push(cd.stop);
  put(
    root,
    h(
      'div',
      { class: 'bk-head' },
      h('b', null, kind === 'draw' ? `✏️ Step ${step + 1}: Draw it!` : `📝 Step ${step + 1}: Write it!`),
      h(
        'small',
        null,
        `${kind === 'draw' ? '그림으로 그려요' : '그림을 보고 영어로 써요'} · ${step + 1}/${R.steps}${R.solo ? '' : ` · ${CITIES[step]} → ${CITIES[step + 1]}`}`
      )
    ),
    cd.el
  );
  const status = h('div', { class: 'bk-relay-status' });
  const works = [];
  for (const p of ctx.local) {
    const c = R.solo ? 0 : chainFor(p, step, plan.n);
    if (!R.solo && workerOf(c, step, plan.n) !== p) continue;
    const slot = h('div', { class: 'bk-work' });
    const w = { p, c, slot, sent: false, pad: null, text: () => '' };
    works.push(w);
    put(root, h('section', { class: 'bk-workbox' }, h('div', { class: 'bk-station-who' }, chip(plan, p)), slot));
  }
  put(root, status);

  const send = (w) => {
    if (w.sent || ch().items[w.c]?.[step]) return;
    w.sent = true;
    if (kind === 'draw') {
      const id = `${ctx.s.code}:${w.c}:${step}`;
      ctx.putBlob(id, w.pad?.toData() ?? '');
      ctx.act({ a: 'rel.sub', p: w.p, s: step, blob: id });
    } else ctx.act({ a: 'rel.sub', p: w.p, s: step, text: w.text() });
    sfx.ok?.();
    drawStatus();
  };

  function source(w) {
    if (R.solo) {
      const tg = telegramOf(plan, 0, step);
      return h(
        'div',
        { class: 'bk-scene' },
        h('span', { class: 'bk-sceneart', 'aria-label': '퀼의 그림 전보' }, tg.scene),
        h('small', null, "Quill's picture telegram")
      );
    }
    if (step === 0) {
      const tg = telegramOf(plan, w.c);
      return h(
        'div',
        { class: 'bk-telegram' },
        h('small', null, '📜 내 비밀 전보 — 이 문장을 그려요 (글자는 쓰지 말기!)'),
        bi({ en: tg.en, ko: tg.ko }, plan.levels[w.p])
      );
    }
    const prev = ch().items[w.c]?.[step - 1];
    if (!prev || prev.empty)
      return h('p', { class: 'bk-telegram' }, '앞 사람이 시간 안에 못 냈어요. 상상해서 자유롭게!');
    if (prev.kind === 'write')
      return h(
        'div',
        { class: 'bk-telegram' },
        h('small', null, '📜 받은 전보 — 이 문장을 그려요'),
        h('p', { class: 'gm-en big', lang: 'en' }, prev.text || '…')
      );
    const data = ctx.blob(prev.blob);
    if (data === undefined) {
      ctx.need([prev.blob]);
      return h('p', { class: 'bk-wait' }, '⏳ 그림을 받는 중…');
    }
    return h('div', { class: 'bk-received' }, h('small', null, '🖼️ 받은 그림 — 무엇을 그렸을까요?'), sketchView(data));
  }

  function writer(w) {
    const lv = plan.levels[w.p];
    const useTiles = levelRank(lv) <= 1 || ctx.easy(w.p);
    if (useTiles) {
      const words = [];
      const out = h('p', { class: 'bk-built', lang: 'en' });
      const draw = () => (out.textContent = words.length ? `${words.join(' ')}.` : '낱말을 눌러 문장을 만들어요');
      w.text = () => (words.length ? `${words.join(' ')}.` : '');
      const tiles = h(
        'div',
        { class: 'bk-tiles' },
        ...tilesFor(lv).map((t) =>
          h(
            'button',
            {
              type: 'button',
              class: 'gm-chip small bk-tile',
              'data-tile': t,
              onclick: () => (words.push(t), sfx.tap?.(), draw()),
            },
            t
          )
        )
      );
      draw();
      return h(
        'div',
        null,
        out,
        h(
          'div',
          { class: 'bk-actions' },
          h('button', { type: 'button', class: 'gm-chip', onclick: () => (words.pop(), draw()) }, '⌫ 하나 지우기'),
          h('button', { type: 'button', class: 'gm-chip', onclick: () => ((words.length = 0), draw()) }, '처음부터')
        ),
        tiles
      );
    }
    const area = h('textarea', {
      class: 'sp-type bk-write',
      rows: 2,
      lang: 'en',
      maxlength: 160,
      placeholder: 'A … is … in/on …',
      autocapitalize: 'sentences',
      spellcheck: 'false',
    });
    w.text = () => area.value.trim();
    return h('div', null, bi(KEY_HINT, lv, { read: false }), area);
  }

  function build(w) {
    const done = Boolean(ch().items[w.c]?.[step]);
    clear(w.slot);
    if (done || w.sent) {
      put(w.slot, h('p', { class: 'bk-done' }, '✓ 보냈어요! 다른 사람을 기다려요.'));
      return;
    }
    const render = () => {
      const box = h('div', { class: 'bk-workin' }, source(w));
      if (kind === 'draw') {
        w.pad = sketchPad();
        put(box, w.pad.el);
      } else put(box, writer(w));
      put(box, h('button', { type: 'button', class: 'btn primary big bk-send', onclick: () => send(w) }, '📨 보내기'));
      return box;
    };
    put(w.slot, secret(plan, w.p, render, { shared: ctx.shared, label: kind === 'draw' ? '그릴 전보' : '받은 그림' }));
  }
  works.forEach(build);

  function drawStatus() {
    clear(status);
    const wait = plan.relay.solo
      ? []
      : [...Array(plan.n).keys()].filter((p) => !ch().items[chainFor(p, step, plan.n)]?.[step]);
    if (wait.length)
      put(
        status,
        h('p', { class: 'bk-wait' }, '⏳ 아직 그리는/쓰는 중: ', ...wait.map((p) => chip(plan, p, { level: false })))
      );
  }
  drawStatus();

  // 시간이 거의 다 되면 지금까지 한 것을 저절로 보낸다
  const auto = setInterval(() => {
    if (ch().phase !== 'work' || ch().step !== step) return;
    if (ch().until - ctx.now() < 1500) for (const w of works) send(w);
  }, 500);
  stops.push(() => clearInterval(auto));

  return {
    el: root,
    update() {
      if (ch().phase !== 'work' || ch().step !== step) return;
      for (const w of works) {
        const prev = ch().items[w.c]?.[step - 1];
        // 기다리던 그림이 도착하면 다시 그린다 (아직 아무것도 안 했을 때만)
        if (
          !w.sent &&
          step > 0 &&
          prev?.kind === 'draw' &&
          w.slot.querySelector?.('.bk-wait') &&
          ctx.blob(prev.blob) !== undefined
        )
          build(w);
      }
      drawStatus();
    },
    destroy: () => stops.forEach((s) => s()),
  };
}

function albumView(ctx, root) {
  const { plan } = ctx;
  const R = plan.relay;
  const ch = ctx.s.ch;
  const { c, s } = ch.album;
  if (R.solo) {
    const keys = survived(plan, ch, 0);
    put(root, h('div', { class: 'bk-head' }, h('b', null, '📒 Album'), h('small', null, '퀼의 그림 전보와 내 문장')));
    R.chains[0].tgs.forEach((tg, i) => {
      const it = ch.items[0]?.[i];
      put(
        root,
        h(
          'div',
          { class: 'bk-albumrow' },
          h('span', { class: 'bk-sceneart small' }, tg.scene),
          h('p', { class: 'gm-en', lang: 'en' }, it?.text || '(빈칸)'),
          h(
            'p',
            { class: 'gm-ko' },
            `원래 전보: ${tg.en} · 살아남은 낱말 ${keys[i].length}/3 ${keys[i].map((k) => `✉️${k}`).join(' ')}`
          )
        )
      );
    });
    put(
      root,
      h(
        'button',
        { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'rel.chain', c: 0 }) },
        '책 마무리하기'
      )
    );
    return { el: root };
  }
  const owner = R.chains[c].owner;
  const tg = R.chains[c].tg;
  put(
    root,
    h(
      'div',
      { class: 'bk-head' },
      h('b', null, `📒 Album ${c + 1}/${R.chains.length}`),
      h('small', null, '전보가 지구를 한 바퀴 돌았어요!')
    ),
    h('p', { class: 'gm-ko' }, chip(plan, owner), '의 전보예요. 주인이 소리 내어 읽어 주세요!')
  );
  const list = h('div', { class: 'bk-album' });
  let pending = [];
  const draw = () => {
    clear(list);
    pending = [];
    put(
      list,
      h('div', { class: 'bk-albumrow orig' }, h('small', null, '📜 처음 전보'), bi({ en: tg.en, ko: tg.ko }, ctx.devLv))
    );
    for (let i = 0; i <= s && i < R.steps; i++) {
      const it = ch.items[c]?.[i];
      const by = it?.by ?? workerOf(c, i, plan.n);
      let body;
      if (!it || it.empty) body = h('p', { class: 'gm-ko' }, '(시간 안에 못 냈어요)');
      else if (it.kind === 'write') body = h('p', { class: 'gm-en big', lang: 'en' }, it.text || '…');
      else {
        const data = ctx.blob(it.blob);
        if (data === undefined) {
          pending.push(it.blob);
          body = h('p', { class: 'bk-wait' }, '⏳ 그림을 받는 중…');
        } else body = sketchView(data);
      }
      put(
        list,
        h(
          'div',
          { class: 'bk-albumrow' },
          h('small', null, `${CITIES[i + 1]} · `, chip(plan, by, { level: false })),
          body
        )
      );
    }
    if (pending.length) ctx.need(pending);
  };
  draw();
  put(root, list);
  if (s < R.steps - 1)
    put(
      root,
      h(
        'button',
        { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'rel.flip', c, s }) },
        '다음 장면 보기 ▶'
      )
    );
  else {
    const keys = survived(plan, ch, c);
    sfx.collect?.();
    put(
      root,
      h('p', { class: 'bk-big' }, `✉️ 살아남은 낱말: ${keys.length}/3`),
      h('p', { class: 'gm-ko' }, tg.keys.map(([k]) => (keys.includes(k) ? `✅ ${k}` : `❌ ${k}`)).join('  ')),
      starRow(keys.length, 3),
      h(
        'button',
        { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'rel.chain', c }) },
        c + 1 >= R.chains.length ? '책 마무리하기' : '다음 전보'
      )
    );
  }
  return {
    el: root,
    update() {
      if (pending.some((id) => ctx.blob(id) !== undefined)) draw();
    },
  };
}

export { nameOf };
