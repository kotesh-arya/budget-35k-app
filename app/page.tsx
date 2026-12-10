'use client';

import React, { Suspense, useEffect, useState, useCallback } from 'react';
import { BLUEPRINT_CATEGORIES, MONTHLY_SALARY, WEEKLY_SBI_TARGETS } from '@/lib/blueprint';
import { Bell, PlusCircle, Trash2, ShieldCheck, Wallet, CheckCircle2, AlertTriangle } from 'lucide-react';

interface Expense {
  id: string;
  spent_date: string;
  category: string;
  merchant: string;
  amount: number;
  account: string;
}

interface AlertLog {
  id: string;
  sent_at: string;
  alert_type: string;
  subject: string;
}

export default function BudgetTrackerPage() {
  return (
    <Suspense fallback={null}>
      <BudgetTracker />
    </Suspense>
  );
}

function BudgetTracker() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [alerts, setAlerts] = useState<AlertLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Form states
  const [spentDate, setSpentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState(BLUEPRINT_CATEGORIES[8].name); // Default: Food Delivery/Snacks
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [account, setAccount] = useState('SBI Operating');

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/expenses?month=${month}`);
      const data = await res.json();
      if (data.expenses) setExpenses(data.expenses);
      if (data.alerts) setAlerts(data.alerts);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, merchant, amount: Number(amount), account, spent_date: spentDate }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      setMerchant('');
      setAmount('');
      setStatusMsg(
        data.emailTriggered
          ? 'Saved! Category hit ≥85% — alert email sent to your inbox.'
          : 'Expense logged to Supabase.'
      );
      await fetchData();
    } catch (err: unknown) {
      setStatusMsg(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/expenses?id=${id}`, { method: 'DELETE' });
    fetchData();
  }

  async function handleTestEmail() {
    setStatusMsg('Sending test email via Resend...');
    const res = await fetch('/api/cron/daily-check?test=true');
    if (res.ok) {
      setStatusMsg('Test email sent! Check your Gmail inbox.');
      fetchData();
    } else {
      setStatusMsg('Failed to send test email. Check RESEND_API_KEY in .env.local');
    }
  }

  // Derived totals
  const spentByCat: Record<string, number> = {};
  expenses.forEach((ex) => {
    spentByCat[ex.category] = (spentByCat[ex.category] || 0) + Number(ex.amount);
  });

  const emergencySaved = spentByCat['Emergency Fund Vault (HDFC Transfer)'] || 0;
  const insuranceSaved = spentByCat['Health Insurance Reserve (Self + Mother)'] || 0;
  const livingSpent = BLUEPRINT_CATEGORIES.filter((c) => !c.isTransfer).reduce(
    (sum, c) => sum + (spentByCat[c.name] || 0),
    0
  );
  const sbiRemaining = 14800 - livingSpent;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      {/* Header */}
      <header className="bg-slate-900 text-white py-5 px-4 shadow">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight">₹35K Personal Finance & Alert Tracker</h1>
            <p className="text-xs text-slate-300 mt-0.5">
              ₹18,000 Emergency Vault • ₹2,200 Insurance • ₹14,800 SBI Operating Cap
            </p>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="month"
              value={month}
              onChange={(e) => {
                setLoading(true);
                setMonth(e.target.value);
              }}
              className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white"
            />
            <button
              onClick={handleTestEmail}
              className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold px-3 py-2 rounded-lg transition"
            >
              <Bell className="w-3.5 h-3.5" /> Test Email Alert
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 mt-6 space-y-6">
        {statusMsg && (
          <div className="bg-teal-50 border border-teal-200 text-teal-900 px-4 py-2.5 rounded-lg text-sm flex items-center justify-between">
            <span>{statusMsg}</span>
            <button onClick={() => setStatusMsg(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Top 4 KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 uppercase">Emergency Vault (Target ₹18k)</p>
            <p className="text-2xl font-bold text-teal-700 mt-1">₹{emergencySaved.toLocaleString('en-IN')}</p>
            <p className="text-xs text-slate-500 mt-1">Goal: ₹75,000 in ~4.2 mos</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 uppercase">Insurance Reserve (Target ₹2.2k)</p>
            <p className="text-2xl font-bold text-indigo-700 mt-1">₹{insuranceSaved.toLocaleString('en-IN')}</p>
            <p className="text-xs text-slate-500 mt-1">Self ₹10L + Mother Diabetes/BP</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 uppercase">SBI Living Spent (Cap ₹14.8k)</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">₹{livingSpent.toLocaleString('en-IN')}</p>
            <p className="text-xs text-slate-500 mt-1">
              {Math.round((livingSpent / 14800) * 100)}% of monthly living cap
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 uppercase">SBI Remaining Balance</p>
            <p className={`text-2xl font-bold mt-1 ${sbiRemaining < 1000 ? 'text-red-600' : 'text-emerald-700'}`}>
              ₹{sbiRemaining.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-500 mt-1">Out of ₹{MONTHLY_SALARY.toLocaleString('en-IN')} salary</p>
          </div>
        </section>

        {/* Quick Entry Form + Weekly Pacing */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddExpense} className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <PlusCircle className="w-5 h-5 text-teal-600" />
              <h2 className="font-bold text-base">Log Expense or Payday Transfer</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Category (11-Line Blueprint)</label>
                <select
                  value={category}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCategory(val);
                    setAccount(val.includes('HDFC') || val.includes('Insurance') ? 'HDFC Vault' : 'SBI Operating');
                  }}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  {BLUEPRINT_CATEGORIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} (₹{c.cap.toLocaleString('en-IN')})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  placeholder="e.g. 250"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Merchant / Note</label>
                <input
                  type="text"
                  placeholder="e.g. Swiggy, Mother transfer, Airtel"
                  value={merchant}
                  onChange={(e) => setMerchant(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Date</label>
                  <input
                    type="date"
                    value={spentDate}
                    onChange={(e) => setSpentDate(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Account</label>
                  <select
                    value={account}
                    onChange={(e) => setAccount(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm bg-white"
                  >
                    <option value="SBI Operating">SBI Operating</option>
                    <option value="HDFC Vault">HDFC Vault</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm px-5 py-2.5 rounded-lg transition disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save Transaction & Check Alerts'}
            </button>
          </form>

          {/* Sunday SBI Balance Checkpoints */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-3">
              <Wallet className="w-5 h-5 text-teal-600" />
              <h2 className="font-bold text-base">Sunday SBI Checkpoints</h2>
            </div>
            <div className="space-y-2.5">
              {WEEKLY_SBI_TARGETS.map((w) => (
                <div key={w.week} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-800">{w.week}</p>
                    <p className="text-[11px] text-slate-500">{w.note}</p>
                  </div>
                  <span className="text-sm font-bold text-teal-700">≥ ₹{w.target.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Category Progress Bars */}
        <section className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
            <ShieldCheck className="w-5 h-5 text-teal-600" />
            <h2 className="font-bold text-base">Monthly Blueprint Breakdown ({month})</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {BLUEPRINT_CATEGORIES.map((cat) => {
              const spent = spentByCat[cat.name] || 0;
              const pct = Math.min(100, Math.round((spent / cat.cap) * 100));
              const isOver = spent > cat.cap;
              const isWarn = !cat.isTransfer && spent >= cat.cap * 0.85;

              return (
                <div key={cat.name} className="p-3 rounded-lg border border-slate-100 bg-slate-50/60">
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="font-bold text-slate-800">{cat.name}</span>
                    <span className={`font-semibold ${isOver ? 'text-red-600' : isWarn ? 'text-amber-600' : 'text-slate-600'}`}>
                      ₹{spent.toLocaleString('en-IN')} / ₹{cat.cap.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        cat.isTransfer
                          ? 'bg-teal-600'
                          : isOver
                          ? 'bg-red-500'
                          : isWarn
                          ? 'bg-amber-500'
                          : 'bg-emerald-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Transactions + Alert Logs */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <h2 className="font-bold text-base border-b border-slate-100 pb-3 mb-3">
              Logged Transactions ({expenses.length})
            </h2>
            {loading ? (
              <p className="text-sm text-slate-500">Loading entries...</p>
            ) : expenses.length === 0 ? (
              <p className="text-sm text-slate-500">No entries for {month} yet. Add your first transaction above.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2">Date</th>
                      <th className="py-2">Category</th>
                      <th className="py-2">Merchant</th>
                      <th className="py-2 text-right">Amount</th>
                      <th className="py-2 text-center">Del</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expenses.map((ex) => (
                      <tr key={ex.id}>
                        <td className="py-2 text-slate-600">{ex.spent_date}</td>
                        <td className="py-2 font-medium text-slate-800">{ex.category}</td>
                        <td className="py-2 text-slate-500">{ex.merchant}</td>
                        <td className="py-2 text-right font-bold">₹{Number(ex.amount).toLocaleString('en-IN')}</td>
                        <td className="py-2 text-center">
                          <button onClick={() => handleDelete(ex.id)} className="text-slate-400 hover:text-red-600">
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <h2 className="font-bold text-base border-b border-slate-100 pb-3 mb-3">Sent Email Alerts</h2>
            {alerts.length === 0 ? (
              <p className="text-xs text-slate-500">
                No emails triggered yet. Click &ldquo;Test Email Alert&rdquo; at the top right to verify your Resend setup.
              </p>
            ) : (
              <div className="space-y-2.5">
                {alerts.map((al) => (
                  <div key={al.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                      {al.alert_type.includes('THRESHOLD') ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      )}
                      <span className="truncate">{al.subject}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {new Date(al.sent_at).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}