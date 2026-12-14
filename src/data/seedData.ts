import {
  AppState,
  BookingSession,
  LedgerEntry,
  Member,
  SkillOffer,
  TimeSlot,
} from '../types/skillswap';
import { reconcileMembers, STARTING_CREDITS } from '../engine/skillswapEngine';

const HOUR = 60 * 60 * 1000;
const MIN = 60 * 1000;

export function createSeedState(now: number = Date.now()): AppState {
  // Align to clean 5-minute boundary for tidy display
  const base = Math.ceil(now / (5 * MIN)) * (5 * MIN);

  const rawMembers: Member[] = [
    {
      id: 'mem-1',
      name: 'Aarav Sharma',
      roleTag: 'CS & Algorithms',
      avatarInitials: 'AS',
      balance: STARTING_CREDITS,
    },
    {
      id: 'mem-2',
      name: 'Maya Lin',
      roleTag: 'UI/UX & Figma',
      avatarInitials: 'ML',
      balance: STARTING_CREDITS,
    },
    {
      id: 'mem-3',
      name: 'Rohan Verma',
      roleTag: 'Guitar & Audio',
      avatarInitials: 'RV',
      balance: STARTING_CREDITS,
    },
    {
      id: 'mem-4',
      name: 'Priya Nair',
      roleTag: 'Math & Data',
      avatarInitials: 'PN',
      balance: STARTING_CREDITS,
    },
    {
      id: 'mem-5',
      name: 'Kabir Mehta',
      roleTag: 'Languages & Notion',
      avatarInitials: 'KM',
      balance: STARTING_CREDITS,
    },
  ];

  const offers: SkillOffer[] = [
    {
      id: 'off-1',
      mentorId: 'mem-2',
      mentorName: 'Maya Lin',
      title: 'Figma Auto-Layout & Design Systems',
      description:
        'Master responsive components, variants, and reusable token systems in Figma from scratch.',
      category: 'Design',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      ratings: [5, 5, 4],
    },
    {
      id: 'off-2',
      mentorId: 'mem-3',
      mentorName: 'Rohan Verma',
      title: 'Acoustic Guitar Fingerpicking Basics',
      description:
        'Learn Travis picking patterns, chord transitions, and clean fretting hand posture.',
      category: 'Music',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      ratings: [5, 4],
    },
    {
      id: 'off-3',
      mentorId: 'mem-4',
      mentorName: 'Priya Nair',
      title: 'Linear Algebra & Eigenvalues Intuition',
      description:
        'Visual geometric intuition for matrices, eigenvectors, and SVD for ML coursework.',
      category: 'Academics',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      ratings: [5, 5, 5],
    },
    {
      id: 'off-4',
      mentorId: 'mem-1',
      mentorName: 'Aarav Sharma',
      title: 'TypeScript Generics & Type Narrowing',
      description:
        'Write rock-solid discriminated unions, utility types, and strict API contracts.',
      category: 'Programming',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      ratings: [5, 4, 5],
    },
    {
      id: 'off-5',
      mentorId: 'mem-5',
      mentorName: 'Kabir Mehta',
      title: 'Conversational Spanish for Travel',
      description:
        'Practice real-world ordering, directions, and everyday phrases with live feedback.',
      category: 'Languages',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      ratings: [4, 5],
    },
    {
      id: 'off-6',
      mentorId: 'mem-1',
      mentorName: 'Aarav Sharma',
      title: 'Dynamic Programming Interview Prep',
      description:
        'Break down memoization, tabulation, and state transitions on classic DP problems.',
      category: 'Programming',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 5,
      ratings: [5, 5],
    },
    {
      id: 'off-7',
      mentorId: 'mem-2',
      mentorName: 'Maya Lin',
      title: 'Accessible Color Contrast & Typography',
      description:
        'Audit UI contrast ratios, modular type scales, and keyboard focus states.',
      category: 'Design',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 1,
      ratings: [4, 4, 5],
    },
    {
      id: 'off-8',
      mentorId: 'mem-4',
      mentorName: 'Priya Nair',
      title: 'Python Pandas Data Cleaning Lab',
      description:
        'Handle missing values, groupbys, joins, and time-series resampling efficiently.',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 3,
      ratings: [5, 4],
    },
    {
      id: 'off-9',
      mentorId: 'mem-5',
      mentorName: 'Kabir Mehta',
      title: 'Notion Second Brain & Study OS',
      description:
        'Build a linked task, lecture note, and spaced-repetition tracker in Notion.',
      category: 'Productivity',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 1,
      ratings: [5, 5, 4],
    },
    {
      id: 'off-10',
      mentorId: 'mem-3',
      mentorName: 'Rohan Verma',
      title: 'Music Theory: Modes & Chord Progressions',
      description:
        'Understand Dorian, Mixolydian, and secondary dominants for songwriting.',
      category: 'Music',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 4,
      ratings: [5],
    },
    {
      id: 'off-11',
      mentorId: 'mem-4',
      mentorName: 'Priya Nair',
      title: 'Probability & Bayes Theorem Mastery',
      description:
        'Solve conditional probability, distributions, and Bayesian inference problems step-by-step.',
      category: 'Academics',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 4,
      ratings: [4, 5, 5],
    },
    {
      id: 'off-12',
      mentorId: 'mem-5',
      mentorName: 'Kabir Mehta',
      title: 'Japanese Hiragana & Basic Grammar',
      description:
        'Read Hiragana fluently and construct polite present-tense sentences.',
      category: 'Languages',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      ratings: [5, 4],
    },
    {
      id: 'off-13',
      mentorId: 'mem-1',
      mentorName: 'Aarav Sharma',
      title: 'Git Rebase, Bisect & Clean PRs',
      description:
        'Stop fearing merge conflicts and learn interactive rebasing and debugging with git bisect.',
      category: 'Productivity',
      level: 'Intermediate',
      durationMinutes: 30,
      creditCost: 2,
      ratings: [5, 5],
    },
    {
      id: 'off-14',
      mentorId: 'mem-2',
      mentorName: 'Maya Lin',
      title: 'Portfolio Case Study Critique',
      description:
        '1-on-1 teardown of your UX portfolio storytelling, problem framing, and visual polish.',
      category: 'Design',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 5,
      ratings: [5, 5, 5],
    },
  ];

  // Build future slots over the next 7 days.
  // Include a slot ~1h away and ~5h away on key offers so 2-hour cancellation rule is easy to test.
  const slotOffsetsByOffer: Record<string, number[]> = {
    'off-1': [1 * HOUR, 5 * HOUR, 24 * HOUR, 48 * HOUR],
    'off-2': [3 * HOUR, 26 * HOUR, 52 * HOUR],
    'off-3': [1 * HOUR, 6 * HOUR, 30 * HOUR, 72 * HOUR],
    'off-4': [4 * HOUR, 28 * HOUR, 76 * HOUR],
    'off-5': [2 * HOUR, 27 * HOUR, 96 * HOUR],
    'off-6': [5 * HOUR, 49 * HOUR, 100 * HOUR],
    'off-7': [3.5 * HOUR, 25 * HOUR, 60 * HOUR],
    'off-8': [1 * HOUR, 5.5 * HOUR, 32 * HOUR],
    'off-9': [4.5 * HOUR, 29 * HOUR, 80 * HOUR],
    'off-10': [7 * HOUR, 54 * HOUR, 120 * HOUR],
    'off-11': [-30 * MIN, 8 * HOUR, 56 * HOUR], // First slot already started 30m ago (booked by Kabir)
    'off-12': [9 * HOUR, 36 * HOUR, 84 * HOUR],
    'off-13': [10 * HOUR, 40 * HOUR, 90 * HOUR],
    'off-14': [20 * HOUR], // Single slot, pre-booked by Rohan so off-14 starts "Fully Booked"
  };

  const slots: TimeSlot[] = [];
  for (const offer of offers) {
    const offsets = slotOffsetsByOffer[offer.id] ?? [24 * HOUR];
    offsets.forEach((offset, idx) => {
      const startTime = base + offset;
      slots.push({
        id: `slot-${offer.id}-${idx + 1}`,
        offerId: offer.id,
        startTime,
        endTime: startTime + offer.durationMinutes * MIN,
        isBooked: false,
      });
    });
  }

  // Initial +10 ledger entries for all 5 members
  const initialLedger: LedgerEntry[] = rawMembers.map((m, idx) => ({
    id: `led-init-${m.id}`,
    memberId: m.id,
    timestamp: base - (48 - idx) * HOUR,
    type: 'Initial',
    amount: STARTING_CREDITS,
    description: 'Welcome bonus: 10 starting time credits',
  }));

  // Pre-seed 2 realistic sessions on secondary members:
  // 1) BK-1001: Rohan (mem-3) booked Maya's off-14 (5 credits) -> makes off-14 Fully Booked
  // 2) BK-1002: Kabir (mem-5) booked Priya's off-11 (4 credits) which started 30 mins ago -> ready for Priya to mark Completed!
  const slot14 = slots.find((s) => s.id === 'slot-off-14-1')!;
  slot14.isBooked = true;
  slot14.bookedBySessionId = 'BK-1001';

  const slot11Past = slots.find((s) => s.id === 'slot-off-11-1')!;
  slot11Past.isBooked = true;
  slot11Past.bookedBySessionId = 'BK-1002';

  const sessions: BookingSession[] = [
    {
      id: 'BK-1001',
      offerId: 'off-14',
      offerTitle: 'Portfolio Case Study Critique',
      offerCategory: 'Design',
      slotId: slot14.id,
      mentorId: 'mem-2',
      mentorName: 'Maya Lin',
      learnerId: 'mem-3',
      learnerName: 'Rohan Verma',
      startTime: slot14.startTime,
      endTime: slot14.endTime,
      creditCost: 5,
      status: 'Booked',
      rated: false,
      createdAt: base - 2 * HOUR,
    },
    {
      id: 'BK-1002',
      offerId: 'off-11',
      offerTitle: 'Probability & Bayes Theorem Mastery',
      offerCategory: 'Academics',
      slotId: slot11Past.id,
      mentorId: 'mem-4',
      mentorName: 'Priya Nair',
      learnerId: 'mem-5',
      learnerName: 'Kabir Mehta',
      startTime: slot11Past.startTime,
      endTime: slot11Past.endTime,
      creditCost: 4,
      status: 'Booked',
      rated: false,
      createdAt: base - 3 * HOUR,
    },
  ];

  const bookingLedger: LedgerEntry[] = [
    {
      id: 'led-seed-bk-1002',
      memberId: 'mem-5',
      timestamp: base - 3 * HOUR,
      type: 'Booking',
      amount: -4,
      sessionId: 'BK-1002',
      offerTitle: 'Probability & Bayes Theorem Mastery',
      description: 'Booked "Probability & Bayes Theorem Mastery" with Priya Nair',
    },
    {
      id: 'led-seed-bk-1001',
      memberId: 'mem-3',
      timestamp: base - 2 * HOUR,
      type: 'Booking',
      amount: -5,
      sessionId: 'BK-1001',
      offerTitle: 'Portfolio Case Study Critique',
      description: 'Booked "Portfolio Case Study Critique" with Maya Lin',
    },
  ];

  const ledger = [...bookingLedger, ...initialLedger];
  const members = reconcileMembers(rawMembers, ledger);

  return {
    members,
    offers,
    slots,
    sessions,
    ledger,
    nextBookingNumber: 1003,
  };
}
