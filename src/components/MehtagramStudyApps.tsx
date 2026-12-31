import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Pause, Play, Plus, RotateCcw, Trash2, Volume2 } from 'lucide-react';
import { playCoin, playCorrect, playTap } from '../lib/sounds';

// 1. Readrrr RSVP Speed Reader (ORP Red-Letter Focus 150-900 WPM)
const SAMPLE_PASSAGES = [
  {
    title: 'Solar Photosynthesis',
    text: 'Photosynthesis converts sunlight into chemical energy inside plant chloroplasts. Chlorophyll absorbs blue and red wavelengths while reflecting green light. Water splits into oxygen gas and hydrogen ions, powering glucose synthesis across the Calvin cycle.',
  },
  {
    title: 'Newton & Orbital Motion',
    text: 'Gravity keeps moons and satellites locked in curved orbits instead of flying off into deep space. When tangential forward velocity balances inward gravitational acceleration, an object falls continuously around the planet without hitting the surface.',
  },
  {
    title: 'Quantum Computing Basics',
    text: 'Classical bits hold zero or one, whereas quantum qubits exist in superposition until measured. Entangled qubits coordinate instantaneously across algorithms like Shor factoring and Grover search, accelerating complex scientific simulations.',
  },
];

export function ReadrrrSpeedReader() {
  const [passageText, setPassageText] = useState(SAMPLE_PASSAGES[0].text);
  const [wpm, setWpm] = useState(320);
  const [wordIdx, setWordIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const words = useMemo(
    () =>
      passageText
        .trim()
        .split(/\s+/)
        .filter(Boolean),
    [passageText]
  );

  useEffect(() => {
    if (!playing || words.length === 0) return;
    const ms = Math.max(60, Math.round(60000 / wpm));
    const id = window.setInterval(() => {
      setWordIdx((idx) => {
        if (idx + 1 >= words.length) {
          setPlaying(false);
          playCorrect();
          return idx;
        }
        return idx + 1;
      });
    }, ms);
    return () => window.clearInterval(id);
  }, [playing, wpm, words.length]);

  const currentWord = words[wordIdx] ?? 'Ready';
  const orpIdx = currentWord.length <= 1 ? 0 : currentWord.length <= 5 ? 1 : currentWord.length <= 9 ? 2 : 3;
  const beforeOrp = currentWord.slice(0, orpIdx);
  const orpChar = currentWord[orpIdx] ?? '';
  const afterOrp = currentWord.slice(orpIdx + 1);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {SAMPLE_PASSAGES.map((p) => (
          <button
            key={p.title}
            type="button"
            onClick={() => {
              playTap();
              setPlaying(false);
              setWordIdx(0);
              setPassageText(p.text);
            }}
            className="px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-200 cursor-pointer"
          >
            {p.title}
          </button>
        ))}
      </div>

      {/* ORP Focus Reader Stage */}
      <div className="rounded-3xl bg-slate-950 border-2 border-rose-500/40 p-8 text-center space-y-4 shadow-xl">
        <div className="h-1 w-24 mx-auto bg-rose-500/30 rounded-full" />
        <div className="text-3xl sm:text-5xl font-mono font-black tracking-wide text-white min-h-[56px] flex items-center justify-center">
          <span className="text-slate-300">{beforeOrp}</span>
          <span className="text-rose-500 underline decoration-rose-500/60">{orpChar}</span>
          <span className="text-slate-300">{afterOrp}</span>
        </div>
        <div className="h-1 w-24 mx-auto bg-rose-500/30 rounded-full" />
        <p className="text-xs text-slate-400 tabular-nums">
          Word {Math.min(wordIdx + 1, words.length)} of {words.length} · {wpm} WPM
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playTap();
              if (wordIdx >= words.length - 1) setWordIdx(0);
              setPlaying((p) => !p);
            }}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {playing ? 'Pause' : 'Start RSVP'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setWordIdx(0);
            }}
            className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>

        <label className="flex items-center gap-2 text-xs font-bold">
          <span>Speed: {wpm} WPM</span>
          <input
            type="range"
            min={150}
            max={900}
            step={25}
            value={wpm}
            onChange={(e) => setWpm(Number(e.target.value))}
            className="accent-rose-600"
          />
        </label>
      </div>

      <textarea
        rows={3}
        value={passageText}
        onChange={(e) => {
          setPlaying(false);
          setWordIdx(0);
          setPassageText(e.target.value);
        }}
        placeholder="Paste your own notes or textbook paragraph to speed-read..."
        className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs"
      />
    </div>
  );
}

