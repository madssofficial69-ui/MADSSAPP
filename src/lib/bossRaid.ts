export interface BossDef {
  id: string;
  name: string;
  title: string;
  emoji: string;
  weakness: string;
  maxHp: number;
  gradient: string;
  accent: string;
  rewardXp: number;
  rewardCoins: number;
}

export interface BossQuestion {
  prompt: string;
  options: string[];
  answerIdx: number;
  category: string;
}

export const RAID_BOSSES: BossDef[] = [
  {
    id: 'exam-dragon',
    name: 'Exam Dragon',
    title: 'Keeper of Hard Questions',
    emoji: '🐉',
    weakness: 'Speed & Logic',
    maxHp: 1200,
    gradient: 'from-rose-600 via-orange-600 to-amber-500',
    accent: '#fb7185',
    rewardXp: 55,
    rewardCoins: 30,
  },
  {
    id: 'logic-titan',
    name: 'Logic Titan',
    title: 'Guardian of Numbers',
    emoji: '🗿',
    weakness: 'Math & Patterns',
    maxHp: 1500,
    gradient: 'from-indigo-700 via-blue-600 to-cyan-500',
    accent: '#38bdf8',
    rewardXp: 65,
    rewardCoins: 36,
  },
  {
    id: 'cipher-phantom',
    name: 'Cipher Phantom',
    title: 'Shadow of Codes',
    emoji: '👻',
    weakness: 'Science & Tech',
    maxHp: 1400,
    gradient: 'from-violet-700 via-purple-600 to-fuchsia-500',
    accent: '#c084fc',
    rewardXp: 60,
    rewardCoins: 34,
  },
  {
    id: 'quantum-kraken',
    name: 'Quantum Kraken',
    title: 'Ruler of Deep Space',
    emoji: '🐙',
    weakness: 'Everything',
    maxHp: 1800,
    gradient: 'from-teal-700 via-emerald-600 to-lime-500',
    accent: '#34d399',
    rewardXp: 80,
    rewardCoins: 45,
  },
];

export const BOSS_QUESTIONS: BossQuestion[] = [
  { prompt: 'What is 17 × 6?', options: ['96', '102', '108', '112'], answerIdx: 1, category: 'Math' },
  { prompt: 'Which gas makes up ~78% of Earth’s atmosphere?', options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Argon'], answerIdx: 1, category: 'Science' },
  { prompt: 'Solve: 4x − 7 = 21', options: ['5', '6', '7', '8'], answerIdx: 2, category: 'Math' },
  { prompt: 'Which data structure uses LIFO (Last In, First Out)?', options: ['Queue', 'Array', 'Stack', 'Graph'], answerIdx: 2, category: 'Coding' },
  { prompt: 'What is the powerhouse of the cell?', options: ['Nucleus', 'Ribosome', 'Mitochondria', 'Golgi body'], answerIdx: 2, category: 'Biology' },
  { prompt: 'What is the chemical symbol for Gold?', options: ['Ag', 'Au', 'Gd', 'Go'], answerIdx: 1, category: 'Chemistry' },
  { prompt: 'Which planet has the most prominent ring system?', options: ['Jupiter', 'Uranus', 'Saturn', 'Neptune'], answerIdx: 2, category: 'Space' },
  { prompt: 'Next number: 3, 6, 12, 24, ?', options: ['36', '42', '48', '50'], answerIdx: 2, category: 'Logic' },
  { prompt: 'What is 144 ÷ 12 + 9?', options: ['19', '20', '21', '23'], answerIdx: 2, category: 'Math' },
  { prompt: 'Which encryption uses a 256-bit authenticated cipher?', options: ['ROT13', 'AES-256-GCM', 'Base64', 'MD5'], answerIdx: 1, category: 'Security' },
  { prompt: 'Speed of light in vacuum is roughly?', options: ['300,000 km/s', '150,000 km/s', '30,000 km/s', '3,000 km/s'], answerIdx: 0, category: 'Physics' },
  { prompt: 'Which ocean is the deepest on Earth?', options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], answerIdx: 3, category: 'Geography' },
  { prompt: 'If a triangle has angles 50° and 65°, what is the 3rd?', options: ['55°', '60°', '65°', '70°'], answerIdx: 2, category: 'Math' },
  { prompt: 'Which part of the brain controls balance & coordination?', options: ['Cerebellum', 'Cerebrum', 'Medulla', 'Thalamus'], answerIdx: 0, category: 'Biology' },
  { prompt: 'Binary 1011 equals what decimal number?', options: ['9', '10', '11', '13'], answerIdx: 2, category: 'Coding' },
  { prompt: 'What is the capital of Canada?', options: ['Toronto', 'Vancouver', 'Ottawa', 'Montreal'], answerIdx: 2, category: 'GK' },
  { prompt: 'What is 15% of 200?', options: ['25', '30', '35', '40'], answerIdx: 1, category: 'Math' },
  { prompt: 'Which acid is found in lemons?', options: ['Citric acid', 'Sulfuric acid', 'Nitric acid', 'Formic acid'], answerIdx: 0, category: 'Chemistry' },
  { prompt: 'Next number: 2, 5, 10, 17, 26, ?', options: ['34', '35', '37', '39'], answerIdx: 2, category: 'Logic' },
  { prompt: 'Who wrote "Romeo and Juliet"?', options: ['Dickens', 'Shakespeare', 'Austen', 'Twain'], answerIdx: 1, category: 'English' },
];

export interface RaidDoc {
  id: string;
  classId: string;
  bossId: string;
  hpRemaining: number;
  maxHp: number;
  status: 'active' | 'defeated';
  contributors: Record<string, { name: string; damage: number }>;
  totalHits: number;
  updatedAt?: { toMillis?: () => number } | null;
}

export function getBossDef(bossId: string): BossDef {
  return RAID_BOSSES.find((b) => b.id === bossId) ?? RAID_BOSSES[0];
}

export function pickTodaysBoss(): BossDef {
  const day = Math.floor(Date.now() / 86_400_000);
  return RAID_BOSSES[day % RAID_BOSSES.length];
}
