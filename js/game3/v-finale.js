// 피날레 화면: 이야기 빈칸(황금 낱말) → 함께 읽기 → 결말 한 줄씩(쓰고 소리 내어 읽기) → 책 보기 → "THE END!" 합창.
// 잉크 폭풍(외치기)과 용기 줄서기는 v-ship · v-ito를 그대로 쓴다.

import { h, clear } from '../ui.js';
import { sfx } from '../game/sfx.js';
import { levelRank } from '../game/logic.js';
import { speakCheck } from '../game2/speak.js';
import { ALL_GEMS, BLOT_STORY, ENDING_HELP, GEM_KO } from './story.js';
import { bi, chip, nameOf, phrase, waitLine, put } from './kit.js';
import { norm } from './util.js';

const STOP = new Set([
  'the',
  'and',
  'because',
  'now',
  'with',
  'that',
  'this',
  'they',
  'them',
  'have',
  'has',
  'was',
  'were',
  'very',
  'into',
  'from',
  'then',
]);

/** 문단 글을 빈칸 단추로 나눈다 */
function paraNodes(text, words, { onBlank, sel } = {}) {
  const parts = text.split('___');
  const out = [];
  parts.forEach((t, i) => {
    out.push(t);
    if (i < parts.length - 1) {
      const w = words?.[i];
      out.push(
        onBlank
          ? h(
              'button',
              {
                type: 'button',
                class: `bk-blank${w ? ' full' : ''}${sel === i ? ' sel' : ''}`,
                'data-b': i,
                onclick: () => onBlank(i),
              },
              w || '____'
            )
          : h('b', { class: 'bk-filled' }, w || '____')
      );
    }
  });
  return out;
}

export function fillView(ctx) {
  const { plan } = ctx;
  const f = () => ctx.s.fin;
  const root = h(
    'div',
    { class: 'bk-fill' },
    h(
      'div',
      { class: 'bk-head' },
      h('b', null, '📜 The Story of the Blot'),
      h('small', null, '블롯의 이야기 — 빈칸에 황금 낱말을 넣어요')
    )
  );
  const mine = h('div');
  const others = h('div', { class: 'bk-otherparas' });
  put(root, mine, others);
  const sel = {};
  const draw = () => {
    const F = f();
    if (F.phase !== 'fill') return;
    clear(mine);
    for (const { k, owner } of plan.finale.paras) {
      if (!ctx.local.includes(owner)) continue;
      const rec = F.fill[k];
      const lv = plan.levels[owner];
      const para = BLOT_STORY[k];
      const box = h('div', { class: `bk-para${rec.ok ? ' ok' : ''}` });
      put(box, h('div', { class: 'bk-station-who' }, chip(plan, owner), h('small', null, ` 문단 ${k + 1}`)));
      if (rec.ok) {
        put(
          box,
          h('p', { class: 'gm-en', lang: 'en' }, ...paraNodes(para.text[lv], rec.w)),
          h('p', { class: 'bk-done' }, rec.revealed ? '정답을 봤어요 ✓' : '✓ 맞았어요!')
        );
      } else {
        put(
          box,
          h(
            'p',
            { class: 'gm-en bk-paratext', lang: 'en' },
            ...paraNodes(para.text[lv], rec.w, { sel: sel[k] ?? 0, onBlank: (b) => ((sel[k] = b), draw()) })
          ),
          levelRank(lv) <= 1 ? h('p', { class: 'gm-ko' }, para.ko) : null,
          h(
            'div',
            { class: 'bk-gems' },
            ...ALL_GEMS.map((w) =>
              h(
                'button',
                {
                  type: 'button',
                  class: `gm-chip small bk-gem${rec.w.includes(w) ? ' on' : ''}`,
                  'data-gem': w,
                  onclick: () => {
                    const b = sel[k] ?? 0;
                    ctx.act({ a: 'fin.fill', k, b, w });
                    sel[k] = b === 0 ? 1 : 0;
                    sfx.tap?.();
                  },
                },
                `✨ ${w}`,
                h('small', null, ` ${GEM_KO[w]}`)
              )
            )
          ),
          rec.wrong !== null
            ? h(
                'p',
                { class: 'gm-msg bad' },
                rec.wrong === 1 ? '거의 다 왔어요! 하나가 틀렸어요.' : '둘 다 다시 생각해 봐요!'
              )
            : null,
          h(
            'div',
            { class: 'bk-actions' },
            h(
              'button',
              {
                type: 'button',
                class: 'btn primary',
                disabled: rec.w.some((w) => !w),
                onclick: () => ctx.act({ a: 'fin.check', k }),
              },
              '확인'
            ),
            rec.tries >= 3
              ? h(
                  'button',
                  { type: 'button', class: 'btn ghost', onclick: () => ctx.act({ a: 'fin.reveal', k }) },
                  '정답 보기'
                )
              : null
          )
        );
      }
      put(mine, box);
    }
    clear(others);
    const rest = plan.finale.paras.filter(({ owner }) => !ctx.local.includes(owner));
    if (rest.length)
      put(
        others,
        h('b', { class: 'bk-sub' }, '친구들의 문단'),
        ...rest.map(({ k, owner }) =>
          h(
            'p',
            { class: 'gm-ko' },
            chip(plan, owner, { level: false }),
            ` 문단 ${k + 1}: ${F.fill[k].ok ? '✓ 완성' : '⏳ 채우는 중'}`
          )
        )
      );
  };
  draw();
  return { el: root, update: draw };
}

