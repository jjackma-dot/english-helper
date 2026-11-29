// 미션 3 실시간 연결. Supabase Realtime(Phoenix 채널, JSON v1)을 직접 쓰는 작은 클라이언트.
// supabase-js를 통째로 넣지 않는다(오프라인 앱 크기). 쓰는 것: 방송(broadcast) · 접속 표시(presence) · 하트비트 · 다시 연결.
// 무료 한도를 지키려고: 보내기는 초당 상한(토큰 버킷)으로 고르게 하고, 한 판에 보낸 수가 상한을 넘으면 스스로 끊는다(비상 차단).
// 같은 모양의 '고리 연결'(loopTransport)은 한 기기 안에서 여러 폰처럼 시험할 때 쓴다.

/** 게임 전용 Supabase 프로젝트 (자산관리 프로젝트와 따로). publishable 키는 공개용이다 */
export const RT_CONFIG = {
  url: 'https://yqkdoykpvjghlkfmdlud.supabase.co',
  key: 'sb_publishable_cA-h-aUrBtwZ1oAD2v8pjg_iZdq01GN',
};

export const MAX_PAYLOAD = 200 * 1024; // 서버 상한(약 250KB)보다 넉넉히 작게

export function wsUrl(url, key) {
  return `${url.replace(/^http/, 'ws').replace(/\/$/, '')}/realtime/v1/websocket?apikey=${encodeURIComponent(key)}&vsn=1.0.0`;
}

/** presence 상태 → [{key, ...meta}] (한 키에 메타가 여럿이면 마지막 것) */
export function membersOf(state) {
  const out = [];
  for (const [key, v] of Object.entries(state || {})) {
    const metas = v?.metas || [];
    if (metas.length) out.push({ ...metas[metas.length - 1], key });
  }
  return out;
}

/** presence_diff 적용 (phx_ref로 지운다) */
export function applyDiff(state, { joins = {}, leaves = {} } = {}) {
  const next = {};
  for (const [k, v] of Object.entries(state || {})) next[k] = { metas: [...(v.metas || [])] };
  for (const [k, v] of Object.entries(leaves)) {
    if (!next[k]) continue;
    const gone = new Set((v.metas || []).map((m) => m.phx_ref));
    next[k].metas = next[k].metas.filter((m) => !gone.has(m.phx_ref));
    if (!next[k].metas.length) delete next[k];
  }
  for (const [k, v] of Object.entries(joins)) {
    next[k] ??= { metas: [] };
    const have = new Set(next[k].metas.map((m) => m.phx_ref));
    for (const m of v.metas || []) if (!have.has(m.phx_ref)) next[k].metas.push(m);
  }
  return next;
}

function emitter() {
  const map = { msg: new Set(), presence: new Set(), status: new Set() };
  return {
    on(kind, cb) {
      map[kind]?.add(cb);
      return () => map[kind]?.delete(cb);
    },
    emit(kind, ...args) {
      for (const cb of [...(map[kind] || [])]) {
        try {
          cb(...args);
        } catch (e) {
          console.error(e);
        }
      }
    },
  };
}

/**
 * Supabase Realtime 연결
 * @param {{url: string, key: string, topic: string, presenceKey: string, WS?: any, budget?: number, rate?: number,
 *          heartbeatMs?: number, timers?: any, doc?: any}} o
 * @returns {{send(event: string, payload: any): boolean, track(meta: object): void, on(kind: string, cb: Function): Function,
 *            close(): void, readonly status: string, readonly sent: number, reconnect(): void}}
 */
