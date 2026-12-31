// Shared speech synthesis helper that:
// 1. Thoroughly strips ALL emojis, pictographs, markdown syntax, URLs, and stage directions.
// 2. Supports English, Hinglish, and Indian languages (Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Urdu) via free Gemini Cloud Neural TTS (/api/ai/tts) + local browser SpeechSynthesis fallback.
// 3. Prioritizes neural / natural human voices and demotes robotic voices.
// 4. Splits long text into natural sentence chunks (including Devanagari Danda "।") for uninterrupted pacing.

import { getDevicePrefs } from './devicePrefs';

let keepAliveId: number | null = null;
let currentAudio: HTMLAudioElement | null = null;
let speechGeneration = 0;

export const AI_LANGUAGE_BCP47: Record<string, string> = {
  English: 'en-IN',
  Hinglish: 'en-IN',
  Hindi: 'hi-IN',
  Tamil: 'ta-IN',
  Telugu: 'te-IN',
  Kannada: 'kn-IN',
  Malayalam: 'ml-IN',
  Bengali: 'bn-IN',
  Marathi: 'mr-IN',
  Gujarati: 'gu-IN',
  Punjabi: 'pa-IN',
  Urdu: 'ur-IN',
  Spanish: 'es-ES',
  French: 'fr-FR',
  German: 'de-DE',
  Japanese: 'ja-JP',
};

const ttsCache = new Map<string, string>();

export function langToBcp47(lang?: string): string {
  if (!lang) return 'en-US';
  const direct = AI_LANGUAGE_BCP47[lang];
  if (direct) return direct;
  const normalized = Object.entries(AI_LANGUAGE_BCP47).find(
    ([k]) => k.toLowerCase() === lang.trim().toLowerCase()
  );
  if (normalized) return normalized[1];
  if (/^[a-z]{2}(-[A-Z]{2})?$/i.test(lang.trim())) return lang.trim();
  return 'en-US';
}

export function detectScriptBcp47(text: string, preferredLang?: string): string {
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml-IN';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu-IN';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa-IN';
  if (/[\u0600-\u06FF]/.test(text)) return 'ur-IN';
  if (/[\u0900-\u097F]/.test(text)) {
    return preferredLang?.toLowerCase() === 'marathi' ? 'mr-IN' : 'hi-IN';
  }
  return langToBcp47(preferredLang);
}

/** Remove every emoji, symbol, markdown artifact, URL, and stage direction before speaking. */
export function stripForSpeech(raw: string): string {
  if (!raw) return '';
  const hasNonLatin = /[\u0600-\u0DFF\u3040-\u9FFF]/.test(raw);
  let out = raw
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\[(pause|laughs?|chuckles?|sighs?|music|applause|gasp)\]/gi, ' ')
    .replace(/\((laughs?|chuckles?|sighs?|grinning|smiling|winks?)\)/gi, ' ')
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Regional_Indicator}]/gu, '')
    .replace(/[\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u{1F900}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2300}-\u{23FF}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}]/gu, '');

  if (!hasNonLatin) {
    out = out
      .replace(/\bvs\.?\b/gi, 'versus')
      .replace(/\s*&\s*/g, ' and ')
      .replace(/(\w)\s*\/\s*(\w)/g, '$1 or $2');
  } else {
    out = out.replace(/\s*&\s*/g, ' ').replace(/\//g, ' ');
  }

  return out
    .replace(/[*_~#>|•·—–]+/g, ' ')
    .replace(/[\[\]{}]/g, '')
    .replace(/([!?.,।])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stopSpeech(): void {
  speechGeneration += 1;
  if (keepAliveId !== null) {
    window.clearInterval(keepAliveId);
    keepAliveId = null;
  }
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.src = '';
    } catch {
      // ignore
    }
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function getVoicesForLang(langOrCode?: string): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const all = window.speechSynthesis.getVoices();
  if (!langOrCode) {
    const en = all.filter((v) => v.lang.toLowerCase().startsWith('en'));
    return en.length > 0 ? en : all;
  }
  const bcp = langToBcp47(langOrCode).toLowerCase();
  const prefix = bcp.split('-')[0];
  const exact = all.filter((v) => v.lang.toLowerCase() === bcp);
  const langGroup = all.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  if (exact.length > 0) return [...exact, ...langGroup.filter((v) => !exact.includes(v))];
  if (langGroup.length > 0) return langGroup;
  const indianFallback = all.filter((v) => v.lang.toLowerCase().endsWith('-in'));
  if (indianFallback.length > 0 && prefix !== 'en') return indianFallback;
  const en = all.filter((v) => v.lang.toLowerCase().startsWith('en'));
  return en.length > 0 ? en : all;
}

export function getEnglishVoices(): SpeechSynthesisVoice[] {
  return getVoicesForLang();
}

export function waitForVoices(timeoutMs = 700, langOrCode?: string): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }
  const existing = getVoicesForLang(langOrCode);
  if (existing.length > 0) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', onChange);
      resolve(getVoicesForLang(langOrCode));
    };
    const onChange = () => finish();
    window.speechSynthesis.addEventListener?.('voiceschanged', onChange);
    window.setTimeout(finish, timeoutMs);
  });
}

