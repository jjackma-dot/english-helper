// 미션 3(책 속으로) 화면 시험 (가짜 브라우저): 처음 화면의 새 카드 → 팀 만들기(9글자 코드) → 한 기기 모드 → 대기실 →
// 프롤로그 → 봇이 끝까지 진행하는 동안 모든 단계 화면이 오류 없이 그려지는지, 몇몇 단추는 직접 눌러 본다.
// 그리고 폰 두 대(방장 + 손님)를 흉내 서버로 이어, 손님 화면이 방장 진행을 따라가고 손님의 행동이 방장에게 가는지.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installEnv, mount, button, descendants, text } from './platform-env.js';
import { botActs } from './game3-bot.js';

const env = installEnv({ userAgent: 'Mozilla/5.0 (Linux; Android 16) Chrome/140 Mobile', settings: {} });
const baseMatch = globalThis.matchMedia;
globalThis.matchMedia = (q) =>
  /reduced-motion/.test(q) ? { matches: true, addEventListener() {}, removeEventListener() {} } : baseMatch(q);
globalThis.performance ??= { now: () => Date.now() };
let skew = 0;
globalThis.__EH_CLOCK__ = () => Date.now() + skew;

const view = await import('../js/views/game.js');
const { encodeTeam, decodeTeam } = await import('../js/game/logic.js');
const { buildPlan } = await import('../js/game3/plan.js');
const { newSave3, openGame3 } = await import('../js/game3/play.js');
const { TITLE3 } = await import('../js/game3/story.js');

const root = mount(view, env.body);
test.afterEach(() => view.hide());

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(check, what, ms = 6000) {
  const t0 = Date.now();
  while (!check()) {
    if (Date.now() - t0 > ms) throw new Error(`기다렸지만 되지 않음: ${what}`);
    await wait(10);
  }
}
const all = (el = env.body) => descendants(el);
const byClass = (cls, el) => all(el).filter((e) => e.classList.contains(cls));
const findBtn = (label, el = env.body) => all(el).find((e) => e.tagName === 'BUTTON' && text(e).includes(label));
/** 열려 있는 게임 화면 (뒤에 깔린 팀 코드 화면의 단추를 누르지 않게) */
const gameRoot = () => byClass('bk-root').at(-1) ?? env.body;

/** 봇으로 끝까지: 한 번에 행동 몇 개 → 화면이 그려질 때까지 기다림 → 필요하면 시계를 앞으로 */
async function botPlay(ctl, plan, { clickSome = false, steps = 4000 } = {}) {
  const seen = new Set();
  for (let i = 0; i < steps; i++) {
    const s = ctl.room.state();
    if (s.stage === 'end') break;
    seen.add(
      s.stage + (s.ch ? `:${s.ch.kind}` : '') + (s.ev ? `:${s.ev.kind}` : '') + (s.fin ? `:${s.fin.phase}` : '')
    );
    if (clickSome && (await clickOne(s))) {
      await wait(5);
      continue;
    }
    const acts = botActs(s, plan, { now: ctl.room.hostNow() });
    if (acts?.length) for (const a of acts) ctl.room.act(a);
    else skew += 900; // 시간이 흘러야 하는 단계
    await wait(acts?.length ? 3 : 30);
  }
  return seen;
}

const clicked = new Set();
/** 단계마다 한 번씩은 진짜 단추를 눌러 본다 */
async function clickOne(s) {
  const key = `${s.stage}:${s.ch?.kind ?? ''}:${s.ch?.phase ?? s.ch?.sub?.phase ?? ''}:${s.fin?.phase ?? ''}`;
  if (clicked.has(key)) return false;
  clicked.add(key);
  const g = gameRoot();
  const btnIn = (label) => findBtn(label, g);
  if (s.stage === 'talk') return click(btnIn('다음') ?? btnIn('좋아요'));
  if (s.stage === 'portal' && s.portal.phase === 'look')
    return click(
      all(g).find((e) => e.classList.contains('bk-bookbtn') && e.attributes['data-b'] === String(s.portal.k))
    );
  if (s.stage === 'cast') return click(all(g).find((e) => e.tagName === 'BUTTON' && /준비 완료!$/.test(text(e))));
  if (s.stage === 'chapter' && s.ch.kind === 'island' && s.ch.phase === 'brief') return click(btnIn('출발'));
  if (s.stage === 'chapter' && s.ch.kind === 'island' && s.ch.phase === 'run' && s.ch.r < 2)
    return click(all(g).find((e) => e.classList.contains('bk-push') || e.classList.contains('bk-switch')));
  if (s.stage === 'chapter' && s.ch.kind === 'jack' && s.ch.phase === 'ready') return click(btnIn('시작'));
  if (s.stage === 'chapter' && s.ch.kind === 'jack' && s.ch.phase === 'run') return click(btnIn('맞혔어요'));
  if (s.stage === 'chapter' && s.ch.kind === 'world' && s.ch.phase === 'ready') return click(btnIn('출발'));
  if (s.stage === 'hub' && s.hub.phase === 'roll') return click(btnIn('주사위'));
  if (s.stage === 'finale' && s.fin.phase === 'fill') return click(all(g).find((e) => e.classList.contains('bk-gem')));
  return false;
}
function click(el) {
  if (!el || el.disabled) return false;
  el.click();
  return true;
}