export function realtimeTransport({
  url,
  key,
  topic,
  presenceKey,
  WS = globalThis.WebSocket,
  budget = 20000,
  rate = 6,
  heartbeatMs = 25000,
  timers = globalThis,
  doc = globalThis.document,
}) {
  const ev = emitter();
  const fullTopic = `realtime:${topic}`;
  let ws = null;
  let ref = 0;
  let joinRef = null;
  let joined = false;
  let closed = false;
  let status = 'idle';
  let retry = 0;
  let retryTimer = null;
  let hbTimer = null;
  let hbPending = null;
  let presenceMeta = null;
  let presence = {};
  let sent = 0;
  const queue = [];
  let tokens = rate * 2;
  let lastFill = Date.now();
  let drainTimer = null;

  const setStatus = (s, info) => {
    if (status === s && !info) return;
    status = s;
    ev.emit('status', s, info);
  };
  const raw = (msg) => {
    if (!ws || ws.readyState !== 1) return false;
    try {
      ws.send(JSON.stringify(msg));
      return true;
    } catch {
      return false;
    }
  };
  const push = (event, payload, t = fullTopic) => {
    ref++;
    const msg = { topic: t, event, payload, ref: String(ref) };
    if (t === fullTopic && joinRef) msg.join_ref = joinRef;
    return { ok: raw(msg), ref: String(ref) };
  };

  function refill() {
    const now = Date.now();
    tokens = Math.min(rate * 2, tokens + ((now - lastFill) / 1000) * rate);
    lastFill = now;
  }
  function drain() {
    drainTimer = null;
    if (!joined) return;
    refill();
    while (queue.length && tokens >= 1) {
      const m = queue.shift();
      tokens -= 1;
      if (push('broadcast', { type: 'broadcast', event: m.event, payload: m.payload }).ok) sent++;
      if (sent > budget) {
        setStatus('budget');
        close();
        return;
      }
    }
    if (queue.length) drainTimer = timers.setTimeout(drain, Math.ceil(1000 / rate));
  }

  function heartbeat() {
    if (!ws || ws.readyState !== 1) return;
    if (hbPending) {
      // 앞 하트비트에 답이 없다 → 끊긴 것으로 보고 다시 연결
      hbPending = null;
      try {
        ws.close();
      } catch {
        /* 이미 닫힘 */
      }
      return;
    }
    hbPending = push('heartbeat', {}, 'phoenix').ref;
  }

  function onMessage(e) {
    let d;
    try {
      d = JSON.parse(typeof e.data === 'string' ? e.data : String(e.data));
    } catch {
      return;
    }
    if (d.topic === 'phoenix') {
      if (d.event === 'phx_reply' && d.ref === hbPending) hbPending = null;
      return;
    }
    if (d.topic !== fullTopic) return;
    switch (d.event) {
      case 'phx_reply':
        if (d.ref === joinRef) {
          if (d.payload?.status === 'ok') {
            joined = true;
            retry = 0;
            setStatus('open');
            if (presenceMeta) push('presence', { type: 'presence', event: 'track', payload: presenceMeta });
            drain();
          } else {
            setStatus('error', d.payload?.response?.reason || 'join failed');
          }
        }
        break;
      case 'broadcast':
        if (d.payload?.event) ev.emit('msg', d.payload.event, d.payload.payload);
        break;
      case 'presence_state':
        presence = d.payload || {};
        ev.emit('presence', membersOf(presence));
        break;
      case 'presence_diff':
        presence = applyDiff(presence, d.payload);
        ev.emit('presence', membersOf(presence));
        break;
      case 'phx_error':
      case 'phx_close':
        joined = false;
        try {
          ws?.close();
        } catch {
          /* 무시 */
        }
        break;
      default:
        break;
    }
  }

  function scheduleRetry() {
    if (closed || retryTimer) return;
    const wait = [500, 1000, 2000, 4000, 8000][Math.min(retry, 4)];
    retry++;
    retryTimer = timers.setTimeout(() => {
      retryTimer = null;
      connect();
    }, wait);
  }

  function connect() {
    if (closed) return;
    if (!WS) {
      setStatus('error', 'no WebSocket');
      return;
    }
    joined = false;
    joinRef = null;
    hbPending = null;
    setStatus('connecting');
    try {
      ws = new WS(wsUrl(url, key));
    } catch (e) {
      setStatus('error', e?.message || 'socket');
      scheduleRetry();
      return;
    }
    const me = ws;
    me.onopen = () => {
      if (me !== ws) return;
      ref++;
      joinRef = String(ref);
      raw({
        topic: fullTopic,
        event: 'phx_join',
        payload: {
          config: {
            broadcast: { ack: false, self: false },
            presence: { key: presenceKey, enabled: true },
            postgres_changes: [],
            private: false,
          },
        },
        ref: joinRef,
        join_ref: joinRef,
      });
    };
    me.onmessage = (e) => me === ws && onMessage(e);
    me.onerror = () => {
      /* onclose가 뒤따른다 */
    };
    me.onclose = () => {
      if (me !== ws) return;
      joined = false;
      ws = null;
      presence = {};
      ev.emit('presence', []);
      if (!closed) {
        setStatus('connecting');
        scheduleRetry();
      }
    };
  }

  const onVisible = () => {
    if (doc?.visibilityState === 'visible' && !closed && (!ws || ws.readyState > 1)) {
      if (retryTimer) timers.clearTimeout(retryTimer);
      retryTimer = null;
      retry = 0;
      connect();
    }
  };
  doc?.addEventListener?.('visibilitychange', onVisible);
  hbTimer = timers.setInterval(heartbeat, heartbeatMs);
  connect();

  function close() {
    closed = true;
    if (retryTimer) timers.clearTimeout(retryTimer);
    if (drainTimer) timers.clearTimeout(drainTimer);
    timers.clearInterval(hbTimer);
    doc?.removeEventListener?.('visibilitychange', onVisible);
    try {
      if (ws?.readyState === 1) raw({ topic: fullTopic, event: 'phx_leave', payload: {}, ref: String(++ref) });
      ws?.close();
    } catch {
      /* 무시 */
    }
    ws = null;
    if (status !== 'budget') setStatus('closed');
  }

  return {
    send(event, payload) {
      if (closed) return false;
      let size = 0;
      try {
        size = JSON.stringify(payload).length;
      } catch {
        return false;
      }
      if (size > MAX_PAYLOAD) {
        console.warn('너무 큰 메시지라 보내지 않아요', event, size);
        return false;
      }
      if (queue.length > 300) queue.shift();
      queue.push({ event, payload });
      if (!drainTimer) drain();
      return true;
    },
    track(meta) {
      presenceMeta = meta;
      if (joined) push('presence', { type: 'presence', event: 'track', payload: meta });
    },
    on: ev.on,
    close,
    reconnect() {
      try {
        ws?.close();
      } catch {
        /* 무시 */
      }
    },
    get status() {
      return status;
    },
    get sent() {
      return sent;
    },
  };
}

