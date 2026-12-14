import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Coins,
  List,
  Star,
  User,
  XCircle,
} from 'lucide-react';
import { BookingSession, Member, SessionStatus } from '../types/skillswap';
import { TWO_HOURS_MS } from '../engine/skillswapEngine';
import {
  formatRelativeToNow,
  formatTimeRange,
  getCategoryColor,
} from '../utils/format';

interface MySessionsViewProps {
  sessions: BookingSession[];
  activeMember: Member;
  onCancelSession: (sessionId: string) => void;
  onRateSession: (sessionId: string, rating: number) => void;
}

const STATUS_BADGE: Record<SessionStatus, string> = {
  Booked: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  Completed: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  Cancelled: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
};

export const MySessionsView: React.FC<MySessionsViewProps> = ({
  sessions,
  activeMember,
  onCancelSession,
  onRateSession,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | SessionStatus>('All');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [pendingRatings, setPendingRatings] = useState<Record<string, number>>({});

  const now = Date.now();

  const mySessions = useMemo(
    () =>
      sessions
        .filter((s) => s.learnerId === activeMember.id)
        .sort((a, b) => a.startTime - b.startTime),
    [sessions, activeMember.id]
  );

  const filteredSessions = useMemo(() => {
    if (statusFilter === 'All') return mySessions;
    return mySessions.filter((s) => s.status === statusFilter);
  }, [mySessions, statusFilter]);

  const upcomingGrouped = useMemo(() => {
    const booked = mySessions.filter((s) => s.status === 'Booked');
    const groups: Record<string, BookingSession[]> = {};
    for (const s of booked) {
      const dayKey = new Intl.DateTimeFormat('en-IN', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }).format(new Date(s.startTime));
      if (!groups[dayKey]) groups[dayKey] = [];
      groups[dayKey].push(s);
    }
    return Object.entries(groups);
  }, [mySessions]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#121417] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[#F4F5F7]">
            My Sessions
          </h2>
          <p className="mt-0.5 text-xs text-[#8A8F98]">
            Track bookings, cancel with the 2-hour refund rule, and rate completed sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-white/[0.08] bg-[#0B0C0E] p-0.5">
            {(['All', 'Booked', 'Completed', 'Cancelled'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  statusFilter === status
                    ? 'border border-white/[0.1] bg-white/[0.08] text-white'
                    : 'text-[#8A8F98] hover:text-[#F4F5F7]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="flex rounded-lg border border-white/[0.08] bg-[#0B0C0E] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                viewMode === 'list'
                  ? 'border border-white/[0.1] bg-white/[0.08] text-white'
                  : 'text-[#8A8F98] hover:text-[#F4F5F7]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                viewMode === 'calendar'
                  ? 'border border-white/[0.1] bg-white/[0.08] text-white'
                  : 'text-[#8A8F98] hover:text-[#F4F5F7]'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Schedule
            </button>
          </div>
        </div>
      </section>

      {viewMode === 'calendar' ? (
        <section className="rounded-xl border border-white/[0.08] bg-[#121417] p-5">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-tight text-[#F4F5F7]">
            <Calendar className="h-4 w-4 text-[#5E6AD2]" />
            Upcoming Booked Schedule
          </h3>
          {upcomingGrouped.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#8A8F98]">
              No upcoming booked sessions. Visit the Marketplace to book one.
            </p>
          ) : (
            <div className="space-y-5">
              {upcomingGrouped.map(([day, daySessions]) => (
                <div key={day} className="space-y-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#5E626A]">
                    {day}
                  </h4>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {daySessions.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#0B0C0E] p-3.5"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="tabular-nums font-mono text-[11px] font-semibold text-[#9AA4F8]">
                              {s.id}
                            </span>
                            <span className="text-xs font-semibold text-[#F4F5F7]">
                              {s.offerTitle}
                            </span>
                          </div>
                          <p className="tabular-nums mt-0.5 text-[11px] text-[#8A8F98]">
                            {formatTimeRange(s.startTime, s.endTime)} · with {s.mentorName}
                          </p>
                        </div>
                        <span className="tabular-nums text-xs font-semibold text-[#9AA4F8]">
                          {s.creditCost} cr
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : filteredSessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#121417] p-12 text-center">
          <p className="text-sm font-semibold text-[#F4F5F7]">No sessions found</p>
          <p className="mt-1 text-xs text-[#8A8F98]">
            {statusFilter === 'All'
              ? 'You have not booked any sessions yet. Head to the Marketplace to get started.'
              : `No ${statusFilter.toLowerCase()} sessions for ${activeMember.name}.`}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#121417]">
          {filteredSessions.map((session) => {
            const msUntilStart = session.startTime - now;
            const isFullRefund = msUntilStart >= TWO_HOURS_MS;
            const refundPreview = isFullRefund
              ? session.creditCost
              : Math.floor(session.creditCost * 0.5);
            const selectedStars = pendingRatings[session.id] ?? 5;

            return (
              <article
                key={session.id}
                className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-[#181B20] lg:flex-row lg:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular-nums rounded border border-white/[0.08] bg-[#0B0C0E] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#F4F5F7]">
                      {session.id}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE[session.status]}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          session.status === 'Booked'
                            ? 'animate-pulse bg-amber-400'
                            : session.status === 'Completed'
                            ? 'bg-emerald-400'
                            : 'bg-rose-400'
                        }`}
                      />
                      {session.status}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${getCategoryColor(session.offerCategory)}`}
                    >
                      {session.offerCategory}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold tracking-tight text-[#F4F5F7]">
                    {session.offerTitle}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8A8F98]">
                    <span className="flex items-center gap-1">
                      <User className="h-3.5 w-3.5 text-[#5E626A]" />
                      Mentor: <strong className="font-medium text-[#F4F5F7]">{session.mentorName}</strong>
                    </span>
                    <span className="tabular-nums flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#5E626A]" />
                      {formatTimeRange(session.startTime, session.endTime)} (
                      {formatRelativeToNow(session.startTime, now)})
                    </span>
                    <span className="tabular-nums flex items-center gap-1 font-semibold text-[#9AA4F8]">
                      <Coins className="h-3.5 w-3.5" />
                      {session.creditCost} cr
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-3">
                  {session.status === 'Booked' && (
                    <div className="flex flex-col items-start gap-1 sm:items-end">
                      <button
                        type="button"
                        onClick={() => onCancelSession(session.id)}
                        className="flex items-center gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/20 active:scale-95 transition-all"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Session
                      </button>
                      <span className="tabular-nums text-[11px] text-[#5E626A]">
                        {isFullRefund
                          ? `Full refund (${refundPreview} cr) · ≥2h notice`
                          : `50% refund (${refundPreview} cr) · <2h notice`}
                      </span>
                    </div>
                  )}

                  {session.status === 'Completed' && !session.rated && (
                    <div className="flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-1.5">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() =>
                              setPendingRatings((prev) => ({
                                ...prev,
                                [session.id]: star,
                              }))
                            }
                            aria-label={`Rate ${star} stars`}
                            className="p-0.5 transition-transform duration-150 hover:scale-125 active:scale-95"
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                star <= selectedStars
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-[#5E626A]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRateSession(session.id, selectedStars)}
                        className="rounded-md bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-black hover:bg-amber-400"
                      >
                        Submit Rating
                      </button>
                    </div>
                  )}

                  {session.status === 'Completed' && session.rated && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Rated
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
