import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Bookmark, Image as ImageIcon, Save, Sparkles, Type, X } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { playSend, playTap } from '../lib/sounds';
import { PhotoStudioModal } from './PhotoStudioModal';
import {
  clearStoryDraft,
  loadStoryDraft,
  saveStoryDraft,
  toggleHighlight,
} from '../lib/storyKeep';
import {
  compressImageToDataUrl,
  generateId,
  getStoryGradient,
  QUICK_EMOJIS,
  STORY_GRADIENTS,
  STORY_TTL_MS,
} from '../lib/types';

interface StoryComposerModalProps {
  onClose: () => void;
  onCreated?: () => void;
}

export function StoryComposerModal({ onClose, onCreated }: StoryComposerModalProps) {
  const { profile } = useAuth();
  const [mode, setMode] = useState<'text' | 'photo'>('text');
  const [bgId, setBgId] = useState(STORY_GRADIENTS[0].id);
  const [caption, setCaption] = useState('');
  const [moodEmoji, setMoodEmoji] = useState('✨');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [keepHighlight, setKeepHighlight] = useState(true);
  const [fontStyle, setFontStyle] = useState<'classic' | 'bold' | 'italic' | 'mono'>('classic');
  const [textAlign, setTextAlign] = useState<'center' | 'left'>('center');
  const [audience, setAudience] = useState<'all' | 'mutual' | 'private'>(() =>
    profile?.defaultStoryAudience === 'private'
      ? 'private'
      : profile?.defaultStoryAudience === 'mutual'
        ? 'mutual'
        : 'all'
  );
  const [showPoll, setShowPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptA, setPollOptA] = useState('Yes');
  const [pollOptB, setPollOptB] = useState('No');
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!profile?.uid) return;
    const saved = loadStoryDraft(profile.uid);
    if (saved && saved.caption) {
      setMode(saved.mode);
      setBgId(saved.bgId);
      setCaption(saved.caption);
      setMoodEmoji(saved.moodEmoji);
      setDraftNote('Draft restored');
      window.setTimeout(() => setDraftNote(null), 2000);
    }
  }, [profile?.uid]);

  const handleSaveDraft = () => {
    if (!profile?.uid) return;
    saveStoryDraft(profile.uid, {
      mode,
      bgId,
      caption,
      moodEmoji,
      savedAtMs: Date.now(),
    });
    playTap();
    setDraftNote('Draft saved!');
    window.setTimeout(() => setDraftNote(null), 2000);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setCompressing(true);
    try {
      const url = await compressImageToDataUrl(file);
      setPhotoDataUrl(url);
      setMode('photo');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load photo.');
    } finally {
      setCompressing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !profile.classId) return;
    const cleanCaption = caption.trim().slice(0, 220);
    if (mode === 'text' && !cleanCaption) {
      setError('Write a short message for your Momento.');
      return;
    }
    if (mode === 'photo' && !photoDataUrl) {
      setError('Pick a photo to share.');
      return;
    }
    setSaving(true);
    setError(null);
    const id = generateId('str');
    try {
      const cleanPollQ = showPoll ? pollQuestion.trim().slice(0, 120) : '';
      const cleanOpts =
        showPoll && cleanPollQ && pollOptA.trim() && pollOptB.trim()
          ? [pollOptA.trim().slice(0, 40), pollOptB.trim().slice(0, 40)]
          : [];
      const payload = {
        id,
        classId: profile.classId,
        authorId: profile.uid,
        authorName: profile.displayName,
        authorAvatarId: profile.avatarId,
        authorPhotoUrl: profile.photoUrl ?? '',
        authorRole: profile.role,
        mediaType: mode,
        photoDataUrl: mode === 'photo' ? photoDataUrl : '',
        bgGradient: bgId,
        caption: cleanCaption,
        moodEmoji,
        fontStyle,
        audience,
        ...(cleanOpts.length === 2 ? { pollQuestion: cleanPollQ, pollOptions: cleanOpts, pollVotes: {} } : {}),
        viewerIds: [],
        reactions: {},
        expiresAtMs: Date.now() + STORY_TTL_MS,
        createdAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'classes', profile.classId, 'stories', id), payload);
      if (keepHighlight) {
        toggleHighlight(profile.uid, {
          ...payload,
          createdAt: null,
        });
      }
      clearStoryDraft(profile.uid);
      playSend();
      onCreated?.();
      onClose();
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.CREATE, `classes/${profile.classId}/stories/${id}`);
      setError(info.error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.form
        initial={{ y: 28, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 24, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handlePublish}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">New 24-Hour Momento</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Visible to your school community for 24 hours</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Momento composer"
            className="h-9 w-9 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMode('text')}
            className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'text'
                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Type className="h-4 w-4" />
            Mood / Text
          </button>
          <button
            type="button"
            onClick={() => setMode('photo')}
            className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'photo'
                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            Photo Momento
          </button>
        </div>

        {/* Live Momento Preview */}
        <div
          className={`relative h-56 rounded-2xl overflow-hidden flex flex-col items-center justify-center p-5 text-center ${
            mode === 'text' ? `bg-gradient-to-br ${getStoryGradient(bgId)}` : 'bg-slate-950'
          }`}
        >
          {mode === 'photo' ? (
            photoDataUrl ? (
              <>
                <img src={photoDataUrl} alt="Momento preview" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                {caption && (
                  <p className="relative z-10 mt-auto text-sm font-medium text-white drop-shadow">
                    {moodEmoji ? `${moodEmoji} ` : ''}
                    {caption}
                  </p>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={compressing}
                className="flex flex-col items-center gap-2 text-white/85 hover:text-white"
              >
                <ImageIcon className="h-9 w-9" />
                <span className="text-xs font-semibold">
                  {compressing ? 'Compressing photo…' : 'Tap to choose a photo (under 360 KB)'}
                </span>
              </button>
            )
          ) : (
            <>
              <span className="text-4xl mb-2 select-none">{moodEmoji}</span>
              <p
                className={`w-full text-xl text-white leading-snug break-words ${
                  textAlign === 'left' ? 'text-left' : 'text-center'
                } ${
                  fontStyle === 'bold'
                    ? 'font-display font-black tracking-tight'
                    : fontStyle === 'italic'
                      ? 'font-serif italic font-semibold'
                      : fontStyle === 'mono'
                        ? 'font-mono font-bold text-lg'
                        : 'font-display font-bold'
                }`}
              >
                {caption || 'What is happening today?'}
              </p>
            </>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFile}
          className="hidden"
        />

        {mode === 'photo' && (
          <div className="flex flex-wrap items-center gap-3">
            {photoDataUrl && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="text-xs font-semibold text-indigo-600 dark:text-teal-400 hover:underline"
              >
                Change photo
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playTap();
                setStudioOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {photoDataUrl ? 'Edit in Photo Studio' : 'Create in Photo Studio'}
            </button>
          </div>
        )}

        {mode === 'text' && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {STORY_GRADIENTS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setBgId(g.id)}
                aria-label={`${g.label} background`}
                className={`h-9 w-9 shrink-0 rounded-full bg-gradient-to-br ${g.className} transition-transform ${
                  bgId === g.id ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 scale-105' : ''
                }`}
              />
            ))}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Mood Sticker
          </label>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {QUICK_EMOJIS.slice(0, 10).map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setMoodEmoji(em === moodEmoji ? '' : em)}
                className={`h-9 w-9 shrink-0 rounded-xl text-base flex items-center justify-center ${
                  moodEmoji === em
                    ? 'bg-indigo-100 dark:bg-indigo-900/60 ring-1 ring-indigo-400'
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {em}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="story-caption" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            {mode === 'text' ? 'Your status message' : 'Caption (optional)'}
          </label>
          <textarea
            id="story-caption"
            rows={2}
            maxLength={220}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Share a quick thought, study milestone, or photo note…"
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50"
          />
          <p className="text-right text-[11px] text-slate-400 tabular-nums">{caption.length}/220</p>
        </div>

        {/* Font Style, Audience & Interactive Poll */}
        <div className="space-y-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-500">Font Style</span>
            <div className="flex gap-1">
              {(['classic', 'bold', 'italic', 'mono'] as const).map((fs) => (
                <button
                  key={fs}
                  type="button"
                  onClick={() => setFontStyle(fs)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold capitalize ${
                    fontStyle === fs ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {fs}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-500">Align &amp; Audience</span>
            <div className="flex items-center gap-1.5">
              <div className="flex gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-[11px] font-bold">
                <button type="button" onClick={() => setTextAlign('center')} className={`px-2 py-1 rounded-md ${textAlign === 'center' ? 'bg-white dark:bg-slate-900 shadow-sm' : 'text-slate-500'}`}>Center</button>
                <button type="button" onClick={() => setTextAlign('left')} className={`px-2 py-1 rounded-md ${textAlign === 'left' ? 'bg-white dark:bg-slate-900 shadow-sm' : 'text-slate-500'}`}>Left</button>
              </div>
              <div className="flex gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-[11px] font-bold">
                <button type="button" onClick={() => setAudience('all')} className={`px-2 py-1 rounded-md ${audience === 'all' ? 'bg-white dark:bg-slate-900 shadow-sm' : 'text-slate-500'}`}>Everyone</button>
                <button type="button" onClick={() => setAudience('mutual')} className={`px-2 py-1 rounded-md ${audience === 'mutual' ? 'bg-white dark:bg-slate-900 shadow-sm' : 'text-slate-500'}`}>Mutuals</button>
                <button type="button" onClick={() => setAudience('private')} className={`px-2 py-1 rounded-md ${audience === 'private' ? 'bg-white dark:bg-slate-900 shadow-sm' : 'text-slate-500'}`}>Private</button>
              </div>
            </div>
          </div>

          <div className="pt-1 border-t border-slate-200/60 dark:border-slate-800">
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={showPoll} onChange={(e) => setShowPoll(e.target.checked)} className="h-3.5 w-3.5 accent-indigo-600" />
              Add interactive quick poll
            </label>
            {showPoll && (
              <div className="mt-2 space-y-1.5">
                <input
                  type="text"
                  maxLength={120}
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="Ask a quick question…"
                  className="w-full rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <input type="text" maxLength={40} value={pollOptA} onChange={(e) => setPollOptA(e.target.value)} placeholder="Option A" className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs" />
                  <input type="text" maxLength={40} value={pollOptB} onChange={(e) => setPollOptB(e.target.value)} placeholder="Option B" className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs" />
                </div>
              </div>
            )}
          </div>
        </div>

        {error && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
        )}
        {draftNote && (
          <p className="text-xs font-semibold text-teal-600 dark:text-teal-400">{draftNote}</p>
        )}

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={keepHighlight}
            onChange={(e) => setKeepHighlight(e.target.checked)}
            className="h-4 w-4 rounded accent-teal-600"
          />
          <Bookmark className="h-3.5 w-3.5 text-amber-500" />
          Keep in my Highlights after 24 hours
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSaveDraft}
            className="min-h-[46px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <Save className="h-4 w-4" />
            Save Draft
          </button>
          <button
            type="submit"
            disabled={saving || compressing}
            className="flex-1 min-h-[46px] rounded-xl madss-gradient text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60"
          >
            {saving ? 'Sharing Momento…' : 'Share Momento'}
          </button>
        </div>
      </motion.form>
      {studioOpen && (
        <PhotoStudioModal
          initialImageUrl={photoDataUrl || undefined}
          title="Momento Photo Studio"
          onClose={() => setStudioOpen(false)}
          onApply={(editedUrl) => {
            setPhotoDataUrl(editedUrl);
            setMode('photo');
          }}
        />
      )}
    </motion.div>
  );
}
