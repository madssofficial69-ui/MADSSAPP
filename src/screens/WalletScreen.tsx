import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  Plus,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  generateId,
  getTodayDateKey,
  type WalletEntry,
  type WalletEntryType,
} from '../lib/types';
import { playCoin, playTap } from '../lib/sounds';

const CURRENCIES = ['₹', '$', '€', '£'] as const;
const CURRENCY_STORAGE_KEY = 'madss_wallet_currency';

const CATEGORIES: Record<WalletEntryType, string[]> = {
  income: ['Allowance', 'Gift', 'Part-time', 'Prize', 'Other'],
  expense: ['Food', 'Books', 'Travel', 'Fun', 'Stationery', 'Other'],
  saving: ['Piggy Bank', 'Goal Fund', 'Emergency', 'Other'],
};

export function WalletScreen() {
  const { profile } = useAuth();
  const uid = profile?.uid ?? '';

  const [currency, setCurrency] = useState<string>(() => {
    try {
      return localStorage.getItem(CURRENCY_STORAGE_KEY) || '₹';
    } catch {
      return '₹';
    }
  });
  const [entries, setEntries] = useState<WalletEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add Entry form
  const [type, setType] = useState<WalletEntryType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES.expense[0]);
  const [note, setNote] = useState('');
  const [dateKey, setDateKey] = useState(() => getTodayDateKey());
  const [saving, setSaving] = useState(false);

  // Filters
  const [filterType, setFilterType] = useState<'all' | WalletEntryType>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  useEffect(() => {
    if (!CATEGORIES[type].includes(category)) {
      setCategory(CATEGORIES[type][0]);
    }
  }, [type, category]);

  useEffect(() => {
    if (!uid) {
      setEntries([]);
      setLoading(false);
      return;
    }
    const ref = collection(db, 'users', uid, 'walletEntries');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        setEntries(snap.docs.map((d) => d.data() as WalletEntry));
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/walletEntries`);
        setError('Could not load your wallet records.');
        setLoading(false);
      }
    );
    return unsub;
  }, [uid]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    let savingSum = 0;
    for (const e of entries) {
      if (e.type === 'income') income += e.amount;
      else if (e.type === 'expense') expense += e.amount;
      else savingSum += e.amount;
    }
    return {
      income,
      expense,
      saving: savingSum,
      balance: income - expense - savingSum,
    };
  }, [entries]);

  const expenseBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    let total = 0;
    for (const e of entries) {
      if (e.type !== 'expense') continue;
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
      total += e.amount;
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([cat, val]) => ({
        category: cat,
        amount: val,
        pct: total > 0 ? Math.round((val / total) * 100) : 0,
      }));
  }, [entries]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return entries
      .filter((e) => (filterType === 'all' ? true : e.type === filterType))
      .filter((e) =>
        !q
          ? true
          : e.category.toLowerCase().includes(q) ||
            e.note.toLowerCase().includes(q) ||
            e.dateKey.includes(q)
      )
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [entries, filterType, searchTerm]);

  const fmt = (n: number) => `${currency}${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!uid || !Number.isFinite(num) || num <= 0 || num > 1_000_000 || saving) return;
    setSaving(true);
    setError(null);
    const id = generateId('wal');
    try {
      await setDoc(doc(db, 'users', uid, 'walletEntries', id), {
        id,
        type,
        amount: Math.round(num * 100) / 100,
        category: category.slice(0, 32),
        note: note.trim().slice(0, 120),
        dateKey,
        createdAt: serverTimestamp(),
      });
      setAmount('');
      setNote('');
      if (type === 'income' || type === 'saving') playCoin();
      else playTap();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/walletEntries/${id}`);
      setError('Could not save entry. Please check the amount and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!uid) return;
    try {
      await deleteDoc(doc(db, 'users', uid, 'walletEntries', id));
      playTap();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/walletEntries/${id}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">My Wallet</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track your pocket money, spending, and savings — private only to you
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {CURRENCIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCurrency(c)}
              className={`min-h-[34px] min-w-[34px] rounded-lg text-sm font-bold ${
                currency === c
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-3xl madss-gradient text-white p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-medium text-white/80">
            <Wallet className="h-4 w-4" />
            Balance
          </div>
          <p className="mt-2 font-display text-xl sm:text-2xl font-extrabold tabular-nums">
            {fmt(totals.balance)}
          </p>
        </div>
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <ArrowDownLeft className="h-4 w-4" />
            Income
          </div>
          <p className="mt-2 font-display text-xl font-extrabold tabular-nums">
            {fmt(totals.income)}
          </p>
        </div>
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            <ArrowUpRight className="h-4 w-4" />
            Spent
          </div>
          <p className="mt-2 font-display text-xl font-extrabold tabular-nums">
            {fmt(totals.expense)}
          </p>
        </div>
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-teal-400">
            <PiggyBank className="h-4 w-4" />
            Saved
          </div>
          <p className="mt-2 font-display text-xl font-extrabold tabular-nums">
            {fmt(totals.saving)}
          </p>
        </div>
      </div>

      {/* Add Entry Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold">Add Money Entry</h2>
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            {(['income', 'expense', 'saving'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize ${
                  type === t
                    ? t === 'income'
                      ? 'bg-emerald-600 text-white'
                      : t === 'expense'
                        ? 'bg-rose-500 text-white'
                        : 'bg-indigo-600 text-white'
                    : 'text-slate-500'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="number"
            min="0.01"
            max="1000000"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={`Amount (${currency})`}
            className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm font-mono"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Category"
            className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold"
          >
            {CATEGORIES[type].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="date"
            value={dateKey}
            onChange={(e) => setDateKey(e.target.value)}
            className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs font-medium"
          />
          <input
            type="text"
            maxLength={120}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (optional)"
            className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!amount || Number(amount) <= 0 || saving}
            className="min-h-[42px] px-5 rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add Entry
          </button>
        </div>
      </form>

      {/* Spending Breakdown */}
      {expenseBreakdown.length > 0 && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-display text-sm font-bold">Spending by Category</h2>
          <div className="space-y-2.5">
            {expenseBreakdown.map((row) => (
              <div key={row.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{row.category}</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {fmt(row.amount)} · {row.pct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter & Money List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(['all', 'income', 'expense', 'saving'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilterType(f)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize ${
                  filterType === f
                    ? 'madss-gradient text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search note or category…"
              className="w-full min-h-[36px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 pl-8 pr-3 text-xs"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[0, 1].map((i) => (
              <div key={i} className="h-16 rounded-2xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
            No wallet entries yet. Record your allowance, spending, or savings above!
          </div>
        ) : (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {filtered.map((item) => {
              const isInc = item.type === 'income';
              const isExp = item.type === 'expense';
              return (
                <div key={item.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isInc
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : isExp
                            ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                            : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-teal-300'
                      }`}
                    >
                      {isInc ? <ArrowDownLeft className="h-4 w-4" /> : isExp ? <ArrowUpRight className="h-4 w-4" /> : <PiggyBank className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {item.note || item.category}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.category} · <span className="font-mono">{item.dateKey}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-sm font-bold font-mono tabular-nums ${
                        isInc
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isExp
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-indigo-600 dark:text-teal-300'
                      }`}
                    >
                      {isInc ? '+' : isExp ? '-' : ''}
                      {fmt(item.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label="Delete entry"
                      className="min-h-[34px] min-w-[34px] rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