// 2. APA / MLA / Chicago Citation Generator
export function CitationGeneratorTool() {
  const [style, setStyle] = useState<'APA' | 'MLA' | 'Chicago'>('APA');
  const [author, setAuthor] = useState('Curie, Marie');
  const [title, setTitle] = useState('Radioactive Substances');
  const [source, setSource] = useState('Paris Science Press');
  const [year, setYear] = useState('2025');
  const [url, setUrl] = useState('https://science.example.edu/notes');
  const [copied, setCopied] = useState(false);

  const formatted = useMemo(() => {
    const a = author.trim() || 'Author';
    const t = title.trim() || 'Untitled Work';
    const s = source.trim() || 'Publisher';
    const y = year.trim() || '2026';
    const u = url.trim();
    if (style === 'APA') return `${a} (${y}). ${t}. ${s}.${u ? ` ${u}` : ''}`;
    if (style === 'MLA') return `${a}. "${t}." ${s}, ${y}${u ? `, ${u}` : ''}.`;
    return `${a}. ${t}. ${s}, ${y}.${u ? ` ${u}.` : ''}`;
  }, [author, source, style, title, url, year]);

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {(['APA', 'MLA', 'Chicago'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              playTap();
              setStyle(s);
            }}
            className={`px-4 py-1.5 rounded-xl text-xs font-black border cursor-pointer ${
              style === s ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-100 dark:bg-slate-800 border-transparent'
            }`}
          >
            {s} 7th
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author (Last, First)" className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title of book / article" className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="Publisher or Website" className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <input value={year} onChange={(e) => setYear(e.target.value)} placeholder="Year" className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
      </div>
      <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="URL (optional)" className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
      <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/60 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-slate-900 dark:text-amber-100 select-all">{formatted}</p>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(formatted).catch(() => {});
            playCoin();
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          }}
          className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black shrink-0 flex items-center gap-1 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}