export function rankVoices(
  voices: SpeechSynthesisVoice[],
  preferredGender: 'any' | 'female' | 'male' = 'any',
  targetBcp47?: string
): SpeechSynthesisVoice[] {
  const bcpLower = targetBcp47?.toLowerCase() ?? '';
  const prefix = bcpLower.split('-')[0];
  return [...voices].sort((a, b) => {
    const score = (v: SpeechSynthesisVoice) => {
      let s = 0;
      const n = v.name.toLowerCase();
      const vl = v.lang.toLowerCase();
      if (bcpLower && vl === bcpLower) s += 160;
      else if (prefix && vl.startsWith(prefix)) s += 110;
      else if (bcpLower.endsWith('-in') && vl.endsWith('-in')) s += 75;

      if (/natural|neural|online|enhanced|premium|studio|wavenet/.test(n)) s += 95;
      if (/google/.test(n)) s += 68;
      if (/microsoft.*(online|natural|swara|madhur|neerja|prabhat|pallavi|valluvar)/.test(n)) s += 72;
      if (/aria|jenny|sonia|libby|guy|andrew|brian|emma|ava|samantha|daniel|karen|lekha|rishi|veena|swara|madhur|shruti|dhwani|valluvar|tanishaa|bashkar|sapna/.test(n)) s += 55;
      if (/espeak|compact|festival|mbrola|flite|fred|albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|pipe organ|trinoids|whisper|zarvox/.test(n)) {
        s -= 140;
      }
      if (v.localService === false) s += 20;
      if (preferredGender === 'female' && /aria|jenny|sonia|libby|emma|ava|samantha|karen|zira|lekha|veena|swara|neerja|pallavi|shruti|dhwani|sapna|female/.test(n)) s += 28;
      if (preferredGender === 'male' && /guy|andrew|brian|daniel|david|george|ryan|alex|rishi|madhur|prabhat|valluvar|bashkar|male/.test(n)) s += 28;
      return s;
    };
    return score(b) - score(a);
  });
}

function splitIntoNaturalChunks(clean: string, maxLen = 175): string[] {
  const sentences = clean.split(/(?<=[.!?।])\s+/).filter(Boolean);
  const chunks: string[] = [];
  for (const s of sentences) {
    if (s.length <= maxLen) {
      chunks.push(s);
      continue;
    }
    const clauses = s.split(/(?<=[,;:])\s+/).filter(Boolean);
    let buf = '';
    for (const c of clauses) {
      if (buf && (buf + ' ' + c).length > maxLen) {
        chunks.push(buf.trim());
        buf = c;
      } else {
        buf = buf ? `${buf} ${c}` : c;
      }
    }
    if (buf.trim()) chunks.push(buf.trim());
  }
  return chunks.length > 0 ? chunks : [clean];
}

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  gender?: 'any' | 'female' | 'male';
  voiceName?: string;
  lang?: string;
  useCloudTts?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

