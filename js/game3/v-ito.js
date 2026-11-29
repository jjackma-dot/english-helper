// ① 앨리스 줄서기 화면 (피날레의 '용기 줄서기'도 같은 화면)

import { h, clear } from '../ui.js';
import { sfx } from '../game/sfx.js';
import { say } from '../game/voice.js';
import { THEMES, itoHelp, lineOf, quillLine, sortedIds } from './ito.js';
import { bi, chip, emojiOf, hintBox, nameOf, phrase, secret, put } from './kit.js';

/**
 * @param {object} ctx 화면 문맥
 * @param {{round: object, sub: () => object, finale?: boolean, roses?: () => number, title?: object}} o
 */
export function itoView(ctx, o) {
  const { plan } = ctx;
  const round = o.round;
  const th = THEMES[round.theme];
  const cardOf = Object.fromEntries(round.cards.map((c) => [c.id, c]));
  const K = round.cards.length;
  let picked = null;
  const hints = [];

  const head = h(
    'div',
    { class: 'bk-ito-head' },
    bi(th.ask, ctx.devLv, { big: true }),
    h(
      'div',
      { class: 'bk-scale' },
      h('span', null, `◀ ${th.low.en} (${th.low.ko})`),
      h('span', null, `${th.high.en} (${th.high.ko}) ▶`)
    )
  );

  // 내 카드 (사람마다, 한 폰에 여럿이면 눌러서 보기)
  const mine = h('div', { class: 'bk-mycards' });
  for (const p of ctx.local) {
    const cards = round.cards.filter((c) => c.owner === p);
    if (!cards.length) continue;
    put(
      mine,
      h(
        'div',
        { class: 'bk-mycard' },
        h('div', { class: 'bk-mycard-who' }, chip(plan, p)),
        secret(
          plan,
          p,
          () => {
            const box = h('div', { class: 'bk-numbox' });
            for (const c of cards) {
              const help = itoHelp(round.theme, c.num, plan.levels[p]);
              const hb = hintBox(help.hints, plan.levels[p], { easy: ctx.easy(p) });
              hints.push(hb);
              put(
                box,
                h(
                  'div',
                  { class: 'bk-num' },
                  h('b', { class: 'bk-bignum' }, String(c.num)),
                  h('span', { class: 'gm-ko' }, '이 숫자는 말하지 말고, 영어로 표현해요!'),
                  h(
                    'div',
                    { class: 'bk-near' },
                    ...help.near.map((x) => h('span', { class: 'gm-chip small' }, `${x.e} ${x.w}`))
                  ),
                  phrase('이렇게 말해요', help.frame, plan.levels[p]),
                  hb.el
                )
              );
            }
            return box;
          },
          { shared: ctx.shared, label: '숫자 카드' }
        ),
        o.finale ? null : ctx.helpBtn(p, '줄서기 힌트를 바로 보고 싶어요')
      )
    );
  }
  // 퀼의 카드
  const quills = round.cards.filter((c) => c.owner === -1);
  const quillBox = quills.length
    ? h(
        'div',
        { class: 'bk-quillcards' },
        ...quills.map((c) => {
          const t = quillLine(round.theme, c.num);
          return h(
            'div',
            { class: 'bk-quillcard' },
            h('span', { class: 'gm-emoji' }, '🪶'),
            h(
              'div',
              null,
              h('b', null, `Quill's card ${quills.length > 1 ? quills.indexOf(c) + 1 : ''}`),
              bi(t, ctx.devLv, { who: 'quill' })
            )
          );
        })
      )
    : null;

  const lineEl = h('div', { class: 'bk-line' });
  const tray = h('div', { class: 'bk-tray' });
  const status = h('div', { class: 'bk-ito-status', 'aria-live': 'polite' });
  const actions = h('div', { class: 'bk-actions' });

  const label = (c) =>
    h(
      'span',
      { class: 'bk-cardlabel' },
      h('span', { class: 'gm-emoji' }, emojiOf(plan, c.owner)),
      nameOf(plan, c.owner),
      round.cards.filter((x) => x.owner === c.owner).length > 1
        ? ` ${round.cards.filter((x) => x.owner === c.owner).indexOf(c) + 1}`
        : ''
    );

  function draw() {
    const sub = o.sub();
    const line = lineOf(sub, round);
    const placing = sub.phase === 'place';
    clear(lineEl);
    const order = sortedIds(round);
    line.forEach((id, i) => {
      const c = id ? cardOf[id] : null;
      const shown = !placing && i < sub.shown;
      const wrong = shown && i > 0 && line[i - 1] && cardOf[line[i - 1]] && c && c.num < cardOf[line[i - 1]].num;
      put(
        lineEl,
        h(
          'button',
          {
            type: 'button',
            class: `bk-slot${c ? ' full' : ''}${picked && c && picked === id ? ' picked' : ''}${shown ? ' shown' : ''}${wrong ? ' wrong' : ''}`,
            'data-slot': i,
            disabled: !placing,
            onclick: () => {
              if (!placing) return;
              if (picked) {
                ctx.act({ a: 'ito.place', card: picked, slot: i });
                sfx.tap?.();
                picked = null;
              } else if (c) picked = id;
              draw();
            },
          },
          h('small', null, i === 0 ? th.low.en : i === K - 1 ? th.high.en : `${i + 1}`),
          c ? label(c) : h('span', { class: 'bk-empty' }, '빈자리'),
          shown ? h('b', { class: 'bk-flip' }, String(c?.num ?? '')) : null
        )
      );
    });
    clear(tray);
    const off = round.cards.filter((c) => !(c.id in sub.slot));
    if (placing && off.length)
      put(
        tray,
        h('span', { class: 'gm-ko' }, '카드를 누르고, 놓을 자리를 눌러요:'),
        ...off.map((c) =>
          h(
            'button',
            {
              type: 'button',
              class: `gm-chip bk-traycard${picked === c.id ? ' on' : ''}${ctx.local.includes(c.owner) ? ' mine' : ''}`,
              'data-card': c.id,
              onclick: () => {
                picked = picked === c.id ? null : c.id;
                draw();
              },
            },
            label(c)
          )
        )
      );
    clear(status);
    clear(actions);
    if (placing) {
      const all = line.every(Boolean);
      put(
        status,
        h(
          'p',
          { class: 'gm-ko' },
          all
            ? '모두 놓았어요! 다 같이 맞는지 이야기하고 확정해요.'
            : '각자 영어로 말하고, 작은 것부터 줄을 세워요. 자리는 누구나 옮길 수 있어요.'
        ),
        phrase(
          '함께 쓰는 말',
          {
            en: "I think you're first. / Let's swap! / Mine is bigger.",
            ko: '네가 첫 번째 같아 / 바꾸자! / 내 게 더 커',
          },
          ctx.devLv
        )
      );
      put(
        actions,
        h(
          'button',
          {
            type: 'button',
            class: 'btn primary big',
            disabled: !all,
            onclick: () => {
              sfx.key?.();
              ctx.act({ a: 'ito.lock' });
            },
          },
          '🔒 이 줄로 확정!'
        )
      );
    } else if (sub.phase === 'reveal') {
      put(status, h('p', { class: 'bk-big' }, '두근두근… 하나씩 뒤집어요!'));
    } else {
      const ok = sub.mistakes === 0;
      if (!drawn.result) {
        drawn.result = true;
        ok ? sfx.win?.() : sfx.bad?.();
        say(ok ? 'Perfect! You lined up in the right order!' : 'Oh no! Some cards are in the wrong place.', 'queen');
      }
      put(
        status,
        h(
          'p',
          { class: `bk-big ${ok ? 'ok' : 'bad'}` },
          ok ? '🎉 Perfect line! 완벽한 줄!' : `😵 ${sub.mistakes}곳이 틀렸어요`
        ),
        ok
          ? null
          : h(
              'p',
              { class: 'gm-ko' },
              `맞는 순서: ${order.map((id) => `${emojiOf(plan, cardOf[id].owner)}${cardOf[id].num}`).join(' < ')}`
            ),
        o.roses ? h('p', { class: 'bk-roses' }, `남은 장미 ${'🌹'.repeat(o.roses())}`) : null
      );
      put(
        actions,
        h(
          'button',
          {
            type: 'button',
            class: 'btn primary big',
            onclick: () => ctx.act(o.finale ? { a: 'fin.next' } : { a: 'ito.next' }),
          },
          o.finale ? '다음으로' : o.last ? '책 마무리하기' : '다음 판!'
        )
      );
    }
  }
  const drawn = { result: false };
  draw();

  const el = h(
    'div',
    { class: 'bk-ito' },
    head,
    mine,
    quillBox,
    h('div', { class: 'bk-linebox' }, h('b', { class: 'bk-sub' }, `줄 (${K}칸)`), lineEl, tray),
    status,
    actions
  );
  return {
    el,
    update() {
      draw();
    },
    destroy() {
      for (const hb of hints) hb.destroy();
    },
  };
}
