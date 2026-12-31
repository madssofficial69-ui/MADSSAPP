import React, { useMemo, useState } from 'react';
import { Box, Dices, Flame, Heart, Sparkles, Utensils, Volume2, Wand2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Pet3DCanvas } from './Pet3DCanvas';
import {
  buildPetSvgDataUrl,
  getPetMood,
  getPetSpecies,
  getPetStageInfo,
  loadPetState,
  PET_ACCESSORIES,
  PET_SPECIES,
  savePetState,
  type PetAccessoryId,
  type PetSpeciesId,
  type PetState,
} from '../lib/avatarPet';
import { playBadgeUnlock, playCoin, playEmoteBlast, playPetRoar, playTap } from '../lib/sounds';

export function AvatarPetWidget({ compact = false }: { compact?: boolean }) {
  const { profile, spendCoins, updateProfileAppearance } = useAuth();
  const uid = profile?.uid ?? '';
  const [pet, setPet] = useState<PetState>(() => loadPetState(uid));
  const [msg, setMsg] = useState('');
  const [drawer, setDrawer] = useState<'none' | 'pets' | 'gear'>('none');
  const [emoteSeed, setEmoteSeed] = useState(0);
  const [view3D, setView3D] = useState(true);

  const species = getPetSpecies(pet.speciesId);
  const stage = getPetStageInfo(pet.petXp);
  const mood = getPetMood(pet);
  const svgUrl = useMemo(() => buildPetSvgDataUrl(pet), [pet]);

  const syncPetToFirestore = (next: PetState) => {
    const nextStage = getPetStageInfo(next.petXp).stage;
    updateProfileAppearance({
      petSpeciesId: next.speciesId,
      petNickname: next.nickname.trim().slice(0, 18) || species.name,
      petStage: nextStage,
      petAccessory: next.equippedAccessory,
    }).catch(() => {});
  };

  const commit = (next: PetState, feedback: string, syncCloud = false) => {
    setPet(next);
    savePetState(uid, next);
    if (syncCloud) {
      syncPetToFirestore(next);
    }
    setMsg(feedback);
    window.setTimeout(() => setMsg(''), 2600);
  };

  const handleRoar = () => {
    playPetRoar(pet.speciesId);
    playEmoteBlast(species.entryEmoteName);
    setEmoteSeed((s) => s + 1);
    commit(
      {
        ...pet,
        happiness: Math.min(100, pet.happiness + 8),
        petXp: pet.petXp + 5,
        lastInteractedAt: Date.now(),
      },
      `${species.roarTag} ${species.entryEmoteName}! (+5 Beast XP)`,
      false
    );
  };

  const handleFeed = async () => {
    if ((profile?.coins ?? 0) < 8) {
      setMsg('Need 8 coins for Apex Fuel!');
      return;
    }
    const ok = await spendCoins(8).catch(() => false);
    if (!ok) return;
    playCoin();
    window.setTimeout(() => playPetRoar(pet.speciesId), 140);
    commit(
      {
        ...pet,
        hunger: Math.min(100, pet.hunger + 30),
        happiness: Math.min(100, pet.happiness + 12),
        petXp: pet.petXp + 15,
        feedsCount: pet.feedsCount + 1,
        lastInteractedAt: Date.now(),
      },
      `Charged up! +15 Beast XP`,
      true
    );
  };

  const handleTrain = async () => {
    if ((profile?.coins ?? 0) < 12) {
      setMsg('Need 12 coins for Combat Drill!');
      return;
    }
    const ok = await spendCoins(12).catch(() => false);
    if (!ok) return;
    playBadgeUnlock();
    playEmoteBlast(species.id);
    setEmoteSeed((s) => s + 1);
    commit(
      {
        ...pet,
        happiness: 100,
        petXp: pet.petXp + 28,
        lastInteractedAt: Date.now(),
      },
      `${species.abilityTitle} drilled! +28 Beast XP`,
      true
    );
  };

  const handleMysteryEgg = async () => {
    const locked = PET_SPECIES.filter((s) => !pet.unlockedSpecies.includes(s.id));
    if ((profile?.coins ?? 0) < 30) {
      setMsg('Need 30 coins for an Apex Pod!');
      return;
    }
    const ok = await spendCoins(30).catch(() => false);
    if (!ok) return;
    playBadgeUnlock();
    if (locked.length > 0) {
      const picked = locked[Math.floor(Math.random() * locked.length)];
      playPetRoar(picked.id);
      setEmoteSeed((s) => s + 1);
      commit(
        {
          ...pet,
          speciesId: picked.id,
          unlockedSpecies: [...pet.unlockedSpecies, picked.id],
          petXp: pet.petXp + 25,
          lastInteractedAt: Date.now(),
        },
        `Awakened ${picked.emoji} ${picked.name}!`,
        true
      );
    } else {
      commit(
        { ...pet, petXp: pet.petXp + 75, happiness: 100, lastInteractedAt: Date.now() },
        'All Apex Beasts unlocked! +75 Beast XP!',
        true
      );
    }
  };

  const handleSpeciesClick = async (speciesId: PetSpeciesId) => {
    const s = getPetSpecies(speciesId);
    const unlocked = pet.unlockedSpecies.includes(speciesId);
    if (unlocked) {
      playPetRoar(speciesId);
      setEmoteSeed((n) => n + 1);
      commit({ ...pet, speciesId, lastInteractedAt: Date.now() }, `Summoned ${s.name} · ${s.abilityTitle}`, true);
      return;
    }
    const cost = s.unlockCost ?? 30;
    if ((profile?.coins ?? 0) < cost) {
      setMsg(`Need ${cost} coins to unlock ${s.name}.`);
      return;
    }
    const ok = await spendCoins(cost).catch(() => false);
    if (!ok) return;
    playBadgeUnlock();
    playPetRoar(speciesId);
    setEmoteSeed((n) => n + 1);
    commit(
      {
        ...pet,
        speciesId,
        unlockedSpecies: [...pet.unlockedSpecies, speciesId],
        lastInteractedAt: Date.now(),
      },
      `Unlocked & deployed ${s.name}!`,
      true
    );
  };

  const handleAccessoryClick = async (accId: PetAccessoryId) => {
    const acc = PET_ACCESSORIES.find((a) => a.id === accId);
    if (!acc) return;
    const owned = pet.unlockedAccessories.includes(accId);
    if (owned) {
      playTap();
      commit({ ...pet, equippedAccessory: accId }, `Equipped ${acc.name}`, true);
      return;
    }
    if ((profile?.coins ?? 0) < acc.cost) {
      setMsg(`Need ${acc.cost} coins for ${acc.name}.`);
      return;
    }
    const ok = await spendCoins(acc.cost).catch(() => false);
    if (!ok) return;
    playBadgeUnlock();
    commit(
      {
        ...pet,
        unlockedAccessories: [...pet.unlockedAccessories, accId],
        equippedAccessory: accId,
      },
      `Equipped ${acc.name} on ${pet.nickname}!`,
      true
    );
  };

  return (
    <div className="rounded-3xl madss-obsidian-board p-4 space-y-3">
      <div className="flex items-center gap-3.5">
        <button
          key={`pet-avatar-${pet.speciesId}-${emoteSeed}`}
          type="button"
          onClick={handleRoar}
          title="Tap to trigger Beast Roar & Entry Emote"
          className={`relative h-16 w-16 rounded-2xl bg-gradient-to-br ${species.gradient} p-1 shrink-0 shadow-lg ring-1 ring-white/25 active:scale-90 transition-transform ${
            emoteSeed > 0 ? species.entryEmoteClass : ''
          }`}
        >
          <img src={svgUrl} alt={pet.nickname} className="h-full w-full object-contain drop-shadow" />
          <span className="absolute -top-1.5 -right-1.5 text-sm">{mood.emoji}</span>
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-sm font-extrabold text-white truncate">
              {pet.nickname} · <span className="text-cyan-300">{stage.label}</span>
            </p>
            <div className="flex gap-1 shrink-0 flex-wrap justify-end">
              <button
                type="button"
                onClick={() => setView3D((v) => !v)}
                className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-colors inline-flex items-center gap-1 ${
                  view3D
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-extrabold'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                <Box className="h-2.5 w-2.5" />
                {view3D ? '3D Mode' : 'View in 3D'}
              </button>
              <button
                type="button"
                onClick={() => setDrawer((d) => (d === 'pets' ? 'none' : 'pets'))}
                className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-slate-800 text-cyan-200 border border-cyan-500/40 hover:bg-slate-700"
              >
                {drawer === 'pets' ? 'Done' : 'Beasts (10)'}
              </button>
              <button
                type="button"
                onClick={() => setDrawer((d) => (d === 'gear' ? 'none' : 'gear'))}
                className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-slate-800 text-amber-300 border border-amber-500/40 hover:bg-slate-700"
              >
                {drawer === 'gear' ? 'Done' : 'Armor'}
              </button>
            </div>
          </div>
          <p className="text-[11px] text-slate-300 truncate">
            {species.name} · {mood.label} · {species.trait}
          </p>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${species.gradient} transition-all duration-300`}
              style={{ width: `${stage.pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400">
            <span>{pet.petXp} Beast XP</span>
            <span>{stage.next ? `Next: ${stage.next.label} (${stage.next.minXp})` : 'Apex Sovereign!'}</span>
          </div>
        </div>
      </div>

      {/* 3D Beast Interactive Stage */}
      {view3D && (
        <div className="relative h-56 sm:h-64 w-full rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-cyan-500/35 overflow-hidden shadow-inner">
          <Pet3DCanvas
            speciesId={pet.speciesId}
            accessoryId={pet.equippedAccessory}
            stage={stage.stage}
            className="h-full w-full"
            onRoar={handleRoar}
          />
          <div className="pointer-events-none absolute top-2 left-2 z-10 flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-md bg-black/70 border border-white/20 text-[10px] font-black text-cyan-300 tracking-wider uppercase">
              Stage {stage.stage} · {stage.label}
            </span>
          </div>
          <button
            type="button"
            onClick={handleRoar}
            className="absolute bottom-2 right-2 z-10 px-2.5 py-1 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1 shadow-md active:scale-95"
          >
            <Volume2 className="h-3 w-3" /> Roar
          </button>
        </div>
      )}

      {/* Apex Ability + Entry Emote Banner */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-700/80 px-3 py-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-300">
              <Flame className="h-2.5 w-2.5" /> {species.abilityTitle}
            </span>
            <span className="text-[10px] font-bold text-cyan-300">{species.abilityStat}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-300 truncate">
            Entry Emote: <strong className="text-white">{species.entryEmoteName}</strong> — {species.abilityDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={handleRoar}
          className="min-h-[32px] px-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
        >
          <Volume2 className="h-3.5 w-3.5" /> Roar
        </button>
      </div>

      {!compact && (
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleRoar}
            className="min-h-[36px] rounded-xl bg-rose-500/20 border border-rose-500/35 text-rose-200 text-[11px] font-bold inline-flex items-center justify-center gap-1"
          >
            <Heart className="h-3.5 w-3.5" /> Charge
          </button>
          <button
            type="button"
            onClick={() => void handleFeed()}
            className="min-h-[36px] rounded-xl bg-amber-500/20 border border-amber-500/35 text-amber-200 text-[11px] font-bold inline-flex items-center justify-center gap-1"
          >
            <Utensils className="h-3.5 w-3.5" /> Fuel · 8🪙
          </button>
          <button
            type="button"
            onClick={() => void handleTrain()}
            className="min-h-[36px] rounded-xl bg-cyan-500/20 border border-cyan-500/35 text-cyan-200 text-[11px] font-bold inline-flex items-center justify-center gap-1"
          >
            <Wand2 className="h-3.5 w-3.5" /> Drill · 12🪙
          </button>
        </div>
      )}

      {drawer === 'pets' && (
        <div className="space-y-2.5 pt-2.5 border-t border-slate-800">
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={18}
              value={pet.nickname}
              onChange={(e) => {
                const next = { ...pet, nickname: e.target.value };
                setPet(next);
                savePetState(uid, next);
              }}
              onBlur={() => syncPetToFirestore(pet)}
              placeholder="Apex beast codename"
              className="flex-1 min-h-[36px] rounded-xl bg-slate-900 border border-slate-700 px-3 text-xs font-semibold text-white"
            />
            <button
              type="button"
              onClick={() => void handleMysteryEgg()}
              className="px-3 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
            >
              <Dices className="h-3.5 w-3.5" /> Pod · 30🪙
            </button>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {PET_SPECIES.map((s) => {
              const unlocked = pet.unlockedSpecies.includes(s.id);
              const active = pet.speciesId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => void handleSpeciesClick(s.id)}
                  className={`rounded-xl py-1.5 px-1 text-center border transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-950/60 text-white'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                  title={`${s.name} — ${s.abilityTitle}: ${s.abilityDesc}`}
                >
                  <span className="block text-lg leading-none">{s.emoji}</span>
                  <span className="block mt-0.5 text-[9px] font-bold truncate">
                    {unlocked ? s.name.split(' ')[1] ?? s.name : `${s.unlockCost}🪙`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {drawer === 'gear' && (
        <div className="pt-2.5 border-t border-slate-800 grid grid-cols-4 sm:grid-cols-7 gap-1.5">
          {PET_ACCESSORIES.map((acc) => {
            const owned = pet.unlockedAccessories.includes(acc.id);
            const active = pet.equippedAccessory === acc.id;
            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => void handleAccessoryClick(acc.id)}
                className={`rounded-xl py-1.5 px-1 text-center border transition ${
                  active
                    ? 'border-amber-400 bg-amber-950/50 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                <span className="block text-base leading-none">{acc.emoji}</span>
                <span className="block mt-0.5 text-[9px] font-bold truncate">
                  {owned ? acc.name.split(' ')[0] : `${acc.cost}🪙`}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {msg && (
        <p className="text-[11px] font-bold text-cyan-300 inline-flex items-center gap-1">
          <Sparkles className="h-3 w-3" /> {msg}
        </p>
      )}
    </div>
  );
}
