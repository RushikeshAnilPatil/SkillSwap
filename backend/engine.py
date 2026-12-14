import math
import time
import uuid
from typing import Dict, List, Tuple

from backend.models import (
    ActionResponse,
    AppState,
    BookingSession,
    CreateOfferRequest,
    LedgerEntry,
    Member,
    SkillOffer,
    TimeSlot,
)

TWO_HOURS_MS = 2 * 60 * 60 * 1000
MAX_ACTIVE_BOOKINGS = 3


class EngineError(ValueError):
    pass


def reconcile_members(members: List[Member], ledger: List[LedgerEntry]) -> List[Member]:
    totals: Dict[str, int] = {}
    for entry in ledger:
        totals[entry.memberId] = totals.get(entry.memberId, 0) + entry.amount
    return [
        m.model_copy(update={"balance": totals.get(m.id, 0)})
        for m in members
    ]


def _now_ms(now_ms: int | None) -> int:
    return int(time.time() * 1000) if now_ms is None else now_ms


def book_session(
    state: AppState,
    learner_id: str,
    offer_id: str,
    slot_id: str,
    now_ms: int | None = None,
) -> ActionResponse:
    now = _now_ms(now_ms)
    learner = next((m for m in state.members if m.id == learner_id), None)
    if not learner:
        raise EngineError("Selected member was not found.")

    offer = next((o for o in state.offers if o.id == offer_id), None)
    if not offer:
        raise EngineError("Skill offer was not found.")

    slot = next((s for s in state.slots if s.id == slot_id and s.offerId == offer_id), None)
    if not slot:
        raise EngineError("Selected time slot was not found for this offer.")

    # Block 1: Self-booking
    if offer.mentorId == learner_id:
        raise EngineError("You cannot book your own skill offer.")

    # Block 2: Slot unavailable or in the past
    if slot.isBooked:
        raise EngineError("Slot unavailable: this time slot is already booked by another learner.")
    if slot.startTime <= now:
        raise EngineError("Slot unavailable: this time slot is in the past.")

    # Block 3: Not enough credits
    if learner.balance < offer.creditCost:
        raise EngineError(
            f'Not enough credits: "{offer.title}" costs {offer.creditCost} credits, '
            f"but your balance is {learner.balance}."
        )

    # Block 4: Maximum 3 active bookings per learner
    active_sessions = [
        s for s in state.sessions if s.learnerId == learner_id and s.status == "Booked"
    ]
    if len(active_sessions) >= MAX_ACTIVE_BOOKINGS:
        raise EngineError(
            f"Booking limit reached: you already have {MAX_ACTIVE_BOOKINGS} active bookings."
        )

    # Block 5: Overlapping session time
    overlapping = next(
        (s for s in active_sessions if s.startTime < slot.endTime and slot.startTime < s.endTime),
        None,
    )
    if overlapping:
        raise EngineError(
            f'Time conflict: this slot overlaps with your existing booking "{overlapping.offerTitle}" ({overlapping.id}).'
        )

    booking_id = f"BK-{state.nextBookingNumber}"
    new_session = BookingSession(
        id=booking_id,
        offerId=offer.id,
        offerTitle=offer.title,
        offerCategory=offer.category,
        slotId=slot.id,
        mentorId=offer.mentorId,
        mentorName=offer.mentorName,
        learnerId=learner.id,
        learnerName=learner.name,
        startTime=slot.startTime,
        endTime=slot.endTime,
        creditCost=offer.creditCost,
        status="Booked",
        rated=False,
        createdAt=now,
    )

    new_ledger_entry = LedgerEntry(
        id=f"led-{now}-{uuid.uuid4().hex[:6]}",
        memberId=learner.id,
        timestamp=now,
        type="Booking",
        amount=-offer.creditCost,
        sessionId=booking_id,
        offerTitle=offer.title,
        description=f'Booked "{offer.title}" with {offer.mentorName}',
    )

    next_slots = [
        s.model_copy(update={"isBooked": True, "bookedBySessionId": booking_id})
        if s.id == slot.id
        else s
        for s in state.slots
    ]
    next_ledger = [new_ledger_entry, *state.ledger]
    next_members = reconcile_members(state.members, next_ledger)

    next_state = AppState(
        members=next_members,
        offers=state.offers,
        slots=next_slots,
        sessions=[new_session, *state.sessions],
        ledger=next_ledger,
        nextBookingNumber=state.nextBookingNumber + 1,
    )

    return ActionResponse(
        ok=True,
        message=f"Booking confirmed! Booking ID: {booking_id} ({offer.creditCost} credits deducted).",
        state=next_state,
        session=new_session,
    )


