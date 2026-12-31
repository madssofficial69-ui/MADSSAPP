import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  HelpCircle,
  Send,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { playCoin, playCorrect, playSwitch, playTap, playWrong } from '../lib/sounds';

export interface RealWorldSport {
  id: string;
  name: string;
  players: string;
  scoring: string;
  objective: string;
  rules: string[];
  fouls: string[];
  drills: string[];
  quiz: {
    q: string;
    options: string[];
    ansIdx: number;
    explain: string;
  };
  offlineCoachTip: string;
}

export const REAL_WORLD_SPORTS: RealWorldSport[] = [
  {
    id: 'cricket',
    name: 'Cricket',
    players: '11 vs 11 (2 batters on pitch)',
    scoring: '1–3 Runs running · 4 (bounce rope) · 6 (fly over rope)',
    objective: 'Score more runs than the opposing team across your overs while protecting 10 wickets.',
    rules: [
      'The 22-yard pitch sits between two sets of 3 wooden stumps with 2 bails on top.',
      'Each over consists of 6 legal balls bowled with a straight arm.',
      'A batter is Out if Bowled, Caught on the full, Run Out, Stumped, or LBW (leg blocking stumps).',
      'Wide balls and No-Balls give +1 bonus run and must be re-bowled.',
    ],
    fouls: [
      'No-Ball: Bowler oversteps the front popping crease or bowls above waist height on the full.',
      'Wide: Ball passes too far outside leg or off stump guidelines.',
    ],
    drills: [
      '1. Shadow Swing: Keep your front elbow high and watch the ball right onto the bat.',
      '2. High-Catch Drill: Cup soft hands downward so the ball stops cleanly without bouncing out.',
      '3. Yorkers Spot: Place a cone 1m before the stumps and hit it 5 times per over.',
    ],
    quiz: {
      q: 'What happens if a batter hits the ball and it clears the boundary rope without touching the ground?',
      options: ['4 Runs', '6 Runs', '2 Runs + Free Hit', 'Dead Ball'],
      ansIdx: 1,
      explain: 'Clearing the boundary rope on the full scores a Maximum 6 runs!',
    },
    offlineCoachTip: 'To play fast bowling in real cricket: Keep your head still over the front knee, judge length early (front foot for full, back foot for short), and leave deliveries wide of off-stump early in your innings.',
  },
  {
    id: 'football',
    name: 'Football / Soccer',
    players: '11 vs 11 (90 mins, two 45m halves)',
    scoring: '1 Goal when the entire ball crosses the goal line',
    objective: 'Move the ball downfield using feet, chest, or head to score in the opponent net without using hands.',
    rules: [
      'Only the Goalkeeper inside their own penalty box may touch the ball with hands/arms.',
      'Offside: An attacker cannot stand behind the second-last defender when a teammate passes forward.',
      'Throw-In happens with both feet behind the touchline and two hands overhead.',
      'Corner Kick is awarded if the defending team touches the ball last over their endline.',
    ],
    fouls: [
      'Direct Free Kick / Penalty: Tripping, pushing, or deliberate handball (inside the box = Penalty Kick!).',
      'Yellow Card = Warning · Two Yellows or Serious Foul = Red Card ejection.',
    ],
    drills: [
      '1. Inside-Foot Passing: Lock your ankle at 90 degrees and plant your non-kicking foot beside the ball.',
      '2. Triangle Rondo: 3 attackers pass cleanly in 1–2 touches against 1 defender.',
      '3. Top-Corner Placement: Aim inside-foot shots toward the far post rather than blasting straight at the keeper.',
    ],
    quiz: {
      q: 'When is a Penalty Kick awarded in Football?',
      options: [
        'Any time the ball goes out of bounds',
        'A foul or handball by the defense inside their Penalty Box',
        'When a goalkeeper holds the ball for 2 seconds',
        'After 3 corners in a row',
      ],
      ansIdx: 1,
      explain: 'Direct foul or deliberate handball inside your own 18-yard penalty area awards a 12-yard penalty kick.',
    },
    offlineCoachTip: 'Real Football tip: Scan the field over your shoulder BEFORE receiving the pass so your first touch already escapes pressure into open space.',
  },
  {
    id: 'chess',
    name: 'Chess',
    players: '1 vs 1 Strategy Board (8×8)',
    scoring: 'Checkmate King (1 pt) · Draw / Stalemate (0.5 pt)',
    objective: 'Trap the opponent King under unavoidable attack (Checkmate) before yours is trapped.',
    rules: [
      'Piece Values: Pawn (1), Knight (3), Bishop (3), Rook (5), Queen (9), King (Invaluable).',
      'Control the center 4 squares (e4, d4, e5, d5) early, develop Knights/Bishops, and Castle early!',
      'Special Moves: Castling (King moves 2 squares toward Rook), En Passant pawn capture, Pawn Promotion on rank 8.',
      'Stalemate: If the player to move has zero legal moves and is NOT in check, the game ends in a Draw.',
    ],
    fouls: [
      'Illegal Move: Leaving your own King in check or moving through blocking pieces (except Knights).',
      'Touch-Move (Tournament Rule): If you deliberately touch your piece, you must move it if legal.',
    ],
    drills: [
      '1. Fork Hunting: Spot L-shaped Knight squares that attack Queen + King simultaneously.',
      '2. Back-Rank Check: Always check whether your opponent King has an escape square ("luft").',
      '3. Openings Rule: Never move the same piece twice before Knights & Bishops are out.',
    ],
    quiz: {
      q: 'Which two pieces swap safely in Castling to protect your King?',
      options: ['King and Queen', 'King and Rook', 'Queen and Bishop', 'Knight and Rook'],
      ansIdx: 1,
      explain: 'Castling moves the King 2 squares toward an unmoved Rook and hops the Rook onto the square next to the King.',
    },
    offlineCoachTip: 'Golden Chess Habit: On every opponent move, ask yourself "What is threatening right now?" before planning your own attack.',
  },
  {
    id: 'badminton',
    name: 'Badminton',
    players: 'Singles (1v1) or Doubles (2v2)',
    scoring: 'Best of 3 Games to 21 points (Rally Scoring)',
    objective: 'Strike the shuttlecock cleanly over the net so it lands inside your opponent court boundaries.',
    rules: [
      'Rally Scoring: Every rally wins a point regardless of who served.',
      'Serve diagonally across the court; shuttle must be struck BELOW the server waist height.',
      'Even score serves from Right Box · Odd score serves from Left Box.',
      'If tied 20–20, you must lead by 2 clear points (capped at 30–29 sudden death).',
    ],
    fouls: [
      'Net Touch: Touching the net with racket, body, or shirt while shuttle is in play.',
      'Double Hit: Hitting the shuttle twice in one continuous stroke.',
    ],
    drills: [
      '1. Forehand Handshake Grip: Hold the handle like shaking hands — never flat "panhandle" for overhead clears.',
      '2. Ready Split-Step: Hop lightly on your toes right as your opponent racket meets the shuttle.',
      '3. Backcourt Clear + Drop: Push opponent deep, then softly drop just over the net.',
    ],
    quiz: {
      q: 'When your score is an ODD number (e.g. 5 or 11), which service box do you serve from in Badminton?',
      options: ['Right service court', 'Left service court', 'Center line', 'Any box you want'],
      ansIdx: 1,
      explain: 'Even scores serve from the Right court; Odd scores always serve diagonally from the Left court!',
    },
    offlineCoachTip: 'Badminton Footwork secret: Always recover toward the center "T" after every shot using two quick lunges rather than crossing feet awkwardly.',
  },
  {
    id: 'basketball',
    name: 'Basketball',
    players: '5 vs 5 on full court (or 3v3 Half-Court)',
    scoring: '1 pt Free Throw · 2 pts Inside Arc · 3 pts Beyond Arc',
    objective: 'Dribble and pass up court to shoot the ball cleanly through the opponent 10-foot hoop.',
    rules: [
      'You MUST bounce (dribble) the ball while moving; stopping your dribble means you must Pass or Shoot.',
      'Shot Clock gives 24 seconds to attempt a shot that hits the rim.',
      '3-Second Rule: Offensive players cannot camp inside the opponent painted key for more than 3 seconds.',
    ],
    fouls: [
      'Traveling: Taking 2+ steps without dribbling the ball.',
      'Double Dribble: Dribbling with both hands at once or restarting dribble after picking up the ball.',
    ],
    drills: [
      '1. BEEF Shooting Form: Balance · Eyes on rim · Elbow tucked straight · Follow-through wrist flick.',
      '2. Fingertip Dribble: Push the ball with finger pads, keeping your head up to spot open teammates.',
      '3. Mikan Layup Drill: Alternating left- and right-hand bank shots off the backboard square.',
    ],
    quiz: {
      q: 'How many points is a shot worth when your feet are completely behind the 3-point arc?',
      options: ['1 point', '2 points', '3 points', '4 points'],
      ansIdx: 2,
      explain: 'Field goals released from completely outside the 3-point arc score 3 points!',
    },
    offlineCoachTip: 'For consistent real-life shooting: Aim at the back of the rim and hold your "hand-in-the-cookie-jar" wrist follow-through until the ball reaches the net.',
  },
  {
    id: 'carrom',
    name: 'Carrom',
    players: '2 Players (1v1) or 4 Players (2v2 Doubles)',
    scoring: 'White/Black coin = 1 pt · Red Queen (+ Cover) = 3 pts · First to 25 wins',
    objective: 'Flick the striker across the wooden board to pocket all your assigned coins + cover the Red Queen.',
    rules: [
      'White coins = Player 1 (First Strike) · Black coins = Player 2.',
      'After pocketing the Red Queen, you MUST legally pocket one of your own coins on the same or very next shot ("Covering") — otherwise the Queen returns to center!',
      'Striker must touch BOTH baseline lines cleanly when placed for a shot.',
    ],
    fouls: [
      'Pocketing the Striker: +1 Due penalty coin of yours is placed back in the center circle.',
      'Thumb/Elbow crossing the diagonal foul lines while striking.',
    ],
    drills: [
      '1. Baseline Slide Check: Practice crisp straight follow-through flicks with index or middle finger.',
      '2. Cut-Angle Drill: Hit the edge of a coin cleanly at 45 degrees toward a corner pocket.',
      '3. Rebound Shot: Practice bouncing the striker off the opposite frame to clear tucked coins.',
    ],
    quiz: {
      q: 'What happens if you pocket the Red Queen in Carrom, then miss your next shot?',
      options: [
        'You automatically win the board',
        'You keep 3 points anyway',
        'The Red Queen must be returned to the center of the board',
        'You lose 5 points',
      ],
      ansIdx: 2,
      explain: 'Every Queen pocket must be "covered" by pocketing your own coin on that shot or the immediate next shot.',
    },
    offlineCoachTip: 'Pro Carrom Tip: Sprinkle a light pinch of boric acid powder evenly — never push your hand forward past the foul line while flicking.',
  },
  {
    id: 'kabaddi',
    name: 'Kabaddi',
    players: '7 vs 7 on Mat (two 20-min halves)',
    scoring: '1 pt per defender tagged · Bonus Line = +1 · All-Out (Lona) = +2',
    objective: 'Send a Raider into the opponent half chanting "Kabaddi-Kabaddi" without inhaling, tag defenders, and return safely!',
    rules: [
      'Raider must cross the Baulk Line legally on every empty raid or score a touch/bonus point.',
      'Super Tackle: If 3 or fewer defenders tackle a Raider, the defense earns 2 points!',
      'Do-or-Die Raid: After 2 empty raids in a row, the 3rd raid MUST score a point or the Raider is declared Out.',
      'Revival Rule: Scoring points revives your own teammates out in the exact order they went out.',
    ],
    fouls: [
      'Breaking Cant: Taking a breath or stopping the "Kabaddi" chant inside the opponent court.',
      'Stepping out of bounds (Lobby area activates only after a valid touch/struggle).',
    ],
    drills: [
      '1. Hand-Touch & Escape: Fake a toe-touch on the corner, pivot hips instantly toward the midline.',
      '2. Ankle Hold Chain: Time the corner dive low around the raider shin while Cover defenders seal the escape.',
      '3. Breath Cant Control: Practice rhythmic 25-second "Kabaddi-Kabaddi" cadence while doing shuttle sprints.',
    ],
    quiz: {
      q: 'In Kabaddi, how many points does the defending team win for a "Super Tackle" (3 or fewer defenders)?',
      options: ['1 point', '2 points', '3 points', '5 points'],
      ansIdx: 1,
      explain: 'Tackling a raider when your defense is down to 3, 2, or 1 player awards a 2-point Super Tackle!',
    },
    offlineCoachTip: 'Smart Kabaddi Raider rule: Keep your torso balanced low near the midline so even if a defender grabs one leg, you can stretch one hand across the white center line!',
  },
  {
    id: 'tabletennis',
    name: 'Table Tennis (Ping Pong)',
    players: 'Singles (1v1) or Doubles (2v2)',
    scoring: '11 Points per Game (switch serve every 2 points)',
    objective: 'Rally the lightweight 40mm ball over the center net onto the opponent half with spin and speed.',
    rules: [
      'Serve Toss: Toss ball vertically at least 16cm off an open palm, bounce on YOUR side first, then over the net.',
      'At 10–10 (Deuce), players alternate 1 serve each until someone leads by 2 points.',
      'A Let occurs if a legal serve clips the top of the net and lands in — simply re-serve with zero penalty.',
    ],
    fouls: [
      'Volley Foul: Hitting the ball in mid-air before it bounces on your side of the table!',
      'Non-Playing Hand: Resting your free hand on the table surface during play.',
    ],
    drills: [
      '1. Ready Stance: Knees slightly bent, racket held forward at waist height.',
      '2. Counter-Hit Consistency: Target 30 continuous forehand rallies without slamming.',
      '3. Backspin vs Topspin: Brush under the ball to chop; brush up and forward over the ball to loop!',
    ],
    quiz: {
      q: 'During a Table Tennis serve, where must the ball bounce first?',
      options: ['Straight over the net onto opponent side', 'On YOUR side first, then over net onto opponent side', 'Directly on the net', 'Twice on opponent side'],
      ansIdx: 1,
      explain: 'Unlike regular rallies, a Serve must bounce once on your half before clearing the net onto your opponent side.',
    },
    offlineCoachTip: 'Table Tennis Power Secret: Spin comes from brushing the ball lightly with a loose wrist acceleration at contact — not swinging hard with a stiff arm.',
  },
  {
    id: 'ludo',
    name: 'Ludo (Real Board)',
    players: '2 to 4 Players around Cross Track',
    scoring: 'First player to bring all 4 colored tokens into Home Triangle wins',
    objective: 'Roll a 6 to deploy tokens from Yard, race clockwise around the track, capture rivals, and finish Home!',
    rules: [
      'Roll a 6: Move a token out of Yard OR advance 6 + earn a Bonus Roll! (Three 6s in a row forfeits turn).',
      'Star Squares (8 total): Safe zones where NO rival token can cut or capture you.',
      'Capturing a rival token on a non-star tile sends it back to its Yard and gives you a Bonus Roll!',
      'Exact roll required to step inside the central Home Triangle.',
    ],
    fouls: [
      'Moving a different player piece or skipping a forced capture rule in tournament play.',
      'Running 3 consecutive 6s (Wait — turn resets with zero move on the 3rd 6).',
    ],
    drills: [
      '1. Spread Out Early: Always activate at least 2–3 tokens rather than pushing only 1 lone runner.',
      '2. Safe-Hop Spacing: Count 1–6 steps behind rivals before leaving a Star square.',
      '3. Home Guard: Keep one token near opponent exit door to threaten captures.',
    ],
    quiz: {
      q: 'In standard real-board Ludo, what happens if you roll three 6s consecutively on one turn?',
      options: ['Automatic victory', 'Bonus 18 steps', 'Your turn ends immediately with no moves for the 3rd roll', 'All your tokens jump Home'],
      ansIdx: 2,
      explain: 'Rolling three 6s in a row cancels the 3rd roll and passes the turn!',
    },
    offlineCoachTip: 'Ludo Master Move: Park tokens on Star squares whenever a rival sits 1–6 tiles behind you — force them to pass you safely first!',
  },
];

