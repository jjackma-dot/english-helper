// 단어를 탭하면 아래에서 올라오는 간단 사전 (OTT 대사·번역 결과에서 사용)

import { h, btn, clear, openSheet, toast, errorMessage } from '../ui.js';
import { geminiEnabled, addWord } from '../store.js';
import { lemmaCandidates, tokenizeEnglish, sentenceAt } from '../lib/lang.js';
import { freeDictionary, aiWordInContext } from '../services/dictionary.js';
import { wordMeanings } from '../services/translate.js';
import { speak, playAudio } from '../speech.js';

async function findInFreeDictionary(word, signal) {
  for (const cand of lemmaCandidates(word)) {
    const r = await freeDictionary(cand, { signal });
    if (r) return r;
  }
  return null;
}

/**
 * 영어 문장을 단어마다 누를 수 있게 만든다. 누르면 단어 시트가 열린다.
 * lang: 글 전체의 언어 ('en'이 아니면 — 한국어 글이나 한·영이 섞인 글(null) — 영어 단어 버튼에만 lang="en")
 * sentence: 긴 글이면 글 전체 대신 누른 단어가 든 문장만 문맥으로 쓴다
 */
export function tappableEnglish(text, { source = '', tag = 'span', cls = '', lang = 'en', sentence = false } = {}) {
  const all = String(text);
  const el = h(tag, { class: `tappable ${cls}`.trim(), lang });
  let at = 0;
  all.split('\n').forEach((line, i) => {
    if (i) el.append(h('br'));
    for (const tok of tokenizeEnglish(line)) {
      const start = at;
      at += tok.text.length;
      if (!tok.word) {
        el.append(tok.text);
        continue;
      }
      const end = at;
      el.append(
        h(
          'button',
          {
            type: 'button',
            class: 'w',
            lang: lang === 'en' ? null : 'en',
            onclick: () =>
              openWordSheet(tok.text, {
                context: sentence ? sentenceAt(all, start, end) : all.replace(/\n/g, ' '),
                source,
              }),
          },
          tok.text
        )
      );
    }
    at += 1; // 줄바꿈
  });
  return el;
}

/**
 * @param {string} word
 * @param {{context?: string, source?: string, onSpeak?: () => void, onClose?: () => void}} [opts] context: 단어가 나온 문장
 *   onSpeak: 발음을 읽기 직전 (음성 대화 중이면 대화를 잠시 멈춘다), onClose: 시트를 닫음
 */
export function openWordSheet(word, { context = '', source = '', onSpeak, onClose } = {}) {
  const ctrl = new AbortController();
  const body = h('div', { class: 'word-sheet' });
  openSheet({
    title: word,
    content: body,
    onClose: () => {
      ctrl.abort();
      onClose?.();
    },
  });

  let meaningForSave = '';
  let headword = word;

  const actions = h(
    'div',
    { class: 'row wrap' },
    btn(
      '발음',
      () => {
        onSpeak?.();
        speak(headword);
      },
      { ico: 'volume', cls: 'btn' }
    ),
    btn(
      '단어장 저장',
      () => {
        addWord({ text: headword, meaning: meaningForSave, type: 'word', source, context });
        toast(`'${headword}' 저장했습니다`);
      },
      { ico: 'star', cls: 'btn' }
    ),
    h(
      'a',
      {
        class: 'btn ghost',
        href: `#/dict?q=${encodeURIComponent(headword)}`,
        onclick: () => document.querySelector('dialog.sheet')?.close(),
      },
      '사전에서 자세히'
    )
  );
  const content = h(
    'div',
    { class: 'stack' },
    h('p', { class: 'muted loading' }, h('span', { class: 'spinner' }), '뜻을 찾는 중…')
  );
  body.append(content, actions);

  const render = (...nodes) => {
    clear(content);
    content.append(...nodes.filter(Boolean));
  };

  if (geminiEnabled() && context) {
    aiWordInContext(word, context, { signal: ctrl.signal })
      .then((r) => {
        headword = r.word || word;
        meaningForSave = r.meaning || '';
        render(
          h(
            'div',
            { class: 'headline' },
            h('strong', { class: 'big' }, headword),
            r.ipa ? h('span', { class: 'ipa' }, r.ipa) : null,
            r.partOfSpeech ? h('span', { class: 'tag' }, r.partOfSpeech) : null
          ),
          h('p', null, h('b', null, '뜻 '), r.meaning || ''),
          r.inContext ? h('p', { class: 'callout' }, h('b', null, '이 문장에서 '), r.inContext) : null,
          h(
            'blockquote',
            { class: 'quote' },
            h('div', { lang: 'en' }, context),
            r.sentenceKo ? h('div', { class: 'muted' }, r.sentenceKo) : null
          ),
          h('p', { class: 'muted small' }, 'Gemini 해설')
        );
      })
      .catch((e) => {
        if (e.name !== 'AbortError') fallback(errorMessage(e));
      });
  } else {
    fallback();
  }

  function fallback(notice) {
    Promise.allSettled([
      findInFreeDictionary(word, ctrl.signal),
      wordMeanings(word.toLowerCase(), 'en', 'ko', { signal: ctrl.signal }),
    ]).then(([dict, ko]) => {
      if (ctrl.signal.aborted) return;
      const d = dict.status === 'fulfilled' ? dict.value : null;
      const meanings = ko.status === 'fulfilled' ? ko.value : [];
      if (d) headword = d.word;
      meaningForSave = meanings.slice(0, 3).join(', ');
      const defs = d
        ? d.meanings.flatMap((m) => m.defs.slice(0, 2).map((x) => ({ pos: m.pos, def: x.def }))).slice(0, 4)
        : [];
      if (!d && !meanings.length) {
        render(
          h('p', { class: 'error-text' }, ko.status === 'rejected' ? errorMessage(ko.reason) : '뜻을 찾지 못했습니다.')
        );
        return;
      }
      render(
        notice ? h('p', { class: 'muted small' }, notice) : null,
        h(
          'div',
          { class: 'headline' },
          h('strong', { class: 'big' }, headword),
          d?.phonetic ? h('span', { class: 'ipa' }, d.phonetic) : null,
          d?.audios?.[0]
            ? btn(d.audios[0].accent || '원음', () => playAudio(d.audios[0].url, headword), {
                ico: 'volume',
                cls: 'chip',
              })
            : null
        ),
        meanings.length ? h('p', null, h('b', null, '뜻 '), meanings.join(', ')) : null,
        defs.length
          ? h(
              'ol',
              { class: 'defs' },
              defs.map((x) => h('li', null, h('span', { class: 'tag' }, x.pos), ' ', h('span', { lang: 'en' }, x.def)))
            )
          : null,
        context ? h('blockquote', { class: 'quote', lang: 'en' }, context) : null
      );
    });
  }
}
