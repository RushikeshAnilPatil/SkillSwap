import {
  AppState,
  BookingSession,
  LedgerEntry,
  Member,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  TimeSlot,
} from '../types/skillswap';

export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const MAX_ACTIVE_BOOKINGS = 3;
export const STARTING_CREDITS = 10;

export type ActionResult<T = object> =
  | ({ ok: true; state: AppState; message: string } & T)
  | { ok: false; error: string };

export function computeMemberBalance(memberId: string, ledger: LedgerEntry[]): number {
  return ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
}

export function reconcileMembers(members: Member[], ledger: LedgerEntry[]): Member[] {
  return members.map((member) => ({
    ...member,
    balance: computeMemberBalance(member.id, ledger),
  }));
}

export function getMemberLedgerSummary(memberId: string, state: AppState) {
  const entries = state.ledger.filter((e) => e.memberId === memberId);
  const initialEntry = entries.find((e) => e.type === 'Initial');
  const startingCredits = initialEntry ? initialEntry.amount : STARTING_CREDITS;
  const nonInitialSum = entries
    .filter((e) => e.type !== 'Initial')
    .reduce((sum, e) => sum + e.amount, 0);
  const computedBalance = startingCredits + nonInitialSum;
  const member = state.members.find((m) => m.id === memberId);
  const storedBalance = member ? member.balance : computedBalance;

  return {
    startingCredits,
    netTransactions: nonInitialSum,
    computedBalance,
    storedBalance,
    isReconciled: computedBalance === storedBalance,
  };
}

export function getOpenSlotsForOffer(
  offerId: string,
  slots: TimeSlot[],
  now: number = Date.now()
): TimeSlot[] {
  return slots
    .filter((slot) => slot.offerId === offerId && !slot.isBooked && slot.startTime > now)
    .sort((a, b) => a.startTime - b.startTime);
}

export function getAverageRating(ratings: number[]): number {
  if (ratings.length === 0) return 0;
  const sum = ratings.reduce((acc, r) => acc + r, 0);
  return Math.round((sum / ratings.length) * 10) / 10;
}

