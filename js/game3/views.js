// 미션 3 공통 화면: 대기실 · 대사 · 책 입구 · 배역 카드 · 책 결과 · 도서관 보드판 · 칸 이벤트 · 수료증

import { h, clear, shareText, copyText, toast } from '../ui.js';
import { sfx } from '../game/sfx.js';
import { say } from '../game/voice.js';
import { LEVEL_INFO, avatarOf, clockText, formatCode, levelRank, rngFor } from '../game/logic.js';
import { playMicro } from '../game2/micro.js';
import { BALANCE, BALANCE_FRAMES, BOOKS, CAST, EVENT_INFO, GEM_KO, ROLL_LINE, SPEAKERS3, TITLE3 } from './story.js';
import { allSeated, talkLines, totalStars, waitingFor, STARS_MAX } from './rules.js';
import { quizDeal, QUIZ_NEED } from './plan.js';
import { boardArt, coverArt, coverQuarter, dieArt, portrait3 } from './art.js';
import { bi, chip, emojiOf, headline, nameOf, phrase, secret, starRow, waitLine, put } from './kit.js';
import { byLv } from './util.js';

/* ---------- 대기실 ---------- */

export function lobbyView(ctx) {
  const { plan, s } = ctx;
  const root = h('div', { class: 'bk-lobby' });
  const draw = () => {
    const st = ctx.s;
    clear(root);
    put(
      root,
      h('div', { class: 'bk-title' }, h('b', null, `📚 ${TITLE3.ko}`), h('small', { lang: 'en' }, TITLE3.en)),
      h(
        'p',
        { class: `bk-net ${ctx.online ? 'on' : 'off'}` },
        ctx.online
          ? `🟢 실시간 연결 · 지금 ${Math.max(1, ctx.peers.length)}대 접속`
          : ctx.mode === 'solo'
            ? '📱 한 기기 모드 (인터넷 없이 이 폰 하나로)'
            : '🔴 연결 중… (안 되면 메뉴에서 한 기기 모드로)'
      )
    );
    // 팀 자리
    const list = h('div', { class: 'stack bk-seats' });
    plan.players.forEach((p, i) => {
      const dev = st.seats[i];
      const where = !dev
        ? '⚪ 아직 자리 없음'
        : dev === ctx.me.dev
          ? '📱 이 폰'
          : ctx.peers.some((m) => m.dev === dev)
            ? '🟢 다른 폰'
            : '🟠 다른 폰 (연결 끊김)';
      const on = ctx.local.includes(i);
      put(
        list,
        h(
          'button',
          {
            type: 'button',
            class: `bk-seat${on ? ' on' : ''}`,
            'aria-pressed': String(on),
            'data-p': i,
            onclick: () => ctx.setLocal(on ? ctx.local.filter((x) => x !== i) : [...ctx.local, i].sort()),
          },
          h('span', { class: 'gm-emoji big' }, avatarOf(p.avatar).emoji),
          h(
            'span',
            null,
            h('b', null, avatarOf(p.avatar).name),
            h('small', null, ` ${LEVEL_INFO[p.level].label} · ${LEVEL_INFO[p.level].grade}`)
          ),
          h('span', { class: 'bk-where' }, on ? '✅ 이 폰으로 해요' : where)
        )
      );
    });
    put(root, h('b', { class: 'bk-sub' }, '이 폰으로 하는 사람을 눌러 골라요'), list);
    if (!ctx.me.host)
      put(
        root,
        h(
          'p',
          { class: 'bk-big' },
          allSeated(st, plan.n) ? '👑 방장이 시작하기를 기다려요…' : '⏳ 모두 자리를 고르면 방장이 시작해요.'
        )
      );
    else {
      const ready = allSeated(st, plan.n);
      const free = plan.players.map((_, i) => i).filter((i) => !st.seats[i]);
      put(
        root,
        h(
          'button',
          {
            type: 'button',
            class: 'btn primary big bk-begin',
            disabled: !ready,
            onclick: () => ctx.act({ a: 'begin' }),
          },
          ready ? '🚪 모두 모였어요 — 책 속으로!' : '모두 자리를 골라야 시작해요'
        ),
        free.length
          ? h(
              'button',
              {
                type: 'button',
                class: 'btn',
                onclick: () => ctx.setLocal([...new Set([...ctx.local, ...free])].sort()),
              },
              `남은 ${free.length}명은 이 폰으로`
            )
          : null
      );
    }
    if (ctx.mode !== 'solo')
      put(
        root,
        h(
          'div',
          { class: 'card stack bk-joinbox' },
          h('b', null, '다른 폰 참가: 게임 탭 → "팀 코드로 참가하기"'),
          h('div', { class: 'gm-code' }, formatCode(st.code)),
          h(
            'div',
            { class: 'row wrap center-row' },
            h('button', { type: 'button', class: 'btn small', onclick: () => shareJoin(st.code) }, '🔗 링크 공유'),
            h(
              'button',
              {
                type: 'button',
                class: 'btn small',
                onclick: () =>
                  copyText(formatCode(st.code)).then((ok) => toast(ok ? '복사했어요' : '복사하지 못했어요')),
              },
              '복사'
            )
          )
        )
      );
  };
  draw();
  return { el: root, update: draw };
}

