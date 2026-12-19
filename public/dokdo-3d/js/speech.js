// Korean voice support for Dokdo 3D Adventure (v2):
//  - speakKorean(): clear Korean pronunciation through the younggo-voice-api studio TTS
//    (edge-tts mp3, 0-cost), with an automatic Web SpeechSynthesis (ko-KR) fallback.
//  - createRecognizer() / matchSpoken(): Web Speech API recognition (ko-KR) for the
//    speaking mission; callers handle missing support / permission errors gracefully.

export const TTS_ENDPOINT = "https://younggo-voice-api.vercel.app/api/tts";

// QA / debug hook (read by the Playwright QA script).
const voiceDebug = { count: 0, lastText: "", lastMethod: "", lastStatus: "", lastError: "" };
if (typeof window !== "undefined") window.__dokdoVoice = voiceDebug;

const audioCache = new Map(); // text -> Promise<blob url>
let currentAudio = null;
let speakSeq = 0;

/** Build the studio-voice URL for a Korean text. */
export function ttsUrl(text, { voice = "ko-KR-SunHiNeural", rate = "-8%" } = {}) {
  const u = new URL(TTS_ENDPOINT);
  u.searchParams.set("text", text);
  u.searchParams.set("lang", "ko");
  u.searchParams.set("voice", voice);
  u.searchParams.set("rate", rate);
  return u.toString();
}

export function stopSpeaking() {
  speakSeq += 1;
  try { if (currentAudio) { currentAudio.onended = null; currentAudio.onerror = null; currentAudio.pause(); currentAudio.src = ""; } } catch { /* ignore */ }
  currentAudio = null;
  try { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); } catch { /* ignore */ }
}

async function fetchTtsUrl(text, timeoutMs = 7000) {
  if (audioCache.has(text)) return audioCache.get(text);
  const p = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(ttsUrl(text), { signal: ctrl.signal, mode: "cors" });
      if (!res.ok) throw new Error("tts http " + res.status);
      const blob = await res.blob();
      if (!blob || blob.size < 400) throw new Error("tts empty");
      return URL.createObjectURL(blob);
    } finally {
      clearTimeout(timer);
    }
  })();
  audioCache.set(text, p);
  try {
    return await p;
  } catch (e) {
    audioCache.delete(text);
    throw e;
  }
}

function speakWebSpeech(text, seq, onState) {
  return new Promise((resolve) => {
    try {
      if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") {
        if (seq === speakSeq) { voiceDebug.lastMethod = "none"; voiceDebug.lastStatus = "unsupported"; }
        if (onState) onState("error");
        return resolve("unsupported");
      }
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ko-KR";
      u.rate = 0.92;
      u.pitch = 1.0;
      const voices = speechSynthesis.getVoices() || [];
      const ko =
        voices.find((v) => /ko[-_]KR/i.test(v.lang) && /female|sunhi|yuna|heami|google/i.test(v.name)) ||
        voices.find((v) => /ko[-_]KR/i.test(v.lang)) ||
        voices.find((v) => /^ko/i.test(v.lang));
      if (ko) u.voice = ko;
      let done = false;
      const finish = (method) => {
        if (done) return;
        done = true;
        if (seq === speakSeq) {
          voiceDebug.lastMethod = method;
          voiceDebug.lastStatus = method === "webspeech" ? "done" : "error";
        }
        if (onState) onState(method === "webspeech" ? "done" : "error");
        resolve(method);
      };
      u.onend = () => finish("webspeech");
      u.onerror = () => finish("webspeech-error");
      try { speechSynthesis.cancel(); } catch { /* ignore */ }
      speechSynthesis.speak(u);
      setTimeout(() => finish("webspeech"), 9000); // safety: never leave the button stuck
    } catch {
      if (seq === speakSeq) { voiceDebug.lastMethod = "none"; voiceDebug.lastStatus = "error"; }
      if (onState) onState("error");
      resolve("error");
    }
  });
}

/**
 * Speak a Korean text aloud. Tries the studio TTS first, then Web SpeechSynthesis.
 * Returns "tts" | "webspeech" | "webspeech-error" | "unsupported" | "cancelled".
 */
