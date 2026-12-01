# IS-ON-016: No Rate Limiting on Python Service Endpoints

**Status:** ✅ Fixed
**Severity:** 🟡 Medium — Security
**Source:** CODEBASE_AUDIT_2026-05-23.md #21
**Component:** `ai-interview-service/main.py`
**Phase:** Phase 3 — This Sprint
**Fixed:** November 2026

## Issue
No protection against flooding expensive endpoints:
- `/eye-detection/frame` — runs YOLO inference on every frame
- `/transcribe` — calls Groq's paid Whisper API
- `/answer` — calls Groq's paid LLM API

A single client could generate unlimited costs.

## Fix
Add rate limiting middleware (e.g., `slowapi` with FastAPI). Limit per session and per IP.

## Resolution
Added `ai-interview-service/rate_limit.py`: in-memory sliding-window limits keyed per interview session (all traffic comes via the Next.js proxy, so per-IP would throttle everyone together) plus a global cap per endpoint. Returns 429 with Retry-After. Tunable with `RL_*` env vars.
