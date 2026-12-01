# IS-ON-015: No Dockerfile for Python Service

**Status:** ✅ Fixed
**Severity:** 🟡 Medium — DevOps
**Source:** CODEBASE_AUDIT_2026-05-23.md #20
**Component:** `ai-interview-service/`
**Phase:** Phase 3 — This Sprint
**Fixed:** November 2026

## Issue
`docker-compose.yml` only defines Redis. There's no `Dockerfile` for the Python AI service. The `start.bat` is Windows-only — no `start.sh` or production deployment story. Running the full system requires 4 terminals locally.

## Fix
Create a `Dockerfile` for the Python service with proper dependency installation and YOLO model download. Add it to `docker-compose.yml`.

## Resolution
Added `ai-interview-service/Dockerfile` (CPU-only PyTorch, YOLO weights baked in, non-root, healthcheck, single worker), `.dockerignore`, `start.sh`, an `ai-interview` service in `docker-compose.yml`, and `ai-interview-service/DEPLOY.md`. Image build not yet verified (Docker not installed on the dev machine).
