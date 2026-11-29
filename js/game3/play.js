// 미션 3 진행 화면 (책 속으로! 사라진 결말).
// 방장 폰이 규칙을 돌리고(room.js), 모든 폰은 받은 상태로 같은 화면을 그린다. 서버가 안 되면 한 기기 모드로 한다.

import { h, clear, toast, iconBtn } from '../ui.js';
import { icon } from '../icons.js';
import {
  addGameLog,
  gameDeviceId,
  getGameBlobs3,
  getGamePrefs,
  setGameBlobs3,
  setGameSave,
  updateGamePrefs,
} from '../store.js';
import { keepAwake } from '../services/wake-lock.js';
import { levelRank } from '../game/logic.js';
import { setSound, sfx } from '../game/sfx.js';
import { hush } from '../game/voice.js';
import { RT_CONFIG, realtimeTransport } from './net.js';
import { createRoom } from './room.js';
import { buildPlan } from './plan.js';
import { initialState, makeReducer, totalStars } from './rules.js';
import { BOOKS, TITLE3 } from './story.js';
import { bandArt } from './art.js';
import { chip, nameOf, put } from './kit.js';
import {
  castView,
  endView,
  eventView,
  hubView,
  lobbyView,
  portalView,
  resultView,
  shareJoin,
  talkView,
} from './views.js';
import { itoView } from './v-ito.js';
import { shipView } from './v-ship.js';
import { mirrorView } from './v-mirror.js';
import { relayView } from './v-relay.js';
import { liarView } from './v-liar.js';
import { bookView, chantView, fillView, readView, writeView } from './v-finale.js';

export const TOPIC = (code) => `eh3-${code}`;

/** 이 폰의 저장 (방장이면 진행 상태도) */
export function newSave3(code, { host = false, local = [], mode = 'online', dev = gameDeviceId() } = {}) {
  return {
    v: 1,
    mission: 3,
    code,
    dev,
    host,
    local,
    mode,
    state: host ? initialState({ code, hostDev: dev }) : null,
    at: Date.now(),
  };
}

function viewKey(s) {
  switch (s.stage) {
    case 'talk':
      return `talk:${s.talk.id}:${s.talk.line}`;
    case 'portal':
      return `portal:${s.portal.k}:${s.portal.phase}`;
    case 'cast':
      return `cast:${s.book}`;
    case 'chapter': {
      const c = s.ch;
      if (c.kind === 'alice') return `ito:${c.r}:${c.sub.phase === 'result' ? 'res' : 'play'}`;
      if (c.kind === 'island') return `ship:${c.r}:${c.phase}`;
      if (c.kind === 'jack') return `mir:${c.t}:${c.phase}:${c.phase === 'run' ? '' : c.idx}`;
      if (c.kind === 'world') return `rel:${c.phase}:${c.step}:${c.album ? `${c.album.c}:${c.album.s}` : ''}`;
      return `liar:${c.r}:${c.phase}`;
    }
    case 'result':
      return `res:${s.res?.k}`;
    case 'hub':
      return `hub:${s.hub.k}:${s.hub.phase}`;
    case 'event':
      return `ev:${s.ev.kind}:${s.ev.k}`;
    case 'finale': {
      const f = s.fin;
      const sub = f.phase.startsWith('line') ? (f.sub?.phase === 'result' ? 'res' : 'play') : '';
      return `fin:${f.phase}:${sub}`;
    }
    default:
      return s.stage;
  }
}

/** 게임 방이 쓰일 때마다 서버에 한 줄 남긴다(무료 프로젝트가 1주일 쉬면 잠들기 때문). 함수가 없으면(SQL 안 넣음) 조용히 넘어간다 */
const TOUCH_KEY = 'eh.game3touch.v1';
function touchServer(rt, code, players) {
  try {
    // SQL을 아직 안 넣었으면(404) 사흘 동안은 다시 묻지 않는다
    const memo = JSON.parse(localStorage.getItem(TOUCH_KEY) || 'null');
    if (memo?.missing && Date.now() - memo.at < 3 * 86400000) return;
    fetch(`${rt.url}/rest/v1/rpc/eh3_touch`, {
      method: 'POST',
      headers: { apikey: rt.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_code: code, p_players: players }),
    })
      .then((r) => localStorage.setItem(TOUCH_KEY, JSON.stringify({ missing: r.status === 404, at: Date.now() })))
      .catch(() => {});
  } catch {
    /* 오프라인 · 저장 공간 막힘 */
  }
}

