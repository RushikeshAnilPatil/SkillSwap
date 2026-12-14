import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Coins,
  Download,
  Gift,
  RefreshCw,
} from 'lucide-react';
import { AppState, LedgerEntryType, Member } from '../types/skillswap';
import { getMemberLedgerSummary } from '../engine/skillswapEngine';
import { formatDateTime } from '../utils/format';

interface WalletViewProps {
  state: AppState;
  activeMember: Member;
}

const TYPE_BADGE: Record<LedgerEntryType, { label: string; style: string; icon: React.ReactNode }> = {
  Initial: {
    label: 'Initial',
    style: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    icon: <Gift className="h-3.5 w-3.5" />,
  },
  Booking: {
    label: 'Booking',
    style: 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
    icon: <ArrowUpRight className="h-3.5 w-3.5" />,
  },
  Refund: {
    label: 'Refund',
    style: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    icon: <RefreshCw className="h-3.5 w-3.5" />,
  },
  Earning: {
    label: 'Earning',
    style: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
    icon: <ArrowDownLeft className="h-3.5 w-3.5" />,
  },
};

export const WalletView: React.FC<WalletViewProps> = ({ state, activeMember }) => {
  const summary = getMemberLedgerSummary(activeMember.id, state);
  const memberEntries = state.ledger
    .filter((e) => e.memberId === activeMember.id)
    .sort((a, b) => b.timestamp - a.timestamp);

  // Leaderboard of top mentors by completed sessions
  const mentorLeaderboard = state.members
    .map((m) => {
      const completed = state.sessions.filter(
        (s) => s.mentorId === m.id && s.status === 'Completed'
      );
      const earned = completed.reduce((acc, s) => acc + s.creditCost, 0);
      return {
        member: m,
        completedCount: completed.length,
        earnedCredits: earned,
      };
    })
    .sort((a, b) => b.completedCount - a.completedCount || b.earnedCredits - a.earnedCredits);

  const handleExportCsv = () => {
    const headers = ['Date', 'Type', 'Session ID', 'Offer', 'Description', 'Amount'];
    const rows = memberEntries.map((e) => [
      new Date(e.timestamp).toISOString(),
      e.type,
      e.sessionId ?? '',
      (e.offerTitle ?? '').replace(/"/g, '""'),
      e.description.replace(/"/g, '""'),
      String(e.amount),
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${cell}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `skillswap-ledger-${activeMember.id}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Wallet Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-indigo-200 bg-indigo-600 p-5 text-white shadow-sm dark:border-indigo-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
              Current Balance
            </span>
            <Coins className="h-5 w-5 text-indigo-200" />
          </div>
          <div className="mt-2 text-3xl font-extrabold">{activeMember.balance} credits</div>
          <div className="mt-1 text-xs text-indigo-100">{activeMember.name}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Starting Credits
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            +{summary.startingCredits} cr
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            New member allocation
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Net Transactions
          </div>
          <div
            className={`mt-2 text-2xl font-bold ${
              summary.netTransactions >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {summary.netTransactions >= 0
              ? `+${summary.netTransactions}`
              : summary.netTransactions}{' '}
            cr
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Bookings, refunds & earnings
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Ledger Integrity
          </div>
          <div className="mt-2 flex items-center gap-2 text-lg font-bold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
            {summary.isReconciled ? 'Reconciled' : 'Mismatch'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.startingCredits} + ({summary.netTransactions}) = {summary.computedBalance} cr
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Complete Transaction Ledger */}
        <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Transaction Ledger
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Every credit spent, refunded, or earned for {activeMember.name}
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>

          {memberEntries.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No ledger transactions recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {memberEntries.map((entry) => {
                const badge = TYPE_BADGE[entry.type];
                const isPositive = entry.amount > 0;
                return (
                  <div
                    key={entry.id}
                    className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.style}`}
                        >
                          {badge.icon}
                          {badge.label}
                        </span>
                        {entry.sessionId && (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {entry.sessionId}
                          </span>
                        )}
                        <span className="text-xs text-slate-400">
                          {formatDateTime(entry.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 dark:text-slate-200">
                        {entry.description}
                      </p>
                    </div>

                    <div
                      className={`shrink-0 text-base font-bold tabular-nums ${
                        isPositive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : entry.amount < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {isPositive ? `+${entry.amount}` : entry.amount} cr
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Top Mentors Leaderboard */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 h-fit">
          <div className="flex items-center gap-2 mb-4">
            <Award className="h-5 w-5 text-amber-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Top Mentors
            </h3>
          </div>
          <div className="space-y-3">
            {mentorLeaderboard.map((row, idx) => (
              <div
                key={row.member.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {idx + 1}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {row.member.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {row.completedCount} completed session
                      {row.completedCount === 1 ? '' : 's'}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  +{row.earnedCredits} cr
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
