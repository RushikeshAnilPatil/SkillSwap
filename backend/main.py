from typing import Optional

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from backend.database import repo
from backend.engine import (
    EngineError,
    book_session,
    cancel_session,
    complete_session,
    create_offer,
    rate_session,
)
from backend.models import (
    ActionResponse,
    AppState,
    BookSessionRequest,
    CreateOfferRequest,
    RateSessionRequest,
)

app = FastAPI(
    title="SkillSwap API",
    version="1.0.0",
    description="Peer Skill Exchange & Time-Credit Platform Backend",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _resolve_member_id(
    header_member_id: Optional[str],
    body_member_id: Optional[str] = None,
) -> str:
    member_id = (body_member_id or header_member_id or "mem-1").strip()
    if not member_id:
        return "mem-1"
    return member_id


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "storage_mode": repo.storage_mode,
    }


@app.get("/api/state", response_model=AppState)
def get_state():
    return repo.load_state()


@app.post("/api/bookings", response_model=ActionResponse)
def api_book_session(
    payload: BookSessionRequest,
    x_member_id: Optional[str] = Header(default=None, alias="X-Member-Id"),
):
    state = repo.load_state()
    learner_id = _resolve_member_id(x_member_id, payload.learnerId)
    try:
        result = book_session(state, learner_id, payload.offerId, payload.slotId)
    except EngineError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    repo.save_state(result.state)
    return result


@app.post("/api/sessions/{session_id}/cancel", response_model=ActionResponse)
def api_cancel_session(
    session_id: str,
    x_member_id: Optional[str] = Header(default=None, alias="X-Member-Id"),
):
    state = repo.load_state()
    learner_id = _resolve_member_id(x_member_id)
    try:
        result = cancel_session(state, session_id, learner_id)
    except EngineError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    repo.save_state(result.state)
    return result


@app.post("/api/sessions/{session_id}/complete", response_model=ActionResponse)
def api_complete_session(
    session_id: str,
    x_member_id: Optional[str] = Header(default=None, alias="X-Member-Id"),
):
    state = repo.load_state()
    mentor_id = _resolve_member_id(x_member_id)
    try:
        result = complete_session(state, session_id, mentor_id)
    except EngineError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    repo.save_state(result.state)
    return result


@app.post("/api/sessions/{session_id}/rate", response_model=ActionResponse)
def api_rate_session(
    session_id: str,
    payload: RateSessionRequest,
    x_member_id: Optional[str] = Header(default=None, alias="X-Member-Id"),
):
    state = repo.load_state()
    learner_id = _resolve_member_id(x_member_id, payload.learnerId)
    try:
        result = rate_session(state, session_id, learner_id, payload.rating)
    except EngineError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    repo.save_state(result.state)
    return result


@app.post("/api/offers", response_model=ActionResponse)
def api_create_offer(
    payload: CreateOfferRequest,
    x_member_id: Optional[str] = Header(default=None, alias="X-Member-Id"),
):
    state = repo.load_state()
    mentor_id = _resolve_member_id(x_member_id, payload.mentorId)
    try:
        result = create_offer(state, mentor_id, payload)
    except EngineError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    repo.save_state(result.state)
    return result


@app.post("/api/reset", response_model=ActionResponse)
def api_reset_demo():
    fresh = repo.reset_state()
    return ActionResponse(
        ok=True,
        message="Demo data restored to initial state (10 starting credits per member).",
        state=fresh,
    )
