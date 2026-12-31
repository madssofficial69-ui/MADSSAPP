import React, { useEffect, useMemo, useState } from 'react';
import { Bot, CheckCircle2, ChevronDown, GraduationCap, Lightbulb, Sparkles, Volume2 } from 'lucide-react';
import { getBotPersona } from '../lib/botPersonas';
import { playCoachTip, playTap } from '../lib/sounds';
import { speakClean } from '../lib/speech';

interface GameBotCoachBannerProps {
  gameId: string;
  mode: 'edu' | '3d' | 'classic' | '2p';
  title?: string;
  liveHint?: string;
  defaultExpanded?: boolean;
}

export function GameBotCoachBanner({
  gameId,
  mode,
  title,
  liveHint,
  defaultExpanded = false,
}: GameBotCoachBannerProps) {
  const persona = useMemo(() => getBotPersona(gameId, mode, title), [gameId, mode, title]);
  const [open, setOpen] = useState(defaultExpanded);
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    setStepIdx(0);
    setOpen(defaultExpanded);
  }, [gameId, mode, defaultExpanded]);

  const handleToggleTeach = () => {
    playCoachTip();
    setOpen((o) => !o);
  };

  const handleSpeakTip = () => {
    playTap();
    const spoken = `${persona.name}, ${persona.title}. Step ${stepIdx + 1}: ${persona.teachSteps[stepIdx] ?? persona.taunt} Pro tip: ${persona.proTip}`;
    void speakClean(spoken);
  };

  return (
    <div className="rounded-2xl madss-obsidian-board p-3.5 text-white space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="h-10 w-10 rounded-xl bg-cyan-500/15 border border-cyan-400/45 flex items-center justify-center text-xl shrink-0">
            {persona.avatarEmoji}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-extrabold text-white truncate flex items-center gap-1">
                <Bot className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                {persona.name}
              </span>
              <span className="rounded-md bg-cyan-500/20 border border-cyan-400/40 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-cyan-200">
                {persona.title}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 truncate mt-0.5">
              {liveHint ? liveHint : `“${persona.taunt}”`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleSpeakTip}
            aria-label="Listen to coach"
            title="Listen to Bot Coach"
            className="min-h-[34px] w-9 rounded-xl bg-white/10 hover:bg-white/20 text-cyan-200 flex items-center justify-center transition-colors"
          >
            <Volume2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleToggleTeach}
            className={`min-h-[34px] px-3 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-all ${
              open
                ? 'bg-cyan-400 text-slate-950'
                : 'bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/45 text-cyan-200'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            Teach &amp; Play
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {open && (
        <div className="pt-2.5 border-t border-white/10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              Interactive Strategy Walkthrough · Step {stepIdx + 1}/{persona.teachSteps.length}
            </span>
            <div className="flex items-center gap-1">
              {persona.teachSteps.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    playTap();
                    setStepIdx(idx);
                  }}
                  className={`h-6 px-2 rounded-lg text-[10px] font-extrabold transition ${
                    stepIdx === idx
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-white/10 text-slate-300 hover:bg-white/20'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1.5">
            {persona.teachSteps.map((step, idx) => {
              const active = idx === stepIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    playTap();
                    setStepIdx(idx);
                  }}
                  className={`w-full text-left flex items-start gap-2 rounded-lg px-2 py-1.5 text-xs transition ${
                    active ? 'bg-cyan-500/20 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 mt-0.5 ${active ? 'text-cyan-300' : 'text-slate-600'}`}
                  />
                  <span>{step}</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl bg-amber-500/15 border border-amber-400/35 px-3 py-2 flex items-start gap-2 text-[11px] text-amber-200">
            <Lightbulb className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              <strong className="text-amber-300">Pro Tip:</strong> {persona.proTip}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
