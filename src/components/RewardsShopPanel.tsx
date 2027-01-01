import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Crown,
  Flame,
  Gift,
  Lightbulb,
  Play,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  ALL_LEVELS,
  formatCoins,
  getNextXpRank,
  getXpRank,
  RARITY_STYLES,
  SHOP_ITEMS,
  TOTAL_LEVELS,
  XP_RANKS,
  type ShopCategory,
  type ShopItem,
  type ShopRarity,
} from '../lib/rewards';
import { getEntryAnimationDef, type EntryAnimationDef } from '../lib/entryAnimations';
import { Dangerous3DEntryOverlay } from './Dangerous3DEntryOverlay';
import {
  CARD_PACK_COST,
  CARD_PACKS,
  CARD_RARITY_META,
  CARDS_PER_PACK,
  openCardPack,
  type CardPackDef,
  type CardRarity,
  type PulledCardResult,
} from '../lib/cards';
import { DangerPokemonCard } from './DangerPokemonCard';
import {
  getSoundPackId,
  playBadgeUnlock,
  playCoin,
  playPackOpenStart,
  playPackReveal,
  playPackSignature,
  playSuccessFanfare,
  playSwitch,
  setSoundPackId,
} from '../lib/sounds';

type ShopFilter = 'all' | ShopCategory | 'packs' | 'ranks';
type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rarity';

