import { describe, expect, it, beforeEach } from 'vitest';
import { createSeedState } from '../../data/seedData';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  getAverageRating,
  getMemberLedgerSummary,
  rateSession,
} from '../skillswapEngine';
import { loadAppState, saveAppState, STORAGE_KEY } from '../../utils/storage';

const HOUR = 60 * 60 * 1000;

// Minimal in-memory localStorage polyfill for Node Vitest environment
const memoryStorage = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => (key in store ? store[key] : null),
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(globalThis, 'localStorage', {
  value: memoryStorage,
  configurable: true,
});

describe('SkillSwap Engine — All 14 Self-Test Scenarios', () => {
  const now = 1_760_000_000_000;

  beforeEach(() => {
    memoryStorage.clear();
  });

  it('1. Book a 3-credit session with 10 credits -> Balance becomes 7; ledger shows a booking entry', () => {
    const state = createSeedState(now);
    // mem-1 (Aarav) has 10 credits; off-1 (Maya Lin) costs 3 credits
    const slot = state.slots.find((s) => s.offerId === 'off-1' && !s.isBooked)!;
    const res = bookSession(state, 'mem-1', 'off-1', slot.id, now);

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const aarav = res.state.members.find((m) => m.id === 'mem-1')!;
    expect(aarav.balance).toBe(7);

    const bookingEntry = res.state.ledger.find(
      (e) => e.memberId === 'mem-1' && e.type === 'Booking' && e.sessionId === res.session.id
    );
    expect(bookingEntry).toBeDefined();
    expect(bookingEntry?.amount).toBe(-3);
    expect(getMemberLedgerSummary('mem-1', res.state).isReconciled).toBe(true);
  });

  it('2. Book a 5-credit session with 4 credits -> Blocked: not enough credits', () => {
    let state = createSeedState(now);
    // Spend 6 credits: book off-1 (3 cr) and off-3 (3 cr) -> 4 credits left
    const slot1 = state.slots.find((s) => s.offerId === 'off-1' && s.startTime > now)!;
    const r1 = bookSession(state, 'mem-1', 'off-1', slot1.id, now);
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    state = r1.state;

    // Pick a non-overlapping slot on off-3 (cost 3)
    const slot3 = state.slots.find(
      (s) => s.offerId === 'off-3' && s.startTime > slot1.endTime
    )!;
    const r2 = bookSession(state, 'mem-1', 'off-3', slot3.id, now);
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    state = r2.state;

    expect(state.members.find((m) => m.id === 'mem-1')!.balance).toBe(4);

    // Attempt to book a 5-credit offer (off-14 or create a 5-credit offer by Maya)
    const created = createOffer(
      state,
      'mem-2',
      {
        title: 'Advanced Prototyping',
        description: 'Interactive Figma prototyping and micro-interactions.',
        category: 'Design',
        level: 'Advanced',
        durationMinutes: 60,
        creditCost: 5,
        slotStartTimes: [now + 40 * HOUR],
      },
      now
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    state = created.state;

    const slot5 = state.slots.find((s) => s.offerId === created.offer.id)!;
    const blocked = bookSession(state, 'mem-1', created.offer.id, slot5.id, now);
    expect(blocked.ok).toBe(false);
    if (blocked.ok) return;
    expect(blocked.error.toLowerCase()).toContain('not enough credits');
  });

  it('3. Book your own offer -> Blocked with a clear message', () => {
    const state = createSeedState(now);
    // off-4 belongs to mem-1 (Aarav)
    const ownSlot = state.slots.find((s) => s.offerId === 'off-4')!;
    const res = bookSession(state, 'mem-1', 'off-4', ownSlot.id, now);

    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error.toLowerCase()).toContain('own skill offer');
  });

  it('4. Book a slot already taken by someone else -> Blocked: slot unavailable', () => {
    const state = createSeedState(now);
    // slot-off-14-1 is pre-booked by Rohan (mem-3)
    const takenSlot = state.slots.find((s) => s.id === 'slot-off-14-1')!;
    expect(takenSlot.isBooked).toBe(true);

    const res = bookSession(state, 'mem-1', 'off-14', takenSlot.id, now);
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error.toLowerCase()).toContain('slot unavailable');
  });

  it('5. Hold 3 active bookings and try a fourth -> Blocked: booking limit reached', () => {
    let state = createSeedState(now);

    // Book 3 cheap non-overlapping sessions (cost 1, 1, 2 = 4 credits)
    const s1 = state.slots.find((s) => s.offerId === 'off-7' && s.startTime > now)!; // cost 1
    const r1 = bookSession(state, 'mem-1', 'off-7', s1.id, now);
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    state = r1.state;

    const s2 = state.slots.find(
      (s) => s.offerId === 'off-9' && s.startTime > s1.endTime
    )!; // cost 1
    const r2 = bookSession(state, 'mem-1', 'off-9', s2.id, now);
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    state = r2.state;

    const s3 = state.slots.find(
      (s) => s.offerId === 'off-2' && s.startTime > s2.endTime
    )!; // cost 2
    const r3 = bookSession(state, 'mem-1', 'off-2', s3.id, now);
    expect(r3.ok).toBe(true);
    if (!r3.ok) return;
    state = r3.state;

    // Try 4th booking
    const s4 = state.slots.find(
      (s) => s.offerId === 'off-5' && s.startTime > s3.endTime
    )!; // cost 2
    const r4 = bookSession(state, 'mem-1', 'off-5', s4.id, now);
    expect(r4.ok).toBe(false);
    if (r4.ok) return;
    expect(r4.error.toLowerCase()).toContain('booking limit reached');
  });

  it('6. Book two sessions at overlapping times -> Second booking is blocked', () => {
    let state = createSeedState(now);
    // off-1 and off-3 both have a slot at base + 1h
    const slotA = state.slots.find((s) => s.offerId === 'off-1')!;
    const r1 = bookSession(state, 'mem-1', 'off-1', slotA.id, now);
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    state = r1.state;

    const slotB = state.slots.find((s) => s.offerId === 'off-3')!;
    const r2 = bookSession(state, 'mem-1', 'off-3', slotB.id, now);
    expect(r2.ok).toBe(false);
    if (r2.ok) return;
    expect(r2.error.toLowerCase()).toContain('overlap');
  });

  it('7. Cancel 5 hours before start (cost 3) -> Full refund of 3 credits; slot reopens', () => {
    let state = createSeedState(now);
    const fiveHourSlot = state.slots.find(
      (s) => s.offerId === 'off-1' && s.startTime - now >= 4.5 * HOUR
    )!;

    const booked = bookSession(state, 'mem-1', 'off-1', fiveHourSlot.id, now);
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    state = booked.state;
    expect(state.members.find((m) => m.id === 'mem-1')!.balance).toBe(7);

    const cancelled = cancelSession(state, booked.session.id, 'mem-1', now);
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;

    expect(cancelled.refundAmount).toBe(3);
    expect(cancelled.isFullRefund).toBe(true);
    expect(cancelled.state.members.find((m) => m.id === 'mem-1')!.balance).toBe(10);

    const reopenedSlot = cancelled.state.slots.find((s) => s.id === fiveHourSlot.id)!;
    expect(reopenedSlot.isBooked).toBe(false);
    expect(reopenedSlot.bookedBySessionId).toBeUndefined();
  });

  it('8. Cancel 1 hour before start (cost 3) -> Refund of 1 credit (50% rounded down)', () => {
    let state = createSeedState(now);
    const oneHourSlot = state.slots.find(
      (s) => s.offerId === 'off-1' && s.startTime - now <= 1.5 * HOUR && s.startTime > now
    )!;

    const booked = bookSession(state, 'mem-1', 'off-1', oneHourSlot.id, now);
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    state = booked.state;

    const cancelled = cancelSession(state, booked.session.id, 'mem-1', now);
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;

    expect(cancelled.refundAmount).toBe(1);
    expect(cancelled.isFullRefund).toBe(false);
    expect(cancelled.state.members.find((m) => m.id === 'mem-1')!.balance).toBe(8);
  });

  it('9. Try to cancel a Completed session -> Not allowed', () => {
    let state = createSeedState(now);
    // BK-1002 is Kabir (mem-5) booked with Priya (mem-4), already past start time
    const completed = completeSession(state, 'BK-1002', 'mem-4', now);
    expect(completed.ok).toBe(true);
    if (!completed.ok) return;
    state = completed.state;

    const cancelAttempt = cancelSession(state, 'BK-1002', 'mem-5', now);
    expect(cancelAttempt.ok).toBe(false);
    if (cancelAttempt.ok) return;
    expect(cancelAttempt.error.toLowerCase()).toContain('completed');
  });

  it('10. Mentor marks a session Completed before it starts -> Not allowed', () => {
    const state = createSeedState(now);
    // BK-1001 is Rohan (mem-3) booked with Maya (mem-2) for future slot (+20h)
    const res = completeSession(state, 'BK-1001', 'mem-2', now);
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error.toLowerCase()).toContain('after its scheduled start time');
  });

  it('11. Mentor marks a session Completed after it starts -> Mentor wallet increases; ledger entry added', () => {
    const state = createSeedState(now);
    // BK-1002 started 30m ago; mentor is Priya (mem-4), cost is 4
    const beforeBalance = state.members.find((m) => m.id === 'mem-4')!.balance;
    expect(beforeBalance).toBe(10);

    const res = completeSession(state, 'BK-1002', 'mem-4', now);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const afterBalance = res.state.members.find((m) => m.id === 'mem-4')!.balance;
    expect(afterBalance).toBe(14);

    const earningEntry = res.state.ledger.find(
      (e) => e.memberId === 'mem-4' && e.type === 'Earning' && e.sessionId === 'BK-1002'
    );
    expect(earningEntry).toBeDefined();
    expect(earningEntry?.amount).toBe(4);
    expect(getMemberLedgerSummary('mem-4', res.state).isReconciled).toBe(true);
  });

  it('12. Rate a completed session twice -> Second rating is blocked', () => {
    let state = createSeedState(now);
    const completed = completeSession(state, 'BK-1002', 'mem-4', now);
    expect(completed.ok).toBe(true);
    if (!completed.ok) return;
    state = completed.state;

    const offerBefore = state.offers.find((o) => o.id === 'off-11')!;
    const prevAvg = getAverageRating(offerBefore.ratings);

    const rate1 = rateSession(state, 'BK-1002', 'mem-5', 5);
    expect(rate1.ok).toBe(true);
    if (!rate1.ok) return;
    state = rate1.state;

    const offerAfter = state.offers.find((o) => o.id === 'off-11')!;
    expect(offerAfter.ratings.length).toBe(offerBefore.ratings.length + 1);
    expect(getAverageRating(offerAfter.ratings)).toBeGreaterThanOrEqual(prevAvg);

    const rate2 = rateSession(state, 'BK-1002', 'mem-5', 1);
    expect(rate2.ok).toBe(false);
    if (rate2.ok) return;
    expect(rate2.error.toLowerCase()).toContain('already rated');
  });

  it('13. Create an offer with no time slot -> Rejected with an error', () => {
    const state = createSeedState(now);
    const res = createOffer(
      state,
      'mem-1',
      {
        title: 'Docker Basics',
        description: 'Learn containers, images, and docker-compose.',
        category: 'Programming',
        level: 'Beginner',
        durationMinutes: 60,
        creditCost: 3,
        slotStartTimes: [],
      },
      now
    );

    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error.toLowerCase()).toContain('at least one');
  });

  it('14. Refresh the page (localStorage persistence) -> Balances, bookings, ratings and offers remain', () => {
    let state = createSeedState(now);
    const slot = state.slots.find((s) => s.offerId === 'off-1' && !s.isBooked)!;
    const booked = bookSession(state, 'mem-1', 'off-1', slot.id, now);
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    state = booked.state;

    saveAppState(state);
    const reloaded = loadAppState();

    expect(reloaded.members.find((m) => m.id === 'mem-1')!.balance).toBe(7);
    expect(reloaded.sessions.some((s) => s.id === booked.session.id)).toBe(true);
    expect(reloaded.offers.length).toBe(state.offers.length);

    // Also verify corrupted localStorage falls back cleanly
    memoryStorage.setItem(STORAGE_KEY, '{corrupted_json');
    const recovered = loadAppState();
    expect(recovered.members.length).toBe(5);
    expect(recovered.offers.length).toBeGreaterThanOrEqual(12);
  });
});
