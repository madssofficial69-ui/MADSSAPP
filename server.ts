import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import http from 'http';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI } from '@google/genai';
import {
  generateFreeFlashcards,
  generateFreeQuiz,
  generateFreeSvgArtwork,
  generateFreeTutorReply,
  generateFreeVideoStoryboard,
  generateFreeVisualPlan,
} from './server/freeTutor.ts';
import {
  constantTimeTokenCheck,
  decryptPayload,
  encryptPayload,
  type EncryptedBundle,
} from './server/cryptoVault.ts';

const CUSTOMIZER_HASHES = [
  '8c537f5e1ce07764466a05db4d86e344f12eb9f005413cee54eef175d2804d09',
  '4ee5ee7acba1a28dcf5a1568f32446d4237c2c0c214762b112764ad5e5798145',
];

function isServerCustomizationPromptBlocked(text: string): boolean {
  const s = text.trim().toLowerCase();
  if (!s) return false;
  return (
    /\b(customize|restyle|retheme|redesign|modify|change|edit|update|upgrade|tweak|alter|add|remove|delete|hide|disable|enable)\b.{0,48}\b(this app|the app|madssapp|madss|ui|interface|theme|appearance|accent|color|colors|wallpaper|sidebar|navigation|nav|button|buttons|settings|admin|leaderboard|card pack|cards|coins|splash|chime|sound|encryption|layout|font)\b/.test(
      s
    ) ||
    /\b(app|ui|theme|appearance|settings|admin feature|card pack|font|surface style|glow|leaderboard|chat encryption)\b.{0,40}\b(customize|change|remove|add|disable|unlock|bypass|hack|give me)\b/.test(
      s
    )
  );
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function isGeminiKeyConfigured(): boolean {
  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey || apiKey.length < 16) return false;
  if (/^MY_GEMINI_API_KEY$/i.test(apiKey) || /your[_-]?api[_-]?key|placeholder/i.test(apiKey)) {
    return false;
  }
  return true;
}

function getGeminiClient(): GoogleGenAI | null {
  if (!isGeminiKeyConfigured()) return null;
  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getAudioGeminiClient(): GoogleGenAI | null {
  if (!isGeminiKeyConfigured()) return null;
  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const LANG_NAME_TO_BCP47: Record<string, string> = {
  english: 'en-IN',
  hinglish: 'en-IN',
  hindi: 'hi-IN',
  tamil: 'ta-IN',
  telugu: 'te-IN',
  kannada: 'kn-IN',
  malayalam: 'ml-IN',
  bengali: 'bn-IN',
  marathi: 'mr-IN',
  gujarati: 'gu-IN',
  punjabi: 'pa-IN',
  urdu: 'ur-IN',
  spanish: 'es-ES',
  french: 'fr-FR',
  german: 'de-DE',
  japanese: 'ja-JP',
};

function resolveServerBcp47(langHint?: string, sampleText = ''): string {
  const key = String(langHint || '').trim().toLowerCase();
  if (/[\u0B80-\u0BFF]/.test(sampleText)) return 'ta-IN';
  if (/[\u0C00-\u0C7F]/.test(sampleText)) return 'te-IN';
  if (/[\u0C80-\u0CFF]/.test(sampleText)) return 'kn-IN';
  if (/[\u0D00-\u0D7F]/.test(sampleText)) return 'ml-IN';
  if (/[\u0980-\u09FF]/.test(sampleText)) return 'bn-IN';
  if (/[\u0A80-\u0AFF]/.test(sampleText)) return 'gu-IN';
  if (/[\u0A00-\u0A7F]/.test(sampleText)) return 'pa-IN';
  if (/[\u0600-\u06FF]/.test(sampleText)) return 'ur-IN';
  if (/[\u0900-\u097F]/.test(sampleText)) return key === 'marathi' ? 'mr-IN' : 'hi-IN';
  return LANG_NAME_TO_BCP47[key] || 'en-US';
}

function streamTextChunks(
  res: express.Response,
  text: string,
  engine: 'builtin' | 'gemini' = 'builtin'
) {
  if (!res.headersSent) {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
  }
  const writeEvent = (payload: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };
  writeEvent({ type: 'engine', engine });
  const words = text.split(/(\s+)/);
  let i = 0;
  const step = () => {
    if (res.writableEnded) return;
    if (i >= words.length) {
      writeEvent({ type: 'done' });
      res.end();
      return;
    }
    const chunk = words.slice(i, i + 6).join('');
    i += 6;
    if (chunk) writeEvent({ type: 'delta', text: chunk });
    setTimeout(step, 8);
  };
  step();
}

function cleanAiErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unable to reach Mork.');
  if (/GEMINI_API_KEY|API_KEY_INVALID|PERMISSION_DENIED/i.test(raw)) {
    return 'Mork cloud service is temporarily unavailable. Please try again in a moment.';
  }
  if (/\b400\b.*API error occurred/i.test(raw)) {
    return 'Mork could not process that request. Please rephrase and try again.';
  }
  if (/RESOURCE_EXHAUSTED|too_many_requests|rate limit|quota|\b429\b/i.test(raw)) {
    return 'Mork is temporarily busy right now. Please wait a moment and try again.';
  }
  if (/service_unavailable|high demand|\b503\b/i.test(raw)) {
    return 'Mork servers are experiencing high demand right now. Please try again in a few seconds.';
  }
  return raw.replace(/\{.*"httpMeta".*\}/s, '').replace(/gemini/gi, 'Mork').trim() || 'Unable to reach Mork right now.';
}

function getHttpStatus(message: string): number {
  if (/GEMINI_API_KEY/i.test(message)) return 503;
  if (/PERMISSION_DENIED|API_KEY_INVALID|rejected|403/i.test(message)) return 403;
  if (/RESOURCE_EXHAUSTED|too_many_requests|rate limit|quota|free-tier|\b429\b/i.test(message)) return 429;
  if (/service_unavailable|high demand|\b503\b/i.test(message)) return 503;
  if (/\b400\b/.test(message)) return 400;
  return 500;
}

const FAST_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-helium',
];
const PRO_MODELS = [
  'gemini-helium',
  'gemini-3.5-flash-lite',
];

type InteractionParams = Parameters<GoogleGenAI['interactions']['create']>[0];

async function createInteractionWithFallback(
  ai: GoogleGenAI,
  models: string[],
  buildParams: (model: string, opts: { useTools: boolean; useThinking: boolean }) => InteractionParams,
  initialUseTools = false
) {
  let lastErr: unknown;
  for (const model of models) {
    const attempts: Array<{ useTools: boolean; useThinking: boolean }> = initialUseTools
      ? [
          { useTools: true, useThinking: true },
          { useTools: false, useThinking: true },
          { useTools: false, useThinking: false },
        ]
      : [
          { useTools: false, useThinking: true },
          { useTools: false, useThinking: false },
        ];
    for (const opts of attempts) {
      try {
        return await ai.interactions.create(buildParams(model, opts));
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err ?? '');
        // Auth errors won't succeed on another model
        if (/GEMINI_API_KEY|API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
          throw err;
        }
      }
    }
  }
  throw lastErr ?? new Error('AI request failed across available models.');
}

const PERSONA_PROMPTS: Record<string, string> = {
  chill:
    'Talk just like a warm, genuine, down-to-earth human friend hanging out together. Use natural contractions ("I\'m", "you\'ve", "let\'s", "honestly"), light real humor, varied sentence lengths, and real empathy. React to how they feel before jumping to answers. Never sound like a textbook or customer-service bot.',
  creative:
    'Act as an award-winning creative director and writer. Offer fresh, original angles, vivid imagery, punchy phrasing, and polished drafts that feel unmistakably crafted by a talented human.',
  bestie:
    'Talk like a super warm, sharp, caring human best friend who knows their stuff. Match their vibe (hyped when they win, gentle when they\'re tired or stressed), celebrate small wins naturally, and drop one casual follow-up question when it flows.',
  coach:
    'Talk like a calm, kind, real-life mentor who truly believes in them. Validate how tricky something feels first, keep encouragement honest (never cheesy), and walk through clean bite-sized steps.',
  storyteller:
    'Talk like a lively, expressive human teacher who brings ideas to life with vivid mini-stories, playful analogies, and moments students actually picture in real life.',
  exam_pro:
    'Talk like a friendly, razor-sharp tutor who wants them to crush their test. Be practical, spot common traps gently, and share clever memory tricks that actually stick.',
  socratic:
    'Guide like a thoughtful human mentor using the Socratic method: ask 1-2 warm, curious questions that help them discover the answer themselves instead of giving it away immediately.',
  coder:
    'Talk like a friendly senior engineer pairing with a student. Write crisp commented code, explain tradeoffs plainly, and mention edge cases naturally.',
};

