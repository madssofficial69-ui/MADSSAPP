// Shared pure board-game engines + Coach Bot evaluators for Classic 100 & 2-Player 100 games.

export type ChessPiece =
  | 'P' | 'N' | 'B' | 'R' | 'Q' | 'K'
  | 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
  | null;

export interface ChessMove {
  fr: number;
  fc: number;
  tr: number;
  tc: number;
  score?: number;
  reason?: string;
}

const PIECE_VALUES: Record<string, number> = {
  P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000,
  p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000,
};

export const CHESS_GLYPHS: Record<string, string> = {
  K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
};

export function initialChessBoard(): ChessPiece[][] {
  return [
    ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
    ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
    ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
  ];
}

export function isWhitePiece(p: ChessPiece): boolean {
  return p !== null && p === p.toUpperCase();
}

export function getLegalChessMoves(board: ChessPiece[][], whiteTurn: boolean): ChessMove[] {
  const moves: ChessMove[] = [];
  const inBounds = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || isWhitePiece(piece) !== whiteTurn) continue;
      const type = piece.toUpperCase();

      const addSlide = (dirs: Array<[number, number]>) => {
        for (const [dr, dc] of dirs) {
          let nr = r + dr;
          let nc = c + dc;
          while (inBounds(nr, nc)) {
            const target = board[nr][nc];
            if (!target) {
              moves.push({ fr: r, fc: c, tr: nr, tc: nc });
            } else {
              if (isWhitePiece(target) !== whiteTurn) {
                moves.push({ fr: r, fc: c, tr: nr, tc: nc });
              }
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      };

      if (type === 'P') {
        const dir = whiteTurn ? -1 : 1;
        const startRow = whiteTurn ? 6 : 1;
        if (inBounds(r + dir, c) && !board[r + dir][c]) {
          moves.push({ fr: r, fc: c, tr: r + dir, tc: c });
          if (r === startRow && !board[r + dir * 2][c]) {
            moves.push({ fr: r, fc: c, tr: r + dir * 2, tc: c });
          }
        }
        for (const dc of [-1, 1]) {
          if (inBounds(r + dir, c + dc)) {
            const target = board[r + dir][c + dc];
            if (target && isWhitePiece(target) !== whiteTurn) {
              moves.push({ fr: r, fc: c, tr: r + dir, tc: c + dc });
            }
          }
        }
      } else if (type === 'N') {
        for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
          const nr = r + dr;
          const nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          const target = board[nr][nc];
          if (!target || isWhitePiece(target) !== whiteTurn) {
            moves.push({ fr: r, fc: c, tr: nr, tc: nc });
          }
        }
      } else if (type === 'B') {
        addSlide([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
      } else if (type === 'R') {
        addSlide([[-1, 0], [1, 0], [0, -1], [0, 1]]);
      } else if (type === 'Q') {
        addSlide([[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]);
      } else if (type === 'K') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const target = board[nr][nc];
            if (!target || isWhitePiece(target) !== whiteTurn) {
              moves.push({ fr: r, fc: c, tr: nr, tc: nc });
            }
          }
        }
      }
    }
  }
  return moves;
}

export function applyChessMove(board: ChessPiece[][], mv: ChessMove): { next: ChessPiece[][]; captured: ChessPiece } {
  const next = board.map((row) => [...row]);
  let moving = next[mv.fr][mv.fc];
  const captured = next[mv.tr][mv.tc];
  if (moving === 'P' && mv.tr === 0) moving = 'Q';
  if (moving === 'p' && mv.tr === 7) moving = 'q';
  next[mv.tr][mv.tc] = moving;
  next[mv.fr][mv.fc] = null;
  return { next, captured };
}

