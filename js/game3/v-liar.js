// ⑤ 피노키오 — 거짓말 인형극 화면: 내 카드(낱말 또는 '잉크 인형') → 차례대로 한 문장 → 비밀 지목 → 3·2·1 공개.

import { h, clear } from '../ui.js';
import { sfx } from '../game/sfx.js';
import { say } from '../game/voice.js';
import { CATEGORIES, FRAMES, PUPPETS, REVEAL_WAIT, liarHints, liarWord } from './liar.js';
import { bi, chip, hintBox, nameOf, phrase, secret, put } from './kit.js';
import { byLv } from './util.js';

export function liarView(ctx) {
  const { plan } = ctx;
  const L = plan.liar;
  const ch = () => ctx.s.ch;
  const round = L.rounds[ch().r];
  const phase = ch().phase;
  const cat = CATEGORIES[round.cat];
  const root = h('div', { class: 'bk-liar' });
  const stops = [];
  put(
    root,
    h(
      'div',
      { class: 'bk-head' },
      h('b', null, `🎭 Round ${ch().r + 1}/${L.rounds.length}: ${cat.e} ${cat.name.en}`),
      h('small', null, `${cat.name.ko} · ${L.npc ? '거짓말 인형을 찾아요' : '잉크 인형을 찾아요'}`)
    )
  );

  const myCard = (p) => {
    const isSpy = !L.npc && round.spy === p;
    const lv = plan.levels[p];
    return secret(
      plan,
      p,
      () => {
        if (isSpy)
          return h(
            'div',
            { class: 'bk-role spy' },
            h('b', { class: 'bk-big' }, '🫧 You are the INK PUPPET!'),
            h(
              'p',
              { class: 'gm-ko' },
              `나는 잉크 인형! 비밀 낱말을 몰라요. 주제는 "${cat.name.ko}"예요. 들키지 않게 친구들 말을 듣고 비슷하게 말해요.`
            ),
            h('div', { class: 'bk-frames' }, ...byLv(FRAMES, lv).map((t) => bi(t, lv)))
          );
        const x = liarWord(round.cat, round.word);
        return h(
          'div',
          { class: 'bk-role' },
          h(
            'div',
            { class: 'bk-mword' },
            h('span', { class: 'bk-memoji' }, x.e),
            h('b', { lang: 'en' }, x.w.toUpperCase())
          ),
          h(
            'p',
            { class: 'gm-ko' },
            `비밀 낱말: ${x.ko} (주제: ${cat.name.ko}). 너무 쉽게 알려 주면 잉크 인형도 알아채요!`
          ),
          h('div', { class: 'bk-frames' }, ...byLv(FRAMES, lv).map((t) => bi(t, lv)))
        );
      },
      { shared: ctx.shared, label: '인형 카드' }
    );
  };

  if (phase === 'ready') {
    put(
      root,
      bi(
        L.npc
          ? {
              en: 'Three puppets say one sentence each. One puppet is talking about a different word. Find the liar puppet!',
              ko: '인형 셋이 한 문장씩 말해요. 그중 하나는 다른 낱말 이야기를 해요. 거짓말 인형을 찾아요!',
            }
          : {
              en: 'Everyone gets the secret word except the ink puppet. Say one sentence each, two times around. Then point!',
              ko: '잉크 인형만 낱말을 몰라요. 화면 순서대로 한 사람씩 한 문장, 두 바퀴 돌고 나서 각자 폰으로 몰래 지목해요.',
            },
        ctx.devLv
      ),
      h(
        'button',
        { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'liar.go' }) },
        '🎬 막을 올려요!'
      )
    );
    return { el: root };
  }

  if (phase === 'talk') {
    const list = h('div', { class: 'bk-order-list' });
    const mine = h('div', { class: 'bk-mycards' });
    for (const p of ctx.local) put(mine, h('div', { class: 'bk-mycard' }, chip(plan, p), myCard(p)));
    const turnBox = h('div', { class: 'bk-turn' });
    put(root, mine, list, turnBox);
    let hb = null;
    let lastI = -1;
    const draw = () => {
      const c = ch();
      if (c.phase !== 'talk') return;
      const i = c.lap * plan.n + c.speaker;
      put(
        clear(list),
        h('b', { class: 'bk-sub' }, `${c.lap + 1}바퀴째`),
        ...round.order.map((p, k) =>
          h(
            'span',
            { class: `bk-turnchip${k === c.speaker ? ' now' : k < c.speaker ? ' done' : ''}` },
            chip(plan, p, { level: false })
          )
        )
      );
      if (i === lastI) return;
      lastI = i;
      hb?.destroy();
      clear(turnBox);
      const who = round.order[c.speaker];
      if (ctx.local.includes(who)) {
        hb = hintBox(liarHints(round, who, plan.levels[who]), plan.levels[who], { easy: ctx.easy(who) });
        put(
          turnBox,
          h('p', { class: 'bk-big' }, `🎤 ${nameOf(plan, who)} 차례! 한 문장 말해요`),
          hb.el,
          h(
            'button',
            { type: 'button', class: 'btn primary big', onclick: () => (sfx.ok?.(), ctx.act({ a: 'liar.said', i })) },
            '✓ 말했어요'
          ),
          ctx.helpBtn(who, '말할 문장을 바로 보고 싶어요')
        );
      } else put(turnBox, h('p', { class: 'bk-big' }, '👂 ', chip(plan, who, { level: false }), ' 의 말을 잘 들어요!'));
    };
    draw();
    return { el: root, update: draw, destroy: () => hb?.destroy() };
  }

  if (phase === 'vote') {
    const box = h('div', { class: 'bk-votes' });
    put(root, box);
    const draw = () => {
      const c = ch();
      if (c.phase !== 'vote') return;
      clear(box);
      if (L.npc) {
        put(
          box,
          h(
            'p',
            { class: 'gm-ko' },
            `비밀 낱말은 "${liarWord(round.cat, round.word).e} ${round.word}"예요. 인형들의 말을 듣고, 다른 낱말 이야기를 하는 인형을 골라요.`
          ),
          ...PUPPETS.map((pp, k) =>
            h(
              'div',
              { class: 'bk-puppet' },
              h('span', { class: 'gm-emoji big' }, pp.e),
              h('div', null, h('b', null, pp.name), bi({ en: round.lines[k], ko: '' }, ctx.devLv, { who: 'pinocchio' }))
            )
          ),
          c.again ? h('p', { class: 'gm-msg bad' }, '서로 다르게 골랐어요! 이야기해 보고 다시 골라요.') : null
        );
      }
      for (const p of ctx.local) {
        const voted = c.votes[p] !== undefined;
        const targets = L.npc ? [0, 1, 2] : [...Array(plan.n).keys()].filter((t) => t !== p);
        const render = () =>
          h(
            'div',
            { class: 'bk-votebtns' },
            ...targets.map((t) =>
              h(
                'button',
                {
                  type: 'button',
                  class: 'btn bk-votebtn',
                  'data-t': t,
                  onclick: () => {
                    sfx.key?.();
                    ctx.act({ a: 'liar.vote', p, t });
                  },
                },
                L.npc ? `${PUPPETS[t].e} ${PUPPETS[t].name}` : chip(plan, t, { level: false })
              )
            )
          );
        put(
          box,
          h(
            'div',
            { class: 'bk-voter' },
            h('b', null, chip(plan, p, { level: false }), voted ? ' ✓ 골랐어요 (비밀)' : ' 누가 잉크 인형일까요?'),
            voted ? null : secret(plan, p, render, { shared: ctx.shared, label: '비밀 지목' })
          )
        );
      }
      const wait = [...Array(plan.n).keys()].filter((p) => c.votes[p] === undefined);
      if (wait.length)
        put(
          box,
          h('p', { class: 'bk-wait' }, '⏳ 아직 고르는 중: ', ...wait.map((p) => chip(plan, p, { level: false })))
        );
      put(box, phrase('고르기 전에', { en: "I think it's ___ because ___.", ko: '___ 같아, 왜냐하면 ___' }, ctx.devLv));
    };
    draw();
    return { el: root, update: draw };
  }

  if (phase === 'reveal') {
    const box = h('div', { class: 'bk-reveal' });
    put(root, box);
    const tick = () => {
      const c = ch();
      const left = Math.ceil((c.at + REVEAL_WAIT - 1200 - ctx.now()) / 1000);
      clear(box);
      if (left > 0) put(box, h('p', { class: 'bk-count3' }, String(left)));
      else {
        const acc = c.accused;
        put(
          box,
          h(
            'p',
            { class: 'bk-big' },
            acc === null ? '표가 갈렸어요!' : L.npc ? `👉 ${PUPPETS[acc].e} ${PUPPETS[acc].name}` : '👉 ',
            acc !== null && !L.npc ? chip(plan, acc, { level: false }) : null
          ),
          h(
            'p',
            { class: 'gm-ko' },
            Object.entries(c.count || {})
              .map(([t, k]) => `${L.npc ? PUPPETS[t].name : nameOf(plan, Number(t))} ${k}표`)
              .join(' · ')
          )
        );
      }
    };
    tick();
    const t = setInterval(tick, 250);
    sfx.drum?.() ?? sfx.tick?.();
    return { el: root, destroy: () => clearInterval(t) };
  }

  if (phase === 'guess') {
    const spy = round.spy;
    if (ctx.local.includes(spy))
      put(
        root,
        h('p', { class: 'bk-big' }, '😱 들켰어요! 마지막 기회: 비밀 낱말을 맞히면 빠져나가요!'),
        h(
          'div',
          { class: 'bk-options' },
          ...round.options.map((w) =>
            h(
              'button',
              {
                type: 'button',
                class: 'btn big bk-option',
                'data-opt': w,
                onclick: () => ctx.act({ a: 'liar.guess', p: spy, w }),
              },
              `${liarWord(round.cat, w)?.e ?? ''} ${w}`
            )
          )
        )
      );
    else
      put(
        root,
        h('p', { class: 'bk-big' }, '🫧 잉크 인형 ', chip(plan, spy, { level: false }), ' 이 낱말을 맞히는 중…')
      );
    return { el: root };
  }

  if (phase === 'result') {
    const res = ch().results.at(-1);
    const x = liarWord(round.cat, round.word);
    res?.teamWins ? sfx.win?.() : sfx.bad?.();
    say(
      res?.teamWins ? 'You found the puppet! The truth wins!' : 'The puppet got away! My nose is growing!',
      'pinocchio'
    );
    put(
      root,
      h(
        'p',
        { class: `bk-big ${res?.teamWins ? 'ok' : 'bad'}` },
        res?.teamWins ? '🎉 진실이 이겼어요!' : '🤥 인형이 빠져나갔어요! 피노키오 코가 길어져요…'
      ),
      h('p', { class: 'bk-answer' }, `비밀 낱말: ${x.e} ${x.w}`, h('small', null, ` ${x.ko}`)),
      L.npc
        ? h(
            'p',
            { class: 'gm-ko' },
            `거짓말 인형: ${PUPPETS[round.liar].e} ${PUPPETS[round.liar].name} (그 인형은 "${round.decoy}" 이야기를 했어요)`
          )
        : h(
            'p',
            { class: 'gm-ko' },
            '잉크 인형은 ',
            chip(plan, round.spy, { level: false }),
            res?.guess ? ` · 고른 답: ${res.guess}` : ''
          ),
      h(
        'button',
        { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'liar.next' }) },
        ch().r + 1 >= L.rounds.length ? '책 마무리하기' : '다음 판'
      )
    );
    return { el: root };
  }
  return { el: root, destroy: () => stops.forEach((s) => s()) };
}
