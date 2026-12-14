import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Coins,
  Plus,
  Trash2,
  User,
} from 'lucide-react';
import {
  BookingSession,
  DEFAULT_SKILL_CATEGORIES,
  Member,
  SkillCategory,
  SkillLevel,
  SkillOffer,
} from '../types/skillswap';
import { CreateOfferInput } from '../engine/skillswapEngine';
import { formatRelativeToNow, formatTimeRange } from '../utils/format';

interface MentorDeskViewProps {
  offers: SkillOffer[];
  sessions: BookingSession[];
  activeMember: Member;
  onCreateOffer: (
    input: CreateOfferInput
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onCompleteSession: (sessionId: string) => void;
}

const CUSTOM_CATEGORY_VALUE = '__custom__';
const LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const MentorDeskView: React.FC<MentorDeskViewProps> = ({
  offers,
  sessions,
  activeMember,
  onCreateOffer,
  onCompleteSession,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [customCategory, setCustomCategory] = useState('');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [durationMinutes, setDurationMinutes] = useState<30 | 60>(60);
  const [creditCost, setCreditCost] = useState<number>(3);
  const [slotStartTimes, setSlotStartTimes] = useState<number[]>([]);
  const [customDateTime, setCustomDateTime] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const now = Date.now();

  const availableCategories = useMemo(() => {
    const set = new Set<string>(DEFAULT_SKILL_CATEGORIES);
    for (const o of offers) {
      if (o.category) set.add(o.category);
    }
    return Array.from(set);
  }, [offers]);

  const myOffers = useMemo(
    () => offers.filter((o) => o.mentorId === activeMember.id),
    [offers, activeMember.id]
  );

  // Bookings made on this mentor's offers, sorted by startTime ascending
  const mentorBookings = useMemo(
    () =>
      sessions
        .filter((s) => s.mentorId === activeMember.id)
        .sort((a, b) => a.startTime - b.startTime),
    [sessions, activeMember.id]
  );

  const addPresetSlot = (hoursFromNow: number) => {
    const ts = Math.ceil((Date.now() + hoursFromNow * 3600_000) / 60_000) * 60_000;
    if (!slotStartTimes.includes(ts)) {
      setSlotStartTimes((prev) => [...prev, ts].sort((a, b) => a - b));
      setFormError(null);
    }
  };

  const addCustomSlot = () => {
    if (!customDateTime) {
      setFormError('Please pick a date and time first.');
      return;
    }
    const ts = new Date(customDateTime).getTime();
    if (!Number.isFinite(ts) || ts <= Date.now()) {
      setFormError('Custom time slot must be in the future.');
      return;
    }
    if (!slotStartTimes.includes(ts)) {
      setSlotStartTimes((prev) => [...prev, ts].sort((a, b) => a - b));
      setCustomDateTime('');
      setFormError(null);
    }
  };

  const removeSlot = (ts: number) => {
    setSlotStartTimes((prev) => prev.filter((t) => t !== ts));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedCategory =
      category === CUSTOM_CATEGORY_VALUE ? customCategory.trim() : category;
    if (!resolvedCategory) {
      setFormError('Please enter a custom category name.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await onCreateOffer({
        title,
        description,
        category: resolvedCategory,
        level,
        durationMinutes,
        creditCost,
        slotStartTimes,
      });
      if (!res.ok) {
        setFormError(res.error ?? 'Could not create offer.');
        return;
      }
      setTitle('');
      setDescription('');
      setCustomCategory('');
      if (category === CUSTOM_CATEGORY_VALUE) {
        setCategory(resolvedCategory);
      }
      setSlotStartTimes([]);
      setFormError(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Create Offer Form */}
      <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 h-fit">
        <div className="flex items-center gap-2 mb-1">
          <CalendarPlus className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Create Skill Offer
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Publish a session as <strong className="text-slate-700 dark:text-slate-200">{activeMember.name}</strong> and earn credits when learners complete it.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="offer-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Skill Title
            </label>
            <input
              id="offer-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., React Hooks & State Patterns"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="offer-desc"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Description
            </label>
            <textarea
              id="offer-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will the learner walk away with?"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="offer-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Category
              </label>
              <select
                id="offer-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SkillCategory)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {availableCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value={CUSTOM_CATEGORY_VALUE}>+ Add Custom Category...</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="offer-level"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Level
              </label>
              <select
                id="offer-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {category === CUSTOM_CATEGORY_VALUE && (
            <div>
              <label
                htmlFor="offer-custom-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Custom Category Name
              </label>
              <input
                id="offer-custom-category"
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="e.g., Self Defence, Fitness, Cooking, Photography"
                className="w-full rounded-xl border border-indigo-300 bg-indigo-50/40 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-indigo-700 dark:bg-indigo-950/30 dark:text-slate-100"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="offer-duration"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Duration
              </label>
              <select
                id="offer-duration"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) as 30 | 60)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="offer-credits"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Credit Cost (1–5)
              </label>
              <input
                id="offer-credits"
                type="number"
                min={1}
                max={5}
                value={creditCost}
                onChange={(e) => setCreditCost(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Time Slots Builder */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/40">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Time Slots (at least 1 required)
            </div>

            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {[1, 3, 5, 24, 48].map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => addPresetSlot(hrs)}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                >
                  +{hrs}h
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <label htmlFor="custom-slot-dt" className="sr-only">
                Custom slot date and time
              </label>
              <input
                id="custom-slot-dt"
                type="datetime-local"
                value={customDateTime}
                onChange={(e) => setCustomDateTime(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={addCustomSlot}
                className="flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            {slotStartTimes.length > 0 && (
              <div className="mt-2.5 space-y-1.5">
                {slotStartTimes.map((ts) => (
                  <div
                    key={ts}
                    className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <span className="text-slate-700 dark:text-slate-300">
                      {formatTimeRange(ts, ts + durationMinutes * 60_000)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeSlot(ts)}
                      aria-label="Remove slot"
                      className="text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {formError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{formError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {submitting ? 'Publishing...' : 'Publish Skill Offer'}
          </button>
        </form>
      </section>

      {/* Mentor Bookings & My Offers */}
      <div className="lg:col-span-7 space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Bookings on My Offers ({mentorBookings.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sorted by start time. Mark sessions Completed after their start time to receive credits.
            </p>
          </div>

          {mentorBookings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              No learners have booked your offers yet.
            </div>
          ) : (
            <div className="space-y-3">
              {mentorBookings.map((session) => {
                const hasStarted = now >= session.startTime;
                return (
                  <div
                    key={session.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-xs font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                          {session.id}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {session.offerTitle}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            session.status === 'Booked'
                              ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                              : session.status === 'Completed'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {session.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1">
                          <User className="h-3.5 w-3.5" />
                          Learner: <strong className="text-slate-800 dark:text-slate-200">{session.learnerName}</strong>
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatTimeRange(session.startTime, session.endTime)} (
                          {formatRelativeToNow(session.startTime, now)})
                        </span>
                        <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                          <Coins className="h-3.5 w-3.5" />
                          +{session.creditCost} cr on completion
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {session.status === 'Booked' && (
                        <button
                          type="button"
                          onClick={() => onCompleteSession(session.id)}
                          className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                            hasStarted
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Mark Completed
                        </button>
                      )}
                      {session.status === 'Completed' && (
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          Credits Earned ✓
                        </span>
                      )}
                      {session.status === 'Cancelled' && (
                        <span className="text-xs font-medium text-slate-400">
                          Cancelled (Cannot Complete)
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* My Published Offers */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">
            My Published Offers ({myOffers.length})
          </h3>
          {myOffers.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              You have not created any offers yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {myOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                >
                  <div className="font-semibold text-sm text-slate-900 dark:text-white">
                    {offer.title}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {offer.category} · {offer.level} · {offer.durationMinutes}m ·{' '}
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {offer.creditCost} cr
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
