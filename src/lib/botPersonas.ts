// Unique Named Bot Personas + Interactive Teach & Play Strategies across Edu, 3D, Classic & 2P modes

export interface GameBotPersona {
  name: string;
  title: string;
  avatarEmoji: string;
  taunt: string;
  winQuote: string;
  loseQuote: string;
  teachSteps: string[];
  proTip: string;
}

const SPECIFIC_GAME_BOTS: Record<string, GameBotPersona> = {
  // Classic Sports & Board Icons
  chess: {
    name: 'Grandmaster Kaspar-V',
    title: '64-Square Tactician',
    avatarEmoji: '♟️',
    taunt: 'Control the center 4 squares before launching your attack!',
    winQuote: 'Clean tactical execution — you spotted the fork!',
    loseQuote: 'Watch the back-rank pins next game — rematch?',
    teachSteps: [
      'Open with central pawns (e4 or d4) to unlock your bishops and queen early.',
      'Develop knights before bishops and castle before move 10 for king safety.',
      'Always check if your opponent’s last move left a piece undefended.',
    ],
    proTip: 'Double-attack (fork) with your Knight to win a Rook or Queen.',
  },
  ludo: {
    name: 'Dice Baron Leo',
    title: 'Crown Board Captain',
    avatarEmoji: '🎲',
    taunt: 'Roll a 6 and keep two tokens running in tandem!',
    winQuote: 'All tokens home! Pure dice mastery.',
    loseQuote: 'Landing on safe star tiles saved me at the end!',
    teachSteps: [
      'Use early 6s to bring multiple tokens onto the track instead of rushing just one.',
      'Park tokens on star safe zones before opponents catch up behind you.',
      'Capturing an opponent grants a bonus roll and sends them back to yard.',
    ],
    proTip: 'Keep one token guarding right behind an enemy stack to trigger extra turns.',
  },
  carrom: {
    name: 'Striker Vikram',
    title: 'Red Queen Sharpshooter',
    avatarEmoji: '🎯',
    taunt: 'Line up the rebound angle — Queen plus cover wins the board!',
    winQuote: 'Silk rebound! Straight into the corner pocket.',
    loseQuote: 'Remember: after pocketing the Queen, sink your color immediately.',
    teachSteps: [
      'Drag the baseline slider cleanly to line up direct or bank-shot pockets.',
      'Hold power steady around 65–80% for accurate corner cuts without fouls.',
      'Pocket the Red Queen only when one of your own pieces is lined up to cover it.',
    ],
    proTip: 'Use gentle bank rebounds off the opposite frame to clear clustered coins.',
  },
  cricket: {
    name: 'Captain Arjun-X',
    title: 'Super Over Finisher',
    avatarEmoji: '🏏',
    taunt: 'Wait for the seam release and loft straight over long-on!',
    winQuote: 'Massive maximum! What a chase under pressure!',
    loseQuote: 'Watch the yorker pace change on the final delivery.',
    teachSteps: [
      'Time your swing right as the ball enters the glowing sweet-spot zone.',
      'Mix defensive singles against fast yorkers and lofted shots against slot balls.',
      'Save risky power swings until the field spreads or last 2 balls.',
    ],
    proTip: 'Wait half a beat for slower off-cutters so you clear the boundary cleanly.',
  },
  football: {
    name: 'Striker Kylian-9',
    title: 'Top-Bin Penalty Ace',
    avatarEmoji: '⚽',
    taunt: 'Aim for the upper corner — keepers hate high curlers!',
    winQuote: 'Top corner rocket! Unstoppable strike!',
    loseQuote: 'I read your hip angle on that penalty — switch corners!',
    teachSteps: [
      'Aim wide toward the top-left or top-right post rather than dead center.',
      'On defense, dive right as the striker’s foot swings toward the ball.',
      'Alternate your corner pattern so bots cannot predict your sequence.',
    ],
    proTip: 'A curved mid-power shot beats dives better than rushing straight down center.',
  },
  checkers: {
    name: 'Commander Reya',
    title: 'Diagonal Jump Strategist',
    avatarEmoji: '🔴',
    taunt: 'Never leave an exposed corner — protect your back row!',
    winQuote: 'Double-jump chain to King! Textbook finish.',
    loseQuote: 'Holding my home row forced your pieces wide.',
    teachSteps: [
      'Keep your back-row pieces anchored as long as possible to block enemy Kings.',
      'Advance in triangular pairs so every piece has diagonal backup.',
      'Set up multi-jump chains by sacrificing one bait piece on purpose.',
    ],
    proTip: 'Push pieces toward the side walls only when ready to crown a King.',
  },
  tictactoe: {
    name: 'Nyx Strategos',
    title: 'Zero-Draw Tactician',
    avatarEmoji: '❌',
    taunt: 'Take center or a corner — control two lines at once!',
    winQuote: 'Double-threat fork completed! Flawless win.',
    loseQuote: 'You blocked the corner trap cleanly!',
    teachSteps: [
      'Claiming the center or a corner gives the highest number of winning lines.',
      'Build two simultaneous threats (a fork) so your opponent can only block one.',
      'Always scan for opponent 2-in-a-row threats before placing.',
    ],
    proTip: 'Three corners controlled usually guarantees a forced fork.',
  },
  connect4: {
    name: 'Drop-King Atlas',
    title: 'Vertical Column Master',
    avatarEmoji: '🟡',
    taunt: 'Center column wins championships — stack the middle!',
    winQuote: 'Clean 7-trap diagonal! Four in a row!',
    loseQuote: 'Watch odd-even row parity on the left flank.',
    teachSteps: [
      'Drop early discs in the center column (column 4) — most 4s pass through it.',
      'Build diagonal threats from bottom-left to top-right while blocking horizontals.',
      'Avoid gifting an enemy a winning slot directly above your move.',
    ],
    proTip: 'Build a stacked "7-shape" trap with two simultaneous winning squares.',
  },
  battleship: {
    name: 'Admiral Kael',
    title: 'Sonar Fleet Tactician',
    avatarEmoji: '🚢',
    taunt: 'Fire in a checkerboard parity grid to never miss a destroyer!',
    winQuote: 'Direct hit across the flagship! Fleet sunk!',
    loseQuote: 'Spread your ships irregularly to dodge grid sweeps.',
    teachSteps: [
      'Fire in a diagonal checkerboard pattern since every ship spans 2+ cells.',
      'Once you score a hit, fire orthogonally (up, down, left, right) to sink it.',
      'Place ships away from predictable edges when defending.',
    ],
    proTip: 'Track ship lengths left (5, 4, 3, 3, 2) to eliminate impossible spaces.',
  },
  snakesladders: {
    name: 'Fortune Genie-Z',
    title: 'Golden Dice Challenger',
    avatarEmoji: '🐍',
    taunt: 'Watch tile 98 — one roll decides the crown!',
    winQuote: 'Climbed straight up the big ladder to 100!',
    loseQuote: 'That final snake drop got dramatic — play again!',
    teachSteps: [
      'Roll aggressively to climb early ladders on rows 1–4.',
      'Exact rolls are needed on tile 95+ so watch out for high snakes.',
      'Chain streaks grant extra momentum in timed sprints.',
    ],
    proTip: 'Stay calm after a snake bite — giant ladders in row 6 flip games fast.',
  },

  // 3D Arena Games
  'cyber-racer': {
    name: 'Kira Drift-X',
    title: 'Hyper-Highway Phantom',
    avatarEmoji: '🏎️',
    taunt: 'Clip nitro pads on apex corners and dodge barriers at 300 km/h!',
    winQuote: 'Checkered flag smashed! Pure neon overdrive!',
    loseQuote: 'Hold steady lines in center lane when traffic clusters.',
    teachSteps: [
      'Steer slightly ahead of oncoming gates to chain consecutive nitro pads.',
      'Double-lane switches lose speed — take tight inside lines.',
      'Save shield/boost bursts for dense barrier waves.',
    ],
    proTip: 'Ride the center lane between waves for fastest reaction time left or right.',
  },
  'sky-stacker': {
    name: 'Architect Orion',
    title: 'Orbital Tower Builder',
    avatarEmoji: '🏗️',
    taunt: 'Drop dead-center for Perfect streak expansion!',
    winQuote: 'Skyline pierced! Laser-accurate stacking!',
    loseQuote: 'Tap slightly before center when the slab speeds up.',
    teachSteps: [
      'Watch the bottom edge rhythm rather than the sliding block edge.',
      'Hit 3+ Perfect center drops to trigger combo bonus expansion.',
      'Stay steady as speed increases around floor 15+.',
    ],
    proTip: 'Count the beat in your head ("1-2-DROP") to keep timing locked.',
  },
  'orbit-blaster': {
    name: 'Commander Nova-9',
    title: 'Asteroid Defense Ace',
    avatarEmoji: '🚀',
    taunt: 'Sweep left-to-right to clear incoming wave clusters first!',
    winQuote: 'Sector cleared with zero hull damage!',
    loseQuote: 'Prioritize fast red meteors before slow rocks.',
    teachSteps: [
      'Move constantly while firing to stay clear of falling asteroid lanes.',
      'Prioritize closest low-altitude targets to keep your shield intact.',
      'Aim slightly ahead of diagonal drifters.',
    ],
    proTip: 'Sweeping across lanes builds rapid multi-hit combos.',
  },
  'neon-tunnel': {
    name: 'Pulse Rider Vex',
    title: 'Subspace Runner',
    avatarEmoji: '🌀',
    taunt: 'Look two rings ahead, never at the ring right in front of you!',
    winQuote: 'Warp speed cleared with razor precision!',
    loseQuote: 'Smooth micro-steers beat sharp panics inside the tunnel.',
    teachSteps: [
      'Focus eyes far down the tunnel horizon to spot gap rotations early.',
      'Make tiny taps instead of holding steer keys too long.',
      'Collect glowing energy cores for shield & multiplier gains.',
    ],
    proTip: 'Center yourself right after passing each obstacle gate.',
  },
  'hyper-pong': {
    name: 'Cyber-Paddle MK4',
    title: '3D Ricochet Bot',
    avatarEmoji: '🏓',
    taunt: 'Hit with paddle edges to put wicked spin on the orb!',
    winQuote: 'Laser cross-court ace! What a rally!',
    loseQuote: 'Return to center court immediately after every shot.',
    teachSteps: [
      'Contacting the ball near the edge of your paddle creates sharper angles.',
      'Recenter your paddle after every return so you can cover both corners.',
      'Read depth shadows to time high-speed volleys.',
    ],
    proTip: 'Clip the ball while sliding sideways to accelerate the rally!',
  },
  'cosmic-bowling': {
    name: 'Striker Vega',
    title: 'Zero-G Pin Crusher',
    avatarEmoji: '🎳',
    taunt: 'Hit the 1-3 pocket with gentle hook spin for an instant strike!',
    winQuote: 'Clean X-Strike explosion! Every pin obliterated!',
    loseQuote: 'Avoid dead-center hits that leave nasty splits.',
    teachSteps: [
      'Aim slightly right/left of the headpin to hit the sweet pocket.',
      'Hold steady spin without over-hooking into the gutter.',
      'On spares, line up straight across the lane toward the remaining pin.',
    ],
    proTip: '15% angle into the 1-3 pocket blasts all 10 pins down cleanly.',
  },
  'cyber-hoops': {
    name: 'Sniper Zane-23',
    title: 'Neon Swish Champion',
    avatarEmoji: '🏀',
    taunt: 'Arc it high — high-arc shots drop straight through the rim!',
    winQuote: 'Nothing but net! 3-point streak on fire!',
    loseQuote: 'Match rim drift timing before releasing your arc.',
    teachSteps: [
      'Release with a smooth upward swipe toward the top rim ellipse.',
      'Watch moving backboard rhythm and release slightly ahead of its path.',
      'Consecutive swishes ignite Fire Mode bonus points.',
    ],
    proTip: 'Aim at the back edge of the hoop cylinder for clean swishes.',
  },
};

