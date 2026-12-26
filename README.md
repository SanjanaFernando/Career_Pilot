# CareerPilot 🧭

A job-search companion for fresh graduates. Track every application, never miss a follow-up, and practise interview questions every day.

**Stack:** React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · Motion (spring animations) · Java 21 · Spring Boot 4 · Spring Cloud Gateway · Eureka · Spring Security (JWT) · Spring Data JPA · PostgreSQL / H2 · Docker Compose

## Features
- **Kanban board** for applications (Wishlist → Applied → Online Test → Interview → Offer / Rejected / Ghosted), with drag & drop
- **Automatic follow-up reminders** 7 days after you apply, plus a "due" list on the dashboard
- **Dashboard**: weekly goal progress, response rate, pipeline chart
- **Interview prep bank** by category (DSA, Java, Spring, DB, HR…) with your own answers
- **Daily practice flashcards**: shows your least-confident, least-recently-reviewed questions first
- One-click **starter pack** of common fresher interview questions

## Architecture
```
React (Vite/nginx) ──/api──► API Gateway :8080 ──lb://──► auth-service :8081        (users, JWT)
                             (JWT check,                  application-service :8082 (job tracker)
                              X-User-Id header)           prep-service :8083        (questions, practice)
                                    ▲                             │
                                    └──── Eureka :8761 ◄──────────┘  (service discovery)
```
Each service owns its own database. Authentication is centralized at the gateway.

## Run
**Docker (everything + PostgreSQL):**
```bash
docker compose up --build     # → http://localhost:3000
```
**Local dev (H2, no DB install):** start `backend/discovery-server` first, then the other services, with `./mvnw spring-boot:run`. Then:
```bash
cd frontend && npm install && npm run dev    # → http://localhost:5173
```

The full step-by-step build guide is in [steps.md](steps.md).

## Demo account
Use this shared account to try the hosted app. It's public, so don't store anything private in it.

| Email | Password |
|---|---|
| `test@example.com` | `secret123` |

To restore the sample applications and interview questions after the account has been emptied, run `python scripts/seed_demo.py` (see [scripts/seed_demo.py](scripts/seed_demo.py) for options).

**API:** https://careerpilot-gateway-cyrz.onrender.com. It runs on Render's free plan, so the first request after a quiet period can take a minute while the services wake up.

## Deploy (Supabase + Render + Vercel)
1. **Supabase:** create a project, run [docker/supabase-init.sql](docker/supabase-init.sql) in the SQL Editor, and copy the **Session pooler** connection details.
2. **Render:** New → Blueprint → this repo ([render.yaml](render.yaml)). Fill in the env vars listed in each `backend/*/.env.example`. Deploy the services first, then put their URLs into the gateway's `*_SERVICE_URL` variables.
3. **Vercel:** import the repo with **Root Directory = `frontend`** and set `VITE_API_URL` to the gateway URL ([frontend/.env.example](frontend/.env.example)). Then add the Vercel URL to the gateway's `CORS_ALLOWED_ORIGINS`.

On Render the gateway calls each service by URL and Eureka is turned off (`EUREKA_ENABLED=false`), because sleeping free-tier services would be dropped from the registry. Docker and local dev still use Eureka.