// 3. Box Breathing & Exam Calm (4-4-4-4 & 4-7-8)
export function BoxBreathingCalm() {
  const [mode, setMode] = useState<'box' | '478'>('box');
  const [active, setActive] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secLeft, setSecLeft] = useState(4);

  const phases = useMemo(
    () =>
      mode === 'box'
        ? [
            { label: 'Inhale Slowly', secs: 4, scale: 'scale-125 bg-cyan-500/35' },
            { label: 'Hold Breath', secs: 4, scale: 'scale-125 bg-indigo-500/35' },
            { label: 'Exhale Smoothly', secs: 4, scale: 'scale-90 bg-emerald-500/30' },
            { label: 'Rest Hold', secs: 4, scale: 'scale-90 bg-slate-500/25' },
          ]
        : [
            { label: 'Inhale Deeply', secs: 4, scale: 'scale-125 bg-cyan-500/35' },
            { label: 'Hold Calmly', secs: 7, scale: 'scale-125 bg-indigo-500/35' },
            { label: 'Long Exhale', secs: 8, scale: 'scale-90 bg-emerald-500/30' },
          ],
    [mode]
  );

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      setSecLeft((s) => {
        if (s > 1) return s - 1;
        setPhaseIdx((pi) => {
          const next = (pi + 1) % phases.length;
          playTap();
          setSecLeft(phases[next].secs);
          return next;
        });
        return 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [active, phases]);

  const current = phases[phaseIdx % phases.length];

  return (
    <div className="space-y-4 text-center py-2">
      <div className="flex justify-center gap-2">
        <button
          type="button"
          onClick={() => {
            setActive(false);
            setMode('box');
            setPhaseIdx(0);
            setSecLeft(4);
          }}
          className={`px-4 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
            mode === 'box' ? 'bg-cyan-600 text-white' : 'bg-slate-200 dark:bg-slate-800'
          }`}
        >
          4-4-4-4 Box Breathing
        </button>
        <button
          type="button"
          onClick={() => {
            setActive(false);
            setMode('478');
            setPhaseIdx(0);
            setSecLeft(4);
          }}
          className={`px-4 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
            mode === '478' ? 'bg-indigo-600 text-white' : 'bg-slate-200 dark:bg-slate-800'
          }`}
        >
          4-7-8 Exam Calm
        </button>
      </div>

      <div className="py-8 flex items-center justify-center">
        <div
          className={`w-40 h-40 rounded-full border-4 border-cyan-400/60 flex flex-col items-center justify-center transition-all duration-1000 ${
            active ? current.scale : 'scale-100 bg-cyan-500/15'
          }`}
        >
          <span className="text-3xl font-black font-mono">{active ? secLeft : 'Ready'}</span>
          <span className="text-xs font-bold mt-1">{active ? current.label : 'Tap Start'}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          playTap();
          setPhaseIdx(0);
          setSecLeft(phases[0].secs);
          setActive((a) => !a);
        }}
        className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black cursor-pointer"
      >
        {active ? '⏸ Stop Session' : '🌬️ Start Calm Session'}
      </button>
    </div>
  );
}

// 4. Morse Code Audio + Caesar & Atbash Cipher Lab
const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--',
  '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
};

export function MorseCipherLab() {
  const [text, setText] = useState('HELLO CAMPUS');
  const [shift, setShift] = useState(3);
  const playingRef = useRef(false);

  const morse = useMemo(
    () =>
      text
        .toUpperCase()
        .split('')
        .map((ch) => (ch === ' ' ? '/' : MORSE_MAP[ch] ?? ''))
        .filter(Boolean)
        .join(' '),
    [text]
  );

  const caesar = useMemo(
    () =>
      text.replace(/[a-zA-Z]/g, (c) => {
        const base = c <= 'Z' ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - base + shift + 26) % 26) + base);
      }),
    [shift, text]
  );

  const atbash = useMemo(
    () =>
      text.replace(/[a-zA-Z]/g, (c) => {
        const base = c <= 'Z' ? 65 : 97;
        return String.fromCharCode(base + (25 - (c.charCodeAt(0) - base)));
      }),
    [text]
  );

  const playMorseAudio = async () => {
    if (playingRef.current) return;
    playingRef.current = true;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      let t = ctx.currentTime + 0.05;
      for (const sym of morse) {
        if (sym === '.' || sym === '-') {
          const dur = sym === '.' ? 0.07 : 0.21;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.frequency.value = 680;
          gain.gain.setValueAtTime(0.14, t);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + dur);
          t += dur + 0.06;
        } else if (sym === ' ') {
          t += 0.14;
        } else if (sym === '/') {
          t += 0.28;
        }
      }
      window.setTimeout(() => {
        playingRef.current = false;
        ctx.close().catch(() => {});
      }, Math.min(8000, Math.round((t - ctx.currentTime) * 1000) + 150));
    } catch {
      playingRef.current = false;
    }
  };

  return (
    <div className="space-y-3">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type message to encode..."
        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
      />
      <div className="p-3 rounded-2xl bg-slate-900 text-cyan-300 font-mono text-xs flex items-center justify-between gap-3">
        <span className="break-all">📡 {morse || '—'}</span>
        <button
          type="button"
          onClick={playMorseAudio}
          className="px-3 py-1.5 rounded-xl bg-cyan-500 text-slate-950 font-black shrink-0 flex items-center gap-1 cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5" /> Beep
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Caesar Shift (+{shift})</span>
            <input type="range" min={1} max={25} value={shift} onChange={(e) => setShift(Number(e.target.value))} className="w-24 accent-indigo-600" />
          </div>
          <p className="font-mono text-xs font-bold text-indigo-600 dark:text-amber-300 break-all">{caesar}</p>
        </div>
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1.5">
          <span className="text-xs font-bold block">Atbash Mirror</span>
          <p className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-300 break-all">{atbash}</p>
        </div>
      </div>
    </div>
  );
}