export async function speakKorean(text, { onState } = {}) {
  const clean = String(text || "").trim();
  if (!clean) return "empty";
  stopSpeaking();
  const mySeq = ++speakSeq; // stopSpeaking bumps the counter, so this token is unique
  voiceDebug.count += 1;
  voiceDebug.lastText = clean;
  voiceDebug.lastMethod = "";
  voiceDebug.lastStatus = "loading";
  voiceDebug.lastError = "";
  if (onState) onState("loading");

  // 1) studio voice (younggo-voice-api → MP3)
  try {
    const url = await fetchTtsUrl(clean);
    if (mySeq !== speakSeq) return "cancelled";
    const audio = new Audio(url);
    audio.preload = "auto";
    currentAudio = audio;
    await new Promise((resolve, reject) => {
      let settled = false;
      const ok = () => { if (!settled) { settled = true; resolve(); } };
      const fail = (e) => { if (!settled) { settled = true; reject(e || new Error("play failed")); } };
      audio.onended = ok;
      audio.onerror = () => fail(new Error("audio element error"));
      let pr;
      try { pr = audio.play(); } catch (e) { fail(e); return; }
      if (pr && typeof pr.then === "function") pr.then(() => { /* started — wait for ended */ }).catch(fail);
      // safety: if "ended" never fires (throttled tab etc.) resolve after the clip length
      const dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration * 1000 + 2500 : 11000;
      setTimeout(ok, dur);
    });
    if (mySeq === speakSeq) {
      voiceDebug.lastMethod = "tts";
      voiceDebug.lastStatus = "done";
      if (onState) onState("done");
    }
    return "tts";
  } catch (err) {
    if (mySeq !== speakSeq) return "cancelled";
    voiceDebug.lastError = String((err && err.message) || err);
  }

  // 2) browser speech synthesis (ko-KR)
  return speakWebSpeech(clean, mySeq, onState);
}

/* ------------------------------------------------------------ recognition */

export function getSpeechRecognitionCtor() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isRecognitionSupported() {
  return !!getSpeechRecognitionCtor();
}

/**
 * Create a Korean recognizer. Callbacks:
 *   onStart(), onInterim(text), onResult([alternatives]), onError(code), onEnd({ finalHeard })
 * Returns null when the browser has no SpeechRecognition.
 */
export function createRecognizer({ lang = "ko-KR", onStart, onInterim, onResult, onError, onEnd } = {}) {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return null;
  let rec;
  try {
    rec = new Ctor();
  } catch {
    return null;
  }
  rec.lang = lang;
  rec.interimResults = true;
  rec.maxAlternatives = 5;
  rec.continuous = false;

  let finalHeard = false;
  rec.onstart = () => { if (onStart) onStart(); };
  rec.onresult = (e) => {
    let interim = "";
    const finals = [];
    try {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) {
          for (let k = 0; k < res.length; k++) {
            const t = (res[k] && res[k].transcript || "").trim();
            if (t) finals.push(t);
          }
        } else if (res[0] && res[0].transcript) {
          interim += res[0].transcript;
        }
      }
    } catch { /* ignore */ }
    if (interim && onInterim) onInterim(interim.trim());
    if (finals.length) {
      finalHeard = true;
      if (onResult) onResult(finals);
    }
  };
  rec.onerror = (e) => { if (onError) onError((e && e.error) || "error"); };
  rec.onend = () => { if (onEnd) onEnd({ finalHeard }); };

  return {
    start() {
      finalHeard = false;
      try { rec.start(); } catch { if (onError) onError("start-failed"); }
    },
    stop() { try { rec.stop(); } catch { /* ignore */ } },
    abort() { try { rec.abort(); } catch { /* ignore */ } },
  };
}

/** Lower-case and strip spaces/punctuation so 안녕하세요! and "안녕하세요" compare equal. */
export function normalizeKo(s) {
  return String(s || "").toLowerCase().replace(/[\s.,!?~'"“”‘’·…:;()\-]/g, "");
}

/** Return the matched accept-pattern when any transcript contains it, else null. */
export function matchSpoken(transcripts, accept) {
  const list = Array.isArray(transcripts) ? transcripts : [transcripts];
  const accepts = (accept || []).map(normalizeKo).filter(Boolean);
  for (const t of list) {
    const n = normalizeKo(t);
    if (!n) continue;
    for (const a of accepts) if (n.includes(a)) return a;
  }
  return null;
}