test('처음 화면: 책 속으로 카드가 맨 위, 새 팀 → 9글자 코드 → 한 기기로 끝까지', async () => {
  view.show(new URLSearchParams());
  assert.ok(text(root).includes(TITLE3.ko));
  const cards = byClass('gm-hero');
  assert.ok(text(cards[0]).includes(TITLE3.ko), '미션 3이 첫 카드');
  findBtn('새 팀 만들기').click();
  // 두 명: 토끼(Basic) · 판다(IM3)
  const avatars = byClass('gm-avatar');
  avatars[4].click();
  avatars[5].click();
  const segs = byClass('gm-player');
  assert.equal(segs.length, 2);
  all(segs[0])
    .find((e) => e.tagName === 'BUTTON' && text(e) === 'Basic')
    .click();
  all(segs[1])
    .find((e) => e.tagName === 'BUTTON' && text(e) === 'IM3')
    .click();
  findBtn('팀 만들기').click();
  const code = text(byClass('gm-code')[0]).replace(/-/g, '');
  assert.equal(code.length, 9);
  assert.equal(decodeTeam(code).mission, 3);
  findBtn('한 기기').click();
  findBtn('미션 시작').click();
  await until(() => byClass('bk-lobby').length, '대기실');
  const ctl = view.state().ctl;
  assert.ok(ctl?.room, '게임 화면이 열림');
  assert.equal(view.state().save3.mode, 'solo');
  findBtn('책 속으로', gameRoot()).click();
  await until(() => byClass('bk-talk').length, '프롤로그');
  const plan = buildPlan(code);
  const seen = await botPlay(ctl, plan, { clickSome: true });
  await until(() => byClass('bk-cert').length, '수료증', 20000);
  for (const k of [
    'chapter:alice',
    'chapter:island',
    'chapter:jack',
    'chapter:world',
    'chapter:pinocchio',
    'finale:fill',
    'finale:write',
  ])
    assert.ok(
      [...seen].some((x) => x.startsWith(k)),
      k
    );
  assert.ok(text(byClass('bk-cert')[0]).includes('THE END'));
  assert.ok(clicked.size > 6, '여러 단추를 직접 눌러 봄');
  // 끝낸 기록
  findBtn('처음으로', gameRoot()).click();
  await until(() => text(root).includes('별'), '기록 카드');
});

/* ---------- 폰 두 대: 흉내 Realtime 서버 ---------- */

function fakeRealtime() {
  const rooms = new Map();
  let refs = 0;
  class FakeWS {
    constructor() {
      this.readyState = 0;
      setTimeout(() => {
        this.readyState = 1;
        this.onopen?.();
      }, 1);
    }
    send(raw) {
      const m = JSON.parse(raw);
      const out = (sock, msg) =>
        setTimeout(() => sock.readyState === 1 && sock.onmessage?.({ data: JSON.stringify(msg) }), 0);
      if (m.topic === 'phoenix')
        return out(this, { topic: 'phoenix', event: 'phx_reply', payload: { status: 'ok' }, ref: m.ref });
      const room = rooms.get(m.topic) ?? new Map();
      rooms.set(m.topic, room);
      if (m.event === 'phx_join') {
        room.set(this, { key: m.payload.config.presence.key, meta: null });
        out(this, { topic: m.topic, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: m.ref });
        const st = {};
        for (const r of room.values()) if (r.meta) st[r.key] = { metas: [r.meta] };
        out(this, { topic: m.topic, event: 'presence_state', payload: st });
      } else if (m.event === 'presence') {
        const r = room.get(this);
        r.meta = { ...m.payload.payload, phx_ref: `p${++refs}` };
        for (const s of room.keys())
          out(s, {
            topic: m.topic,
            event: 'presence_diff',
            payload: { joins: { [r.key]: { metas: [r.meta] } }, leaves: {} },
          });
      } else if (m.event === 'broadcast')
        for (const s of room.keys()) if (s !== this) out(s, { topic: m.topic, event: 'broadcast', payload: m.payload });
    }
    close() {
      this.readyState = 3;
      for (const room of rooms.values()) room.delete(this);
      setTimeout(() => this.onclose?.({}), 0);
    }
  }
  return FakeWS;
}

test('폰 두 대: 손님 화면이 방장 진행을 따라가고, 손님의 행동이 방장에게 간다', async () => {
  globalThis.WebSocket = fakeRealtime();
  globalThis.__EH_RT__ = { url: 'https://fake.supabase.co', key: 'k' };
  const code = encodeTeam({
    seed: 77,
    players: [
      { avatar: 'rabbit', level: 'im1' },
      { avatar: 'fox', level: 'im2' },
    ],
    mission: 3,
  });
  const plan = buildPlan(code);
  const hostBox = document.createElement('div');
  const guestBox = document.createElement('div');
  env.body.append(hostBox, guestBox);
  const H = openGame3(hostBox, newSave3(code, { host: true, local: [0], mode: 'online', dev: 'devH' }), {});
  const G = openGame3(guestBox, newSave3(code, { host: false, local: [1], mode: 'online', dev: 'devG' }), {});
  try {
    await until(() => G.room.state()?.seats?.[1] === 'devG' && H.room.state()?.seats?.[0] === 'devH', '자리 둘');
    await until(() => text(guestBox).includes('방장이 시작하기를 기다려요'), '손님 대기실');
    await until(() => findBtn('책 속으로', hostBox) && !findBtn('책 속으로', hostBox).disabled, '방장 시작 단추');
    findBtn('책 속으로', hostBox).click();
    await until(() => byClass('bk-talk', guestBox).length, '손님도 프롤로그');
    // 손님이 '다음'을 누르면 방장 상태가 넘어간다
    findBtn('다음', guestBox).click();
    await until(() => H.room.state().talk?.line === 1, '손님의 다음 → 방장');
    // 나머지는 봇이 방장 쪽에서 진행, 손님 화면이 끝까지 따라온다
    await botPlay(H, plan);
    await until(() => byClass('bk-cert', guestBox).length, '손님 수료증', 20000);
    assert.equal(G.room.state().stage, 'end');
  } finally {
    H.close();
    G.close();
    delete globalThis.__EH_RT__;
  }
});
