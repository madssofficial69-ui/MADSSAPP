import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  BookMarked,
  Calculator,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { playLevelUp, playSwitch, playTap } from '../lib/sounds';
import { logHistoryEvent } from '../lib/activityHistory';

type ToolTab = 'pomodoro' | 'calc' | 'converter' | 'formulas';

function safeEvaluate(expr: string): string {
  const cleaned = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  if (!/^[0-9+\-*/().%^]+$/.test(cleaned)) return 'Invalid';
  try {
    // Convert ^ to ** and % to /100
    const normalized = cleaned.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)').replace(/\^/g, '**');
    const tokens = normalized.match(/\d+(?:\.\d+)?|\*\*|[+\-*/()]/g);
    if (!tokens || tokens.join('') !== normalized) return 'Invalid';
    let pos = 0;
    const peek = () => tokens[pos];
    const eat = () => tokens[pos++];

    const parseExpr = (): number => {
      let left = parseTerm();
      while (peek() === '+' || peek() === '-') {
        const op = eat();
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };
    const parseTerm = (): number => {
      let left = parsePower();
      while (peek() === '*' || peek() === '/') {
        const op = eat();
        const right = parsePower();
        left = op === '*' ? left * right : left / right;
      }
      return left;
    };
    const parsePower = (): number => {
      let base = parseUnary();
      if (peek() === '**') {
        eat();
        base = Math.pow(base, parsePower());
      }
      return base;
    };
    const parseUnary = (): number => {
      if (peek() === '+') { eat(); return parseUnary(); }
      if (peek() === '-') { eat(); return -parseUnary(); }
      return parsePrimary();
    };
    const parsePrimary = (): number => {
      const t = peek();
      if (t === '(') {
        eat();
        const v = parseExpr();
        if (peek() !== ')') throw new Error('paren');
        eat();
        return v;
      }
      if (t && /^\d/.test(t)) {
        eat();
        return parseFloat(t);
      }
      throw new Error('token');
    };

    const val = parseExpr();
    if (pos !== tokens.length || !Number.isFinite(val)) return 'Error';
    return Number(val.toFixed(6)).toString();
  } catch {
    return 'Error';
  }
}

const FORMULA_GROUPS = [
  {
    title: 'Math Essentials',
    items: [
      ['Area of Circle', 'A = π r²'],
      ['Area of Triangle', 'A = ½ × b × h'],
      ['Pythagorean Theorem', 'a² + b² = c²'],
      ['Quadratic Formula', 'x = (-b ± √(b² - 4ac)) / 2a'],
      ['Simple Interest', 'SI = (P × R × T) / 100'],
      ['Slope of a Line', 'm = (y₂ - y₁) / (x₂ - x₁)'],
    ],
  },
  {
    title: 'Physics & Chemistry',
    items: [
      ['Speed', 'v = d / t'],
      ['Newton’s 2nd Law', 'F = m × a'],
      ['Ohm’s Law', 'V = I × R'],
      ['Kinetic Energy', 'KE = ½ m v²'],
      ['Density', 'ρ = m / V'],
      ['Ideal Gas Law', 'PV = nRT'],
    ],
  },
  {
    title: 'Exact Trig Values',
    items: [
      ['sin 0° / cos 0°', '0  /  1'],
      ['sin 30° / cos 30°', '1/2  /  √3/2'],
      ['sin 45° / cos 45°', '√2/2  /  √2/2'],
      ['sin 60° / cos 60°', '√3/2  /  1/2'],
      ['sin 90° / cos 90°', '1  /  0'],
      ['tan 45°', '1'],
    ],
  },
];