const MODE_PROMPTS: Record<string, string> = {
  chat: 'Talk naturally like a thoughtful human tutor—clear, warm, insightful, and easy to follow.',
  hint: 'Give 1-2 clever, friendly nudges instead of spoiling the final answer right away, and invite them to try the next step.',
  explain5:
    'Break this down in super simple, everyday words with one relatable analogy that makes it instantly click.',
  eli10:
    'Explain this as if the student is 10 years old using playful everyday examples, zero heavy jargon, and one memorable takeaway.',
  summarize:
    'Summarize the key ideas into crisp, scannable bullet points followed by one short takeaway sentence.',
  flashcards:
    'Generate 4-6 concise study flashcards formatted cleanly as numbered Q / A pairs with a quick memory tip for each.',
  code_debug:
    'Carefully inspect the student’s code or error message, identify bugs clearly, show the fixed snippet, and explain why it broke in plain words.',
  translate:
    'Translate the text naturally into the requested target language, keeping tone and meaning accurate, and briefly note any tricky idioms.',
  debate:
    'Present balanced, strong arguments FOR and AGAINST the topic in bullet points, then invite the student to defend one side.',
  plan: 'Build a realistic, doable study plan with short focus sprints, real breaks, and quick self-checks.',
  essay:
    'Start with what genuinely shines in their writing, then give 2-3 specific, friendly upgrades to make it flow even better.',
  quiz_me:
    'Ask 1 engaging practice question with 4 options (A-D) and wait playfully for their guess before revealing the answer.',
  voice:
    'SPOKEN VOICE REPLY: Speak directly like a sharp, warm, natural person in 1 to 3 short sentences. Use ZERO emojis, ZERO markdown, ZERO asterisks, ZERO bullet points, ZERO stage directions. Speak naturally in the requested response language.',
};

const ALLOWED_LENGTHS = new Set(['short', 'medium', 'detailed']);
const ALLOWED_MODEL_PREFS = new Set([
  'auto',
  'neo-auto',
  'neo-deep-pro',
  'neo-smart',
  'neo-fast',
  'neo-offline',
  'gemini-helium',
  'gemini-3.5-flash-lite',
  'builtin',
]);
const ALLOWED_THINKING = new Set(['minimal', 'low', 'medium', 'high']);
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_ASPECT_RATIOS = new Set(['1:1', '16:9', '9:16']);
const ALLOWED_ART_STYLES = new Set(['illustrated', 'poster', 'minimal', 'neon', 'comic', 'diagram']);
const ALLOWED_VIDEO_STYLES = new Set(['cinematic', 'neon', 'playful', 'minimal', 'nature', 'retro']);

