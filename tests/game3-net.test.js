// 미션 3 연결 시험: Supabase Realtime(Phoenix) 흉내 서버로 작은 클라이언트(net.js)를,
// 고리 연결(loopTransport)로 방(room.js)의 방장·손님 동기화(행동 → 상태, 그림 자료, 끊겼다 다시 연결)를 시험한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyDiff, loopHub, loopTransport, membersOf, realtimeTransport, wsUrl } from '../js/game3/net.js';
import { createRoom } from '../js/game3/room.js';
import { initialState, makeReducer } from '../js/game3/rules.js';
import { buildPlan } from '../js/game3/plan.js';
import { encodeTeam } from '../js/game/logic.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(check, what, ms = 2000) {
  const t0 = Date.now();
  while (!check()) {
    if (Date.now() - t0 > ms) throw new Error(`기다렸지만 되지 않음: ${what}`);
    await wait(5);
  }
}

/* ---------- 흉내 서버 ---------- */

function fakeServer() {
  const topics = new Map(); // topic → Map(sock → {key, meta})
  let refs = 0;
  const all = new Set();
  const server = {
    sent: 0,
    sockets: all,
    handle(sock, m) {
      const out = (msg) => sock.recv(msg);
      if (m.topic === 'phoenix' && m.event === 'heartbeat') {
        if (!server.mute)
          out({ topic: 'phoenix', event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: m.ref });
        return;
      }
      const room = topics.get(m.topic) ?? new Map();
      topics.set(m.topic, room);
      if (m.event === 'phx_join') {
        room.set(sock, { key: m.payload.config.presence.key, meta: null });
        out({
          topic: m.topic,
          event: 'phx_reply',
          payload: { status: 'ok', response: { postgres_changes: [] } },
          ref: m.ref,
          join_ref: m.join_ref,
        });
        const state = {};
        for (const { key, meta } of room.values()) if (meta) (state[key] ??= { metas: [] }).metas.push(meta);
        out({ topic: m.topic, event: 'presence_state', payload: state });
      } else if (m.event === 'presence') {
        const rec = room.get(sock);
        if (!rec) return;
        const old = rec.meta;
        rec.meta = { ...m.payload.payload, phx_ref: `r${++refs}` };
        const diff = {
          joins: { [rec.key]: { metas: [rec.meta] } },
          leaves: old ? { [rec.key]: { metas: [old] } } : {},
        };
        for (const s of room.keys()) s.recv({ topic: m.topic, event: 'presence_diff', payload: diff });
      } else if (m.event === 'broadcast') {
        for (const s of room.keys()) {
          if (s === sock) continue;
          server.sent++;
          s.recv({ topic: m.topic, event: 'broadcast', payload: m.payload });
        }
      } else if (m.event === 'phx_leave') server.drop(sock);
    },
    drop(sock) {
      for (const [topic, room] of topics) {
        const rec = room.get(sock);
        if (!rec) continue;
        room.delete(sock);
        if (rec.meta)
          for (const s of room.keys())
            s.recv({
              topic,
              event: 'presence_diff',
              payload: { joins: {}, leaves: { [rec.key]: { metas: [rec.meta] } } },
            });
      }
    },
    /** 서버 쪽에서 연결 끊기 */
    kill(sock) {
      server.drop(sock);
      sock.readyState = 3;
      sock.onclose?.({});
    },
  };
  class FakeWS {
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      all.add(this);
      setTimeout(() => {
        if (this.readyState !== 0) return;
        this.readyState = 1;
        this.onopen?.();
      }, 1);
    }
    send(data) {
      if (this.readyState !== 1) throw new Error('not open');
      server.handle(this, JSON.parse(data));
    }
    recv(msg) {
      if (this.readyState === 1)
        setTimeout(() => this.readyState === 1 && this.onmessage?.({ data: JSON.stringify(msg) }), 0);
    }
    close() {
      if (this.readyState === 3) return;
      this.readyState = 3;
      server.drop(this);
      setTimeout(() => this.onclose?.({}), 0);
    }
  }
  return { server, FakeWS };
}

test('주소와 presence 계산', () => {
  assert.equal(
    wsUrl('https://abc.supabase.co/', 'sb_publishable_x'),
    'wss://abc.supabase.co/realtime/v1/websocket?apikey=sb_publishable_x&vsn=1.0.0'
  );
  let st = applyDiff({}, { joins: { a: { metas: [{ phx_ref: '1', n: 1 }] } } });
  st = applyDiff(st, { joins: { b: { metas: [{ phx_ref: '2' }] } } });
  st = applyDiff(st, { leaves: { a: { metas: [{ phx_ref: '1' }] } } });
  assert.deepEqual(
    membersOf(st).map((m) => m.key),
    ['b']
  );
});