async function tryCloudTts(
  cleanText: string,
  lang: string | undefined,
  gender: 'any' | 'female' | 'male',
  rate: number,
  token: number,
  opts: SpeakOptions
): Promise<boolean> {
  if (typeof window === 'undefined' || cleanText.length > 850) return false;
  const geminiVoice = gender === 'male' ? 'Puck' : 'Kore';
  const cacheKey = `${lang || 'auto'}|${geminiVoice}|${cleanText}`;

  try {
    let audioDataUrl = ttsCache.get(cacheKey);
    if (!audioDataUrl) {
      const resp = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          language: lang || 'English',
          voice: geminiVoice,
        }),
      });
      if (!resp.ok || token !== speechGeneration) return false;
      const data = await resp.json();
      if (!data?.audioBase64 || data.fallback) return false;
      const mime = String(data.mimeType || 'audio/wav');
      audioDataUrl = `data:${mime};base64,${data.audioBase64}`;
      if (ttsCache.size >= 14) {
        const firstKey = ttsCache.keys().next().value;
        if (firstKey) ttsCache.delete(firstKey);
      }
      ttsCache.set(cacheKey, audioDataUrl);
    }

    if (token !== speechGeneration) return true;

    const audio = new Audio(audioDataUrl);
    audio.playbackRate = Math.min(1.5, Math.max(0.85, rate));
    currentAudio = audio;

    return await new Promise<boolean>((resolve) => {
      let started = false;
      audio.onplay = () => {
        if (!started && token === speechGeneration) {
          started = true;
          opts.onStart?.();
        }
      };
      audio.onended = () => {
        if (currentAudio === audio) currentAudio = null;
        if (token === speechGeneration) opts.onEnd?.();
        resolve(true);
      };
      audio.onerror = () => {
        if (currentAudio === audio) currentAudio = null;
        resolve(false);
      };
      audio.play().catch(() => {
        if (currentAudio === audio) currentAudio = null;
        resolve(false);
      });
    });
  } catch {
    return false;
  }
}

export async function speakClean(rawText: string, opts: SpeakOptions = {}): Promise<void> {
  const clean = stripForSpeech(rawText);
  if (!clean) {
    opts.onEnd?.();
    return;
  }

  stopSpeech();
  const token = speechGeneration;
  const rate = opts.rate ?? getDevicePrefs().defaultVoiceRate ?? 1.04;
  const pitch = opts.pitch ?? 1.01;
  const targetBcp47 = detectScriptBcp47(clean, opts.lang);

  // Prefer crisp free Gemini Neural TTS first when not pinned to a browser-specific voice
  if (opts.useCloudTts !== false && !opts.voiceName) {
    const playedCloud = await tryCloudTts(
      clean,
      opts.lang || targetBcp47,
      opts.gender ?? 'any',
      rate,
      token,
      opts
    );
    if (playedCloud || token !== speechGeneration) return;
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    opts.onError?.();
    return;
  }

  const voices = await waitForVoices(700, targetBcp47);
  if (token !== speechGeneration) return;

  const allVoices = window.speechSynthesis.getVoices();
  const ranked = rankVoices(voices.length > 0 ? voices : allVoices, opts.gender ?? 'any', targetBcp47);
  const picked =
    (opts.voiceName ? allVoices.find((v) => v.name === opts.voiceName) : null) ??
    ranked[0] ??
    null;

  const chunks = splitIntoNaturalChunks(clean);
  let started = false;

  const speakChunk = (idx: number) => {
    if (token !== speechGeneration) return;
    if (idx >= chunks.length) {
      if (keepAliveId !== null) {
        window.clearInterval(keepAliveId);
        keepAliveId = null;
      }
      opts.onEnd?.();
      return;
    }

    const utt = new SpeechSynthesisUtterance(chunks[idx]);
    utt.lang = targetBcp47 || picked?.lang || 'en-US';
    if (picked) utt.voice = picked;
    utt.rate = rate;
    utt.pitch = pitch;

    utt.onstart = () => {
      if (!started) {
        started = true;
        opts.onStart?.();
      }
    };
    utt.onend = () => {
      if (token !== speechGeneration) return;
      speakChunk(idx + 1);
    };
    utt.onerror = () => {
      if (token !== speechGeneration) return;
      if (keepAliveId !== null) {
        window.clearInterval(keepAliveId);
        keepAliveId = null;
      }
      opts.onError?.();
    };

    try {
      window.speechSynthesis.resume();
    } catch {
      // ignore
    }
    window.speechSynthesis.speak(utt);
  };

  speakChunk(0);

  keepAliveId = window.setInterval(() => {
    if (token !== speechGeneration) {
      if (keepAliveId !== null) {
        window.clearInterval(keepAliveId);
        keepAliveId = null;
      }
      return;
    }
    try {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {
      // ignore
    }
  }, 6000);
}
