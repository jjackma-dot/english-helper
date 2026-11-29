// 오로라 특급 미스터리 진행 화면 (미션 2).
// 칸마다: 단서(무작위 손 미니게임을 통과하면 열림) → 영어로 주고받기 → 잠금 → 문 글자 → 문.
// 칸을 나서면 터널(각자 비밀 증거 카드 1장) → 탐정 회의(차례로 영어 보고 + 듣는 사람은 핵심 낱말 고르기 → 토론 → 용의자 풀어 주기).
// 마지막 전망칸: 마지막 회의 → 재판(비밀 투표 → 범인의 반박 → 수석 탐정의 지목 발표 → 판결) → 고백 → 수료증.
// 폰끼리는 연결하지 않는다: 같은 팀 코드로 같은 판을 만들고, 한자리에 모여 서로 말로 주고받는다.

import { h, clear, toast, iconBtn, shareText, copyText } from '../ui.js';
import { icon } from '../icons.js';
import { addGameLog, geminiEnabled, getGamePrefs, setGameSave, updateGamePrefs } from '../store.js';
import { tappableEnglish } from '../components/word-sheet.js';
import { keepAwake } from '../services/wake-lock.js';
import { primeSpeech } from '../speech.js';
import {
  LEVEL_INFO,
  avatarOf,
  clockText,
  decodeTeam,
  formatCode,
  levelRank,
  rngFor,
  sameAnswer,
} from '../game/logic.js';
import { createScene } from '../game/scene.js';
import { createWidget } from '../game/widgets.js';
import { setSound, sfx } from '../game/sfx.js';
import { hush, say } from '../game/voice.js';
import { josa } from '../game/puzzles.js';
import { CAR_COUNT, buildGame2, knownLetters2, objectRole2 } from './plan.js';
import { LOOKS, ROLES2, SUSPECT_IDS, TRAITS, clearableBy, hintState, hostPin, microFor, speakRule } from './case.js';
import {
  CARS,
  FINALE_INTRO2,
  MEETING_INTRO,
  PROLOGUE2,
  QUESTIONS2,
  SUSPECTS2,
  TITLE2,
  TRAIT_TEXT,
  TUNNEL,
  answer2,
  cardContent,
  confession2,
  counters,
  defense2,
  ending2,
  suspect2,
  timeline2,
} from './story.js';
import { CAR_ART, closeup2, defs2, portrait2, suspectMini } from './art.js';
import { MICRO_INFO, playMicro, whyText } from './micro.js';
import { speakCheck } from './speak.js';
import { askSuspect2 } from './ai.js';

const TRAIN_MS = 45 * 60 * 1000; // 서리문 역까지 (화면을 보고 있을 때만 흐른다)
const STARS_TOTAL = 9;

const SPEAKERS2 = {
  narrator: { name: '', ko: '' },
  ivy: { name: 'Captain Ivy', ko: '아이비 기관사' },
  ...Object.fromEntries(SUSPECTS2.map((s) => [s.id, { name: s.short, ko: s.ko }])),
};

/** 새 진행 상태 */
export function newSave2(code, local, { host = false } = {}) {
  return {
    v: 1,
    mission: 2,
    code,
    local,
    host,
    stage: 'prologue',
    car: 0,
    solved: {},
    clues: {},
    unlocked: {},
    mtries: {},
    easy: {},
    tries: {},
    hints: {},
    open: {},
    crystals: {},
    got: {},
    reports: {},
    caught: {},
    skipped: {},
    meet: {},
    mclear: {},
    cleared: [],
    trial: {},
    said: 0,
    micro: 0,
    playMs: 0,
    warned: 0,
    startedAt: Date.now(),
  };
}

/**
 * @param {HTMLElement} host
 * @param {object} save getGameSave(2) 결과
 * @param {{onExit: () => void, onNewMission?: () => void}} o
 */
