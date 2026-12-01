import pytest
from fastapi.testclient import TestClient

import config

STRONG = "x" * 32


def _set(monkeypatch, **values):
    for key, value in values.items():
        monkeypatch.setattr(config, key, value)


def test_production_guard_rejects_placeholder_secrets(monkeypatch):
    _set(
        monkeypatch,
        APP_ENV="production",
        AI_SERVICE_AUTH_SECRET="",
        HIREVERSE_WEBHOOK_SECRET="ai-interview-secret",
        GROQ_API_KEY="",
        HIREVERSE_WEBHOOK_URL="http://localhost:3000/api/ai-interview/complete",
    )
    with pytest.raises(RuntimeError) as err:
        config.validate_production_config()
    message = str(err.value)
    for name in ("AI_SERVICE_AUTH_SECRET", "HIREVERSE_WEBHOOK_SECRET", "GROQ_API_KEY", "HIREVERSE_WEBHOOK_URL"):
        assert name in message


def test_production_guard_accepts_real_config(monkeypatch):
    _set(
        monkeypatch,
        APP_ENV="production",
        AI_SERVICE_AUTH_SECRET=STRONG,
        HIREVERSE_WEBHOOK_SECRET=STRONG,
        GROQ_API_KEY="gsk_real",
        HIREVERSE_WEBHOOK_URL="https://app.example.com/api/ai-interview/complete",
    )
    config.validate_production_config()


def test_guard_is_off_outside_production(monkeypatch):
    _set(monkeypatch, APP_ENV="development", AI_SERVICE_AUTH_SECRET="")
    config.validate_production_config()


@pytest.fixture(scope="module")
def client():
    import main

    with TestClient(main.app) as c:
        yield c


def test_health_is_public(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"


def test_protected_endpoint_requires_service_secret(client):
    assert client.get("/api/interview/unknown-session/status").status_code == 401
    wrong = {"Authorization": "Bearer wrong"}
    assert client.get("/api/interview/unknown-session/status", headers=wrong).status_code == 401


def test_valid_secret_reaches_endpoint(client):
    ok = {"Authorization": f"Bearer {config.AI_SERVICE_AUTH_SECRET}"}
    r = client.get("/api/interview/unknown-session/status", headers=ok)
    assert r.status_code == 404  # authenticated; the session simply doesn't exist