export function shareJoin(code) {
  const url = `${location.origin}${location.pathname}#/game?join=${code}`;
  const text = `${TITLE3.ko} 팀 코드: ${formatCode(code)}\n${url}`;
  shareText(text, TITLE3.en).then((ok) => {
    if (!ok)
      copyText(text).then((c) => toast(c ? '링크를 복사했어요. 카카오톡 등에 붙여 넣으세요.' : '공유하지 못했어요'));
  });
}

/* ---------- 대사 (모두 같은 줄을 본다) ---------- */

export function talkView(ctx) {
  const t = ctx.s.talk;
  const lines = talkLines(t.id);
  const line = lines[t.line];
  if (!line) return { el: h('div') };
  const tx = line[ctx.tier] ?? line.easy;
  const sp = SPEAKERS3[line.who] ?? SPEAKERS3.narrator;
  if (ctx.prefs.autoRead && (ctx.me.host || ctx.mode === 'solo')) say(tx.en, line.who, { slow: ctx.tier === 'easy' });
  const ko = h('p', { class: 'gm-talk-ko', hidden: !ctx.showKo() }, tx.ko);
  const bookBand = /^(in|out)(\d)$/.exec(t.id);
  return {
    el: h(
      'div',
      { class: 'bk-talk' },
      h(
        'div',
        { class: 'gm-talk bk-talkbox' },
        portrait3(line.who, line.mood),
        h(
          'div',
          { class: 'gm-talk-main' },
          sp.name ? h('b', { class: 'gm-talk-name' }, sp.name, sp.ko ? h('small', null, ` · ${sp.ko}`) : null) : null,
          h('p', { class: 'gm-talk-en', lang: 'en' }, tx.en),
          ko,
          h(
            'div',
            { class: 'gm-talk-actions' },
            h(
              'button',
              {
                type: 'button',
                class: 'gm-chip small',
                onclick: () => say(tx.en, line.who, { slow: ctx.tier === 'easy' }),
              },
              '🔊 듣기'
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'gm-chip small',
                onclick: () => ((ko.hidden = !ko.hidden), ctx.showKo(!ko.hidden)),
              },
              '한국어'
            ),
            h('span', { class: 'gm-talk-count' }, `${t.line + 1}/${lines.length}`),
            h(
              'button',
              {
                type: 'button',
                class: 'btn primary gm-next',
                onclick: () => ctx.act({ a: 'talk.next', id: t.id, line: t.line }),
              },
              t.line < lines.length - 1 ? '다음' : '좋아요!'
            )
          )
        )
      ),
      bookBand && bookBand[1] === 'in' && t.line === 0
        ? h(
            'div',
            { class: 'bk-summary' },
            coverArt(Number(bookBand[2]), { small: true }),
            bi(BOOKS[Number(bookBand[2])].summary, ctx.devLv)
          )
        : null,
      h('p', { class: 'gm-ko bk-soft' }, '누구든 "다음"을 누르면 모두의 화면이 넘어가요.')
    ),
  };
}

/* ---------- 책 입구 ---------- */