def cancel_session(
    state: AppState,
    session_id: str,
    learner_id: str,
    now_ms: int | None = None,
) -> ActionResponse:
    now = _now_ms(now_ms)
    session = next((s for s in state.sessions if s.id == session_id), None)
    if not session:
        raise EngineError("Booking session not found.")

    if session.learnerId != learner_id:
        raise EngineError("Only the learner who booked this session can cancel it.")

    if session.status != "Booked":
        raise EngineError(f"Cannot cancel: this session is already {session.status}.")

    ms_until_start = session.startTime - now
    is_full_refund = ms_until_start >= TWO_HOURS_MS
    refund_amount = session.creditCost if is_full_refund else math.floor(session.creditCost * 0.5)

    refund_entry = LedgerEntry(
        id=f"led-{now}-{uuid.uuid4().hex[:6]}",
        memberId=learner_id,
        timestamp=now,
        type="Refund",
        amount=refund_amount,
        sessionId=session.id,
        offerTitle=session.offerTitle,
        description=(
            f"Full refund for {session.id} (cancelled >= 2 hours before start)"
            if is_full_refund
            else f"50% refund rounded down for {session.id} (cancelled < 2 hours before start)"
        ),
    )

    next_sessions = [
        s.model_copy(update={"status": "Cancelled"}) if s.id == session.id else s
        for s in state.sessions
    ]
    next_slots = [
        s.model_copy(update={"isBooked": False, "bookedBySessionId": None})
        if s.id == session.slotId
        else s
        for s in state.slots
    ]
    next_ledger = [refund_entry, *state.ledger]
    next_members = reconcile_members(state.members, next_ledger)

    next_state = AppState(
        members=next_members,
        offers=state.offers,
        slots=next_slots,
        sessions=next_sessions,
        ledger=next_ledger,
        nextBookingNumber=state.nextBookingNumber,
    )

    msg = (
        f"Session {session.id} cancelled. Full refund of {refund_amount} credit(s) issued and slot reopened."
        if is_full_refund
        else f"Session {session.id} cancelled (< 2h notice). 50% refund of {refund_amount} credit(s) issued and slot reopened."
    )

    return ActionResponse(
        ok=True,
        message=msg,
        state=next_state,
        refundAmount=refund_amount,
        isFullRefund=is_full_refund,
    )


def complete_session(
    state: AppState,
    session_id: str,
    mentor_id: str,
    now_ms: int | None = None,
) -> ActionResponse:
    now = _now_ms(now_ms)
    session = next((s for s in state.sessions if s.id == session_id), None)
    if not session:
        raise EngineError("Booking session not found.")

    if session.mentorId != mentor_id:
        raise EngineError("Only the mentor for this offer can mark it Completed.")

    if session.status == "Cancelled":
        raise EngineError("Not allowed: a Cancelled session cannot be marked as Completed.")
    if session.status == "Completed":
        raise EngineError("This session is already marked as Completed.")
    if now < session.startTime:
        raise EngineError("Not allowed: a session can only be marked Completed after its scheduled start time.")

    earning_entry = LedgerEntry(
        id=f"led-{now}-{uuid.uuid4().hex[:6]}",
        memberId=mentor_id,
        timestamp=now,
        type="Earning",
        amount=session.creditCost,
        sessionId=session.id,
        offerTitle=session.offerTitle,
        description=f'Earned credits for teaching "{session.offerTitle}" to {session.learnerName}',
    )

    next_sessions = [
        s.model_copy(update={"status": "Completed"}) if s.id == session.id else s
        for s in state.sessions
    ]
    next_ledger = [earning_entry, *state.ledger]
    next_members = reconcile_members(state.members, next_ledger)

    next_state = AppState(
        members=next_members,
        offers=state.offers,
        slots=state.slots,
        sessions=next_sessions,
        ledger=next_ledger,
        nextBookingNumber=state.nextBookingNumber,
    )

    return ActionResponse(
        ok=True,
        message=f"Session {session.id} marked Completed! +{session.creditCost} credits added to your wallet.",
        state=next_state,
    )