export function openGame3(hostEl, save, { onExit, onRestart } = {}) {
  const plan = buildPlan(save.code);
  const n = plan.n;
  save.dev ??= gameDeviceId();
  save.local = (save.local || []).filter((p) => p >= 0 && p < n);
  let prefs = getGamePrefs();
  setSound(prefs.sound);
  let showKo = true;
  let peers = [];
  let status = save.mode === 'solo' ? 'solo' : 'connecting';
  let closed = false;
  let logged = false;
  let curKey = null;
  let curView = null;
  let pending = false;
  const openedAt = Date.now();
  const seenAt = new Map(); // 기기별로 마지막으로 접속이 보인 때 (잠깐 끊긴 건 경고하지 않는다)

  /* ---------- 뼈대 ---------- */

  const root = h('div', { class: 'gm-root bk-root', role: 'application', 'aria-label': TITLE3.en });
  const top = h('div', { class: 'gm-top' });
  const band = h('div', { class: 'bk-bandbox' });
  const main = h('div', { class: 'bk-main' });
  const bottom = h('div', { class: 'gm-bottom bk-bottom' });
  const overlay = h('div', { class: 'gm-overlay' });
  put(root, top, band, main, bottom, overlay);
  put(hostEl, root);
  document.body.classList.add('gm-lock');
  keepAwake('game', true);

  const titleEl = h('div', { class: 'gm-title' });
  const netChip = h('span', { class: 'bk-netchip' });
  const starChip = h('span', { class: 'gm-gems' });
  put(
    top,
    iconBtn('list', '메뉴', () => openMenu(), 'icon-btn gm-ib light'),
    titleEl,
    netChip,
    starChip
  );

  const persistSave = () => setGameSave(save, 3);

  /* ---------- 연결 · 방 ---------- */

  // 시험할 때만 globalThis.__EH_RT__ 로 흉내 서버를 쓴다
  const rt = globalThis.__EH_RT__ ?? RT_CONFIG;
  const transport =
    save.mode === 'solo'
      ? null
      : realtimeTransport({ url: rt.url, key: rt.key, topic: TOPIC(save.code), presenceKey: save.dev });
  const room = createRoom({
    transport,
    now: globalThis.__EH_CLOCK__ ?? (() => Date.now()), // 시험에서만 시계를 빠르게 돌린다
    dev: save.dev,
    host: save.host,
    state: save.host ? (save.state ?? initialState({ code: save.code, hostDev: save.dev })) : null,
    reduce: save.host ? makeReducer(plan) : null,
    meta: { local: save.local },
    onState: () => scheduleRender(),
    onPeers: (list) => {
      peers = list;
      for (const m of list) seenAt.set(m.dev, Date.now());
      scheduleRender();
    },
    onStatus: (st) => {
      status = st;
      if (st === 'budget')
        toast('메시지를 너무 많이 보내 연결을 쉬어요. 메뉴에서 다시 연결할 수 있어요.', { ms: 5000 });
      scheduleRender();
    },
    onBlob: () => scheduleRender(),
    persist: (s) => {
      save.state = s;
      persistSave();
    },
    persistBlobs: (b) => setGameBlobs3(save.code, b),
    blobs: save.host ? getGameBlobs3(save.code) : {},
  });
  if (save.host && !save.state) save.state = room.state();
  persistSave();
  if (save.host && transport && !globalThis.__EH_RT__) touchServer(rt, save.code, n);
  room.act({ a: 'seat', local: save.local });

  /* ---------- 화면 문맥 ---------- */

  const helpBtns = new Set();
  const ctx = {
    plan,
    room,
    me: { dev: save.dev, host: save.host },
    get mode() {
      return save.mode;
    },
    get s() {
      return room.state();
    },
    get local() {
      return save.local;
    },
    get shared() {
      return save.local.length > 1;
    },
    get devLv() {
      return save.local.reduce(
        (lo, p) => (levelRank(plan.levels[p]) < levelRank(lo) ? plan.levels[p] : lo),
        save.local.length ? 'im3' : plan.minLv
      );
    },
    get tier() {
      return levelRank(ctx.devLv) <= 1 ? 'easy' : 'hard';
    },
    get prefs() {
      return prefs;
    },
    get online() {
      return status === 'open';
    },
    get peers() {
      return peers;
    },
    act: (a) => room.act(a),
    now: () => room.hostNow(),
    easy: (p) => Boolean(room.state()?.easy?.[p]),
    blob: (id) => room.blob(id),
    putBlob: (id, d) => room.putBlob(id, d),
    need: (ids) => room.need(ids),
    showKo: (v) => (v === undefined ? showKo : (showKo = v)),
    setLocal(list) {
      save.local = [...new Set(list)].filter((p) => p >= 0 && p < n).sort();
      persistSave();
      room.setMeta({ local: save.local });
      room.act({ a: 'seat', local: save.local });
      remount();
    },
    helpBtn(p, what) {
      if (p === undefined) return null;
      const b = h('button', { type: 'button', class: 'gm-chip small bk-helpbtn' });
      const draw = () => {
        const s = room.state();
        const easy = s?.easy?.[p];
        const asked = s?.help?.some((x) => x.p === p);
        b.disabled = Boolean(easy || asked);
        b.textContent = easy
          ? `😊 ${nameOf(plan, p)} 쉬운 모드 켜짐`
          : asked
            ? '🙋 방장이 보고 있어요…'
            : `🙋 ${n > 1 ? '방장에게 ' : ''}도움 요청`;
      };
      b.onclick = () => {
        room.act({ a: 'help', p, what });
        sfx.click?.();
      };
      b.__draw = draw;
      helpBtns.add(b);
      draw();
      return b;
    },
    exit: () => close(),
  };

  /* ---------- 그리기 ---------- */

  function scheduleRender() {
    if (pending || closed) return;
    pending = true;
    setTimeout(() => {
      pending = false;
      render();
    }, 0);
  }
  function remount() {
    curKey = null;
    render();
  }

  function makeView(s) {
    switch (s.stage) {
      case 'lobby':
        return lobbyView(ctx);
      case 'talk':
        return talkView(ctx);
      case 'portal':
        return portalView(ctx);
      case 'cast':
        return castView(ctx);
      case 'result':
        return resultView(ctx);
      case 'hub':
        return hubView(ctx);
      case 'event':
        return eventView(ctx);
      case 'end':
        return endView(ctx);
      case 'chapter': {
        const c = s.ch;
        if (c.kind === 'alice')
          return itoView(ctx, {
            round: plan.ito[c.r],
            sub: () => ctx.s.ch.sub,
            roses: () => ctx.s.ch.roses,
            last: c.r >= plan.ito.length - 1,
          });
        if (c.kind === 'island')
          return shipView(ctx, { round: c.r, sub: () => ctx.s.ch?.sub, phase: () => ctx.s.ch.phase });
        if (c.kind === 'jack') return mirrorView(ctx);
        if (c.kind === 'world') return relayView(ctx);
        return liarView(ctx);
      }
      case 'finale': {
        const f = s.fin;
        if (f.phase === 'storm' || f.phase === 'storm-end')
          return shipView(ctx, {
            round: 0,
            finale: true,
            sub: () => ctx.s.fin?.sub,
            phase: () => (ctx.s.fin.phase === 'storm' ? 'run' : 'end'),
          });
        if (f.phase === 'line' || f.phase === 'line-end')
          return itoView(ctx, { round: plan.itoFinal, sub: () => ctx.s.fin.sub, finale: true });
        if (f.phase === 'fill') return fillView(ctx);
        if (f.phase === 'read') return readView(ctx);
        if (f.phase === 'write') return writeView(ctx);
        if (f.phase === 'book') return bookView(ctx);
        if (f.phase === 'chant') return chantView(ctx);
        return { el: h('p', { class: 'bk-big' }, '✨') };
      }
      default:
        return { el: h('p', null, '…') };
    }
  }

  function bandFor(s) {
    if (s.stage === 'finale' || (s.stage === 'talk' && ['fin-in', 'twist', 'write', 'ending'].includes(s.talk?.id)))
      return 'last';
    if (
      ['chapter', 'cast', 'result'].includes(s.stage) ||
      (s.stage === 'talk' && /^(in|out)\d$/.test(s.talk?.id)) ||
      (s.stage === 'portal' && s.portal.phase === 'result')
    )
      return BOOKS[s.stage === 'result' ? s.res.k : s.book]?.id ?? 'library';
    return 'library';
  }
  let curBand = null;

  function drawTop(s) {
    const b = s ? bandFor(s) : 'library';
    if (b !== curBand) {
      curBand = b;
      put(clear(band), bandArt(b));
    }
    if (!s) titleEl.replaceChildren(h('b', null, TITLE3.ko), h('small', null, '방에 들어가는 중…'));
    else if (b === 'last') titleEl.replaceChildren(h('b', null, 'The Last Page'), h('small', null, '마지막 페이지'));
    else if (b !== 'library') {
      const k = s.stage === 'result' ? s.res.k : s.book;
      titleEl.replaceChildren(h('b', null, `${k + 1} · ${BOOKS[k].title.en}`), h('small', null, BOOKS[k].title.ko));
    } else
      titleEl.replaceChildren(
        h('b', null, 'The Library'),
        h('small', null, `${TITLE3.ko} · 책 ${Math.min(s.book, 5)}/5`)
      );
    netChip.className = `bk-netchip ${status}`;
    netChip.textContent =
      save.mode === 'solo'
        ? '📱'
        : status === 'open'
          ? `🟢 ${Math.max(1, peers.length)}`
          : status === 'budget'
            ? '⏸️'
            : '🔴';
    netChip.title = save.mode === 'solo' ? '한 기기 모드' : status === 'open' ? '실시간 연결됨' : '연결 중…';
    starChip.replaceChildren(icon('star', { size: 15 }), String(s ? totalStars(s) : 0));
  }

  function drawBottom(s) {
    clear(bottom);
    if (!s) return;
    // 방장: 도움 요청 수락
    if (save.host && s.help.length) {
      for (const req of s.help)
        put(
          bottom,
          h(
            'div',
            { class: 'bk-helpreq' },
            h('span', null, '🙋 ', chip(plan, req.p, { level: false }), ` ${req.what || '쉬운 모드'}`),
            h(
              'button',
              { type: 'button', class: 'btn small primary', onclick: () => room.act({ a: 'help.ok', id: req.id }) },
              '수락'
            ),
            h(
              'button',
              { type: 'button', class: 'btn small', onclick: () => room.act({ a: 'help.no', id: req.id }) },
              '다음에'
            )
          )
        );
    }
    // 손님: 방장 폰이 안 보이면 알림
    const hostSeen = save.host || peers.some((m) => m.host);
    if (!save.host && save.mode !== 'solo' && status === 'open' && !hostSeen)
      put(bottom, h('p', { class: 'bk-warn' }, '👑 방장 폰이 연결되어 있지 않아요. 방장 폰에서 게임을 열어 두세요.'));
    const off = [...new Set(Object.values(s.seats))].filter(
      (d) =>
        d !== save.dev &&
        save.mode !== 'solo' &&
        !peers.some((m) => m.dev === d) &&
        Date.now() - (seenAt.get(d) ?? openedAt) > 8000
    );
    if (save.host && status === 'open' && s.stage !== 'lobby' && off.length)
      put(
        bottom,
        h(
          'p',
          { class: 'bk-warn' },
          '🟠 연결이 끊긴 폰이 있어요: ',
          ...Object.entries(s.seats)
            .filter(([, d]) => off.includes(d))
            .map(([p]) => chip(plan, Number(p), { level: false })),
          ' (메뉴 → 막힌 단계 넘기기)'
        )
      );
  }

  function render() {
    if (closed) return;
    const s = room.state();
    drawTop(s);
    drawBottom(s);
    for (const b of helpBtns) if (!b.isConnected && curKey) helpBtns.delete(b);
    for (const b of helpBtns) b.__draw?.();
    if (!s) {
      if (curKey !== 'wait') {
        curView?.destroy?.();
        curView = null;
        curKey = 'wait';
        put(
          clear(main),
          h(
            'div',
            { class: 'bk-waitroom' },
            h('p', { class: 'bk-big' }, '📡 방에 들어가는 중…'),
            h(
              'p',
              { class: 'gm-ko' },
              '방장 폰(팀을 만든 폰)에서 이 게임이 열려 있어야 해요. 인터넷이 연결됐는지도 확인해요.'
            ),
            h('button', { type: 'button', class: 'btn', onclick: () => transport?.reconnect() }, '다시 연결')
          )
        );
      }
      return;
    }
    if (s.stage === 'end' && !logged) {
      logged = true;
      addGameLog({
        at: s.t1 || Date.now(),
        mission: 3,
        players: plan.players,
        stars: Math.max(1, Math.round((totalStars(s) / 34) * 3)),
        total: totalStars(s),
        ms: (s.t1 || Date.now()) - (s.t0 || Date.now()),
        said: s.said,
      });
    }
    const key = viewKey(s);
    if (key !== curKey) {
      hush();
      curView?.destroy?.();
      curKey = key;
      curView = makeView(s);
      put(clear(main), curView.el);
      main.scrollTo?.(0, 0);
    } else curView?.update?.(ctx);
  }

  /* ---------- 메뉴 ---------- */

  let panelEl = null;
  function closePanel() {
    panelEl?.remove();
    panelEl = null;
  }
  function openMenu() {
    closePanel();
    const s = room.state();
    const localBox = h('div', { class: 'chips' });
    plan.players.forEach((_, p) => {
      const on = save.local.includes(p);
      put(
        localBox,
        h(
          'button',
          {
            type: 'button',
            class: `chip${on ? ' on' : ''}`,
            onclick: () => (ctx.setLocal(on ? save.local.filter((x) => x !== p) : [...save.local, p]), openMenu()),
          },
          chip(plan, p)
        )
      );
    });
    panelEl = h(
      'section',
      { class: 'gm-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': '메뉴' },
      h(
        'header',
        { class: 'gm-panel-head' },
        h('div', { class: 'gm-panel-title' }, '메뉴'),
        iconBtn('x', '닫기', closePanel, 'icon-btn gm-x')
      ),
      h(
        'div',
        { class: 'gm-panel-body stack' },
        h('b', null, '이 폰으로 하는 사람'),
        localBox,
        h(
          'div',
          { class: 'row wrap' },
          h(
            'button',
            {
              type: 'button',
              class: 'btn small',
              onclick: () => ((prefs = updateGamePrefs({ sound: !prefs.sound })), setSound(prefs.sound), openMenu()),
            },
            prefs.sound ? '🔊 소리 켜짐' : '🔇 소리 꺼짐'
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'btn small',
              onclick: () => ((prefs = updateGamePrefs({ autoRead: !prefs.autoRead })), openMenu()),
            },
            prefs.autoRead ? '🗣️ 자동 읽기 켜짐' : '🤐 자동 읽기 꺼짐'
          )
        ),
        save.mode !== 'solo'
          ? h(
              'div',
              { class: 'row wrap' },
              h(
                'button',
                { type: 'button', class: 'btn small', onclick: () => shareJoin(save.code) },
                '🔗 참가 링크 공유'
              ),
              h('button', { type: 'button', class: 'btn small', onclick: () => transport?.reconnect() }, '📡 다시 연결')
            )
          : null,
        save.host && save.mode !== 'solo' && onRestart
          ? h(
              'button',
              {
                type: 'button',
                class: 'btn',
                onclick: () => {
                  if (window.confirm?.('인터넷 없이 이 폰 하나로 계속할까요? 다른 폰은 연결이 끊겨요.') === false)
                    return;
                  save.mode = 'solo';
                  save.local = plan.players.map((_, i) => i);
                  if (save.state) for (let p = 0; p < n; p++) save.state.seats[p] = save.dev;
                  persistSave();
                  closePanel();
                  onRestart(save);
                },
              },
              '📱 한 기기 모드로 바꾸기'
            )
          : null,
        save.host && s && s.stage !== 'lobby' && s.stage !== 'end'
          ? h(
              'button',
              {
                type: 'button',
                class: 'btn',
                onclick: () => {
                  if (window.confirm?.('지금 단계를 건너뛸까요? (폰이 꺼졌거나 막혔을 때만 써요)') === false) return;
                  room.act({ a: 'host.skip' });
                  closePanel();
                },
              },
              '⏭️ 방장: 막힌 단계 넘기기'
            )
          : null,
        h(
          'p',
          { class: 'hint' },
          save.host
            ? '👑 이 폰이 방장이에요. 방장 폰이 게임을 진행하니 끄지 마세요.'
            : '방장 폰이 게임을 진행해요. 이 폰은 언제든 나갔다 들어와도 돼요.'
        ),
        h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, '게임 나가기 (진행은 저장돼요)')
      )
    );
    put(overlay, panelEl);
  }

  render();

  function close() {
    if (closed) return;
    closed = true;
    hush();
    curView?.destroy?.();
    room.close();
    root.remove();
    document.body.classList.remove('gm-lock');
    keepAwake('game', false);
    onExit?.();
  }

  return {
    close,
    /** 시험용 */
    room,
    ctx,
  };
}