export function portalView(ctx) {
  const { plan } = ctx;
  const P = ctx.s.portal;
  const k = P.k;
  const book = BOOKS[k];
  const root = h('div', { class: 'bk-portal' });
  if (P.phase === 'result') {
    P.ok ? sfx.win?.() : sfx.door?.();
    put(
      root,
      h(
        'p',
        { class: `bk-big ${P.ok ? 'ok' : ''}` },
        P.ok ? '🎉 맞혔어요! 문이 활짝 열려요 (+⭐)' : '🤔 아쉬워요! 그래도 문은 열려요'
      ),
      coverArt(k),
      h(
        'p',
        { class: 'bk-booktitle', lang: 'en' },
        book.title.en,
        h('small', null, ` · ${book.title.ko} · ${book.author}`)
      ),
      bi(book.summary, ctx.devLv),
      h('p', { class: 'gm-ko' }, `이번 책의 게임: ${book.game.ko} (참고: ${book.from})`),
      h(
        'button',
        { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'portal.next' }) },
        '🎭 배역 받기'
      )
    );
    return { el: root };
  }
  put(
    root,
    headline('Where are we going?', '책 입구: 내 조각을 영어로 설명하고, 어느 책인지 함께 맞혀요', { e: '📖' })
  );
  const pieces = h('div', { class: 'bk-pieces' });
  for (const p of ctx.local)
    for (const q of plan.portal[k][p] ?? [])
      put(pieces, h('div', { class: 'bk-piece' }, coverQuarter(k, q), chip(plan, p, { level: false })));
  put(
    root,
    pieces,
    h('div', { class: 'bk-near' }, ...book.vocab.map((w) => h('span', { class: 'gm-chip small' }, w))),
    phrase(
      '조각 설명하기',
      byLv(
        {
          basic: { en: 'I see a ___!', ko: '___가 보여요!' },
          im1: { en: 'I see a ___. It is ___.', ko: '___가 보여요. ___색이에요.' },
          im2: { en: 'My piece has a ___ next to a ___.', ko: '내 조각엔 ___ 옆에 ___가 있어요' },
          im3: { en: 'In my piece there is a ___, so I think it is ___.', ko: '내 조각엔 ___가 있으니 ___ 같아요' },
        },
        ctx.devLv
      ),
      ctx.devLv
    )
  );
  const votes = h('div', { class: 'bk-bookvotes' });
  const draw = () => {
    const st = ctx.s.portal;
    if (st.phase !== 'look') return;
    clear(votes);
    for (const p of ctx.local) {
      const mineV = st.votes[p];
      put(
        votes,
        h(
          'b',
          { class: 'bk-sub' },
          chip(plan, p, { level: false }),
          mineV === undefined ? ' 어느 책일까요?' : ` ✓ ${BOOKS[mineV].title.ko}`
        ),
        h(
          'div',
          { class: 'bk-bookbtns' },
          ...BOOKS.map((b, i) =>
            h(
              'button',
              {
                type: 'button',
                class: `bk-bookbtn${mineV === i ? ' on' : ''}`,
                'data-b': i,
                onclick: () => (sfx.tap?.(), ctx.act({ a: 'portal.vote', p, b: i })),
              },
              h('span', { class: 'bk-bookdot', 'data-c': i }, b.cover[0]),
              h('small', null, b.title.ko)
            )
          )
        )
      );
    }
    put(votes, waitLine(plan, waitingFor(ctx.s, plan)) ?? '');
  };
  draw();
  put(root, votes);
  return { el: root, update: draw };
}

/* ---------- 배역 카드 ---------- */

