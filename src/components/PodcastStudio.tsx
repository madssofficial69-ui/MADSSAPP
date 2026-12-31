import React, { useEffect, useRef, useState } from 'react';
import { Download, Headphones, Loader2, Pause, Play, SkipForward, Square } from 'lucide-react';
import { playPodcastCue, playTap } from '../lib/sounds';
import { rankVoices, speakClean, stopSpeech, stripForSpeech, waitForVoices } from '../lib/speech';

interface PodcastLine {
  speaker: 'Alex' | 'Maya';
  text: string;
}

export function PodcastStudio() {
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [lines, setLines] = useState<PodcastLine[]>([]);
  const [playingIdx, setPlayingIdx] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1.25);
  const stoppedRef = useRef(true);
  const linesRef = useRef<PodcastLine[]>([]);
  const speedRef = useRef(speed);

  useEffect(() => {
    linesRef.current = lines;
  }, [lines]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    void waitForVoices();
    return () => {
      stoppedRef.current = true;
      stopSpeech();
    };
  }, []);

  const stopPlayback = () => {
    stoppedRef.current = true;
    setIsPlaying(false);
    setPlayingIdx(-1);
    stopSpeech();
  };

  const generatePodcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || busy) return;
    setBusy(true);
    setError('');
    stopPlayback();
    try {
      const resp = await fetch('/api/ai/podcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok || !Array.isArray(data.lines)) {
        throw new Error(data.error || 'Could not create brief right now.');
      }
      playPodcastCue();
      setTitle(stripForSpeech(String(data.title || topic.trim())));
      setLines(
        data.lines
          .map((l: PodcastLine) => ({
            speaker: l.speaker === 'Maya' ? 'Maya' : 'Alex',
            text: stripForSpeech(String(l.text || '')),
          }))
          .filter((l: PodcastLine) => l.text.length > 0)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate brief.');
    } finally {
      setBusy(false);
    }
  };

  const speakLine = async (idx: number) => {
    const curLines = linesRef.current;
    if (stoppedRef.current || idx >= curLines.length) {
      stopPlayback();
      return;
    }
    setPlayingIdx(idx);
    const line = curLines[idx];
    const loaded = await waitForVoices();
    const males = rankVoices(loaded, 'male');
    const females = rankVoices(loaded, 'female');
    const picked =
      line.speaker === 'Alex'
        ? males[0] ?? females[0]
        : females.find((v) => v.name !== males[0]?.name) ?? females[0] ?? males[0];

    await speakClean(line.text, {
      rate: line.speaker === 'Alex' ? speedRef.current * 1.02 : speedRef.current,
      pitch: line.speaker === 'Alex' ? 0.96 : 1.04,
      voiceName: picked?.name,
      onEnd: () => {
        if (!stoppedRef.current) {
          window.setTimeout(() => void speakLine(idx + 1), 45);
        }
      },
      onError: () => stopPlayback(),
    });
  };

  const startPlayback = (fromIdx = 0) => {
    if (lines.length === 0) return;
    playTap();
    stoppedRef.current = false;
    setIsPlaying(true);
    void speakLine(fromIdx);
  };

  const downloadTranscript = () => {
    const content = [`# ${title}`, '', ...lines.map((l) => `${l.speaker}: ${l.text}`)].join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[^a-z0-9]+/gi, '_').slice(0, 32) || 'audio-brief'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <form
        onSubmit={generatePodcast}
        className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3"
      >
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-600 to-teal-500 text-white flex items-center justify-center shrink-0">
            <Headphones className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-extrabold">Audio Briefs</h2>
            <p className="text-xs text-slate-500">
              Fast, crisp 2-host explainers — zero emojis, zero fluff
            </p>
          </div>
        </div>
        <textarea
          rows={2}
          maxLength={1200}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Type any topic (e.g., How DNS works, Newton's laws, World War I)..."
          className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-sm"
        />
        {error && <p className="text-xs text-rose-500">{error}</p>}
        <button
          type="submit"
          disabled={busy || !topic.trim()}
          className="w-full min-h-[42px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Headphones className="h-4 w-4" />}
          {busy ? 'Creating brief...' : 'Create Audio Brief'}
        </button>
      </form>

      {lines.length > 0 && (
        <div className="rounded-3xl bg-slate-950 text-white p-5 space-y-4 border border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                {isPlaying ? 'Playing' : 'Ready'} · 2-Host Brief
              </p>
              <h3 className="font-display text-lg font-extrabold truncate">{title}</h3>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="min-h-[34px] rounded-lg bg-white/10 px-2 text-xs font-bold"
              >
                <option value={1.0} className="bg-slate-900">1.0×</option>
                <option value={1.25} className="bg-slate-900">1.25×</option>
                <option value={1.4} className="bg-slate-900">1.4×</option>
                <option value={1.6} className="bg-slate-900">1.6×</option>
              </select>
              <button
                type="button"
                onClick={downloadTranscript}
                className="h-9 w-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
                title="Download script"
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => (isPlaying ? stopPlayback() : startPlayback(Math.max(0, playingIdx)))}
              className="min-h-[40px] px-5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => startPlayback(Math.min(lines.length - 1, playingIdx + 1))}
              className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1"
            >
              <SkipForward className="h-4 w-4" /> Skip
            </button>
            <button
              type="button"
              onClick={stopPlayback}
              className="h-[40px] w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
              aria-label="Stop"
            >
              <Square className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {lines.map((line, i) => {
              const active = i === playingIdx;
              return (
                <button
                  key={`${i}-${line.speaker}`}
                  type="button"
                  onClick={() => startPlayback(i)}
                  className={`w-full text-left rounded-2xl p-3 text-xs leading-relaxed transition ${
                    active ? 'bg-teal-500/20 ring-1 ring-teal-400' : 'bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <span
                    className={`font-bold mr-2 ${
                      line.speaker === 'Alex' ? 'text-sky-300' : 'text-teal-300'
                    }`}
                  >
                    {line.speaker}:
                  </span>
                  <span className="text-slate-100">{line.text}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
