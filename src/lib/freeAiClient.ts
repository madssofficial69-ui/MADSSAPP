import { isAiCustomizationAttempt, isCustomizationUnlocked, CUSTOMIZATION_LOCKED_REPLY } from './customizationLock';

export interface ClientQuizQuestion {
  id: string;
  subject: string;
  grade: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ClientFlashcard {
  id: string;
  front: string;
  back: string;
  hint?: string;
}

export interface ClientVideoScene {
  id: string;
  title: string;
  caption: string;
  narration: string;
  emoji: string;
  visualMotif: 'orbs' | 'waves' | 'stars' | 'grid' | 'rays';
  bgStart: string;
  bgEnd: string;
  accent: string;
  durationSec: number;
}

interface ConceptEntry {
  keys: string[];
  title: string;
  subject: string;
  answer: string;
  quiz?: { q: string; opts: string[]; ans: number; why: string };
}

const CLIENT_CONCEPTS: ConceptEntry[] = [
  {
    keys: ['photosynthesis', 'chlorophyll', 'chloroplast'],
    title: 'Photosynthesis',
    subject: 'Biology',
    answer:
      '**Photosynthesis** is how green plants turn sunlight, water (H₂O), and carbon dioxide (CO₂) into glucose (food) and oxygen (O₂).\n\n• **Equation:** `6CO₂ + 6H₂O + Sunlight → C₆H₁₂O₆ + 6O₂`\n• **Where:** Inside **chloroplasts** using green pigment **chlorophyll**.\n• **Why it matters:** Produces oxygen for life and stores solar energy in sugars.',
    quiz: {
      q: 'Which gas is released as a byproduct of photosynthesis?',
      opts: ['Carbon Dioxide (CO₂)', 'Oxygen (O₂)', 'Nitrogen (N₂)', 'Methane (CH₄)'],
      ans: 1,
      why: 'Plants take in CO₂ and water and release O₂ gas.',
    },
  },
  {
    keys: ['mitochondria', 'atp', 'cellular respiration', 'respiration'],
    title: 'Mitochondria & Cellular Respiration',
    subject: 'Biology',
    answer:
      '**Mitochondria** are the powerhouse organelles of eukaryotic cells, converting glucose and oxygen into usable energy (**ATP**).\n\n• **Formula:** `C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP Energy`\n• **Stages:** Glycolysis → Krebs Cycle → Electron Transport Chain.',
    quiz: {
      q: 'Which molecule stores usable cellular energy produced by mitochondria?',
      opts: ['DNA', 'ATP', 'Starch', 'Chlorophyll'],
      ans: 1,
      why: 'ATP (Adenosine Triphosphate) is the main energy currency of the cell.',
    },
  },
  {
    keys: ['dna', 'rna', 'gene', 'double helix', 'nucleotide'],
    title: 'DNA & Genetics',
    subject: 'Biology',
    answer:
      '**DNA** (Deoxyribonucleic Acid) is the double-helix molecule carrying hereditary instructions.\n\n• **Base Pairing:** Adenine (**A**) ↔ Thymine (**T**), Cytosine (**C**) ↔ Guanine (**G**).\n• **Flow:** `DNA → RNA (Transcription) → Protein (Translation)`.',
    quiz: {
      q: 'In DNA, Adenine (A) always pairs with which nitrogen base?',
      opts: ['Guanine (G)', 'Cytosine (C)', 'Thymine (T)', 'Uracil (U)'],
      ans: 2,
      why: 'In DNA, A pairs with T via two hydrogen bonds, while C pairs with G.',
    },
  },
  {
    keys: ['newton', 'force', 'inertia', 'acceleration', 'momentum', 'gravity', 'kinematics'],
    title: "Newton's Laws of Motion",
    subject: 'Physics',
    answer:
      "**Newton's Three Laws** explain how forces change motion:\n\n1. **Inertia:** Objects stay at rest or in constant motion unless acted on by a net force.\n2. **Acceleration:** `F = m × a` (Force = mass × acceleration, measured in Newtons N).\n3. **Action–Reaction:** Every force has an equal and opposite reaction force.",
    quiz: {
      q: 'A 5 kg object accelerates at 4 m/s². What net force acts on it?',
      opts: ['9 N', '1.25 N', '20 N', '40 N'],
      ans: 2,
      why: 'By F = m × a, Force = 5 kg × 4 m/s² = 20 N.',
    },
  },
  {
    keys: ['ohm', 'voltage', 'current', 'resistance', 'circuit', 'electricity'],
    title: "Ohm's Law & Circuits",
    subject: 'Physics',
    answer:
      "**Ohm's Law** links voltage, current, and resistance:\n\n• **Formula:** `V = I × R` (Volts = Amperes × Ohms)\n• **Series circuit:** Same current through every component; resistances add.\n• **Parallel circuit:** Same voltage across branches; total resistance drops.",
    quiz: {
      q: 'If current is 3 A through a 6 Ω resistor, what is the voltage?',
      opts: ['2 V', '9 V', '18 V', '0.5 V'],
      ans: 2,
      why: 'V = I × R = 3 A × 6 Ω = 18 V.',
    },
  },
  {
    keys: ['acid', 'base', 'ph', 'neutralization', 'chemistry', 'atom', 'electron', 'periodic'],
    title: 'Acids, Bases & Atomic Structure',
    subject: 'Chemistry',
    answer:
      '• **pH Scale (0–14):** pH < 7 is **acidic** (H⁺ donors), pH = 7 is **neutral**, pH > 7 is **basic/alkaline** (OH⁻).\n• **Neutralization:** `Acid + Base → Salt + Water`.\n• **Atoms:** Protons (+) and Neutrons (0) sit in the nucleus; Electrons (−) orbit in shells.',
    quiz: {
      q: 'What is the pH of pure neutral water at 25 °C?',
      opts: ['0', '5', '7', '14'],
      ans: 2,
      why: 'Pure water sits cleanly at pH 7 on the 0–14 scale.',
    },
  },
  {
    keys: ['pythagoras', 'pythagorean', 'hypotenuse', 'quadratic', 'algebra', 'fraction', 'trigonometry'],
    title: 'Algebra & Geometry Core Formulas',
    subject: 'Math',
    answer:
      '• **Pythagorean Theorem:** `a² + b² = c²` for any right triangle.\n• **Quadratic Formula:** `x = (−b ± √(b² − 4ac)) / 2a`.\n• **Slope-Intercept Line:** `y = mx + b` (m = slope, b = y-intercept).',
    quiz: {
      q: 'In a right triangle with legs 6 cm and 8 cm, how long is the hypotenuse?',
      opts: ['10 cm', '12 cm', '14 cm', '48 cm'],
      ans: 0,
      why: '6² + 8² = 36 + 64 = 100, and √100 = 10 cm.',
    },
  },
  {
    keys: ['javascript', 'python', 'html', 'css', 'react', 'typescript', 'algorithm', 'coding', 'binary'],
    title: 'Computer Science & Coding',
    subject: 'Coding',
    answer:
      '• **Variables & Types:** Store strings, numbers, booleans, arrays, and objects cleanly.\n• **Control Flow:** Use `if/else` for branching and loops (`for`/`while`) for repetition.\n• **Complexity:** Binary search runs in **O(log n)** time on sorted data vs **O(n)** linear scan.',
    quiz: {
      q: 'Which time complexity describes binary search on a sorted array?',
      opts: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
      ans: 1,
      why: 'Binary search halves the remaining search space on every comparison: O(log n).',
    },
  },
];

function safeEvalArithmetic(expr: string): number | null {
  const cleaned = expr.replace(/[×x]/gi, '*').replace(/÷/g, '/').replace(/\^/g, '**').trim();
  if (!/^[0-9+\-*/().\s*]+$/.test(cleaned)) return null;
  if (cleaned.length > 64) return null;
  try {
    const fn = new Function(`"use strict"; return (${cleaned});`);
    const val = fn();
    if (typeof val === 'number' && Number.isFinite(val)) {
      return Math.round(val * 1000000) / 1000000;
    }
    return null;
  } catch {
    return null;
  }
}

function trySolveMathPrompt(prompt: string): string | null {
  const low = prompt.toLowerCase().trim();

  // Linear equation: 2x + 5 = 13
  const lin = low.replace(/\s+/g, '').match(/^(-?\d*)x([+-]\d+)?=(-?\d+)$/);
  if (lin) {
    const a = lin[1] === '' || lin[1] === '+' ? 1 : lin[1] === '-' ? -1 : Number(lin[1]);
    const b = lin[2] ? Number(lin[2]) : 0;
    const c = Number(lin[3]);
    if (a !== 0) {
      const x = Math.round(((c - b) / a) * 10000) / 10000;
      return `Let's solve step by step:\n1. Start with \`${a}x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} = ${c}\`\n2. Isolate the x-term: \`${a}x = ${c - b}\`\n3. Divide both sides by ${a}: **x = ${x}**`;
    }
  }

  // Percentage: "15% of 240"
  const pct = low.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/);
  if (pct) {
    const p = Number(pct[1]);
    const base = Number(pct[2]);
    const ans = Math.round(((p / 100) * base) * 10000) / 10000;
    return `• Convert ${p}% to a decimal: \`${p / 100}\`\n• Multiply by ${base}: \`${p / 100} × ${base} = ${ans}\`\n• Answer: **${ans}**`;
  }