/* ---------- 고리 연결: 한 프로세스(기기) 안에서 여러 폰 흉내 ---------- */

export function loopHub() {
  const peers = new Set();
  let n = 0;
  const presence = () => [...peers].filter((p) => p.meta).map((p) => ({ ...p.meta, key: p.key }));
  const announce = () => {
    const list = presence();
    for (const p of peers) setTimeout(() => p.ev.emit('presence', list), 0);
  };
  return {
    join(peer) {
      peer.ref = ++n;
      peers.add(peer);
      announce();
    },
    leave(peer) {
      peers.delete(peer);
      announce();
    },
    deliver(from, event, payload) {
      const copy = JSON.parse(JSON.stringify(payload ?? null));
      for (const p of peers) if (p !== from && !p.paused) setTimeout(() => p.ev.emit('msg', event, copy), 0);
    },
    announce,
    peers,
  };
}

/** loopHub에 붙는 연결. paused=true면 받지 않는다(끊긴 폰 흉내) */
export function loopTransport(hub, presenceKey) {
  const ev = emitter();
  const peer = { key: presenceKey, ev, meta: null, paused: false };
  let closed = false;
  let sent = 0;
  setTimeout(() => {
    if (closed) return;
    hub.join(peer);
    ev.emit('status', 'open');
  }, 0);
  return {
    send(event, payload) {
      if (closed) return false;
      sent++;
      hub.deliver(peer, event, payload);
      return true;
    },
    track(meta) {
      peer.meta = meta;
      hub.announce();
    },
    on: ev.on,
    close() {
      closed = true;
      hub.leave(peer);
      ev.emit('status', 'closed');
    },
    reconnect() {
      ev.emit('status', 'open');
    },
    /** 시험용: 잠깐 끊기 */
    pause(v = true) {
      peer.paused = v;
      if (!v) ev.emit('status', 'open');
    },
    get status() {
      return closed ? 'closed' : 'open';
    },
    get sent() {
      return sent;
    },
  };
}
