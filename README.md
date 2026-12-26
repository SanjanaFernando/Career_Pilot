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