  // Direct expression embedded in prompt
  const exprMatch = prompt.match(/(?:what is|solve|calculate|compute|=)?\s*([0-9]+(?:\.[0-9]+)?(?:\s*[+\-*/×÷^]\s*[0-9]+(?:\.[0-9]+)?)+)/i);
  if (exprMatch) {
    const res = safeEvalArithmetic(exprMatch[1]);
    if (res !== null) {
      return `Calculated cleanly:\n\`${exprMatch[1].trim()} = ${res}\`\n\n**Answer:** **${res}**`;
    }
  }

  return null;
}

export function generateClientAiReply(prompt: string, opts?: { buddyName?: string; mode?: string }): string {
  const clean = prompt.trim();
  const buddy = opts?.buddyName || 'Mork';

  if (!isCustomizationUnlocked() && isAiCustomizationAttempt(clean)) {
    return CUSTOMIZATION_LOCKED_REPLY;
  }

  if (!clean) {
    return `Hey! I'm **${buddy}**. Ask me any Math, Physics, Chemistry, Biology, or Coding question, or request a study plan!`;
  }

  const mathAns = trySolveMathPrompt(clean);
  if (mathAns) return mathAns;

  const low = clean.toLowerCase();

  // Greeting / small talk
  if (/^(hi|hello|hey|yo|sup|good morning|good evening|who are you|what is your name)\b/.test(low)) {
    return `Hey there! I'm **${buddy}**, your free AI study & lab companion inside MADSSAPP. Ask me to explain any science concept, solve equations step by step, review essays, or quiz you!`;
  }

  // Match known concept library
  for (const c of CLIENT_CONCEPTS) {
    if (c.keys.some((k) => low.includes(k))) {
      return `### ${c.title} (${c.subject})\n\n${c.answer}\n\nWant a 5-question practice quiz or flashcards on **${c.title}**? Switch to Quiz Maker or Flashcards anytime!`;
    }
  }

  // Essay / summary / study plan helper
  if (/\b(plan|schedule|timetable|study routine|exam prep)\b/.test(low)) {
    return `Here is a focused **3-Step Study Sprint** for your topic:\n\n1. **Minute 0–15 (Active Recall):** Write down 3 key ideas from memory without looking at notes.\n2. **Minute 15–35 (Practice):** Solve 5 problems or run a Quiz Maker round on weak areas.\n3. **Minute 35–45 (Teach Back):** Explain the concept aloud in simple words to lock it into memory!`;
  }

  // General structured explanation
  const topicWords = clean.replace(/^(explain|what is|define|tell me about|how does|why does)\s+/i, '').slice(0, 70);
  return `Here's a clear breakdown of **${topicWords}**:\n\n• **Core Principle:** Break ${topicWords} down into its main inputs, active process, and measurable outcome.\n• **How to Verify:** Test a concrete example with real numbers or observe the cause-and-effect step in the Science Lab.\n• **Exam Tip:** Always state definitions with units or formulas (` + '`V = I×R`, `F = m×a`, `ATP`' + `) and check boundary cases.\n\nAsk a follow-up question to go deeper into any step!`;
}