export const RewardsShopPanel: React.FC = () => {
  const { profile, privateData, isAdmin, purchaseShopItem, spendCoins, equipCosmetic, updateProfileAppearance, awardXpAndCoins } = useAuth();
  const [packPulls, setPackPulls] = useState<{ pack: CardPackDef; pulls: PulledCardResult[] } | null>(null);
  const [showOddsInfo, setShowOddsInfo] = useState(false);
  const [filter, setFilter] = useState<ShopFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | ShopRarity>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [shopPage, setShopPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [previewAnimMap, setPreviewAnimMap] = useState<Record<string, number>>({});
  const [stageEntryId, setStageEntryId] = useState<string | null>(null);
  const [stageReplaySeed, setStageReplaySeed] = useState(0);
  const [fullscreenEntry, setFullscreenEntry] = useState<{ def: EntryAnimationDef; seed: number } | null>(null);
  const [activeSoundPack, setActiveSoundPack] = useState<string>(() => getSoundPackId());
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const todayKey = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();
  const chestStorageKey = `madss_daily_chest_${profile?.uid ?? 'anon'}`;
  const [chestClaimed, setChestClaimed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(chestStorageKey) === todayKey;
    } catch {
      return false;
    }
  });

  const owned = useMemo(() => new Set(privateData?.unlockedItems ?? []), [privateData?.unlockedItems]);
  const ownedCount = useMemo(
    () => SHOP_ITEMS.filter((i) => !i.consumable && owned.has(i.id)).length,
    [owned]
  );
  const nonConsumableCount = useMemo(() => SHOP_ITEMS.filter((i) => !i.consumable).length, []);
  const boostActive = Boolean(privateData?.xpBoostUntilMs && privateData.xpBoostUntilMs > Date.now());
  const boostMinsLeft = boostActive
    ? Math.max(1, Math.ceil(((privateData?.xpBoostUntilMs ?? 0) - Date.now()) / 60000))
    : 0;
  const quizHints = privateData?.quizHints ?? 0;
  const streakFreezes = privateData?.streakFreezes ?? 0;
  const rank = getXpRank(profile?.level ?? 1);
  const nextRank = getNextXpRank(profile?.level ?? 1);

  const categoryCounts = useMemo(() => {
    const counts: Record<ShopCategory, number> = {
      frame: 0,
      badge: 0,
      powerup: 0,
      banner: 0,
      soundpack: 0,
      entry: 0,
      mork: 0,
    };
    SHOP_ITEMS.forEach((i) => {
      counts[i.category] += 1;
    });
    return counts;
  }, []);

  const showToast = (ok: boolean, text: string) => {
    setToast({ ok, text });
    window.setTimeout(() => setToast(null), 2800);
  };

  const launchEntryPreview = (entryId: string) => {
    const def = getEntryAnimationDef(entryId);
    if (!def) return;
    setStageEntryId(def.id);
    setStageReplaySeed((s) => s + 1);
    setPreviewAnimMap((prev) => ({
      ...prev,
      [def.id]: (prev[def.id] ?? 0) + 1,
    }));
    setFullscreenEntry((prev) => ({ def, seed: (prev?.seed ?? 0) + 1 }));
  };

  const handleBuy = async (item: ShopItem) => {
    setBusyId(item.id);
    const res = await purchaseShopItem(item.id);
    setBusyId(null);
    if (res.ok) {
      if (item.category === 'entry') {
        launchEntryPreview(item.id);
      } else if (item.category === 'badge' || item.rarity === 'legendary') {
        playBadgeUnlock();
      } else {
        playCoin();
      }
      if (item.category === 'soundpack') {
        setSoundPackId(item.id);
        setActiveSoundPack(item.id);
      }
    }
    showToast(res.ok, res.message);
  };

  const handleEquip = async (item: ShopItem) => {
    if (item.category === 'soundpack') {
      setSoundPackId(item.id);
      setActiveSoundPack(item.id);
      showToast(true, `Switched sound pack to ${item.name}!`);
      return;
    }
    if (item.category === 'banner') {
      setBusyId(item.id);
      try {
        await updateProfileAppearance({ bannerId: item.id as never });
        playSuccessFanfare();
        showToast(true, `${item.name} banner equipped!`);
      } catch {
        showToast(false, 'Could not equip banner right now.');
      } finally {
        setBusyId(null);
      }
      return;
    }
    if (item.category === 'mork') {
      setBusyId(item.id);
      const ok = await equipCosmetic('mork', item.id);
      setBusyId(null);
      if (!ok) {
        showToast(false, `Could not equip ${item.name} right now.`);
        return;
      }
      playSuccessFanfare();
      showToast(true, `${item.name} is now your active 3D Mork Buddy!`);
      return;
    }
    if (item.category !== 'frame' && item.category !== 'badge' && item.category !== 'entry') return;
    setBusyId(item.id);
    const slot = item.category;
    const isEquipped =
      (slot === 'frame' && profile?.equippedFrame === item.id) ||
      (slot === 'badge' && profile?.equippedBadge === item.id) ||
      (slot === 'entry' && profile?.equippedEntry === item.id);
    const ok = await equipCosmetic(slot, isEquipped ? 'none' : item.id);
    setBusyId(null);
    if (!ok) {
      showToast(false, `Could not ${isEquipped ? 'remove' : 'equip'} ${item.name}. Please try again.`);
      return;
    }
    if (slot === 'entry' && !isEquipped) {
      launchEntryPreview(item.id);
    } else {
      playSwitch();
    }
    showToast(true, isEquipped ? `${item.name} removed.` : `${item.name} equipped!`);
  };

  const handleBuyPack = async (pack: CardPackDef) => {
    if (!profile) return;
    if (!isAdmin && profile.coins < CARD_PACK_COST) {
      showToast(false, `Need ${CARD_PACK_COST} coins to open ${pack.name}!`);
      return;
    }
    setBusyId(pack.id);
    try {
      const ok = await spendCoins(CARD_PACK_COST);
      if (!ok) {
        showToast(false, 'Not enough coins right now.');
        return;
      }
      playPackOpenStart();
      const { pulls } = openCardPack(profile.uid, pack.id);
      const topPull = [...pulls].sort(
        (a, b) => CARD_RARITY_META[b.card.rarity].order - CARD_RARITY_META[a.card.rarity].order
      )[0];
      if (topPull) {
        window.setTimeout(() => playPackReveal(topPull.card.rarity), 220);
      }
      setPackPulls({ pack, pulls });
      showToast(true, `Opened ${pack.name} — collected ${CARDS_PER_PACK} Special Animals!`);
    } catch {
      showToast(false, 'Could not open card pack right now.');
    } finally {
      setBusyId(null);
    }
  };

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = SHOP_ITEMS.filter((i) => {
      if (filter !== 'all' && filter !== 'ranks' && filter !== 'packs' && i.category !== filter) return false;
      if (rarityFilter !== 'all' && i.rarity !== rarityFilter) return false;
      if (ownedOnly && (i.consumable || !owned.has(i.id))) return false;
      if (q && !`${i.name} ${i.description} ${i.category} ${i.rarity}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rarity') {
      list = [...list].sort(
        (a, b) => RARITY_STYLES[b.rarity].order - RARITY_STYLES[a.rarity].order || a.price - b.price
      );
    }
    return list;
  }, [filter, rarityFilter, ownedOnly, owned, search, sortBy]);

  if (!profile) return null;

  return (
    <div className="space-y-4">
      {/* Separate XP vs Coins Banner */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-4 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
              <Zap className="h-3.5 w-3.5" /> XP Progression (Free)
            </span>
            <span className="text-lg">{rank.badge}</span>
          </div>
          <p className="mt-2 text-xl font-extrabold tracking-tight">{rank.title}</p>
          <p className="text-xs text-indigo-100">
            Level {profile.level} · {profile.xp} XP
            {nextRank ? ` · Next rank at Lv ${nextRank.minLevel}` : ' · Max rank reached!'}
          </p>
          {boostActive && (
            <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[11px] font-bold text-amber-100">
              <Sparkles className="h-3 w-3" /> 2× XP Active ({boostMinsLeft}m left)
            </div>
          )}
        </div>

        <div className="rounded-3xl bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 p-4 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
              <Coins className="h-3.5 w-3.5" /> Coin Wallet (Shop)
            </span>
            <ShoppingBag className="h-5 w-5 opacity-90" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tracking-tight">
            {isAdmin ? formatCoins(profile.coins, true) : `${profile.coins.toLocaleString()} Coins`}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-amber-100">
            <span className="inline-flex items-center gap-1">
              <Lightbulb className="h-3.5 w-3.5" /> {quizHints} hints
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Shield className="h-3.5 w-3.5" /> {streakFreezes} freezes
            </span>
            <span>·</span>
            <span>
              {ownedCount}/{nonConsumableCount} owned
            </span>
          </div>
        </div>
      </div>

      {/* Daily Bonus Chest + Quick Coin Uses */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-200/80 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 p-4 dark:border-amber-900/60 dark:from-amber-950/30 dark:via-slate-900 dark:to-orange-950/30">
        <div className="flex items-center gap-3 min-w-0">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-400 text-slate-950 shadow-sm">
            <Gift className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-slate-900 dark:text-white">
              Daily Bonus Coin Chest
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {chestClaimed
                ? 'Claimed today! Come back tomorrow for +25 Coins & +20 XP.'
                : 'Claim your free daily chest for +25 Coins & +20 XP!'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={chestClaimed || busyId === 'daily-chest'}
            onClick={async () => {
              setBusyId('daily-chest');
              try {
                await awardXpAndCoins(20, 25);
                window.localStorage.setItem(chestStorageKey, todayKey);
                setChestClaimed(true);
                playSuccessFanfare();
                showToast(true, 'Daily Chest opened! +25 Coins & +20 XP');
              } catch {
                showToast(false, 'Could not open chest right now.');
              } finally {
                setBusyId(null);
              }
            }}
            className="min-h-[38px] rounded-xl bg-amber-500 px-4 text-xs font-extrabold text-white shadow-sm hover:bg-amber-600 disabled:opacity-50"
          >
            {chestClaimed ? 'Opened Today ✓' : 'Open Chest (+25c)'}
          </button>
          <button
            type="button"
            onClick={() => {
              playSwitch();
              setFilter('powerup');
            }}
            className="min-h-[38px] rounded-xl bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-800 px-3.5 text-xs font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-100/60"
          >
            Spend on Power-Ups →
          </button>
        </div>
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold shadow-sm ${
            toast.ok
              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900/60'
              : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-900/60'
          }`}
        >
          {toast.ok ? <Check className="h-4 w-4" /> : <Coins className="h-4 w-4" />}
          {toast.text}
        </div>
      )}

      {/* Search + Sort + Owned toggle */}
      {filter !== 'ranks' && filter !== 'packs' && (
        <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setShopPage(1);
              }}
              placeholder={`Search ${SHOP_ITEMS.length} shop items (112 3D skins, frames, badges, banners...)`}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs font-medium text-slate-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-indigo-900/40"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setShopPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={rarityFilter}
              onChange={(e) => {
                setRarityFilter(e.target.value as 'all' | ShopRarity);
                setShopPage(1);
              }}
              aria-label="Filter by rarity"
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All Rarities</option>
              <option value="common">Common</option>
              <option value="rare">Rare</option>
              <option value="epic">Epic</option>
              <option value="legendary">Legendary</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setShopPage(1);
              }}
              aria-label="Sort shop items"
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low → High</option>
              <option value="price-desc">Price: High → Low</option>
              <option value="rarity">Highest Rarity</option>
            </select>
            <button
              type="button"
              onClick={() => {
                setOwnedOnly((v) => !v);
                setShopPage(1);
              }}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                ownedOnly
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              Owned ({ownedCount})
            </button>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/80">
        {(
          [
            { id: 'all', label: `All (${SHOP_ITEMS.length})` },
            { id: 'mork', label: `Mork AI (${categoryCounts.mork})` },
            { id: 'packs', label: `Card Packs (${CARD_PACKS.length})` },
            { id: 'entry', label: `Entry FX (${categoryCounts.entry})` },
            { id: 'frame', label: `Frames (${categoryCounts.frame})` },
            { id: 'badge', label: `Badges (${categoryCounts.badge})` },
            { id: 'powerup', label: `Power-Ups (${categoryCounts.powerup})` },
            { id: 'banner', label: `Banners (${categoryCounts.banner})` },
            { id: 'soundpack', label: `Sounds (${categoryCounts.soundpack})` },
            { id: 'ranks', label: 'XP Ranks' },
          ] as { id: ShopFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              playSwitch();
              setFilter(tab.id);
              setShopPage(1);
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              filter === tab.id
                ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filter === 'packs' ? (
        <div className="space-y-4">
          <div className="rounded-3xl madss-obsidian-board p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-cyan-300 border border-cyan-400/40">
                Apex Fauna Packs · {CARD_PACK_COST} Coins = {CARDS_PER_PACK} Cards
              </span>
              <h3 className="mt-1.5 text-base font-extrabold text-white">
                Special Animal Collectible Card Packs
              </h3>
              <p className="text-xs text-slate-300">
                Every pack pulls {CARDS_PER_PACK} distinct Special Animals. Check collected cards anytime in Gallery → My Cards!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowOddsInfo((v) => !v)}
              className="min-h-[34px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 px-3 text-xs font-bold text-cyan-200"
            >
              {showOddsInfo ? 'Hide Drop Odds' : 'Drop Odds (6 Tiers)'}
            </button>
          </div>

          {showOddsInfo && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
              {(Object.keys(CARD_RARITY_META) as CardRarity[]).map((r) => {
                const m = CARD_RARITY_META[r];
                return (
                  <div key={r} className="rounded-xl bg-slate-950 text-white p-2.5 border border-slate-800 flex items-center justify-between gap-2">
                    <span className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${m.badgeClass}`}>
                      {m.label}
                    </span>
                    <span className="text-[11px] font-bold text-slate-200">{m.oddsLabel}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CARD_PACKS.map((pack) => {
              const canAfford = isAdmin || profile.coins >= CARD_PACK_COST;
              return (
                <div
                  key={pack.id}
                  className="rounded-3xl madss-obsidian-board p-4 flex flex-col justify-between gap-3"
                  style={{ borderColor: pack.borderGlow }}
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${pack.gradient} text-3xl shadow-lg ring-1 ring-white/25`}>
                        {pack.emoji}
                      </div>
                      <div className="min-w-0">
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                          {CARDS_PER_PACK} Cards Inside
                        </span>
                        <h4 className="mt-1 text-sm font-extrabold text-white truncate">{pack.name}</h4>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{pack.tagline}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-400">
                      <Coins className="h-3.5 w-3.5" /> {isAdmin ? '∞ Unlimited' : `${CARD_PACK_COST} Coins`}
                    </span>
                    <button
                      type="button"
                      disabled={busyId === pack.id || !canAfford}
                      onClick={() => void handleBuyPack(pack)}
                      className="rounded-xl bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-sm disabled:opacity-45"
                    >
                      {busyId === pack.id ? 'Opening...' : 'Open Pack'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : filter === 'ranks' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 dark:border-indigo-900/60 dark:bg-indigo-950/40">
            <div>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {XP_RANKS.length} Rank Tiers · {TOTAL_LEVELS} Total Levels
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Every 100 XP raises your level. Current: <strong>Level {profile.level}</strong> ({profile.xp} XP)
              </p>
            </div>
            <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-extrabold text-white">
              {rank.badge} {rank.title}
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {XP_RANKS.map((r) => {
              const unlocked = profile.level >= r.minLevel;
              return (
                <div
                  key={r.title}
                  className={`flex items-center gap-3 rounded-2xl border p-3.5 transition ${
                    unlocked
                      ? 'border-indigo-200 bg-indigo-50/70 dark:border-indigo-900/60 dark:bg-indigo-950/40'
                      : 'border-slate-200 bg-white opacity-70 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-xl shadow-sm dark:bg-slate-800">
                    {r.badge}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{r.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Requires Level {r.minLevel} · {(r.minLevel - 1) * 100} XP
                    </p>
                  </div>
                  {unlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <Crown className="h-3 w-3" /> Unlocked
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      Lv {r.minLevel}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                All {TOTAL_LEVELS} Levels Roadmap
              </h3>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                {Math.min(TOTAL_LEVELS, profile.level)} / {TOTAL_LEVELS} reached
              </span>
            </div>
            <div className="grid max-h-72 grid-cols-5 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-10">
              {ALL_LEVELS.map((m) => {
                const reached = profile.level >= m.level;
                const isCurrent = profile.level === m.level;
                return (
                  <div
                    key={m.level}
                    title={`Level ${m.level} · ${m.xpRequired} XP · ${m.rankTitle}`}
                    className={`rounded-xl border p-1.5 text-center transition ${
                      isCurrent
                        ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-300 dark:border-amber-500 dark:bg-amber-950/40'
                        : reached
                          ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/30'
                          : 'border-slate-200 bg-slate-50/60 opacity-65 dark:border-slate-800 dark:bg-slate-950/60'
                    }`}
                  >
                    <p className="text-xs font-extrabold tabular-nums text-slate-900 dark:text-white">
                      {m.level}
                    </p>
                    <p className="text-[9px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {m.xpRequired}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between px-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>
              Showing <strong className="text-slate-900 dark:text-white">{visibleItems.length}</strong> of{' '}
              {SHOP_ITEMS.length} shop options
            </span>
            {search || rarityFilter !== 'all' || ownedOnly ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setRarityFilter('all');
                  setOwnedOnly(false);
                }}
                className="font-bold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Reset filters
              </button>
            ) : null}
          </div>

          {filter === 'entry' && (() => {
            const activeEntryDef =
              getEntryAnimationDef(stageEntryId ?? undefined) ||
              getEntryAnimationDef(profile.equippedEntry) ||
              getEntryAnimationDef('entry-madss-sovereign');
            return activeEntryDef ? (
              <div
                key={`stage-${activeEntryDef.id}-${stageReplaySeed}`}
                className={`rounded-3xl madss-obsidian-board p-4 text-white ${activeEntryDef.animClass}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${activeEntryDef.previewClass} text-2xl shadow-md ring-1 ring-white/25`}>
                      {activeEntryDef.emoji}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-cyan-200 ring-1 ring-cyan-400/40">
                          Entry Board Preview
                        </span>
                        <span className="text-[11px] font-bold text-slate-300">{activeEntryDef.group}</span>
                      </div>
                      <p className="mt-1 truncate text-base font-extrabold text-white">
                        {activeEntryDef.name}
                      </p>
                      <p className="text-xs text-slate-300">
                        {profile.equippedEntry === activeEntryDef.id
                          ? 'Equipped on your profile board — plays whenever friends open your profile.'
                          : activeEntryDef.description}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      launchEntryPreview(activeEntryDef.id);
                    }}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 text-xs font-extrabold text-slate-950 shadow-sm hover:bg-cyan-400"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Replay Entry
                  </button>
                </div>
              </div>
            ) : null;
          })()}

          {fullscreenEntry && (
            <Dangerous3DEntryOverlay
              key={`shop-entry-${fullscreenEntry.def.id}-${fullscreenEntry.seed}`}
              memberName={profile?.displayName || 'You'}
              entryId={fullscreenEntry.def.id}
              entryName={fullscreenEntry.def.name}
              group={fullscreenEntry.def.group}
              rarity={fullscreenEntry.def.rarity}
              onDone={() => setFullscreenEntry(null)}
            />
          )}

          {visibleItems.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
              No shop items match your current filter. Try clearing your search!
            </div>
          ) : (() => {
            const pageSize = 24;
            const totalPages = Math.max(1, Math.ceil(visibleItems.length / pageSize));
            const safePage = Math.min(shopPage, totalPages);
            const pagedItems = visibleItems.slice((safePage - 1) * pageSize, safePage * pageSize);

            return (
            <div className="space-y-4">
              {totalPages > 1 && (
                <div className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setShopPage((p) => Math.max(1, p - 1))}
                    className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
                  >
                    ← Prev
                  </button>
                  <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                    Page {safePage} / {totalPages} · Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, visibleItems.length)} of {visibleItems.length}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setShopPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
                  >
                    Next →
                  </button>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pagedItems.map((item) => {
                const activeMork = profile.equippedMork || 'neko';
                const isEquipped =
                  (item.category === 'frame' && profile.equippedFrame === item.id) ||
                  (item.category === 'badge' && profile.equippedBadge === item.id) ||
                  (item.category === 'entry' && profile.equippedEntry === item.id) ||
                  (item.category === 'banner' && profile.bannerId === item.id) ||
                  (item.category === 'mork' && activeMork === item.id.replace(/^mork-/, '')) ||
                  (item.category === 'soundpack' && activeSoundPack === item.id);
                const isOwned =
                  item.price === 0 || (!item.consumable && (isAdmin || owned.has(item.id) || isEquipped));
                const canAfford = isAdmin || profile.coins >= item.price;
                const rarityStyle = RARITY_STYLES[item.rarity];
                const entryDef = item.category === 'entry' ? getEntryAnimationDef(item.id) : null;
                const previewKey = previewAnimMap[item.id] ?? 0;

                return (
                  <div
                    key={`${item.id}-${previewKey}`}
                    className={`flex flex-col justify-between gap-3 rounded-3xl border bg-white p-4 shadow-sm transition hover:shadow-md dark:bg-slate-900 ${
                      previewKey > 0 && entryDef ? entryDef.animClass : ''
                    } ${
                      isEquipped
                        ? 'border-indigo-400 ring-2 ring-indigo-100 dark:border-indigo-500 dark:ring-indigo-900/40'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-start gap-3">
                        {item.category === 'frame' ? (
                          <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-lg dark:bg-slate-800 ${item.previewClass}`}>
                            {item.emoji}
                          </div>
                        ) : item.category === 'banner' ? (
                          <div className={`grid h-11 w-16 shrink-0 place-items-center rounded-xl bg-gradient-to-r ${item.previewClass} text-lg shadow-sm ring-1 ring-slate-900/15 dark:ring-white/15`}>
                            {item.emoji}
                          </div>
                        ) : (
                          <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${item.previewClass} text-xl shadow-sm ring-1 ring-slate-900/15 dark:ring-white/15`}>
                            {item.emoji}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                              {item.name}
                            </p>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${rarityStyle.chip}`}>
                              {rarityStyle.label}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                              {item.category === 'soundpack'
                                ? 'sound'
                                : item.category === 'entry'
                                  ? 'entry fx'
                                  : item.category === 'mork'
                                    ? '3D Mork AI'
                                    : item.category}
                            </span>
                            {item.effect && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                <Flame className="h-2.5 w-2.5" /> {item.effect.label}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-600 dark:text-amber-400">
                        <Coins className="h-3.5 w-3.5" /> {isAdmin ? '∞ Free' : item.price}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {item.category === 'entry' && (
                          <button
                            type="button"
                            onClick={() => {
                              launchEntryPreview(item.id);
                            }}
                            title="Preview profile entry animation"
                            className="inline-flex h-8 items-center gap-1 rounded-xl bg-indigo-100 px-2.5 text-[11px] font-bold text-indigo-800 hover:bg-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            Preview
                          </button>
                        )}
                        {item.category === 'soundpack' && (
                          <button
                            type="button"
                            onClick={() => playPackSignature(item.id)}
                            title={`Preview ${item.name} sound`}
                            className="inline-flex h-8 items-center gap-1 rounded-xl bg-slate-100 px-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            Listen
                          </button>
                        )}
                        {isOwned ? (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleEquip(item)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                              isEquipped
                                ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {isEquipped
                              ? item.category === 'banner' || item.category === 'soundpack' || item.category === 'mork'
                                ? 'Active'
                                : 'Equipped'
                              : 'Equip'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === item.id || !canAfford}
                            onClick={() => handleBuy(item)}
                            className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {busyId === item.id ? 'Buying...' : item.consumable ? 'Buy & Use' : 'Buy'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              </div>
              {totalPages > 1 && (
                <div className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setShopPage((p) => Math.max(1, p - 1))}
                    className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
                  >
                    ← Prev
                  </button>
                  <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                    Page {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setShopPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
            );
          })()}
        </>
      )}

      {/* 6-Card Pack Opening Reveal Modal */}
      {packPulls && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPackPulls(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl madss-obsidian-board p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{packPulls.pack.emoji}</span>
                <div>
                  <h3 className="font-display text-base font-extrabold text-white">
                    {packPulls.pack.name} Opened!
                  </h3>
                  <p className="text-xs text-cyan-300">
                    6 Special Animals added to Gallery → My Cards
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPackPulls(null)}
                className="h-9 w-9 rounded-xl bg-slate-800 text-white flex items-center justify-center hover:bg-slate-700"
                aria-label="Close pack reveal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {packPulls.pulls.map((p, idx) => (
                <DangerPokemonCard
                  key={`${p.card.id}-${idx}`}
                  card={p.card}
                  unlocked
                  isNew={p.isNew}
                  count={p.newCount}
                  size="grid"
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPackPulls(null)}
              className="w-full min-h-[42px] rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold"
            >
              Collect All to My Cards
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
