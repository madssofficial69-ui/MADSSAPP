import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Coins,
  Crown,
  MailX,
  Megaphone,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  clearAppConfigBanner,
  DEFAULT_APP_CONFIG,
  isBlockedBannerText,
  subscribeAppConfig,
  type AppConfig,
} from '../lib/moderation';
import { AvatarBadge } from '../components/AvatarBadge';
import { CustomizationLockGate } from '../components/CustomizationLockGate';
import { playCoin, playSuccessFanfare, playTap } from '../lib/sounds';
import { formatRoleLabel, getSectionOption, type ClassMember, type SafetyReport } from '../lib/types';

interface AdminScreenProps {
  members: ClassMember[];
}

interface BannedEmailEntry {
  id: string;
  reason: string;
  bannedBy: string;
}

const COIN_PRESETS = [100, 500, 1000, 5000, 25000, 100000] as const;

export function AdminScreen({ members }: AdminScreenProps) {
  const {
    profile,
    isAdmin,
    isSuperAdmin,
    canBanEmails,
    canManageAdmins,
    banMember,
    unbanMember,
    donateCoinsToMember,
    setMemberAdmin,
    deleteMemberAccount,
    purgeNonAdminAccounts,
    banEmailAddress,
    unbanEmailAddress,
  } = useAuth();

  const [tab, setTab] = useState<'members' | 'emails' | 'banner' | 'reports'>('members');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmPurge, setConfirmPurge] = useState(false);

  // Coin gifting
  const [giftAmounts, setGiftAmounts] = useState<Record<string, string>>({});
  const [memberCoins, setMemberCoins] = useState<Record<string, number>>({});
  const [giftStatus, setGiftStatus] = useState<Record<string, string>>({});
  const [banReasons, setBanReasons] = useState<Record<string, string>>({});

  // Email bans
  const [emailInput, setEmailInput] = useState('');
  const [emailReason, setEmailReason] = useState('');
  const [bannedEmails, setBannedEmails] = useState<BannedEmailEntry[]>([]);

  // Global announcement banner
  const [config, setConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [savingBanner, setSavingBanner] = useState(false);

  // Reports
  const [reports, setReports] = useState<SafetyReport[]>([]);

  const showToast = (ok: boolean, text: string) => {
    setToast({ ok, text });
    window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (!isAdmin) return;
    const unsubCfg = subscribeAppConfig((cfg) => setConfig(cfg));
    return unsubCfg;
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin || tab !== 'members') return;
    let active = true;
    getDocs(query(collection(db, 'users'), limit(120)))
      .then((snap) => {
        if (!active) return;
        const map: Record<string, number> = {};
        snap.forEach((d) => {
          map[d.id] = Math.max(0, Math.round(Number(d.data().coins) || 0));
        });
        setMemberCoins(map);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdmin, tab]);

  useEffect(() => {
    if (!canBanEmails || tab !== 'emails') return;
    const q = query(collection(db, 'bannedEmails'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setBannedEmails(
          snap.docs.map((d) => ({
            id: d.id,
            reason: String(d.data().reason ?? ''),
            bannedBy: String(d.data().bannedBy ?? ''),
          }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'bannedEmails', true);
      }
    );
    return unsub;
  }, [canBanEmails, tab]);

  useEffect(() => {
    if (!isAdmin || !profile?.classId || tab !== 'reports') return;
    const q = query(
      collection(db, 'classes', profile.classId, 'reports'),
      orderBy('createdAt', 'desc'),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setReports(snap.docs.map((d) => d.data() as SafetyReport));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `classes/${profile.classId}/reports`, true);
      }
    );
    return unsub;
  }, [isAdmin, profile?.classId, tab]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = members.filter((m) => {
      if (!q) return true;
      return (
        m.displayName.toLowerCase().includes(q) ||
        m.uid.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (Boolean(a.isAdmin) !== Boolean(b.isAdmin)) return a.isAdmin ? -1 : 1;
      if (Boolean(a.banned) !== Boolean(b.banned)) return a.banned ? -1 : 1;
      return a.displayName.localeCompare(b.displayName);
    });
  }, [members, search]);

  const stats = useMemo(() => {
    let bannedCount = 0;
    let adminCount = 0;
    for (const m of members) {
      if (m.banned) bannedCount += 1;
      if (m.isAdmin) adminCount += 1;
    }
    return {
      total: members.length,
      banned: bannedCount,
      admins: adminCount,
      openReports: reports.filter((r) => r.status === 'open').length,
    };
  }, [members, reports]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto py-16 px-4 text-center space-y-3">
        <ShieldAlert className="h-10 w-10 text-rose-500 mx-auto" />
        <h1 className="font-display text-xl font-extrabold">Admin Access Required</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          This console is restricted to authorized MEHTAMEDIA administrators.
        </p>
      </div>
    );
  }

  const handleGift = async (member: ClassMember, amount: number) => {
    setBusyId(`gift_${member.uid}`);
    playTap();
    const res = await donateCoinsToMember(member.uid, amount);
    if (res.ok) {
      playCoin();
      if (typeof res.newBalance === 'number') {
        setMemberCoins((prev) => ({ ...prev, [member.uid]: res.newBalance! }));
      }
      setGiftStatus((prev) => ({ ...prev, [member.uid]: res.message }));
      window.setTimeout(() => {
        setGiftStatus((prev) => {
          const next = { ...prev };
          delete next[member.uid];
          return next;
        });
      }, 4500);
    }
    showToast(res.ok, res.message);
    setBusyId(null);
  };

  const handleBanToggle = async (member: ClassMember) => {
    setBusyId(`ban_${member.uid}`);
    playTap();
    try {
      if (member.banned) {
        await unbanMember(member.uid);
        playSuccessFanfare();
        showToast(true, `${member.displayName} has been unbanned.`);
      } else {
        await banMember(member.uid, banReasons[member.uid] ?? '');
        showToast(true, `${member.displayName} has been banned.`);
        setBanReasons((prev) => ({ ...prev, [member.uid]: '' }));
      }
    } catch (err) {
      showToast(false, err instanceof Error ? err.message : 'Moderation action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminToggle = async (member: ClassMember) => {
    setBusyId(`adm_${member.uid}`);
    playTap();
    try {
      const next = !member.isAdmin;
      await setMemberAdmin(member.uid, next);
      playSuccessFanfare();
      showToast(
        true,
        next
          ? `${member.displayName} is now an Admin (unlimited coins & ban tools)!`
          : `Removed Admin access from ${member.displayName}.`
      );
    } catch (err) {
      showToast(false, err instanceof Error ? err.message : 'Could not update admin access.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteMember = async (member: ClassMember) => {
    setBusyId(`del_${member.uid}`);
    playTap();
    const res = await deleteMemberAccount(member.uid);
    showToast(res.ok, res.message);
    setBusyId(null);
  };

  const handlePurgeNonAdmins = async () => {
    setBusyId('purge_all');
    playTap();
    const res = await purgeNonAdminAccounts();
    setConfirmPurge(false);
    setBusyId(null);
    showToast(res.ok, res.message);
  };

  const handleBanEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    setBusyId('ban_email');
    try {
      await banEmailAddress(emailInput, emailReason);
      showToast(true, `Blocked ${emailInput.trim().toLowerCase()} from signing in.`);
      setEmailInput('');
      setEmailReason('');
    } catch (err) {
      showToast(false, err instanceof Error ? err.message : 'Could not ban email.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = config.announcementText.trim().slice(0, 300);
    if (cleaned && isBlockedBannerText(cleaned)) {
      showToast(false, 'That banner message contains blocked wording and cannot be saved.');
      return;
    }
    setSavingBanner(true);
    try {
      await setDoc(doc(db, 'appConfig', 'main'), {
        announcementEnabled: Boolean(config.announcementEnabled) && cleaned.length > 0,
        announcementText: cleaned,
        announcementType: config.announcementType,
        maintenanceBanner: false,
        appVersion: (config.appVersion.trim() || '3.0').slice(0, 20),
        latestUpdateTitle: config.latestUpdateTitle.trim().slice(0, 100),
        latestUpdateBody: config.latestUpdateBody.trim().slice(0, 500),
        updatedAt: serverTimestamp(),
      });
      playSuccessFanfare();
      showToast(true, 'Global banner saved.');
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.UPDATE, 'appConfig/main', true);
      showToast(false, info.error || 'Could not update banner.');
    } finally {
      setSavingBanner(false);
    }
  };

  const handleClearBanner = async () => {
    setSavingBanner(true);
    try {
      await clearAppConfigBanner({
        appVersion: config.appVersion,
        latestUpdateTitle: '',
        latestUpdateBody: '',
      });
      setConfig((c) => ({
        ...c,
        announcementEnabled: false,
        announcementText: '',
        announcementType: 'info',
        maintenanceBanner: false,
        latestUpdateTitle: '',
        latestUpdateBody: '',
      }));
      playSuccessFanfare();
      showToast(true, 'Global banner cleared and hidden.');
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.UPDATE, 'appConfig/main', true);
      showToast(false, info.error || 'Could not clear banner.');
    } finally {
      setSavingBanner(false);
    }
  };

  const handleMarkReviewed = async (report: SafetyReport) => {
    if (!profile?.classId) return;
    setBusyId(`rep_${report.id}`);
    try {
      await updateDoc(doc(db, 'classes', profile.classId, 'reports', report.id), {
        status: 'reviewed',
      });
      showToast(true, 'Report marked as reviewed.');
    } catch (err) {
      const info = handleFirestoreError(
        err,
        OperationType.UPDATE,
        `classes/${profile.classId}/reports/${report.id}`,
        true
      );
      showToast(false, info.error || 'Failed to update report.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteReport = async (report: SafetyReport) => {
    if (!profile?.classId) return;
    setBusyId(`rep_${report.id}`);
    try {
      await deleteDoc(doc(db, 'classes', profile.classId, 'reports', report.id));
      showToast(true, 'Report deleted.');
    } catch (err) {
      const info = handleFirestoreError(
        err,
        OperationType.DELETE,
        `classes/${profile.classId}/reports/${report.id}`,
        true
      );
      showToast(false, info.error || 'Failed to delete report.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-10">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-amber-950/90 to-slate-950 border border-amber-500/40 p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              <Crown className="h-3 w-3" />
              {isSuperAdmin ? 'Owner Super Admin Console' : 'Granted Admin Console'}
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-amber-400" />
              MADSSAPP Admin
            </h1>
            <p className="text-xs text-slate-300">
              {isSuperAdmin
                ? 'Owner privileges: ∞ Unlimited Coins · Ban Users · Ban Gmail/Email · Make Admin · Live Report Alerts.'
                : 'Granted Admin privileges: Donate coins, ban/unban members, and review class reports.'}
            </p>
          </div>
          <div className="rounded-2xl bg-amber-400/15 border border-amber-400/40 px-4 py-2.5 text-right">
            <p className="text-[10px] uppercase tracking-wider font-bold text-amber-300">Your Coin Balance</p>
            <p className="text-xl font-black text-white tabular-nums">∞ Unlimited</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-2.5">
            <p className="text-lg font-extrabold tabular-nums">{stats.total}</p>
            <p className="text-[10px] uppercase tracking-wider text-slate-300">Members</p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-2.5">
            <p className="text-lg font-extrabold text-amber-300 tabular-nums">{stats.admins}</p>
            <p className="text-[10px] uppercase tracking-wider text-slate-300">Admins</p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-2.5">
            <p className="text-lg font-extrabold text-rose-300 tabular-nums">{stats.banned}</p>
            <p className="text-[10px] uppercase tracking-wider text-slate-300">Banned</p>
          </div>
        </div>
      </div>

      {toast && (
        <div
          className={`rounded-2xl px-4 py-2.5 text-xs font-bold border ${
            toast.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'members' as const, label: 'Members & Coins', icon: Users },
          ...(canBanEmails ? [{ id: 'emails' as const, label: 'Email Bans', icon: MailX }] : []),
          { id: 'banner' as const, label: 'Global Banner', icon: Megaphone },
          { id: 'reports' as const, label: 'Reports', icon: ShieldAlert },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playTap();
                setTab(t.id);
              }}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                active
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Members Tab: Donate Coins + Ban/Unban + Delete + Make Admin */}
      {tab === 'members' && (
        <div className="space-y-3">
          {/* Danger Zone: Purge Non-Admin Member Accounts (Owner Only) */}
          {isSuperAdmin && (
          <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/70 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-rose-800 dark:text-rose-200 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Account Directory Cleanup
              </p>
              <p className="text-[11px] text-rose-700/90 dark:text-rose-300/90 mt-0.5">
                Remove old test or non-admin member profiles from MEHTAMEDIA directory. (Admin accounts stay safe; Firebase Auth emails can also be cleared inside Firebase Console → Authentication.)
              </p>
            </div>
            {confirmPurge ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={busyId === 'purge_all'}
                  onClick={() => void handlePurgeNonAdmins()}
                  className="min-h-[36px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold disabled:opacity-50"
                >
                  {busyId === 'purge_all' ? 'Removing…' : 'Confirm Remove All'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmPurge(false)}
                  className="min-h-[36px] px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setConfirmPurge(true);
                }}
                className="min-h-[36px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove All {members.filter((m) => !m.isAdmin).length} Non-Admin Accounts
              </button>
            )}
          </div>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search members by name, section, role, or UID..."
              className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 pl-10 pr-4 py-2.5 text-xs font-medium outline-none focus:border-amber-400"
            />
          </div>

          <div className="space-y-2.5">
            {filteredMembers.map((m) => {
              const isSelf = m.uid === profile?.uid;
              const giftVal = giftAmounts[m.uid] ?? '1000';
              const canBanTarget = !isSelf && (!m.isAdmin || isSuperAdmin);
              return (
                <div
                  key={m.uid}
                  className={`rounded-2xl bg-white dark:bg-slate-900 border p-4 space-y-3 ${
                    m.banned
                      ? 'border-rose-300 dark:border-rose-800/70'
                      : m.isAdmin
                        ? 'border-amber-300 dark:border-amber-700/70'
                        : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarBadge
                        name={m.displayName}
                        avatarId={m.avatarId}
                        photoUrl={m.photoUrl}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-extrabold truncate">{m.displayName}</p>
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[9px] font-bold">
                              You
                            </span>
                          )}
                          {m.isAdmin && (
                            <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[9px] font-extrabold uppercase">
                              Admin
                            </span>
                          )}
                          {m.banned && (
                            <span className="px-1.5 py-0.5 rounded-md bg-rose-500/20 text-rose-700 dark:text-rose-300 text-[9px] font-extrabold uppercase">
                              Banned
                            </span>
                          )}
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold tabular-nums">
                            <Coins className="h-2.5 w-2.5" />
                            {m.isAdmin ? '∞ Unlimited' : (memberCoins[m.uid] ?? 0).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono flex items-center gap-1.5 flex-wrap">
                          <span>{formatRoleLabel(m.role)}</span>
                          {m.section && (
                            <span className={`px-1.5 py-0.2 rounded font-sans text-[10px] font-bold ${getSectionOption(m.section).badge}`}>
                              {getSectionOption(m.section).label}
                            </span>
                          )}
                          <span>· {m.uid.slice(0, 14)}…</span>
                        </p>
                      </div>
                    </div>

                    {canManageAdmins && !isSelf && (
                      <button
                        type="button"
                        disabled={busyId === `adm_${m.uid}`}
                        onClick={() => void handleAdminToggle(m)}
                        className={`min-h-[34px] px-3 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 border disabled:opacity-50 ${
                          m.isAdmin
                            ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                            : 'bg-amber-500/15 border-amber-400/60 text-amber-800 dark:text-amber-200 hover:bg-amber-500/25'
                        }`}
                      >
                        <Crown className="h-3.5 w-3.5" />
                        {m.isAdmin ? 'Remove Admin' : 'Make Admin'}
                      </button>
                    )}
                  </div>

                  {/* Donate Coins Controls */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={10000000}
                        value={giftVal}
                        onChange={(e) =>
                          setGiftAmounts((prev) => ({ ...prev, [m.uid]: e.target.value }))
                        }
                        className="w-28 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold tabular-nums"
                      />
                      <button
                        type="button"
                        disabled={busyId === `gift_${m.uid}`}
                        onClick={() => void handleGift(m, Number(giftVal))}
                        className="min-h-[34px] px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <Coins className="h-3.5 w-3.5" />
                        Donate Coins
                      </button>
                      <div className="flex flex-wrap items-center gap-1">
                        {COIN_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            disabled={busyId === `gift_${m.uid}`}
                            onClick={() => void handleGift(m, preset)}
                            className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-amber-950/60 text-[10px] font-bold tabular-nums"
                          >
                            +{preset >= 1000 ? `${preset / 1000}k` : preset}
                          </button>
                        ))}
                      </div>
                    </div>
                    {giftStatus[m.uid] && (
                      <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                        ✓ {giftStatus[m.uid]}
                      </p>
                    )}

                    {/* Ban / Unban Controls */}
                    {canBanTarget && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {!m.banned && (
                          <input
                            type="text"
                            maxLength={180}
                            value={banReasons[m.uid] ?? ''}
                            onChange={(e) =>
                              setBanReasons((prev) => ({ ...prev, [m.uid]: e.target.value }))
                            }
                            placeholder="Optional ban reason..."
                            className="flex-1 min-w-[160px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                          />
                        )}
                        <button
                          type="button"
                          disabled={busyId === `ban_${m.uid}`}
                          onClick={() => void handleBanToggle(m)}
                          className={`min-h-[34px] px-3.5 rounded-xl text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50 ${
                            m.banned ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'
                          }`}
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {m.banned ? 'Unban' : 'Ban Account'}
                        </button>
                        {!m.isAdmin && (
                          <button
                            type="button"
                            disabled={busyId === `del_${m.uid}`}
                            onClick={() => void handleDeleteMember(m)}
                            className="min-h-[34px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-extrabold inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {busyId === `del_${m.uid}` ? 'Removing…' : 'Remove'}
                          </button>
                        )}
                      </div>
                    )}
                    {m.banned && m.banReason && (
                      <p className="text-[11px] text-rose-600 dark:text-rose-400">
                        Reason: {m.banReason} {m.bannedBy ? `· by ${m.bannedBy}` : ''}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
            {filteredMembers.length === 0 && (
              <p className="text-center text-xs text-slate-500 py-8">No members match your search.</p>
            )}
          </div>
        </div>
      )}

      {/* Email Bans Tab (Owner Only) */}
      {tab === 'emails' && canBanEmails && (
        <div className="space-y-4">
          <form
            onSubmit={handleBanEmail}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
          >
            <h2 className="font-display text-sm font-extrabold flex items-center gap-1.5">
              <MailX className="h-4 w-4 text-rose-500" />
              Ban Email / Gmail Address
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Emails are stored as SHA-256 hashes so raw addresses are never exposed publicly.
            </p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="example@gmail.com"
                className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
              <input
                type="text"
                maxLength={180}
                value={emailReason}
                onChange={(e) => setEmailReason(e.target.value)}
                placeholder="Reason (optional)"
                className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={busyId === 'ban_email'}
              className="min-h-[38px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Ban className="h-3.5 w-3.5" />
              Block Email
            </button>
          </form>

          <div className="space-y-2">
            {bannedEmails.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">No banned email hashes yet.</p>
            ) : (
              bannedEmails.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-bold truncate">{entry.id.slice(0, 20)}…</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {entry.reason || 'Banned'} {entry.bannedBy ? `· by ${entry.bannedBy}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await unbanEmailAddress(entry.id);
                      showToast(true, 'Email hash removed from ban list.');
                    }}
                    className="h-8 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 text-xs font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Unban
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Global Announcement Banner Tab (Password-Protected App Customization) */}
      {tab === 'banner' && (
        <CustomizationLockGate
          title="Global Banner Customization Locked"
          subtitle="Enter the customization password to edit or publish the global banner across MADSSAPP."
        >
        <form
          onSubmit={handleSaveBanner}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-extrabold flex items-center gap-1.5">
              <Megaphone className="h-4 w-4 text-amber-500" />
              Live Global Announcement Banner
            </h2>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={config.announcementEnabled}
                onChange={(e) => setConfig((c) => ({ ...c, announcementEnabled: e.target.checked }))}
                className="rounded"
              />
              Show Banner
            </label>
          </div>

          <textarea
            rows={2}
            maxLength={300}
            value={config.announcementText}
            onChange={(e) => setConfig((c) => ({ ...c, announcementText: e.target.value }))}
            placeholder="Write a message shown to all users at the top of MADSSAPP..."
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
          />

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={config.announcementType}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  announcementType: e.target.value as AppConfig['announcementType'],
                }))
              }
              className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold"
            >
              <option value="info">Info (Blue)</option>
              <option value="update">Update (Green)</option>
              <option value="warning">Warning (Amber)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={savingBanner}
              className="min-h-[40px] px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold disabled:opacity-50"
            >
              {savingBanner ? 'Saving…' : 'Save & Publish Banner'}
            </button>
            <button
              type="button"
              disabled={savingBanner}
              onClick={handleClearBanner}
              className="min-h-[40px] px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/50 text-rose-700 dark:text-rose-300 text-xs font-extrabold disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear &amp; Hide Banner
            </button>
          </div>
        </form>
        </CustomizationLockGate>
      )}

      {/* Safety Reports Tab */}
      {tab === 'reports' && (
        <div className="space-y-2.5">
          {reports.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">All clear — no reports right now.</p>
            </div>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold">{r.reason}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        r.status === 'open'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Target: {r.targetUserId} · {r.details}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {r.status === 'open' && (
                    <button
                      type="button"
                      disabled={busyId === `rep_${r.id}`}
                      onClick={() => void handleMarkReviewed(r)}
                      className="h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                    >
                      Mark Reviewed
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === `rep_${r.id}`}
                    onClick={() => void handleDeleteReport(r)}
                    className="h-8 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-[11px] font-bold"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
