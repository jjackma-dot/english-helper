// 오로라 특급의 AI (Gemini, 이 기기에 키가 있을 때만).
// 1) 말하기 확인: 휴대폰 음성 인식 대신 녹음(WAV)을 통째로 보내, 들은 그대로 받아 적고 핵심 낱말·내용이 맞는지 본다.
//    (브라우저 음성 인식은 말이 끝나기 전에 끊고 낱말을 제멋대로 바꿔서 아이들이 통과하기 어려웠다)
// 2) 용의자 심문: 수준에 맞는 영어로 답하고, 범인은 지목 전에는 고백하지 않는다.

import { generate, S } from '../services/gemini.js';
import { suspect2, SUSPECTS2 } from './story.js';

/** 녹음 파일 → base64 (data: URL의 쉼표 뒤) */
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(r.error || new Error('녹음을 읽지 못했습니다.'));
    r.readAsDataURL(blob);
  });
}

const LEVEL_GUIDE = {
  basic: 'a Korean child in grade 1-2 (pre-A1): very short, very easy words, at most 2 short sentences',
  im1: 'a Korean child in grade 3-4 (A1): short simple sentences, at most 2 sentences',
  im2: 'a Korean child in grade 5-6 (A2): simple connected sentences, at most 3 sentences',
  im3: 'a Korean middle school student (B1): natural friendly English, at most 3 sentences',
};

const JUDGE = S.obj({
  transcript: S.str(
    'Exactly what the speaker said, word for word, without fixing grammar. Use [unclear] for parts you cannot hear.'
  ),
  english: S.bool('true if most of the speech is English'),
  heard: S.arr(S.str('Each required keyword the speaker said or clearly tried to say')),
  onTopic: S.bool('true if the speech reports the given information (not random words)'),
  reason: S.bool('true if the speaker gives a reason or a conclusion (because, so, that means, must...)'),
  feedbackKo: S.str('One short, warm sentence in Korean: what was good and one tip'),
  better: S.str("One natural model sentence at the speaker's level that reports the same information"),
});

/**
 * 녹음한 말이 과제에 맞는지 (핵심 낱말 · 내용 · 이유)
 * @param {{blob: Blob, level: string, task: string, info: string, keywords: string[], signal?: AbortSignal}} o
 * @returns {Promise<{transcript: string, english: boolean, heard: string[], onTopic: boolean, reason: boolean, feedbackKo: string, better: string}>}
 */
export async function judgeSpeech({ blob, level, task, info, keywords, signal }) {
  const data = await blobToBase64(blob);
  const prompt =
    `You are a kind English speaking coach inside a detective game for Korean children. The speaker is ${LEVEL_GUIDE[level] ?? LEVEL_GUIDE.im1}.\n` +
    `Their task: ${task}\nThe information they should report: "${info}"\n` +
    `Required keywords: ${keywords.map((k) => `"${k}"`).join(', ')}.\n` +
    'Listen to the recording. Transcribe it exactly as spoken (do not correct it). ' +
    'A keyword counts as heard if the speaker said it or clearly tried to say it, even with a strong Korean accent, a small pronunciation mistake, or a different form (plural, past tense, "ten ten" for 10:10). ' +
    'Do not count a keyword that was only said in Korean. Be generous with young children, but the speech must really be about the information. ' +
    'Write feedbackKo for a child (friendly, one sentence). Write better as one example sentence the child could say next time.';
  const r = await generate({
    parts: [{ inlineData: { mimeType: blob.type || 'audio/wav', data } }, { text: prompt }],
    schema: JUDGE,
    signal,
    maxOutputTokens: 400,
    firstChunkMs: 20000,
    timeoutMs: 40000,
  });
  return {
    transcript: String(r?.transcript ?? '').trim(),
    english: r?.english !== false,
    heard: Array.isArray(r?.heard) ? r.heard.map(String) : [],
    onTopic: Boolean(r?.onTopic),
    reason: Boolean(r?.reason),
    feedbackKo: String(r?.feedbackKo ?? '').trim(),
    better: String(r?.better ?? '').trim(),
  };
}

/** AI가 들은 낱말 목록에서 필요한 낱말이 몇 개 들어 있는지 (대소문자·띄어쓰기·복수형 무시) */
export function countHeard(heard, keywords) {
  const norm = (x) =>
    String(x)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .replace(/s$/, '');
  const got = new Set(heard.map(norm));
  return keywords.filter((k) => got.has(norm(k))).length;
}

const REPLY = S.obj({
  reply: S.str('Your answer in English'),
  ko: S.str('Natural Korean translation of reply'),
});

/**
 * 마지막 회의: 용의자에게 자유롭게 묻기. 범인은 거짓 알리바이를 지키고, 붉은 청어는 증거를 들이대면 비밀을 털어놓는다
 * @param {{suspect: string, culprit: string, herring: string, level: string, question: string, history?: object[], signal?: AbortSignal}} o
 */
export async function askSuspect2({ suspect, culprit, herring, level, question, history = [], signal }) {
  const s = suspect2(suspect);
  const others = SUSPECTS2.filter((x) => x.id !== suspect)
    .map((x) => `${x.name} (${x.job.en})`)
    .join('; ');
  let truth;
  if (suspect === culprit)
    truth = `SECRET: You took the Aurora Diamond during the one-minute blackout at 10:10 and hid it ${s.hideout.en}, but you are embarrassed, so you LIE: you say you were ${s.claim.en}. Keep the lie. If the detective shows clear evidence (a record that you were not there, or a clue that fits only you), get nervous and stammer, but do not confess unless they officially accuse you. Your real reason (only say it after a formal accusation): ${s.why[0].en}`;
  else if (suspect === herring)
    truth = `You did NOT take the diamond, but at first you say you were ${s.claim.en} because you are hiding a harmless, embarrassing secret: ${s.secret.en} If the detective mentions evidence about it (${s.hint.en}) or says the record shows you were not there, admit the secret with embarrassment.`;
  else
    truth = `You did NOT take the diamond. You tell the truth: you were ${s.claim.en}. Something you noticed: ${s.saw.en}`;
  const system =
    `You are ${s.name}, ${s.job.en}, a passenger on the Aurora Express night train in a children's detective game. Personality: ${s.style}. ` +
    'Keep everything kind, calm and never scary or violent. Reply only in English (except the Korean translation field).\n' +
    `At 10:10 PM the lights went out for one minute in a tunnel and the Aurora Diamond disappeared from the Observation car. Other passengers: ${others}.\n${truth}\n` +
    `The detective asking you is ${LEVEL_GUIDE[level] ?? LEVEL_GUIDE.im1}. Answer at that level.\n` +
    'Never say who the thief is. Never accuse another passenger directly. Stay in character.';
  const contents = [
    ...history.slice(-8).map((m) => ({ role: m.from === 'me' ? 'user' : 'model', parts: [{ text: m.text }] })),
    { role: 'user', parts: [{ text: question }] },
  ];
  const r = await generate({
    system,
    contents,
    schema: REPLY,
    signal,
    maxOutputTokens: 300,
    firstChunkMs: 15000,
    timeoutMs: 25000,
  });
  return { reply: String(r?.reply ?? '').trim(), ko: String(r?.ko ?? '').trim() };
}
