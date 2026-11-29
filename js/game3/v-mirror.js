// ③ 잭과 콩나무 — 마법 거울 화면. 맞히는 사람 / 설명하는 사람 화면이 다르다.

import { h, clear } from '../ui.js';
import { sfx } from '../game/sfx.js';
import { say } from '../game/voice.js';
import { levelRank } from '../game/logic.js';
import {
  CATS,
  FRAMES,
  RULES,
  clueOk,
  currentWord,
  describers,
  guessOptions,
  guesserHints,
  quillClues,
  wordInfo,
} from './mirror.js';
import { bi, chip, countdown, hintBox, nameOf, phrase, secret, put } from './kit.js';
import { byLv } from './util.js';

export function mirrorView(ctx) {
  const { plan } = ctx;
  const ch = () => ctx.s.ch;
  const turn = plan.mirror.turns[ch().t];
  const rule = RULES[turn.rule];
  const phase = ch().phase;
  const g = turn.guesser;
  const iGuess = ctx.local.includes(g);
  const myDescribers = ctx.local.filter((p) => p !== g && plan.n > 1);
  const root = h('div', { class: `bk-mirror rule-${turn.rule}` });
  const stops = [];
  const head = h(
    'div',
    { class: 'bk-head' },
    h('b', null, `${rule.ico} ${rule.name.en}`),
    h(
      'small',
      null,
      `${rule.name.ko} · 차례 ${ch().t + 1}/${plan.mirror.turns.length} · 맞히는 사람 `,
      chip(plan, g, { level: false })
    )
  );
  put(root, head);

  if (phase === 'ready') {
    const how = {
      free: {
        en: 'Describe the word in English. Your friend guesses!',
        ko: '거울 속 낱말을 영어로 설명해요. 맞히는 사람은 크게 외쳐요! 맞히면 ✓, 어려우면 ⏭ (3번까지)',
      },
      taboo: {
        en: "Describe it, but don't say the taboo words!",
        ko: '금지어는 말하면 안 돼요! (IM2·IM3 설명자 카드에 빨갛게 나와요)',
      },
      oneword: {
        en: 'Each describer writes ONE word. Same words disappear!',
        ko: '설명하는 사람마다 한 단어만 써요. 같은 단어를 쓰면 둘 다 지워져요! 남은 힌트로 맞혀요.',
      },
      act: { en: 'No words! Use your body and sounds.', ko: '말은 안 돼요! 몸짓과 소리로만 보여 줘요 🤸' },
      listen: {
        en: "Listen to Quill's clues and guess the word!",
        ko: '퀼의 힌트를 듣고 낱말을 맞혀요. 힌트를 더 들을 수도 있어요.',
      },
    }[turn.rule];
    put(
      root,
      bi(how, ctx.devLv),
      h(
        'p',
        { class: 'bk-big' },
        iGuess && !myDescribers.length
          ? '👂 내가 맞혀요! 화면 말고 친구 말을 들어요.'
          : `🪞 ${nameOf(plan, g)}에게 설명해요!`
      ),
      h('button', { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'mir.go' }) }, '🌱 시작!')
    );
    return { el: root };
  }

  if (phase === 'show') {
    const got = ch().score.at(-1) ?? 0;
    sfx.win?.();
    put(
      root,
      h('p', { class: 'bk-big ok' }, `🎶 ${got}개 맞혔어요!`),
      h('p', { class: 'gm-ko' }, '거인이 아직 코를 골아요… 쿨쿨 💤'),
      h(
        'button',
        { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'mir.next' }) },
        ch().t + 1 >= plan.mirror.turns.length ? '책 마무리하기' : '다음 차례'
      )
    );
    return { el: root };
  }

  if (phase === 'answer') {
    const last = ch().last;
    last?.ok ? sfx.ok?.() : sfx.bad?.();
    const info = last?.w ? wordInfo(last.w) : null;
    put(
      root,
      h('p', { class: `bk-big ${last?.ok ? 'ok' : 'bad'}` }, last?.ok ? '✅ 맞혔어요!' : '❌ 아쉬워요'),
      info ? h('p', { class: 'bk-answer' }, `${info.e} ${info.w}`, h('small', null, ` ${info.ko}`)) : null,
      last?.said ? h('p', { class: 'gm-ko' }, `말한 답: ${last.said}`) : null,
      h('button', { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'mir.word' }) }, '다음 낱말')
    );
    return { el: root };
  }

  // 빠른 판 (free · taboo · act)
  if (phase === 'run') {
    const cd = countdown(ch().until, ctx.now, { label: '⏱️ ' });
    stops.push(cd.stop);
    const score = h('b', { class: 'bk-score' });
    put(
      root,
      h('div', { class: 'bk-hudrow' }, cd.el, h('span', null, '🎶 '), score, h('span', { class: 'bk-snore' }, '💤'))
    );
    const cardBox = h('div', { class: 'bk-mcardbox' });
    const guessBox = h('div', { class: 'bk-guessbox' });
    put(root, cardBox, guessBox);
    let lastIdx = -1;
    let hb = null;
    const draw = () => {
      const c = ch();
      if (c.phase !== 'run') return;
      score.textContent = `${c.got}`;
      if (c.idx === lastIdx) return;
      lastIdx = c.idx;
      const w = currentWord(plan, c);
      clear(cardBox);
      clear(guessBox);
      hb?.destroy();
      if (myDescribers.length) {
        const render = () => describeCard(ctx, w, myDescribers, turn.rule);
        put(
          cardBox,
          iGuess ? secret(plan, myDescribers[0], render, { shared: true, label: '거울 카드' }) : render(),
          h(
            'div',
            { class: 'bk-actions' },
            h(
              'button',
              {
                type: 'button',
                class: 'btn primary big bk-got',
                onclick: () => (sfx.ok?.(), ctx.act({ a: 'mir.got', idx: c.idx })),
              },
              '✓ 맞혔어요!'
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'btn bk-pass',
                disabled: c.passes >= 3,
                onclick: () => ctx.act({ a: 'mir.pass', idx: c.idx }),
              },
              `⏭ 넘기기 (${3 - c.passes})`
            )
          )
        );
      }
      if (iGuess) {
        hb = hintBox(guesserHints(w), plan.levels[g], { title: '맞히는 사람 힌트', easy: ctx.easy(g) });
        put(
          guessBox,
          h('p', { class: 'bk-big' }, '👂 Guess! 친구 설명을 듣고 크게 외쳐요!'),
          phrase(
            '맞힐 때',
            { en: 'Is it a ___? / I know! It’s ___!', ko: '___인가요? / 알았다! ___!' },
            plan.levels[g]
          ),
          hb.el,
          ctx.helpBtn(g, '힌트를 바로 보고 싶어요')
        );
      }
    };
    draw();
    return { el: root, update: draw, destroy: () => (stops.forEach((s) => s()), hb?.destroy()) };
  }

  // 한 단어 (Just One): 힌트 쓰기
  if (phase === 'clue') {
    const w = currentWord(plan, ch());
    const cd = countdown(ch().until, ctx.now, { label: '⏱️ ' });
    stops.push(cd.stop);
    put(root, h('div', { class: 'bk-hudrow' }, cd.el, h('span', null, `낱말 ${ch().idx + 1}/${turn.words.length}`)));
    const forms = h('div', { class: 'bk-clueforms' });
    const draw = () => {
      clear(forms);
      for (const p of myDescribers) {
        const done = ch().clues[p];
        if (done) {
          put(forms, h('p', { class: 'bk-done' }, chip(plan, p, { level: false }), ` ✓ 힌트를 냈어요: "${done}"`));
          continue;
        }
        const input = h('input', {
          type: 'text',
          class: 'bk-input',
          maxlength: 24,
          lang: 'en',
          autocapitalize: 'off',
          spellcheck: 'false',
          placeholder: 'one word',
        });
        const msg = h('p', { class: 'gm-msg' });
        const send = () => {
          const v = input.value.trim();
          if (!clueOk(v, w)) {
            msg.className = 'gm-msg bad';
            msg.textContent = '영어 한 단어만! 낱말 자체(또는 그 일부)는 안 돼요.';
            sfx.bad?.();
            return;
          }
          ctx.act({ a: 'mir.clue', p, w: v });
          sfx.ok?.();
        };
        input.addEventListener('keydown', (e) => e.key === 'Enter' && send());
        const render = () =>
          h(
            'div',
            null,
            describeCard(ctx, w, [p], 'oneword'),
            h(
              'div',
              { class: 'bk-clueform' },
              input,
              h('button', { type: 'button', class: 'btn primary', onclick: send }, '보내기')
            ),
            msg
          );
        put(
          forms,
          h(
            'div',
            { class: 'bk-cluefor' },
            chip(plan, p),
            iGuess ? secret(plan, p, render, { shared: true, label: '거울 카드' }) : render()
          )
        );
      }
      if (iGuess)
        put(forms, h('p', { class: 'bk-big' }, '🙈 친구들이 한 단어 힌트를 쓰고 있어요. 화면을 보지 말고 기다려요!'));
      const wait = describers(plan, ch()).filter((p) => !ch().clues[p]);
      if (wait.length)
        put(
          forms,
          h('p', { class: 'bk-wait' }, '⏳ 기다리는 중: ', ...wait.map((p) => chip(plan, p, { level: false })))
        );
    };
    draw();
    put(root, forms);
    return { el: root, update: draw, destroy: () => stops.forEach((s) => s()) };
  }

  // 맞히기 (한 단어 · 혼자 듣기)
  if (phase === 'guess') {
    const w = currentWord(plan, ch());
    const box = h('div', { class: 'bk-guessbox' });
    put(root, box);
    if (turn.rule === 'oneword') {
      const cd = countdown(ch().until, ctx.now, { label: '⏱️ ' });
      stops.push(cd.stop);
      const keep = new Set(ch().keep ?? []);
      put(
        box,
        cd.el,
        h('b', { class: 'bk-sub' }, '남은 한 단어 힌트'),
        h(
          'div',
          { class: 'bk-clues' },
          ...Object.entries(ch().clues).map(([p, c]) =>
            h(
              'span',
              { class: `bk-clue${keep.has(Number(p)) ? '' : ' gone'}` },
              keep.has(Number(p)) ? c : `${c} (겹침)`
            )
          ),
          !Object.keys(ch().clues).length
            ? h('span', { class: 'gm-ko' }, '힌트가 하나도 없어요! 그래도 맞혀 봐요.')
            : null
        )
      );
    } else {
      // 혼자: 퀼의 힌트
      const clues = quillClues(w).slice(0, (ch().hint ?? 0) + 1);
      put(
        box,
        h('div', { class: 'bk-quillclues' }, ...clues.map((t) => bi(t, plan.levels[g], { who: 'quill' }))),
        (ch().hint ?? 0) < 2
          ? h(
              'button',
              { type: 'button', class: 'gm-chip', onclick: () => ctx.act({ a: 'mir.hint' }) },
              '🪶 힌트 더 듣기'
            )
          : null
      );
      if (ctx.prefs.autoRead) say(clues.at(-1).en, 'quill', { slow: levelRank(plan.levels[g]) <= 1 });
    }
    if (iGuess) put(box, guessForm(ctx, w, g));
    else put(box, h('p', { class: 'bk-big' }, `👂 ${nameOf(plan, g)}가 맞히는 중…`));
    return { el: root, destroy: () => stops.forEach((s) => s()) };
  }
  return { el: root };
}