export function openGame2(host, save, { onExit, onNewMission }) {
  const team = decodeTeam(save.code);
  const game = buildGame2(team);
  const kase = game.kase;
  for (const k of [
    'solved',
    'clues',
    'unlocked',
    'mtries',
    'easy',
    'tries',
    'hints',
    'open',
    'crystals',
    'got',
    'reports',
    'caught',
    'skipped',
    'meet',
    'mclear',
    'trial',
  ])
    save[k] ??= {};
  save.cleared ??= [];
  let prefs = getGamePrefs();
  setSound(prefs.sound);
  const P = (i) => game.players[i];
  const lvOf = (i) => P(i).level;
  const local = () => save.local.filter((i) => i < game.n);
  const isLocal = (i) => local().includes(i);
  // 이 폰에서 이야기를 읽는 수준: 가장 낮은 플레이어 기준
  const devLv = () => local().reduce((lo, i) => (levelRank(lvOf(i)) < levelRank(lo) ? lvOf(i) : lo), 'im3');
  const tier = () => (levelRank(devLv()) <= 1 ? 'easy' : 'hard');
  let showKo = devLv() !== 'im3';
  const moods = {};
  const nameOf = (i) => avatarOf(P(i).avatar).name;
  const emojiOf = (i) => avatarOf(P(i).avatar).emoji;

  /* ---------- 뼈대 ---------- */

  const root = h('div', { class: 'gm-root ax-root', role: 'application', 'aria-label': TITLE2.en });
  const top = h('div', { class: 'gm-top' });
  const stage = h('div', { class: 'gm-stage' });
  const bottom = h('div', { class: 'gm-bottom' });
  const overlay = h('div', { class: 'gm-overlay' });
  root.append(defs2(), top, stage, bottom, overlay);
  host.append(root);
  document.body.classList.add('gm-lock');
  keepAwake('game', true);

  const scene = createScene({ onHot: (id) => hot(id), onCrystal: (id) => gotStar(id) });
  stage.append(scene.el);

  const persist = () => setGameSave(save, 2);
  const carSet = (key, r = save.car) => (save[key][r] ??= []);
  const meetIndex = () => Math.min(save.car, 2);
  const inObservation = () => save.car >= CAR_COUNT;

  /* ---------- 공통 조각 ---------- */

  const who = (i, { level = true } = {}) =>
    h(
      'span',
      { class: 'gm-who' },
      h('span', { class: 'gm-emoji' }, emojiOf(i)),
      nameOf(i),
      level ? h('small', null, LEVEL_INFO[lvOf(i)].label) : null
    );
  const speakBtn = (text, speaker = 'narrator', lv) =>
    iconBtn(
      'volume',
      '읽어 주기',
      () => say(text, speaker, { slow: lv === 'basic' || lv === 'im1' }),
      'icon-btn gm-ib'
    );

  /** 영어 글 (IM2·IM3은 단어를 누르면 뜻) + 한국어 (Basic·IM1은 늘 보이고 IM2·IM3은 버튼으로) */
  function bilingual(t, lv, { speaker = 'narrator', cls = '', big = false } = {}) {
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
    return h('div', { class: 'gm-bi' }, h('div', { class: 'gm-bi-row' }, en, speakBtn(t.en, speaker, lv)), ko, koBtn);
  }

  /** 말할 문장 상자 (팀원에게 묻기/알려 주기): 듣기 버튼만 (음성 인식으로 시험하지 않는다) */
  function phraseBox(label, t, lv, { speaker = 'narrator' } = {}) {
    if (!t) return null;
    return h(
      'div',
      { class: 'gm-phrase' },
      h('div', { class: 'gm-phrase-label' }, icon('chat', { size: 16 }), label),
      bilingual(t, lv, { speaker }),
      t.frame ? h('p', { class: 'gm-ko' }, '빈칸(___)을 채워 말해 보세요. 답은 스스로 알아내요!') : null
    );
  }

  /* ---------- 패널 · 대사 창 ---------- */

  let current = null;
  function closePanel() {
    if (!current) return;
    const c = current;
    current = null;
    c.el.remove();
    hush();
    c.onClose?.();
  }
  function panel(title, body, { sub, cls = '', onClose } = {}) {
    closePanel();
    const el = h(
      'section',
      {
        class: `gm-panel ${cls}`,
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': typeof title === 'string' ? title : '',
      },
      h(
        'header',
        { class: 'gm-panel-head' },
        h('div', { class: 'gm-panel-title' }, title, sub ? h('small', null, sub) : null),
        iconBtn('x', '닫기', () => closePanel(), 'icon-btn gm-x')
      ),
      h('div', { class: 'gm-panel-body' }, body)
    );
    overlay.append(el);
    current = { el, onClose };
    el.querySelector?.('.gm-panel-body')?.scrollTo?.(0, 0);
    return el;
  }

  /** 이야기 대사 (여러 줄). 다 읽으면 끝난다 */
  function talk(lines, { moods: md = {} } = {}) {
    closePanel();
    return new Promise((resolve) => {
      let i = 0;
      const box = h('div', { class: 'gm-talk', role: 'dialog', 'aria-live': 'polite' });
      overlay.append(box);
      const next = () => {
        hush();
        i++;
        if (i >= lines.length) {
          box.remove();
          resolve();
        } else show();
      };
      function show() {
        const line = lines[i];
        const t = line[tier()] ?? line.easy;
        const sp = SPEAKERS2[line.who] ?? SPEAKERS2.narrator;
        const ko = h('p', { class: 'gm-talk-ko', hidden: !showKo }, t.ko);
        clear(box).append(
          portrait2(line.who, md[line.who] ?? line.mood),
          h(
            'div',
            { class: 'gm-talk-main' },
            sp.name ? h('b', { class: 'gm-talk-name' }, sp.name, sp.ko ? h('small', null, ` · ${sp.ko}`) : null) : null,
            h('p', { class: 'gm-talk-en', lang: 'en' }, t.en),
            ko,
            h(
              'div',
              { class: 'gm-talk-actions' },
              speakBtn(t.en, line.who, devLv()),
              h(
                'button',
                {
                  type: 'button',
                  class: 'gm-chip small',
                  onclick: () => {
                    showKo = ko.hidden;
                    ko.hidden = !ko.hidden;
                  },
                },
                '한국어'
              ),
              h('span', { class: 'gm-talk-count' }, `${i + 1}/${lines.length}`),
              h(
                'button',
                { type: 'button', class: 'btn primary gm-next', onclick: next },
                i < lines.length - 1 ? '다음' : '좋아요!',
                icon('play', { size: 16 })
              )
            )
          )
        );
        if (prefs.autoRead) say(t.en, line.who, { slow: tier() === 'easy' });
      }
      show();
    });
  }

  /** 한 폰에 여럿이면: 그 사람만 보게 가림막을 먼저 띄운다 */
  function curtain(owner, then, what = '비밀 단서') {
    if (local().length < 2) return then();
    panel(
      `${emojiOf(owner)} ${nameOf(owner)} 차례`,
      [
        h(
          'div',
          { class: 'gm-curtain' },
          h('span', { class: 'gm-emoji huge' }, emojiOf(owner)),
          h('p', { class: 'gm-lead' }, `${nameOf(owner)}만 보세요! 다른 사람은 눈을 가려요 🙈`),
          h('p', { class: 'gm-ko' }, `${what}예요. 본 다음 영어로 알려 주세요.`)
        ),
        h('button', { type: 'button', class: 'btn primary big', onclick: then }, `${nameOf(owner)}예요, 보여 주세요`),
      ],
      { sub: what, cls: 'gm-curtainpanel' }
    );
  }

  /* ---------- 방장 수락 (쉬운 모드·말하기 통과) ---------- */

  /** 방장 비밀번호를 넣어야 한다. 혼자 하면 바로 된다 */
  function hostApprove(what, onOk, { back } = {}) {
    if (game.n === 1) {
      onOk();
      return;
    }
    let typed = '';
    const out = h('div', { class: 'gm-pinslots' });
    const msg = h('p', { class: 'gm-msg', 'aria-live': 'assertive' });
    const draw = () => {
      clear(out);
      for (let i = 0; i < 4; i++) out.append(h('span', { class: typed[i] ? 'on' : '' }, typed[i] ? '●' : '·'));
    };
    const keys = h(
      'div',
      { class: 'gm-pinpad' },
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].map((k) =>
        h(
          'button',
          {
            type: 'button',
            class: 'gm-pinkey',
            'data-k': k,
            onclick: () => {
              if (k === '⌫') typed = typed.slice(0, -1);
              else if (k === '✓') {
                if (typed === hostPin(game.seed)) {
                  sfx.ok();
                  onOk();
                  return;
                }
                sfx.bad();
                msg.className = 'gm-msg bad';
                msg.textContent = '비밀번호가 맞지 않아요. 방장에게 부탁해요!';
                typed = '';
              } else if (typed.length < 4) typed += k;
              sfx.key();
              draw();
            },
          },
          k
        )
      )
    );
    draw();
    panel(
      '🙋 Ask the host',
      [
        h('p', { class: 'gm-lead' }, `방장에게 부탁해요: ${what}`),
        phraseBox(
          '방장에게 영어로',
          {
            en: 'Can you help me, please? Can I try an easier one?',
            ko: '도와줄 수 있어요? 더 쉬운 걸로 해도 될까요?',
          },
          devLv()
        ),
        h('p', { class: 'gm-ko' }, '방장(팀을 만든 폰)이 이 폰에 방장 비밀번호를 넣어 주면 돼요.'),
        out,
        keys,
        msg,
        back ? h('button', { type: 'button', class: 'btn ghost', onclick: back }, '돌아가기') : null,
      ],
      { sub: '방장 수락' }
    );
  }

  /* ---------- 머리·아래 막대 ---------- */

  const timeChip = h('span', { class: 'gm-time', title: '서리문 역까지' });
  const starChip = h('span', { class: 'gm-gems', title: '오로라 별' });
  const titleEl = h('div', { class: 'gm-title' });
  top.append(
    iconBtn('list', '메뉴', () => openMenu(), 'icon-btn gm-ib light'),
    titleEl,
    timeChip,
    starChip
  );

  const starsFound = () => Object.values(save.crystals).reduce((a, x) => a + x.length, 0);
  function updateHud() {
    if (inObservation())
      titleEl.replaceChildren(h('b', null, 'Observation Car'), h('small', null, '전망칸 · 범인 찾기'));
    else
      titleEl.replaceChildren(
        h('b', null, `${save.car + 1} · ${CARS[save.car].title.en}`),
        h('small', null, CARS[save.car].title.ko)
      );
    const left = TRAIN_MS - save.playMs;
    timeChip.hidden = !prefs.timer;
    timeChip.replaceChildren(icon('clock', { size: 15 }), left > 0 ? clockText(left) : '도착!');
    timeChip.classList.toggle('late', left < 5 * 60000);
    starChip.replaceChildren(icon('star', { size: 15 }), `${starsFound()}/${STARS_TOTAL}`);
    drawBottom();
  }

  /** 아래 막대에 붙이기 (null은 빼고: DOM append는 null을 "null" 글자로 넣는다) */
  const put = (...nodes) => bottom.append(...nodes.filter(Boolean));
  const tab = (ico, label, onclick, cls = '') =>
    h('button', { type: 'button', class: `gm-tab ${cls}`, onclick }, h('span', { class: 'gm-tab-ico' }, ico), label);

  function drawBottom() {
    clear(bottom);
    if (save.stage === 'play') {
      const r = save.car;
      const mine = game.cars[r].pairs.filter((x) => isLocal(x.lockOwner));
      const done = mine.filter((x) => carSet('solved').includes(x.p)).length;
      const letters = knownLetters2(game, r, carSet('solved'));
      put(
        tab('📋', `임무 ${done}/${mine.length}`, () => openMissions()),
        tab('💡', '힌트', () => openHints()),
        save.car > 0 ? tab('🗂', '수첩', () => openNotebook()) : null,
        h(
          'button',
          { type: 'button', class: 'gm-tab gm-letters-tab', onclick: () => openExit() },
          h(
            'span',
            { class: 'gm-mini-slots' },
            letters.map((ch) => h('span', { class: ch ? 'on' : '' }, ch || '·'))
          ),
          '문 열기'
        )
      );
      return;
    }
    if (save.stage === 'meeting')
      put(
        tab('🔔', '회의', () => openMeeting(), 'accent'),
        tab('🗂', '수첩', () => openNotebook()),
        meetIndex() === 2 ? tab('🗣', '심문', () => openSuspects()) : null
      );
    if (save.stage === 'trial')
      put(
        tab('🗂', '수첩', () => openNotebook()),
        tab('🗣', '심문', () => openSuspects()),
        tab('⚖️', '재판', () => openTrial(), 'accent')
      );
    if (save.stage === 'tunnel')
      put(
        tab('🌙', '터널', () => runTunnel(), 'accent'),
        save.car > 0 ? tab('🗂', '수첩', () => openNotebook()) : null
      );
  }

  /* ---------- 시간 (화면을 보고 있을 때만 흐른다) ---------- */

  let paused = false;
  const clock = setInterval(() => {
    if (paused || document.hidden || ['prologue', 'done'].includes(save.stage)) return;
    save.playMs += 1000;
    if (prefs.timer) {
      const left = TRAIN_MS - save.playMs;
      if (left <= 10 * 60000 && save.warned < 1) {
        save.warned = 1;
        sfx.alarm();
        toast('⚠️ 서리문 역까지 10분! 서둘러요!', { ms: 4000 });
      }
      if (left <= 0 && save.warned < 2) {
        save.warned = 2;
        sfx.alarm();
        toast('🚉 역에 도착했지만 아이비 기관사님이 문을 잠가 두었어요. 끝까지 해내요!', { ms: 5000 });
      }
    }
    if (save.playMs % 10000 === 0) persist();
    updateHud();
  }, 1000);

  /* ---------- 장면 ---------- */

  function litState() {
    const r = save.car;
    if (r !== 0 || save.stage !== 'play') return { dark: false, radius: 0 };
    const mine = game.cars[0].pairs.filter((x) => isLocal(x.lockOwner));
    const solved = carSet('solved');
    const all = mine.length > 0 && mine.every((x) => solved.includes(x.p));
    return {
      dark: !save.open[0] && !all && !solved.includes(2),
      radius: 120 + 50 * solved.length + (devLv() === 'basic' ? 40 : 0),
    };
  }

  function labelled(data) {
    const names = { door: '다음 칸 문 (비밀 단어)', case: '빈 진열장' };
    for (const s of SUSPECTS2) names[s.id] = `${s.ko} (${s.short})`;
    for (const x of game.cars[save.car]?.pairs ?? []) {
      names[x.def.clue.obj] = x.def.clue.ko;
      names[x.def.lock.obj] = x.def.lock.ko;
    }
    for (const hs of data.hot) hs.label = names[hs.id] || hs.id;
    return data;
  }

  function renderCar() {
    if (inObservation()) {
      scene.render(labelled(CAR_ART[3]({ cleared: save.cleared, moods, restored: save.stage === 'done' })), {
        found: [],
      });
      scene.setDark(false);
      scene.marks({});
      updateHud();
      return;
    }
    const r = save.car;
    const solved = carSet('solved');
    const lit = litState();
    scene.render(
      labelled(
        CAR_ART[r]({
          lit: lit.dark ? 0 : 1,
          solved,
          letters: knownLetters2(game, r, solved),
          open: Boolean(save.open[r]),
        })
      ),
      { found: carSet('crystals') }
    );
    scene.setDark(lit.dark, lit.radius);
    updateMarks();
    updateHud();
  }

  function updateMarks() {
    if (save.stage !== 'play' || inObservation()) return scene.marks({});
    const r = save.car;
    const map = {};
    const solved = carSet('solved');
    const glow = prefs.glow && levelRank(devLv()) <= 2;
    for (const x of game.cars[r].pairs)
      for (const side of ['clue', 'lock']) {
        const obj = x.def[side].obj;
        const owner = side === 'clue' ? x.clueOwner : x.lockOwner;
        if (isLocal(owner)) {
          const done = side === 'lock' ? solved.includes(x.p) : carSet('clues').includes(x.p);
          map[obj] = done
            ? { kind: 'done' }
            : { kind: 'mine', glow, badge: local().length > 1 ? emojiOf(owner) : '⭐' };
        } else map[obj] = { kind: 'team', badge: emojiOf(owner) };
      }
    if (knownLetters2(game, r, solved).every(Boolean) && !save.open[r])
      map.door = { kind: 'mine', glow: true, badge: '🚪' };
    scene.marks(map);
  }

  function hot(id) {
    sfx.tap();
    if (inObservation()) {
      if (SUSPECT_IDS.includes(id)) return openInterview(id);
      if (id === 'case') return openNotebook();
      return;
    }
    if (save.stage !== 'play') return;
    if (id === 'door') return openExit();
    const role = objectRole2(game, save.car, id);
    if (!role) return;
    if (!isLocal(role.owner)) return teammateNote(role);
    if (role.side === 'clue') openClue(role.pair);
    else openLock(role.pair);
  }

  function gotStar(id) {
    const list = carSet('crystals');
    if (list.includes(id)) return;
    list.push(id);
    persist();
    sfx.collect?.();
    toast(`✨ 오로라 별을 찾았어요! (${starsFound()}/${STARS_TOTAL})`, { ms: 1800 });
    updateHud();
  }

  /** 다른 사람의 물건을 눌렀을 때 */
  function teammateNote({ pair, side, owner }) {
    const obj = side === 'clue' ? pair.def.clue : pair.def.lock;
    const lv = devLv();
    const t =
      side === 'lock'
        ? {
            en: `This is ${nameOf(owner)}'s job. Tell them what you know!`,
            ko: `${nameOf(owner)}의 임무예요. 아는 것을 영어로 알려 주세요!`,
          }
        : {
            en: `${nameOf(owner)} has this clue. Ask ${nameOf(owner)} in English!`,
            ko: `${josa(nameOf(owner), '이', '가')} 이 단서를 갖고 있어요. 영어로 물어보세요!`,
          };
    panel(
      `${obj.icon} ${obj.en}`,
      [
        h(
          'div',
          { class: 'gm-owner' },
          who(owner),
          h('span', { class: 'gm-tag' }, side === 'lock' ? '🔒 잠금' : '📢 단서')
        ),
        bilingual(t, lv),
      ],
      {
        sub: `${obj.ko} · ${nameOf(owner)}의 임무예요`,
      }
    );
  }

  /* ---------- 단서: 무작위 미니게임 → 통과하면 열림 ---------- */

  function openClue(pair, { trusted = false, fresh = false } = {}) {
    if (!trusted && local().length > 1) return curtain(pair.clueOwner, () => openClue(pair, { trusted: true }));
    if (!carSet('unlocked').includes(pair.p)) return openClueGame(pair);
    const v = pair.clue;
    const lv = pair.clueLv;
    if (!carSet('clues').includes(pair.p)) {
      carSet('clues').push(pair.p);
      persist();
      updateMarks();
    }
    const body = [h('div', { class: 'gm-owner' }, who(pair.clueOwner), h('span', { class: 'gm-tag' }, '📢 단서'))];
    const art = closeup2(v.art);
    if (art) body.push(h('div', { class: `gm-art${fresh ? ' fresh' : ''}` }, art));
    if (v.knocks)
      body.push(
        h(
          'button',
          {
            type: 'button',
            class: 'btn primary gm-play',
            onclick: async () => {
              for (const [gi, n] of v.knocks.entries()) {
                for (let i = 0; i < n; i++) {
                  sfx.knock();
                  await new Promise((r) => setTimeout(r, 330));
                }
                if (gi < v.knocks.length - 1) await new Promise((r) => setTimeout(r, 900));
              }
            },
          },
          icon('play', { size: 18 }),
          '두드리는 소리 듣기'
        )
      );
    body.push(bilingual(v.text, lv));
    const self = pair.clueOwner === pair.lockOwner;
    body.push(
      phraseBox(
        self
          ? '찾은 것을 소리 내어 말해 보세요'
          : `${emojiOf(pair.lockOwner)} ${nameOf(pair.lockOwner)}에게 영어로 알려 주세요`,
        pair.tell,
        lv
      ),
      h(
        'p',
        { class: 'gm-hintline' },
        `이 단서는 ${pair.def.lock.icon} ${josa(pair.def.lock.ko, '을', '를')} ${self ? '열 때 써요.' : `여는 ${nameOf(pair.lockOwner)}에게 필요해요.`}`
      )
    );
    panel(`${pair.def.clue.icon} ${pair.def.clue.en}`, body, {
      sub: `${pair.def.clue.ko} · ${CARS[save.car].title.ko}`,
    });
  }

  const microKey = (tag) => `${save.car}:${tag}`;

  /**
   * 미니게임 하나를 열고, 통과하면 onPass. 실패하면 다시 하기 · (2번 이상) 방장에게 쉬운 모드 부탁하기
   * @param {{title: string, sub: string, owner: number, level: string, key: string, onPass: () => void, head?: Node}} o
   */
  function openMicro(o) {
    const tries = (save.mtries[o.key] ??= 0);
    const easy = Boolean(save.easy[o.key]);
    const kind = microFor(game.seed, `${o.key}:${Math.floor(tries / 3)}`);
    const info = MICRO_INFO[kind];
    const stageEl = h('div', { class: 'mc-stage' });
    const result = h('div', { class: 'mc-result', 'aria-live': 'polite' });
    let stopMicro = null;
    let closed = false;
    panel(
      o.title,
      [
        h(
          'div',
          { class: 'gm-owner' },
          who(o.owner),
          h('span', { class: 'gm-tag' }, `${info.ico} 미니게임`),
          tries ? h('span', { class: 'gm-tag' }, `도전 ${tries + 1}번째`) : null
        ),
        o.head ?? null,
        stageEl,
        result,
      ],
      {
        sub: o.sub,
        cls: 'gm-gamepanel',
        onClose: () => {
          closed = true;
          stopMicro?.();
        },
      }
    );
    requestAnimationFrame(() => {
      if (closed) return;
      stopMicro = playMicro(kind, stageEl, {
        level: o.level,
        easy,
        rng: rngFor(game.seed, `mc:${o.key}:${tries}`),
        onResult: (pass, why) => {
          if (pass) {
            save.micro++;
            persist();
            clear(result).append(h('p', { class: 'mc-pass' }, '✅ 통과!'));
            setTimeout(o.onPass, 420);
            return;
          }
          save.mtries[o.key] = tries + 1;
          persist();
          const n = tries + 1;
          clear(result).append(
            ...[
              h('p', { class: 'mc-fail' }, `❌ ${whyText(why)}`),
              h('button', { type: 'button', class: 'btn primary big', onclick: () => openMicro(o) }, '🔁 다시 하기'),
              n >= 2 && !easy
                ? h(
                    'button',
                    {
                      type: 'button',
                      class: 'btn ghost',
                      onclick: () =>
                        hostApprove(
                          '이 미니게임을 쉬운 모드로 해도 될까요?',
                          () => {
                            save.easy[o.key] = true;
                            persist();
                            toast('🌟 방장이 쉬운 모드를 허락했어요!', { ms: 2200 });
                            openMicro(o);
                          },
                          { back: () => openMicro(o) }
                        ),
                    },
                    '🙋 방장에게 쉬운 모드 부탁하기'
                  )
                : null,
            ].filter(Boolean)
          );
        },
      });
    });
  }

  function openClueGame(pair) {
    const room = save.car;
    openMicro({
      title: `${pair.def.clue.icon} ${pair.def.clue.en}`,
      sub: `${pair.def.clue.ko} · 단서를 얻으려면 미니게임을 통과해요`,
      owner: pair.clueOwner,
      level: pair.clueLv,
      key: microKey(`c${pair.p}`),
      onPass: () => {
        if (save.car !== room) return;
        if (!carSet('unlocked').includes(pair.p)) carSet('unlocked').push(pair.p);
        persist();
        openClue(pair, { trusted: true, fresh: true });
      },
    });
  }

  /* ---------- 잠금 ---------- */

  function openLock(pair) {
    const r = save.car;
    const lock = pair.lock;
    const lv = pair.lockLv;
    const solved = carSet('solved').includes(pair.p);
    const self = pair.clueOwner === pair.lockOwner;
    const body = [h('div', { class: 'gm-owner' }, who(pair.lockOwner), h('span', { class: 'gm-tag lock' }, '🔒 잠금'))];
    body.push(bilingual(lock.text, lv));
    if (self)
      body.push(
        h(
          'p',
          { class: 'gm-hintline' },
          `단서: ${pair.def.clue.icon} ${pair.def.clue.ko}(${pair.def.clue.en})를 먼저 보세요.`
        )
      );
    else
      body.push(phraseBox(`${emojiOf(pair.clueOwner)} ${nameOf(pair.clueOwner)}에게 영어로 물어보세요`, pair.ask, lv));
    if (solved) {
      body.push(solvedCard(pair));
      panel(`${pair.def.lock.icon} ${pair.def.lock.en}`, body, { sub: pair.def.lock.ko });
      return;
    }
    const msg = h('p', { class: 'gm-msg', 'aria-live': 'assertive' });
    const area = h('div', { class: 'gm-lockarea' });
    body.push(
      area,
      msg,
      h('button', { type: 'button', class: 'gm-chip', onclick: () => hintDetail(pair) }, '💡 힌트 보기')
    );
    const el = panel(`${pair.def.lock.icon} ${pair.def.lock.en}`, body, { sub: pair.def.lock.ko, cls: 'gm-lockpanel' });
    const key = `${r}:${pair.p}`;
    const fail = (text = 'Not quite! Try again.') => {
      save.tries[key] = (save.tries[key] ?? 0) + 1;
      if (prefs.timer) {
        save.playMs += 20000;
        updateHud();
        toast('⏱ 앗! 역까지 20초가 줄었어요.', { ms: 2000 });
      }
      persist();
      sfx.bad();
      el.classList.remove('shake');
      void el.offsetWidth;
      el.classList.add('shake');
      msg.className = 'gm-msg bad';
      msg.textContent = save.tries[key] >= 2 ? `${text} 💡 막히면 힌트를 열어 봐요.` : text;
    };
    const autoCheck = () => {
      if (!w.ready()) return;
      if (!sameAnswer(lock.widget, w.get(), lock.expected)) {
        fail(lock.widget === 'gauge' ? `You let go at ${w.get()}. Try again!` : undefined);
        w.reset();
        return;
      }
      solve(pair);
    };
    const w = createWidget(lock, { level: lv, onDone: () => setTimeout(autoCheck, 120) });
    area.append(w.el);
    if (!['gauge', 'maze'].includes(lock.widget))
      area.append(
        h(
          'button',
          {
            type: 'button',
            class: 'btn primary big gm-check',
            onclick: () => {
              if (!w.ready()) {
                msg.className = 'gm-msg';
                msg.textContent = '아직 다 입력하지 않았어요.';
                return;
              }
              if (!sameAnswer(lock.widget, w.get(), lock.expected)) return fail();
              solve(pair);
            },
          },
          icon('check', { size: 20 }),
          '확인'
        )
      );
  }

  function solvedCard(pair) {
    return h(
      'div',
      { class: 'gm-solved' },
      h('div', { class: 'gm-bigletter' }, pair.letter),
      h(
        'div',
        null,
        h('b', null, `문 글자 ${pair.p + 1}번: ${pair.letter}`),
        h('p', { class: 'gm-ko' }, '다음 칸 문의 글자판에 들어갔어요. 다른 팀원에게도 영어로 알려 주세요!'),
        h('p', { class: 'gm-en', lang: 'en' }, `“Letter number ${pair.p + 1} is ${pair.letter}.”`)
      )
    );
  }

  function solve(pair) {
    const solvedList = carSet('solved');
    if (!solvedList.includes(pair.p)) solvedList.push(pair.p);
    persist();
    sfx.win();
    panel(
      `${pair.def.lock.icon} ${pair.def.lock.en}`,
      [h('div', { class: 'gm-winfx' }, '✨'), bilingual(pair.def.done, pair.lockLv, { big: true }), solvedCard(pair)],
      {
        sub: '풀었어요!',
        cls: 'gm-win',
      }
    );
    renderCar();
    const mine = game.cars[save.car].pairs.filter((x) => isLocal(x.lockOwner));
    if (mine.every((x) => solvedList.includes(x.p)))
      setTimeout(() => toast('🎉 이 폰의 잠금을 모두 풀었어요! 이제 문 글자를 모아요.', { ms: 3500 }), 900);
  }

  /* ---------- 임무 · 힌트 ---------- */

  function openMissions() {
    const r = save.car;
    const pairs = game.cars[r].pairs;
    const rows = [];
    for (const x of pairs) {
      if (isLocal(x.clueOwner))
        rows.push(
          h(
            'button',
            { type: 'button', class: 'gm-mission', onclick: () => openClue(x) },
            h('span', { class: 'gm-mission-ico' }, x.def.clue.icon),
            h(
              'span',
              null,
              h('b', null, `단서: ${x.def.clue.ko}`),
              h('small', null, `→ ${nameOf(x.lockOwner)}에게 알려 주기`)
            ),
            h('span', { class: 'gm-mission-state' }, carSet('clues').includes(x.p) ? '✓' : '🔎')
          )
        );
      if (isLocal(x.lockOwner))
        rows.push(
          h(
            'button',
            { type: 'button', class: 'gm-mission', onclick: () => openLock(x) },
            h('span', { class: 'gm-mission-ico' }, x.def.lock.icon),
            h(
              'span',
              null,
              h('b', null, `잠금: ${x.def.lock.ko}`),
              h('small', null, `단서는 ${nameOf(x.clueOwner)}에게`)
            ),
            h('span', { class: 'gm-mission-state' }, carSet('solved').includes(x.p) ? '✓' : '🔒')
          )
        );
    }
    panel(
      '📋 My jobs',
      [
        h(
          'p',
          { class: 'gm-ko' },
          '단서는 미니게임을 통과하면 열려요. 단서는 그 잠금을 푸는 사람에게 영어로 알려 줘요.'
        ),
        rows,
      ],
      {
        sub: `${CARS[r].title.ko} · 이 폰의 임무`,
      }
    );
  }

  function openHints() {
    const pairs = game.cars[save.car].pairs.filter((x) => isLocal(x.lockOwner) && !carSet('solved').includes(x.p));
    panel(
      '💡 Hints',
      [
        h(
          'p',
          { class: 'gm-ko' },
          '힌트는 기다려야 열려요: 첫 힌트 10초 → 다음 20초 → 마지막 30초. 마지막 힌트는 답을 알려 줘요.'
        ),
        pairs.length
          ? pairs.map((x) =>
              h(
                'button',
                { type: 'button', class: 'gm-mission', onclick: () => hintDetail(x) },
                h('span', { class: 'gm-mission-ico' }, x.def.lock.icon),
                h(
                  'span',
                  null,
                  h('b', null, x.def.lock.ko),
                  h('small', null, `힌트 ${(save.hints[`${save.car}:${x.p}`]?.seen ?? []).length}/3`)
                )
              )
            )
          : h('p', { class: 'gm-lead' }, '이 칸에서 풀 잠금을 모두 풀었어요! 🎉'),
      ],
      { sub: '내 잠금의 힌트' }
    );
  }

  function hintDetail(pair) {
    const key = `${save.car}:${pair.p}`;
    const rec = (save.hints[key] ??= { start: Date.now(), seen: [] });
    persist();
    const box = h('div', { class: 'gm-hints' });
    let timer = 0;
    const draw = () => {
      const st = hintState(rec, Date.now());
      clear(box);
      pair.hints.forEach((t, i) => {
        if (i < st.open)
          box.append(
            h(
              'div',
              { class: `gm-hint${i === 2 ? ' answer' : ''}` },
              h('span', { class: 'gm-hint-n' }, i === 2 ? '🔑 Hint 3 (답)' : `Hint ${i + 1}`),
              bilingual(t, pair.lockLv === 'im3' ? 'im3' : 'im1')
            )
          );
        else if (i === st.next)
          box.append(
            h(
              'button',
              {
                type: 'button',
                class: 'btn primary gm-hintbtn',
                disabled: st.wait > 0,
                onclick: () => {
                  rec.seen.push(Date.now());
                  persist();
                  sfx.tap();
                  draw();
                },
              },
              st.wait > 0 ? `⏳ 힌트 ${i + 1} — ${st.wait}초 뒤에 열려요` : `💡 힌트 ${i + 1} 보기`
            )
          );
        else box.append(h('div', { class: 'gm-hint locked' }, `🔒 힌트 ${i + 1}`));
      });
      if (st.wait > 0) timer = setTimeout(draw, 1000);
    };
    draw();
    panel(
      `💡 ${pair.def.lock.en}`,
      [
        h('p', { class: 'gm-ko' }, '먼저 팀과 영어로 이야기해 보고, 그래도 막히면 힌트를 열어요.'),
        box,
        h('button', { type: 'button', class: 'btn ghost', onclick: () => openLock(pair) }, '잠금으로 돌아가기'),
      ],
      {
        sub: pair.def.lock.ko,
        onClose: () => clearTimeout(timer),
      }
    );
  }

  /* ---------- 문 ---------- */

  function openExit() {
    const r = save.car;
    const car = game.cars[r];
    const known = knownLetters2(game, r, carSet('solved'));
    const typed = [...known];
    const lv = devLv();
    const slots = h('div', { class: 'gm-wordslots' });
    const msg = h('p', { class: 'gm-msg', 'aria-live': 'assertive' });
    const draw = () => {
      clear(slots);
      car.pairs.forEach((x, i) => {
        const mineL = Boolean(known[i]);
        slots.append(
          h(
            'button',
            {
              type: 'button',
              class: `gm-wslot${mineL ? ' known' : typed[i] ? ' typed' : ''}`,
              onclick: () => (mineL ? null : ((typed[i] = ''), draw())),
            },
            h('b', null, typed[i] || '?'),
            h('small', null, mineL ? '✓' : emojiOf(x.lockOwner))
          )
        );
      });
    };
    draw();
    const missing = car.pairs.filter((_, i) => !known[i]);
    const keys = h(
      'div',
      { class: 'gw-pad gw-letters' },
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) =>
        h(
          'button',
          {
            type: 'button',
            class: 'gw-opt',
            onclick: () => {
              const i = typed.findIndex((x) => !x);
              if (i < 0) return;
              typed[i] = ch;
              sfx.key();
              draw();
            },
          },
          ch
        )
      )
    );
    panel(
      '🚪 Door code',
      [
        bilingual(
          missing.length
            ? {
                en: 'Collect all four letters from your team, then open the door!',
                ko: '팀원들에게 글자를 물어 네 글자를 모두 모은 뒤 문을 열어요!',
              }
            : { en: 'You have all four letters. Open the door!', ko: '네 글자를 모두 알아요. 문을 열어요!' },
          lv
        ),
        slots,
        missing.length
          ? h(
              'div',
              { class: 'gm-asklist' },
              missing.map((x) =>
                phraseBox(
                  `${emojiOf(x.lockOwner)} ${nameOf(x.lockOwner)}에게 묻기 (${x.p + 1}번 글자)`,
                  { en: `What is letter number ${x.p + 1}?`, ko: `${x.p + 1}번 글자가 뭐야?` },
                  lv
                )
              )
            )
          : null,
        missing.length ? keys : null,
        msg,
        h(
          'button',
          {
            type: 'button',
            class: 'btn primary big gm-check',
            onclick: () => {
              const word = typed.join('');
              if (word.length < 4) {
                msg.className = 'gm-msg';
                msg.textContent = '네 글자를 모두 채워요. (잘못 넣은 칸은 눌러서 지워요)';
                return;
              }
              if (word !== car.word) {
                sfx.bad();
                msg.className = 'gm-msg bad';
                msg.textContent = `“${word}” is not the right word. 틀린 칸을 눌러 지우고 다시 물어보세요.`;
                return;
              }
              closePanel();
              openDoor();
            },
          },
          icon('check', { size: 20 }),
          '문 열기'
        ),
      ],
      { sub: '문 비밀 단어 (글자 네 개)' }
    );
  }

  async function openDoor() {
    const r = save.car;
    save.open[r] = true;
    persist();
    sfx.door();
    renderCar();
    await new Promise((res) => setTimeout(res, 600));
    await scene.walk('door');
    if (r < CAR_COUNT - 1) {
      save.stage = 'tunnel';
      persist();
    } else {
      save.car = CAR_COUNT; // 전망칸
      save.stage = 'finale-intro';
      persist();
    }
    begin();
  }

  /* ---------- 터널: 각자 비밀 증거 카드 ---------- */

  const gotSet = (m) => (save.got[m] ??= []);
  const myCards = (m) => game.meetings[m].filter((c) => isLocal(c.owner));

  async function runTunnel() {
    const m = meetIndex();
    root.classList.add('ax-in-tunnel');
    const pending = myCards(m).filter((c) => !gotSet(m).includes(c.id));
    if (!pending.length) {
      root.classList.remove('ax-in-tunnel');
      save.stage = 'meeting';
      persist();
      return begin();
    }
    const card = pending[0];
    const title = m === 2 ? '🔍 Crime scene' : '🌙 Tunnel';
    curtain(
      card.owner,
      () =>
        openMicro({
          title,
          sub:
            m === 2
              ? '사건 현장을 살펴요 · 미니게임을 통과하면 증거 카드!'
              : '터널 속 탐정 기술 · 미니게임을 통과하면 비밀 증거 카드!',
          owner: card.owner,
          level: card.lv,
          key: `t${m}:${card.k}`,
          head: h(
            'p',
            { class: 'gm-ko' },
            `${ROLES2[game.roles[card.owner]].emoji} ${ROLES2[game.roles[card.owner]].name} ${nameOf(card.owner)}의 차례예요.`
          ),
          onPass: () =>
            showCard(card, () => {
              if (!gotSet(m).includes(card.id)) gotSet(m).push(card.id);
              persist();
              runTunnel();
            }),
        }),
      '비밀 증거 카드'
    );
  }

  /** 증거 카드 보여 주기 (받은 사람의 수준으로) */
  function cardView(card, lv = card.lv) {
    const c = lv === card.lv ? card : { ...card, ...cardContent(game.seed, card.m, card.kind, lv) };
    return h(
      'div',
      { class: 'ax-card' },
      h(
        'div',
        { class: 'ax-card-head' },
        h('span', { class: 'ax-card-ico' }, c.icon),
        h('b', null, c.title.en),
        h('small', null, c.title.ko)
      ),
      bilingual(c.text, lv, { big: true })
    );
  }

  function showCard(card, next) {
    sfx.win();
    const rule = speakRule(card.lv);
    panel(
      '🃏 Secret evidence',
      [
        h('div', { class: 'gm-owner' }, who(card.owner), h('span', { class: 'gm-tag' }, '🤫 이 폰에만')),
        cardView(card),
        h(
          'div',
          { class: 'ax-kws' },
          h('small', null, '회의 때 꼭 말할 핵심 낱말:'),
          card.keywords.slice(0, Math.max(rule.keywords, 2)).map((k) => h('span', { class: 'ax-kw' }, k))
        ),
        h('p', { class: 'gm-ko' }, `탐정 회의에서 이 증거를 영어로 보고해요 (${rule.minSec}초 이상). 그때까지 비밀!`),
        h('button', { type: 'button', class: 'btn primary big', onclick: () => next() }, '알겠어요 👍'),
      ],
      { sub: m2label(card.m) }
    );
  }
  const m2label = (m) => (m === 2 ? '사건 현장 · 마지막 회의용' : `터널 ${m + 1} · 회의 ${m + 1}용`);

  /* ---------- 탐정 회의 ---------- */

  const repSet = (m) => (save.reports[m] ??= []);
  const caughtSet = (m) => (save.caught[m] ??= []);
  const skipSet = (m) => (save.skipped[m] ??= []);
  /** 이 폰에서 이 카드가 끝났는지 (내 카드는 보고, 남의 카드는 핵심 낱말을 잡거나 건너뜀) */
  const cardDone = (card) =>
    isLocal(card.owner)
      ? repSet(card.m).includes(card.id)
      : caughtSet(card.m).includes(card.id) || skipSet(card.m).includes(card.id);
  /** 이 폰의 수첩에 있는 카드 */
  const pinned = (card) =>
    isLocal(card.owner) ? gotSet(card.m).includes(card.id) : caughtSet(card.m).includes(card.id);

  let meetingIntroShown = false;
  async function openMeeting() {
    const m = meetIndex();
    const step = (save.meet[m] ??= 'reports');
    if (step === 'reports' && !meetingIntroShown && !repSet(m).length && !caughtSet(m).length) {
      meetingIntroShown = true;
      sfx.alarm();
      await talk(MEETING_INTRO);
    }
    if (step === 'reports') return meetingReports(m);
    if (step === 'talk') return meetingTalk(m);
    if (step === 'clear') return meetingClear(m);
    return meetingDone(m);
  }

  const agenda = (m, step) =>
    h(
      'div',
      { class: 'ax-agenda' },
      [['reports', '① 보고'], ['talk', '② 토론'], ...(m < 2 ? [['clear', '③ 풀어 주기']] : [['trial', '③ 재판']])].map(
        ([id, label]) => h('span', { class: id === step ? 'on' : '' }, label)
      )
    );

  function meetingReports(m) {
    const cards = game.meetings[m];
    const cur = cards.find((c) => !cardDone(c));
    const list = h(
      'div',
      { class: 'ax-order' },
      cards.map((c) =>
        h(
          'span',
          { class: `ax-turn${cardDone(c) ? ' done' : c === cur ? ' now' : ''}` },
          emojiOf(c.owner),
          h('small', null, cardDone(c) ? '✓' : c === cur ? '🎤' : `${c.k + 1}`)
        )
      )
    );
    const body = [agenda(m, 'reports'), list];
    let sc = null;
    if (!cur) {
      body.push(
        h('p', { class: 'gm-lead' }, '보고가 모두 끝났어요! 이제 다 같이 이야기해요.'),
        h(
          'button',
          {
            type: 'button',
            class: 'btn primary big',
            onclick: () => ((save.meet[m] = 'talk'), persist(), openMeeting()),
          },
          '💬 토론하기 →'
        )
      );
    } else if (isLocal(cur.owner)) {
      const rule = speakRule(cur.lv);
      const frame = reportFrame(cur);
      sc = speakCheck({
        level: cur.lv,
        task: 'Report this evidence to your detective team in English, in your own words.',
        info: cur.text.en,
        keywords: cur.keywords,
        onPass: (r) => {
          if (!repSet(m).includes(cur.id)) repSet(m).push(cur.id);
          if (r.mode === 'ai' || r.mode === 'time') save.said++;
          persist();
          toast('🎤 보고 완료! 다음 사람 차례예요.', { ms: 1800 });
          setTimeout(() => current && meetingReports(m), 900);
        },
        onHelp: () => hostApprove('말하기를 통과해도 될까요?', () => sc.approve(), { back: () => meetingReports(m) }),
      });
      body.push(
        h('p', { class: 'gm-lead' }, `🎤 ${nameOf(cur.owner)}의 차례: 내 증거를 영어로 보고해요!`),
        cardView(cur),
        h(
          'div',
          { class: 'ax-kws' },
          h('small', null, `핵심 낱말 (${Math.min(rule.keywords, cur.keywords.length)}개 이상):`),
          cur.keywords.map((k) => h('span', { class: 'ax-kw' }, k))
        ),
        frame ? phraseBox('이렇게 시작해 봐요', frame, cur.lv) : null,
        sc.el
      );
    } else {
      const q = cur.catch;
      const msg = h('p', { class: 'gm-msg', 'aria-live': 'assertive' });
      body.push(
        h('p', { class: 'gm-lead' }, `🎧 ${nameOf(cur.owner)}의 보고를 잘 들어요!`),
        phraseBox(`${nameOf(cur.owner)}에게`, { en: 'Please tell us your evidence.', ko: '증거를 말해 줘.' }, devLv()),
        h(
          'div',
          { class: 'ax-catch' },
          bilingual(q.q, devLv()),
          h(
            'div',
            { class: 'ax-opts' },
            q.options.map((opt) =>
              h(
                'button',
                {
                  type: 'button',
                  class: 'gm-qcard ax-opt',
                  'data-opt': opt,
                  onclick: () => {
                    if (opt === q.answer) {
                      sfx.ok();
                      if (!caughtSet(m).includes(cur.id)) caughtSet(m).push(cur.id);
                      persist();
                      toast('📌 수첩에 적었어요!', { ms: 1500 });
                      meetingReports(m);
                    } else {
                      sfx.bad();
                      msg.className = 'gm-msg bad';
                      msg.textContent = '음… 다시 들어 봐요. “Can you say that again, please?”';
                    }
                  },
                },
                h('span', { lang: 'en' }, opt)
              )
            )
          )
        ),
        msg,
        h(
          'button',
          {
            type: 'button',
            class: 'btn ghost small',
            onclick: () => {
              if (!skipSet(m).includes(cur.id)) skipSet(m).push(cur.id);
              persist();
              meetingReports(m);
            },
          },
          '건너뛰기 (수첩에 안 적혀요)'
        )
      );
    }
    panel(`🔔 Detective meeting ${m + 1}/3`, body, {
      sub: m === 2 ? '마지막 회의 · 차례로 보고' : '차례로 보고 · 듣는 사람은 핵심 낱말 잡기',
      cls: 'ax-meeting',
      onClose: () => sc?.stop(),
    });
  }

  /** 수준별 말 시작 틀 */
  function reportFrame(card) {
    const lv = card.lv;
    if (lv === 'im3') return null;
    const f = {
      trait: {
        basic: { en: 'The thief ___.', ko: '범인은 ___.' },
        other: { en: 'I found ___. The thief ___.', ko: '___을 찾았어요. 범인은 ___.' },
      },
      time: {
        basic: { en: 'Lights off at ___.', ko: '___에 불이 꺼졌어요.' },
        other: { en: 'The lights were off from ___ to ___.', ko: '불은 ___부터 ___까지 꺼져 있었어요.' },
      },
      claimC: {
        basic: { en: '___ says ___.', ko: '___가 ___라고 해요.' },
        other: { en: '___ said she/he was in ___.', ko: '___는 ___에 있었다고 했어요.' },
      },
      breakC: {
        basic: { en: '___ was not there!', ko: '___는 거기 없었어요!' },
        other: { en: '___ said ___, but the record says ___.', ko: '___는 ___라고 했지만, 기록에는 ___.' },
      },
      hintH: {
        basic: { en: 'I found ___.', ko: '___을 찾았어요.' },
        other: { en: 'I found ___ in the ___.', ko: '___에서 ___을 찾았어요.' },
      },
      proofH: {
        basic: { en: '___ was with ___.', ko: '___는 ___와 있었어요.' },
        other: { en: 'At 10:10, ___ was ___.', ko: '10:10에 ___는 ___.' },
      },
      trace: {
        basic: { en: 'Someone heard ___.', ko: '누군가 ___을 들었어요.' },
        other: { en: 'In the dark, someone noticed ___.', ko: '어둠 속에서 누군가 ___을 알아챘어요.' },
      },
      motive: {
        basic: { en: 'The note says ___.', ko: '쪽지에 ___라고 쓰여 있어요.' },
        other: { en: 'I found a note. It says ___.', ko: '쪽지를 찾았어요. ___라고 쓰여 있어요.' },
      },
    };
    const kind = { claimH: 'claimC', breakH: 'breakC' }[card.kind] ?? card.kind;
    const row = f[kind];
    if (!row) return null;
    return lv === 'basic' ? row.basic : row.other;
  }

  /** 용의자 표 (겉모습 + 풀려남) */
  function suspectBoard({ pick = null, picked = [] } = {}) {
    return h(
      'div',
      { class: 'ax-board' },
      SUSPECTS2.map((s) => {
        const out = save.cleared.includes(s.id);
        const look = LOOKS[s.id];
        const el = h(
          pick && !out ? 'button' : 'div',
          {
            type: pick && !out ? 'button' : null,
            class: `ax-sus${out ? ' cleared' : ''}${picked.includes(s.id) ? ' picked' : ''}`,
            'data-id': s.id,
            onclick: pick && !out ? () => pick(s.id) : null,
          },
          suspectMini(s.id, moods[s.id]),
          h('b', null, s.short),
          h(
            'span',
            { class: 'ax-traits' },
            TRAITS.map((t) =>
              h(
                'span',
                { class: 'ax-trait', title: TRAIT_TEXT[t].name.ko },
                TRAIT_TEXT[t].icon,
                h('small', { lang: 'en' }, look[t] ? TRAIT_TEXT[t].yes.en : TRAIT_TEXT[t].no.en)
              )
            )
          ),
          out ? h('span', { class: 'ax-stamp' }, 'INNOCENT') : null
        );
        return el;
      })
    );
  }

  function evidenceList(upTo = meetIndex()) {
    const rows = [];
    for (let m = 0; m <= upTo; m++)
      for (const c of game.meetings[m]) {
        if (!(save.got[m] || save.caught[m] || save.skipped[m])) continue;
        if (pinned(c))
          rows.push(
            h('div', { class: 'ax-evrow' }, h('span', { class: 'ax-evwho' }, emojiOf(c.owner)), cardView(c, devLv()))
          );
        else if (skipSet(m).includes(c.id))
          rows.push(
            h(
              'div',
              { class: 'ax-evrow missing' },
              h('span', { class: 'ax-evwho' }, emojiOf(c.owner)),
              h('p', { class: 'gm-ko' }, `${nameOf(c.owner)}의 증거를 못 들었어요. 다시 물어보세요!`)
            )
          );
      }
    return rows.length
      ? h('div', { class: 'ax-evlist' }, rows)
      : h('p', { class: 'gm-ko' }, '아직 수첩에 적힌 증거가 없어요.');
  }

  function meetingTalk(m) {
    const lv = devLv();
    const prompt =
      m === 2
        ? {
            en: 'Who is the thief, and how do you know? What is the secret of the other one?',
            ko: '범인은 누구고, 어떻게 알 수 있나요? 다른 한 사람의 비밀은 뭘까요?',
          }
        : {
            en: 'Look at the evidence. Who could NOT be the thief? Why?',
            ko: '증거를 봐요. 범인일 수 없는 사람은 누구? 왜?',
          };
    const frames =
      levelRank(lv) <= 1
        ? ['It is not ___.', '___ is tall / short.', 'The thief wore ___.']
        : [
            'It can’t be ___ because the thief ___.',
            'I think ___ is lying because ___.',
            'Do you agree? / I agree. / I don’t think so.',
          ];
    const timeEl = h('b', { class: 'ax-timer' }, '1:30');
    let left = 90;
    let t = 0;
    const tick = () => {
      left--;
      timeEl.textContent = `${Math.floor(Math.max(0, left) / 60)}:${String(Math.max(0, left) % 60).padStart(2, '0')}`;
      if (left === 0) sfx.beep?.();
      if (left > 0) t = setTimeout(tick, 1000);
    };
    t = setTimeout(tick, 1000);
    panel(
      `💬 Talk time ${m + 1}/3`,
      [
        agenda(m, 'talk'),
        h(
          'div',
          { class: 'ax-talkhead' },
          h('span', null, '⏱'),
          timeEl,
          h('small', null, '모두 한자리에서 영어로 자유롭게 토론해요!')
        ),
        bilingual(prompt, lv, { big: true }),
        h(
          'div',
          { class: 'ax-frames' },
          frames.map((f) => h('span', { class: 'ax-frame', lang: 'en' }, f))
        ),
        suspectBoard(),
        h('details', { class: 'ax-evdetails', open: true }, h('summary', null, '🗂 우리 수첩의 증거'), evidenceList(m)),
        h(
          'button',
          {
            type: 'button',
            class: 'btn primary big',
            onclick: () => {
              save.meet[m] = m < 2 ? 'clear' : 'done';
              persist();
              if (m < 2) openMeeting();
              else finishMeeting(m);
            },
          },
          m < 2 ? '✅ 풀어 줄 사람 정하기 →' : '⚖️ 재판 시작 →'
        ),
      ],
      { sub: '토론 시간', cls: 'ax-meeting', onClose: () => clearTimeout(t) }
    );
  }

  function meetingClear(m) {
    const picked = [];
    const msg = h('div', { class: 'ax-clearmsg', 'aria-live': 'assertive' });
    const expected = clearableBy(kase, m).filter((id) => !save.cleared.includes(id));
    const boardBox = h('div');
    const drawBoard = () =>
      clear(boardBox).append(
        suspectBoard({
          pick: (id) => (picked.includes(id) ? picked.splice(picked.indexOf(id), 1) : picked.push(id), drawBoard()),
          picked,
        })
      );
    drawBoard();
    const tries = save.mclear[m] ?? 0;
    const check = () => {
      if (!picked.length) {
        msg.className = 'ax-clearmsg';
        msg.textContent = '풀어 줄 사람을 눌러 골라요.';
        return;
      }
      const wrong = picked.filter((id) => !expected.includes(id));
      const missing = expected.filter((id) => !picked.includes(id));
      if (!wrong.length && !missing.length) return showCleared(m, picked);
      save.mclear[m] = (save.mclear[m] ?? 0) + 1;
      persist();
      sfx.bad();
      msg.className = 'ax-clearmsg bad';
      msg.textContent = wrong.length
        ? `❌ ${wrong.map((id) => suspect2(id).short).join(', ')}: 아직 풀어 줄 증거가 없어요. 지금까지의 증거와 모두 맞아요.`
        : `🔍 아직 ${missing.length}명 더 풀어 줄 수 있어요. 증거를 다시 봐요!`;
      if ((save.mclear[m] ?? 0) >= 2) showAnswer.hidden = false;
    };
    const showAnswer = h(
      'button',
      {
        type: 'button',
        class: 'btn ghost',
        hidden: tries < 2,
        onclick: () => {
          const t = kase.order[m];
          const v = LOOKS[kase.culprit][t];
          msg.className = 'ax-clearmsg';
          msg.textContent = `💡 범인은 ${TRAIT_TEXT[t].name.ko}: ${(v ? TRAIT_TEXT[t].yes : TRAIT_TEXT[t].no).ko}. 그러니 풀어 줄 사람: ${expected.map((id) => suspect2(id).short).join(', ')}`;
        },
      },
      '💡 답 알려 주기'
    );
    panel(
      `✅ Who is innocent? ${m + 1}/3`,
      [
        agenda(m, 'clear'),
        bilingual(
          {
            en: 'Tap everyone the evidence proves innocent. Then check!',
            ko: '증거로 보아 범인이 아닌 사람을 모두 눌러요. 그리고 확인!',
          },
          devLv()
        ),
        boardBox,
        msg,
        h('button', { type: 'button', class: 'btn primary big', onclick: check }, '⚖️ 확인'),
        showAnswer,
        h('details', { class: 'ax-evdetails' }, h('summary', null, '🗂 우리 수첩의 증거'), evidenceList(m)),
      ],
      { sub: '용의자 풀어 주기', cls: 'ax-meeting' }
    );
  }

  function showCleared(m, ids) {
    for (const id of ids) if (!save.cleared.includes(id)) save.cleared.push(id);
    save.meet[m] = 'done';
    persist();
    sfx.win();
    panel(
      '✅ Cleared!',
      [
        h(
          'div',
          { class: 'ax-stamps' },
          ids.map((id) =>
            h(
              'div',
              { class: 'ax-stampcard' },
              suspectMini(id, 'happy'),
              h('b', null, suspect2(id).short),
              h('span', { class: 'ax-stamp big' }, 'INNOCENT')
            )
          )
        ),
        bilingual(
          {
            en: `${ids.map((id) => suspect2(id).short).join(', ')} ${ids.length > 1 ? 'are' : 'is'} NOT the thief!`,
            ko: `${ids.map((id) => suspect2(id).ko).join(', ')}: 범인이 아니에요!`,
          },
          devLv(),
          { big: true }
        ),
        h(
          'p',
          { class: 'gm-ko' },
          `남은 용의자: ${SUSPECT_IDS.filter((id) => !save.cleared.includes(id))
            .map((id) => suspect2(id).short)
            .join(', ')}`
        ),
        h(
          'button',
          { type: 'button', class: 'btn primary big', onclick: () => finishMeeting(m) },
          m < 2 ? '🚂 다음 칸으로 →' : '⚖️ 재판으로 →'
        ),
      ],
      { sub: '풀려난 사람', cls: 'ax-meeting' }
    );
  }

  function meetingDone(m) {
    panel(
      '🔔 Meeting',
      [
        bilingual({ en: 'This meeting is over.', ko: '이 회의는 끝났어요.' }, devLv()),
        h('button', { type: 'button', class: 'btn primary big', onclick: () => finishMeeting(m) }, '계속 →'),
      ],
      { sub: '회의 끝' }
    );
  }

  function finishMeeting(m) {
    closePanel();
    if (m < 2) {
      save.car = m + 1;
      save.stage = 'intro';
    } else save.stage = 'trial';
    persist();
    begin();
  }

  /* ---------- 수첩 ---------- */

  function openNotebook() {
    panel(
      '🗂 Detective notebook',
      [
        h('p', { class: 'gm-ko' }, '용의자 6명의 겉모습(📏 키 · 👢 신발 · 🧤 손)과, 회의에서 들은 증거예요.'),
        suspectBoard(),
        evidenceList(Math.min(meetIndex(), save.stage === 'play' ? meetIndex() - 1 : meetIndex())),
      ],
      { sub: '수첩 · 이 폰에 적힌 것만' }
    );
  }

  /* ---------- 심문 ---------- */

  function openSuspects() {
    panel(
      '🗣 Interview',
      [
        h('p', { class: 'gm-lead' }, '누구에게 물어볼까요? 거짓말하는 사람이 둘이에요. 하지만 둘 다 범인은 아니에요!'),
        h(
          'div',
          { class: 'gm-pickgrid' },
          SUSPECTS2.map((s) =>
            h(
              'button',
              {
                type: 'button',
                class: `gm-pick${save.cleared.includes(s.id) ? ' dim' : ''}`,
                onclick: () => openInterview(s.id),
              },
              suspectMini(s.id),
              h('b', null, s.short),
              h('small', null, save.cleared.includes(s.id) ? '풀려남' : s.ko)
            )
          )
        ),
      ],
      { sub: '용의자에게 묻기' }
    );
  }

  function openInterview(id) {
    const s = suspect2(id);
    const lv = devLv();
    const hard = levelRank(lv) >= 2;
    const log = h('div', { class: 'gm-chat', 'aria-live': 'polite' });
    const history = [];
    const bubble = (from, t) => {
      log.append(
        h(
          'div',
          { class: `gm-bubble ${from}` },
          from === 'them' ? portrait2(id, 'calm') : null,
          h(
            'div',
            null,
            h('p', { lang: 'en' }, t.en),
            t.ko && from === 'them'
              ? h('details', { open: !hard }, h('summary', null, '한국어'), h('small', null, t.ko))
              : null
          )
        )
      );
      log.scrollTop = log.scrollHeight;
    };
    const cards = QUESTIONS2.map((q) =>
      h(
        'button',
        {
          type: 'button',
          class: 'gm-qcard',
          onclick: () => {
            const qt = hard ? q.qh : q.q;
            bubble('me', qt);
            const a = answer2(id, q.id, kase);
            history.push({ from: 'me', text: qt.en }, { from: 'them', text: a.en });
            bubble('them', a);
            say(a.en, id, { slow: !hard });
          },
        },
        h('span', { lang: 'en' }, (hard ? q.qh : q.q).en),
        !hard ? h('small', null, q.q.ko) : null
      )
    );
    let aiBox = null;
    if (geminiEnabled()) {
      const input = h('input', {
        type: 'text',
        class: 'gw-type',
        lang: 'en',
        placeholder: 'Ask in English…',
        autocomplete: 'off',
        spellcheck: 'false',
      });
      const send = async () => {
        const q = input.value.trim();
        if (!q) return;
        input.value = '';
        bubble('me', { en: q });
        try {
          const a = await askSuspect2({
            suspect: id,
            culprit: kase.culprit,
            herring: kase.herring,
            level: lv,
            question: q,
            history,
          });
          history.push({ from: 'me', text: q }, { from: 'them', text: a.reply });
          bubble('them', { en: a.reply, ko: a.ko });
          say(a.reply, id, { slow: !hard });
        } catch (e) {
          toast(`AI가 답하지 못했어요: ${e.message}`, { ms: 4000 });
        }
      };
      input.addEventListener('keydown', (e) => e.key === 'Enter' && send());
      aiBox = h(
        'div',
        { class: 'gm-aibox' },
        h('p', { class: 'gm-ko' }, '🤖 영어로 자유롭게 물어볼 수 있어요 (이 기기의 Gemini 키).'),
        h(
          'div',
          { class: 'gm-row' },
          input,
          h('button', { type: 'button', class: 'btn small primary', onclick: send }, icon('send', { size: 16 }))
        )
      );
    }
    panel(
      `${s.short}`,
      [
        h(
          'div',
          { class: 'gm-sushead' },
          suspectMini(id),
          h(
            'div',
            null,
            h('b', null, s.name),
            h('p', { class: 'gm-ko' }, `${s.ko} · ${s.job.ko}`),
            h('p', { class: 'gm-ko' }, `소지품: ${s.item.ko}`)
          )
        ),
        log,
        h('div', { class: 'gm-cards' }, cards),
        aiBox,
      ],
      { sub: save.cleared.includes(id) ? '풀려난 사람' : '용의자' }
    );
  }

  /* ---------- 재판 ---------- */

  const remaining = () => SUSPECT_IDS.filter((id) => !save.cleared.includes(id));

  async function openTrial() {
    const t = save.trial;
    if (!t.intro) {
      t.intro = true;
      persist();
      await talk([
        {
          who: 'ivy',
          easy: { en: 'Two passengers are left. One is the thief!', ko: '승객 두 명이 남았어요. 한 명이 범인이에요!' },
          hard: {
            en: 'Only two passengers are left — and one of them is our thief. Detectives, cast your secret votes!',
            ko: '이제 승객 두 명만 남았어요. 그중 한 명이 범인이에요. 탐정단, 비밀 투표를 해요!',
          },
        },
      ]);
    }
    if (t.step === 'counter') return counterStep();
    if (t.step === 'speech') return speechStep();
    if (t.step === 'verdict') return verdictStep();
    return voteStep();
  }

  /** 비밀 투표: 한 사람씩 몰래 고르고, 여럿이면 3·2·1로 동시에 공개 */
  function voteStep() {
    const voters = local();
    const votes = {};
    let i = 0;
    const left = remaining();
    const pickFor = (v) =>
      panel(
        '🗳 Secret vote',
        [
          h('p', { class: 'gm-lead' }, `${emojiOf(v)} ${nameOf(v)}, 누가 범인일까요? 몰래 골라요!`),
          h(
            'div',
            { class: 'gm-pickgrid' },
            left.map((id) =>
              h(
                'button',
                {
                  type: 'button',
                  class: 'gm-pick',
                  onclick: () => {
                    votes[v] = id;
                    sfx.tap();
                    i++;
                    next();
                  },
                },
                suspectMini(id),
                h('b', null, suspect2(id).short)
              )
            )
          ),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => openNotebook() }, '🗂 수첩 다시 보기'),
        ],
        { sub: '비밀 투표' }
      );
    const next = () => {
      if (i < voters.length) return curtain(voters[i], () => pickFor(voters[i]), '비밀 투표');
      reveal();
    };
    const reveal = () => {
      const solo = game.n === 1;
      const chosen = [...new Set(Object.values(votes))];
      const board = h('div', { class: 'gm-votes', hidden: !solo });
      board.append(
        ...[
          ...voters.map((v) =>
            h(
              'div',
              { class: 'gm-vote' },
              h('span', { class: 'gm-emoji big' }, emojiOf(v)),
              h('span', null, '→'),
              suspectMini(votes[v]),
              h('b', null, suspect2(votes[v]).short)
            )
          ),
          chosen.length > 1 ? h('p', { class: 'gm-lead' }, '의견이 갈렸어요! 이유를 영어로 말해 보고 정해요.') : null,
          ...chosen.map((id) =>
            h(
              'button',
              { type: 'button', class: 'btn primary big', onclick: () => accuse(id) },
              `👉 ${suspect2(id).short} 지목하기`
            )
          ),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => closePanel() }, '조금 더 조사할래요'),
        ].filter(Boolean)
      );
      const count = solo
        ? null
        : h(
            'button',
            {
              type: 'button',
              class: 'btn primary big gm-countdown',
              onclick: async () => {
                count.disabled = true;
                for (const n of ['3', '2', '1']) {
                  count.textContent = n;
                  sfx.beep();
                  await new Promise((res) => setTimeout(res, 650));
                }
                sfx.win();
                count.remove();
                board.hidden = false;
              },
            },
            '3 · 2 · 1 공개!'
          );
      panel(
        '🗳 Secret vote',
        [
          h(
            'p',
            { class: 'gm-lead' },
            solo ? '이 사람이 범인일까요?' : '모두 골랐으면 "3, 2, 1!" 하고 동시에 공개해요!'
          ),
          count,
          board,
        ],
        { sub: '비밀 투표 공개' }
      );
    };
    next();
  }

  async function accuse(id) {
    const t = save.trial;
    if (id !== kase.culprit) {
      // 붉은 청어: 비밀을 털어놓고 풀려난다
      t.wrong = (t.wrong ?? 0) + 1;
      if (!save.cleared.includes(id)) save.cleared.push(id);
      persist();
      sfx.bad();
      const s = suspect2(id);
      await talk([
        { who: id, easy: s.secret, hard: s.secret, mood: 'nervous' },
        {
          who: 'ivy',
          easy: { en: `${s.short} was not at the case. Look again!`, ko: `${s.ko}는 진열장에 없었어요. 다시 봐요!` },
          hard: {
            en: `${s.alibi.en} So ${s.short} is innocent. Detectives, think again!`,
            ko: `${s.alibi.ko} 그러니 ${s.ko}는 범인이 아니에요. 다시 생각해 봐요!`,
          },
        },
      ]);
      renderCar();
      return voteStep();
    }
    moods[id] = 'nervous';
    renderCar();
    scene.focus?.(id);
    await talk([defense2(kase.culprit, kase.herring)], { moods: { [id]: 'nervous' } });
    t.step = 'counter';
    persist();
    counterStep();
  }

  function counterStep() {
    const c = suspect2(kase.culprit);
    const lv = devLv();
    const out = h('div', { class: 'gm-proof' });
    const list = [...counters(kase.culprit, kase.herring)].sort(
      (a, b) => rngFor(game.seed, a.id)() - rngFor(game.seed, b.id)()
    );
    panel(
      `🤔 ${c.short}: “Not me!”`,
      [
        h(
          'div',
          { class: 'gm-sushead' },
          suspectMini(c.id, 'nervous'),
          bilingual(defense2(kase.culprit, kase.herring)[tier()], lv, { speaker: c.id })
        ),
        h('p', { class: 'gm-lead' }, '어떤 증거로 반박할까요? (맞는 증거는 두 가지)'),
        h(
          'div',
          { class: 'gm-cards' },
          list.map((o) =>
            h(
              'button',
              {
                type: 'button',
                class: 'gm-qcard',
                onclick: () => {
                  if (!o.ok) {
                    sfx.bad();
                    clear(out).append(
                      bilingual({ en: 'Ha! That proves nothing!', ko: '하! 그건 아무것도 증명하지 못해!' }, lv, {
                        speaker: c.id,
                      })
                    );
                    say('Ha! That proves nothing!', c.id);
                    return;
                  }
                  sfx.ok();
                  save.trial.counter = o.id;
                  persist();
                  clear(out).append(
                    phraseBox('이렇게 말해요', o.text, lv),
                    h(
                      'button',
                      {
                        type: 'button',
                        class: 'btn primary big',
                        onclick: () => ((save.trial.step = 'speech'), persist(), speechStep()),
                      },
                      '🎤 마지막 발표로 →'
                    )
                  );
                },
              },
              h('span', { lang: 'en' }, o.text.en),
              levelRank(lv) <= 1 ? h('small', null, o.text.ko) : null
            )
          )
        ),
        out,
      ],
      { sub: '범인의 반박' }
    );
  }

  /** 수석 탐정의 지목 발표 (수석 탐정 폰에서 말하기 확인, 다른 폰은 듣고 판결로) */
  function speechStep() {
    const c = suspect2(kase.culprit);
    const lead = game.lead;
    const t3 = kase.order[2];
    const v = LOOKS[c.id][t3];
    const evidenceWord = (v ? TRAIT_TEXT[t3].yes : TRAIT_TEXT[t3].no).en;
    const info = `${c.short} took the diamond. Evidence: ${c.broken.en} The thief had ${evidenceWord}. ${c.motive.en}`;
    const toVerdict = () => {
      save.trial.step = 'verdict';
      persist();
      verdictStep();
    };
    if (!isLocal(lead)) {
      panel(
        '🎤 Final speech',
        [
          h(
            'p',
            { class: 'gm-lead' },
            `🕵️ 수석 탐정 ${emojiOf(lead)} ${josa(nameOf(lead), '이', '가')} 범인을 지목하는 발표를 해요. 잘 들어요!`
          ),
          h('button', { type: 'button', class: 'btn primary big', onclick: toVerdict }, '⚖️ 다 들었어요 → 판결'),
        ],
        { sub: '마지막 발표' }
      );
      return;
    }
    const lv = lvOf(lead);
    const sc = speakCheck({
      level: lv,
      task: 'Tell everyone who the thief is and give the evidence that proves it.',
      info,
      keywords: [c.short, evidenceWord.replace('no ', ''), c.claimWord],
      onPass: (r) => {
        if (r.mode === 'ai' || r.mode === 'time') save.said++;
        persist();
        setTimeout(toVerdict, 900);
      },
      onHelp: () => hostApprove('발표를 통과해도 될까요?', () => sc.approve(), { back: () => speechStep() }),
    });
    panel(
      '🎤 Final speech',
      [
        h('p', { class: 'gm-lead' }, `🕵️ 수석 탐정 ${emojiOf(lead)} ${nameOf(lead)}: 모두 앞에서 범인을 지목해요!`),
        phraseBox(
          '이렇게 시작해요',
          levelRank(lv) <= 1
            ? {
                en: `The thief is ${c.short}! ${c.short} was not in the ${c.claimWord}.`,
                ko: `범인은 ${c.ko}예요! ${c.ko}는 ${c.claimShort.ko}에 없었어요.`,
              }
            : {
                en: `I accuse ${c.short}, because ${c.short} said ___, but ___. Also, the thief had ___.`,
                ko: `${josa(c.ko, '을', '를')} 지목합니다. ${c.ko}는 ___라고 했지만 ___. 또 범인은 ___.`,
              },
          lv
        ),
        sc.el,
      ],
      { sub: '마지막 발표', onClose: () => sc.stop() }
    );
  }

  function verdictStep() {
    const c = suspect2(kase.culprit);
    const msg = h('p', { class: 'gm-msg', 'aria-live': 'assertive' });
    panel(
      '⚖️ Verdict',
      [
        h('div', { class: 'gm-sushead' }, suspectMini(c.id, 'nervous'), h('b', null, c.name)),
        bilingual({ en: `Is ${c.short} guilty?`, ko: `${josa(c.ko, '이', '가')} 범인인가요?` }, devLv(), { big: true }),
        h(
          'div',
          { class: 'gm-row ax-verdict' },
          h('button', { type: 'button', class: 'btn primary big', onclick: () => confess() }, '⚖️ GUILTY (유죄)'),
          h(
            'button',
            {
              type: 'button',
              class: 'btn big',
              onclick: () => {
                sfx.bad();
                msg.className = 'gm-msg';
                msg.textContent = '음… 증거를 다시 봐요. 모든 증거가 한 사람을 가리키고 있어요!';
              },
            },
            'INNOCENT (무죄)'
          )
        ),
        msg,
      ],
      { sub: '판결' }
    );
  }

  async function confess() {
    closePanel();
    sfx.win();
    moods[kase.culprit] = 'sad';
    renderCar();
    await talk(confession2(kase.culprit), { moods });
    moods[kase.culprit] = 'happy';
    save.stage = 'done';
    save.finishedAt = Date.now();
    persist();
    addGameLog({
      at: save.finishedAt,
      mission: 2,
      code: save.code,
      players: game.players,
      culprit: kase.culprit,
      stars: stars().length,
      crystals: starsFound(),
      ms: save.playMs,
      said: save.said,
    });
    renderCar();
    await talk(ending2(kase.culprit));
    showCertificate();
  }

  function stars() {
    const out = ['미션 성공'];
    if (prefs.timer ? save.playMs <= TRAIN_MS : !save.trial.wrong)
      out.push(prefs.timer ? '서리문 역 도착 전에 해결' : '한 번에 범인 지목');
    if (starsFound() >= 6) out.push('오로라 별 6개 이상');
    return out;
  }

  function showCertificate() {
    renderCar();
    clear(bottom);
    const c = suspect2(kase.culprit);
    const hh = suspect2(kase.herring);
    const st = stars();
    panel(
      '🏅 Case closed!',
      [
        h(
          'div',
          { class: 'gm-stars', 'aria-label': `별 ${st.length}개` },
          [0, 1, 2].map((i) => h('span', { class: i < st.length ? 'on' : '' }, '★'))
        ),
        h('p', { class: 'gm-en big', lang: 'en' }, 'The Aurora Diamond is safe. Great detective work!'),
        h('p', { class: 'gm-ko' }, '오로라 다이아몬드를 되찾았어요. 훌륭한 탐정단이에요!'),
        h(
          'ul',
          { class: 'gm-certlist' },
          st.map((x) => h('li', null, `★ ${x}`)),
          h('li', null, `🧭 범인: ${c.ko} — ${c.why[0].ko}`),
          h('li', null, `🤫 ${hh.ko}의 비밀: ${hh.alibi.ko}`),
          h(
            'li',
            null,
            `🎮 미니게임 ${save.micro}번 통과 · 🎤 영어 보고 ${save.said}번 · ✨ 별 ${starsFound()}/${STARS_TOTAL} · ⏱ ${clockText(save.playMs)}`
          )
        ),
        h(
          'details',
          { class: 'gm-timeline', open: true },
          h('summary', null, '📜 사건의 전말 (실제로 일어난 일)'),
          h(
            'ol',
            null,
            timeline2(kase.culprit, kase.herring).map((row) =>
              h(
                'li',
                { class: row.herring ? 'herring' : '' },
                h('b', null, row.time),
                h('span', { lang: 'en' }, row.text.en),
                h('small', null, row.text.ko)
              )
            )
          )
        ),
        h(
          'div',
          { class: 'gm-team' },
          game.players.map((p, i) =>
            h(
              'div',
              { class: 'gm-member' },
              h('span', { class: 'gm-emoji big' }, avatarOf(p.avatar).emoji),
              h('b', null, avatarOf(p.avatar).name),
              h(
                'small',
                null,
                `${ROLES2[game.roles[i]].emoji} ${ROLES2[game.roles[i]].en} · ${LEVEL_INFO[p.level].label}`
              )
            )
          )
        ),
        h(
          'button',
          { type: 'button', class: 'btn primary big', onclick: () => (close(), onNewMission?.()) },
          '🚂 같은 팀으로 새 사건'
        ),
        h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, '게임 홈으로'),
      ],
      { sub: `${TITLE2.ko} · 탐정 수료증`, cls: 'gm-cert' }
    );
  }

  /* ---------- 메뉴 ---------- */

  function openMenu() {
    const toggleRow = (label, key, after) =>
      h(
        'label',
        { class: 'gm-toggle' },
        h('input', {
          type: 'checkbox',
          role: 'switch',
          checked: prefs[key],
          onchange: (e) => {
            prefs = updateGamePrefs({ [key]: e.currentTarget.checked });
            after?.();
          },
        }),
        h('span', null, label)
      );
    panel(
      '☰ Menu',
      [
        h(
          'button',
          { type: 'button', class: 'btn primary', onclick: () => closePanel() },
          icon('play', { size: 18 }),
          '계속하기'
        ),
        save.car > 0
          ? h('button', { type: 'button', class: 'btn', onclick: () => openNotebook() }, '🗂 탐정 수첩')
          : null,
        save.host
          ? h(
              'div',
              { class: 'ax-hostpin' },
              h('b', null, '👑 방장 비밀번호: '),
              h('span', { class: 'ax-pin' }, hostPin(game.seed)),
              h('small', null, '쉬운 모드·통과 부탁을 수락할 때 그 사람의 폰에 넣어 주세요. 다른 사람에게는 비밀!')
            )
          : null,
        h(
          'div',
          { class: 'gm-toggles' },
          toggleRow('효과음', 'sound', () => setSound(prefs.sound)),
          toggleRow('대사 자동으로 읽기', 'autoRead'),
          toggleRow('내 임무 반짝이기', 'glow', () => updateMarks()),
          toggleRow('서리문 역 타이머', 'timer', () => updateHud())
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'btn',
            onclick: () => {
              if (document.fullscreenElement) document.exitFullscreen?.();
              else
                document.documentElement
                  .requestFullscreen?.()
                  .catch(() => toast('이 브라우저는 전체 화면을 지원하지 않아요.'));
            },
          },
          '⛶ 전체 화면'
        ),
        h('button', { type: 'button', class: 'btn', onclick: () => openTeam() }, '👥 팀 코드 · 이 폰의 사람'),
        h(
          'div',
          { class: 'gm-legend' },
          game.players.map((p, i) =>
            h(
              'p',
              null,
              `${avatarOf(p.avatar).emoji} ${avatarOf(p.avatar).name}: ${ROLES2[game.roles[i]].emoji} ${ROLES2[game.roles[i]].name} — ${ROLES2[game.roles[i]].job}`
            )
          )
        ),
        h(
          'button',
          { type: 'button', class: 'btn ghost', onclick: () => close() },
          icon('x', { size: 18 }),
          '게임 나가기 (저장돼요)'
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'btn danger',
            onclick: () => {
              if (!window.confirm?.('이 폰의 진행을 지우고 처음부터 할까요? (팀 코드는 그대로)')) return;
              const fresh = newSave2(save.code, save.local, { host: save.host });
              Object.keys(save).forEach((k) => delete save[k]);
              Object.assign(save, fresh);
              persist();
              closePanel();
              begin();
            },
          },
          '처음부터 다시'
        ),
      ],
      { sub: `팀 코드 ${formatCode(save.code)}` }
    );
  }

  function openTeam() {
    const chips = game.players.map((p, i) =>
      h(
        'button',
        {
          type: 'button',
          class: `gm-chip${save.local.includes(i) ? ' on' : ''}`,
          'aria-pressed': String(save.local.includes(i)),
          onclick: (e) => {
            const on = !save.local.includes(i);
            if (!on && save.local.length === 1) return toast('이 폰에 한 명은 있어야 해요.');
            save.local = on ? [...save.local, i].sort() : save.local.filter((x) => x !== i);
            e.currentTarget.classList.toggle('on', on);
            e.currentTarget.setAttribute('aria-pressed', String(on));
            persist();
            if (save.stage === 'play') renderCar();
          },
        },
        avatarOf(p.avatar).emoji,
        ` ${avatarOf(p.avatar).name} · ${LEVEL_INFO[p.level].label}`
      )
    );
    panel(
      '👥 Team',
      [
        h('div', { class: 'gm-code' }, formatCode(save.code)),
        h('p', { class: 'gm-ko' }, '다른 폰: 게임 탭 → "팀 코드로 참가" → 이 코드를 넣어요.'),
        h(
          'div',
          { class: 'gm-row' },
          h(
            'button',
            { type: 'button', class: 'btn small', onclick: () => shareCode(save.code) },
            icon('share', { size: 16 }),
            '공유'
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'btn small',
              onclick: () =>
                copyText(formatCode(save.code)).then((ok) => toast(ok ? '복사했어요' : '복사하지 못했어요')),
            },
            icon('copy', { size: 16 }),
            '복사'
          )
        ),
        h('b', null, '이 폰으로 하는 사람'),
        h('div', { class: 'gm-chips' }, chips),
      ],
      { sub: '팀 코드' }
    );
  }

  function shareCode(code) {
    const url = `${location.origin}${location.pathname}#/game?join=${code}`;
    const text = `${TITLE2.ko} 팀 코드: ${formatCode(code)}\n${url}`;
    shareText(text, TITLE2.en).then((ok) => {
      if (!ok) copyText(text).then((cc) => toast(cc ? '코드를 복사했어요' : '공유하지 못했어요'));
    });
  }

  /* ---------- 진행 ---------- */

  async function begin() {
    closePanel();
    overlay.querySelectorAll?.('.gm-talk').forEach((x) => x.remove());
    root.classList.toggle('ax-in-tunnel', save.stage === 'tunnel' && save.car < CAR_COUNT);
    if (save.stage === 'prologue') {
      save.car = 0;
      scene.render(CAR_ART[0]({ lit: 0, solved: [], letters: ['', '', '', ''] }), { found: [] });
      scene.setDark(true, 160);
      clear(bottom);
      updateHud();
      await talk(PROLOGUE2);
      save.stage = 'intro';
      persist();
    }
    if (save.stage === 'intro') {
      renderCar();
      clear(bottom);
      scene.enter();
      await talk(CARS[save.car].intro);
      save.stage = 'play';
      persist();
      if (save.car === 0)
        setTimeout(
          () =>
            toast(
              levelRank(devLv()) <= 1
                ? '⭐ 반짝이는 물건이 내 임무예요. 눌러 보세요!'
                : '화면을 옆으로 밀어 둘러보세요. 내 임무는 📋 임무에 있어요.',
              { ms: 4500 }
            ),
          600
        );
    }
    if (save.stage === 'play') {
      renderCar();
      if (levelRank(devLv()) <= 1) {
        const pairs = game.cars[save.car].pairs;
        const clue = pairs.find((x) => isLocal(x.clueOwner) && !carSet('clues').includes(x.p));
        const lock = pairs.find((x) => isLocal(x.lockOwner) && !carSet('solved').includes(x.p));
        const obj = clue?.def.clue.obj ?? lock?.def.lock.obj;
        if (obj) setTimeout(() => scene.focus(obj), 500);
      }
      return;
    }
    if (save.stage === 'finale-intro') {
      renderCar();
      clear(bottom);
      scene.enter();
      await talk(FINALE_INTRO2);
      save.stage = 'tunnel';
      persist();
    }
    if (save.stage === 'tunnel') {
      renderCar();
      if (!save.got[meetIndex()]?.length && save.car < CAR_COUNT) await talk(TUNNEL);
      return runTunnel();
    }
    if (save.stage === 'meeting') {
      renderCar();
      return openMeeting();
    }
    if (save.stage === 'trial') {
      renderCar();
      return openTrial();
    }
    if (save.stage === 'done') {
      renderCar();
      showCertificate();
    }
  }

  const onVisible = () => {
    if (!document.hidden) scene.layout();
  };
  document.addEventListener('visibilitychange', onVisible);

  // 안드로이드 뒤로 가기: 열린 창이 있으면 그 창만 닫고, 없으면 게임을 나간다 (진행은 저장돼 있다)
  const onBack = () => {
    if (current) {
      closePanel();
      history.pushState?.({ gm: true }, '');
    } else close({ fromBack: true });
  };
  history.pushState?.({ gm: true }, '');
  window.addEventListener('popstate', onBack);

  function close({ fromBack = false } = {}) {
    persist();
    hush();
    clearInterval(clock);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('popstate', onBack);
    if (!fromBack && history.state?.gm) history.back();
    keepAwake('game', false);
    document.body.classList.remove('gm-lock');
    if (document.fullscreenElement) document.exitFullscreen?.().catch?.(() => {});
    scene.destroy();
    root.remove();
    onExit?.();
  }

  primeSpeech();
  begin();

  return {
    close,
    pause() {
      paused = true;
      hush();
      persist();
    },
    resume() {
      paused = false;
      scene.layout();
    },
    get save() {
      return save;
    },
  };
}
