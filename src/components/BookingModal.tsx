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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="animate-modal-in w-full max-w-lg rounded-xl border border-white/[0.12] bg-[#121417] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/[0.08] p-5">
          <div>
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${getCategoryColor(offer.category)}`}
            >
              {offer.category}
            </span>
            <h2
              id="booking-modal-title"
              className="mt-2 text-base font-semibold tracking-tight text-[#F4F5F7]"
            >
              {offer.title}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#8A8F98]">
              <User className="h-3.5 w-3.5 text-[#5E626A]" />
              Mentor: <span className="font-medium text-[#F4F5F7]">{offer.mentorName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-lg p-1.5 text-[#8A8F98] hover:bg-[#181B20] hover:text-[#F4F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/[0.08] bg-[#0B0C0E] p-3 text-center">
            <div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#5E626A]">
                Cost
              </div>
              <div className="tabular-nums mt-0.5 flex items-center justify-center gap-1 text-xs font-semibold text-[#9AA4F8]">
                <Coins className="h-3.5 w-3.5" />
                {offer.creditCost} cr
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#5E626A]">
                Your Balance
              </div>
              <div className="tabular-nums mt-0.5 text-xs font-semibold text-[#F4F5F7]">
                {activeMember.balance} cr
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#5E626A]">
                Active Slots
              </div>
              <div className="tabular-nums mt-0.5 text-xs font-semibold text-[#F4F5F7]">
                {activeBookingsCount} / {MAX_ACTIVE_BOOKINGS}
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#F4F5F7]">
              <Calendar className="h-3.5 w-3.5 text-[#5E6AD2]" />
              Select a Time Slot ({offer.durationMinutes} min)
            </h3>

            {sortedSlots.length === 0 ? (
              <p className="rounded-lg border border-dashed border-white/[0.12] p-4 text-center text-xs text-[#8A8F98]">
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
                      className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors ${
                        isSelected
                          ? 'border-[#5E6AD2] bg-[#5E6AD2]/15'
                          : 'border-white/[0.08] bg-[#0B0C0E] hover:border-white/[0.16]'
                      }`}
                    >
                      <div>
                        <div className="tabular-nums font-medium text-[#F4F5F7]">
                          {formatTimeRange(slot.startTime, slot.endTime)}
                        </div>
                        <div className="tabular-nums mt-0.5 flex items-center gap-1 text-[11px] text-[#8A8F98]">
                          <Clock className="h-3 w-3 text-[#5E626A]" />
                          {formatRelativeToNow(slot.startTime, now)}
                        </div>
                      </div>
                      <div>
                        {slot.isBooked ? (
                          <span className="rounded-md border border-rose-500/20 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-400">
                            Taken
                          </span>
                        ) : isPast ? (
                          <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-[#5E626A]">
                            Past
                          </span>
                        ) : (
                          <span className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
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
            <div className="animate-shake flex items-start gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{inlineError}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-white/[0.08] px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/[0.08] bg-[#0B0C0E] px-4 py-2 text-xs font-medium text-[#8A8F98] hover:border-white/[0.16] hover:text-[#F4F5F7] active:scale-95 transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleBook}
            disabled={sortedSlots.length === 0 || submitting}
            className="btn-shimmer tabular-nums rounded-lg bg-[#5E6AD2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6E7AE2] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 transition-all"
          >
            {submitting ? 'Booking...' : `Confirm Booking (${offer.creditCost} cr)`}
          </button>
        </div>
      </div>
    </div>
  );
};