test('Realtime 클라이언트: 입장 · 방송 · 접속 표시 · 다시 연결 · 비상 차단', async () => {
  const { server, FakeWS } = fakeServer();
  const mk = (key, extra = {}) =>
    realtimeTransport({
      url: 'https://x.supabase.co',
      key: 'k',
      topic: 'room1',
      presenceKey: key,
      WS: FakeWS,
      heartbeatMs: 40,
      rate: 50,
      ...extra,
    });
  const a = mk('A');
  const b = mk('B');
  const got = [];
  let membersB = [];
  b.on('msg', (event, payload) => got.push([event, payload]));
  b.on('presence', (list) => (membersB = list));
  await until(() => a.status === 'open' && b.status === 'open', '둘 다 연결');
  a.track({ dev: 'A', host: true });
  b.track({ dev: 'B' });
  await until(() => membersB.length === 2, '접속 표시 둘');
  a.send('hello', { n: 1 });
  await until(() => got.length === 1, '방송 받기');
  assert.deepEqual(got[0], ['hello', { n: 1 }]);
  // 하트비트가 몇 번 지나도 연결은 그대로
  await wait(150);
  assert.equal(a.status, 'open');
  // 서버가 B를 끊으면 다시 붙고, 다시 붙은 뒤에도 받는다
  const old = [...server.sockets].find((s) => s.readyState === 1 && s.url && b);
  server.kill([...server.sockets].filter((s) => s.readyState === 1).at(-1));
  await until(() => b.status === 'connecting' || a.status === 'connecting', '끊김 알아챔');
  await until(() => a.status === 'open' && b.status === 'open', '다시 연결', 4000);
  a.send('again', { n: 2 });
  await until(() => got.some(([e]) => e === 'again'), '다시 붙은 뒤 받기', 3000);
  assert.ok(old);
  // 비상 차단: 상한을 넘기면 스스로 끊는다
  const c = mk('C', { budget: 3 });
  await until(() => c.status === 'open', 'C 연결');
  for (let i = 0; i < 6; i++) c.send('spam', { i });
  await until(() => c.status === 'budget', '비상 차단');
  assert.ok(c.sent <= 4);
  // 너무 큰 메시지는 보내지 않는다
  assert.equal(a.send('big', { x: 'y'.repeat(300 * 1024) }), false);
  a.close();
  b.close();
});

test('방: 손님의 행동이 방장 규칙을 거쳐 모두의 상태가 된다 · 그림 자료 · 다시 붙기', async () => {
  const code = encodeTeam({
    seed: 42,
    players: [
      { avatar: 'rabbit', level: 'im1' },
      { avatar: 'fox', level: 'im2' },
      { avatar: 'panda', level: 'basic' },
    ],
    mission: 3,
  });
  const plan = buildPlan(code);
  const hub = loopHub();
  const states = { H: null, G1: null, G2: null };
  const blobs = { H: [], G1: [], G2: [] };
  const saved = [];
  const host = createRoom({
    transport: loopTransport(hub, 'H'),
    dev: 'H',
    host: true,
    state: initialState({ code, hostDev: 'H' }),
    reduce: makeReducer(plan),
    onState: (s) => (states.H = s),
    onBlob: (id) => blobs.H.push(id),
    persist: (s) => saved.push(s.v),
    minGap: 20,
    tickMs: 30,
  });
  const t1 = loopTransport(hub, 'G1');
  const g1 = createRoom({
    transport: t1,
    dev: 'G1',
    host: false,
    onState: (s) => (states.G1 = s),
    onBlob: (id) => blobs.G1.push(id),
  });
  const g2 = createRoom({
    transport: loopTransport(hub, 'G2'),
    dev: 'G2',
    host: false,
    onState: (s) => (states.G2 = s),
  });
  await until(() => states.G1 && states.G2, '손님이 처음 상태 받기');
  g1.act({ a: 'seat', local: [1] });
  g2.act({ a: 'seat', local: [2] });
  host.act({ a: 'seat', local: [0] });
  await until(() => Object.keys(states.G2?.seats || {}).length === 3, '자리 셋');
  assert.deepEqual(states.H.seats, { 0: 'H', 1: 'G1', 2: 'G2' });
  // 손님은 시작할 수 없고, 방장은 된다
  g1.act({ a: 'begin' });
  await wait(60);
  assert.equal(states.H.stage, 'lobby');
  host.act({ a: 'begin' });
  await until(() => states.G1?.stage === 'talk', '모두 프롤로그로');
  assert.ok(states.G1.v >= 4);
  // 그림 자료: 손님이 올리면 방장과 다른 손님도 갖는다
  g1.putBlob('d1', 'AAAA');
  await until(() => host.blob('d1') === 'AAAA' && g2.blob('d1') === 'AAAA', '그림 전달');
  // 끊긴 손님: 그동안의 그림을 못 받았다가 need로 다시 받는다
  t1.pause(true);
  g2.putBlob('d2', 'BBBB');
  host.act({ a: 'talk.next', id: 'prologue', line: 0 });
  await wait(80);
  assert.equal(g1.blob('d2'), undefined);
  t1.pause(false);
  await until(() => states.G1.talk?.line === 1, '다시 붙으면 최신 상태');
  g1.need(['d2']);
  await until(() => g1.blob('d2') === 'BBBB', '빠진 그림 다시 받기');
  // 시계: 손님의 방장 시계는 방장과 거의 같다
  assert.ok(Math.abs(g1.hostNow() - host.hostNow()) < 200);
  await until(() => saved.length > 0, '방장은 상태를 저장한다');
  host.close();
  g1.close();
  g2.close();
});

test('방: 연결 없이 혼자(한 기기 모드)', async () => {
  const code = encodeTeam({ seed: 3, players: [{ avatar: 'rabbit', level: 'im1' }], mission: 3 });
  const plan = buildPlan(code);
  let st = null;
  const room = createRoom({
    transport: null,
    dev: 'solo',
    host: true,
    state: initialState({ code, hostDev: 'solo' }),
    reduce: makeReducer(plan),
    onState: (s) => (st = s),
    tickMs: 20,
  });
  room.act({ a: 'seat', local: [0] });
  room.act({ a: 'begin' });
  assert.equal(st.stage, 'talk');
  assert.equal(room.status(), 'solo');
  room.close();
});
