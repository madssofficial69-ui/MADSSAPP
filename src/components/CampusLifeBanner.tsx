import React, { useState } from 'react';
import { BarChart3, Calendar, Check, ChevronDown, ChevronUp, Users } from 'lucide-react';
import { playCoin, playTap } from '../lib/sounds';
import { useAuth } from '../contexts/AuthContext';

interface CampusEventItem {
  id: string;
  title: string;
  dateLabel: string;
  place: string;
  category: string;
}

interface CampusClubItem {
  id: string;
  name: string;
  emoji: string;
  desc: string;
}

const DAILY_POLL = {
  id: `poll_${new Date().toISOString().slice(0, 10)}`,
  question: 'Which Campus Challenge should we boost 2× XP for this week?',
  options: [
    { id: 'science', label: '🧪 3D Science Lab Mixes', baseVotes: 14 },
    { id: 'quiz', label: '⚡ 20P Quiz Battle Arena', baseVotes: 19 },
    { id: 'chess', label: '♟️ Chess & Strategy Classics', baseVotes: 16 },
    { id: 'speedread', label: '📖 Readrrr Speed Reading', baseVotes: 9 },
  ],
};

const CAMPUS_EVENTS: CampusEventItem[] = [
  { id: 'ev_sci', title: '3D Chemistry Expo & Live Mixing', dateLabel: 'Fri · 3:30 PM', place: 'Science Lab Arena', category: 'STEM' },
  { id: 'ev_quiz', title: 'Inter-Class Quiz Championship', dateLabel: 'Sat · 11:00 AM', place: 'Quiz Arena MP', category: 'Academic' },
  { id: 'ev_logic', title: 'Math & Chess Strategy Meet', dateLabel: 'Sun · 5:00 PM', place: 'Edu Games Hub', category: 'STEM' },
];

const CAMPUS_CLUBS: CampusClubItem[] = [
  { id: 'club_stem', name: 'Quantum & Chem Makers', emoji: '⚗️', desc: 'Lab reactions, physics sims & robotics' },
  { id: 'club_code', name: 'Code & Cipher Guild', emoji: '💻', desc: 'Morse, crypto puzzles & 3D builders' },
  { id: 'club_media', name: 'Campus Film & Studio', emoji: '🎬', desc: 'Photo Studio, Tapes & Audio Briefs' },
];

export function CampusLifeBanner() {
  const { profile, awardXpAndCoins } = useAuth();
  const uid = profile?.uid ?? 'guest';

  const [expanded, setExpanded] = useState(false);
  const [votedOpt, setVotedOpt] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(`madss_dailypoll_${uid}_${DAILY_POLL.id}`);
    } catch {
      return null;
    }
  });

  const [rsvps, setRsvps] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(`madss_campus_rsvp_${uid}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [clubs, setClubs] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(`madss_campus_clubs_${uid}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const handleVote = (optId: string) => {
    if (votedOpt) return;
    playCoin();
    setVotedOpt(optId);
    try {
      window.localStorage.setItem(`madss_dailypoll_${uid}_${DAILY_POLL.id}`, optId);
    } catch {
      // ignore
    }
    awardXpAndCoins(10, 5).catch(() => {});
  };

  const toggleRsvp = (id: string) => {
    playTap();
    setRsvps((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(`madss_campus_rsvp_${uid}`, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleClub = (id: string) => {
    playTap();
    setClubs((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(`madss_campus_clubs_${uid}`, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const totalVotes = DAILY_POLL.options.reduce((s, o) => s + o.baseVotes, 0) + (votedOpt ? 1 : 0);

  return (
    <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
      {/* Daily Poll Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-8 w-8 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-cyan-300 flex items-center justify-center">
            <BarChart3 className="w-4 h-4" />
          </span>
          <div>
            <p className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              Daily Campus Poll
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px]">
                +10 XP
              </span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{DAILY_POLL.question}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            playTap();
            setExpanded((e) => !e);
          }}
          className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Calendar className="w-3.5 h-3.5 text-indigo-500" />
          Events &amp; Clubs
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Poll Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {DAILY_POLL.options.map((opt) => {
          const count = opt.baseVotes + (votedOpt === opt.id ? 1 : 0);
          const pct = Math.round((count / Math.max(1, totalVotes)) * 100);
          const chosen = votedOpt === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={Boolean(votedOpt)}
              onClick={() => handleVote(opt.id)}
              className={`relative overflow-hidden rounded-xl border px-3 py-2 text-left text-xs font-bold transition cursor-pointer ${
                chosen
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/60 text-indigo-700 dark:text-cyan-200'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-indigo-400'
              }`}
            >
              {votedOpt && (
                <span
                  className="absolute inset-y-0 left-0 bg-indigo-500/15 dark:bg-cyan-500/20 pointer-events-none"
                  style={{ width: `${pct}%` }}
                />
              )}
              <span className="relative z-10 flex items-center justify-between gap-2">
                <span className="truncate">{opt.label}</span>
                {votedOpt && <span className="tabular-nums text-[11px]">{pct}%</span>}
              </span>
            </button>
          );
        })}
      </div>

      {/* Collapsible Events & Clubs */}
      {expanded && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-2">
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-cyan-500" /> Upcoming Events
            </p>
            {CAMPUS_EVENTS.map((ev) => {
              const going = rsvps.includes(ev.id);
              return (
                <div
                  key={ev.id}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{ev.title}</p>
                    <p className="text-[10px] text-slate-500">
                      {ev.dateLabel} · {ev.place}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleRsvp(ev.id)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer shrink-0 ${
                      going ? 'bg-emerald-600 text-white' : 'bg-indigo-600 text-white'
                    }`}
                  >
                    {going ? 'Going ✓' : 'RSVP'}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-indigo-500" /> Campus Clubs
            </p>
            {CAMPUS_CLUBS.map((cl) => {
              const joined = clubs.includes(cl.id);
              return (
                <div
                  key={cl.id}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">
                      {cl.emoji} {cl.name}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">{cl.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleClub(cl.id)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer shrink-0 flex items-center gap-1 ${
                      joined ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {joined ? <Check className="w-3 h-3" /> : null}
                    {joined ? 'Joined' : 'Join'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