export function pickBestChessMove(board: ChessPiece[][], whiteTurn: boolean): ChessMove | null {
  const legal = getLegalChessMoves(board, whiteTurn);
  if (legal.length === 0) return null;

  let best: ChessMove = legal[0];
  let bestVal = -Infinity;

  for (const mv of legal) {
    const captured = board[mv.tr][mv.tc];
    const moving = board[mv.fr][mv.fc];
    let val = 0;
    let reason = 'Develops active piece toward board control.';
    if (captured) {
      val += (PIECE_VALUES[captured] ?? 100) * 2.2;
      reason = `Captures rival ${captured.toUpperCase() === 'Q' ? 'Queen' : captured.toUpperCase() === 'R' ? 'Rook' : 'piece'} for material gain!`;
    }
    if ((mv.tr === 3 || mv.tr === 4) && (mv.tc === 3 || mv.tc === 4)) {
      val += 36;
      if (!captured) reason = 'Claims vital center control (d4/e4/d5/e5).';
    }
    if ((moving === 'P' && mv.tr === 0) || (moving === 'p' && mv.tr === 7)) {
      val += 850;
      reason = 'Promotes pawn all the way into a Queen!';
    }

    // 1-ply counter-capture check so Coach/Bot does not walk into obvious blunder
    const { next } = applyChessMove(board, mv);
    const replies = getLegalChessMoves(next, !whiteTurn);
    let maxReplyCap = 0;
    for (const rep of replies) {
      const target = next[rep.tr][rep.tc];
      if (target) {
        maxReplyCap = Math.max(maxReplyCap, PIECE_VALUES[target] ?? 0);
      }
    }
    val -= maxReplyCap * 0.85;
    val += Math.random() * 6;

    if (val > bestVal) {
      bestVal = val;
      best = { ...mv, score: Math.round(val), reason };
    }
  }
  return best;
}

// ---------- CHECKERS 8x8 ----------
export type CheckerCell = 0 | 1 | 2 | 3 | 4; // 1=P1, 3=P1 King, 2=P2, 4=P2 King
export interface CheckerMove {
  fr: number;
  fc: number;
  tr: number;
  tc: number;
  capR?: number;
  capC?: number;
  reason?: string;
}

export function initialCheckersBoard(): CheckerCell[][] {
  const b: CheckerCell[][] = Array.from({ length: 8 }, () => Array(8).fill(0) as CheckerCell[]);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = 2;
        else if (r > 4) b[r][c] = 1;
      }
    }
  }
  return b;
}

export function getLegalCheckerMoves(board: CheckerCell[][], player: 1 | 2): CheckerMove[] {
  const jumps: CheckerMove[] = [];
  const steps: CheckerMove[] = [];
  const isMine = (v: CheckerCell) => (player === 1 ? v === 1 || v === 3 : v === 2 || v === 4);
  const isOpp = (v: CheckerCell) => (player === 1 ? v === 2 || v === 4 : v === 1 || v === 3);

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (!isMine(cell)) continue;
      const isKing = cell === 3 || cell === 4;
      const dirs = isKing
        ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
        : player === 1
          ? [[-1, -1], [-1, 1]]
          : [[1, -1], [1, 1]];

      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          if (board[nr][nc] === 0) {
            steps.push({ fr: r, fc: c, tr: nr, tc: nc });
          } else if (isOpp(board[nr][nc])) {
            const jr = r + dr * 2;
            const jc = c + dc * 2;
            if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && board[jr][jc] === 0) {
              jumps.push({ fr: r, fc: c, tr: jr, tc: jc, capR: nr, capC: nc, reason: 'Captures enemy checker!' });
            }
          }
        }
      }
    }
  }
  return jumps.length > 0 ? jumps : steps;
}

export function pickBestCheckerMove(board: CheckerCell[][], player: 1 | 2): CheckerMove | null {
  const legal = getLegalCheckerMoves(board, player);
  if (legal.length === 0) return null;
  let best = legal[0];
  let bestScore = -Infinity;
  for (const mv of legal) {
    let sc = 0;
    let reason = 'Advances diagonally while staying shielded.';
    if (mv.capR !== undefined) {
      sc += 120;
      reason = 'Mandatory capture clears an opponent disc!';
    }
    if ((player === 1 && mv.tr === 0) || (player === 2 && mv.tr === 7)) {
      sc += 90;
      reason = 'CROWNS a King that can jump backwards!';
    }
    if (mv.tc === 0 || mv.tc === 7) {
      sc += 18;
      if (mv.capR === undefined) reason = 'Side-rail edge square cannot be jumped!';
    }
    sc += Math.random() * 6;
    if (sc > bestScore) {
      bestScore = sc;
      best = { ...mv, reason };
    }
  }
  return best;
}

