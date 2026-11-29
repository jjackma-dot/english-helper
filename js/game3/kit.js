// 미션 3 화면 조각: 두 언어 글, 말할 문장 상자, 10·20·30초 힌트, 사람 칩, 남은 시간, 별, 비밀 보기(한 폰에 여럿일 때).

import { h, clear, iconBtn } from '../ui.js';
import { icon } from '../icons.js';
import { tappableEnglish } from '../components/word-sheet.js';
import { LEVEL_INFO, avatarOf, levelRank } from '../game/logic.js';
import { say } from '../game/voice.js';
import { sfx } from '../game/sfx.js';
import { HINT_WAIT } from '../game2/case.js';

/** el.append와 같지만 null·false는 뺀다 (DOM append는 null을 "null" 글자로 넣는다) */
export const put = (el, ...nodes) => {
  el.append(...nodes.flat().filter((x) => x != null && x !== false));
  return el;
};

export const slowFor = (lv) => levelRank(lv) <= 1;

export const speakBtn = (text, who = 'narrator', lv = 'im1') =>
  iconBtn('volume', '읽어 주기', () => say(text, who, { slow: slowFor(lv) }), 'icon-btn gm-ib');

/** 영어 글 (IM2·IM3은 낱말을 누르면 뜻) + 한국어 (Basic·IM1은 늘, IM2·IM3은 버튼으로) */
export function bi(t, lv, { who = 'narrator', cls = '', big = false, read = true } = {}) {
  if (!t) return null;
  const en =
    levelRank(lv) >= 2
      ? tappableEnglish(t.en, { source: '영어 게임', tag: 'p', cls: `gm-en ${cls}` })
      : h('p', { class: `gm-en ${cls}`, lang: 'en' }, t.en);
  if (big) en.classList?.add('big');
  const ko = t.ko ? h('p', { class: 'gm-ko', hidden: levelRank(lv) >= 2 }, t.ko) : null;
  const koBtn =
    t.ko && levelRank(lv) >= 2
      ? h('button', { type: 'button', class: 'gm-chip small', onclick: () => (ko.hidden = !ko.hidden) }, '한국어')
      : null;
  return h(
    'div',
    { class: 'gm-bi' },
    h('div', { class: 'gm-bi-row' }, en, read ? speakBtn(t.en, who, lv) : null),
    ko,
    koBtn
  );
}

/** 말할 문장 상자 */
export function phrase(label, t, lv, { who = 'narrator' } = {}) {
  if (!t) return null;
  return h(
    'div',
    { class: 'gm-phrase' },
    h('div', { class: 'gm-phrase-label' }, icon('chat', { size: 16 }), label),
    bi(t, lv, { who })
  );
}

/** 사람 칩 */
export function chip(plan, p, { level = true, cls = '' } = {}) {
  if (p < 0) return h('span', { class: `gm-who ${cls}` }, h('span', { class: 'gm-emoji' }, '🪶'), 'Quill');
  const pl = plan.players[p];
  const a = avatarOf(pl.avatar);
  return h(
    'span',
    { class: `gm-who ${cls}` },
    h('span', { class: 'gm-emoji' }, a.emoji),
    a.name,
    level ? h('small', null, LEVEL_INFO[pl.level].label) : null
  );
}
export const nameOf = (plan, p) => (p < 0 ? 'Quill' : avatarOf(plan.players[p].avatar).name);
export const emojiOf = (plan, p) => (p < 0 ? '🪶' : avatarOf(plan.players[p].avatar).emoji);

/**
 * 힌트 셋: 10초 · 20초 · 30초를 기다려야 하나씩 열린다 (지난 미션과 같은 규칙). 마지막은 그대로 읽을 문장
 * @param {{en: string, ko: string}[]} list
 */