function SportTacticalSvg({ sportId }: { sportId: string }) {
  if (sportId === 'cricket') {
    return (
      <svg viewBox="0 0 320 150" className="w-full h-36 rounded-xl bg-emerald-950 border border-emerald-700">
        <ellipse cx={160} cy={75} rx={142} ry={64} fill="#065f46" stroke="#fbbf24" strokeWidth={2} />
        <ellipse cx={160} cy={75} rx={78} ry={40} fill="none" stroke="#ffffff" strokeWidth={1.2} strokeDasharray="4 4" />
        <rect x={110} y={64} width={100} height={22} rx={3} fill="#d6b384" />
        <line x1={122} y1={62} x2={122} y2={88} stroke="#ffffff" strokeWidth={1.5} />
        <line x1={198} y1={62} x2={198} y2={88} stroke="#ffffff" strokeWidth={1.5} />
        <text x={160} y={24} textAnchor="middle" fill="#fde047" fontSize={9} fontWeight="bold">BOUNDARY (4 / 6) · 30-YARD CIRCLE</text>
        <text x={160} y={136} textAnchor="middle" fill="#a7f3d0" fontSize={8}>22-Yard Pitch · Bowler → Popping Crease → Stumps</text>
      </svg>
    );
  }
  if (sportId === 'football') {
    return (
      <svg viewBox="0 0 320 150" className="w-full h-36 rounded-xl bg-emerald-900 border border-emerald-600">
        <rect x={16} y={14} width={288} height={122} fill="none" stroke="#ffffff" strokeWidth={2} />
        <line x1={160} y1={14} x2={160} y2={136} stroke="#ffffff" strokeWidth={1.6} />
        <circle cx={160} cy={75} r={22} fill="none" stroke="#ffffff" strokeWidth={1.6} />
        <rect x={16} y={42} width={44} height={66} fill="none" stroke="#ffffff" strokeWidth={1.6} />
        <rect x={260} y={42} width={44} height={66} fill="none" stroke="#ffffff" strokeWidth={1.6} />
        <line x1={230} y1={14} x2={230} y2={136} stroke="#fbbf24" strokeWidth={1.5} strokeDasharray="4 4" />
        <text x={230} y={27} textAnchor="middle" fill="#fde047" fontSize={8} fontWeight="bold">OFFSIDE LINE</text>
        <text x={38} y={78} textAnchor="middle" fill="#ffffff" fontSize={8}>PENALTY</text>
      </svg>
    );
  }
  if (sportId === 'kabaddi') {
    return (
      <svg viewBox="0 0 320 150" className="w-full h-36 rounded-xl bg-amber-950 border border-amber-700">
        <rect x={20} y={20} width={280} height={110} fill="#78350f" stroke="#ffffff" strokeWidth={2} />
        <rect x={20} y={20} width={280} height={16} fill="#92400e" opacity={0.8} />
        <rect x={20} y={114} width={280} height={16} fill="#92400e" opacity={0.8} />
        <line x1={160} y1={20} x2={160} y2={130} stroke="#fde047" strokeWidth={2.5} />
        <line x1={215} y1={20} x2={215} y2={130} stroke="#ffffff" strokeWidth={1.8} />
        <line x1={255} y1={20} x2={255} y2={130} stroke="#22d3ee" strokeWidth={1.8} strokeDasharray="4 3" />
        <text x={160} y={14} textAnchor="middle" fill="#fde047" fontSize={8} fontWeight="bold">MIDLINE</text>
        <text x={215} y={142} textAnchor="middle" fill="#ffffff" fontSize={8}>BAULK LINE</text>
        <text x={265} y={142} textAnchor="middle" fill="#67e8f9" fontSize={8}>BONUS (+1)</text>
      </svg>
    );
  }
  if (sportId === 'basketball') {
    return (
      <svg viewBox="0 0 320 150" className="w-full h-36 rounded-xl bg-amber-900/80 border border-amber-600">
        <rect x={16} y={14} width={288} height={122} fill="#78350f" stroke="#ffffff" strokeWidth={2} />
        <line x1={160} y1={14} x2={160} y2={136} stroke="#ffffff" strokeWidth={1.5} />
        <circle cx={160} cy={75} r={18} fill="none" stroke="#ffffff" strokeWidth={1.5} />
        <path d="M 16 26 Q 92 75 16 124" fill="none" stroke="#fde047" strokeWidth={2} />
        <path d="M 304 26 Q 228 75 304 124" fill="none" stroke="#fde047" strokeWidth={2} />
        <rect x={16} y={54} width={44} height={42} fill="#ea580c" fillOpacity={0.45} stroke="#ffffff" strokeWidth={1.5} />
        <rect x={260} y={54} width={44} height={42} fill="#ea580c" fillOpacity={0.45} stroke="#ffffff" strokeWidth={1.5} />
        <text x={160} y={128} textAnchor="middle" fill="#fde047" fontSize={8.5} fontWeight="bold">3-POINT ARC · PAINTED KEY (3s RULE)</text>
      </svg>
    );
  }
  if (sportId === 'badminton' || sportId === 'tabletennis') {
    return (
      <svg viewBox="0 0 320 150" className="w-full h-36 rounded-xl bg-sky-950 border border-cyan-700">
        <rect x={24} y={20} width={272} height={110} fill={sportId === 'badminton' ? '#047857' : '#1d4ed8'} stroke="#ffffff" strokeWidth={2} />
        <line x1={160} y1={16} x2={160} y2={134} stroke="#fbbf24" strokeWidth={3} strokeDasharray="3 3" />
        <line x1={24} y1={75} x2={296} y2={75} stroke="#ffffff" strokeWidth={1.4} />
        {sportId === 'badminton' && (
          <>
            <line x1={122} y1={20} x2={122} y2={130} stroke="#ffffff" strokeWidth={1.2} />
            <line x1={198} y1={20} x2={198} y2={130} stroke="#ffffff" strokeWidth={1.2} />
          </>
        )}
        <text x={90} y={50} textAnchor="middle" fill="#ffffff" fontSize={8} fontWeight="bold">LEFT / RIGHT SERVICE BOXES</text>
        <text x={160} y={144} textAnchor="middle" fill="#fde047" fontSize={8}>CENTER NET · DIAGONAL SERVE</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 150" className="w-full h-36 rounded-xl bg-slate-900 border border-indigo-500/40">
      <rect x={95} y={15} width={130} height={120} rx={8} fill="#1e293b" stroke="#38bdf8" strokeWidth={2} />
      <circle cx={160} cy={75} r={28} fill="none" stroke="#fbbf24" strokeWidth={1.8} strokeDasharray="4 3" />
      <circle cx={160} cy={75} r={7} fill="#ef4444" />
      <text x={160} y={144} textAnchor="middle" fill="#67e8f9" fontSize={8.5} fontWeight="bold">BOARD &amp; ZONE CONTROL DIAGRAM</text>
    </svg>
  );
}

export function RealWorldCoachPanel({
  compact = false,
  onClose,
}: {
  compact?: boolean;
  onClose?: () => void;
}) {
  const { profile, awardXpAndCoins } = useAuth();
  const [selectedId, setSelectedId] = useState<string>('cricket');
  const [subTab, setSubTab] = useState<'rules' | 'drills' | 'quiz' | 'ask'>('rules');
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [claimedQuizIds, setClaimedQuizIds] = useState<Set<string>>(() => new Set());
  const [question, setQuestion] = useState('');
  const [botAnswer, setBotAnswer] = useState<string>('');
  const [asking, setAsking] = useState(false);

  const sport = REAL_WORLD_SPORTS.find((s) => s.id === selectedId) ?? REAL_WORLD_SPORTS[0];

  const selectSport = (id: string) => {
    playSwitch();
    setSelectedId(id);
    setQuizChoice(null);
    setBotAnswer('');
    setQuestion('');
  };

  const handleQuizPick = (idx: number) => {
    if (quizChoice !== null) return;
    setQuizChoice(idx);
    if (idx === sport.quiz.ansIdx) {
      playCorrect();
      if (!claimedQuizIds.has(sport.id)) {
        setClaimedQuizIds((prev) => new Set(prev).add(sport.id));
        playCoin();
        void awardXpAndCoins(15, 8).catch(() => {});
      }
    } else {
      playWrong();
    }
  };

  const askCoachBot = async (customQ?: string) => {
    const q = (customQ ?? question).trim();
    if (!q || asking) return;
    if (customQ) setQuestion(customQ);
    setAsking(true);
    playTap();
    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stream: false,
          proMax: false,
          persona: 'coach',
          mode: 'chat',
          length: 'medium',
          grade: profile?.grade || 'Grades 5-8',
          subject: `${sport.name} Real-World Sports Coach`,
          messages: [
            {
              role: 'user',
              text: `You are a friendly real-world ${sport.name} coach teaching a player. Answer clearly with rules, body posture, and step-by-step practice tips. If asked in Hindi, Hinglish, Tamil, Telugu, etc., reply in that same language! Question: ${q}`,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Coach offline');
      setBotAnswer(data.reply || sport.offlineCoachTip);
      playCorrect();
    } catch {
      setBotAnswer(`${sport.offlineCoachTip}\n\nQuick Drill: ${sport.drills[0]}`);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base sm:text-lg font-extrabold flex items-center gap-2">
            <Award className="h-5 w-5 text-cyan-500" />
            Real-World Games &amp; Sports Coach Bot
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Learn real-life rules, court diagrams, drills &amp; ask questions in any language (100% Free).
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close coach"
            className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Sport Selector Strip */}
      <div className="flex flex-wrap gap-1.5">
        {REAL_WORLD_SPORTS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => selectSport(item.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              selectedId === item.id
                ? 'madss-gradient text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-800'
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>

      {/* Visual Diagram & Quick Specs */}
      <div className={`grid grid-cols-1 ${compact ? '' : 'lg:grid-cols-12'} gap-4 items-center`}>
        <div className={compact ? '' : 'lg:col-span-6'}>
          <SportTacticalSvg sportId={sport.id} />
        </div>
        <div className={`${compact ? '' : 'lg:col-span-6'} space-y-2 text-xs`}>
          <div className="rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200/70 dark:border-slate-800 p-3">
            <p className="font-extrabold text-cyan-600 dark:text-cyan-400">Players &amp; Setup</p>
            <p className="mt-0.5 text-slate-700 dark:text-slate-200">{sport.players}</p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200/70 dark:border-slate-800 p-3">
            <p className="font-extrabold text-emerald-600 dark:text-emerald-400">Scoring System</p>
            <p className="mt-0.5 text-slate-700 dark:text-slate-200">{sport.scoring}</p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200/70 dark:border-slate-800 p-3">
            <p className="font-extrabold text-amber-600 dark:text-amber-400">Goal / Objective</p>
            <p className="mt-0.5 text-slate-700 dark:text-slate-200">{sport.objective}</p>
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
        {[
          { id: 'rules' as const, label: 'Rules & Fouls', icon: BookOpen },
          { id: 'drills' as const, label: 'Practice Drills', icon: Target },
          { id: 'quiz' as const, label: 'Rule Quiz (+15 XP)', icon: HelpCircle },
          { id: 'ask' as const, label: 'Ask AI Coach Bot', icon: Bot },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playTap();
                setSubTab(t.id);
              }}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
                active
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {subTab === 'rules' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200/70 dark:border-slate-800 p-4 space-y-2">
            <p className="font-extrabold text-sm">Official Core Rules</p>
            <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4">
              {sport.rules.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </div>
          <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/60 p-4 space-y-2">
            <p className="font-extrabold text-sm text-rose-700 dark:text-rose-300">Fouls &amp; Penalties to Avoid</p>
            <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4">
              {sport.fouls.map((f, i) => <li key={i}>{f}</li>)}
            </ul>
          </div>
        </div>
      )}

      {subTab === 'drills' && (
        <div className="space-y-2.5">
          {sport.drills.map((d, i) => (
            <div
              key={i}
              className="rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200/70 dark:border-slate-800 p-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-start gap-2.5"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>{d}</span>
            </div>
          ))}
        </div>
      )}

      {subTab === 'quiz' && (
        <div className="rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200/70 dark:border-slate-800 p-4 space-y-3">
          <p className="text-sm font-extrabold">{sport.quiz.q}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {sport.quiz.options.map((opt, idx) => {
              const chosen = quizChoice === idx;
              const right = idx === sport.quiz.ansIdx;
              let cls = 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800';
              if (quizChoice !== null) {
                if (right) cls = 'bg-emerald-500/20 border-emerald-500 text-emerald-700 dark:text-emerald-300';
                else if (chosen) cls = 'bg-rose-500/20 border-rose-500 text-rose-700 dark:text-rose-300';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleQuizPick(idx)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left text-xs font-bold transition ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {quizChoice !== null && (
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-cyan-600 dark:text-cyan-300 pt-1">
              <span>
                <Trophy className="h-3.5 w-3.5 inline mr-1 text-amber-500" />
                {sport.quiz.explain}
              </span>
              <button
                type="button"
                onClick={() => setQuizChoice(null)}
                className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-[11px] font-bold shrink-0"
              >
                Retry
              </button>
            </div>
          )}
        </div>
      )}

      {subTab === 'ask' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              `How to improve my ${sport.name} footwork & technique?`,
              `Explain the hardest rule in ${sport.name} simply`,
              `Teach me ${sport.name} in Hinglish step by step`,
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void askCoachBot(prompt)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-cyan-500/15 text-[11px] font-semibold"
              >
                {prompt}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askCoachBot();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`Ask AI Coach anything about ${sport.name}…`}
              className="flex-1 h-11 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-800 px-3.5 text-xs"
            />
            <button
              type="submit"
              disabled={asking}
              className="h-11 px-4 rounded-xl madss-gradient text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {asking ? 'Thinking…' : 'Ask Coach'}
            </button>
          </form>
          {botAnswer && (
            <div className="rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-cyan-500/35 p-4 text-xs leading-relaxed whitespace-pre-wrap text-slate-700 dark:text-slate-200">
              <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-500 font-bold mb-1.5 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5" />
                {sport.name} Coach Guidance
              </p>
              {botAnswer}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