def rate_session(
    state: AppState,
    session_id: str,
    learner_id: str,
    rating: int,
) -> ActionResponse:
    if not isinstance(rating, int) or rating < 1 or rating > 5:
        raise EngineError("Rating must be an integer between 1 and 5.")

    session = next((s for s in state.sessions if s.id == session_id), None)
    if not session:
        raise EngineError("Booking session not found.")

    if session.learnerId != learner_id:
        raise EngineError("Only the learner who attended this session can rate it.")

    if session.status != "Completed":
        raise EngineError("You can only rate a session after it is Completed.")

    if session.rated:
        raise EngineError("Rating blocked: you have already rated this session.")

    next_sessions = [
        s.model_copy(update={"rated": True}) if s.id == session.id else s
        for s in state.sessions
    ]
    next_offers = [
        o.model_copy(update={"ratings": [*o.ratings, rating]})
        if o.id == session.offerId
        else o
        for o in state.offers
    ]

    next_state = AppState(
        members=state.members,
        offers=next_offers,
        slots=state.slots,
        sessions=next_sessions,
        ledger=state.ledger,
        nextBookingNumber=state.nextBookingNumber,
    )

    return ActionResponse(
        ok=True,
        message=f'Thank you! You rated "{session.offerTitle}" {rating}/5 stars.',
        state=next_state,
    )


def create_offer(
    state: AppState,
    mentor_id: str,
    req: CreateOfferRequest,
    now_ms: int | None = None,
) -> ActionResponse:
    now = _now_ms(now_ms)
    mentor = next((m for m in state.members if m.id == mentor_id), None)
    if not mentor:
        raise EngineError("Mentor account not found.")

    title = req.title.strip()
    description = req.description.strip()
    category = req.category.strip()

    if len(title) < 3:
        raise EngineError("Offer title must be at least 3 characters long.")
    if len(description) < 10:
        raise EngineError("Offer description must be at least 10 characters long.")
    if len(category) < 2 or len(category) > 32:
        raise EngineError("Category must be between 2 and 32 characters.")
    if req.durationMinutes not in (30, 60):
        raise EngineError("Duration must be 30 or 60 minutes.")
    if not isinstance(req.creditCost, int) or req.creditCost < 1 or req.creditCost > 5:
        raise EngineError("Credit cost must be an integer between 1 and 5.")
    if not req.slotStartTimes:
        raise EngineError("Please add at least one future time slot.")

    unique_starts = sorted(set(req.slotStartTimes))
    if any(t <= now for t in unique_starts):
        raise EngineError("All time slots must be valid future dates and times.")

    offer_id = f"off-{now}-{uuid.uuid4().hex[:4]}"
    new_offer = SkillOffer(
        id=offer_id,
        mentorId=mentor.id,
        mentorName=mentor.name,
        title=title,
        description=description,
        category=category,
        level=req.level,
        durationMinutes=req.durationMinutes,
        creditCost=req.creditCost,
        ratings=[],
    )

    new_slots = [
        TimeSlot(
            id=f"slot-{offer_id}-{idx}",
            offerId=offer_id,
            startTime=start_t,
            endTime=start_t + req.durationMinutes * 60_000,
            isBooked=False,
        )
        for idx, start_t in enumerate(unique_starts, start=1)
    ]

    next_state = AppState(
        members=state.members,
        offers=[new_offer, *state.offers],
        slots=[*state.slots, *new_slots],
        sessions=state.sessions,
        ledger=state.ledger,
        nextBookingNumber=state.nextBookingNumber,
    )

    return ActionResponse(
        ok=True,
        message=f'Offer "{title}" published with {len(new_slots)} time slot(s)!',
        state=next_state,
        offer=new_offer,
    )
