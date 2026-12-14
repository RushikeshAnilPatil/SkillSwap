-- SkillSwap Supabase PostgreSQL Schema
-- Idempotent migration: safe to paste and run in the Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role_tag TEXT NOT NULL,
  avatar_initials TEXT NOT NULL,
  balance INTEGER NOT NULL DEFAULT 10 CHECK (balance >= 0)
);

CREATE TABLE IF NOT EXISTS skill_offers (
  id TEXT PRIMARY KEY,
  mentor_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  mentor_name TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('Beginner', 'Intermediate', 'Advanced')),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes IN (30, 60)),
  credit_cost INTEGER NOT NULL CHECK (credit_cost BETWEEN 1 AND 5),
  ratings INTEGER[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS time_slots (
  id TEXT PRIMARY KEY,
  offer_id TEXT NOT NULL REFERENCES skill_offers(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  is_booked BOOLEAN NOT NULL DEFAULT FALSE,
  booked_by_session_id TEXT
);

CREATE TABLE IF NOT EXISTS booking_sessions (
  id TEXT PRIMARY KEY,
  offer_id TEXT NOT NULL REFERENCES skill_offers(id) ON DELETE CASCADE,
  offer_title TEXT NOT NULL,
  offer_category TEXT NOT NULL,
  slot_id TEXT NOT NULL REFERENCES time_slots(id) ON DELETE CASCADE,
  mentor_id TEXT NOT NULL REFERENCES members(id),
  mentor_name TEXT NOT NULL,
  learner_id TEXT NOT NULL REFERENCES members(id),
  learner_name TEXT NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  credit_cost INTEGER NOT NULL CHECK (credit_cost BETWEEN 1 AND 5),
  status TEXT NOT NULL CHECK (status IN ('Booked', 'Completed', 'Cancelled')),
  rated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  type TEXT NOT NULL CHECK (type IN ('Initial', 'Booking', 'Refund', 'Earning')),
  amount INTEGER NOT NULL,
  session_id TEXT,
  offer_title TEXT,
  description TEXT NOT NULL
);

-- Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_time_slots_offer_id ON time_slots(offer_id);
CREATE INDEX IF NOT EXISTS idx_booking_sessions_learner_id ON booking_sessions(learner_id);
CREATE INDEX IF NOT EXISTS idx_booking_sessions_mentor_id ON booking_sessions(mentor_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_member_ts ON ledger_entries(member_id, timestamp DESC);

-- Disable RLS so API reads/writes never fail with 42501 permission errors during public demo
ALTER TABLE members DISABLE ROW LEVEL SECURITY;
ALTER TABLE skill_offers DISABLE ROW LEVEL SECURITY;
ALTER TABLE time_slots DISABLE ROW LEVEL SECURITY;
ALTER TABLE booking_sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_entries DISABLE ROW LEVEL SECURITY;
