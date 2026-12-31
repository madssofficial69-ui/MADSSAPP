export type ClassicCategory = 'Board' | 'Sports' | 'Arcade' | 'Cards & Dice' | 'Puzzle';

export type ClassicEngineKind =
  | 'chess'
  | 'ludo'
  | 'snakes'
  | 'carrom'
  | 'cricket'
  | 'football'
  | 'checkers'
  | 'connect4'
  | 'ttt'
  | 'reversi'
  | 'mines'
  | 'g2048'
  | 'sudoku'
  | 'mancala'
  | 'battleship'
  | 'target_sport'
  | 'blackjack'
  | 'pyramid'
  | 'tetris'
  | 'pacman'
  | 'bubbles'
  | 'hanoi'
  | 'mastermind'
  | 'nonogram';

export interface ClassicGameMeta {
  id: string;
  title: string;
  desc: string;
  emoji: string;
  category: ClassicCategory;
  engine: ClassicEngineKind;
  accent: string;
  variantConfig?: {
    gridSize?: number;
    targetScore?: number;
    sportMode?: 'pool' | 'bowling' | 'basketball' | 'darts' | 'archery' | 'airhockey';
    oversOrTurns?: number;
    difficulty?: 'casual' | 'pro' | 'master';
  };
}

// Curated strategy, math, combinatorics, and deductive logic classics only
// (non-educational sports, arcade shooters, luck board games & gambling cards removed)
export const CLASSIC_100_GAMES: ClassicGameMeta[] = [
  // ---------- STRATEGY BOARD (5) ----------
  { id: 'c_chess', title: 'Chess Strategy', desc: 'Full 8×8 chess vs tactical AI — build foresight & planning', emoji: '♟️', category: 'Board', engine: 'chess', accent: '#334155', variantConfig: { difficulty: 'pro' } },
  { id: 'c_checkers', title: 'Checkers / Draughts', desc: 'Plan diagonal captures & multi-step jumps', emoji: '🔴', category: 'Board', engine: 'checkers', accent: '#991b1b', variantConfig: { difficulty: 'pro' } },
  { id: 'c_reversi', title: 'Othello / Reversi', desc: 'Positional geometry — control edges and corner squares', emoji: '🟢', category: 'Board', engine: 'reversi', accent: '#0f766e', variantConfig: { gridSize: 8, difficulty: 'pro' } },
  { id: 'c_mancala', title: 'Mancala / Pallanguzhi', desc: 'Ancient counting & arithmetic distribution strategy', emoji: '🪨', category: 'Board', engine: 'mancala', accent: '#92400e', variantConfig: { difficulty: 'pro' } },
  { id: 'c_connect4', title: 'Connect Four', desc: 'Spot horizontal, vertical & diagonal patterns early', emoji: '🟡', category: 'Board', engine: 'connect4', accent: '#b45309', variantConfig: { gridSize: 7, targetScore: 4, difficulty: 'pro' } },

  // ---------- MATH & DEDUCTION PUZZLES (6) ----------
  { id: 'c_2048', title: '2048 Powers of 2', desc: 'Merge exponential powers of two up to 2048', emoji: '🔢', category: 'Puzzle', engine: 'g2048', accent: '#b45309', variantConfig: { gridSize: 4, targetScore: 2048 } },
  { id: 'c_mines', title: 'Minesweeper Logic', desc: 'Apply numerical neighbor clues for safe deduction', emoji: '💣', category: 'Puzzle', engine: 'mines', accent: '#991b1b', variantConfig: { gridSize: 8, targetScore: 10 } },
  { id: 'c_sudoku', title: 'Sudoku 9×9', desc: 'Constraint satisfaction across rows, columns & 3×3 grids', emoji: '🧠', category: 'Puzzle', engine: 'sudoku', accent: '#1e3a5f', variantConfig: { gridSize: 9, difficulty: 'pro' } },
  { id: 'c_hanoi', title: 'Tower of Hanoi', desc: 'Recursive algorithm puzzle: move rings in minimal steps', emoji: '🗼', category: 'Puzzle', engine: 'hanoi', accent: '#0f766e' },
  { id: 'c_mastermind', title: 'Mastermind Deduction', desc: 'Crack a hidden 4-color code with exact/partial clues', emoji: '🔐', category: 'Puzzle', engine: 'mastermind', accent: '#475569' },
  { id: 'c_nonogram', title: 'Nonogram Picross', desc: 'Use row & column run counts to solve picture grids', emoji: '🟩', category: 'Puzzle', engine: 'nonogram', accent: '#166534' },
];

export const CLASSIC_CATEGORIES: Array<'All' | ClassicCategory> = [
  'All',
  'Board',
  'Puzzle',
];