export function castView(ctx) {
  const { plan } = ctx;
  const k = ctx.s.book;
  const book = BOOKS[k];
  const roles = CAST[book.id];
  const root = h(
    'div',
    { class: 'bk-cast' },
    headline('Casting!', `${book.title.ko} — 오늘의 배역과 비밀 미션`, { e: '🎭' })
  );
  const cards = h('div', { class: 'bk-mycards' });
  for (const p of ctx.local) {
    const r = roles[plan.cast[k][p]];
    put(
      cards,
      h(
        'div',
        { class: 'bk-mycard' },
        chip(plan, p),
        secret(
          plan,
          p,
          () =>
            h(
              'div',
              { class: 'bk-role' },
              h(
                'div',
                { class: 'bk-mword' },
                h('span', { class: 'bk-memoji' }, r.e),
                h('b', { lang: 'en' }, r.name.en)
              ),
              h('p', { class: 'gm-ko' }, r.name.ko),
              phrase('지금 크게 외쳐요!', r.line, plan.levels[p]),
              h('div', { class: 'bk-mission' }, h('b', null, '🤫 비밀 미션'), bi(r.mission, plan.levels[p])),
              h('p', { class: 'gm-ko bk-soft' }, '비밀 미션은 이 책이 끝날 때 스스로 체크해요. 성공하면 팀 보너스 별!')
            ),
          { shared: ctx.shared, label: '배역 카드' }
        )
      )
    );
  }
  const actions = h('div', { class: 'bk-actions' });
  const draw = () => {
    clear(actions);
    for (const p of ctx.local) {
      const ok = ctx.s.cast?.ready[p];
      put(
        actions,
        h(
          'button',
          {
            type: 'button',
            class: `btn ${ok ? '' : 'primary'} big`,
            disabled: Boolean(ok),
            onclick: () => ctx.act({ a: 'cast.ready', p }),
          },
          ok ? `${nameOf(plan, p)} 준비 완료 ✓` : `${nameOf(plan, p)} 준비 완료!`
        )
      );
    }
    put(actions, waitLine(plan, waitingFor(ctx.s, plan)) ?? '');
  };
  draw();
  put(root, cards, actions);
  return { el: root, update: draw };
}

/* ---------- 책 결과 ---------- */

export function resultView(ctx) {
  const { plan } = ctx;
  const res = ctx.s.res;
  const book = BOOKS[res.k];
  const roles = CAST[book.id];
  sfx.win?.();
  const root = h(
    'div',
    { class: 'bk-result' },
    headline('THE END is back!', `${book.title.ko}의 결말을 되찾았어요`, { e: '📗' }),
    coverArt(res.k, { small: true }),
    starRow(res.stars),
    h(
      'div',
      { class: 'bk-gotgems' },
      h('b', null, '✨ 황금 낱말을 얻었어요 (피날레에서 써요)'),
      ...book.gems.map((w) => h('span', { class: 'gm-chip bk-gem on' }, `✨ ${w}`, h('small', null, ` ${GEM_KO[w]}`)))
    )
  );
  const box = h('div', { class: 'bk-missions' });
  const draw = () => {
    const st = ctx.s.res;
    if (!st) return;
    clear(box);
    put(box, h('b', { class: 'bk-sub' }, '🤫 비밀 미션을 해냈나요? (솔직하게!)'));
    for (const p of ctx.local) {
      const r = roles[plan.cast[res.k][p]];
      const v = st.missions[p];
      put(
        box,
        h(
          'div',
          { class: 'bk-missionrow' },
          chip(plan, p, { level: false }),
          h('span', { class: 'gm-ko' }, r.mission.ko),
          h(
            'button',
            {
              type: 'button',
              class: `gm-chip${v === true ? ' on' : ''}`,
              onclick: () => ctx.act({ a: 'mission', p, ok: true }),
            },
            '✓ 했어요'
          ),
          h(
            'button',
            {
              type: 'button',
              class: `gm-chip${v === false ? ' on' : ''}`,
              onclick: () => ctx.act({ a: 'mission', p, ok: false }),
            },
            '아직'
          )
        )
      );
    }
    const wait = waitingFor(ctx.s, plan);
    put(
      box,
      waitLine(plan, wait) ?? '',
      h(
        'button',
        {
          type: 'button',
          class: 'btn primary big',
          disabled: wait.length > 0,
          onclick: () => ctx.act({ a: 'result.next' }),
        },
        '📚 도서관으로 돌아가기'
      )
    );
  };
  draw();
  put(root, box);
  return { el: root, update: draw };
}

/* ---------- 도서관 보드판 ---------- */