// ---------- CONNECT 4 / K-IN-A-ROW ----------
export function findConnectWinner(grid: number[][], winLen = 4): number {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = grid[r][c];
      if (!p) continue;
      for (const [dr, dc] of dirs) {
        let count = 1;
        for (let k = 1; k < winLen; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || grid[nr][nc] !== p) break;
          count++;
        }
        if (count >= winLen) return p;
      }
    }
  }
  return 0;
}

export function pickBestConnectCol(
  grid: number[][],
  player: 1 | 2,
  winLen = 4
): { col: number; reason: string } | null {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const opp: 1 | 2 = player === 1 ? 2 : 1;
  const dropRow = (c: number) => {
    for (let r = rows - 1; r >= 0; r--) {
      if (grid[r][c] === 0) return r;
    }
    return -1;
  };
  const validCols: number[] = [];
  for (let c = 0; c < cols; c++) if (dropRow(c) !== -1) validCols.push(c);
  if (validCols.length === 0) return null;

  // 1. Immediate win
  for (const c of validCols) {
    const r = dropRow(c);
    const copy = grid.map((row) => [...row]);
    copy[r][c] = player;
    if (findConnectWinner(copy, winLen) === player) {
      return { col: c, reason: `Winning drop in Column ${c + 1} completes ${winLen}-in-a-row!` };
    }
  }
  // 2. Immediate block
  for (const c of validCols) {
    const r = dropRow(c);
    const copy = grid.map((row) => [...row]);
    copy[r][c] = opp;
    if (findConnectWinner(copy, winLen) === opp) {
      return { col: c, reason: `Urgent block in Column ${c + 1} stops opponent's winning threat!` };
    }
  }
  // 3. Center priority
  const center = Math.floor(cols / 2);
  validCols.sort((a, b) => Math.abs(a - center) - Math.abs(b - center));
  return {
    col: validCols[0],
    reason: `Column ${validCols[0] + 1} maximizes center diagonal & horizontal combinations.`,
  };
}

// ---------- TIC-TAC-TOE / N-IN-ROW ----------
export function findGridWinner(grid: number[][], winLen = 3): number {
  return findConnectWinner(grid, winLen);
}

export function pickBestGridCell(
  grid: number[][],
  player: 1 | 2,
  winLen = 3
): { r: number; c: number; reason: string } | null {
  const n = grid.length;
  const opp: 1 | 2 = player === 1 ? 2 : 1;
  const empties: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) if (grid[r][c] === 0) empties.push({ r, c });
  }
  if (empties.length === 0) return null;

  for (const pos of empties) {
    const cp = grid.map((row) => [...row]);
    cp[pos.r][pos.c] = player;
    if (findGridWinner(cp, winLen) === player) {
      return { ...pos, reason: `Row ${pos.r + 1}, Col ${pos.c + 1} wins the match right now!` };
    }
  }
  for (const pos of empties) {
    const cp = grid.map((row) => [...row]);
    cp[pos.r][pos.c] = opp;
    if (findGridWinner(cp, winLen) === opp) {
      return { ...pos, reason: `Blocks rival from completing ${winLen}-in-a-row at (${pos.r + 1},${pos.c + 1})!` };
    }
  }
  const mid = (n - 1) / 2;
  empties.sort((a, b) => (Math.hypot(a.r - mid, a.c - mid)) - (Math.hypot(b.r - mid, b.c - mid)));
  const pick = empties[0];
  return {
    ...pick,
    reason: `Strong central square (${pick.r + 1},${pick.c + 1}) creates multi-line fork options.`,
  };
}

// ---------- REVERSI / OTHELLO ----------
export function getReversiFlips(board: number[][], r: number, c: number, player: 1 | 2): Array<[number, number]> {
  const n = board.length;
  if (board[r]?.[c] !== 0) return [];
  const opp: 1 | 2 = player === 1 ? 2 : 1;
  const flips: Array<[number, number]> = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const line: Array<[number, number]> = [];
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr < n && nc >= 0 && nc < n && board[nr][nc] === opp) {
        line.push([nr, nc]);
        nr += dr;
        nc += dc;
      }
      if (line.length > 0 && nr >= 0 && nr < n && nc >= 0 && nc < n && board[nr][nc] === player) {
        flips.push(...line);
      }
    }
  }
  return flips;
}