export function readView(ctx) {
  const { plan } = ctx;
  const F = ctx.s.fin;
  const root = h(
    'div',
    { class: 'bk-read' },
    h(
      'div',
      { class: 'bk-head' },
      h('b', null, '📖 Read it together!'),
      h('small', null, '한 문단씩 맡은 사람이 소리 내어 읽어요')
    )
  );
  plan.finale.paras.forEach(({ k, owner }) => {
    const lv = plan.levels[owner];
    const now = F.reader === k;
    put(
      root,
      h(
        'div',
        { class: `bk-para${now ? ' now' : k < F.reader ? ' ok' : ''}` },
        h(
          'div',
          { class: 'bk-station-who' },
          chip(plan, owner, { level: false }),
          now ? h('b', null, ' 🎤 지금 읽어요!') : null
        ),
        h('p', { class: 'gm-en', lang: 'en' }, ...paraNodes(BLOT_STORY[k].text[lv], F.fill[k].w)),
        now && ctx.local.includes(owner)
          ? h(
              'button',
              { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'fin.read', k }) },
              '✓ 다 읽었어요'
            )
          : null
      )
    );
  });
  return { el: root };
}

/** 결말 한 줄: 수준별로 쓰고, 소리 내어 읽기(녹음으로 확인) */
export function writeView(ctx) {
  const { plan } = ctx;
  const root = h(
    'div',
    { class: 'bk-writeend' },
    h(
      'div',
      { class: 'bk-head' },
      h('b', null, '✒️ Write the ending!'),
      h('small', null, '블롯의 새 결말을 한 줄씩 써요')
    )
  );
  const checks = [];
  const box = h('div');
  const waitBox = h('div');
  put(root, box, waitBox);
  const built = new Set();
  const draw = () => {
    const F = ctx.s.fin;
    if (F.phase !== 'write') return;
    for (const p of ctx.local) {
      if (built.has(p)) continue;
      built.add(p);
      put(box, lineFor(p));
    }
    put(
      clear(waitBox),
      waitLine(
        plan,
        [...Array(plan.n).keys()].filter((p) => !F.lines[p]),
        { text: '아직 쓰는 중' }
      ) ?? ''
    );
  };
  function lineFor(p) {
    const lv = plan.levels[p];
    const help = ENDING_HELP[lv];
    const sec = h('section', { class: 'bk-workbox' }, h('div', { class: 'bk-station-who' }, chip(plan, p)));
    const area = h('div');
    const msg = h('p', { class: 'gm-msg', 'aria-live': 'polite' });
    put(sec, bi(help.task, lv), area, msg);
    const done = (text, said) => {
      ctx.act({ a: 'fin.line', p, text, said });
      put(clear(area), h('p', { class: 'bk-done' }, `✓ "${text}"`));
      msg.textContent = '';
    };
    const speakStep = (text) => {
      const words = norm(text)
        .split(' ')
        .filter((w) => w.length >= 4 && !STOP.has(w));
      const keywords = [...new Set(words)].sort((a, b) => b.length - a.length).slice(0, levelRank(lv) >= 2 ? 2 : 1);
      const ck = speakCheck({
        level: lv,
        task: 'Read your ending sentence of the story out loud.',
        info: text,
        keywords: keywords.length ? keywords : ['blot'],
        need: Math.min(keywords.length || 1, levelRank(lv) >= 2 ? 2 : 1),
        minSec: [2, 3, 4, 5][levelRank(lv)],
        onPass: () => done(text, true),
        onHelp: () => done(text, false),
      });
      checks.push(ck);
      put(
        clear(area),
        h('p', { class: 'gm-en big', lang: 'en' }, text),
        h('p', { class: 'gm-ko' }, '이제 소리 내어 읽어요! (녹음으로 확인해요)'),
        ck.el,
        h('button', { type: 'button', class: 'gm-chip small', onclick: () => done(text, false) }, '녹음 없이 내기')
      );
    };
    if (lv === 'basic') {
      put(
        area,
        h(
          'div',
          { class: 'bk-options' },
          ...help.options.map((t) =>
            h(
              'button',
              { type: 'button', class: 'btn big bk-option', onclick: () => speakStep(t.en) },
              t.en,
              h('small', null, ` ${t.ko}`)
            )
          )
        )
      );
    } else if (lv === 'im1') {
      const pick = [null, null];
      const out = h('p', { class: 'bk-built', lang: 'en' });
      const show = () => (out.textContent = `Now the Blot is ${pick[0] ?? '___'} because ${pick[1] ?? '___'}.`);
      show();
      put(
        area,
        out,
        h(
          'div',
          { class: 'bk-tiles' },
          ...help.chips
            .slice(0, 3)
            .map((c) => h('button', { type: 'button', class: 'gm-chip', onclick: () => ((pick[0] = c), show()) }, c))
        ),
        h(
          'div',
          { class: 'bk-tiles' },
          ...help.chips
            .slice(3)
            .map((c) => h('button', { type: 'button', class: 'gm-chip', onclick: () => ((pick[1] = c), show()) }, c))
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'btn primary',
            onclick: () => {
              if (!pick[0] || !pick[1]) return (msg.textContent = '두 빈칸을 모두 골라요!');
              speakStep(out.textContent);
            },
          },
          '다 만들었어요'
        )
      );
    } else {
      const ta = h('textarea', {
        class: 'sp-type bk-write',
        rows: 3,
        lang: 'en',
        maxlength: 220,
        placeholder: lv === 'im2' ? 'The Blot … and …' : 'In the end, the Blot … because …',
        spellcheck: 'false',
      });
      put(
        area,
        ta,
        h(
          'button',
          {
            type: 'button',
            class: 'btn primary',
            onclick: () => {
              const text = ta.value.trim();
              const words = norm(text).split(' ').filter(Boolean);
              if (words.length < help.min) return (msg.textContent = `조금 더 길게 써요 (${help.min}낱말 이상).`);
              if (!help.need.some((w) => words.includes(w)))
                return (msg.textContent = `'${help.need.join("' 또는 '")}'를 넣어 써요.`);
              speakStep(text);
            },
          },
          '다 썼어요'
        )
      );
    }
    return sec;
  }
  draw();
  return { el: root, update: draw, destroy: () => checks.forEach((c) => c.stop?.()) };
}