function shuffleWithCorrect(correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = Array.from(new Set([correct, ...distractors])).slice(0, 4);
  while (unique.length < 4) unique.push(`Option ${unique.length + 1}`);
  const arr = [...unique].sort(() => Math.random() - 0.5);
  return { options: arr, correctIndex: Math.max(0, arr.indexOf(correct)) };
}

export function generateClientFreeQuiz(
  subject: string,
  grade: string,
  topic: string,
  count = 5,
  excludeQuestions: string[] = []
): ClientQuizQuestion[] {
  const excluded = new Set(excludeQuestions.map((s) => s.trim().toLowerCase()));
  const out: ClientQuizQuestion[] = [];
  const subjLow = subject.toLowerCase();

  // Procedural generator for STEM variety
  let guard = 0;
  while (out.length < Math.min(count, 3) && guard < 18) {
    guard++;
    const id = `cquiz_${Date.now()}_${guard}`;
    let q: ClientQuizQuestion | null = null;
    if (/math/.test(subjLow)) {
      const a = 3 + Math.floor(Math.random() * 14);
      const b = 4 + Math.floor(Math.random() * 15);
      const ans = a * b + a;
      const { options, correctIndex } = shuffleWithCorrect(String(ans), [String(ans + b), String(ans - 2), String(a * b)]);
      q = { id, subject, grade, question: `Evaluate ${a} × ${b} + ${a}:`, options, correctIndex, explanation: `Multiply first (${a}×${b}=${a * b}), then add ${a} = ${ans}.` };
    } else if (/physics/.test(subjLow)) {
      const m = 2 + Math.floor(Math.random() * 9);
      const a = 3 + Math.floor(Math.random() * 8);
      const f = m * a;
      const { options, correctIndex } = shuffleWithCorrect(`${f} N`, [`${m + a} N`, `${f + m} N`, `${Math.max(1, f - a)} N`]);
      q = { id, subject, grade, question: `What net force accelerates a ${m} kg mass at ${a} m/s²?`, options, correctIndex, explanation: `Newton's 2nd Law: F = m × a = ${m} × ${a} = ${f} N.` };
    } else if (/chem/.test(subjLow)) {
      const elems: Array<[string, string, number]> = [
        ['Na', 'Sodium', 11], ['Fe', 'Iron', 26], ['O', 'Oxygen', 8], ['C', 'Carbon', 6], ['Cl', 'Chlorine', 17], ['Ca', 'Calcium', 20],
      ];
      const pick = elems[guard % elems.length];
      const others = elems.filter((e) => e[0] !== pick[0]).slice(0, 3).map((e) => e[1]);
      const { options, correctIndex } = shuffleWithCorrect(pick[1], others);
      q = { id, subject, grade, question: `Which element matches symbol "${pick[0]}" (atomic #${pick[2]})?`, options, correctIndex, explanation: `${pick[0]} is the chemical symbol for ${pick[1]}.` };
    } else if (/cod|computer/.test(subjLow)) {
      const n = 6 + Math.floor(Math.random() * 25);
      const bin = n.toString(2);
      const { options, correctIndex } = shuffleWithCorrect(bin, [(n + 1).toString(2), (n + 2).toString(2), Math.max(1, n - 1).toString(2)]);
      q = { id, subject, grade, question: `Convert decimal ${n} into binary (base-2):`, options, correctIndex, explanation: `Decimal ${n} in base-2 equals ${bin}.` };
    }
    if (q && !excluded.has(q.question.toLowerCase())) {
      excluded.add(q.question.toLowerCase());
      out.push(q);
    }
  }

  const conceptBank = CLIENT_CONCEPTS.filter((c) => c.quiz).map((c, idx) => ({
    id: `cb_${Date.now()}_${idx}`,
    subject: c.subject,
    grade,
    question: c.quiz!.q,
    options: c.quiz!.opts,
    correctIndex: c.quiz!.ans,
    explanation: c.quiz!.why,
  }));

  const sorted = [
    ...conceptBank.filter((q) => q.subject.toLowerCase() === subjLow || (topic && q.question.toLowerCase().includes(topic.toLowerCase()))),
    ...conceptBank,
  ];
  for (const item of sorted) {
    if (out.length >= count) break;
    if (excluded.has(item.question.toLowerCase())) continue;
    excluded.add(item.question.toLowerCase());
    out.push({ ...item, subject, grade });
  }
  return out.slice(0, count);
}