export function bookSession(
  state: AppState,
  learnerId: string,
  offerId: string,
  slotId: string,
  now: number = Date.now()
): ActionResult<{ session: BookingSession }> {
  const learner = state.members.find((m) => m.id === learnerId);
  if (!learner) {
    return { ok: false, error: 'Selected member was not found.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer was not found.' };
  }

  const slot = state.slots.find((s) => s.id === slotId && s.offerId === offerId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot was not found for this offer.' };
  }

  // Block 1: Self-booking
  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      error: 'You cannot book your own skill offer.',
    };
  }

  // Block 2: Slot already taken or in the past
  if (slot.isBooked) {
    return {
      ok: false,
      error: 'Slot unavailable: this time slot is already booked by another learner.',
    };
  }
  if (slot.startTime <= now) {
    return {
      ok: false,
      error: 'Slot unavailable: this time slot is in the past.',
    };
  }

  // Block 3: Not enough credits
  if (learner.balance < offer.creditCost) {
    return {
      ok: false,
      error: `Not enough credits: "${offer.title}" costs ${offer.creditCost} credits, but your balance is ${learner.balance}.`,
    };
  }

  // Block 4: Maximum 3 active bookings per learner
  const activeLearnerSessions = state.sessions.filter(
    (s) => s.learnerId === learnerId && s.status === 'Booked'
  );
  if (activeLearnerSessions.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Booking limit reached: you already have ${MAX_ACTIVE_BOOKINGS} active bookings.`,
    };
  }

  // Block 5: Overlapping session time
  const overlapping = activeLearnerSessions.find(
    (s) => s.startTime < slot.endTime && slot.startTime < s.endTime
  );
  if (overlapping) {
    return {
      ok: false,
      error: `Time conflict: this slot overlaps with your existing booking "${overlapping.offerTitle}" (${overlapping.id}).`,
    };
  }

  const bookingId = `BK-${state.nextBookingNumber}`;
  const newSession: BookingSession = {
    id: bookingId,
    offerId: offer.id,
    offerTitle: offer.title,
    offerCategory: offer.category,
    slotId: slot.id,
    mentorId: offer.mentorId,
    mentorName: offer.mentorName,
    learnerId: learner.id,
    learnerName: learner.name,
    startTime: slot.startTime,
    endTime: slot.endTime,
    creditCost: offer.creditCost,
    status: 'Booked',
    rated: false,
    createdAt: now,
  };

  const newLedgerEntry: LedgerEntry = {
    id: `led-${now}-${Math.random().toString(36).slice(2, 7)}`,
    memberId: learner.id,
    timestamp: now,
    type: 'Booking',
    amount: -offer.creditCost,
    sessionId: bookingId,
    offerTitle: offer.title,
    description: `Booked "${offer.title}" with ${offer.mentorName}`,
  };

  const nextSlots = state.slots.map((s) =>
    s.id === slot.id ? { ...s, isBooked: true, bookedBySessionId: bookingId } : s
  );
  const nextLedger = [newLedgerEntry, ...state.ledger];
  const nextMembers = reconcileMembers(state.members, nextLedger);

  const nextState: AppState = {
    ...state,
    members: nextMembers,
    slots: nextSlots,
    sessions: [newSession, ...state.sessions],
    ledger: nextLedger,
    nextBookingNumber: state.nextBookingNumber + 1,
  };

  return {
    ok: true,
    state: nextState,
    session: newSession,
    message: `Booking confirmed! Booking ID: ${bookingId} (${offer.creditCost} credits deducted).`,
  };
}

export function cancelSession(
  state: AppState,
  sessionId: string,
  learnerId: string,
  now: number = Date.now()
): ActionResult<{ refundAmount: number; isFullRefund: boolean }> {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) {
    return { ok: false, error: 'Booking session not found.' };
  }

  if (session.learnerId !== learnerId) {
    return { ok: false, error: 'Only the learner who booked this session can cancel it.' };
  }

  if (session.status !== 'Booked') {
    return {
      ok: false,
      error: `Cannot cancel: this session is already ${session.status}.`,
    };
  }

  const msUntilStart = session.startTime - now;
  const isFullRefund = msUntilStart >= TWO_HOURS_MS;
  const refundAmount = isFullRefund
    ? session.creditCost
    : Math.floor(session.creditCost * 0.5);

  const refundEntry: LedgerEntry = {
    id: `led-${now}-${Math.random().toString(36).slice(2, 7)}`,
    memberId: learnerId,
    timestamp: now,
    type: 'Refund',
    amount: refundAmount,
    sessionId: session.id,
    offerTitle: session.offerTitle,
    description: isFullRefund
      ? `Full refund for ${session.id} (cancelled ≥ 2 hours before start)`
      : `50% refund rounded down for ${session.id} (cancelled < 2 hours before start)`,
  };

  const nextSessions = state.sessions.map((s) =>
    s.id === session.id ? { ...s, status: 'Cancelled' as const } : s
  );

  // Release the slot so another learner can book it (if still in the future)
  const nextSlots = state.slots.map((slot) =>
    slot.id === session.slotId
      ? { ...slot, isBooked: false, bookedBySessionId: undefined }
      : slot
  );

  const nextLedger = [refundEntry, ...state.ledger];
  const nextMembers = reconcileMembers(state.members, nextLedger);

  const nextState: AppState = {
    ...state,
    members: nextMembers,
    slots: nextSlots,
    sessions: nextSessions,
    ledger: nextLedger,
  };

  return {
    ok: true,
    state: nextState,
    refundAmount,
    isFullRefund,
    message: isFullRefund
      ? `Session ${session.id} cancelled. Full refund of ${refundAmount} credit(s) issued and slot reopened.`
      : `Session ${session.id} cancelled (< 2h notice). 50% refund of ${refundAmount} credit(s) issued and slot reopened.`,
  };
}

export function completeSession(
  state: AppState,
  sessionId: string,
  mentorId: string,
  now: number = Date.now()
): ActionResult {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) {
    return { ok: false, error: 'Booking session not found.' };
  }

  if (session.mentorId !== mentorId) {
    return { ok: false, error: 'Only the mentor for this offer can mark it Completed.' };
  }

  if (session.status === 'Cancelled') {
    return {
      ok: false,
      error: 'Not allowed: a Cancelled session cannot be marked as Completed.',
    };
  }

  if (session.status === 'Completed') {
    return {
      ok: false,
      error: 'This session is already marked as Completed.',
    };
  }

  if (now < session.startTime) {
    return {
      ok: false,
      error: 'Not allowed: a session can only be marked Completed after its scheduled start time.',
    };
  }

  const earningEntry: LedgerEntry = {
    id: `led-${now}-${Math.random().toString(36).slice(2, 7)}`,
    memberId: mentorId,
    timestamp: now,
    type: 'Earning',
    amount: session.creditCost,
    sessionId: session.id,
    offerTitle: session.offerTitle,
    description: `Earned credits for teaching "${session.offerTitle}" to ${session.learnerName}`,
  };

  const nextSessions = state.sessions.map((s) =>
    s.id === session.id ? { ...s, status: 'Completed' as const } : s
  );
  const nextLedger = [earningEntry, ...state.ledger];
  const nextMembers = reconcileMembers(state.members, nextLedger);

  const nextState: AppState = {
    ...state,
    members: nextMembers,
    sessions: nextSessions,
    ledger: nextLedger,
  };

  return {
    ok: true,
    state: nextState,
    message: `Session ${session.id} marked Completed! +${session.creditCost} credits added to your wallet.`,
  };
}

export function rateSession(
  state: AppState,
  sessionId: string,
  learnerId: string,
  rating: number
): ActionResult {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: 'Rating must be an integer between 1 and 5.' };
  }

  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) {
    return { ok: false, error: 'Booking session not found.' };
  }

  if (session.learnerId !== learnerId) {
    return { ok: false, error: 'Only the learner who attended this session can rate it.' };
  }

  if (session.status !== 'Completed') {
    return { ok: false, error: 'You can only rate a session after it is Completed.' };
  }

  if (session.rated) {
    return {
      ok: false,
      error: 'Rating blocked: you have already rated this session.',
    };
  }

  const nextSessions = state.sessions.map((s) =>
    s.id === session.id ? { ...s, rated: true } : s
  );

  const nextOffers = state.offers.map((offer) =>
    offer.id === session.offerId
      ? { ...offer, ratings: [...offer.ratings, rating] }
      : offer
  );

  const nextState: AppState = {
    ...state,
    sessions: nextSessions,
    offers: nextOffers,
  };

  return {
    ok: true,
    state: nextState,
    message: `Thank you! You rated "${session.offerTitle}" ${rating}/5 stars.`,
  };
}

export interface CreateOfferInput {
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: number;
  slotStartTimes: number[];
}

export function createOffer(
  state: AppState,
  mentorId: string,
  input: CreateOfferInput,
  now: number = Date.now()
): ActionResult<{ offer: SkillOffer }> {
  const mentor = state.members.find((m) => m.id === mentorId);
  if (!mentor) {
    return { ok: false, error: 'Mentor account not found.' };
  }

  const title = input.title.trim();
  const description = input.description.trim();
  const category = input.category.trim();

  if (title.length < 3) {
    return { ok: false, error: 'Offer title must be at least 3 characters long.' };
  }

  if (description.length < 10) {
    return { ok: false, error: 'Offer description must be at least 10 characters long.' };
  }

  if (category.length < 2 || category.length > 32) {
    return { ok: false, error: 'Category must be between 2 and 32 characters.' };
  }

  if (input.durationMinutes !== 30 && input.durationMinutes !== 60) {
    return { ok: false, error: 'Duration must be 30 or 60 minutes.' };
  }

  if (!Number.isInteger(input.creditCost) || input.creditCost < 1 || input.creditCost > 5) {
    return { ok: false, error: 'Credit cost must be an integer between 1 and 5.' };
  }

  if (!input.slotStartTimes || input.slotStartTimes.length === 0) {
    return { ok: false, error: 'Please add at least one future time slot.' };
  }

  const uniqueStarts = Array.from(new Set(input.slotStartTimes)).sort((a, b) => a - b);
  const invalidPast = uniqueStarts.some((t) => !Number.isFinite(t) || t <= now);
  if (invalidPast) {
    return { ok: false, error: 'All time slots must be valid future dates and times.' };
  }

  const offerId = `off-${now}-${Math.random().toString(36).slice(2, 6)}`;
  const newOffer: SkillOffer = {
    id: offerId,
    mentorId: mentor.id,
    mentorName: mentor.name,
    title,
    description,
    category,
    level: input.level,
    durationMinutes: input.durationMinutes,
    creditCost: input.creditCost,
    ratings: [],
  };

  const newSlots: TimeSlot[] = uniqueStarts.map((startTime, idx) => ({
    id: `slot-${offerId}-${idx + 1}`,
    offerId,
    startTime,
    endTime: startTime + input.durationMinutes * 60_000,
    isBooked: false,
  }));

  const nextState: AppState = {
    ...state,
    offers: [newOffer, ...state.offers],
    slots: [...state.slots, ...newSlots],
  };

  return {
    ok: true,
    state: nextState,
    offer: newOffer,
    message: `Offer "${title}" published with ${newSlots.length} time slot(s)!`,
  };
}