const BOT_NAMES_BY_STYLE = [
  'Dr. Helix Prime',
  'Valkyrie Byte',
  'Captain Zorak',
  'Sora Quantum',
  'Kaelen Blitz',
  'Rina Spark-7',
  'Titan Echo',
  'Nero Tactician',
  'Astra Logic',
  'Cyrus Volt',
  'Lyra Matrix',
  'Dante Apex',
  'Kaito Pulse',
  'Mira Cipher',
  'Axel Phantom',
  'Zara Hyper',
  'Orin Velo',
  'Sienna Prism',
  'Vikram Strike',
  'Elena Core',
];

const BOT_TITLES_BY_CATEGORY: Record<string, string[]> = {
  edu: ['QuizGrandmaster', 'Logic Mentor', 'STEM Duelist', 'Memory Champion', 'Code Tactician'],
  '3d': ['3D Arena Phantom', 'Cyber Speedrunner', 'Orbital Ace', 'Neon Challenger', 'Hyper Pilot'],
  classic: ['Tabletop Master', 'Arcade Rival', 'Board Grandmaster', 'Stadium Captain', 'Classic Ace'],
  '2p': ['Split-Screen Rival', '2P Duelist', 'Arena Tactician', 'Couch Co-Op Ace', 'Blitz Partner'],
};

