import React, { useMemo, useState } from 'react';
import {
  Box,
  Dices,
  Flame,
  Heart,
  Palette,
  Sparkles,
  Swords,
  User,
  Utensils,
  Volume2,
  Wand2,
  Zap,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Pet3DCanvas, type MovePreviewCue } from './Pet3DCanvas';
import {
  AVATAR_ACCESSORIES,
  AVATAR_MOODS,
  buildPetSvgDataUrl,
  computePetBattleStats,
  getPetMood,
  getPetSpecies,
  getPetStageInfo,
  loadPetState,
  PET_ACCESSORIES,
  PET_AURA_OPTIONS,
  PET_COLOR_PRESETS,
  PET_FINISH_OPTIONS,
  PET_SPECIES,
  savePetState,
  type AvatarAccessoryId,
  type AvatarMoodId,
  type PetAccessoryId,
  type PetAuraId,
  type PetFinishId,
  type PetMove,
  type PetSpeciesId,
  type PetState,
} from '../lib/avatarPet';
import {
  playBadgeUnlock,
  playBoost,
  playBossHit,
  playCoin,
  playEmoteBlast,
  playLaser,
  playPetRoar,
  playShield,
  playTap,
} from '../lib/sounds';

export function AvatarPetWidget({ compact = false }: { compact?: boolean }) {
  const { profile, isAdmin, hasUnlimitedCoins, spendCoins, updateProfileAppearance } = useAuth();
  const uid = profile?.uid ?? '';
  const [pet, setPet] = useState<PetState>(() => loadPetState(uid));
  const [msg, setMsg] = useState('');
  const [drawer, setDrawer] = useState<'none' | 'pets' | 'moves' | 'customize'>('none');
  const [emoteSeed, setEmoteSeed] = useState(0);
  const [view3D, setView3D] = useState(true);
  const [showTrainer, setShowTrainer] = useState(true);
  const [movePreview, setMovePreview] = useState<MovePreviewCue | null>(null);
  const [feedCoins, setFeedCoins] = useState<number>(15);

  const species = getPetSpecies(pet.speciesId);
  const stage = getPetStageInfo(pet.petXp);
  const mood = getPetMood(pet);
  const stats = useMemo(
    () => computePetBattleStats(pet.speciesId, stage.stage, pet.equippedAccessory, pet.wins),
    [pet.speciesId, stage.stage, pet.equippedAccessory, pet.wins]
  );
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

  const openPetFight = () => {
    playTap();
    window.dispatchEvent(new CustomEvent('madss:open-pet-fight', { detail: null }));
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
      `${species.roarTag} (+5 Beast XP)`,
      false
    );
  };

  const handlePreviewMove = (mv: PetMove) => {
    setView3D(true);
    if (mv.animStyle === 'beam') playLaser();
    else if (mv.animStyle === 'shield' || mv.animStyle === 'heal') playShield();
    else if (mv.animStyle === 'storm') playBoost();
    else playBossHit(mv.animStyle === 'slam');
    setMovePreview({ animStyle: mv.animStyle, color: mv.color, seed: Date.now() });
    setMsg(`${mv.emoji} ${mv.name}: ${mv.desc}`);
    window.setTimeout(() => setMsg(''), 2400);
  };

  const safeFeedCoins = Math.max(1, Math.min(99999, Math.round(Number(feedCoins) || 1)));
  const feedXpPreview = Math.max(10, Math.round(safeFeedCoins * 2));

  const handleFeed = async () => {
    const amt = safeFeedCoins;
    if (!hasUnlimitedCoins && (profile?.coins ?? 0) < amt) {
      setMsg(`Need ${amt} coins to feed ${pet.nickname}!`);
      return;
    }
    const ok = await spendCoins(amt).catch(() => false);
    if (!ok) {
      setMsg(`Could not spend ${amt} coins.`);
      return;
    }
    const xpGain = Math.max(10, Math.round(amt * 2));
    const hungerGain = Math.min(100, Math.max(20, amt * 2));
    const happyGain = Math.min(100, Math.max(10, amt));
    playCoin();
    window.setTimeout(() => playPetRoar(pet.speciesId), 140);
    commit(
      {
        ...pet,
        hunger: Math.min(100, pet.hunger + hungerGain),
        happiness: Math.min(100, pet.happiness + happyGain),
        petXp: pet.petXp + xpGain,
        feedsCount: pet.feedsCount + 1,
        lastInteractedAt: Date.now(),
      },
      `Fed ${amt}🪙! +${xpGain} Beast XP`,
      true
    );
  };

  const handleTrain = async () => {
    if (!isAdmin && (profile?.coins ?? 0) < 12) {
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
    if (!isAdmin && (profile?.coins ?? 0) < 30) {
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
        `All ${PET_SPECIES.length} Apex Beasts unlocked! +75 Beast XP!`,
        true
      );
    }
  };

  const handleSpeciesClick = async (speciesId: PetSpeciesId) => {
    const s = getPetSpecies(speciesId);
    const unlocked = isAdmin || pet.unlockedSpecies.includes(speciesId);
    if (unlocked) {
      playPetRoar(speciesId);
      setEmoteSeed((n) => n + 1);
      const nextUnlocked = pet.unlockedSpecies.includes(speciesId)
        ? pet.unlockedSpecies
        : [...pet.unlockedSpecies, speciesId];
      commit(
        { ...pet, speciesId, unlockedSpecies: nextUnlocked, lastInteractedAt: Date.now() },
        `Summoned ${s.name} · ${s.element}`,
        true
      );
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
    const owned = isAdmin || pet.unlockedAccessories.includes(accId);
    if (owned) {
      playTap();
      const nextUnlocked = pet.unlockedAccessories.includes(accId)
        ? pet.unlockedAccessories
        : [...pet.unlockedAccessories, accId];
      commit(
        { ...pet, unlockedAccessories: nextUnlocked, equippedAccessory: accId },
        `Equipped ${acc.name}`,
        true
      );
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
          title="Tap to trigger Beast Roar"
          className={`relative h-16 w-16 rounded-2xl bg-gradient-to-br ${species.gradient} p-1 shrink-0 shadow-lg ring-1 ring-white/25 active:scale-90 transition-transform ${
            emoteSeed > 0 ? species.entryEmoteClass : ''
          }`}
        >
          <img src={svgUrl} alt={pet.nickname} className="h-full w-full object-contain drop-shadow" />
          <span className="absolute -top-1.5 -right-1.5 text-sm">{mood.emoji}</span>
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="font-display text-sm font-extrabold text-white truncate">
              {pet.nickname} · <span className="text-cyan-300">{stage.label}</span>
            </p>
            <button
              type="button"
              onClick={openPetFight}
              className="px-3 py-1 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:opacity-95 text-white text-[10.5px] font-black uppercase tracking-wide inline-flex items-center gap-1 shadow-md active:scale-95"
            >
              <Swords className="h-3 w-3" /> 3D Pet Fight
            </button>
          </div>
          <p className="text-[11px] text-slate-300 truncate">
            {species.name} · {species.element} · HP {stats.hp} · ATK {stats.atk} · {pet.wins}W/{pet.losses}L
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

      {/* Mode & Drawer Switcher */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setView3D((v) => !v)}
          className={`text-[10px] font-bold px-2.5 py-1 rounded-xl border transition-colors inline-flex items-center gap-1 ${
            view3D
              ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-extrabold'
              : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
          }`}
        >
          <Box className="h-3 w-3" /> {view3D ? '3D On' : '3D Off'}
        </button>
        {view3D && (
          <button
            type="button"
            onClick={() => setShowTrainer((v) => !v)}
            className={`text-[10px] font-bold px-2.5 py-1 rounded-xl border transition-colors inline-flex items-center gap-1 ${
              showTrainer
                ? 'bg-violet-500/30 text-violet-200 border-violet-400/50'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            <User className="h-3 w-3" /> {showTrainer ? 'Avatar On' : 'Avatar Off'}
          </button>
        )}
        <button
          type="button"
          onClick={() => setDrawer((d) => (d === 'pets' ? 'none' : 'pets'))}
          className={`text-[10px] font-bold px-2.5 py-1 rounded-xl border transition ${
            drawer === 'pets'
              ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400'
              : 'bg-slate-800 text-cyan-200 border-cyan-500/30 hover:bg-slate-700'
          }`}
        >
          Beasts ({PET_SPECIES.length})
        </button>
        <button
          type="button"
          onClick={() => setDrawer((d) => (d === 'moves' ? 'none' : 'moves'))}
          className={`text-[10px] font-bold px-2.5 py-1 rounded-xl border transition inline-flex items-center gap-1 ${
            drawer === 'moves'
              ? 'bg-rose-500/25 text-rose-200 border-rose-400'
              : 'bg-slate-800 text-rose-200 border-rose-500/30 hover:bg-slate-700'
          }`}
        >
          <Zap className="h-3 w-3" /> Moves ({species.moves.length})
        </button>
        <button
          type="button"
          onClick={() => setDrawer((d) => (d === 'customize' ? 'none' : 'customize'))}
          className={`text-[10px] font-bold px-2.5 py-1 rounded-xl border transition inline-flex items-center gap-1 ${
            drawer === 'customize'
              ? 'bg-amber-500/25 text-amber-200 border-amber-400'
              : 'bg-slate-800 text-amber-300 border-amber-500/30 hover:bg-slate-700'
          }`}
        >
          <Palette className="h-3 w-3" /> Customize
        </button>
      </div>

      {/* 3D Beast + Trainer Avatar Interactive Stage */}
      {view3D && (
        <div className="relative h-56 sm:h-64 w-full rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-cyan-500/35 overflow-hidden shadow-inner">
          <Pet3DCanvas
            speciesId={pet.speciesId}
            accessoryId={pet.equippedAccessory}
            stage={stage.stage}
            customPrimary={pet.customPrimary}
            customAccent={pet.customAccent}
            customNeon={pet.customNeon}
            finish={pet.finish}
            aura={pet.aura}
            showTrainer={showTrainer}
            trainerMorkId={profile?.equippedMork || 'neko'}
            avatarColor={pet.avatarColor}
            avatarAccessory={pet.avatarAccessory}
            avatarMood={pet.avatarMood}
            movePreview={movePreview}
            className="h-full w-full"
            onRoar={handleRoar}
          />
          <div className="pointer-events-none absolute top-2 left-2 z-10 flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-md bg-black/70 border border-white/20 text-[10px] font-black text-cyan-300 tracking-wider uppercase">
              Stage {stage.stage} · {species.element}
            </span>
          </div>
          <div className="absolute bottom-2 right-2 z-10 flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleRoar}
              className="px-2.5 py-1 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1 shadow-md active:scale-95"
            >
              <Volume2 className="h-3 w-3" /> Roar
            </button>
          </div>
        </div>
      )}

      {!compact && (
        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={openPetFight}
              className="min-h-[36px] rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 text-white text-[11px] font-black inline-flex items-center justify-center gap-1 shadow"
            >
              <Swords className="h-3.5 w-3.5" /> Fight
            </button>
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
              className="min-h-[36px] rounded-xl bg-amber-500/20 border border-amber-500/35 text-amber-200 text-[11px] font-bold inline-flex items-center justify-center gap-1 px-1"
              title={`Feed ${safeFeedCoins} coins (+${feedXpPreview} Beast XP)`}
            >
              <Utensils className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{isAdmin ? `Feed ${safeFeedCoins} ∞` : `Feed ${safeFeedCoins}🪙`}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleTrain()}
              className="min-h-[36px] rounded-xl bg-cyan-500/20 border border-cyan-500/35 text-cyan-200 text-[11px] font-bold inline-flex items-center justify-center gap-1"
            >
              <Wand2 className="h-3.5 w-3.5" /> {isAdmin ? 'Drill ∞' : 'Drill 12'}
            </button>
          </div>

          {/* Custom Coin Feed Selector */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-900/80 border border-amber-500/25 px-2.5 py-1.5">
            <span className="text-[10px] font-extrabold text-amber-300 shrink-0">Feed Coins:</span>
            {[5, 15, 50, 100, 250].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => {
                  playTap();
                  setFeedCoins(amt);
                }}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-black border transition ${
                  safeFeedCoins === amt
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-amber-400/50'
                }`}
              >
                {amt}🪙
              </button>
            ))}
            <input
              type="number"
              min={1}
              max={99999}
              value={feedCoins}
              onChange={(e) => setFeedCoins(Math.max(1, Math.min(99999, Number(e.target.value) || 1)))}
              aria-label="Custom coin amount to feed pet"
              className="w-16 rounded-lg bg-slate-950 border border-slate-700 px-2 py-0.5 text-[10.5px] font-extrabold text-amber-200 text-center outline-none focus:border-amber-400"
            />
            <span className="ml-auto text-[9.5px] font-bold text-cyan-300">+{feedXpPreview} XP</span>
          </div>
        </div>
      )}

      {/* Beasts Drawer (24 distinct 3D Apex Pets) */}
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
              <Dices className="h-3.5 w-3.5" /> {isAdmin ? 'Pod ∞' : 'Pod 30'}
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
            {PET_SPECIES.map((s) => {
              const unlocked = isAdmin || pet.unlockedSpecies.includes(s.id);
              const active = pet.speciesId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => void handleSpeciesClick(s.id)}
                  className={`rounded-xl py-1.5 px-1 text-center border transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-950/70 text-white ring-1 ring-cyan-400/50'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                  }`}
                  title={`${s.name} (${s.element}) — ${s.abilityTitle}`}
                >
                  <span className="block text-lg leading-none">{s.emoji}</span>
                  <span className="block mt-0.5 text-[9px] font-bold truncate">
                    {unlocked ? s.name.split(' ')[1] ?? s.name : `${s.unlockCost}🪙`}
                  </span>
                  <span className="block text-[7.5px] text-slate-400">{s.element}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Moves Drawer (6 combat moves — tap to preview in 3D!) */}
      {drawer === 'moves' && (
        <div className="pt-2.5 border-t border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-300">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3 w-3 text-rose-400" /> {species.name} Moveset ({species.moves.length})
            </span>
            <span className="text-cyan-300">Tap any move to preview in 3D</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {species.moves.map((mv) => (
              <button
                key={mv.id}
                type="button"
                onClick={() => handlePreviewMove(mv)}
                style={{ borderColor: `${mv.color}66` }}
                className="rounded-2xl bg-slate-900/90 hover:bg-slate-800 border p-2.5 text-left transition active:scale-[0.98]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white">
                    {mv.emoji} {mv.name}
                  </span>
                  <span className="text-[10px] font-black text-cyan-300">
                    {mv.kind === 'shield' ? `🛡 ${mv.power}` : mv.kind === 'heal' ? `💚 +${mv.power}` : `⚔ ${mv.power}`}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-slate-400">{mv.desc}</p>
                <div className="mt-1 flex items-center gap-2 text-[9px] font-bold text-amber-300">
                  <span>{mv.energyCost === 0 ? `Charges +${mv.energyGain ?? 20}⚡` : `Cost ${mv.energyCost}⚡`}</span>
                  {mv.cooldown > 0 && <span className="text-slate-400">CD: {mv.cooldown}t</span>}
                  <span className="ml-auto uppercase text-slate-500">{mv.animStyle}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Deep 3D Customization Drawer (Accessories + Colors + Finish + Aura + 3D Avatar) */}
      {drawer === 'customize' && (
        <div className="pt-2.5 border-t border-slate-800 space-y-3">
          {/* 13 Accessories */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">
              Pet Gear & Wings ({PET_ACCESSORIES.length})
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              {PET_ACCESSORIES.map((acc) => {
                const owned = isAdmin || pet.unlockedAccessories.includes(acc.id);
                const active = pet.equippedAccessory === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => void handleAccessoryClick(acc.id)}
                    className={`rounded-xl py-1.5 px-1 text-center border transition ${
                      active
                        ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                    }`}
                    title={acc.name}
                  >
                    <span className="block text-base leading-none">{acc.emoji}</span>
                    <span className="block mt-0.5 text-[8.5px] font-bold truncate">
                      {owned ? acc.name.split(' ')[0] : `${acc.cost}🪙`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Presets + Custom Pickers */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
              Pet Colors
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PET_COLOR_PRESETS.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    commit(
                      { ...pet, customPrimary: pr.primary, customAccent: pr.accent, customNeon: pr.neon },
                      `${pr.name} palette applied!`,
                      false
                    );
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 text-[9.5px] font-bold text-slate-200 inline-flex items-center gap-1"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full inline-block border border-white/30"
                    style={{ backgroundColor: pr.primary || species.primary }}
                  />
                  {pr.name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] font-bold text-slate-300">
              <label className="flex items-center justify-between rounded-xl bg-slate-900 border border-slate-700 px-2 py-1">
                <span>Body</span>
                <input
                  type="color"
                  value={pet.customPrimary || species.primary}
                  onChange={(e) => {
                    const next = { ...pet, customPrimary: e.target.value };
                    setPet(next);
                    savePetState(uid, next);
                  }}
                  className="h-5 w-7 cursor-pointer bg-transparent border-0"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl bg-slate-900 border border-slate-700 px-2 py-1">
                <span>Accent</span>
                <input
                  type="color"
                  value={pet.customAccent || species.accent}
                  onChange={(e) => {
                    const next = { ...pet, customAccent: e.target.value };
                    setPet(next);
                    savePetState(uid, next);
                  }}
                  className="h-5 w-7 cursor-pointer bg-transparent border-0"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl bg-slate-900 border border-slate-700 px-2 py-1">
                <span>Glow</span>
                <input
                  type="color"
                  value={pet.customNeon || species.neonColor}
                  onChange={(e) => {
                    const next = { ...pet, customNeon: e.target.value };
                    setPet(next);
                    savePetState(uid, next);
                  }}
                  className="h-5 w-7 cursor-pointer bg-transparent border-0"
                />
              </label>
            </div>
          </div>

          {/* Finish & Aura */}
          <div className="grid sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase tracking-wider text-purple-300">Material Finish</p>
              <div className="flex flex-wrap gap-1">
                {PET_FINISH_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      commit({ ...pet, finish: f.id as PetFinishId }, `${f.name} finish!`, false);
                    }}
                    className={`px-2 py-1 rounded-lg text-[9.5px] font-bold border ${
                      pet.finish === f.id
                        ? 'bg-purple-500/30 border-purple-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase tracking-wider text-emerald-300">Battle Aura</p>
              <div className="flex flex-wrap gap-1">
                {PET_AURA_OPTIONS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      commit({ ...pet, aura: a.id as PetAuraId }, `${a.name} aura!`, false);
                    }}
                    className={`px-2 py-1 rounded-lg text-[9.5px] font-bold border ${
                      pet.aura === a.id
                        ? 'bg-emerald-500/30 border-emerald-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    {a.emoji} {a.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3D Trainer Avatar Customization */}
          <div className="pt-2 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black uppercase tracking-wider text-violet-300">
                3D Avatar Trainer Style
              </p>
              <button
                type="button"
                onClick={() => {
                  setView3D(true);
                  setShowTrainer(true);
                }}
                className="text-[9.5px] font-bold text-cyan-300 underline"
              >
                Preview in 3D
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {AVATAR_ACCESSORIES.map((aa) => (
                <button
                  key={aa.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    setShowTrainer(true);
                    commit({ ...pet, avatarAccessory: aa.id as AvatarAccessoryId }, `Avatar: ${aa.name}`, false);
                  }}
                  className={`px-2 py-1 rounded-lg text-[9.5px] font-bold border ${
                    pet.avatarAccessory === aa.id
                      ? 'bg-violet-500/30 border-violet-400 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {aa.emoji} {aa.name}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {AVATAR_MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    setShowTrainer(true);
                    commit({ ...pet, avatarMood: m.id as AvatarMoodId }, `Avatar stance: ${m.name}`, false);
                  }}
                  className={`px-2 py-1 rounded-lg text-[9.5px] font-bold border ${
                    pet.avatarMood === m.id
                      ? 'bg-rose-500/30 border-rose-400 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {m.emoji} {m.name}
                </button>
              ))}
              <label className="ml-auto flex items-center gap-1.5 rounded-lg bg-slate-900 border border-slate-700 px-2 py-0.5 text-[9.5px] font-bold text-slate-300">
                <span>Outfit</span>
                <input
                  type="color"
                  value={pet.avatarColor || '#38bdf8'}
                  onChange={(e) => {
                    setShowTrainer(true);
                    const next = { ...pet, avatarColor: e.target.value };
                    setPet(next);
                    savePetState(uid, next);
                  }}
                  className="h-4 w-6 cursor-pointer bg-transparent border-0"
                />
              </label>
            </div>
          </div>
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