/** 설명하는 사람의 거울 카드 */
function describeCard(ctx, w, people, rule) {
  const { plan } = ctx;
  const info = wordInfo(w);
  const lowest = people.reduce((lo, p) => (levelRank(plan.levels[p]) < levelRank(lo) ? plan.levels[p] : lo), 'im3');
  const taboo = rule === 'taboo' && levelRank(lowest) >= 2;
  return h(
    'div',
    { class: 'bk-mcard' },
    h(
      'div',
      { class: 'bk-mword' },
      h('span', { class: 'bk-memoji' }, info.e),
      h('b', { lang: 'en' }, rule === 'act' ? info.w : info.w.toUpperCase())
    ),
    h('p', { class: 'gm-ko' }, `${info.ko} · ${CATS[info.cat].ko}`),
    taboo
      ? h('p', { class: 'bk-taboo' }, '🚫 말하면 안 돼요: ', ...info.taboo.map((t) => h('b', { lang: 'en' }, t)))
      : null,
    rule === 'act'
      ? h('p', { class: 'bk-big' }, '🤸 말 없이 몸짓·소리로!')
      : h('div', { class: 'bk-frames' }, ...byLv(FRAMES, lowest).map((t) => bi(t, lowest))),
    rule === 'oneword'
      ? h('p', { class: 'gm-ko' }, '이 낱말을 떠올리게 하는 영어 한 단어를 써요. 친구와 겹치면 지워져요!')
      : null
  );
}

