import math
import time
from typing import Dict, List

from backend.models import (
    AppState,
    BookingSession,
    LedgerEntry,
    Member,
    SkillOffer,
    TimeSlot,
)

HOUR_MS = 60 * 60 * 1000
MIN_MS = 60 * 1000
STARTING_CREDITS = 10


def _reconcile(members: List[Member], ledger: List[LedgerEntry]) -> List[Member]:
    totals: Dict[str, int] = {}
    for entry in ledger:
        totals[entry.memberId] = totals.get(entry.memberId, 0) + entry.amount
    return [
        m.model_copy(update={"balance": totals.get(m.id, 0)})
        for m in members
    ]


def create_seed_state(now_ms: int | None = None) -> AppState:
    if now_ms is None:
        now_ms = int(time.time() * 1000)
    base = math.ceil(now_ms / (5 * MIN_MS)) * (5 * MIN_MS)

    raw_members = [
        Member(id="mem-1", name="Aarav Sharma", roleTag="CS & Algorithms", avatarInitials="AS", balance=STARTING_CREDITS),
        Member(id="mem-2", name="Maya Lin", roleTag="UI/UX & Figma", avatarInitials="ML", balance=STARTING_CREDITS),
        Member(id="mem-3", name="Rohan Verma", roleTag="Guitar & Audio", avatarInitials="RV", balance=STARTING_CREDITS),
        Member(id="mem-4", name="Priya Nair", roleTag="Math & Data", avatarInitials="PN", balance=STARTING_CREDITS),
        Member(id="mem-5", name="Kabir Mehta", roleTag="Languages & Notion", avatarInitials="KM", balance=STARTING_CREDITS),
    ]

    offers = [
        SkillOffer(
            id="off-1", mentorId="mem-2", mentorName="Maya Lin",
            title="Figma Auto-Layout & Design Systems",
            description="Master responsive components, variants, and reusable token systems in Figma from scratch.",
            category="Design", level="Intermediate", durationMinutes=60, creditCost=3, ratings=[5, 5, 4],
        ),
        SkillOffer(
            id="off-2", mentorId="mem-3", mentorName="Rohan Verma",
            title="Acoustic Guitar Fingerpicking Basics",
            description="Learn Travis picking patterns, chord transitions, and clean fretting hand posture.",
            category="Music", level="Beginner", durationMinutes=30, creditCost=2, ratings=[5, 4],
        ),
        SkillOffer(
            id="off-3", mentorId="mem-4", mentorName="Priya Nair",
            title="Linear Algebra & Eigenvalues Intuition",
            description="Visual geometric intuition for matrices, eigenvectors, and SVD for ML coursework.",
            category="Academics", level="Intermediate", durationMinutes=60, creditCost=3, ratings=[5, 5, 5],
        ),
        SkillOffer(
            id="off-4", mentorId="mem-1", mentorName="Aarav Sharma",
            title="TypeScript Generics & Type Narrowing",
            description="Write rock-solid discriminated unions, utility types, and strict API contracts.",
            category="Programming", level="Intermediate", durationMinutes=60, creditCost=3, ratings=[5, 4, 5],
        ),
        SkillOffer(
            id="off-5", mentorId="mem-5", mentorName="Kabir Mehta",
            title="Conversational Spanish for Travel",
            description="Practice real-world ordering, directions, and everyday phrases with live feedback.",
            category="Languages", level="Beginner", durationMinutes=30, creditCost=2, ratings=[4, 5],
        ),
        SkillOffer(
            id="off-6", mentorId="mem-1", mentorName="Aarav Sharma",
            title="Dynamic Programming Interview Prep",
            description="Break down memoization, tabulation, and state transitions on classic DP problems.",
            category="Programming", level="Advanced", durationMinutes=60, creditCost=5, ratings=[5, 5],
        ),
        SkillOffer(
            id="off-7", mentorId="mem-2", mentorName="Maya Lin",
            title="Accessible Color Contrast & Typography",
            description="Audit UI contrast ratios, modular type scales, and keyboard focus states.",
            category="Design", level="Beginner", durationMinutes=30, creditCost=1, ratings=[4, 4, 5],
        ),
        SkillOffer(
            id="off-8", mentorId="mem-4", mentorName="Priya Nair",
            title="Python Pandas Data Cleaning Lab",
            description="Handle missing values, groupbys, joins, and time-series resampling efficiently.",
            category="Programming", level="Beginner", durationMinutes=60, creditCost=3, ratings=[5, 4],
        ),
        SkillOffer(
            id="off-9", mentorId="mem-5", mentorName="Kabir Mehta",
            title="Notion Second Brain & Study OS",
            description="Build a linked task, lecture note, and spaced-repetition tracker in Notion.",
            category="Productivity", level="Beginner", durationMinutes=30, creditCost=1, ratings=[5, 5, 4],
        ),
        SkillOffer(
            id="off-10", mentorId="mem-3", mentorName="Rohan Verma",
            title="Music Theory: Modes & Chord Progressions",
            description="Understand Dorian, Mixolydian, and secondary dominants for songwriting.",
            category="Music", level="Advanced", durationMinutes=60, creditCost=4, ratings=[5],
        ),
        SkillOffer(
            id="off-11", mentorId="mem-4", mentorName="Priya Nair",
            title="Probability & Bayes Theorem Mastery",
            description="Solve conditional probability, distributions, and Bayesian inference problems step-by-step.",
            category="Academics", level="Advanced", durationMinutes=60, creditCost=4, ratings=[4, 5, 5],
        ),
        SkillOffer(
            id="off-12", mentorId="mem-5", mentorName="Kabir Mehta",
            title="Japanese Hiragana & Basic Grammar",
            description="Read Hiragana fluently and construct polite present-tense sentences.",
            category="Languages", level="Beginner", durationMinutes=30, creditCost=2, ratings=[5, 4],
        ),
        SkillOffer(
            id="off-13", mentorId="mem-1", mentorName="Aarav Sharma",
            title="Git Rebase, Bisect & Clean PRs",
            description="Stop fearing merge conflicts and learn interactive rebasing and debugging with git bisect.",
            category="Productivity", level="Intermediate", durationMinutes=30, creditCost=2, ratings=[5, 5],
        ),
        SkillOffer(
            id="off-14", mentorId="mem-2", mentorName="Maya Lin",
            title="Portfolio Case Study Critique",
            description="1-on-1 teardown of your UX portfolio storytelling, problem framing, and visual polish.",
            category="Design", level="Advanced", durationMinutes=60, creditCost=5, ratings=[5, 5, 5],
        ),
    ]

    offsets_by_offer: Dict[str, List[float]] = {
        "off-1": [1 * HOUR_MS, 5 * HOUR_MS, 24 * HOUR_MS, 48 * HOUR_MS],
        "off-2": [3 * HOUR_MS, 26 * HOUR_MS, 52 * HOUR_MS],
        "off-3": [1 * HOUR_MS, 6 * HOUR_MS, 30 * HOUR_MS, 72 * HOUR_MS],
        "off-4": [4 * HOUR_MS, 28 * HOUR_MS, 76 * HOUR_MS],
        "off-5": [2 * HOUR_MS, 27 * HOUR_MS, 96 * HOUR_MS],
        "off-6": [5 * HOUR_MS, 49 * HOUR_MS, 100 * HOUR_MS],
        "off-7": [3.5 * HOUR_MS, 25 * HOUR_MS, 60 * HOUR_MS],
        "off-8": [1 * HOUR_MS, 5.5 * HOUR_MS, 32 * HOUR_MS],
        "off-9": [4.5 * HOUR_MS, 29 * HOUR_MS, 80 * HOUR_MS],
        "off-10": [7 * HOUR_MS, 54 * HOUR_MS, 120 * HOUR_MS],
        "off-11": [-30 * MIN_MS, 8 * HOUR_MS, 56 * HOUR_MS],
        "off-12": [9 * HOUR_MS, 36 * HOUR_MS, 84 * HOUR_MS],
        "off-13": [10 * HOUR_MS, 40 * HOUR_MS, 90 * HOUR_MS],
        "off-14": [20 * HOUR_MS],
    }

    slots: List[TimeSlot] = []
    for offer in offers:
        offsets = offsets_by_offer.get(offer.id, [24 * HOUR_MS])
        for idx, offset in enumerate(offsets, start=1):
            start_t = int(base + offset)
            slots.append(
                TimeSlot(
                    id=f"slot-{offer.id}-{idx}",
                    offerId=offer.id,
                    startTime=start_t,
                    endTime=start_t + offer.durationMinutes * MIN_MS,
                    isBooked=False,
                )
            )

    initial_ledger = [
        LedgerEntry(
            id=f"led-init-{m.id}",
            memberId=m.id,
            timestamp=base - (48 - idx) * HOUR_MS,
            type="Initial",
            amount=STARTING_CREDITS,
            description="Welcome bonus: 10 starting time credits",
        )
        for idx, m in enumerate(raw_members)
    ]

    slot14 = next(s for s in slots if s.id == "slot-off-14-1")
    slot14.isBooked = True
    slot14.bookedBySessionId = "BK-1001"

    slot11 = next(s for s in slots if s.id == "slot-off-11-1")
    slot11.isBooked = True
    slot11.bookedBySessionId = "BK-1002"

    sessions = [
        BookingSession(
            id="BK-1001",
            offerId="off-14",
            offerTitle="Portfolio Case Study Critique",
            offerCategory="Design",
            slotId=slot14.id,
            mentorId="mem-2",
            mentorName="Maya Lin",
            learnerId="mem-3",
            learnerName="Rohan Verma",
            startTime=slot14.startTime,
            endTime=slot14.endTime,
            creditCost=5,
            status="Booked",
            rated=False,
            createdAt=base - 2 * HOUR_MS,
        ),
        BookingSession(
            id="BK-1002",
            offerId="off-11",
            offerTitle="Probability & Bayes Theorem Mastery",
            offerCategory="Academics",
            slotId=slot11.id,
            mentorId="mem-4",
            mentorName="Priya Nair",
            learnerId="mem-5",
            learnerName="Kabir Mehta",
            startTime=slot11.startTime,
            endTime=slot11.endTime,
            creditCost=4,
            status="Booked",
            rated=False,
            createdAt=base - 3 * HOUR_MS,
        ),
    ]

    booking_ledger = [
        LedgerEntry(
            id="led-seed-bk-1002",
            memberId="mem-5",
            timestamp=base - 3 * HOUR_MS,
            type="Booking",
            amount=-4,
            sessionId="BK-1002",
            offerTitle="Probability & Bayes Theorem Mastery",
            description='Booked "Probability & Bayes Theorem Mastery" with Priya Nair',
        ),
        LedgerEntry(
            id="led-seed-bk-1001",
            memberId="mem-3",
            timestamp=base - 2 * HOUR_MS,
            type="Booking",
            amount=-5,
            sessionId="BK-1001",
            offerTitle="Portfolio Case Study Critique",
            description='Booked "Portfolio Case Study Critique" with Maya Lin',
        ),
    ]

    ledger = booking_ledger + initial_ledger
    members = _reconcile(raw_members, ledger)

    return AppState(
        members=members,
        offers=offers,
        slots=slots,
        sessions=sessions,
        ledger=ledger,
        nextBookingNumber=1003,
    )
