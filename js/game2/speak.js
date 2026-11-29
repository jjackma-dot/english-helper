// 말하기 확인: 휴대폰 음성 인식(말을 끝까지 듣지 않고 낱말을 바꿔 버림) 대신 녹음을 쓴다.
// 1) 목소리가 난 시간을 직접 재서 수준별 최소 시간(Basic 3초 ~ IM3 12초)을 넘겨야 하고
// 2) 이 기기에 Gemini 키가 있으면 녹음을 통째로 보내 핵심 낱말·내용(IM3은 이유까지)을 확인한다.
// 키가 없으면 시간만 보고 통과하고, 내용은 듣는 친구들이 자기 폰에서 핵심 낱말을 골라 확인한다(같은 자리에서 하니까).
// 녹음이 안 되는 기기는 글로 쓰기(핵심 낱말 포함)로 대신한다. 두 번 넘게 막히면 방장이 수락해 넘어갈 수 있다.

import { h, clear } from '../ui.js';
import { icon } from '../icons.js';
import { geminiEnabled } from '../store.js';
import { recordingSupported, startRecording } from '../services/recorder.js';
import { sfx } from '../game/sfx.js';
import { speakRule, voiceTimer } from './case.js';
import { countHeard, judgeSpeech } from './ai.js';

const MIN_WORDS = { basic: 2, im1: 4, im2: 6, im3: 10 };

