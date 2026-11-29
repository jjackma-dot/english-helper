// 오로라 특급(미션 2) 흐름을 가짜 브라우저(안드로이드)로 시험한다:
// 처음 화면의 미션 두 개 → 새 사건 만들기(방장 비밀번호) → 화물칸: 단서 미니게임 → 단서 → 잠금 4개 → 문 →
// 터널(비밀 증거 카드) → 탐정 회의(보고: 녹음이 안 되는 기기라 글로 쓰기 → 토론 → 풀어 주기) → 다음 칸,
// 두 명일 때 듣는 사람의 핵심 낱말 고르기, 방장 비밀번호로 통과, 재판(잘못 지목 → 비밀 고백, 맞게 지목 → 반박 → 발표 → 판결) → 수료증
import test from 'node:test';
import assert from 'node:assert/strict';
import { installEnv, mount, button, descendants, text } from './platform-env.js';

const env = installEnv({ userAgent: 'Mozilla/5.0 (Linux; Android 16) Chrome/140 Mobile', settings: {} });
const baseMatch = globalThis.matchMedia;
globalThis.matchMedia = (q) =>
  /reduced-motion/.test(q) ? { matches: true, addEventListener() {}, removeEventListener() {} } : baseMatch(q);
globalThis.performance ??= { now: () => Date.now() };

const view = await import('../js/views/game.js');
const { encodeTeam, decodeTeam } = await import('../js/game/logic.js');
const { buildGame2 } = await import('../js/game2/plan.js');
const { newSave2 } = await import('../js/game2/play.js');
const { caseOf, clearableBy, hostPin } = await import('../js/game2/case.js');
const { suspect2, SUSPECTS2 } = await import('../js/game2/story.js');

const root = mount(view, env.body);
test.afterEach(() => view.hide());