export function StudyToolkitPanel() {
  const { awardXpAndCoins } = useAuth();
  const [tool, setTool] = useState<ToolTab>('pomodoro');

  // Pomodoro state
  const [presetMin, setPresetMin] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [rewardMsg, setRewardMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          playLevelUp();
          const xp = Math.max(20, presetMin * 2);
          const coins = Math.max(10, Math.round(presetMin * 0.8));
          void awardXpAndCoins(xp, coins);
          logHistoryEvent({
            category: 'quiz',
            title: `Focus Session (${presetMin}m)`,
            subtitle: 'Completed Pomodoro sprint',
            meta: `+${xp} XP · +${coins} Coins`,
          });
          setRewardMsg(`Focus sprint done! +${xp} XP · +${coins} Coins earned!`);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, presetMin, awardXpAndCoins]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  // Calculator state
  const [expr, setExpr] = useState('');
  const [calcOut, setCalcOut] = useState('0');

  // Unit converter state
  const [convKind, setConvKind] = useState<'temp' | 'length' | 'mass' | 'speed'>('temp');
  const [convVal, setConvVal] = useState('25');

  const n = parseFloat(convVal) || 0;
  const convResults: Array<[string, string]> =
    convKind === 'temp'
      ? [
          ['Celsius → Fahrenheit', `${((n * 9) / 5 + 32).toFixed(2)} °F`],
          ['Celsius → Kelvin', `${(n + 273.15).toFixed(2)} K`],
          ['Fahrenheit → Celsius', `${(((n - 32) * 5) / 9).toFixed(2)} °C`],
        ]
      : convKind === 'length'
        ? [
            ['km → miles', `${(n * 0.621371).toFixed(3)} mi`],
            ['m → feet', `${(n * 3.28084).toFixed(2)} ft`],
            ['cm → inches', `${(n / 2.54).toFixed(2)} in`],
          ]
        : convKind === 'mass'
          ? [
              ['kg → pounds', `${(n * 2.20462).toFixed(2)} lb`],
              ['g → ounces', `${(n * 0.035274).toFixed(2)} oz`],
              ['kg → grams', `${(n * 1000).toFixed(0)} g`],
            ]
          : [
              ['km/h → m/s', `${(n / 3.6).toFixed(2)} m/s`],
              ['m/s → km/h', `${(n * 3.6).toFixed(2)} km/h`],
              ['km/h → mph', `${(n * 0.621371).toFixed(2)} mph`],
            ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/80">
        {(
          [
            { id: 'pomodoro', label: 'Focus Timer', icon: Timer },
            { id: 'calc', label: 'Calculator', icon: Calculator },
            { id: 'converter', label: 'Converter', icon: ArrowLeftRight },
            { id: 'formulas', label: 'Formula Sheet', icon: BookMarked },
          ] as { id: ToolTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playSwitch();
                setTool(t.id);
              }}
              className={`inline-flex flex-1 min-w-[100px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                tool === t.id
                  ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {tool === 'pomodoro' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap justify-center gap-2">
            {[10, 15, 25, 45].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setRunning(false);
                  setPresetMin(m);
                  setSecondsLeft(m * 60);
                  setRewardMsg(null);
                  playTap();
                }}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                  presetMin === m
                    ? 'madss-gradient text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {m} min
              </button>
            ))}
          </div>
          <p className="font-mono text-6xl font-extrabold tracking-tight text-indigo-700 dark:text-teal-300">
            {mins}:{secs}
          </p>
          <p className="text-xs text-slate-500">
            Finish a focus sprint to earn +{Math.max(20, presetMin * 2)} XP &amp; +{Math.max(10, Math.round(presetMin * 0.8))} Coins!
          </p>
          {rewardMsg && <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">{rewardMsg}</p>}
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (secondsLeft === 0) setSecondsLeft(presetMin * 60);
                setRunning((v) => !v);
                playTap();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl madss-gradient px-6 text-sm font-extrabold text-white shadow-sm"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Pause' : 'Start Focus'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(presetMin * 60);
                playTap();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-slate-100 px-5 text-sm font-bold dark:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
          </div>
        </div>
      )}

      {tool === 'calc' && (
        <div className="mx-auto max-w-sm space-y-3 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="rounded-2xl bg-slate-50 p-4 text-right dark:bg-slate-950">
            <p className="min-h-[18px] text-xs font-mono text-slate-400 break-all">{expr || ' '}</p>
            <p className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white break-all">{calcOut}</p>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '^', '='].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  playTap();
                  if (k === 'C') { setExpr(''); setCalcOut('0'); }
                  else if (k === '=') { setCalcOut(safeEvaluate(expr)); }
                  else { setExpr((p) => p + k); }
                }}
                className={`min-h-[46px] rounded-xl text-sm font-extrabold transition active:scale-95 ${
                  k === '='
                    ? 'madss-gradient text-white'
                    : k === 'C'
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                const v = parseFloat(safeEvaluate(expr || calcOut));
                if (Number.isFinite(v) && v >= 0) setCalcOut(Number(Math.sqrt(v).toFixed(6)).toString());
              }}
              className="flex-1 rounded-xl bg-indigo-50 py-2 text-xs font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
            >
              √x
            </button>
            <button
              type="button"
              onClick={() => setExpr((p) => p + '3.14159')}
              className="flex-1 rounded-xl bg-indigo-50 py-2 text-xs font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
            >
              π
            </button>
            <button
              type="button"
              onClick={() => setExpr((p) => p.slice(0, -1))}
              className="flex-1 rounded-xl bg-slate-100 py-2 text-xs font-bold dark:bg-slate-800"
            >
              ⌫
            </button>
          </div>
        </div>
      )}

      {tool === 'converter' && (
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap gap-1.5">
            {(['temp', 'length', 'mass', 'speed'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => { setConvKind(k); playTap(); }}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold capitalize ${
                  convKind === k ? 'madss-gradient text-white' : 'bg-slate-100 dark:bg-slate-800'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <input
            type="number"
            value={convVal}
            onChange={(e) => setConvVal(e.target.value)}
            placeholder="Enter value..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-lg font-bold outline-none dark:border-slate-700 dark:bg-slate-950"
          />
          <div className="grid gap-2.5 sm:grid-cols-3">
            {convResults.map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
                <p className="text-[11px] font-semibold text-slate-500">{label}</p>
                <p className="mt-1 font-mono text-base font-extrabold text-indigo-700 dark:text-teal-300">{value}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tool === 'formulas' && (
        <div className="grid gap-3 md:grid-cols-3">
          {FORMULA_GROUPS.map((g) => (
            <div key={g.title} className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-extrabold text-indigo-700 dark:text-teal-300">{g.title}</h3>
              <ul className="mt-3 space-y-2">
                {g.items.map(([label, formula]) => (
                  <li key={label} className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70">
                    <p className="text-[10px] font-semibold text-slate-500">{label}</p>
                    <p className="font-mono text-xs font-extrabold">{formula}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
