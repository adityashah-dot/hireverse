# Deploying the AI Interview Service

The Python service runs the voice interview: Groq Whisper speech-to-text, LLM answer scoring,
adaptive questions, and webcam monitoring with YOLOv8-pose. The Next.js app talks to it in two ways:

```
Browser ──► Next.js  /api/ai-interview/*  ──(Authorization: Bearer AI_SERVICE_AUTH_SECRET)──► this service
this service ──► Next.js /api/ai-interview/complete  (x-webhook-secret: HIREVERSE_WEBHOOK_SECRET)
```

## Constraints that decide the hosting

- **Exactly one instance, one worker.** Interview sessions and rate-limit counters are kept in
  process memory. Two instances would lose sessions mid-interview. Don't enable autoscaling.
- **CPU is enough.** YOLOv8n-pose on a 320×240 frame every 3 s per candidate runs fine on CPU.
- **About 1.5 GB RAM** after loading PyTorch + YOLO. A 512 MB plan will crash; use 2 GB.
- **Local files are only logs.** Final results go to Next.js via the webhook. `results/` and
  `eye_logs/` on an ephemeral disk are fine.

## Recommended host: Render (Docker web service)

Render builds straight from this Dockerfile, does health checks, has a Singapore region close to
Indian users, and runs one fixed instance by default. Pick a plan with **2 GB RAM**
(Render "Standard", roughly US$25/month at the time of writing; check current pricing).
Railway or Fly.io (a 2 GB shared-CPU machine) work the same way and can be cheaper at low usage.

### Steps (Render)

1. Push the repo to GitHub.
2. Render → **New → Web Service** → pick the repo.
   - **Language:** Docker
   - **Root directory:** `ai-interview-service`
   - **Region:** Singapore
   - **Instance type:** 2 GB RAM; **instances: 1** (no autoscaling)
   - **Health check path:** `/health`
3. Add environment variables. Generate each secret with `openssl rand -hex 32`:

   | Variable | Value |
   |---|---|
   | `GROQ_API_KEY` | your Groq key |
   | `AI_SERVICE_AUTH_SECRET` | random 32+ chars, **same value** in the Next.js app |
   | `HIREVERSE_WEBHOOK_SECRET` | random 32+ chars, **same value** as `AI_INTERVIEW_WEBHOOK_SECRET` in the Next.js app |
   | `HIREVERSE_WEBHOOK_URL` | `https://<your-hireverse-domain>/api/ai-interview/complete` |
   | `ALLOWED_ORIGINS` | `https://<your-hireverse-domain>` |

   `APP_ENV=production` is already set in the image. With it set, the service **refuses to start**
   if any secret above is missing, is a placeholder, or the webhook URL points at localhost.
4. Deploy. The first build takes several minutes (PyTorch CPU + YOLO weights are baked in).
5. Check `https://<service>.onrender.com/health` returns `{"status":"healthy",...}`.

### Point the Next.js app at it

In the Next.js app's environment (e.g. Vercel → Project → Settings → Environment Variables):

```
AI_INTERVIEW_SERVICE_URL=https://<service>.onrender.com
AI_SERVICE_AUTH_SECRET=<same as the service>
AI_INTERVIEW_WEBHOOK_SECRET=<same as the service's HIREVERSE_WEBHOOK_SECRET>
```

Redeploy the Next.js app, then schedule an AI interview for a test candidate and complete it.
The candidate's stage should update and the admin should get the "completed" email.

## Run the image locally (needs Docker)

```bash
docker build -t hireverse-ai-interview ./ai-interview-service
docker run -p 8000:8000 --env-file ai-interview-service/.env -e APP_ENV=development hireverse-ai-interview
```

Or with the repo's compose file: `docker compose up ai-interview` (Redis is defined there too).

## Rate limits

The expensive endpoints (transcribe, answer, eye-detection frames, start) are rate-limited per
interview session plus a global cap per endpoint, and return `429` with `Retry-After` when exceeded.
Defaults cover a normal interview with plenty of headroom (a frame every 3 s is 20/min against a
limit of 40/min). Tune them with the `RL_*` variables in `.env.example`.

## Tests

```bash
cd ai-interview-service
python -m venv venv && venv/bin/pip install -r requirements-dev.txt   # Windows: venv\Scripts\pip
venv/bin/python -m pytest -q
```

The tests need no API keys or GPU. YOLO is loaded only when a frame is analysed, so the tests skip it.
