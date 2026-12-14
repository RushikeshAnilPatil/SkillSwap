import os
from datetime import datetime, timezone
from typing import Optional

from dotenv import load_dotenv

from backend.engine import reconcile_members
from backend.models import (
    AppState,
    BookingSession,
    LedgerEntry,
    Member,
    SkillOffer,
    TimeSlot,
)
from backend.seed import create_seed_state

load_dotenv()


def _ms_to_iso(ms: int) -> str:
    return datetime.fromtimestamp(ms / 1000.0, tz=timezone.utc).isoformat()


def _iso_to_ms(iso_str: str) -> int:
    dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
    return int(dt.timestamp() * 1000)


class StateRepository:
    def __init__(self) -> None:
        self._url = os.getenv("SUPABASE_URL", "").strip()
        self._key = (
            os.getenv("SUPABASE_SERVICE_ROLE_KEY")
            or os.getenv("SUPABASE_KEY")
            or os.getenv("SUPABASE_ANON_KEY")
            or ""
        ).strip()
        self._client = None
        self._memory_state: Optional[AppState] = None

        if self._url and self._key:
            try:
                from supabase import create_client

                self._client = create_client(self._url, self._key)
            except Exception:
                self._client = None

    @property
    def storage_mode(self) -> str:
        return "supabase" if self._client is not None else "memory"

    def load_state(self) -> AppState:
        if self._client is None:
            if self._memory_state is None:
                self._memory_state = create_seed_state()
            return self._memory_state

        members_res = self._client.table("members").select("*").execute()
        if not members_res.data:
            seed = create_seed_state()
            self._write_full_seed(seed)
            return seed

        offers_res = (
            self._client.table("skill_offers")
            .select("*")
            .order("created_at", desc=True)
            .execute()
        )
        slots_res = self._client.table("time_slots").select("*").execute()
        sessions_res = (
            self._client.table("booking_sessions")
            .select("*")
            .order("created_at", desc=True)
            .execute()
        )
        ledger_res = (
            self._client.table("ledger_entries")
            .select("*")
            .order("timestamp", desc=True)
            .execute()
        )

        members = [
            Member(
                id=r["id"],
                name=r["name"],
                roleTag=r["role_tag"],
                avatarInitials=r["avatar_initials"],
                balance=r["balance"],
            )
            for r in members_res.data
        ]

        offers = [
            SkillOffer(
                id=r["id"],
                mentorId=r["mentor_id"],
                mentorName=r["mentor_name"],
                title=r["title"],
                description=r.get("description", ""),
                category=r["category"],
                level=r["level"],
                durationMinutes=r["duration_minutes"],
                creditCost=r["credit_cost"],
                ratings=r.get("ratings") or [],
            )
            for r in offers_res.data
        ]

        slots = [
            TimeSlot(
                id=r["id"],
                offerId=r["offer_id"],
                startTime=_iso_to_ms(r["start_time"]),
                endTime=_iso_to_ms(r["end_time"]),
                isBooked=r["is_booked"],
                bookedBySessionId=r.get("booked_by_session_id"),
            )
            for r in slots_res.data
        ]

        sessions = [
            BookingSession(
                id=r["id"],
                offerId=r["offer_id"],
                offerTitle=r["offer_title"],
                offerCategory=r["offer_category"],
                slotId=r["slot_id"],
                mentorId=r["mentor_id"],
                mentorName=r["mentor_name"],
                learnerId=r["learner_id"],
                learnerName=r["learner_name"],
                startTime=_iso_to_ms(r["start_time"]),
                endTime=_iso_to_ms(r["end_time"]),
                creditCost=r["credit_cost"],
                status=r["status"],
                rated=r["rated"],
                createdAt=_iso_to_ms(r["created_at"]),
            )
            for r in sessions_res.data
        ]

        ledger = [
            LedgerEntry(
                id=r["id"],
                memberId=r["member_id"],
                timestamp=_iso_to_ms(r["timestamp"]),
                type=r["type"],
                amount=r["amount"],
                sessionId=r.get("session_id"),
                offerTitle=r.get("offer_title"),
                description=r["description"],
            )
            for r in ledger_res.data
        ]

        max_num = 1000
        for s in sessions:
            if s.id.startswith("BK-"):
                try:
                    num = int(s.id.split("-", 1)[1])
                    if num > max_num:
                        max_num = num
                except ValueError:
                    pass

        reconciled = reconcile_members(members, ledger)
        return AppState(
            members=reconciled,
            offers=offers,
            slots=slots,
            sessions=sessions,
            ledger=ledger,
            nextBookingNumber=max_num + 1,
        )

    def save_state(self, state: AppState) -> None:
        if self._client is None:
            self._memory_state = state
            return

        self._client.table("members").upsert(
            [
                {
                    "id": m.id,
                    "name": m.name,
                    "role_tag": m.roleTag,
                    "avatar_initials": m.avatarInitials,
                    "balance": m.balance,
                }
                for m in state.members
            ]
        ).execute()

        self._client.table("skill_offers").upsert(
            [
                {
                    "id": o.id,
                    "mentor_id": o.mentorId,
                    "mentor_name": o.mentorName,
                    "title": o.title,
                    "description": o.description,
                    "category": o.category,
                    "level": o.level,
                    "duration_minutes": o.durationMinutes,
                    "credit_cost": o.creditCost,
                    "ratings": o.ratings,
                }
                for o in state.offers
            ]
        ).execute()

        self._client.table("time_slots").upsert(
            [
                {
                    "id": s.id,
                    "offer_id": s.offerId,
                    "start_time": _ms_to_iso(s.startTime),
                    "end_time": _ms_to_iso(s.endTime),
                    "is_booked": s.isBooked,
                    "booked_by_session_id": s.bookedBySessionId,
                }
                for s in state.slots
            ]
        ).execute()

        if state.sessions:
            self._client.table("booking_sessions").upsert(
                [
                    {
                        "id": s.id,
                        "offer_id": s.offerId,
                        "offer_title": s.offerTitle,
                        "offer_category": s.offerCategory,
                        "slot_id": s.slotId,
                        "mentor_id": s.mentorId,
                        "mentor_name": s.mentorName,
                        "learner_id": s.learnerId,
                        "learner_name": s.learnerName,
                        "start_time": _ms_to_iso(s.startTime),
                        "end_time": _ms_to_iso(s.endTime),
                        "credit_cost": s.creditCost,
                        "status": s.status,
                        "rated": s.rated,
                        "created_at": _ms_to_iso(s.createdAt),
                    }
                    for s in state.sessions
                ]
            ).execute()

        if state.ledger:
            self._client.table("ledger_entries").upsert(
                [
                    {
                        "id": e.id,
                        "member_id": e.memberId,
                        "timestamp": _ms_to_iso(e.timestamp),
                        "type": e.type,
                        "amount": e.amount,
                        "session_id": e.sessionId,
                        "offer_title": e.offerTitle,
                        "description": e.description,
                    }
                    for e in state.ledger
                ]
            ).execute()

    def reset_state(self) -> AppState:
        seed = create_seed_state()
        if self._client is None:
            self._memory_state = seed
            return seed

        # Delete in reverse FK dependency order
        for table in (
            "ledger_entries",
            "booking_sessions",
            "time_slots",
            "skill_offers",
            "members",
        ):
            self._client.table(table).delete().neq("id", "").execute()

        self._write_full_seed(seed)
        return seed

    def _write_full_seed(self, seed: AppState) -> None:
        self.save_state(seed)


repo = StateRepository()