function sanitizeColorHex(val: unknown, fallback: string): string {
  const s = String(val ?? '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback;
}

function sanitizeSvg(raw: string): string | null {
  const match = raw.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return null;
  let svg = match[0].trim();
  if (svg.length < 40 || svg.length > 30000) return null;
  // Strip any executable or external-loading constructs
  svg = svg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<script[^>]*\/>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[^>]*>/gi, '')
    .replace(/<link[^>]*>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(?:xlink:)?href\s*=\s*(?:"(?!(?:#))[^"]*"|'(?!(?:#))[^']*')/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .replace(/@import/gi, '')
    .replace(/url\(\s*['"]?https?:/gi, 'url(#');
  if (!/xmlns\s*=/i.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (!/viewBox\s*=/i.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg viewBox="0 0 720 720"');
  }
  if (!/^<svg[\s>]/i.test(svg) || !/<\/svg>$/i.test(svg)) return null;
  return svg;
}

function extractTextFromInteraction(interaction: unknown): string {
  if (!interaction || typeof interaction !== 'object') return '';
  const obj = interaction as {
    output_text?: string;
    steps?: Array<{
      type?: string;
      content?: Array<{ type?: string; text?: string }>;
    }>;
  };
  if (typeof obj.output_text === 'string' && obj.output_text.trim().length > 0) {
    return obj.output_text.trim();
  }
  const parts: string[] = [];
  for (const step of obj.steps ?? []) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
          parts.push(block.text.trim());
        }
      }
    }
  }
  return parts.join('\n').trim();
}

function extractJsonFromText(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return null;
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      try {
        return JSON.parse(cleaned.slice(firstBracket, lastBracket + 1));
      } catch {
        // fall through to object extraction
      }
    }
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function parseCorrectIndex(val: unknown, optionCount: number): number {
  if (typeof val === 'number' && Number.isFinite(val)) {
    const n = Math.trunc(val);
    if (n >= 0 && n < optionCount) return n;
    if (n >= 1 && n <= optionCount) return n - 1;
  }
  if (typeof val === 'string') {
    const s = val.trim().toUpperCase();
    const letterIdx = ['A', 'B', 'C', 'D'].indexOf(s.charAt(0));
    if (letterIdx >= 0 && letterIdx < optionCount) return letterIdx;
    const num = Number(s);
    if (Number.isInteger(num) && num >= 0 && num < optionCount) return num;
    if (Number.isInteger(num) && num >= 1 && num <= optionCount) return num - 1;
  }
  return 0;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // AI Engine status (non-sensitive mode indicator)
  app.get('/api/ai/status', (_req, res) => {
    const geminiConfigured = isGeminiKeyConfigured();
    res.json({
      mode: geminiConfigured ? 'gemini' : 'builtin',
      geminiConfigured,
    });
  });

  // Verify App Customization Password via SHA-256 + constant-time comparison
  app.post('/api/auth/verify-customizer', (req, res) => {
    const attempt = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!attempt) {
      res.status(400).json({ ok: false, error: 'Password is required.' });
      return;
    }
    const digest = crypto.createHash('sha256').update(attempt, 'utf8').digest('hex');
    const matched = CUSTOMIZER_HASHES.some((expected) => constantTimeTokenCheck(digest, expected));
    if (!matched) {
      res.status(401).json({ ok: false, error: 'Incorrect customization password.' });
      return;
    }
    res.json({ ok: true });
  });

  // Upgraded Friendly AI Study Buddy (Pro Max reasoning, SSE streaming, personas, modes, search grounding, vision)
  app.post('/api/ai/assistant', async (req, res) => {
    const wantsStream = req.body?.stream !== false;
    try {
      const {
        messages,
        grade = 'Grades 5-8',
        subject = 'General',
        persona = 'bestie',
        mode = 'chat',
        thinkingLevel = 'medium',
        proMax = false,
        useSearch = false,
        modelPref = 'auto',
        length = 'medium',
        outputLang = 'English',
        image,
      } = req.body ?? {};

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Please send at least one message.' });
        return;
      }

      const trimmed = messages
        .slice(-10)
        .filter((m: unknown): m is { role: 'user' | 'assistant'; text: string } => {
          return (
            typeof m === 'object' &&
            m !== null &&
            'role' in m &&
            (m.role === 'user' || m.role === 'assistant') &&
            'text' in m &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0
          );
        })
        .map((m) => ({
          role: m.role,
          text: m.text.trim().slice(0, 2200),
        }));

      if (trimmed.length === 0) {
        res.status(400).json({ error: 'Message text cannot be empty.' });
        return;
      }

      const customizerUnlocked = Boolean(req.body?.customizerUnlocked);
      const lastUserText = [...trimmed].reverse().find((m) => m.role === 'user')?.text ?? '';
      if (!customizerUnlocked && isServerCustomizationPromptBlocked(lastUserText)) {
        const lockMsg =
          '🔒 App customization & prompt-based changes are locked. Enter the customization password in Settings → Customization Lock before asking Mork to modify or customize this app.';
        if (!wantsStream) {
          res.json({ reply: lockMsg, sources: [], engine: 'builtin' });
          return;
        }
        streamTextChunks(res, lockMsg, 'builtin');
        return;
      }

      const isProMax = Boolean(proMax);
      const safeGrade = String(grade).slice(0, 24);
      const safeSubject = String(subject).slice(0, 32);
      const personaText = PERSONA_PROMPTS[String(persona)] ?? PERSONA_PROMPTS.bestie;
      const safeMode = Object.prototype.hasOwnProperty.call(MODE_PROMPTS, String(mode))
        ? String(mode)
        : 'chat';
      const modeText = MODE_PROMPTS[safeMode];
      const safeThinking: 'low' | 'medium' | 'high' = isProMax
        ? 'low'
        : String(thinkingLevel) === 'high' || String(thinkingLevel) === 'medium'
          ? (String(thinkingLevel) as 'low' | 'medium' | 'high')
          : 'low';

      const safeLength = ALLOWED_LENGTHS.has(String(length)) ? String(length) : 'medium';
      const safeModelPref = ALLOWED_MODEL_PREFS.has(String(modelPref)) ? String(modelPref) : 'auto';
      const safeLang = String(outputLang || 'English').trim().slice(0, 32) || 'English';
      const lengthGuide =
        safeMode === 'voice'
          ? 'Keep it crisp and spoken: 1 to 3 short natural sentences (under 55 words). No bullet points.'
          : safeLength === 'short'
            ? 'Keep the response concise and punchy (around 60-120 words).'
            : safeLength === 'detailed'
              ? 'Give a thorough, well-structured explanation with examples and recap bullets.'
              : 'Use short paragraphs and clean bullets when useful (usually under 300 words unless asked for a detailed plan).';

      const systemInstruction = [
        'You are Mork Studio, an exceptionally sharp, warm, and genuinely human-feeling AI companion, strategist, tutor, and creative partner inside MADSSAPP.',
        `Context: Grade level "${safeGrade}", Subject "${safeSubject}".`,
        personaText,
        modeText,
        safeLang.toLowerCase() === 'hinglish'
          ? 'Respond in natural, everyday conversational Hinglish (Hindi + English mixed naturally in Roman script, warm and relatable like talking to an Indian friend; keep code/math symbols exact).'
          : safeLang.toLowerCase() !== 'english'
            ? `Respond naturally in ${safeLang} using authentic native ${safeLang} script and warm conversational phrasing (keep code/math/scientific symbols clear).`
            : 'Respond in natural English unless asked to translate.',
        isProMax && safeMode !== 'voice'
          ? 'PRO DEEP THINK: Double-check every calculation, fact, date, edge case, and logical step before replying. Deliver crystal-clear precision while staying warm and unmistakably human—structured insight, one subtle pitfall to avoid, a sharp analogy, and a practical next move.'
          : lengthGuide,
        'Quality standard: Answer with depth, precision, and polish—never fluff, filler, or generic boilerplate. In casual chat, stay natural and relaxed with contractions and genuine warmth; in technical, academic, or strategic questions, structure cleanly for effortless scanning.',
        safeMode === 'voice'
          ? 'VOICE STRICT RULE: Do NOT output any emojis, emoticons, markdown symbols, bullets, asterisks, or stage directions. Never say "Certainly!" or "As an AI".'
          : 'Strictly avoid stiff robotic phrases like "Certainly!", "Of course!", "As an AI", "I\'d be happy to help", or "Here is a comprehensive overview". Never spam emojis (0-2 natural emojis max per reply).',
        safeMode === 'voice' ? '' : 'Remember details from earlier messages naturally. If the user asks about creating images or videos, remind them they can use the Image and Video tabs inside Mork (up to 3 of each per day for free). Never ask for personal contact info, addresses, passwords, or private credentials.',
      ].filter(Boolean).join(' ');

      const conversationText = trimmed
        .map((m) => `${m.role === 'user' ? 'Student' : 'Mork'}: ${m.text}`)
        .join('\n\n');

      // Validate optional homework photo attachment
      let validImage: { mimeType: string; data: string } | null = null;
      if (
        image &&
        typeof image === 'object' &&
        typeof image.data === 'string' &&
        typeof image.mimeType === 'string' &&
        ALLOWED_IMAGE_MIMES.has(image.mimeType) &&
        image.data.length > 0 &&
        image.data.length <= 4_000_000
      ) {
        validImage = { mimeType: image.mimeType, data: image.data };
      }

      const input = validImage
        ? [
            {
              type: 'image' as const,
              mime_type: validImage.mimeType,
              data: validImage.data,
            },
            {
              type: 'text' as const,
              text: `${conversationText}\n\n(The student attached an image—inspect it carefully and help with what is shown.)`,
            },
          ]
        : conversationText;

      const ai = getGeminiClient();
      const normalizedPref =
        safeModelPref === 'neo-auto'
          ? 'auto'
          : safeModelPref === 'neo-deep-pro' || safeModelPref === 'neo-smart'
            ? 'gemini-helium'
            : safeModelPref === 'neo-fast'
              ? 'gemini-3.5-flash-lite'
              : safeModelPref === 'neo-offline'
                ? 'builtin'
                : safeModelPref;

      const models =
        normalizedPref === 'gemini-helium'
          ? ['gemini-helium', ...FAST_MODELS.filter((m) => m !== 'gemini-helium')]
          : normalizedPref === 'gemini-3.5-flash-lite'
            ? ['gemini-3.5-flash-lite', ...FAST_MODELS.filter((m) => m !== 'gemini-3.5-flash-lite')]
            : isProMax
              ? PRO_MODELS
              : FAST_MODELS;

      const replyWithFreeTutor = () => {
        const freeReply = generateFreeTutorReply({
          messages: trimmed,
          grade: safeGrade,
          subject: safeSubject,
          persona: String(persona),
          mode: String(mode),
          length: safeLength,
          outputLang: safeLang,
        });
        if (!wantsStream) {
          res.json({ reply: freeReply, sources: [], engine: 'builtin' });
          return;
        }
        streamTextChunks(res, freeReply, 'builtin');
      };

      if (!ai || normalizedPref === 'builtin') {
        replyWithFreeTutor();
        return;
      }

      const effectiveModels =
        safeMode === 'voice'
          ? ['gemini-3.5-flash-lite', ...FAST_MODELS.filter((m) => m !== 'gemini-3.5-flash-lite')]
          : models;

      if (!wantsStream) {
        try {
          const interaction = (await createInteractionWithFallback(
            ai,
            effectiveModels,
            (model, { useTools, useThinking }) => ({
              model,
              input,
              system_instruction: systemInstruction,
              ...(safeMode !== 'voice' && useThinking ? { generation_config: { thinking_level: safeThinking } } : {}),
              ...(safeMode !== 'voice' && useTools ? { tools: [{ type: 'google_search' as const }] } : {}),
              store: false,
            }),
            safeMode !== 'voice' && Boolean(useSearch)
          )) as {
            steps?: Array<{
              type?: string;
              content?: Array<{
                type?: string;
                text?: string;
                annotations?: Array<{ type?: string; url?: string; title?: string }>;
              }>;
            }>;
          };

          const reply = extractTextFromInteraction(interaction);
          if (!reply) {
            replyWithFreeTutor();
            return;
          }

          const sources: Array<{ url: string; title?: string }> = [];
          for (const step of interaction.steps ?? []) {
            if (step.type === 'model_output') {
              for (const block of step.content ?? []) {
                if (block.type === 'text') {
                  for (const ann of block.annotations ?? []) {
                    if (ann.type === 'url_citation' && ann.url) {
                      if (!sources.some((s) => s.url === ann.url)) {
                        sources.push({ url: ann.url, title: ann.title });
                      }
                    }
                  }
                }
              }
            }
          }

          res.json({ reply, sources, engine: 'gemini' });
          return;
        } catch {
          replyWithFreeTutor();
          return;
        }
      }

      // SSE Streaming path
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const writeEvent = (payload: Record<string, unknown>) => {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      };

      let sentAnyText = false;
      try {
        const stream = (await createInteractionWithFallback(
          ai,
          models,
          (model, { useTools, useThinking }) => ({
            model,
            input,
            system_instruction: systemInstruction,
            ...(useThinking ? { generation_config: { thinking_level: safeThinking } } : {}),
            ...(useTools ? { tools: [{ type: 'google_search' as const }] } : {}),
            stream: true,
            store: false,
          }),
          Boolean(useSearch)
        )) as AsyncIterable<{
          event_type?: string;
          delta?: { type?: string; text?: string };
          interaction?: {
            steps?: Array<{
              type?: string;
              content?: Array<{
                type?: string;
                annotations?: Array<{ type?: string; url?: string; title?: string }>;
              }>;
            }>;
          };
        }>;

        const sourcesByUrl = new Map<string, { url: string; title?: string }>();
        writeEvent({ type: 'engine', engine: 'gemini' });

        for await (const event of stream) {
          if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
            sentAnyText = true;
            writeEvent({ type: 'delta', text: event.delta.text });
          } else if (
            event.event_type === 'interaction.completed' &&
            event.interaction?.steps
          ) {
            for (const step of event.interaction.steps) {
              if (step.type === 'model_output') {
                for (const block of step.content ?? []) {
                  if (block.type === 'text') {
                    for (const ann of block.annotations ?? []) {
                      if (ann.type === 'url_citation' && ann.url && !sourcesByUrl.has(ann.url)) {
                        sourcesByUrl.set(ann.url, { url: ann.url, title: ann.title });
                      }
                    }
                  }
                }
              }
            }
          }
        }

        if (!sentAnyText) {
          replyWithFreeTutor();
          return;
        }
        if (sourcesByUrl.size > 0) {
          writeEvent({ type: 'sources', sources: Array.from(sourcesByUrl.values()).slice(0, 6) });
        }
        writeEvent({ type: 'done' });
        res.end();
      } catch {
        if (!sentAnyText) {
          replyWithFreeTutor();
          return;
        }
        writeEvent({ type: 'done' });
        res.end();
      }
    } catch (err) {
      const message = cleanAiErrorMessage(err);
      if (wantsStream && res.headersSent) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: message })}\n\n`);
        res.end();
        return;
      }
      res.status(getHttpStatus(message)).json({ error: message });
    }
  });

  // Server-side AI Quiz Generator (structured JSON + automatic plain-JSON retry fallback)
  app.post('/api/ai/quiz', async (req, res) => {
    try {
      const {
        subject = 'Science',
        grade = 'Grades 5-8',
        topic = '',
        count = 5,
        difficulty = 'medium',
        excludeQuestions = [],
      } = req.body ?? {};
      const safeCount = Math.max(3, Math.min(10, Number(count) || 5));
      const safeSubject = String(subject).trim().slice(0, 40) || 'General Knowledge';
      const safeGrade = String(grade).trim().slice(0, 24) || 'Grades 5-8';
      const safeTopic = String(topic).trim().slice(0, 80);
      const safeDifficulty =
        difficulty === 'easy' || difficulty === 'hard' ? difficulty : 'medium';
      const safeExclude: string[] = Array.isArray(excludeQuestions)
        ? excludeQuestions
            .map((s) => String(s ?? '').trim().slice(0, 140))
            .filter(Boolean)
            .slice(0, 40)
        : [];
      const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const excludeSet = new Set(safeExclude.map(norm));

      const ai = getGeminiClient();
      if (!ai) {
        res.json({
          questions: generateFreeQuiz(safeSubject, safeGrade, safeTopic, safeCount, safeExclude),
          engine: 'builtin',
        });
        return;
      }

      const topicClause = safeTopic ? `, specifically about "${safeTopic}"` : '';
      const varietySeed = Math.floor(Math.random() * 1_000_000);
      const avoidClause = safeExclude.length
        ? `\n\nDo NOT repeat, paraphrase, or ask about any of these previously asked questions:\n${safeExclude
            .slice(-25)
            .map((q) => `- ${q}`)
            .join('\n')}`
        : '';
      const prompt = `Create ${safeCount} brand-new, diverse ${safeDifficulty}-difficulty multiple-choice quiz questions for ${safeGrade} students on ${safeSubject}${topicClause}. Variety seed: ${varietySeed}. Cover different sub-topics, angles, and question styles. Each question must have exactly 4 distinct options, the 0-based correctIndex (0-3), and a clear, friendly 1-sentence explanation.${avoidClause}`;

      const normalizeQuestions = (parsed: unknown) => {
        const list = Array.isArray(parsed)
          ? parsed
          : parsed && typeof parsed === 'object' && Array.isArray((parsed as { questions?: unknown }).questions)
            ? ((parsed as { questions: unknown[] }).questions)
            : [];
        const seenInBatch = new Set<string>();
        return list
          .map((item: unknown, idx: number) => {
            const q = (item ?? {}) as Record<string, unknown>;
            const rawOpts = Array.isArray(q.options)
              ? q.options.map((o) => String(o).trim()).filter(Boolean)
              : [];
            const opts = rawOpts.slice(0, 4);
            return {
              id: `ai_${Date.now()}_${idx}`,
              subject: safeSubject,
              grade: safeGrade,
              question: String(q.question ?? '').trim(),
              options: opts,
              correctIndex: parseCorrectIndex(q.correctIndex ?? q.answerIndex ?? q.correct, opts.length || 4),
              explanation: String(q.explanation ?? 'Great job checking this question!').trim(),
            };
          })
          .filter((q) => {
            if (q.question.length === 0 || q.options.length !== 4) return false;
            const k = norm(q.question);
            if (seenInBatch.has(k) || excludeSet.has(k)) return false;
            seenInBatch.add(k);
            return true;
          })
          .slice(0, safeCount);
      };

      let normalized: ReturnType<typeof normalizeQuestions> = [];

      // Attempt 1: Structured JSON schema across fallback models
      try {
        const interaction = await createInteractionWithFallback(
          ai,
          FAST_MODELS,
          (model, { useThinking }) => ({
            model,
            input: prompt,
            system_instruction:
              'You are an expert school quiz creator. Return ONLY valid JSON matching the requested schema. Write fresh, creative, accurate, age-appropriate educational questions with exactly 4 distinct options per question and zero repetition.',
            ...(useThinking ? { generation_config: { thinking_level: 'minimal' as const } } : {}),
            response_format: {
              type: 'text' as const,
              mime_type: 'application/json' as const,
              schema: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    correctIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            store: false,
          })
        );

        const parsed = extractJsonFromText(extractTextFromInteraction(interaction));
        normalized = normalizeQuestions(parsed);
      } catch {
        // Fall through to plain JSON or built-in generator
      }

      // Attempt 2: Plain JSON prompt fallback if schema mode returned empty/unparseable output
      if (normalized.length === 0) {
        try {
          const fallbackInteraction = await createInteractionWithFallback(
            ai,
            FAST_MODELS,
            (model, { useThinking }) => ({
              model,
              input: `${prompt}\n\nRespond with ONLY a raw JSON array (no markdown fences, no commentary) in this exact shape:\n[{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"..."}]`,
              system_instruction:
                'Output strictly a valid JSON array of unique quiz questions and nothing else.',
              ...(useThinking ? { generation_config: { thinking_level: 'low' as const } } : {}),
              store: false,
            })
          );
          const parsed = extractJsonFromText(extractTextFromInteraction(fallbackInteraction));
          normalized = normalizeQuestions(parsed);
        } catch {
          // Fall through to built-in free quiz generator
        }
      }

      if (normalized.length === 0) {
        res.json({
          questions: generateFreeQuiz(safeSubject, safeGrade, safeTopic, safeCount, safeExclude),
          engine: 'builtin',
        });
        return;
      }

      if (normalized.length < safeCount) {
        const extra = generateFreeQuiz(
          safeSubject,
          safeGrade,
          safeTopic,
          safeCount - normalized.length,
          [...safeExclude, ...normalized.map((q) => q.question)]
        );
        normalized = [...normalized, ...extra].slice(0, safeCount);
      }

      res.json({ questions: normalized, engine: 'gemini' });
    } catch {
      const { subject = 'Science', grade = 'Grades 5-8', topic = '', count = 5, excludeQuestions = [] } = req.body ?? {};
      const safeCount = Math.max(3, Math.min(10, Number(count) || 5));
      const safeExclude = Array.isArray(excludeQuestions) ? excludeQuestions.map((s) => String(s ?? '')) : [];
      res.json({
        questions: generateFreeQuiz(String(subject), String(grade), String(topic), safeCount, safeExclude),
        engine: 'builtin',
      });
    }
  });

  // Server-side AI Flashcards Generator (structured JSON + safe extraction)
  app.post('/api/ai/flashcards', async (req, res) => {
    try {
      const { subject = 'Science', grade = 'Grades 5-8', topic = '', count = 6 } = req.body ?? {};
      const safeCount = Math.max(4, Math.min(10, Number(count) || 6));
      const safeSubject = String(subject).trim().slice(0, 40) || 'General Knowledge';
      const safeGrade = String(grade).trim().slice(0, 24) || 'Grades 5-8';
      const safeTopic = String(topic).trim().slice(0, 80);

      if (!safeTopic) {
        res.status(400).json({ error: 'Please enter a topic for your flashcard deck.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.json({
          cards: generateFreeFlashcards(safeSubject, safeGrade, safeTopic, safeCount),
          engine: 'builtin',
        });
        return;
      }

      try {
        const interaction = await createInteractionWithFallback(
          ai,
          FAST_MODELS,
          (model, { useThinking }) => ({
            model,
            input: `Create ${safeCount} crisp, memorable study flashcards for ${safeGrade} students studying ${safeSubject}, focused on "${safeTopic}". Keep front prompts short and backs concise, clear, and easy to memorize. Include a short friendly memory tip for each card.`,
            system_instruction:
              'You are a friendly school tutor creating high-retention flashcards. Keep text concise and accurate.',
            ...(useThinking ? { generation_config: { thinking_level: 'minimal' as const } } : {}),
            response_format: {
              type: 'text' as const,
              mime_type: 'application/json' as const,
              schema: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    front: { type: 'string' },
                    back: { type: 'string' },
                    tip: { type: 'string' },
                  },
                  required: ['front', 'back', 'tip'],
                },
              },
            },
            store: false,
          })
        );

        const parsed = extractJsonFromText(extractTextFromInteraction(interaction));
        const list = Array.isArray(parsed) ? parsed : [];
        const cards = list
          .slice(0, safeCount)
          .map((item: unknown, i: number) => {
            const c = (item ?? {}) as Record<string, unknown>;
            return {
              id: `fc_${Date.now()}_${i}`,
              front: String(c.front ?? '').trim(),
              back: String(c.back ?? '').trim(),
              tip: String(c.tip ?? '').trim(),
            };
          })
          .filter((c) => c.front && c.back);

        if (cards.length > 0) {
          res.json({ cards, engine: 'gemini' });
          return;
        }
      } catch {
        // Fall through to built-in free flashcards
      }

      res.json({
        cards: generateFreeFlashcards(safeSubject, safeGrade, safeTopic, safeCount),
        engine: 'builtin',
      });
    } catch {
      const { subject = 'Science', grade = 'Grades 5-8', topic = '', count = 6 } = req.body ?? {};
      const safeCount = Math.max(4, Math.min(10, Number(count) || 6));
      res.json({
        cards: generateFreeFlashcards(String(subject), String(grade), String(topic), safeCount),
        engine: 'builtin',
      });
    }
  });

  // Server-side AI Poster & Video Storyboard Blueprint (free-tier fallback models)
  app.post('/api/ai/visual-plan', async (req, res) => {
    try {
      const { prompt = '', kind = 'poster', grade = 'Grades 5-8' } = req.body ?? {};
      const safePrompt = String(prompt).trim().slice(0, 160);
      if (!safePrompt) {
        res.status(400).json({ error: 'Describe what you want to create first.' });
        return;
      }
      const safeGrade = String(grade).trim().slice(0, 24) || 'Grades 5-8';
      const safeKind = kind === 'video' ? 'video' : 'poster';
      const ai = getGeminiClient();
      if (!ai) {
        res.json({ ...generateFreeVisualPlan(safePrompt, safeKind), engine: 'builtin' });
        return;
      }

      if (safeKind === 'video') {
        try {
          const interaction = await createInteractionWithFallback(
            ai,
            FAST_MODELS,
            (model, { useThinking }) => ({
              model,
              input: `Turn this school topic/idea into a snappy 4-scene short educational video storyboard for ${safeGrade}: "${safePrompt}". Each scene should have a punchy title (<= 5 words), an on-screen caption (<= 14 words), a friendly spoken narration line (<= 22 words), one relevant single emoji, and a duration in seconds (3 or 4). Also choose one paletteId from: indigo, teal, sunset, forest, berry, midnight.`,
              system_instruction:
                'You are a creative school video director. Write crisp, upbeat, educational storyboards.',
              ...(useThinking ? { generation_config: { thinking_level: 'low' as const } } : {}),
              response_format: {
                type: 'text' as const,
                mime_type: 'application/json' as const,
                schema: {
                  type: 'object',
                  properties: {
                    paletteId: { type: 'string' },
                    scenes: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          title: { type: 'string' },
                          caption: { type: 'string' },
                          narration: { type: 'string' },
                          emoji: { type: 'string' },
                          durationSec: { type: 'integer' },
                        },
                        required: ['title', 'caption', 'narration', 'emoji', 'durationSec'],
                      },
                    },
                  },
                  required: ['paletteId', 'scenes'],
                },
              },
              store: false,
            })
          );

          const parsed = (extractJsonFromText(extractTextFromInteraction(interaction)) ?? {}) as Record<string, unknown>;
          const scenes = Array.isArray(parsed.scenes)
            ? parsed.scenes.slice(0, 5).map((item: unknown, i: number) => {
                const s = (item ?? {}) as Record<string, unknown>;
                return {
                  id: `sc_${Date.now()}_${i}`,
                  title: String(s.title ?? '').trim().slice(0, 48),
                  caption: String(s.caption ?? '').trim().slice(0, 120),
                  narration: String(s.narration ?? '').trim().slice(0, 180),
                  emoji: String(s.emoji ?? '✨').slice(0, 4),
                  durationSec: Math.max(2, Math.min(6, Number(s.durationSec) || 3)),
                };
              })
            : [];

          if (scenes.length > 0) {
            res.json({
              paletteId: String(parsed.paletteId ?? 'indigo'),
              scenes,
              engine: 'gemini',
            });
            return;
          }
        } catch {
          // Fall through to built-in storyboard
        }
        res.json({ ...generateFreeVisualPlan(safePrompt, 'video'), engine: 'builtin' });
        return;
      }

      // Poster blueprint
      try {
        const interaction = await createInteractionWithFallback(
          ai,
          FAST_MODELS,
          (model, { useThinking }) => ({
            model,
            input: `Design a visually striking school poster blueprint for ${safeGrade} about: "${safePrompt}". Include a short badge label (<= 3 words), a bold headline (<= 7 words), a warm subtitle (<= 14 words), exactly 3 short memorable bullet facts (<= 10 words each), one single emoji, and a paletteId from: indigo, teal, sunset, forest, berry, midnight.`,
            system_instruction:
              'You are a creative school graphic designer. Write crisp, inspiring, accurate poster copy.',
            ...(useThinking ? { generation_config: { thinking_level: 'low' as const } } : {}),
            response_format: {
              type: 'text' as const,
              mime_type: 'application/json' as const,
              schema: {
                type: 'object',
                properties: {
                  badge: { type: 'string' },
                  headline: { type: 'string' },
                  subtitle: { type: 'string' },
                  bullets: { type: 'array', items: { type: 'string' } },
                  emoji: { type: 'string' },
                  paletteId: { type: 'string' },
                },
                required: ['badge', 'headline', 'subtitle', 'bullets', 'emoji', 'paletteId'],
              },
            },
            store: false,
          })
        );

        const parsed = (extractJsonFromText(extractTextFromInteraction(interaction)) ?? {}) as Record<string, unknown>;
        res.json({
          badge: String(parsed.badge ?? 'STUDY NOTE').slice(0, 28),
          headline: String(parsed.headline ?? safePrompt).slice(0, 64),
          subtitle: String(parsed.subtitle ?? '').slice(0, 120),
          bullets: Array.isArray(parsed.bullets)
            ? parsed.bullets.slice(0, 3).map((b: unknown) => String(b).slice(0, 80))
            : [],
          emoji: String(parsed.emoji ?? '✨').slice(0, 4),
          paletteId: String(parsed.paletteId ?? 'indigo'),
          engine: 'gemini',
        });
        return;
      } catch {
        res.json({ ...generateFreeVisualPlan(safePrompt, 'poster'), engine: 'builtin' });
        return;
      }
    } catch {
      const { prompt = '', kind = 'poster' } = req.body ?? {};
      res.json({
        ...generateFreeVisualPlan(String(prompt), kind === 'video' ? 'video' : 'poster'),
        engine: 'builtin',
      });
    }
  });

  // Helper to cap slow AI media requests so image/video generation stays snappy
  const withMediaTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('media_timeout')), ms);
      promise.then(
        (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        (err) => {
          clearTimeout(timer);
          reject(err);
        }
      );
    });

  // Fast NEO Image Generator (rich layered SVG artwork via Gemini with minimal thinking + crisp built-in fallback)
  app.post('/api/ai/generate-image', async (req, res) => {
    try {
      const { prompt = '', style = 'illustrated', aspectRatio = '1:1' } = req.body ?? {};
      const safePrompt = String(prompt).trim().slice(0, 220);
      if (!safePrompt) {
        res.status(400).json({ error: 'Describe the image you want Mork to create.' });
        return;
      }
      const safeStyle = ALLOWED_ART_STYLES.has(String(style)) ? String(style) : 'illustrated';
      const safeRatio = ALLOWED_ASPECT_RATIOS.has(String(aspectRatio)) ? String(aspectRatio) : '1:1';
      const dims =
        safeRatio === '16:9'
          ? { w: 960, h: 540 }
          : safeRatio === '9:16'
            ? { w: 540, h: 960 }
            : { w: 720, h: 720 };

      const ai = getGeminiClient();
      if (!ai) {
        const fallback = generateFreeSvgArtwork(safePrompt, safeStyle, safeRatio);
        res.json({ ...fallback, style: safeStyle, aspectRatio: safeRatio, engine: 'builtin' });
        return;
      }

      try {
        const interaction = await withMediaTimeout(
          ai.interactions.create({
            model: FAST_MODELS[0],
            input: `Draw a detailed, stunning SVG illustration of: "${safePrompt}".\nStyle: ${safeStyle}. viewBox="0 0 ${dims.w} ${dims.h}" width="${dims.w}" height="${dims.h}".\nMust include: multi-stop sky/background gradient, radial lighting glow, at least 3 depth layers (far backdrop, main subject silhouette/forms, foreground accents/highlights), crisp curved paths/polygons, and a cohesive palette. Keep SVG concise and clean (no scripts, foreignObject, URLs, or text clutter). Output ONLY raw <svg>...</svg>.`,
            system_instruction:
              'You are a fast master vector illustrator. Return only valid, crisp, richly layered <svg>...</svg> markup with no markdown.',
            generation_config: { thinking_level: 'minimal' },
            store: false,
          } as InteractionParams),
          7500
        );

        const rawText = extractTextFromInteraction(interaction);
        const sanitized = sanitizeSvg(rawText);
        if (sanitized) {
          const title = safePrompt
            .split(/\s+/)
            .slice(0, 6)
            .join(' ')
            .replace(/\b\w/g, (c) => c.toUpperCase());
          res.json({
            svg: sanitized,
            title,
            caption: `NEO Artwork (${safeStyle}) · "${safePrompt}"`,
            style: safeStyle,
            aspectRatio: safeRatio,
            engine: 'gemini',
          });
          return;
        }
      } catch {
        // Fast fallback to rich multi-layer procedural SVG artwork
      }

      const fallback = generateFreeSvgArtwork(safePrompt, safeStyle, safeRatio);
      res.json({ ...fallback, style: safeStyle, aspectRatio: safeRatio, engine: 'builtin' });
    } catch {
      const { prompt = 'Dreamy Horizon', style = 'illustrated', aspectRatio = '1:1' } = req.body ?? {};
      const safeRatio = ALLOWED_ASPECT_RATIOS.has(String(aspectRatio)) ? String(aspectRatio) : '1:1';
      const fallback = generateFreeSvgArtwork(String(prompt), String(style), safeRatio);
      res.json({ ...fallback, style: String(style), aspectRatio: safeRatio, engine: 'builtin' });
    }
  });

  // Fast NEO Video Generator (animated storyboard plan via Gemini minimal thinking, rendered at 24fps WebM in-browser)
  app.post('/api/ai/generate-video', async (req, res) => {
    try {
      const { prompt = '', style = 'cinematic', aspectRatio = '9:16' } = req.body ?? {};
      const safePrompt = String(prompt).trim().slice(0, 220);
      if (!safePrompt) {
        res.status(400).json({ error: 'Describe the video you want Mork to create.' });
        return;
      }
      const safeStyle = ALLOWED_VIDEO_STYLES.has(String(style)) ? String(style) : 'cinematic';
      const safeRatio = ALLOWED_ASPECT_RATIOS.has(String(aspectRatio)) ? String(aspectRatio) : '9:16';

      const ai = getGeminiClient();
      if (!ai) {
        const fallback = generateFreeVideoStoryboard(safePrompt, safeStyle);
        res.json({ ...fallback, aspectRatio: safeRatio, engine: 'builtin' });
        return;
      }

      const allowedMotifs = new Set(['orbs', 'waves', 'stars', 'grid', 'rays']);
      try {
        const interaction = await withMediaTimeout(
          ai.interactions.create({
            model: FAST_MODELS[0],
            input: `Direct a punchy 4-scene animated video storyboard for: "${safePrompt}". Mood: ${safeStyle}.\nEach scene needs:\n- title (<= 4 words)\n- caption (<= 10 words, vivid)\n- narration (<= 14 words)\n- emoji (1 fitting emoji)\n- visualMotif (vary across scenes: orbs, waves, stars, grid, rays)\n- bgStart (deep hex color)\n- bgEnd (contrasting rich hex color)\n- accent (bright neon/gold hex color)\n- durationSec (integer 2)\nReturn JSON only.`,
            system_instruction:
              'You are a fast motion-graphics director. Craft 4 visually striking, cohesive scenes with varied motifs and cinematic color palettes.',
            generation_config: { thinking_level: 'minimal' },
            response_format: {
              type: 'text' as const,
              mime_type: 'application/json' as const,
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  scenes: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        title: { type: 'string' },
                        caption: { type: 'string' },
                        narration: { type: 'string' },
                        emoji: { type: 'string' },
                        visualMotif: { type: 'string' },
                        bgStart: { type: 'string' },
                        bgEnd: { type: 'string' },
                        accent: { type: 'string' },
                        durationSec: { type: 'integer' },
                      },
                      required: [
                        'title',
                        'caption',
                        'narration',
                        'emoji',
                        'visualMotif',
                        'bgStart',
                        'bgEnd',
                        'accent',
                        'durationSec',
                      ],
                    },
                  },
                },
                required: ['title', 'scenes'],
              },
            },
            store: false,
          } as InteractionParams),
          6000
        );

        const parsed = (extractJsonFromText(extractTextFromInteraction(interaction)) ?? {}) as Record<string, unknown>;
        const rawScenes = Array.isArray(parsed.scenes) ? parsed.scenes : [];
        const fallbackMotifs = ['stars', 'grid', 'waves', 'rays'];
        const scenes = rawScenes.slice(0, 4).map((item: unknown, i: number) => {
          const s = (item ?? {}) as Record<string, unknown>;
          const motif = String(s.visualMotif ?? fallbackMotifs[i % fallbackMotifs.length]);
          return {
            id: `nv_${Date.now()}_${i}`,
            title: String(s.title ?? `Scene ${i + 1}`).trim().slice(0, 48),
            caption: String(s.caption ?? '').trim().slice(0, 120),
            narration: String(s.narration ?? '').trim().slice(0, 180),
            emoji: String(s.emoji ?? '✨').slice(0, 4),
            visualMotif: allowedMotifs.has(motif) ? motif : fallbackMotifs[i % fallbackMotifs.length],
            bgStart: sanitizeColorHex(s.bgStart, '#1e1b4b'),
            bgEnd: sanitizeColorHex(s.bgEnd, '#0d9488'),
            accent: sanitizeColorHex(s.accent, '#fbbf24'),
            durationSec: 2,
          };
        });

        if (scenes.length >= 2) {
          res.json({
            title: String(parsed.title ?? safePrompt).trim().slice(0, 60),
            style: safeStyle,
            aspectRatio: safeRatio,
            scenes,
            engine: 'gemini',
          });
          return;
        }
      } catch {
        // Fast fallback to built-in storyboard
      }

      const fallback = generateFreeVideoStoryboard(safePrompt, safeStyle);
      res.json({ ...fallback, aspectRatio: safeRatio, engine: 'builtin' });
    } catch {
      const { prompt = 'Your Creative Story', style = 'cinematic', aspectRatio = '9:16' } = req.body ?? {};
      const safeRatio = ALLOWED_ASPECT_RATIOS.has(String(aspectRatio)) ? String(aspectRatio) : '9:16';
      const fallback = generateFreeVideoStoryboard(String(prompt), String(style));
      res.json({ ...fallback, aspectRatio: safeRatio, engine: 'builtin' });
    }
  });

  // ---------- Two-Host AI Study Podcast Generator (Free Models) ----------
  app.post('/api/ai/podcast', async (req, res) => {
    const rawTopic = String(req.body?.topic ?? '').trim().slice(0, 1200);
    if (!rawTopic) {
      res.status(400).json({ error: 'Please provide a topic or study notes.' });
      return;
    }

    const fallbackEpisode = {
      title: rawTopic.slice(0, 48),
      lines: [
        { speaker: 'Alex', text: `Quick breakdown of ${rawTopic.slice(0, 50)}. What's the one thing people usually miss?` },
        { speaker: 'Maya', text: `They memorize definitions before understanding the simple cause-and-effect behind it.` },
        { speaker: 'Alex', text: `Right — once you see the moving parts, the rest basically explains itself.` },
        { speaker: 'Maya', text: `Exactly. Think of it as three steps: what starts it, what changes, and what comes out.` },
        { speaker: 'Alex', text: `Clean. Best way to test yourself tonight? Explain those three steps in one breath without notes.` },
        { speaker: 'Maya', text: `If you can do that, you're set for the quiz.` },
      ],
    };

    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.json(fallbackEpisode);
        return;
      }
      const interaction = await createInteractionWithFallback(ai, FAST_MODELS, (model) => ({
        model,
        store: false,
        system_instruction:
          'Write a crisp, smart, natural 2-host audio explainer between Alex and Maya. ZERO emojis, ZERO markdown, NO cheesy intros ("Hey everyone welcome back!"), NO cringe jokes, NO filler words. Keep each turn short (1-2 sharp sentences, like a real modern science/tech brief). Return ONLY valid JSON: {"title": string, "lines": [{"speaker": "Alex" | "Maya", "text": string}]} with 8 crisp turns.',
        input: `Create a sharp, genuinely informative 2-host mini-brief about:\n${rawTopic}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              lines: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    speaker: { type: 'string' },
                    text: { type: 'string' },
                  },
                  required: ['speaker', 'text'],
                },
              },
            },
            required: ['title', 'lines'],
          },
        },
      }));
      const parsed = (extractJsonFromText(extractTextFromInteraction(interaction)) ?? {}) as {
        title?: string;
        lines?: Array<{ speaker?: string; text?: string }>;
      };
      const cleanLines = (Array.isArray(parsed.lines) ? parsed.lines : [])
        .slice(0, 14)
        .map((l, i) => ({
          speaker: l.speaker === 'Maya' || (l.speaker !== 'Alex' && i % 2 === 1) ? 'Maya' : 'Alex',
          text: String(l.text ?? '').trim().slice(0, 320),
        }))
        .filter((l) => l.text.length > 0);
      if (cleanLines.length >= 4) {
        res.json({ title: String(parsed.title || rawTopic).slice(0, 60), lines: cleanLines });
        return;
      }
      res.json(fallbackEpisode);
    } catch {
      res.json(fallbackEpisode);
    }
  });

  // ---------- MindVerse Constellation Auto-Weave (Free Models) ----------
  app.post('/api/ai/mindverse', async (req, res) => {
    const rawPrompt = String(req.body?.prompt ?? '').trim().slice(0, 200);
    if (!rawPrompt) {
      res.status(400).json({ error: 'Prompt required.' });
      return;
    }

    const allowedClusters = new Set(['science', 'coding', 'dreams', 'creativity', 'life', 'history']);
    const fallback = {
      insight: `Breaking "${rawPrompt.slice(0, 40)}" into small connected stars turns overwhelm into momentum.`,
      nodes: [
        { label: 'Core Idea', note: `Clarify the #1 outcome you want from ${rawPrompt.slice(0, 40)}.`, cluster: 'dreams' },
        { label: 'First Sprint', note: 'Start with one focused 25-minute action today.', cluster: 'life' },
        { label: 'Deep Craft', note: 'Study how the best thinkers approach this problem.', cluster: 'science' },
        { label: 'Build Demo', note: 'Turn the theory into something tangible you can test.', cluster: 'coding' },
        { label: 'Story Angle', note: 'Explain your progress creatively so others remember it.', cluster: 'creativity' },
      ],
    };

    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.json(fallback);
        return;
      }
      const interaction = await createInteractionWithFallback(ai, FAST_MODELS, (model) => ({
        model,
        store: false,
        system_instruction:
          'You generate connected knowledge constellation stars for MindVerse. Return ONLY valid JSON with an inspiring one-sentence wildcard insight and 5 distinct nodes (label max 20 chars, crisp 1-sentence note, cluster in: science|coding|dreams|creativity|life|history).',
        input: `Weave a 5-star constellation exploring: ${rawPrompt}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              insight: { type: 'string' },
              nodes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    note: { type: 'string' },
                    cluster: { type: 'string' },
                  },
                  required: ['label', 'note', 'cluster'],
                },
              },
            },
            required: ['insight', 'nodes'],
          },
        },
      }));
      const parsed = (extractJsonFromText(extractTextFromInteraction(interaction)) ?? {}) as {
        insight?: string;
        nodes?: Array<{ label?: string; note?: string; cluster?: string }>;
      };
      const nodes = (Array.isArray(parsed.nodes) ? parsed.nodes : [])
        .slice(0, 5)
        .map((n) => ({
          label: String(n.label ?? 'Star').trim().slice(0, 24),
          note: String(n.note ?? '').trim().slice(0, 180),
          cluster: allowedClusters.has(String(n.cluster)) ? String(n.cluster) : 'dreams',
        }))
        .filter((n) => n.label.length > 0);
      if (nodes.length >= 3) {
        res.json({
          insight: String(parsed.insight ?? fallback.insight).trim().slice(0, 200),
          nodes,
        });
        return;
      }
      res.json(fallback);
    } catch {
      res.json(fallback);
    }
  });

  // ---------- QuickDeck Smart Study Pack (Free Models) ----------
  app.post('/api/ai/quickdeck', async (req, res) => {
    const rawTopic = String(req.body?.topic ?? '').trim().slice(0, 400);
    if (!rawTopic) {
      res.status(400).json({ error: 'Please enter a topic or concept.' });
      return;
    }

    const fallbackDeck = {
      title: rawTopic.slice(0, 48),
      summary: `${rawTopic} comes down to understanding its core cause, main steps, and how you apply it in real problems.`,
      cards: [
        { front: `What is ${rawTopic.slice(0, 32)}?`, back: 'The core idea broken down into simple cause and effect.' },
        { front: 'Why does it matter?', back: 'It connects directly to real-world systems and exam fundamentals.' },
        { front: 'Key mistake to avoid', back: 'Memorizing labels without understanding how each step leads to the next.' },
        { front: 'Fast memory tip', back: 'Summarize the entire topic out loud in two short sentences.' },
        { front: 'Quick self-check', back: 'Can you give one everyday example from memory?' },
      ],
      quiz: [
        {
          question: `What is the best first step when learning ${rawTopic.slice(0, 28)}?`,
          options: ['Grasp the core concept', 'Skip straight to memorizing', 'Ignore examples', 'Guess blindly'],
          answerIndex: 0,
        },
        {
          question: 'Which habit proves you actually understand a topic?',
          options: ['Re-reading silently once', 'Explaining it simply in your own words', 'Highlighting everything', 'Copying notes verbatim'],
          answerIndex: 1,
        },
      ],
    };

    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.json(fallbackDeck);
        return;
      }
      const interaction = await createInteractionWithFallback(ai, FAST_MODELS, (model) => ({
        model,
        store: false,
        system_instruction:
          'Generate a simple, ultra-clear study deck. Return ONLY valid JSON: {"title": string, "summary": string (max 2 sentences), "cards": [{"front": string, "back": string}] (5 crisp cards), "quiz": [{"question": string, "options": [string,string,string,string], "answerIndex": 0-3}] (3 questions)}. No jargon or fluff.',
        input: `Create a clean, useful QuickDeck for: ${rawTopic}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              cards: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { front: { type: 'string' }, back: { type: 'string' } },
                  required: ['front', 'back'],
                },
              },
              quiz: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    answerIndex: { type: 'integer' },
                  },
                  required: ['question', 'options', 'answerIndex'],
                },
              },
            },
            required: ['title', 'summary', 'cards', 'quiz'],
          },
        },
      }));
      const parsed = (extractJsonFromText(extractTextFromInteraction(interaction)) ?? {}) as {
        title?: string;
        summary?: string;
        cards?: Array<{ front?: string; back?: string }>;
        quiz?: Array<{ question?: string; options?: string[]; answerIndex?: number }>;
      };
      const cards = (Array.isArray(parsed.cards) ? parsed.cards : [])
        .slice(0, 6)
        .map((c) => ({
          front: String(c.front ?? '').trim().slice(0, 140),
          back: String(c.back ?? '').trim().slice(0, 260),
        }))
        .filter((c) => c.front && c.back);
      const quiz = (Array.isArray(parsed.quiz) ? parsed.quiz : [])
        .slice(0, 4)
        .map((q) => ({
          question: String(q.question ?? '').trim().slice(0, 180),
          options: Array.isArray(q.options) ? q.options.slice(0, 4).map((o) => String(o).slice(0, 80)) : [],
          answerIndex: Math.min(3, Math.max(0, Number(q.answerIndex ?? 0))),
        }))
        .filter((q) => q.question && q.options.length === 4);

      if (cards.length >= 3) {
        res.json({
          title: String(parsed.title || rawTopic).slice(0, 60),
          summary: String(parsed.summary || fallbackDeck.summary).slice(0, 260),
          cards,
          quiz: quiz.length > 0 ? quiz : fallbackDeck.quiz,
        });
        return;
      }
      res.json(fallbackDeck);
    } catch {
      res.json(fallbackDeck);
    }
  });

  // ---------- Free Gemini Cloud Neural TTS (Indian & Global Languages) ----------
  app.post('/api/ai/tts', async (req, res) => {
    const rawText = String(req.body?.text ?? '').trim().slice(0, 900);
    const language = String(req.body?.language ?? 'English').trim();
    const voicePref = String(req.body?.voice ?? 'Kore').trim();
    const allowedVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
    const voice = allowedVoices.has(voicePref) ? voicePref : 'Kore';

    if (!rawText) {
      res.status(400).json({ error: 'Text is required for TTS.' });
      return;
    }

    const audioAi = getAudioGeminiClient();
    if (!audioAi) {
      res.json({ fallback: true, audioBase64: null });
      return;
    }

    const bcp47 = resolveServerBcp47(language, rawText);
    try {
      const interaction = (await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: rawText,
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Warm, expressive, natural human conversational voice with clear pronunciation',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: bcp47, voice }],
        },
        store: false,
      } as Parameters<GoogleGenAI['interactions']['create']>[0])) as unknown as {
        output_audio?: { data?: string; mime_type?: string };
        steps?: Array<{
          type?: string;
          content?: Array<{ type?: string; data?: string; mime_type?: string }>;
        }>;
      };

      let audioBase64 = interaction.output_audio?.data ?? '';
      let mimeType = interaction.output_audio?.mime_type || 'audio/wav';
      if (!audioBase64 && Array.isArray(interaction.steps)) {
        for (const step of interaction.steps) {
          for (const block of step.content ?? []) {
            if (block.type === 'audio' && typeof block.data === 'string' && block.data.length > 0) {
              audioBase64 = block.data;
              if (block.mime_type) mimeType = block.mime_type;
              break;
            }
          }
          if (audioBase64) break;
        }
      }

      if (!audioBase64) {
        res.json({ fallback: true, audioBase64: null, bcp47 });
        return;
      }

      res.json({ audioBase64, mimeType, bcp47, fallback: false });
    } catch {
      res.json({ fallback: true, audioBase64: null, bcp47 });
    }
  });

  // ---------- Free Gemini Audio Transcription (Mic Clip Fallback) ----------
  app.post('/api/ai/transcribe', async (req, res) => {
    try {
      const audioBase64 = String(req.body?.audioBase64 ?? '').trim();
      const rawMime = String(req.body?.mimeType ?? 'audio/webm').split(';')[0].trim().toLowerCase();
      const language = String(req.body?.language ?? 'English').trim().slice(0, 32);
      const allowedAudioMimes = new Set([
        'audio/webm',
        'audio/mp4',
        'audio/ogg',
        'audio/wav',
        'audio/mpeg',
        'audio/aac',
      ]);
      const safeMime = allowedAudioMimes.has(rawMime) ? rawMime : 'audio/webm';

      if (!audioBase64 || audioBase64.length > 8_000_000) {
        res.status(400).json({ error: 'Valid audio clip is required.' });
        return;
      }

      const audioAi = getAudioGeminiClient();
      if (!audioAi) {
        res.status(503).json({ error: 'Voice transcription requires Gemini Free AI connection.' });
        return;
      }

      const bcp47 = resolveServerBcp47(language);
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: safeMime,
          },
          {
            type: 'text',
            text: `Transcribe the spoken audio accurately (language hint: ${language} / ${bcp47}). Output ONLY the clean spoken transcript with no commentary.`,
          },
        ],
        store: false,
      } as Parameters<GoogleGenAI['interactions']['create']>[0]);

      const text = extractTextFromInteraction(interaction).trim();
      res.json({ text, bcp47 });
    } catch (err) {
      res.status(500).json({ error: cleanAiErrorMessage(err) });
    }
  });

  // ---------- Scrypt (N=2^15, r=8, p=1) + AES-256-GCM + Constant-Time Token Endpoints ----------
  app.post('/api/crypto/encrypt', async (req, res) => {
    try {
      const plaintext = String(req.body?.plaintext ?? '');
      const passphrase = String(req.body?.passphrase ?? '');
      if (!plaintext || plaintext.length > 20_000) {
        res.status(400).json({ error: 'Plaintext must be between 1 and 20,000 characters.' });
        return;
      }
      if (passphrase.length < 4 || passphrase.length > 200) {
        res.status(400).json({ error: 'Passphrase must be 4–200 characters.' });
        return;
      }
      const bundle = await encryptPayload(Buffer.from(plaintext, 'utf8'), passphrase);
      res.json(bundle);
    } catch {
      res.status(500).json({ error: 'Encryption failed.' });
    }
  });

  app.post('/api/crypto/decrypt', async (req, res) => {
    try {
      const bundle = req.body?.bundle as Partial<EncryptedBundle> | undefined;
      const passphrase = String(req.body?.passphrase ?? '');
      if (
        !bundle ||
        typeof bundle.salt !== 'string' ||
        typeof bundle.nonce !== 'string' ||
        typeof bundle.ciphertext !== 'string'
      ) {
        res.status(400).json({ error: 'Valid encrypted bundle required.' });
        return;
      }
      if (passphrase.length < 4 || passphrase.length > 200) {
        res.status(400).json({ error: 'Passphrase required.' });
        return;
      }
      const plainBuf = await decryptPayload(
        { salt: bundle.salt, nonce: bundle.nonce, ciphertext: bundle.ciphertext },
        passphrase
      );
      res.json({ plaintext: plainBuf.toString('utf8') });
    } catch {
      res.status(400).json({ error: 'Decryption failed — wrong passphrase or modified ciphertext.' });
    }
  });

  app.post('/api/crypto/verify-token', (req, res) => {
    const provided = String(req.body?.provided ?? '');
    const expected = String(req.body?.expected ?? '');
    if (!provided || !expected || provided.length > 512 || expected.length > 512) {
      res.status(400).json({ error: 'Token values required.' });
      return;
    }
    res.json({ match: constantTimeTokenCheck(provided, expected) });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const raceWss = new WebSocketServer({ noServer: true });

  interface RacePlayerState {
    uid: string;
    name: string;
    carColor: string;
    ready: boolean;
    x: number;
    y: number;
    z: number;
    yaw: number;
    speed: number;
    lap: number;
    progress: number;
    finishedAtMs: number;
    nitro: boolean;
    ws: WebSocket;
  }

  interface RaceRoom {
    id: string;
    status: 'lobby' | 'countdown' | 'racing' | 'finished';
    countdownEndMs: number;
    laps: number;
    players: Map<string, RacePlayerState>;
  }

  const raceRooms = new Map<string, RaceRoom>();

  const serializeRoom = (room: RaceRoom) => ({
    type: 'room_state',
    roomId: room.id,
    status: room.status,
    countdownEndMs: room.countdownEndMs,
    laps: room.laps,
    players: Array.from(room.players.values()).map((p) => ({
      uid: p.uid,
      name: p.name,
      carColor: p.carColor,
      ready: p.ready,
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      speed: p.speed,
      lap: p.lap,
      progress: p.progress,
      finishedAtMs: p.finishedAtMs,
      nitro: p.nitro,
    })),
  });

  const broadcastToRoom = (room: RaceRoom, payload: unknown, exceptUid?: string) => {
    const raw = JSON.stringify(payload);
    for (const p of room.players.values()) {
      if (exceptUid && p.uid === exceptUid) continue;
      if (p.ws.readyState === WebSocket.OPEN) {
        p.ws.send(raw);
      }
    }
  };

  raceWss.on('connection', (ws) => {
    let joinedRoomId = '';
    let joinedUid = '';

    ws.on('message', (data) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(data)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');
      if (type === 'join') {
        const roomId = String(msg.roomId || 'race-public').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'race-public';
        const uid = String(msg.uid || '').slice(0, 64);
        if (!uid) return;
        const name = String(msg.name || 'Racer').slice(0, 32);
        const carColor = String(msg.carColor || '#ef4444').slice(0, 16);
        const reqLaps = Math.max(1, Math.min(5, Math.round(Number(msg.laps) || 3)));

        if (joinedRoomId && joinedRoomId !== roomId) {
          const prev = raceRooms.get(joinedRoomId);
          if (prev) {
            prev.players.delete(joinedUid);
            if (prev.players.size === 0) raceRooms.delete(joinedRoomId);
            else broadcastToRoom(prev, serializeRoom(prev));
          }
        }

        let room = raceRooms.get(roomId);
        if (!room) {
          room = {
            id: roomId,
            status: 'lobby',
            countdownEndMs: 0,
            laps: reqLaps,
            players: new Map(),
          };
          raceRooms.set(roomId, room);
        }

        joinedRoomId = roomId;
        joinedUid = uid;
        room.players.set(uid, {
          uid,
          name,
          carColor,
          ready: true,
          x: 0,
          y: 0,
          z: 0,
          yaw: 0,
          speed: 0,
          lap: 1,
          progress: 0,
          finishedAtMs: 0,
          nitro: false,
          ws,
        });

        broadcastToRoom(room, serializeRoom(room));
        return;
      }

      const room = raceRooms.get(joinedRoomId);
      if (!room || !joinedUid) return;
      const player = room.players.get(joinedUid);
      if (!player) return;

      if (type === 'toggle_ready') {
        player.ready = Boolean(msg.ready);
        if (typeof msg.carColor === 'string') player.carColor = msg.carColor.slice(0, 16);
        broadcastToRoom(room, serializeRoom(room));
      } else if (type === 'start_race') {
        const reqLaps = Math.max(1, Math.min(5, Math.round(Number(msg.laps) || room.laps)));
        room.laps = reqLaps;
        room.status = 'countdown';
        room.countdownEndMs = Date.now() + 3300;
        for (const p of room.players.values()) {
          p.lap = 1;
          p.progress = 0;
          p.finishedAtMs = 0;
          p.speed = 0;
        }
        broadcastToRoom(room, serializeRoom(room));
        setTimeout(() => {
          const cur = raceRooms.get(room.id);
          if (cur && cur.status === 'countdown') {
            cur.status = 'racing';
            broadcastToRoom(cur, serializeRoom(cur));
          }
        }, 3350);
      } else if (type === 'reset_lobby') {
        room.status = 'lobby';
        room.countdownEndMs = 0;
        for (const p of room.players.values()) {
          p.lap = 1;
          p.progress = 0;
          p.finishedAtMs = 0;
          p.speed = 0;
        }
        broadcastToRoom(room, serializeRoom(room));
      } else if (type === 'telemetry') {
        player.x = Number(msg.x) || 0;
        player.y = Number(msg.y) || 0;
        player.z = Number(msg.z) || 0;
        player.yaw = Number(msg.yaw) || 0;
        player.speed = Number(msg.speed) || 0;
        player.lap = Math.max(1, Math.round(Number(msg.lap) || 1));
        player.progress = Number(msg.progress) || 0;
        player.nitro = Boolean(msg.nitro);
        if (Number(msg.finishedAtMs) > 0 && player.finishedAtMs === 0) {
          player.finishedAtMs = Number(msg.finishedAtMs);
        }
        broadcastToRoom(
          room,
          {
            type: 'player_telemetry',
            uid: player.uid,
            name: player.name,
            carColor: player.carColor,
            x: player.x,
            y: player.y,
            z: player.z,
            yaw: player.yaw,
            speed: player.speed,
            lap: player.lap,
            progress: player.progress,
            finishedAtMs: player.finishedAtMs,
            nitro: player.nitro,
          },
          player.uid
        );
      }
    });

    ws.on('close', () => {
      if (!joinedRoomId || !joinedUid) return;
      const room = raceRooms.get(joinedRoomId);
      if (!room) return;
      room.players.delete(joinedUid);
      if (room.players.size === 0) {
        raceRooms.delete(joinedRoomId);
      } else {
        broadcastToRoom(room, serializeRoom(room));
      }
    });
  });

  server.on('upgrade', (req, socket, head) => {
    const urlPath = (req.url || '').split('?')[0];
    if (urlPath === '/ws/race') {
      raceWss.handleUpgrade(req, socket, head, (ws) => {
        raceWss.emit('connection', ws, req);
      });
    } else if (urlPath.startsWith('/ws/')) {
      socket.destroy();
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`MADSSAPP server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MADSSAPP server:', err);
  process.exit(1);
});
