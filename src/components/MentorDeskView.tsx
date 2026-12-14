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
      <section className="h-fit rounded-xl border border-white/[0.08] bg-[#121417] p-5 lg:col-span-5">
        <div className="mb-1 flex items-center gap-2">
          <CalendarPlus className="h-4 w-4 text-[#5E6AD2]" />
          <h2 className="text-base font-semibold tracking-tight text-[#F4F5F7]">
            Create Skill Offer
          </h2>
        </div>
        <p className="mb-4 text-xs text-[#8A8F98]">
          Publish a session as <strong className="text-[#F4F5F7]">{activeMember.name}</strong> and earn credits when learners complete it.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="offer-title"
              className="mb-1 block text-xs font-medium text-[#8A8F98]"
            >
              Skill Title
            </label>
            <input
              id="offer-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., React Hooks & State Patterns"
              className="w-full rounded-lg border border-white/[0.08] bg-[#0B0C0E] px-3 py-2 text-xs text-[#F4F5F7] placeholder:text-[#5E626A] focus:border-[#5E6AD2] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="offer-desc"
              className="mb-1 block text-xs font-medium text-[#8A8F98]"
            >
              Description
            </label>
            <textarea
              id="offer-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will the learner walk away with?"
              className="w-full rounded-lg border border-white/[0.08] bg-[#0B0C0E] px-3 py-2 text-xs text-[#F4F5F7] placeholder:text-[#5E626A] focus:border-[#5E6AD2] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="offer-category"
                className="mb-1 block text-xs font-medium text-[#8A8F98]"
              >
                Category
              </label>
              <select
                id="offer-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SkillCategory)}
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0C0E] px-3 py-2 text-xs text-[#F4F5F7] focus:border-[#5E6AD2] focus:outline-none"
              >
                {availableCategories.map((c) => (
                  <option key={c} value={c} className="bg-[#121417]">
                    {c}
                  </option>
                ))}
                <option value={CUSTOM_CATEGORY_VALUE} className="bg-[#121417]">
                  + Add Custom Category...
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="offer-level"
                className="mb-1 block text-xs font-medium text-[#8A8F98]"
              >
                Level
              </label>
              <select
                id="offer-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0C0E] px-3 py-2 text-xs text-[#F4F5F7] focus:border-[#5E6AD2] focus:outline-none"
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l} className="bg-[#121417]">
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
                className="mb-1 block text-xs font-medium text-[#9AA4F8]"
              >
                Custom Category Name
              </label>
              <input
                id="offer-custom-category"
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="e.g., Self Defence, Fitness, Cooking, Photography"
                className="w-full rounded-lg border border-[#5E6AD2]/50 bg-[#0B0C0E] px-3 py-2 text-xs text-[#F4F5F7] placeholder:text-[#5E626A] focus:border-[#5E6AD2] focus:outline-none"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="offer-duration"
                className="mb-1 block text-xs font-medium text-[#8A8F98]"
              >
                Duration
              </label>
              <select
                id="offer-duration"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) as 30 | 60)}
                className="tabular-nums w-full rounded-lg border border-white/[0.08] bg-[#0B0C0E] px-3 py-2 text-xs text-[#F4F5F7] focus:border-[#5E6AD2] focus:outline-none"
              >
                <option value={30} className="bg-[#121417]">30 minutes</option>
                <option value={60} className="bg-[#121417]">60 minutes</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="offer-credits"
                className="mb-1 block text-xs font-medium text-[#8A8F98]"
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
                className="tabular-nums w-full rounded-lg border border-white/[0.08] bg-[#0B0C0E] px-3 py-2 text-xs text-[#F4F5F7] focus:border-[#5E6AD2] focus:outline-none"
              />
            </div>
          </div>

          {/* Time Slots Builder */}
          <div className="rounded-lg border border-white/[0.08] bg-[#0B0C0E] p-3">
            <div className="mb-2 text-xs font-medium text-[#8A8F98]">
              Time Slots (at least 1 required)
            </div>

            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {[1, 3, 5, 24, 48].map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => addPresetSlot(hrs)}
                  className="tabular-nums rounded-md border border-[#5E6AD2]/30 bg-[#5E6AD2]/15 px-2.5 py-1 text-[11px] font-medium text-[#9AA4F8] hover:bg-[#5E6AD2]/25 transition-colors"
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
                className="min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-[#121417] px-2.5 py-1.5 text-xs text-[#F4F5F7] focus:border-[#5E6AD2] focus:outline-none"
              />
              <button
                type="button"
                onClick={addCustomSlot}
                className="flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#181B20] px-3 py-1.5 text-xs font-medium text-[#F4F5F7] hover:border-white/[0.2]"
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
                    className="flex items-center justify-between rounded-md border border-white/[0.08] bg-[#121417] px-2.5 py-1.5 text-xs"
                  >
                    <span className="tabular-nums text-[#F4F5F7]">
                      {formatTimeRange(ts, ts + durationMinutes * 60_000)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeSlot(ts)}
                      aria-label="Remove slot"
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {formError && (
            <div className="animate-shake flex items-start gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-shimmer w-full rounded-lg bg-[#5E6AD2] py-2.5 text-xs font-semibold text-white hover:bg-[#6E7AE2] active:scale-[0.98] disabled:opacity-50 transition-all"
          >
            {submitting ? 'Publishing...' : 'Publish Skill Offer'}
          </button>
        </form>
      </section>

      {/* Mentor Bookings & My Offers */}
      <div className="space-y-6 lg:col-span-7">
        <section className="rounded-xl border border-white/[0.08] bg-[#121417] p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold tracking-tight text-[#F4F5F7]">
              Bookings on My Offers ({mentorBookings.length})
            </h2>
            <p className="mt-0.5 text-xs text-[#8A8F98]">
              Sorted by start time. Mark sessions Completed after their start time to receive credits.
            </p>
          </div>

          {mentorBookings.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/[0.12] p-8 text-center text-xs text-[#8A8F98]">
              No learners have booked your offers yet.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[#0B0C0E]">
              {mentorBookings.map((session) => {
                const hasStarted = now >= session.startTime;
                return (
                  <div
                    key={session.id}
                    className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-[#181B20] sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tabular-nums rounded border border-white/[0.08] bg-[#121417] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#F4F5F7]">
                          {session.id}
                        </span>
                        <span className="text-xs font-semibold text-[#F4F5F7]">
                          {session.offerTitle}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                            session.status === 'Booked'
                              ? 'border-amber-500/20 bg-amber-500/10 text-amber-400'
                              : session.status === 'Completed'
                              ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                              : 'border-rose-500/20 bg-rose-500/10 text-rose-400'
                          }`}
                        >
                          {session.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8A8F98]">
                        <span className="flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-[#5E626A]" />
                          Learner: <strong className="font-medium text-[#F4F5F7]">{session.learnerName}</strong>
                        </span>
                        <span className="tabular-nums flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#5E626A]" />
                          {formatTimeRange(session.startTime, session.endTime)} (
                          {formatRelativeToNow(session.startTime, now)})
                        </span>
                        <span className="tabular-nums flex items-center gap-1 font-semibold text-emerald-400">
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
                          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                            hasStarted
                              ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                              : 'border border-white/[0.1] bg-[#121417] text-[#8A8F98] hover:border-white/[0.2] hover:text-[#F4F5F7]'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Completed
                        </button>
                      )}
                      {session.status === 'Completed' && (
                        <span className="text-xs font-medium text-emerald-400">
                          Credits Earned ✓
                        </span>
                      )}
                      {session.status === 'Cancelled' && (
                        <span className="text-xs font-medium text-[#5E626A]">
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
        <section className="rounded-xl border border-white/[0.08] bg-[#121417] p-5">
          <h3 className="mb-3 text-sm font-semibold tracking-tight text-[#F4F5F7]">
            My Published Offers ({myOffers.length})
          </h3>
          {myOffers.length === 0 ? (
            <p className="text-xs text-[#8A8F98]">You have not created any offers yet.</p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {myOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-lg border border-white/[0.08] bg-[#0B0C0E] p-3.5"
                >
                  <div className="text-xs font-semibold text-[#F4F5F7]">{offer.title}</div>
                  <div className="tabular-nums mt-1 text-[11px] text-[#8A8F98]">
                    {offer.category} · {offer.level} · {offer.durationMinutes}m ·{' '}
                    <span className="font-semibold text-[#9AA4F8]">{offer.creditCost} cr</span>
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
