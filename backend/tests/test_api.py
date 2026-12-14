import time
from fastapi.testclient import TestClient

from backend.database import repo
from backend.main import app
from backend.seed import create_seed_state

client = TestClient(app)


def reset_memory_repo():
    repo._client = None
    repo._memory_state = create_seed_state()
    return repo._memory_state


def test_health_and_state():
    reset_memory_repo()
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    s = client.get("/api/state")
    assert s.status_code == 200
    data = s.json()
    assert len(data["members"]) == 5
    assert len(data["offers"]) >= 12


def test_api_all_core_flows():
    state = reset_memory_repo()
    now = int(time.time() * 1000)

    # 1. Book a 3-credit session with 10 credits -> Balance becomes 7
    slot1 = next(s for s in state.slots if s.offerId == "off-1" and not s.isBooked)
    r1 = client.post(
        "/api/bookings",
        headers={"X-Member-Id": "mem-1"},
        json={"offerId": "off-1", "slotId": slot1.id},
    )
    assert r1.status_code == 200
    body1 = r1.json()
    assert body1["ok"] is True
    aarav = next(m for m in body1["state"]["members"] if m["id"] == "mem-1")
    assert aarav["balance"] == 7
    booking_id = body1["session"]["id"]

    # 3. Book your own offer -> 400
    own_slot = next(s for s in state.slots if s.offerId == "off-4")
    r_own = client.post(
        "/api/bookings",
        headers={"X-Member-Id": "mem-1"},
        json={"offerId": "off-4", "slotId": own_slot.id},
    )
    assert r_own.status_code == 400
    assert "own skill offer" in r_own.json()["detail"].lower()

    # 4. Book a slot already taken -> 400
    r_taken = client.post(
        "/api/bookings",
        headers={"X-Member-Id": "mem-1"},
        json={"offerId": "off-14", "slotId": "slot-off-14-1"},
    )
    assert r_taken.status_code == 400
    assert "slot unavailable" in r_taken.json()["detail"].lower()

    # 7. Cancel 5 hours before start (or >2h) -> Full refund
    five_h_slot = next(
        s for s in body1["state"]["slots"]
        if s["offerId"] == "off-3" and s["startTime"] - now >= 4 * 3600 * 1000
    )
    r_five = client.post(
        "/api/bookings",
        headers={"X-Member-Id": "mem-1"},
        json={"offerId": "off-3", "slotId": five_h_slot["id"]},
    )
    assert r_five.status_code == 200
    bk_five = r_five.json()["session"]["id"]

    r_cancel = client.post(
        f"/api/sessions/{bk_five}/cancel",
        headers={"X-Member-Id": "mem-1"},
    )
    assert r_cancel.status_code == 200
    assert r_cancel.json()["refundAmount"] == 3
    assert r_cancel.json()["isFullRefund"] is True

    # 10. Mentor marks BK-1001 Completed before start -> 400
    r_early = client.post(
        "/api/sessions/BK-1001/complete",
        headers={"X-Member-Id": "mem-2"},
    )
    assert r_early.status_code == 400

    # 11. Mentor marks BK-1002 Completed after start -> Priya balance becomes 14
    r_comp = client.post(
        "/api/sessions/BK-1002/complete",
        headers={"X-Member-Id": "mem-4"},
    )
    assert r_comp.status_code == 200
    priya = next(m for m in r_comp.json()["state"]["members"] if m["id"] == "mem-4")
    assert priya["balance"] == 14

    # 9. Try to cancel a Completed session -> 400
    r_cancel_comp = client.post(
        "/api/sessions/BK-1002/cancel",
        headers={"X-Member-Id": "mem-5"},
    )
    assert r_cancel_comp.status_code == 400

    # 12. Rate completed session once, second rating blocked -> 400
    r_rate1 = client.post(
        "/api/sessions/BK-1002/rate",
        headers={"X-Member-Id": "mem-5"},
        json={"rating": 5},
    )
    assert r_rate1.status_code == 200
    r_rate2 = client.post(
        "/api/sessions/BK-1002/rate",
        headers={"X-Member-Id": "mem-5"},
        json={"rating": 2},
    )
    assert r_rate2.status_code == 400

    # 13. Create an offer with no time slot -> 400
    r_bad_offer = client.post(
        "/api/offers",
        headers={"X-Member-Id": "mem-1"},
        json={
            "title": "Docker Lab",
            "description": "Learn containers and images from scratch.",
            "category": "Programming",
            "level": "Beginner",
            "durationMinutes": 60,
            "creditCost": 3,
            "slotStartTimes": [],
        },
    )
    assert r_bad_offer.status_code == 400

    # Reset demo restores mem-1 to 10 credits and initial seed state
    r_reset = client.post("/api/reset")
    assert r_reset.status_code == 200
    reset_aarav = next(m for m in r_reset.json()["state"]["members"] if m["id"] == "mem-1")
    assert reset_aarav["balance"] == 10
    assert booking_id.startswith("BK-")
