import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Coins,
  Download,
  Gift,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { AppState, LedgerEntryType, Member } from '../types/skillswap';
import { getMemberLedgerSummary } from '../engine/skillswapEngine';
import { formatDateTime } from '../utils/format';
import { AnimatedNumber } from './AnimatedNumber';

interface WalletViewProps {
  state: AppState;
  activeMember: Member;
}

const TYPE_BADGE: Record<LedgerEntryType, { label: string; style: string; icon: React.ReactNode }> = {
  Initial: {
    label: 'Initial',
    style: 'border border-white/[0.1] bg-white/[0.05] text-[#8A8F98]',
    icon: <Gift className="h-3 w-3" />,
  },
  Booking: {
    label: 'Booking',
    style: 'border border-rose-500/20 bg-rose-500/10 text-rose-400',
    icon: <ArrowUpRight className="h-3 w-3" />,
  },
  Refund: {
    label: 'Refund',
    style: 'border border-amber-500/20 bg-amber-500/10 text-amber-400',
    icon: <RefreshCw className="h-3 w-3" />,
  },
  Earning: {
    label: 'Earning',
    style: 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-400',
    icon: <ArrowDownLeft className="h-3 w-3" />,
  },
};

export const WalletView: React.FC<WalletViewProps> = ({ state, activeMember }) => {
  const summary = getMemberLedgerSummary(activeMember.id, state);
  const memberEntries = state.ledger
    .filter((e) => e.memberId === activeMember.id)
    .sort((a, b) => b.timestamp - a.timestamp);

  const lockedEscrowed = state.sessions
    .filter((s) => s.learnerId === activeMember.id && s.status === 'Booked')
    .reduce((acc, s) => acc + s.creditCost, 0);

  const totalEarned = memberEntries
    .filter((e) => e.type === 'Earning')
    .reduce((acc, e) => acc + e.amount, 0);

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
      {/* 3 Equal-Height KPI Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#5E6AD2]/35 bg-gradient-to-b from-[#5E6AD2]/15 via-[#121417] to-[#121417] p-5">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#7B86E8] to-transparent" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#B8C0FF]">Available Credits</span>
            <Coins className="h-4 w-4 text-[#8A94F8]" />
          </div>
          <div className="tabular-nums mt-3 text-3xl font-semibold tracking-tight text-white">
            <AnimatedNumber value={activeMember.balance} />{' '}
            <span className="text-base font-normal text-[#8A8F98]">cr</span>
          </div>
          <div className="tabular-nums mt-2 flex items-center gap-1.5 text-[11px] text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>
              {summary.isReconciled ? 'Reconciled' : 'Mismatch'} · {summary.startingCredits} + ({summary.netTransactions}) = {summary.computedBalance}
            </span>
          </div>
        </div>

        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-amber-500/20 bg-gradient-to-b from-amber-500/[0.08] via-[#121417] to-[#121417] p-5">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/70 to-transparent" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#8A8F98]">Locked / Escrowed</span>
            <Lock className="h-4 w-4 text-amber-400" />
          </div>
          <div className="tabular-nums mt-3 text-3xl font-semibold tracking-tight text-amber-400">
            <AnimatedNumber value={lockedEscrowed} />{' '}
            <span className="text-base font-normal text-[#8A8F98]">cr</span>
          </div>
          <div className="mt-2 text-[11px] text-[#5E626A]">
            Held in active upcoming bookings
          </div>
        </div>

        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-emerald-500/20 bg-gradient-to-b from-emerald-500/[0.08] via-[#121417] to-[#121417] p-5">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#8A8F98]">Total Earned</span>
            <ArrowDownLeft className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="tabular-nums mt-3 text-3xl font-semibold tracking-tight text-emerald-400">
            <AnimatedNumber value={totalEarned} prefix="+" />{' '}
            <span className="text-base font-normal text-[#8A8F98]">cr</span>
          </div>
          <div className="mt-2 text-[11px] text-[#5E626A]">
            Credited after completed mentor sessions
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Transaction Ledger */}
        <section className="lg:col-span-2 rounded-xl border border-white/[0.08] bg-[#121417]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] p-5">
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-[#F4F5F7]">
                Transaction Ledger
              </h2>
              <p className="mt-0.5 text-xs text-[#8A8F98]">
                Complete audit trail of credits spent, refunded, and earned for {activeMember.name}
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0B0C0E] px-3 py-1.5 text-xs font-medium text-[#8A8F98] hover:border-white/[0.16] hover:text-[#F4F5F7] transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>

          {memberEntries.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#8A8F98]">
              No ledger transactions recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {memberEntries.map((entry) => {
                const badge = TYPE_BADGE[entry.type];
                const isPositive = entry.amount > 0;
                return (
                  <div
                    key={entry.id}
                    className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-[#181B20] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${badge.style}`}
                        >
                          {badge.icon}
                          {badge.label}
                        </span>
                        {entry.sessionId && (
                          <span className="tabular-nums rounded border border-white/[0.08] bg-[#0B0C0E] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#F4F5F7]">
                            {entry.sessionId}
                          </span>
                        )}
                        <span className="tabular-nums text-[11px] text-[#5E626A]">
                          {formatDateTime(entry.timestamp)}
                        </span>
                      </div>
                      <p className="text-xs text-[#F4F5F7]">{entry.description}</p>
                    </div>

                    <div
                      className={`tabular-nums shrink-0 text-sm font-semibold ${
                        isPositive
                          ? 'text-emerald-400'
                          : entry.amount < 0
                          ? 'text-rose-400'
                          : 'text-[#8A8F98]'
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
        <section className="h-fit rounded-xl border border-white/[0.08] bg-[#121417] p-5">
          <div className="mb-4 flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold tracking-tight text-[#F4F5F7]">
              Top Mentors
            </h3>
          </div>
          <div className="space-y-2">
            {mentorLeaderboard.map((row, idx) => (
              <div
                key={row.member.id}
                className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#0B0C0E] px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="tabular-nums flex h-5 w-5 items-center justify-center rounded border border-[#5E6AD2]/30 bg-[#5E6AD2]/15 text-[11px] font-semibold text-[#9AA4F8]">
                    {idx + 1}
                  </span>
                  <div>
                    <div className="text-xs font-medium text-[#F4F5F7]">
                      {row.member.name}
                    </div>
                    <div className="tabular-nums text-[11px] text-[#5E626A]">
                      {row.completedCount} completed session
                      {row.completedCount === 1 ? '' : 's'}
                    </div>
                  </div>
                </div>
                <span className="tabular-nums text-xs font-semibold text-emerald-400">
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