/** 맞히는 사람: 쓰기(IM2 이상) 또는 보기 넷(Basic·IM1) */
function guessForm(ctx, w, g) {
  const { plan } = ctx;
  const lv = plan.levels[g];
  const easy = ctx.easy(g);
  if (levelRank(lv) <= 1 || easy) {
    return h(
      'div',
      { class: 'bk-options' },
      ...guessOptions(plan.seed, w, plan.mirror.turns[ctx.s.ch.t].lv, `${ctx.s.ch.t}:${ctx.s.ch.idx}`).map((opt) =>
        h(
          'button',
          {
            type: 'button',
            class: 'btn big bk-option',
            'data-opt': opt,
            onclick: () => ctx.act({ a: 'mir.guess', w: opt }),
          },
          `${wordInfo(opt)?.e ?? ''} ${opt}`
        )
      )
    );
  }
  const input = h('input', {
    type: 'text',
    class: 'bk-input',
    maxlength: 30,
    lang: 'en',
    autocapitalize: 'off',
    spellcheck: 'false',
    placeholder: 'Your guess',
  });
  const send = () => input.value.trim() && ctx.act({ a: 'mir.guess', w: input.value.trim() });
  input.addEventListener('keydown', (e) => e.key === 'Enter' && send());
  return h(
    'div',
    { class: 'bk-clueform' },
    input,
    h('button', { type: 'button', class: 'btn primary', onclick: send }, '맞혀 보기')
  );
}
