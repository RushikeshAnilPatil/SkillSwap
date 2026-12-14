export const DEFAULT_SKILL_CATEGORIES = [
  'Programming',
  'Music',
  'Design',
  'Academics',
  'Languages',
  'Productivity',
] as const;

export type SkillCategory =
  | (typeof DEFAULT_SKILL_CATEGORIES)[number]
  | (string & {});

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SessionStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerEntryType = 'Initial' | 'Booking' | 'Refund' | 'Earning';

export interface Member {
  id: string;
  name: string;
  roleTag: string;
  avatarInitials: string;
  balance: number; // Always equals 10 + sum(ledger entries for this member)
}

export interface TimeSlot {
  id: string;
  offerId: string;
  startTime: number; // Unix timestamp in ms
  endTime: number; // startTime + durationMinutes * 60_000
  isBooked: boolean;
  bookedBySessionId?: string;
}

export interface SkillOffer {
  id: string;
  mentorId: string;
  mentorName: string;
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: number; // Integer 1 to 5
  ratings: number[]; // Array of integers 1 to 5
}

export interface BookingSession {
  id: string; // Unique readable ID e.g. "BK-1001"
  offerId: string;
  offerTitle: string;
  offerCategory: SkillCategory;
  slotId: string;
  mentorId: string;
  mentorName: string;
  learnerId: string;
  learnerName: string;
  startTime: number;
  endTime: number;
  creditCost: number;
  status: SessionStatus;
  rated: boolean;
  createdAt: number;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  timestamp: number;
  type: LedgerEntryType;
  amount: number; // Positive (+10, +3, +1, +0) or negative (-3)
  sessionId?: string;
  offerTitle?: string;
  description: string;
}

export interface AppState {
  members: Member[];
  offers: SkillOffer[];
  slots: TimeSlot[];
  sessions: BookingSession[];
  ledger: LedgerEntry[];
  nextBookingNumber: number;
}