const BOT_EMOJIS = ['🤖', '🦊', '⚡', '🐉', '🎯', '🚀', '🧠', '⚔️', '🦅', '🔥'];

function hashStr(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getBotPersona(
  gameId: string,
  modeHint: 'edu' | '3d' | 'classic' | '2p' = 'classic',
  titleHint = ''
): GameBotPersona {
  const cleanId = (gameId || '').toLowerCase();
  const cleanTitle = (titleHint || '').toLowerCase();

  // Exact or substring match for signature games
  for (const key of Object.keys(SPECIFIC_GAME_BOTS)) {
    if (cleanId === key || cleanId.includes(key) || cleanTitle.includes(key)) {
      return SPECIFIC_GAME_BOTS[key];
    }
  }

  // Deterministic unique persona per game ID so every single game has its own distinct named bot
  const seed = hashStr(`${cleanId}|${modeHint}|${cleanTitle}`);
  const baseName = BOT_NAMES_BY_STYLE[seed % BOT_NAMES_BY_STYLE.length];
  const tagNum = ((seed >> 4) % 89) + 10;
  const displayName = `${baseName} #${tagNum}`;
  const titles = BOT_TITLES_BY_CATEGORY[modeHint] ?? BOT_TITLES_BY_CATEGORY.classic;
  const title = titles[(seed >> 2) % titles.length];
  const emoji = BOT_EMOJIS[(seed >> 5) % BOT_EMOJIS.length];
  const label = titleHint || gameId.replace(/[-_]/g, ' ');

  return {
    name: displayName,
    title: `${title} · ${label}`.slice(0, 42),
    avatarEmoji: emoji,
    taunt: `I'm ${baseName.split(' ')[0]} — focus on timing and watch my openings in ${label}!`,
    winQuote: `Sharp play! You outsmarted ${baseName} cleanly!`,
    loseQuote: `Close round! Toggle Teach Mode above if you want my counter-strategy.`,
    teachSteps: [
      `Observe the core pattern in ${label} for 2 moves before committing big plays.`,
      'Protect your high-value edge or center position early rather than chasing low-value moves.',
      'Use combos or chain timings to multiply your score while blocking my best lane.',
    ],
    proTip: `Slow down half a second before your key move in ${label} — accuracy beats panic speed!`,
  };
}