export function hubView(ctx) {
  const { plan } = ctx;
  const hub = ctx.s.hub;
  const k = hub.k;
  const roller = k % plan.n;
  const root = h(
    'div',
    { class: 'bk-hub' },
    headline('The Library Map', '도서관 보드판 — 주사위를 굴려 칸으로', { e: '🗺️' })
  );
  if (hub.phase === 'roll') {
    put(
      root,
      boardArt(plan.hub, { done: ctx.s.book, token: { kind: 'book', k } }),
      bi(ROLL_LINE, ctx.devLv),
      h('p', { class: 'bk-big' }, '🎲 ', chip(plan, roller, { level: false }), ' 차례예요!'),
      h(
        'button',
        {
          type: 'button',
          class: `btn ${ctx.local.includes(roller) ? 'primary' : ''} big`,
          onclick: () => (sfx.click?.(), ctx.act({ a: 'roll' })),
        },
        ctx.local.includes(roller) ? '🎲 주사위 굴리기!' : '🎲 대신 굴리기'
      ),
      h('p', { class: 'gm-ko bk-soft' }, '칸: 🔥 밸런스 수다 · ❓ 팀 퀴즈 · 🖤 잉크 함정(순발력) · ⭐ 퀼의 선물')
    );
    return { el: root };
  }
  // 굴러가는 중
  const die = h('div', { class: 'bk-diebox' }, dieArt(1, { rolling: true }));
  const map = h('div', null, boardArt(plan.hub, { done: ctx.s.book, token: { kind: 'book', k } }));
  put(root, die, map);
  const t = setTimeout(() => {
    put(clear(die), dieArt(hub.roll));
    put(clear(map), boardArt(plan.hub, { done: ctx.s.book, token: { kind: 'space', seg: k, idx: hub.roll - 1 } }));
    const info = EVENT_INFO[hub.kind];
    put(
      die,
      h('p', { class: 'bk-big' }, `${hub.roll}! → ${info.e} ${info.name.en}`, h('small', null, ` ${info.name.ko}`))
    );
    sfx.collect?.();
  }, 900);
  return { el: root, destroy: () => clearTimeout(t) };
}

/* ---------- 칸 이벤트 ---------- */

export function eventView(ctx) {
  const { plan } = ctx;
  const ev = ctx.s.ev;
  const info = EVENT_INFO[ev.kind];
  const root = h(
    'div',
    { class: `bk-event ev-${ev.kind}` },
    headline(info.name.en, `${info.name.ko} (${info.from})`, { e: info.e })
  );
  if (ev.kind === 'balance') return balance(ctx, root);
  if (ev.kind === 'quiz') return quiz(ctx, root);
  if (ev.kind === 'trap') return trap(ctx, root);
  put(
    root,
    h(
      'div',
      { class: 'bk-gift' },
      portrait3('quill', 'happy'),
      bi(
        {
          en: "Here's a golden star for you. You're doing great, Page Keepers!",
          ko: '황금 별 선물이야. 아주 잘하고 있어, 책 지킴이들!',
        },
        ctx.devLv,
        { who: 'quill' }
      )
    ),
    h(
      'button',
      { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'ev.done' }) },
      '⭐ 고마워, 퀼!'
    )
  );
  return { el: root };
}