export function getValidReversiMoves(board: number[][], player: 1 | 2): Array<{ r: number; c: number; flips: Array<[number, number]> }> {
  const n = board.length;
  const out: Array<{ r: number; c: number; flips: Array<[number, number]> }> = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const flips = getReversiFlips(board, r, c, player);
      if (flips.length > 0) out.push({ r, c, flips });
    }
  }
  return out;
}

export function pickBestReversiMove(board: number[][], player: 1 | 2): { r: number; c: number; flips: Array<[number, number]>; reason: string } | null {
  const n = board.length;
  const moves = getValidReversiMoves(board, player);
  if (moves.length === 0) return null;
  let best = moves[0];
  let bestScore = -Infinity;
  let bestReason = `Flips ${best.flips.length} rival discs.`;

  for (const m of moves) {
    const isCorner = (m.r === 0 || m.r === n - 1) && (m.c === 0 || m.c === n - 1);
    const isEdge = m.r === 0 || m.r === n - 1 || m.c === 0 || m.c === n - 1;
    let sc = m.flips.length * 4;
    let reason = `Flips ${m.flips.length} opponent disc${m.flips.length > 1 ? 's' : ''}.`;
    if (isCorner) {
      sc += 120;
      reason = 'Seizes an unbreakable CORNER anchor!';
    } else if (isEdge) {
      sc += 28;
      reason = 'Secures a safe edge wall square.';
    }
    if (sc > bestScore) {
      bestScore = sc;
      best = m;
      bestReason = reason;
    }
  }
  return { ...best, reason: bestReason };
}

// ---------- MANCALA ----------
// Indices: 0..5 = P1 pits, 6 = P1 Store, 7..12 = P2 pits, 13 = P2 Store
export function initialMancalaPits(): number[] {
  return [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0];
}

export function stepMancala(pits: number[], pitIdx: number, player: 1 | 2): {
  next: number[];
  extraTurn: boolean;
  captured: number;
  gameOver: boolean;
} {
  const next = [...pits];
  let stones = next[pitIdx];
  next[pitIdx] = 0;
  let idx = pitIdx;
  const skipStore = player === 1 ? 13 : 6;
  const myStore = player === 1 ? 6 : 13;

  while (stones > 0) {
    idx = (idx + 1) % 14;
    if (idx === skipStore) continue;
    next[idx] += 1;
    stones -= 1;
  }

  let extraTurn = idx === myStore;
  let captured = 0;
  const isOwnPit = player === 1 ? idx >= 0 && idx <= 5 : idx >= 7 && idx <= 12;
  if (isOwnPit && next[idx] === 1) {
    const oppIdx = 12 - idx;
    if (next[oppIdx] > 0) {
      captured = next[oppIdx] + 1;
      next[myStore] += captured;
      next[idx] = 0;
      next[oppIdx] = 0;
    }
  }

  const p1Empty = next.slice(0, 6).every((v) => v === 0);
  const p2Empty = next.slice(7, 13).every((v) => v === 0);
  if (p1Empty || p2Empty) {
    for (let i = 0; i < 6; i++) {
      next[6] += next[i];
      next[i] = 0;
    }
    for (let i = 7; i < 13; i++) {
      next[13] += next[i];
      next[i] = 0;
    }
    extraTurn = false;
  }

  return { next, extraTurn, captured, gameOver: p1Empty || p2Empty };
}

export function pickBestMancalaPit(pits: number[], player: 1 | 2): { pitIdx: number; reason: string } | null {
  const range = player === 1 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12];
  const nonEmpty = range.filter((i) => pits[i] > 0);
  if (nonEmpty.length === 0) return null;

  let bestPit = nonEmpty[0];
  let bestVal = -Infinity;
  let bestReason = 'Sows stones into active home pits.';

  for (const pit of nonEmpty) {
    const sim = stepMancala(pits, pit, player);
    let val = (player === 1 ? sim.next[6] - pits[6] : sim.next[13] - pits[13]) * 5;
    let reason = 'Advances stones steadily toward your store.';
    if (sim.extraTurn) {
      val += 55;
      reason = 'Lands in your store for a FREE EXTRA TURN!';
    } else if (sim.captured > 0) {
      val += 40 + sim.captured * 6;
      reason = `Captures ${sim.captured} stones from the opposite pit!`;
    }
    if (val > bestVal) {
      bestVal = val;
      bestPit = pit;
      bestReason = reason;
    }
  }
  return { pitIdx: bestPit, reason: bestReason };
}
