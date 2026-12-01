from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel

from rate_limit import RateLimitMiddleware, SlidingWindowLimiter


class FakeClock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self):
        return self.now


def test_limiter_allows_up_to_limit_then_blocks():
    clock = FakeClock()
    limiter = SlidingWindowLimiter(clock=clock)
    assert [limiter.hit("k", 3, 60)[0] for _ in range(3)] == [True, True, True]
    allowed, retry_after = limiter.hit("k", 3, 60)
    assert allowed is False
    assert 0 < retry_after <= 60


def test_limiter_window_slides():
    clock = FakeClock()
    limiter = SlidingWindowLimiter(clock=clock)
    for _ in range(2):
        limiter.hit("k", 2, 60)
    assert limiter.hit("k", 2, 60)[0] is False
    clock.now += 61
    assert limiter.hit("k", 2, 60)[0] is True


def test_limiter_keys_are_independent_and_prunable():
    clock = FakeClock()
    limiter = SlidingWindowLimiter(clock=clock)
    assert limiter.hit("a", 1, 60)[0] is True
    assert limiter.hit("b", 1, 60)[0] is True
    assert limiter.hit("a", 1, 60)[0] is False
    clock.now += 10_000
    limiter.prune(max_idle=3600)
    assert limiter._hits == {}


class Body(BaseModel):
    session_id: str
    payload: str = ""


def make_app(per_session=2, global_limit=100):
    app = FastAPI()

    @app.post("/api/interview/answer")
    async def answer(body: Body):
        # The endpoint must still receive the JSON body after the middleware read it.
        return {"session": body.session_id, "payload": body.payload}

    @app.post("/api/interview/transcribe")
    async def transcribe(session_id: str):
        return {"session": session_id}

    @app.get("/health")
    async def health():
        return {"ok": True}

    app.add_middleware(
        RateLimitMiddleware,
        rules={
            "/api/interview/answer": (per_session, global_limit),
            "/api/interview/transcribe": (per_session, global_limit),
        },
    )
    return app


def test_middleware_limits_per_session_and_passes_body_through():
    client = TestClient(make_app(per_session=2))
    for _ in range(2):
        r = client.post("/api/interview/answer", json={"session_id": "s1", "payload": "hello"})
        assert r.status_code == 200
        assert r.json() == {"session": "s1", "payload": "hello"}
    blocked = client.post("/api/interview/answer", json={"session_id": "s1"})
    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) >= 1
    # A different interview session is not affected.
    assert client.post("/api/interview/answer", json={"session_id": "s2"}).status_code == 200


def test_middleware_reads_session_from_query_string():
    client = TestClient(make_app(per_session=1))
    assert client.post("/api/interview/transcribe?session_id=q1").status_code == 200
    assert client.post("/api/interview/transcribe?session_id=q1").status_code == 429
    assert client.post("/api/interview/transcribe?session_id=q2").status_code == 200


def test_middleware_global_cap_applies_across_sessions():
    client = TestClient(make_app(per_session=100, global_limit=3))
    codes = [client.post("/api/interview/answer", json={"session_id": f"s{i}"}).status_code for i in range(4)]
    assert codes == [200, 200, 200, 429]


def test_unlisted_routes_are_not_limited():
    client = TestClient(make_app(per_session=1, global_limit=1))
    assert all(client.get("/health").status_code == 200 for _ in range(5))
