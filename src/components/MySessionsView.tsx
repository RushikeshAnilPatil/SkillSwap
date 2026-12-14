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
import { formatRelativeToNow, formatTimeRange, getCategoryColor } from '../utils/format';

interface MySessionsViewProps {
  sessions: BookingSession[];
  activeMember: Member;
  onCancelSession: (sessionId: string) => void;
  onRateSession: (sessionId: string, rating: number) => void;
}

const STATUS_BADGE: Record<SessionStatus, string> = {
  Booked:
    'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  Completed:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  Cancelled:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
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
      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            My Sessions
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track bookings, cancel with the 2-hour refund rule, and rate completed sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            {(['All', 'Booked', 'Completed', 'Cancelled'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  statusFilter === status
                    ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                viewMode === 'list'
                  ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                viewMode === 'calendar'
                  ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Schedule
            </button>
          </div>
        </div>
      </section>

      {viewMode === 'calendar' ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-500" />
            Upcoming Booked Schedule
          </h3>
          {upcomingGrouped.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No upcoming booked sessions. Visit the Marketplace to book one!
            </p>
          ) : (
            <div className="space-y-5">
              {upcomingGrouped.map(([day, daySessions]) => (
                <div key={day} className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {day}
                  </h4>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {daySessions.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                              {s.id}
                            </span>
                            <span className="text-sm font-semibold text-slate-900 dark:text-white">
                              {s.offerTitle}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {formatTimeRange(s.startTime, s.endTime)} · with {s.mentorName}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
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
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
            No sessions found
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {statusFilter === 'All'
              ? 'You have not booked any sessions yet. Head to the Marketplace to get started.'
              : `No ${statusFilter.toLowerCase()} sessions for ${activeMember.name}.`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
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
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {session.id}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[session.status]}`}
                    >
                      {session.status}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getCategoryColor(session.offerCategory)}`}
                    >
                      {session.offerCategory}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {session.offerTitle}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <User className="h-3.5 w-3.5" />
                      Mentor: <strong className="text-slate-800 dark:text-slate-200">{session.mentorName}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {formatTimeRange(session.startTime, session.endTime)} (
                      {formatRelativeToNow(session.startTime, now)})
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                      <Coins className="h-3.5 w-3.5" />
                      {session.creditCost} cr
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-3">
                  {session.status === 'Booked' && (
                    <div className="flex flex-col items-start sm:items-end gap-1">
                      <button
                        type="button"
                        onClick={() => onCancelSession(session.id)}
                        className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950"
                      >
                        <XCircle className="h-4 w-4" />
                        Cancel Session
                      </button>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isFullRefund
                          ? `Full refund (${refundPreview} cr) · ≥2h notice`
                          : `50% refund (${refundPreview} cr) · <2h notice`}
                      </span>
                    </div>
                  )}

                  {session.status === 'Completed' && !session.rated && (
                    <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 dark:border-amber-900/60 dark:bg-amber-950/30">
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
                            className="p-0.5"
                          >
                            <Star
                              className={`h-4 w-4 ${
                                star <= selectedStars
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRateSession(session.id, selectedStars)}
                        className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-600"
                      >
                        Submit Rating
                      </button>
                    </div>
                  )}

                  {session.status === 'Completed' && session.rated && (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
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