export function hintBox(list, lv, { title = '힌트', easy = false } = {}) {
  const start = Date.now();
  const opened = new Set();
  const box = h('div', { class: 'bk-hints' });
  const row = h('div', { class: 'bk-hintrow' });
  const out = h('div', { class: 'bk-hintout' });
  put(box, h('b', { class: 'bk-hint-title' }, '💡 ', title), row, out);
  const draw = () => {
    clear(row);
    list.forEach((t, i) => {
      const at = easy ? 0 : HINT_WAIT[i] * 1000;
      const left = Math.max(0, Math.ceil((start + at - Date.now()) / 1000));
      const prevOk = i === 0 || opened.has(i - 1);
      const ready = left === 0 && prevOk;
      put(
        row,
        h(
          'button',
          {
            type: 'button',
            class: `gm-chip small bk-hintbtn${opened.has(i) ? ' on' : ''}`,
            disabled: !ready && !opened.has(i),
            onclick: () => {
              opened.add(i);
              sfx.click?.();
              put(clear(out), ...[...opened].sort().map((k) => bi(list[k], lv)));
              draw();
            },
          },
          opened.has(i)
            ? `힌트 ${i + 1} ✓`
            : ready
              ? `힌트 ${i + 1}`
              : prevOk
                ? `힌트 ${i + 1} · ${left}초`
                : `힌트 ${i + 1} 🔒`
        )
      );
    });
  };
  draw();
  const timer = setInterval(() => {
    if (!box.isConnected && Date.now() - start > 2000) return clearInterval(timer);
    if (opened.size < list.length) draw();
  }, 1000);
  return { el: box, destroy: () => clearInterval(timer) };
}

/** 남은 시간 (방장 시계 기준) */
export function countdown(until, hostNow, { label = '', warn = 10 } = {}) {
  const el = h('span', { class: 'bk-count' });
  const draw = () => {
    const left = Math.max(0, Math.ceil((until - hostNow()) / 1000));
    el.textContent = `${label}${left}초`;
    el.classList.toggle('warn', left <= warn);
  };
  draw();
  const t = setInterval(draw, 250);
  return { el, stop: () => clearInterval(t) };
}

/** 시간 막대 (0~1) */
export function timeBar(from, until, hostNow) {
  const fill = h('span', { class: 'bk-barfill' });
  const el = h('div', { class: 'bk-bar' }, fill);
  const draw = () => {
    const f = Math.max(0, Math.min(1, (until - hostNow()) / Math.max(1, until - from)));
    fill.style.width = `${(f * 100).toFixed(1)}%`;
    el.classList.toggle('warn', f < 0.3);
  };
  draw();
  const t = setInterval(draw, 200);
  return { el, stop: () => clearInterval(t) };
}

export const starRow = (n, max = 3) =>
  h(
    'div',
    { class: 'bk-stars', 'aria-label': `별 ${n}개` },
    ...[...Array(max).keys()].map((i) => h('span', { class: i < n ? 'on' : '' }, '★'))
  );

/** 아직 기다리는 사람 */
export function waitLine(plan, list, { text = '기다리는 중' } = {}) {
  if (!list.length) return null;
  return h('p', { class: 'bk-wait' }, `⏳ ${text}: `, ...list.map((p) => chip(plan, p, { level: false })));
}

/**
 * 비밀 보기: 한 폰에 여럿이면 눌러야 보이고(다른 사람은 눈 감기), 혼자면 바로 보인다
 * @param {() => HTMLElement} render
 */
export function secret(plan, p, render, { shared = false, label = '비밀 카드' } = {}) {
  if (!shared) return render();
  const box = h('div', { class: 'bk-secret' });
  const closed = () =>
    put(
      clear(box),
      h(
        'button',
        {
          type: 'button',
          class: 'btn big bk-peek',
          onclick: () => {
            sfx.click?.();
            put(
              clear(box),
              render(),
              h('button', { type: 'button', class: 'gm-chip small bk-hide', onclick: closed }, '🙈 가리기')
            );
          },
        },
        `👀 ${emojiOf(plan, p)} ${nameOf(plan, p)}의 ${label} 보기`
      ),
      h('p', { class: 'gm-ko' }, `${nameOf(plan, p)}만 보세요! 다른 사람은 눈을 감아요 🙈`)
    );
  closed();
  return box;
}

/** 큰 제목 줄 */
export const headline = (en, ko, { e = '' } = {}) =>
  h('div', { class: 'bk-head' }, h('b', { lang: 'en' }, e ? `${e} ${en}` : en), ko ? h('small', null, ko) : null);