function balance(ctx, root) {
  const { plan } = ctx;
  const q = BALANCE[ctx.s.ev.q];
  const body = h('div');
  put(
    root,
    h(
      'div',
      { class: 'bk-wyr' },
      h('p', { class: 'gm-en big', lang: 'en' }, `Would you rather ${q.a.en} or ${q.b.en}?`),
      h('p', { class: 'gm-ko' }, `${q.a.ko} vs ${q.b.ko}`)
    ),
    body
  );
  const draw = () => {
    const ev = ctx.s.ev;
    if (!ev || ev.kind !== 'balance') return;
    clear(body);
    if (!ev.shown) {
      for (const p of ctx.local) {
        const v = ev.picks[p];
        put(
          body,
          h(
            'div',
            { class: 'bk-pickrow' },
            chip(plan, p, { level: false }),
            secret(
              plan,
              p,
              () =>
                h(
                  'div',
                  { class: 'bk-ab' },
                  h(
                    'button',
                    {
                      type: 'button',
                      class: `btn big${v === 'a' ? ' primary' : ''}`,
                      onclick: () => ctx.act({ a: 'ev.pick', p, side: 'a' }),
                    },
                    `🅰️ ${q.a.en}`
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      class: `btn big${v === 'b' ? ' primary' : ''}`,
                      onclick: () => ctx.act({ a: 'ev.pick', p, side: 'b' }),
                    },
                    `🅱️ ${q.b.en}`
                  )
                ),
              { shared: ctx.shared && v === undefined, label: '비밀 선택' }
            )
          )
        );
      }
      put(
        body,
        h('p', { class: 'gm-ko' }, '모두 고르면 동시에 공개돼요!'),
        waitLine(plan, waitingFor(ctx.s, plan)) ?? ''
      );
      return;
    }
    const side = (x) => [...Array(plan.n).keys()].filter((p) => ev.picks[p] === x);
    put(
      body,
      h(
        'div',
        { class: 'bk-sides' },
        h('div', null, h('b', null, `🅰️ ${q.a.en}`), ...side('a').map((p) => chip(plan, p, { level: false }))),
        h('div', null, h('b', null, `🅱️ ${q.b.en}`), ...side('b').map((p) => chip(plan, p, { level: false })))
      ),
      h('p', { class: 'bk-big' }, '🔥 한 사람씩 왜 골랐는지 영어로 말해요!'),
      phrase('이렇게 말해요', byLv(BALANCE_FRAMES, ctx.devLv), ctx.devLv),
      h(
        'button',
        { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'ev.done' }) },
        '다 말했어요 → 다음'
      )
    );
  };
  draw();
  return { el: root, update: draw };
}

function quiz(ctx, root) {
  const { plan } = ctx;
  const body = h('div');
  put(root, body);
  let lastQi = -1;
  const draw = () => {
    const ev = ctx.s.ev;
    if (!ev || ev.kind !== 'quiz') return;
    if (ev.done) {
      put(
        clear(body),
        h(
          'p',
          { class: `bk-big ${ev.ok ? 'ok' : 'bad'}` },
          ev.ok ? `🎉 ${QUIZ_NEED}개 연속 정답! (+⭐)` : '😅 이번엔 아쉬워요. 다음에 또!'
        ),
        h('button', { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'ev.done' }) }, '다음으로')
      );
      return;
    }
    if (ev.qi === lastQi) return;
    if (ev.last && lastQi >= 0) ev.last.ok ? sfx.ok?.() : sfx.bad?.();
    lastQi = ev.qi;
    const deal = quizDeal(plan, ev.qi);
    put(
      clear(body),
      h(
        'div',
        { class: 'bk-streak' },
        ...[...Array(QUIZ_NEED).keys()].map((i) => h('span', { class: i < ev.streak ? 'on' : '' }, '●')),
        h('small', null, ` 연속 정답 ${ev.streak}/${QUIZ_NEED}`)
      ),
      ev.last
        ? h(
            'p',
            { class: `gm-msg ${ev.last.ok ? 'ok' : 'bad'}` },
            ev.last.ok ? '✅ 정답!' : `❌ 틀렸어요 (연속이 0으로!)`
          )
        : null,
      bi(deal.q.q, ctx.devLv, { big: true }),
      h('p', { class: 'gm-ko' }, '정답 보기는 한 사람 폰에만 있어요! "I have it!" 하고 외친 사람이 눌러요.')
    );
    const mine = deal.opts.map((o, i) => ({ o, i })).filter(({ i }) => ctx.local.includes(deal.holder[i]));
    put(
      body,
      h(
        'div',
        { class: 'bk-options' },
        ...mine.map(({ o, i }) =>
          h(
            'button',
            {
              type: 'button',
              class: 'btn big bk-option',
              'data-opt': o,
              onclick: () => ctx.act({ a: 'ev.ans', p: deal.holder[i], opt: o }),
            },
            o,
            ctx.shared ? h('small', null, ` (${nameOf(plan, deal.holder[i])})`) : null
          )
        )
      ),
      phrase(
        '함께 쓰는 말',
        { en: 'I have it! / Not me. / Who has it?', ko: '나한테 있어! / 난 없어 / 누구한테 있어?' },
        ctx.devLv
      )
    );
  };
  draw();
  return { el: root, update: draw };
}

