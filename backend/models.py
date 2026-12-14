from typing import List, Literal, Optional
from pydantic import BaseModel, Field

SkillCategory = Literal[
    "Programming",
    "Music",
    "Design",
    "Academics",
    "Languages",
    "Productivity",
]
SkillLevel = Literal["Beginner", "Intermediate", "Advanced"]
SessionStatus = Literal["Booked", "Completed", "Cancelled"]
LedgerEntryType = Literal["Initial", "Booking", "Refund", "Earning"]


class Member(BaseModel):
    id: str
    name: str
    roleTag: str
    avatarInitials: str
    balance: int


class TimeSlot(BaseModel):
    id: str
    offerId: str
    startTime: int
    endTime: int
    isBooked: bool = False
    bookedBySessionId: Optional[str] = None


class SkillOffer(BaseModel):
    id: str
    mentorId: str
    mentorName: str
    title: str
    description: str
    category: SkillCategory
    level: SkillLevel
    durationMinutes: Literal[30, 60]
    creditCost: int = Field(ge=1, le=5)
    ratings: List[int] = Field(default_factory=list)


class BookingSession(BaseModel):
    id: str
    offerId: str
    offerTitle: str
    offerCategory: SkillCategory
    slotId: str
    mentorId: str
    mentorName: str
    learnerId: str
    learnerName: str
    startTime: int
    endTime: int
    creditCost: int
    status: SessionStatus
    rated: bool = False
    createdAt: int


class LedgerEntry(BaseModel):
    id: str
    memberId: str
    timestamp: int
    type: LedgerEntryType
    amount: int
    sessionId: Optional[str] = None
    offerTitle: Optional[str] = None
    description: str


class AppState(BaseModel):
    members: List[Member]
    offers: List[SkillOffer]
    slots: List[TimeSlot]
    sessions: List[BookingSession]
    ledger: List[LedgerEntry]
    nextBookingNumber: int


class BookSessionRequest(BaseModel):
    offerId: str
    slotId: str
    learnerId: Optional[str] = None


class RateSessionRequest(BaseModel):
    rating: int = Field(ge=1, le=5)
    learnerId: Optional[str] = None


class CreateOfferRequest(BaseModel):
    title: str
    description: str
    category: SkillCategory
    level: SkillLevel
    durationMinutes: Literal[30, 60]
    creditCost: int
    slotStartTimes: List[int]
    mentorId: Optional[str] = None


class ActionResponse(BaseModel):
    ok: bool
    message: str
    state: AppState
    session: Optional[BookingSession] = None
    offer: Optional[SkillOffer] = None
    refundAmount: Optional[int] = None
    isFullRefund: Optional[bool] = None