async function until(check, what, ms = 4000) {
  const t0 = Date.now();
  while (!check()) {
    if (Date.now() - t0 > ms) throw new Error(`기다렸지만 되지 않음: ${what}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}
const all = () => descendants(env.body);
const byClass = (cls) => all().filter((e) => e.classList.contains(cls));
const hotspot = (id) => all().find((e) => e.attributes['data-hot'] === id);
const panelEl = () => byClass('gm-panel')[0];
const save = () => JSON.parse(localStorage.getItem('eh.game2.v1'));
const setSave = (s) => localStorage.setItem('eh.game2.v1', JSON.stringify(s));

async function talkThrough() {
  for (let i = 0; i < 20; i++) {
    const next = byClass('gm-next')[0];
    if (!next) return;
    next.click();
    await new Promise((r) => setTimeout(r, 5));
  }
}
async function talkUntil(check, what, ms = 6000) {
  const t0 = Date.now();
  while (!check()) {
    if (Date.now() - t0 > ms) throw new Error(`기다렸지만 되지 않음: ${what}`);
    await talkThrough();
    await new Promise((r) => setTimeout(r, 10));
  }
}

/** 잠금 장치에 정답 넣기 (화물칸: 금고 다이얼 · 색 · 스위치 · 시계) */
function enter(lock) {
  const p = panelEl();
  const find = (pred) => descendants(p).find(pred);
  if (lock.widget === 'safe')
    for (const d of lock.expected)
      find((e) => e.classList.contains('gw-safe-num') && e.attributes['data-value'] === d).click();
  else if (lock.widget === 'colors' || lock.widget === 'keypad')
    for (const v of lock.expected) find((e) => e.attributes['data-value'] === String(v)).click();
  else if (lock.widget === 'switches') {
    const sw = descendants(p).filter((e) => e.classList.contains('gw-switch'));
    lock.expected.forEach((v, i) => v === 'down' && sw[i].click());
  } else if (lock.widget === 'clock') {
    const plus = descendants(p).filter((e) => e.classList.contains('gw-round'))[1];
    const steps = lock.h24 ? lock.expected.h : (lock.expected.h - 12 + 12) % 12;
    for (let i = 0; i < steps; i++) plus.click();
    find(
      (e) => e.classList.contains('gw-chip') && e.textContent === `:${String(lock.expected.m).padStart(2, '0')}`
    ).click();
  } else throw new Error(`시험이 넣지 못하는 장치: ${lock.widget}`);
  button(p, '확인').click();
}

/** 보고: 이 가짜 기기는 녹음이 안 되므로 글로 쓴다 (핵심 낱말을 모두 넣어) */
function typeReport(card) {
  const p = panelEl();
  const box = descendants(p).find((e) => e.tagName === 'TEXTAREA');
  box.value = `I found this evidence. ${card.keywords.join(' and ')} because it is important for our team today.`;
  descendants(p)
    .filter((e) => e.tagName === 'BUTTON' && e.textContent === '확인')
    .at(-1)
    .click();
}

test('처음 화면: 미션 두 개 (새 사건 · 새 미션)와 참가 버튼', () => {
  assert.match(text(root), /오로라 특급 미스터리/);
  assert.match(text(root), /노바 정거장 SOS/);
  assert.ok(button(root, '새 사건 만들기'));
  assert.ok(button(root, '새 미션 만들기'));
  assert.ok(button(root, '팀 코드로 참가하기'));
  assert.ok(!button(root, '이어하기'));
});

test('새 사건 만들기: 코드에 미션 2가 들어 있고, 만든 폰에만 방장 비밀번호가 보인다', () => {
  button(root, '새 사건 만들기').click();
  assert.match(text(root), /오로라 특급 미스터리 — 누가 함께하나요/);
  const avatar = (name) => all().find((e) => e.classList.contains('gm-avatar') && e.textContent.includes(name));
  avatar('멧돼지').click();
  avatar('원숭이').click();
  assert.match(text(root), /수석 탐정/);
  button(root, '팀 만들기').click();
  const code = byClass('gm-code')[0].textContent;
  const team = decodeTeam(code);
  assert.equal(team.mission, 2);
  assert.match(text(root), new RegExp(`방장 비밀번호: ${hostPin(team.seed)}`));
  button(root, '처음으로').click();
  // 같은 코드로 참가하는 폰에는 비밀번호가 없다
  button(root, '팀 코드로 참가하기').click();
  all().find((e) => e.classList.contains('gm-codeinput')).value = code;
  button(root, '확인').click();
  assert.match(text(root), /팀에 참가했어요/);
  assert.doesNotMatch(text(root), /방장 비밀번호/);
  assert.match(text(root), /오로라 특급/);
  button(root, '처음으로').click();
});

test('화물칸: 이야기 → 단서(미니게임 통과) → 잠금 4개 → 문 → 터널 증거 카드 → 회의(보고·토론·풀어 주기) → 식당칸', async () => {
  const seed = 21;
  const code = encodeTeam({ seed, players: [{ avatar: 'boar', level: 'im2' }], mission: 2 });
  setSave(newSave2(code, [0], { host: true }));
  view.show(new URLSearchParams());
  button(root, '이어하기').click();
  await talkUntil(() => save().stage === 'play', '화물칸 시작');
  const game = buildGame2(decodeTeam(code));
  for (const x of game.cars[0].pairs) {
    hotspot(x.def.clue.obj).click();
    assert.match(text(panelEl()), /미니게임/, '단서는 미니게임부터');
    await until(() => /📢 단서/.test(text(panelEl())), `${x.id} 단서`);
    assert.ok(save().clues[0].includes(x.p));
    hotspot(x.def.lock.obj).click();
    assert.match(text(panelEl()), /잠금/);
    enter(x.lock);
    await until(() => save().solved[0]?.includes(x.p), `${x.id} 풀림`);
    assert.match(text(panelEl()), new RegExp(`문 글자 ${x.p + 1}번: ${x.letter}`));
  }
  hotspot('door').click();
  button(panelEl(), '문 열기').click();
  // 터널: 내 카드(혼자라 4장)마다 미니게임 → 비밀 증거
  await talkUntil(() => panelEl() && /Secret evidence/.test(text(panelEl())), '첫 증거 카드', 8000);
  for (let i = 0; i < 4; i++) {
    await until(() => panelEl() && /Secret evidence/.test(text(panelEl())), `증거 카드 ${i + 1}`);
    button(panelEl(), '알겠어요').click();
  }
  await talkUntil(() => panelEl() && /Detective meeting 1\/3/.test(text(panelEl())), '회의 1');
  assert.equal(save().stage, 'meeting');
  for (const card of game.meetings[0]) {
    await until(() => panelEl() && /의 차례: 내 증거를 영어로 보고해요/.test(text(panelEl())), `보고 ${card.kind}`);
    typeReport(card);
    await until(() => save().reports[0]?.includes(card.id), `보고 ${card.kind} 끝`, 3000);
    await new Promise((r) => setTimeout(r, 950));
  }
  await until(() => button(panelEl(), '토론하기'), '토론으로');
  button(panelEl(), '토론하기').click();
  assert.match(text(panelEl()), /Talk time/);
  button(panelEl(), '풀어 줄 사람 정하기').click();
  // 틀리게(범인을) 고르면 안 된다
  const kase = caseOf(seed);
  const pick = (id) => all().find((e) => e.classList.contains('ax-sus') && e.attributes['data-id'] === id);
  pick(kase.culprit).click();
  button(panelEl(), '확인').click();
  assert.match(text(panelEl()), /아직 풀어 줄 증거가 없어요/);
  pick(kase.culprit).click(); // 다시 눌러 빼기
  for (const id of kase.cleared[0]) pick(id).click();
  button(panelEl(), '확인').click();
  assert.match(text(panelEl()), /INNOCENT/);
  assert.deepEqual(save().cleared.sort(), [...kase.cleared[0]].sort());
  button(panelEl(), '다음 칸으로').click();
  await until(() => save().car === 1 && byClass('gm-talk').length, '식당칸 이야기');
  assert.match(text(byClass('gm-talk')[0]), /Dining car/);
});

test('두 명(폰 두 대): 남의 보고는 핵심 낱말을 골라 수첩에 적고, 말하기가 막히면 방장 비밀번호로 통과', async () => {
  const seed = 40;
  const code = encodeTeam({
    seed,
    players: [
      { avatar: 'boar', level: 'basic' },
      { avatar: 'monkey', level: 'im3' },
    ],
    mission: 2,
  });
  const game = buildGame2(decodeTeam(code));
  const s = newSave2(code, [0]);
  s.stage = 'meeting';
  s.got = { 0: game.meetings[0].filter((c) => c.owner === 0).map((c) => c.id) };
  setSave(s);
  view.show(new URLSearchParams());
  button(root, '이어하기').click();
  await talkUntil(() => panelEl() && /Detective meeting 1\/3/.test(text(panelEl())), '회의 1');
  for (const card of game.meetings[0]) {
    if (card.owner === 0) {
      await until(() => /의 차례: 내 증거를 영어로 보고해요/.test(text(panelEl())), '내 차례');
      if (card.k === 0) {
        // 핵심 낱말 없이 두 번 → 방장에게 부탁 → 비밀번호
        for (let i = 0; i < 2; i++) {
          descendants(panelEl()).find((e) => e.tagName === 'TEXTAREA').value = 'hello hello hello hello';
          descendants(panelEl())
            .filter((e) => e.tagName === 'BUTTON' && e.textContent === '확인')
            .at(-1)
            .click();
        }
        assert.match(text(panelEl()), /핵심 낱말을/);
        button(panelEl(), '방장에게 통과 부탁하기').click();
        const key = (k) => descendants(panelEl()).find((e) => e.attributes['data-k'] === k);
        for (const d of '0000') key(d).click();
        key('✓').click();
        assert.match(text(panelEl()), /비밀번호가 맞지 않아요/);
        for (const d of hostPin(seed)) key(d).click();
        key('✓').click();
        await until(() => save().reports[0]?.includes(card.id), '방장 수락으로 통과', 3000);
      } else {
        typeReport(card);
        await until(() => save().reports[0]?.includes(card.id), '보고 끝', 3000);
      }
      await new Promise((r) => setTimeout(r, 950));
    } else {
      await until(() => /의 보고를 잘 들어요/.test(text(panelEl())), '듣기 차례');
      const opts = descendants(panelEl()).filter((e) => e.classList.contains('ax-opt'));
      opts.find((e) => e.attributes['data-opt'] !== card.catch.answer).click();
      assert.match(text(panelEl()), /다시 들어 봐요/);
      opts.find((e) => e.attributes['data-opt'] === card.catch.answer).click();
      await until(() => save().caught[0]?.includes(card.id), '수첩에 적힘');
    }
  }
  await until(() => button(panelEl(), '토론하기'), '토론으로');
  // 수첩: 들은 증거가 적혀 있다
  button(panelEl(), '토론하기').click();
  const heard = game.meetings[0].find((c) => c.owner === 1);
  assert.ok(save().caught[0].includes(heard.id));
});

test('재판: 붉은 청어를 지목하면 비밀을 털어놓고 풀려나고, 범인을 지목하면 반박 → 발표 → 판결 → 수료증·기록', async () => {
  const seed = 33;
  const kase = caseOf(seed);
  const code = encodeTeam({ seed, players: [{ avatar: 'panda', level: 'im1' }], mission: 2 });
  const s = newSave2(code, [0]);
  s.car = 3;
  s.stage = 'trial';
  s.cleared = clearableBy(kase, 1);
  setSave(s);
  view.show(new URLSearchParams());
  button(root, '이어하기').click();
  const pick = (id) =>
    descendants(panelEl()).find((e) => e.classList.contains('gm-pick') && e.textContent.includes(suspect2(id).short));
  await talkUntil(() => panelEl() && /Secret vote/.test(text(panelEl())), '비밀 투표');
  pick(kase.herring).click();
  button(panelEl(), `${suspect2(kase.herring).short} 지목하기`).click();
  await until(() => byClass('gm-talk').length, '붉은 청어의 고백');
  assert.ok(text(byClass('gm-talk')[0]).includes(SUSPECTS2.find((x) => x.id === kase.herring).secret.en.slice(0, 30)));
  await talkUntil(() => panelEl() && /Secret vote/.test(text(panelEl())), '다시 투표');
  assert.ok(save().cleared.includes(kase.herring));
  pick(kase.culprit).click();
  button(panelEl(), `${suspect2(kase.culprit).short} 지목하기`).click();
  await talkUntil(() => panelEl() && /Not me!/.test(text(panelEl())), '범인의 반박');
  const cards = () => descendants(panelEl()).filter((e) => e.classList.contains('gm-qcard'));
  cards()
    .find((e) => e.textContent.includes('nervous'))
    .click();
  assert.match(text(panelEl()), /That proves nothing/);
  cards()
    .find((e) => !e.textContent.includes('nervous'))
    .click();
  button(panelEl(), '마지막 발표로').click();
  assert.match(text(panelEl()), /Final speech/);
  const c = suspect2(kase.culprit);
  descendants(panelEl()).find((e) => e.tagName === 'TEXTAREA').value =
    `The thief is ${c.short}. ${c.short} was not in the ${c.claimWord}. The thief wore shoes, tall, short, gloves.`;
  descendants(panelEl())
    .filter((e) => e.tagName === 'BUTTON' && e.textContent === '확인')
    .at(-1)
    .click();
  await until(() => panelEl() && /Verdict/.test(text(panelEl())), '판결', 3000);
  button(panelEl(), 'GUILTY').click();
  await talkUntil(() => panelEl() && /Case closed/.test(text(panelEl())), '수료증', 8000);
  assert.match(text(panelEl()), /사건의 전말/);
  assert.match(text(panelEl()), new RegExp(`범인: ${c.ko}`));
  assert.equal(save().stage, 'done');
  const log = JSON.parse(localStorage.getItem('eh.gameLog.v1'));
  assert.equal(log[0].mission, 2);
  assert.equal(log[0].culprit, kase.culprit);
  button(panelEl(), '게임 홈으로').click();
  assert.equal(byClass('gm-root').length, 0);
  assert.match(text(root), /끝낸 미션/);
  assert.match(text(root), /🚂/);
});
