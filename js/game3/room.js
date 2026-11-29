// 방(room): 방장 폰이 게임 상태의 주인이다. 다른 폰은 '행동(act)'을 보내고, 방장은 규칙(reduce)으로 상태를 고쳐 모두에게 보낸다.
// · 상태(state)는 작다(진행 단계·점수·자리). 문제 내용은 팀 코드로 모든 폰이 똑같이 계산하므로 보내지 않는다.
// · 그림 같은 큰 자료(blob)는 상태에 넣지 않고 따로 한 번만 보낸다. 늦게 들어온 폰은 'need'로 다시 받는다.
// · 방장 상태 방송은 최소 간격(minGap)으로 묶는다(무료 한도: 초당 메시지 수).
// · 연결이 없으면(transport=null) 방장 혼자 이 기기 안에서 진행한다(한 기기 모드).

/**
 * @param {{transport: any, dev: string, host: boolean, state?: object, reduce?: Function, meta?: object,
 *          onState?: Function, onFx?: Function, onPeers?: Function, onStatus?: Function, onBlob?: Function,
 *          persist?: Function, persistBlobs?: Function, blobs?: object, now?: Function, timers?: any,
 *          minGap?: number, tickMs?: number, beaconMs?: number}} o
 */
export function createRoom({
  transport = null,
  dev,
  host,
  state = null,
  reduce = null,
  meta = {},
  onState = () => {},
  onFx = () => {},
  onPeers = () => {},
  onStatus = () => {},
  onBlob = () => {},
  persist = () => {},
  persistBlobs = () => {},
  blobs = {},
  now = () => Date.now(),
  timers = globalThis,
  minGap = 200,
  tickMs = 250,
  beaconMs = 10000,
}) {
  let cur = state;
  let offset = 0; // 손님: 방장 시계 - 내 시계
  let lastB = 0;
  let bTimer = null;
  let pTimer = null;
  let pbTimer = null;
  let closed = false;
  const store = { ...blobs };
  const asked = new Map();
  const offs = [];
  let peers = [];
  let status = transport ? 'connecting' : 'solo';

  const hostNow = () => (host ? now() : now() + offset);

  /* ---------- 방장 ---------- */

  function sendState() {
    bTimer = null;
    if (!transport || !cur || closed) return;
    lastB = now();
    transport.send('state', { s: cur, t: now() });
  }
  function scheduleState(force = false) {
    if (!transport || closed) return;
    if (force) {
      if (bTimer) timers.clearTimeout(bTimer);
      bTimer = timers.setTimeout(sendState, 0);
      return;
    }
    if (bTimer) return;
    bTimer = timers.setTimeout(sendState, Math.max(0, minGap - (now() - lastB)));
  }
  function persistSoon() {
    if (pTimer) return;
    pTimer = timers.setTimeout(() => {
      pTimer = null;
      persist(cur);
    }, 300);
  }
  function apply(a) {
    if (!host || !reduce || !cur || closed) return;
    let next = null;
    try {
      next = reduce(cur, a, now());
    } catch (e) {
      console.error('규칙 오류', a?.a, e);
      return;
    }
    if (!next || next === cur) return;
    next.v = (cur.v || 0) + 1;
    cur = next;
    persistSoon();
    scheduleState();
    onState(cur);
  }

  /* ---------- 공통: 받기 ---------- */

  function onMsg(event, p) {
    if (closed) return;
    if (event === 'fx') return onFx(p?.name, p?.data, p?.dev);
    if (event === 'blob') {
      if (!p?.id || typeof p.data !== 'string') return;
      const fresh = !(p.id in store);
      store[p.id] = p.data;
      if (host) savePb();
      if (fresh) onBlob(p.id);
      return;
    }
    if (host) {
      if (event === 'act' && p && typeof p.a === 'string') apply(p);
      else if (event === 'hello') scheduleState(true);
      else if (event === 'need' && Array.isArray(p?.ids))
        for (const id of p.ids.slice(0, 40)) if (id in store) transport?.send('blob', { id, data: store[id] });
      return;
    }
    if (event === 'state' && p?.s) {
      if (!cur || p.s.code !== cur.code || (p.s.v || 0) >= (cur.v || 0)) {
        // 시계 차이는 최근 몇 번 중 가장 작은 지연값(가장 이른 도착)을 쓴다
        offs.push(p.t - now());
        if (offs.length > 6) offs.shift();
        offset = Math.max(...offs);
        cur = p.s;
        onState(cur);
      }
    } else if (event === 'v' && typeof p?.v === 'number') {
      if (!cur || p.v > (cur.v || 0)) transport?.send('hello', { dev });
    }
  }

  function savePb() {
    if (pbTimer) return;
    pbTimer = timers.setTimeout(() => {
      pbTimer = null;
      persistBlobs(store);
    }, 500);
  }

  const offs_ = [];
  if (transport) {
    offs_.push(transport.on('msg', onMsg));
    offs_.push(
      transport.on('presence', (list) => {
        peers = list;
        onPeers(list);
      })
    );
    offs_.push(
      transport.on('status', (s, info) => {
        status = s;
        if (s === 'open') {
          transport.track({ ...meta, dev, host });
          if (host) scheduleState(true);
          else transport.send('hello', { dev });
        }
        onStatus(s, info);
      })
    );
  }

  let tickTimer = null;
  let beaconTimer = null;
  if (host) {
    tickTimer = timers.setInterval(() => apply({ a: 'tick', dev }), tickMs);
    if (transport) beaconTimer = timers.setInterval(() => cur && transport.send('v', { v: cur.v || 0 }), beaconMs);
  }

  return {
    /** 행동: 방장이면 바로 규칙을 돌리고, 손님이면 방장에게 보낸다 */
    act(a) {
      if (closed) return;
      const msg = { ...a, dev };
      if (host) apply(msg);
      else transport?.send('act', msg);
    },
    /** 잠깐 효과(소리·손짓): 모두에게 보내고 나에게도 */
    fx(name, data) {
      if (closed) return;
      transport?.send('fx', { name, data, dev });
      onFx(name, data, dev);
    },
    putBlob(id, data) {
      store[id] = data;
      if (host) savePb();
      transport?.send('blob', { id, data });
      onBlob(id);
    },
    blob: (id) => store[id],
    /** 없는 그림을 방장에게 다시 달라고 한다 (같은 것은 3초에 한 번) */
    need(ids) {
      if (!transport || host) return;
      const t = now();
      const want = ids.filter((id) => !(id in store) && t - (asked.get(id) || 0) > 3000);
      if (!want.length) return;
      for (const id of want) asked.set(id, t);
      transport.send('need', { ids: want });
    },
    setMeta(m) {
      Object.assign(meta, m);
      if (transport && status === 'open') transport.track({ ...meta, dev, host });
    },
    state: () => cur,
    /** 방장 시계로 지금 (타이머 표시용) */
    hostNow,
    peers: () => peers,
    status: () => status,
    get sent() {
      return transport?.sent ?? 0;
    },
    close() {
      if (closed) return;
      if (host && pTimer) {
        timers.clearTimeout(pTimer);
        persist(cur);
      }
      if (host && pbTimer) {
        timers.clearTimeout(pbTimer);
        persistBlobs(store);
      }
      closed = true;
      if (bTimer) timers.clearTimeout(bTimer);
      timers.clearInterval(tickTimer);
      timers.clearInterval(beaconTimer);
      for (const off of offs_) off();
      transport?.close();
    },
  };
}
