"""Seed demo data (applications + prep questions) for one account through the API Gateway.

Usage:
    python scripts/seed_demo.py
    GATEWAY_URL=http://localhost:8080 python scripts/seed_demo.py      # local stack

Optional env vars: GATEWAY_URL, DEMO_EMAIL, DEMO_PASSWORD (defaults: hosted gateway + README demo account).
The account must already exist. Safe to re-run: it stops if the account already has applications.
Only uses the Python standard library.
"""
import json
import os
import urllib.request
from datetime import date, timedelta

GATEWAY = os.environ.get("GATEWAY_URL", "https://careerpilot-gateway-cyrz.onrender.com").rstrip("/")
EMAIL = os.environ.get("DEMO_EMAIL", "test@example.com")
PASSWORD = os.environ.get("DEMO_PASSWORD", "secret123")


def call(method, path, body=None, token=None):
    req = urllib.request.Request(GATEWAY + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=180) as r:
        raw = r.read()
        return json.loads(raw) if raw else None


def d(days_ago):
    return (date.today() - timedelta(days=days_ago)).isoformat()


token = call("POST", "/api/auth/login", {"email": EMAIL, "password": PASSWORD})["token"]

# Don't seed twice
if call("GET", "/api/applications", token=token):
    raise SystemExit("Account already has applications - not seeding again.")
has_questions = bool(call("GET", "/api/prep/questions", token=token))

call("PUT", "/api/auth/me", {"fullName": "Demo User", "targetRole": "Junior Java Developer", "weeklyGoal": 8}, token)

# (company, role, location, source, salary, contact, status, applied_days_ago, follow_up_days_ago, notes)
apps = [
    ("Northwind Labs", "Associate Software Engineer", "Colombo", "LinkedIn", "LKR 180k", "Priya (HR)",
     "INTERVIEW", 12, -2, "Technical round done. Final interview with the engineering manager on Monday."),
    ("Bluepeak Systems", "Junior Java Developer", "Remote", "Company site", "LKR 160k", None,
     "ONLINE_TEST", 6, 1, "HackerRank test: 2 DSA questions + SQL. Deadline in 3 days."),
    ("Orbital Apps", "Trainee Full-Stack Engineer", "Kandy", "Referral", None, "Nimal (Tech Lead)",
     "APPLIED", 9, 2, "Referred by a university senior. Follow up if no reply."),
    ("Lumen Fintech", "Graduate Software Engineer", "Colombo", "LinkedIn", "LKR 200k", None,
     "APPLIED", 3, None, "Spring Boot + React stack. Mentioned my CareerPilot project in the cover letter."),
    ("Cedar Health Tech", "Software Engineer Intern", "Hybrid - Colombo", "Job fair", None, None,
     "APPLIED", 16, 9, "Met the team at the university job fair."),
    ("Granite Cloud", "Junior Backend Engineer", "Remote", "Indeed", "USD 900", None,
     "OFFER", 30, None, "Offer received! Reply by Friday. Compare with Northwind after final interview."),
    ("Pixelcraft Studio", "Frontend Developer (React)", "Galle", "Company site", None, None,
     "REJECTED", 25, None, "Rejected after the take-home. Feedback: improve test coverage."),
    ("Harbor Logistics", "Associate Engineer", "Colombo", "LinkedIn", None, None,
     "GHOSTED", 40, None, "No response after two follow-ups."),
    ("Summit Analytics", "Data Engineer Trainee", "Remote", "Referral", None, None,
     "WISHLIST", None, None, "Opens applications in January. Brush up on SQL window functions."),
    ("Evergreen Retail Tech", "Graduate Java Engineer", "Colombo", "LinkedIn", None, None,
     "WISHLIST", None, None, "Tailor CV for microservices experience before applying."),
]
for (company, role, loc, source, salary, contact, status, applied, follow, notes) in apps:
    call("POST", "/api/applications", {
        "company": company, "role": role, "location": loc, "source": source, "salary": salary,
        "contactPerson": contact, "status": status,
        "appliedDate": d(applied) if applied is not None else None,
        "followUpDate": d(follow) if follow is not None else None,
        "notes": notes,
    }, token)

added = 0 if has_questions else call("POST", "/api/prep/starter-pack", token=token)["added"]

own = [
    ("SPRING", "How does the API Gateway pass the user id to downstream services in CareerPilot?",
     "The gateway validates the JWT, strips any client-sent X-User-Id header and adds X-User-Id from the "
     "token's 'sub' claim. Services trust that header because they only accept requests carrying the "
     "gateway's internal secret.", 4),
    ("SYSTEM_DESIGN", "Why does each microservice own its own database (or schema)?",
     "Loose coupling: a service can change its schema without breaking others, scale independently and "
     "be deployed on its own. Data is shared through APIs, not tables.", 3),
    ("DATABASE", "What is an index and when can it slow things down?",
     "An index is a sorted lookup structure (usually a B-tree) that speeds up reads on the indexed columns. "
     "It costs extra storage and slows down INSERT/UPDATE/DELETE, because every index must be updated too.", 5),
    ("HR", "Tell me about a project you're proud of.",
     "CareerPilot: a job-search tracker built with Spring Boot microservices and React, deployed on Render, "
     "Vercel and Supabase. Talk about the gateway security and the deployment trade-offs.", 2),
]
for cat, q, a, conf in own:
    call("POST", "/api/prep/questions", {"category": cat, "question": q, "answer": a, "confidence": conf}, token)

# Review a few so the practice stats aren't empty
questions = call("GET", "/api/prep/questions", token=token)
for q, conf in zip(questions[:5], [4, 3, 5, 2, 4]):
    call("POST", f"/api/prep/questions/{q['id']}/review", {"confidence": conf}, token)

stats = call("GET", "/api/applications/stats", token=token)
prep = call("GET", "/api/prep/stats", token=token)
print(f"applications: {stats['total']}  by status: {stats['byStatus']}")
print(f"applied this week: {stats['appliedThisWeek']}  response rate: {stats['responseRate']}%  "
      f"follow-ups due: {len(stats['followUpsDue'])}")
print(f"questions: {prep['total']} (starter pack {added} + own {len(own)})  reviewed today: {prep['reviewedToday']}")
