"""
rate_limit.py — in-memory rate limiting for the AI interview service (IS-ON-016).

Every request reaches this service through the Next.js proxy, so all traffic shares
one client IP. Limits are therefore keyed by interview session (session_id /
interview_id from the query string or JSON body), with a per-endpoint global cap
on top so a flood across many fake sessions still cannot run up Groq/YOLO costs.

State lives in process memory, which matches the service's in-memory sessions:
run a single instance with a single worker (see DEPLOY.md).
"""
from __future__ import annotations

import json
import os
import threading
import time
from collections import deque
from typing import Deque, Dict, Optional, Tuple

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse


class SlidingWindowLimiter:
    """Allows at most `limit` hits per `window` seconds for each key."""

    def __init__(self, clock=time.monotonic):
        self._hits: Dict[str, Deque[float]] = {}
        self._lock = threading.Lock()
        self._clock = clock

    def hit(self, key: str, limit: int, window: float) -> Tuple[bool, float]:
        """Record a hit. Returns (allowed, retry_after_seconds)."""
        now = self._clock()
        with self._lock:
            q = self._hits.setdefault(key, deque())
            while q and q[0] <= now - window:
                q.popleft()
            if len(q) >= limit:
                return False, max(0.0, q[0] + window - now)
            q.append(now)
            return True, 0.0

    def prune(self, max_idle: float = 3600) -> None:
        """Drop keys with no hits in `max_idle` seconds (keeps memory bounded)."""
        now = self._clock()
        with self._lock:
            for key in [k for k, q in self._hits.items() if not q or q[-1] < now - max_idle]:
                del self._hits[key]


def _env_int(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name, default))
    except (TypeError, ValueError):
        return default


# path -> (per-session limit per minute, global limit per minute)
# The browser sends one webcam frame every 3s (20/min); answers and transcriptions
# happen once per question (5–15 per interview).
def default_rules() -> Dict[str, Tuple[int, int]]:
    return {
        "/api/interview/pregenerate": (_env_int("RL_PREGENERATE_PER_SESSION", 10), _env_int("RL_PREGENERATE_GLOBAL", 120)),
        "/api/interview/start": (_env_int("RL_START_PER_SESSION", 10), _env_int("RL_START_GLOBAL", 120)),
        "/api/interview/transcribe": (_env_int("RL_TRANSCRIBE_PER_SESSION", 20), _env_int("RL_TRANSCRIBE_GLOBAL", 300)),
        "/api/interview/answer": (_env_int("RL_ANSWER_PER_SESSION", 20), _env_int("RL_ANSWER_GLOBAL", 300)),
        "/api/interview/end": (_env_int("RL_END_PER_SESSION", 10), _env_int("RL_END_GLOBAL", 300)),
        "/api/eye-detection/frame": (_env_int("RL_FRAME_PER_SESSION", 40), _env_int("RL_FRAME_GLOBAL", 1200)),
        "/api/frames/capture": (_env_int("RL_CAPTURE_PER_SESSION", 40), _env_int("RL_CAPTURE_GLOBAL", 1200)),
        "/api/violations/log": (_env_int("RL_VIOLATION_PER_SESSION", 60), _env_int("RL_VIOLATION_GLOBAL", 1200)),
        "/api/violation/log": (_env_int("RL_VIOLATION_PER_SESSION", 60), _env_int("RL_VIOLATION_GLOBAL", 1200)),
    }


async def _session_key(request: Request) -> Optional[str]:
    for name in ("session_id", "interview_id"):
        value = request.query_params.get(name)
        if value:
            return value[:128]
    if "application/json" in request.headers.get("content-type", ""):
        try:
            body = json.loads(await request.body() or b"{}")
        except (ValueError, UnicodeDecodeError):
            return None
        if isinstance(body, dict):
            for name in ("session_id", "interview_id", "sessionId", "interviewId"):
                value = body.get(name)
                if isinstance(value, str) and value:
                    return value[:128]
    return None


class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, limiter: Optional[SlidingWindowLimiter] = None, rules=None, window: float = 60.0):
        super().__init__(app)
        self.limiter = limiter or SlidingWindowLimiter()
        self.rules = rules if rules is not None else default_rules()
        self.window = window
        self._calls = 0

    async def dispatch(self, request: Request, call_next):
        rule = self.rules.get(request.url.path) if request.method == "POST" else None
        if rule is None:
            return await call_next(request)

        per_session, global_limit = rule
        path = request.url.path
        session = await _session_key(request)
        client = request.client.host if request.client else "unknown"
        session_key = f"{path}|s:{session}" if session else f"{path}|ip:{client}"

        for key, limit in ((f"{path}|global", global_limit), (session_key, per_session)):
            allowed, retry_after = self.limiter.hit(key, limit, self.window)
            if not allowed:
                return JSONResponse(
                    {"detail": "Too many requests. Please slow down."},
                    status_code=429,
                    headers={"Retry-After": str(max(1, int(retry_after + 0.999)))},
                )

        self._calls += 1
        if self._calls % 500 == 0:
            self.limiter.prune()
        return await call_next(request)
