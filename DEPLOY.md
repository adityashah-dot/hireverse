# Deploying HireVerse

The whole product is three pieces. Only the first is needed to launch; add the others when ready.

| Piece | Host | Needed for | Rough cost (check current pricing) |
|---|---|---|---|
| Web app (Next.js) | **Vercel** | Everything | Pro plan (Hobby is for non-commercial use) |
| Database | **Supabase** (already set up) | Everything | Pro plan, so the project never pauses |
| AI interview service (Python) | **Render** | AI voice interviews | 2 GB instance; see `ai-interview-service/DEPLOY.md` |

Redis is **optional**. Without `REDIS_URL`, background jobs (resume parsing, emails, test
generation) run right after each request. Add Redis (e.g. Upstash) plus a worker later if volume grows.

---

## 1. Before you deploy

- [ ] Upgrade the Supabase project to Pro, or move to a Mumbai (`ap-south-1`) project for lower latency in India.
- [ ] Buy a domain (e.g. `hireverse.in`). You need it for email sending and a trustworthy link.
- [ ] Create a **Resend** account, add the domain, and add the DNS records it shows (SPF/DKIM). Wait for "Verified".
- [ ] Generate secrets (run each once, keep them in a password manager):
  ```
  openssl rand -base64 32   # NEXTAUTH_SECRET
  openssl rand -base64 32   # SHORTLIST_SHARE_SECRET
  openssl rand -hex 32      # AI_SERVICE_AUTH_SECRET
  openssl rand -hex 32      # AI_INTERVIEW_WEBHOOK_SECRET
  ```
  No openssl on Windows? Use `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
- [ ] **Never run `prisma db seed` in production.** It creates demo accounts with a public password.

## 2. Vercel

1. Push the repo to GitHub (private).
2. Vercel → **Add New → Project** → import the repo. Framework: Next.js (auto). Build command: default.
3. Add the environment variables below (Production), then **Deploy**.
4. Settings → **Domains** → add your domain and follow the DNS instructions.
5. After the domain works, update `NEXTAUTH_URL` and `APP_URL` to `https://your-domain` and redeploy.

`vercel.json` pins server functions to Tokyo (`hnd1`), next to the current Supabase database.
If you move the database to Mumbai, change it to `bom1`.

### Environment variables

**Required** (the server refuses to start in production without these; see `lib/env-check.ts`):

| Name | Value |
|---|---|
| `DATABASE_URL` | Supabase **pooler** URL, port 6543, ending `?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | Supabase direct URL, port 5432 (used for migrations) |
| `NEXTAUTH_SECRET` | random, 32+ characters |
| `NEXTAUTH_URL` | `https://your-domain` |
| `APP_URL` | `https://your-domain` |
| `GROQ_API_KEY` | from console.groq.com |

**Strongly recommended:**

| Name | Value |
|---|---|
| `RESEND_API_KEY` | from Resend |
| `EMAIL_FROM` | `HireVerse <hello@your-domain>` (must be on the verified domain) |
| `SHORTLIST_SHARE_SECRET` | random; changing it revokes every shared shortlist link |
| `GROQ_MODEL` | `openai/gpt-oss-120b` (change if Groq retires it) |

**Add when ready:**

| Feature | Names |
|---|---|
| Payments | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` |
| WhatsApp | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_ASSESSMENT`, `WHATSAPP_TEMPLATE_LANG` |
| AI interviews | `AI_INTERVIEW_SERVICE_URL` (the Render URL), `AI_SERVICE_AUTH_SECRET`, `AI_INTERVIEW_WEBHOOK_SECRET` |
| Google / GitHub sign-in | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_ID`, `GITHUB_SECRET` |
| Demo video on the landing page | `NEXT_PUBLIC_DEMO_VIDEO_URL` |
| Background worker | `REDIS_URL` (`rediss://…` from Upstash) and run `pnpm worker` somewhere always-on |

Do **not** set `QUEUE_MODE` unless you need to force a mode.

### Webhooks to register after deploy

- Razorpay → Settings → Webhooks → `https://your-domain/api/billing/webhook`, events
  `payment.captured` and `payment.failed`, secret = `RAZORPAY_WEBHOOK_SECRET`.
- AI interview service → set `HIREVERSE_WEBHOOK_URL=https://your-domain/api/ai-interview/complete`
  and `HIREVERSE_WEBHOOK_SECRET` = the same value as `AI_INTERVIEW_WEBHOOK_SECRET`.

## 3. Smoke test after every deploy (10 minutes)

1. `https://your-domain/api/health` shows `{"status":"ok","db":"ok"}`.
2. Sign up as a new agency. You should see 25 credits and the "Get started" checklist.
3. Create a job → publish → open the careers link in a private window.
4. Apply with a real resume and your own email. The candidate appears, is parsed, and credits drop by 1.
5. On the job, **Screen applicants** → upload 2 resumes → send the test to yourself. Check that the email arrives.
6. Take the test in a private window, switching tabs once. Afterwards the integrity score should show it.
7. **Share with client** → open the link signed out. Check that no email or phone number is shown.
8. Check Vercel → Logs for errors.

## 4. Monitoring

- Free uptime monitor (UptimeRobot or Better Stack) on `https://your-domain/api/health` every 5 minutes, with alerts to your phone.
- Vercel → Logs, filtered to "Error", once a day during launch.
- Supabase → Reports for database load.

## 5. If something breaks

- **Emails not arriving**: check Resend → Logs. Usually the domain isn't verified or `EMAIL_FROM` uses another domain.
- **Resumes not parsed**: check Groq. If you see `model_not_found`, set `GROQ_MODEL` to a current model and redeploy.
  Also check the company has credits.
- **Server won't start**: the log lists exactly which environment variables are missing.
- **Roll back**: Vercel → Deployments → previous deployment → "Promote to Production".
