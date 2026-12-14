import React, { useState } from 'react';
import { AlertCircle, Calendar, Clock, Coins, User, X } from 'lucide-react';
import { Member, SkillOffer, TimeSlot } from '../types/skillswap';
import { MAX_ACTIVE_BOOKINGS } from '../engine/skillswapEngine';
import { formatRelativeToNow, formatTimeRange, getCategoryColor } from '../utils/format';

interface BookingModalProps {
  offer: SkillOffer;
  slots: TimeSlot[];
  activeMember: Member;
  activeBookingsCount: number;
  onClose: () => void;
  onConfirmBooking: (
    offerId: string,
    slotId: string
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
}

export const BookingModal: React.FC<BookingModalProps> = ({
  offer,
  slots,
  activeMember,
  activeBookingsCount,
  onClose,
  onConfirmBooking,
}) => {
  const now = Date.now();
  const sortedSlots = [...slots].sort((a, b) => a.startTime - b.startTime);
  const firstOpen = sortedSlots.find((s) => !s.isBooked && s.startTime > now);
  const [selectedSlotId, setSelectedSlotId] = useState<string>(
    firstOpen?.id ?? sortedSlots[0]?.id ?? ''
  );
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleBook = async () => {
    if (!selectedSlotId) {
      setInlineError('Please select a time slot.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await onConfirmBooking(offer.id, selectedSlotId);
      if (!res.ok) {
        setInlineError(res.error ?? 'Booking failed.');
      } else {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 p-5 dark:border-slate-800">
          <div>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getCategoryColor(offer.category)}`}
            >
              {offer.category}
            </span>
            <h2
              id="booking-modal-title"
              className="mt-2 text-lg font-bold text-slate-900 dark:text-white"
            >
              {offer.title}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
              <User className="h-3.5 w-3.5" />
              Mentor: <span className="font-medium text-slate-800 dark:text-slate-200">{offer.mentorName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/70">
            <div>
              <div className="text-[11px] font-medium uppercase text-slate-500 dark:text-slate-400">
                Cost
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-sm font-bold text-indigo-600 dark:text-indigo-400">
                <Coins className="h-3.5 w-3.5" />
                {offer.creditCost} cr
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium uppercase text-slate-500 dark:text-slate-400">
                Your Balance
              </div>
              <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                {activeMember.balance} cr
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium uppercase text-slate-500 dark:text-slate-400">
                Active Slots
              </div>
              <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                {activeBookingsCount} / {MAX_ACTIVE_BOOKINGS}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-indigo-500" />
              Select a Time Slot ({offer.durationMinutes} min)
            </h3>

            {sortedSlots.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                No time slots are configured for this offer.
              </p>
            ) : (
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {sortedSlots.map((slot) => {
                  const isPast = slot.startTime <= now;
                  const isSelected = selectedSlotId === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => {
                        setSelectedSlotId(slot.id);
                        setInlineError(null);
                      }}
                      className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600 dark:border-indigo-400 dark:bg-indigo-950/50'
                          : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                      }`}
                    >
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {formatTimeRange(slot.startTime, slot.endTime)}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                          <Clock className="h-3 w-3" />
                          {formatRelativeToNow(slot.startTime, now)}
                        </div>
                      </div>
                      <div>
                        {slot.isBooked ? (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                            Taken
                          </span>
                        ) : isPast ? (
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            Past
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                            Available
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {inlineError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{inlineError}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleBook}
            disabled={sortedSlots.length === 0 || submitting}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? 'Booking...' : `Confirm Booking (${offer.creditCost} cr)`}
          </button>
        </div>
      </div>
    </div>
  );
};