export function generateClientFreeFlashcards(topic: string, count = 6): ClientFlashcard[] {
  const cleanTopic = topic.trim() || 'Core Science & Study Concepts';
  const cards: ClientFlashcard[] = CLIENT_CONCEPTS.slice(0, 4).map((c, i) => ({
    id: `cfc_${Date.now()}_${i}`,
    front: `${c.title} (${c.subject})`,
    back: c.answer.replace(/\*\*/g, '').replace(/`/g, '').slice(0, 180),
    hint: `Key idea in ${c.subject}`,
  }));

  const custom: ClientFlashcard[] = [
    {
      id: `cfc_u_${Date.now()}_0`,
      front: `Define "${cleanTopic}" in one clear sentence`,
      back: `${cleanTopic} describes how core components interact under governing principles to produce a measurable result.`,
      hint: 'Start with cause -> effect',
    },
    {
      id: `cfc_u_${Date.now()}_1`,
      front: `Give a real-world example of ${cleanTopic}`,
      back: `Observing ${cleanTopic} inside an experiment or everyday system reinforces why variables change the outcome.`,
      hint: 'Link to lab observation',
    },
  ];

  return [...custom, ...cards].slice(0, count);
}

export function generateClientSvgArtwork(prompt: string, style = 'illustrated', aspectRatio = '1:1'): {
  imageUrl: string;
  caption: string;
} {
  const clean = (prompt.trim() || 'Cosmic Nebula').slice(0, 64);
  const title = clean.replace(/[&<>"]/g, '');
  const safeStyle = style.replace(/[&<>"]/g, '').toUpperCase();
  const dims = aspectRatio === '16:9' ? { w: 960, h: 540 } : aspectRatio === '9:16' ? { w: 540, h: 960 } : { w: 720, h: 720 };
  const cx = dims.w / 2;
  const cy = dims.h * 0.44;
  const r = Math.min(dims.w, dims.h) * 0.21;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dims.w} ${dims.h}" width="${dims.w}" height="${dims.h}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#090d26"/><stop offset="55%" stop-color="#312e81"/><stop offset="100%" stop-color="#0d9488"/></linearGradient>
      <radialGradient id="orb" cx="50%" cy="42%" r="50%"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#4f46e5" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${dims.w}" height="${dims.h}" fill="url(#bg)"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 2.1}" fill="url(#orb)"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#22d3ee" opacity="0.28" stroke="#67e8f9" stroke-width="2"/>
    <path d="M 0 ${dims.h * 0.68} Q ${dims.w * 0.3} ${dims.h * 0.56}, ${dims.w * 0.65} ${dims.h * 0.72} T ${dims.w} ${dims.h * 0.64} L ${dims.w} ${dims.h} L 0 ${dims.h} Z" fill="#020617" opacity="0.88"/>
    <rect x="${dims.w * 0.06}" y="${dims.h * 0.05}" width="116" height="28" rx="14" fill="#000" fill-opacity="0.4"/>
    <text x="${dims.w * 0.06 + 58}" y="${dims.h * 0.05 + 18}" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="11" font-weight="800">${safeStyle}</text>
    <text x="${cx}" y="${dims.h * 0.87}" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="24" font-weight="800">${title.slice(0, 32)}</text>
  </svg>`;
  return {
    imageUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    caption: `NEO Artwork (${style}) · "${clean}"`,
  };
}

export function generateClientVideoStoryboard(prompt: string, style = 'cinematic'): {
  title: string;
  style: string;
  scenes: ClientVideoScene[];
} {
  const clean = (prompt.trim() || 'Cosmic Discovery').slice(0, 64);
  const stamp = Date.now();
  return {
    title: clean.split(/\s+/).slice(0, 5).join(' '),
    style,
    scenes: [
      { id: `cv_${stamp}_0`, title: 'Opening Spark', caption: `Entering ${clean}`, narration: `Let's explore ${clean}.`, emoji: '✨', visualMotif: 'stars', bgStart: '#090d24', bgEnd: '#312e81', accent: '#fde047', durationSec: 2 },
      { id: `cv_${stamp}_1`, title: 'Core Vision', caption: 'Dynamic color & depth', narration: `Watch the motion behind ${clean}.`, emoji: '💡', visualMotif: 'waves', bgStart: '#0f172a', bgEnd: '#0d9488', accent: '#67e8f9', durationSec: 2 },
      { id: `cv_${stamp}_2`, title: 'Full Momentum', caption: 'Every detail comes alive', narration: `Energy and rhythm bring it together.`, emoji: '🎬', visualMotif: 'orbs', bgStart: '#4c1d95', bgEnd: '#db2777', accent: '#fbbf24', durationSec: 2 },
      { id: `cv_${stamp}_3`, title: 'Finale', caption: 'NEO Free Reel Studio', narration: `Ready to replay anytime.`, emoji: '🚀', visualMotif: 'rays', bgStart: '#0c4a6e', bgEnd: '#2563eb', accent: '#99f6e4', durationSec: 2 },
    ],
  };
}