export function bookView(ctx) {
  const { plan } = ctx;
  const F = ctx.s.fin;
  sfx.collect?.();
  return {
    el: h(
      'div',
      { class: 'bk-book' },
      h('div', { class: 'bk-head' }, h('b', null, '📕 The Story of the Blot'), h('small', null, '우리가 함께 쓴 책')),
      ...plan.finale.paras.map(({ k, owner }) =>
        h('p', { class: 'gm-en', lang: 'en' }, ...paraNodes(BLOT_STORY[k].text[plan.levels[owner]], F.fill[k].w))
      ),
      h(
        'div',
        { class: 'bk-endlines' },
        h('b', null, '✒️ The new ending'),
        ...[...Array(plan.n).keys()].map((p) =>
          h(
            'p',
            { class: 'bk-endline' },
            h('span', { lang: 'en' }, F.lines[p]?.text ?? '…'),
            ' — ',
            chip(plan, p, { level: false })
          )
        )
      ),
      phrase('마지막 줄은 다 같이', { en: 'THE END!', ko: '끝!' }, ctx.devLv),
      h(
        'button',
        { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'fin.next' }) },
        '📣 다 같이 "THE END!" 외치러 가기'
      )
    ),
  };
}

export function chantView(ctx) {
  const { plan } = ctx;
  const root = h('div', { class: 'bk-chant' });
  const draw = () => {
    const F = ctx.s.fin;
    if (F.phase !== 'chant') return;
    clear(root);
    const at = F.chant.at;
    if (!at) {
      put(
        root,
        h('p', { class: 'bk-big' }, '📣 하나, 둘, 셋 하면 다 같이 "THE END!"'),
        h('p', { class: 'gm-ko' }, '숫자가 끝나는 순간 모두 자기 단추를 눌러요. 박자가 맞으면 보너스 별!'),
        h(
          'button',
          { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'fin.go' }) },
          '준비됐어요!'
        )
      );
      return;
    }
    const left = Math.ceil((at - ctx.now()) / 1000);
    if (left > 0) put(root, h('p', { class: 'bk-count3' }, String(left)));
    else put(root, h('p', { class: 'bk-count3 go' }, 'THE END!'));
    for (const p of ctx.local) {
      const pressed = F.chant.presses[p];
      put(
        root,
        h(
          'button',
          {
            type: 'button',
            class: `btn big bk-endbtn${pressed ? ' on' : ''}`,
            disabled: Boolean(pressed),
            onclick: () => {
              sfx.win?.();
              ctx.act({ a: 'fin.press', p });
            },
          },
          pressed ? `${nameOf(plan, p)} ✓` : `${nameOf(plan, p)}: THE END!`
        )
      );
    }
  };
  draw();
  const t = setInterval(draw, 200);
  return { el: root, update: draw, destroy: () => clearInterval(t) };
}