// 5. Canteen & Trip Bill Splitter
export function TripBillSplitter() {
  const [items, setItems] = useState<Array<{ id: number; name: string; paid: string }>>([
    { id: 1, name: 'Aarav', paid: '240' },
    { id: 2, name: 'Meera', paid: '120' },
    { id: 3, name: 'Rohan', paid: '0' },
  ]);
  const [newName, setNewName] = useState('');
  const [newPaid, setNewPaid] = useState('');

  const { total, perPerson, settlements } = useMemo(() => {
    const clean = items.map((x) => ({ name: x.name, paid: Math.max(0, Number(x.paid) || 0) }));
    const tot = clean.reduce((a, b) => a + b.paid, 0);
    const each = clean.length ? tot / clean.length : 0;
    const debtors = clean
      .map((x) => ({ name: x.name, bal: x.paid - each }))
      .filter((x) => x.bal < -0.01)
      .map((x) => ({ name: x.name, owe: -x.bal }));
    const creditors = clean
      .map((x) => ({ name: x.name, bal: x.paid - each }))
      .filter((x) => x.bal > 0.01)
      .map((x) => ({ name: x.name, get: x.bal }));

    const lines: string[] = [];
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
      const amt = Math.min(debtors[i].owe, creditors[j].get);
      lines.push(`${debtors[i].name} pays ${creditors[j].name} ₹${amt.toFixed(0)}`);
      debtors[i].owe -= amt;
      creditors[j].get -= amt;
      if (debtors[i].owe <= 0.01) i++;
      if (creditors[j].get <= 0.01) j++;
    }
    return { total: tot, perPerson: each, settlements: lines };
  }, [items]);

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Friend name" className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <input type="number" value={newPaid} onChange={(e) => setNewPaid(e.target.value)} placeholder="Paid" className="w-24 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <button
          type="button"
          onClick={() => {
            if (!newName.trim()) return;
            playTap();
            setItems((p) => [...p, { id: Date.now(), name: newName.trim(), paid: newPaid || '0' }]);
            setNewName('');
            setNewPaid('');
          }}
          className="px-3 py-2 rounded-xl bg-teal-600 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </div>

      <div className="space-y-1.5">
        {items.map((it) => (
          <div key={it.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
            <span className="font-bold">{it.name}</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={it.paid}
                onChange={(e) => setItems((p) => p.map((x) => (x.id === it.id ? { ...x, paid: e.target.value } : x)))}
                className="w-20 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-right"
              />
              {items.length > 2 && (
                <button type="button" onClick={() => setItems((p) => p.filter((x) => x.id !== it.id))} className="text-rose-500 p-1 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-300/60 space-y-1 text-xs">
        <p className="font-black text-teal-800 dark:text-teal-200">
          Total: ₹{total.toFixed(0)} · Fair Share: ₹{perPerson.toFixed(0)} / person
        </p>
        {settlements.length === 0 ? (
          <p className="text-teal-600 dark:text-teal-300">Everyone is settled evenly!</p>
        ) : (
          settlements.map((s) => (
            <p key={s} className="font-semibold text-slate-800 dark:text-slate-100">
              • {s}
            </p>
          ))
        )}
      </div>
    </div>
  );
}