const norm = (x) =>
  String(x)
    .toLowerCase()
    .replace(/[^a-z0-9: ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** 글로 쓴 문장에 핵심 낱말이 몇 개 있는지 (복수형·대소문자 무시) */
export function typedKeywords(text, keywords) {
  const t = ` ${norm(text)} `;
  return keywords.filter((k) => {
    const w = norm(k);
    return t.includes(` ${w} `) || t.includes(` ${w}s `) || t.includes(` ${w.replace(/s$/, '')} `);
  }).length;
}

/**
 * @param {{level: string, task: string, info: string, keywords: string[], need?: number, minSec?: number,
 *          onPass: (r: {mode: string, seconds?: number, transcript?: string}) => void, onHelp?: () => void}} o
 *   task: AI에게 알려 줄 과제 설명(영어), info: 말해야 할 내용(영어)
 */
export function speakCheck(o) {
  const rule = speakRule(o.level);
  const minSec = o.minSec ?? rule.minSec;
  const need = Math.min(o.need ?? rule.keywords, o.keywords.length);
  const useAi = geminiEnabled();
  let fails = 0;
  let rec = null;
  let passed = false;
  let abort = null;

  const status = h('div', { class: 'sp-status', 'aria-live': 'polite' });
  const meter = h('span', { class: 'sp-meterfill' });
  const timeEl = h('b', { class: 'sp-time' }, `0 / ${minSec}초`);
  const live = h('div', { class: 'sp-live', hidden: true }, h('div', { class: 'sp-meter' }, meter), timeEl);
  const mic = h(
    'button',
    { type: 'button', class: 'btn primary big sp-mic', onclick: () => (rec ? stop() : begin()) },
    icon('mic', { size: 22 }),
    h('span', null, '눌러서 말하기')
  );
  const help = h(
    'button',
    { type: 'button', class: 'btn ghost sp-help', hidden: true, onclick: () => o.onHelp?.() },
    '🙋 방장에게 통과 부탁하기'
  );
  const typeBox = typing();
  const rules = h(
    'p',
    { class: 'sp-rule' },
    `🎯 핵심 낱말 ${need}개 이상 · ⏱ ${minSec}초 이상 말하기`,
    useAi ? ' · 🤖 AI가 들어요' : ' · 👂 친구들이 들어요'
  );
  const el = h('div', { class: 'sp-box' }, rules, live, mic, status, typeBox.toggle, typeBox.el, help);
  if (!recordingSupported) {
    mic.hidden = true;
    typeBox.open();
  }

  function setStatus(kind, ...nodes) {
    status.className = `sp-status ${kind}`;
    clear(status).append(...nodes.filter(Boolean));
  }

  function failed(msg) {
    fails++;
    sfx.bad();
    setStatus('bad', h('p', null, msg));
    mic.disabled = false;
    if (fails >= 2 && o.onHelp) help.hidden = false;
  }

  function pass(r) {
    if (passed) return;
    passed = true;
    sfx.ok();
    mic.hidden = true;
    typeBox.close();
    help.hidden = true;
    o.onPass(r);
  }

  async function begin() {
    setStatus('', null);
    const timer = voiceTimer();
    let voiced = 0;
    mic.disabled = true;
    try {
      rec = await startRecording({
        maxSeconds: 40,
        onLevel: (peak, seconds) => {
          voiced = timer.push(peak, seconds);
          meter.style.width = `${Math.min(100, peak * 260).toFixed(0)}%`;
          timeEl.textContent = `${voiced.toFixed(1)} / ${minSec}초`;
          timeEl.classList.toggle('ok', voiced >= minSec);
        },
        onLimit: () => stop(),
      });
      rec.voiced = () => voiced;
    } catch (e) {
      rec = null;
      mic.disabled = false;
      setStatus('bad', h('p', null, `🎤 ${e.message}`), h('p', null, '아래 "글로 쓰기"로 해도 돼요.'));
      typeBox.open();
      return;
    }
    mic.disabled = false;
    mic.classList.add('recording');
    mic.lastChild.textContent = '다 말했어요';
    live.hidden = false;
    sfx.beep?.();
  }

  async function stop() {
    const r = rec;
    rec = null;
    if (!r) return;
    mic.classList.remove('recording');
    mic.lastChild.textContent = '다시 말하기';
    live.hidden = true;
    const voiced = r.voiced();
    let out;
    try {
      out = await r.stop();
    } catch (e) {
      return failed(e.message);
    }
    if (voiced < minSec)
      return failed(`조금 더 길게 말해요! 목소리가 ${voiced.toFixed(1)}초 들렸어요 (최소 ${minSec}초).`);
    if (!useAi) return pass({ mode: 'time', seconds: voiced });
    mic.disabled = true;
    setStatus('wait', h('p', null, '🤖 AI가 듣는 중…'));
    abort = new AbortController();
    try {
      const j = await judgeSpeech({
        blob: out.blob,
        level: o.level,
        task: o.task,
        info: o.info,
        keywords: o.keywords,
        signal: abort.signal,
      });
      const got = countHeard(j.heard, o.keywords);
      const okReason = !rule.reason || j.reason;
      const chips = h(
        'div',
        { class: 'sp-kws' },
        o.keywords.map((k) =>
          h('span', { class: `sp-kw${countHeard(j.heard, [k]) ? ' on' : ''}` }, countHeard(j.heard, [k]) ? `✓ ${k}` : k)
        )
      );
      const heardLine = j.transcript ? h('p', { class: 'sp-heard', lang: 'en' }, `“${j.transcript}”`) : null;
      if (j.english && j.onTopic && got >= need && okReason) {
        setStatus('ok', heardLine, chips, j.feedbackKo ? h('p', null, `🤖 ${j.feedbackKo}`) : null);
        mic.disabled = false;
        return pass({ mode: 'ai', seconds: voiced, transcript: j.transcript });
      }
      mic.disabled = false;
      const why = !j.english
        ? '영어로 말해 주세요!'
        : got < need
          ? `핵심 낱말을 ${need}개 넣어 말해요 (지금 ${got}개).`
          : !j.onTopic
            ? '증거 내용을 말해 주세요.'
            : '왜 그런지 이유도 말해요 (because, so …).';
      failed(why);
      status.append(
        heardLine ?? '',
        chips,
        j.better ? h('p', { class: 'sp-better', lang: 'en' }, `💡 ${j.better}`) : ''
      );
    } catch (e) {
      // AI가 안 되면(키·한도·인터넷) 말한 시간만 보고 통과
      mic.disabled = false;
      if (e?.name === 'AbortError') return;
      pass({ mode: 'time', seconds: voiced, note: e.message });
      setStatus('ok', h('p', null, `✅ 잘했어요! (AI 확인은 건너뜀: ${e.message})`));
    }
  }

  function typing() {
    const input = h('textarea', {
      class: 'sp-type',
      rows: 2,
      lang: 'en',
      placeholder: 'Type your report in English…',
      autocapitalize: 'sentences',
      spellcheck: 'false',
    });
    const btn = h(
      'button',
      {
        type: 'button',
        class: 'btn small',
        onclick: () => {
          const text = input.value.trim();
          const words = text.split(/\s+/).filter(Boolean).length;
          const got = typedKeywords(text, o.keywords);
          const minWords = MIN_WORDS[o.level] ?? 4;
          if (words < minWords) return failed(`조금 더 길게 써요 (${minWords}낱말 이상).`);
          if (got < need) return failed(`핵심 낱말을 ${need}개 넣어 써요 (지금 ${got}개).`);
          pass({ mode: 'typed', transcript: text });
          setStatus('ok', h('p', null, '✅ 좋아요! 이제 소리 내어 읽어 주세요.'));
        },
      },
      '확인'
    );
    const box = h('div', { class: 'sp-typebox', hidden: true }, input, btn);
    const toggle = h(
      'button',
      { type: 'button', class: 'gm-chip small sp-typetoggle', onclick: () => (box.hidden ? open() : close()) },
      '⌨️ 글로 쓰기'
    );
    function open() {
      box.hidden = false;
    }
    function close() {
      box.hidden = true;
      toggle.hidden = true;
    }
    return { el: box, toggle, open, close };
  }

  return {
    el,
    /** 방장이 수락하면 통과 */
    approve: () => pass({ mode: 'host' }),
    stop() {
      abort?.abort();
      rec?.cancel?.();
      rec = null;
    },
  };
}