function trap(ctx, root) {
  const { plan } = ctx;
  const k = ctx.s.ev.k;
  const stage = h('div', { class: 'bk-microstage' });
  const status = h('div');
  put(
    root,
    bi(
      {
        en: 'The Blot set an ink trap! Beat the quick game to escape.',
        ko: '블롯이 잉크 함정을 놓았어요! 빠른 미니게임을 통과해 빠져나가요.',
      },
      ctx.devLv
    ),
    stage,
    status
  );
  let stop = null;
  let dead = false;
  const queue = () => (ctx.s.ev?.kind === 'trap' ? ctx.local.filter((p) => !ctx.s.ev.done[p]) : []);
  const next = () => {
    stop?.();
    stop = null;
    if (dead) return;
    const left = queue();
    if (!left.length) return;
    const p = left[0];
    put(clear(stage), h('p', { class: 'bk-big' }, chip(plan, p), ' 차례!'));
    const play = h('div');
    put(stage, play);
    stop = playMicro(plan.hub.traps[k][p], play, {
      level: plan.levels[p],
      easy: ctx.easy(p),
      rng: rngFor(plan.seed, `trapgame${k}:${p}`),
      onResult: (ok) => {
        ctx.act({ a: 'ev.trap', p, ok });
        setTimeout(next, 900);
      },
    });
  };
  const draw = () => {
    const ev = ctx.s.ev;
    if (!ev || ev.kind !== 'trap') return;
    clear(status);
    const wait = waitingFor(ctx.s, plan);
    if (!wait.length)
      put(
        status,
        h('p', { class: 'bk-big ok' }, '🎉 모두 빠져나왔어요!'),
        h('button', { type: 'button', class: 'btn primary big', onclick: () => ctx.act({ a: 'ev.done' }) }, '다음으로')
      );
    else put(status, waitLine(plan, wait) ?? '');
  };
  next();
  draw();
  return {
    el: root,
    update: draw,
    destroy: () => {
      dead = true;
      stop?.();
    },
  };
}

/* ---------- 수료증 ---------- */

export function endView(ctx) {
  const { plan } = ctx;
  const st = ctx.s;
  const F = st.fin;
  const total = totalStars(st);
  sfx.win?.();
  const ms = (st.t1 || Date.now()) - (st.t0 || Date.now());
  return {
    el: h(
      'div',
      { class: 'bk-cert' },
      h(
        'div',
        { class: 'bk-certframe' },
        h('p', { class: 'bk-certtop' }, '📚 Page Keepers Certificate'),
        h('b', { class: 'bk-certtitle' }, TITLE3.ko),
        h('div', { class: 'gm-faces' }, ...plan.players.map((_, p) => chip(plan, p))),
        h('p', { class: 'bk-big' }, `⭐ ${total} / ${STARS_MAX}`),
        h(
          'div',
          { class: 'bk-certbooks' },
          ...BOOKS.map((b, k) =>
            h('div', { class: 'bk-certbook' }, coverArt(k, { small: true }), starRow(st.score.books[k] ?? 0))
          )
        ),
        h(
          'p',
          { class: 'gm-ko' },
          `책 입구 ${st.score.portal}/5 · 칸 이벤트 ${st.score.events} · 비밀 미션 ${st.score.missions}/5 · 피날레 ${st.score.finale}/3${st.score.sync ? ' · 합창 딱 맞음 +1' : ''}`
        ),
        F?.lines
          ? h(
              'div',
              { class: 'bk-endlines' },
              h('b', null, '✒️ The Story of the Blot — our ending'),
              ...[...Array(plan.n).keys()].map((p) =>
                h(
                  'p',
                  { class: 'bk-endline' },
                  h('span', { lang: 'en' }, F.lines[p]?.text ?? '…'),
                  ' — ',
                  emojiOf(plan, p),
                  nameOf(plan, p)
                )
              )
            )
          : null,
        h(
          'p',
          { class: 'gm-ko' },
          `함께한 시간 ${clockText(Math.max(0, ms))} · 영어로 말한 횟수 ${st.said}번 · ${new Date().toLocaleDateString('ko-KR')}`
        ),
        h('p', { class: 'bk-theend' }, 'THE END')
      ),
      h('button', { type: 'button', class: 'btn primary big', onclick: () => ctx.exit() }, '처음으로')
    ),
  };
}
