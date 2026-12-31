export type TwoPlayerCategory =
  | 'Classic Strategy'
  | 'Sports & Table'
  | 'Fast Reflex'
  | 'Brain & Number'
  | 'Dice & Cards';

export type TwoPlayerEngineKind =
  | 'chess_2p'
  | 'checkers_2p'
  | 'connect4_2p'
  | 'ttt_2p'
  | 'reversi_2p'
  | 'mancala_2p'
  | 'ludo_2p'
  | 'cricket_2p'
  | 'football_2p'
  | 'carrom_2p'
  | 'dots_2p'
  | 'nim_2p'
  | 'math_duel_2p'
  | 'reflex_2p'
  | 'war_cards_2p'
  | 'dice_duel_2p'
  | 'rps_2p'
  | 'tug_2p'
  | 'airhockey_2p'
  | 'pong_2p'
  | 'battleship_2p'
  | 'memory_2p';

export interface TwoPlayerGameMeta {
  id: string;
  title: string;
  desc: string;
  emoji: string;
  category: TwoPlayerCategory;
  engine: TwoPlayerEngineKind;
  accent: string;
  coachSummary: string;
  config?: {
    gridSize?: number;
    winLen?: number;
    targetScore?: number;
    rounds?: number;
  };
}

// Purely educational 2-player strategy, math, game-theory & memory duels
// (sports, reflex, luck dice/cards & RPS removed)
export const TWO_PLAYER_100_GAMES: TwoPlayerGameMeta[] = [
  // ---------- CLASSIC STRATEGY (6) ----------
  { id: '2p_chess', title: 'Chess 2P & Coach', desc: 'Full 8×8 chess with live best-move coaching hints', emoji: '♟️', category: 'Classic Strategy', engine: 'chess_2p', accent: '#1e3a5f', coachSummary: 'Control center d4/e4/d5/e5 & develop minor pieces early.' },
  { id: '2p_checkers', title: 'Checkers 2P', desc: 'Plan diagonal jumps & king promotion with Coach hints', emoji: '🔴', category: 'Classic Strategy', engine: 'checkers_2p', accent: '#991b1b', coachSummary: 'Look ahead for double jumps & protect your back row.' },
  { id: '2p_connect4', title: 'Connect Four 2P', desc: 'Spatial foresight & pattern blocking with Coach tips', emoji: '🟡', category: 'Classic Strategy', engine: 'connect4_2p', accent: '#b45309', coachSummary: 'Column 4 creates the most winning diagonal lines.' },
  { id: '2p_reversi', title: 'Othello / Reversi 2P', desc: 'Territory control geometry around the four corners', emoji: '🟢', category: 'Classic Strategy', engine: 'reversi_2p', accent: '#0f766e', coachSummary: 'Corners can never be flipped — prioritize stability over early flips.' },
  { id: '2p_mancala', title: 'Mancala 2P', desc: 'Modular stone counting & extra-turn chain planning', emoji: '🪨', category: 'Classic Strategy', engine: 'mancala_2p', accent: '#92400e', coachSummary: 'Choose pits whose count lands your final stone in your store.' },
  { id: '2p_dots', title: 'Dots & Boxes 2P', desc: 'Graph theory & chain parity capture strategy', emoji: '📦', category: 'Classic Strategy', engine: 'dots_2p', accent: '#1d4ed8', coachSummary: 'Avoid placing the 3rd edge on a box unless controlling parity.' },

  // ---------- BRAIN & NUMBER (3) ----------
  { id: '2p_nim', title: 'Nim Game Theory 2P', desc: 'Classic mathematical modulo strategy duel', emoji: '🥢', category: 'Brain & Number', engine: 'nim_2p', accent: '#475569', coachSummary: 'Keep (multiple of 4) + 1 sticks remaining to force a win.' },
  { id: '2p_math', title: 'Math Speed Duel 2P', desc: 'Race to solve mental arithmetic faster than your partner', emoji: '➗', category: 'Brain & Number', engine: 'math_duel_2p', accent: '#1d4ed8', coachSummary: 'Group tens first and verify the units digit quickly.' },
  { id: '2p_memory', title: 'Memory Pairs Duel 2P', desc: 'Working-memory recall challenge with bonus turns', emoji: '🃏', category: 'Brain & Number', engine: 'memory_2p', accent: '#0f766e', coachSummary: 'Anchor each revealed symbol by its row and column coordinate.' },
];

export const TWO_PLAYER_CATEGORIES: Array<'All' | TwoPlayerCategory> = [
  'All',
  'Classic Strategy',
  'Brain & Number',
];
