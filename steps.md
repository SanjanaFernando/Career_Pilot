# CareerPilot – Build Steps (from scratch)

> A **job-search companion** for fresh graduates.
> **Frontend:** React (Vite + TypeScript + Tailwind) · **Backend:** Java 21 + Spring Boot 4 microservices
> (Eureka, Spring Cloud Gateway, JWT auth, JPA) · **DB:** H2 locally / PostgreSQL in Docker.

This file records every step in order, so you can rebuild the project yourself.

---

## 0. What we are building

| Feature | Why it helps you daily |
|---|---|
| **Job Application Tracker** (board by status) | Know where every application stands: Wishlist → Applied → Online Test → Interview → Offer / Rejected / Ghosted |
| **Follow-up reminders** | A follow-up date is set automatically 7 days after you apply. The dashboard shows what is due |
| **Dashboard** | Applications this week vs. your weekly goal, response rate, pipeline chart |
| **Interview Prep bank** | Save questions with your own answers (DSA, Java, Spring, DB, HR…) |
| **Daily practice (flashcards)** | Each day, review the 5 questions you know least well, then rate your confidence from 1 to 5 |
| **Starter pack** | Adds 15 common fresher interview questions in one click |

### Architecture

```
 Browser (React :5173)
        │  /api/**
        ▼
 ┌──────────────────┐      registers / discovers      ┌────────────────────┐
 │  API Gateway     │◄───────────────────────────────►│ Discovery Server   │
 │  :8080           │                                 │ (Eureka) :8761     │
 │  - validates JWT │                                 └────────────────────┘
 │  - adds X-User-Id│                                         ▲
 └──┬───────┬───────┘                                         │ register
    │       │        │                                        │
    ▼       ▼        ▼                                        │
 auth-   application- prep-   ────────────────────────────────┘
 service service     service
 :8081   :8082       :8083
 (users, (job apps,  (questions,
  JWT)    stats)      practice)
   │        │           │
  authdb  appsdb      prepdb      (each service owns its own database)
```

Key microservice ideas used:
- **Service discovery (Eureka):** services find each other by name (`lb://prep-service`), not by hard-coded hosts.
- **API Gateway:** a single entry point that handles routing and security in one place.
- **Database per service:** no service reads another service's tables.
- **Stateless JWT auth:** `auth-service` signs a token, the gateway verifies it, and downstream services trust the `X-User-Id` header the gateway adds.

---

## 1. Install the tools (Windows)

Open **PowerShell** and install with `winget` (built into Windows 10/11):

```powershell
# Java 21 (JDK) – needed to build/run Spring Boot
winget install EclipseAdoptium.Temurin.21.JDK

# Node.js LTS (includes npm) – needed for React
winget install OpenJS.NodeJS.LTS

# Git – version control (push to GitHub for your portfolio)
winget install Git.Git

# Docker Desktop – optional, to run everything + PostgreSQL with one command
winget install Docker.DockerDesktop

# VS Code (if not installed)
winget install Microsoft.VisualStudioCode
```

Close and reopen the terminal, then verify:

```powershell
java -version     # should print 21.x
node -v           # v20+ (this project used v22)
npm -v
git --version
docker --version
```

**Maven:** you do **not** need to install it. Every Spring project includes the **Maven Wrapper**
(`mvnw` / `mvnw.cmd`), which downloads the correct Maven version the first time you run it.

**Recommended VS Code extensions:** *Extension Pack for Java*, *Spring Boot Extension Pack*,
*ES7+ React snippets*, *Tailwind CSS IntelliSense*, *Docker*.

---

## 2. Create the backend projects with Spring Initializr

Each microservice is an **independent Spring Boot project**. You can create them in the browser at
<https://start.spring.io>, or from the terminal with `curl`, as shown here.

Choose **Maven**, **Java 21**, **Spring Boot 4.2.1** (Initializr picks the matching Spring Cloud version, `2026.0.1`).

| Project | Package | Dependencies |
|---|---|---|
| `discovery-server` | `com.careerpilot.discovery` | Eureka Server, Actuator |
| `api-gateway` | `com.careerpilot.gateway` | Reactive Gateway, Eureka Client, OAuth2 Resource Server, Actuator |
| `auth-service` | `com.careerpilot.auth` | Web, Data JPA, H2, PostgreSQL, Validation, Security, OAuth2 Resource Server, Eureka Client, Actuator, Lombok |
| `application-service` | `com.careerpilot.applications` | Web, Data JPA, H2, PostgreSQL, Validation, Eureka Client, Actuator, Lombok |
| `prep-service` | `com.careerpilot.prep` | Web, Data JPA, H2, PostgreSQL, Validation, Eureka Client, Actuator, Lombok |

Terminal version (run in **Git Bash** inside the project folder):

```bash
mkdir backend && cd backend

gen() {
  curl -s https://start.spring.io/starter.zip \
    -d type=maven-project -d language=java -d bootVersion=4.2.1 -d javaVersion=21 \
    -d groupId=com.careerpilot -d artifactId=$1 -d name=$1 -d packageName=$2 \
    -d dependencies=$3 -o $1.zip && mkdir -p $1 && unzip -q -o $1.zip -d $1 && rm $1.zip
}

gen discovery-server    com.careerpilot.discovery    cloud-eureka-server,actuator
gen api-gateway         com.careerpilot.gateway      cloud-gateway-reactive,cloud-eureka,oauth2-resource-server,actuator
gen auth-service        com.careerpilot.auth         web,data-jpa,h2,postgresql,validation,security,oauth2-resource-server,cloud-eureka,actuator,lombok
gen application-service com.careerpilot.applications web,data-jpa,h2,postgresql,validation,cloud-eureka,actuator,lombok
gen prep-service        com.careerpilot.prep         web,data-jpa,h2,postgresql,validation,cloud-eureka,actuator,lombok
```

> Why `oauth2-resource-server` in **auth-service**? It brings in the Nimbus JOSE library, which we use to
> **sign** JWTs. In the **gateway** we use the same starter to **verify** them.

Clean-up after generating: delete each `HELP.md`, and rename `application.properties` to **`application.yml`**
(YAML is easier to read for nested config).

Port plan:

| Service | Port |
|---|---|
| discovery-server | 8761 |
| api-gateway | 8080 |
| auth-service | 8081 |
| application-service | 8082 |
| prep-service | 8083 |
| React (Vite dev server) | 5173 |

---

## 3. Discovery Server (Eureka)

Files: [backend/discovery-server](backend/discovery-server)

1. Add `@EnableEurekaServer` to `DiscoveryServerApplication`.
2. Create `application.yml`. The registry must **not register with itself**:
   ```yaml
   server.port: 8761
   eureka.client.register-with-eureka: false
   eureka.client.fetch-registry: false
   ```
3. Every **other** service gets this block, so it registers on startup:
   ```yaml
   eureka:
     client:
       service-url:
         defaultZone: ${EUREKA_URL:http://localhost:8761/eureka}
     instance:
       prefer-ip-address: true
   ```
   `${EUREKA_URL:default}` means "use the env var if set, otherwise the default". Docker uses this later.

Run it: `cd backend/discovery-server` → `.\mvnw spring-boot:run` → open <http://localhost:8761>.

---

## 4. auth-service (register / login / JWT)

Files: [backend/auth-service/src/main/java/com/careerpilot/auth](backend/auth-service/src/main/java/com/careerpilot/auth)

| Layer | File | What it does |
|---|---|---|
| Entity | `user/User.java` | `@Entity` table `users` (name, email, BCrypt hash, targetRole, weeklyGoal) |
| Repository | `user/UserRepository.java` | `JpaRepository` + derived query `findByEmailIgnoreCase` |
| Security | `security/SecurityConfig.java` | Stateless, CSRF off, `BCryptPasswordEncoder` bean |
| JWT | `security/JwtService.java` | Signs an **HS256** token with `NimbusJwtEncoder`; `sub` = user id |
| DTOs | `web/AuthDtos.java` | Java **records** + Bean Validation (`@NotBlank`, `@Email`, `@Size`) |
| Service | `web/AuthService.java` | Business logic; throws `ResponseStatusException` (409 / 401 / 404) |
| Controller | `web/AuthController.java` | `POST /register`, `POST /login`, `GET /me`, `PUT /me` |

Concepts to learn here:
- **Never store plain passwords**: `passwordEncoder.encode(...)` and `passwordEncoder.matches(...)`.
- **DTO vs Entity**: the API never exposes the entity (that would leak `passwordHash`).
- `@Valid` on `@RequestBody` → Spring returns **400** automatically when validation fails.
- Error messages ("Invalid email or password") reach the UI through a `@RestControllerAdvice` (see step 8.1).

Database config (H2 file DB, no installation needed; Docker swaps in PostgreSQL through env vars):
```yaml
spring:
  datasource:
    url: ${DB_URL:jdbc:h2:file:./data/authdb}
  jpa:
    hibernate:
      ddl-auto: update   # creates/updates tables from @Entity classes
```

The JWT secret (`app.jwt.secret`) must be **at least 32 characters** and **identical** in auth-service and api-gateway.

---

## 5. API Gateway (routing + JWT verification)

Files: [backend/api-gateway](backend/api-gateway)

1. **Routes** in `application.yml` (Spring Cloud Gateway 5 uses the `spring.cloud.gateway.server.webflux` prefix):
   ```yaml
   routes:
     - id: application-service
       uri: lb://application-service      # lb:// = look up in Eureka + load-balance
       predicates:
         - Path=/api/applications/**
   ```
2. **`SecurityConfig`**: the gateway is **reactive** (WebFlux), so it uses `ServerHttpSecurity`.
   - Public: `/api/auth/register`, `/api/auth/login`
   - Everything else: `.oauth2ResourceServer(jwt)` verifies the token with `NimbusReactiveJwtDecoder.withSecretKey(...)`
3. **`UserIdHeaderFilter`** (a `GlobalFilter`):
   - **removes** any `X-User-Id` the client sent (prevents impersonation)
   - **adds** `X-User-Id = jwt.sub` for authenticated requests

   Downstream services then just use `@RequestHeader("X-User-Id") Long userId`. They contain no security code.

> Interview talking point: *"Authentication is centralized at the gateway. Services are only reachable through
> the gateway in Docker, and they scope every query by userId, so users can't see each other's data."*

---

## 6. application-service (job tracker)

Files: [backend/application-service/src/main/java/com/careerpilot/applications](backend/application-service/src/main/java/com/careerpilot/applications)

- `ApplicationStatus` enum: `WISHLIST, APPLIED, ONLINE_TEST, INTERVIEW, OFFER, REJECTED, GHOSTED`
- `JobApplication` entity, with `@PrePersist` / `@PreUpdate` setting timestamps automatically
- Repository: `findByUserIdOrderByUpdatedAtDesc`, `findByIdAndUserId` (the **ownership check**)
- **Automations** in `ApplicationService.applyStatusRules`:
  - status leaves WISHLIST → `appliedDate = today`, if empty
  - status APPLIED → `followUpDate = appliedDate + 7 days`, if empty
  - OFFER / REJECTED / GHOSTED → follow-up cleared
- `GET /api/applications/stats` → total, count per status, applied this week, response rate, follow-ups due (≤ 2 days)

| Method | Endpoint |
|---|---|
| GET | `/api/applications?status=APPLIED&q=infosys` |
| POST | `/api/applications` |
| PUT | `/api/applications/{id}` |
| PATCH | `/api/applications/{id}/status` |
| DELETE | `/api/applications/{id}` |
| GET | `/api/applications/stats` |

---

## 7. prep-service (interview prep + daily practice)

Files: [backend/prep-service/src/main/java/com/careerpilot/prep](backend/prep-service/src/main/java/com/careerpilot/prep)

- `Question` entity: category, question, your answer, `confidence` 1–5, `timesReviewed`, `lastReviewedAt`
- **Daily practice** (`GET /api/prep/daily?count=5`), a simple spaced-repetition rule:
  sort by **lowest confidence**, then **oldest review** (never-reviewed questions come first)
- `POST /api/prep/questions/{id}/review` `{ "confidence": 4 }` → updates confidence and review count
- `POST /api/prep/starter-pack` → adds 15 common fresher questions (skips ones you already have)
- `GET /api/prep/stats?tz=Asia/Kolkata` → total, mastered (≥4), reviewed today, by category

---

## 8. Tests

- Generated `contextLoads` tests start the whole Spring context. We disable Eureka and use an in-memory DB:
  `@SpringBootTest(properties = {"eureka.client.enabled=false", "spring.datasource.url=jdbc:h2:mem:testdb"})`
  (Exception: the **discovery-server** test must stay plain `@SpringBootTest`, because Eureka *server* needs the client beans.)
- `ApplicationServiceTest`: a **plain unit test** with a Mockito-mocked repository. It checks the follow-up rule and the stats maths.

### 8.1 Consistent error responses

Each business service has `web/ApiExceptionHandler.java` (`@RestControllerAdvice`), so every error looks like this:
```json
{ "status": 409, "message": "An account with this email already exists", "timestamp": "..." }
```
- `ResponseStatusException` → its status and reason
- `MethodArgumentNotValidException` (`@Valid` failed) → 400 + `"email: must be a well-formed email address"`

The React app shows `message` directly to the user.

Run them in each service folder:
```powershell
.\mvnw test
```

---

## 9. Run the backend locally

Open **5 terminals**. Start Eureka **first**, then the rest in any order:

```powershell
cd backend\discovery-server   ; .\mvnw spring-boot:run
cd backend\auth-service       ; .\mvnw spring-boot:run
cd backend\application-service; .\mvnw spring-boot:run
cd backend\prep-service       ; .\mvnw spring-boot:run
cd backend\api-gateway        ; .\mvnw spring-boot:run
```

Wait until <http://localhost:8761> lists 4 instances (≈30–60 s). Then smoke-test through the gateway (Git Bash):

```bash
G=http://localhost:8080
curl -s -o /dev/null -w "%{http_code}\n" $G/api/applications          # 401 – no token

curl -s -X POST $G/api/auth/register -H "Content-Type: application/json" \
  -d '{"fullName":"Test Grad","email":"test@example.com","password":"secret123"}'

TOKEN=...   # copy "token" from the response
curl -s -X POST $G/api/applications -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"company":"Infosys","role":"Systems Engineer","status":"APPLIED"}'
# → "appliedDate": today, "followUpDate": today + 7  ✅

curl -s -X POST $G/api/prep/starter-pack -H "Authorization: Bearer $TOKEN"   # {"added":15}
```

> Verified results while building: 401 without a token ✔ · register/login ✔ · spoofed `X-User-Id` ignored ✔ ·
> auto follow-up date ✔ · starter pack ✔ · 400 on invalid body ✔

---

## 10. Create the React frontend

```powershell
cd "c:\Top Projects\SpringBoot"
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install

# Routing + HTTP client
npm install react-router-dom axios

# Tailwind CSS v4 (Vite plugin – no tailwind.config.js needed)
npm install -D tailwindcss @tailwindcss/vite
```

Versions used: React 19, Vite 8, TypeScript 7, React Router 7, Axios 1, Tailwind 4.

### 10.1 Configure Vite ([frontend/vite.config.ts](frontend/vite.config.ts))

```ts
plugins: [react(), tailwindcss()],
server: { proxy: { '/api': 'http://localhost:8080' } }
```
The **proxy** forwards `/api/...` from :5173 to the gateway, so the browser sees a single origin and **you don't need CORS config**.
(In Docker, nginx does the same job.)

### 10.2 Tailwind ([frontend/src/index.css](frontend/src/index.css))

```css
@import "tailwindcss";

@utility btn-primary {
  @apply btn bg-indigo-600 text-white hover:bg-indigo-700;
}
```
⚠️ In **Tailwind v4**, reusable classes that other classes `@apply` must be declared with **`@utility`**, not `@layer components`
(otherwise: *"Cannot apply unknown utility class `btn`"*).

### 10.3 Folder structure

```
frontend/src
├── api/
│   ├── client.ts      # axios instance: adds "Bearer token", redirects to /login on 401, errorMessage()
│   ├── services.ts    # authApi, applicationsApi, prepApi – one function per endpoint
│   └── types.ts       # TypeScript interfaces matching the Java DTOs + status/category metadata
├── auth/
│   └── AuthContext.tsx  # React Context: user, login(), register(), logout(); token in localStorage
├── components/
│   ├── Layout.tsx         # sidebar (desktop) / hamburger menu (mobile)
│   ├── ProtectedRoute.tsx # redirects to /login when not authenticated
│   ├── Modal.tsx
│   └── ui.tsx             # StatusBadge, ConfidenceDots, StatCard, PageHeader, EmptyState…
├── utils/date.ts          # formatDate, daysFromToday
├── pages/
│   ├── AuthPage.tsx       # login + register (same component, `mode` prop)
│   ├── Dashboard.tsx      # weekly goal, pipeline chart, follow-ups due, practice CTA
│   ├── Applications.tsx   # Kanban board (HTML5 drag & drop) + table view + search
│   ├── ApplicationForm.tsx
│   ├── Prep.tsx           # question bank, category filter, starter pack, add/edit
│   ├── Practice.tsx       # flashcards: reveal → rate 1–5 → next
│   └── Profile.tsx        # name, target role, weekly goal
├── App.tsx                # routes
└── main.tsx
```

### 10.4 React concepts used (good to explain in interviews)

| Concept | Where |
|---|---|
| `useState`, `useEffect`, `useCallback` | every page |
| **Context API** for global auth state | `AuthContext.tsx` |
| **Nested routes + layout route + route guard** | `App.tsx`, `ProtectedRoute.tsx` |
| **Axios interceptors** (attach JWT, global 401 handling) | `api/client.ts` |
| **Optimistic UI update** with rollback | `Applications.tsx → moveTo()` |
| `Promise.all` to call two microservices in parallel | `Dashboard.tsx` |
| Controlled forms + HTML validation | `ApplicationForm.tsx`, `Prep.tsx` |
| Native drag & drop (`draggable`, `onDragOver`, `onDrop`) | `Applications.tsx → Board` |
| Generic typed setter `set<K extends keyof T>(key, value)` | `ApplicationForm.tsx` |

### 10.5 Run the frontend

```powershell
cd frontend
npm run dev        # http://localhost:5173  (backend from step 9 must be running)
npm run build      # type-check + production build into dist/
npm run lint       # oxlint
```

---

## 11. Run everything with Docker (PostgreSQL)

Files: [docker-compose.yml](docker-compose.yml), [docker/postgres-init.sql](docker/postgres-init.sql),
`backend/*/Dockerfile`, [frontend/Dockerfile](frontend/Dockerfile), [frontend/nginx.conf](frontend/nginx.conf)

- **Multi-stage Dockerfiles**: stage 1 builds the jar with `mvnw` (JDK image), stage 2 runs it on a slim **JRE** image.
- Frontend: stage 1 `npm run build`, stage 2 **nginx** serves `dist/` and proxies `/api/` → `api-gateway:8080`.
- One Postgres container. `postgres-init.sql` creates `authdb`, `appsdb`, `prepdb` (database per service).
- Services switch from H2 to Postgres **only through env vars** (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `EUREKA_URL`).
  No code changes and no profiles needed, thanks to the `${VAR:default}` placeholders.
- `depends_on: condition: service_healthy` waits for Postgres and Eureka to be ready.

```powershell
# Start Docker Desktop first, then:
docker compose up --build        # first build takes several minutes (downloads Maven deps)
# App:     http://localhost:3000
# Eureka:  http://localhost:8761

docker compose down              # stop
docker compose down -v           # stop AND delete the database volume
```

For a real deployment, set your own secret: `$env:JWT_SECRET="a-long-random-string-of-32+-chars"` before `docker compose up`.

---

## 12. Put it on GitHub (portfolio)

```powershell
cd "c:\Top Projects\SpringBoot"
git init
git add .
git commit -m "CareerPilot: React + Spring Boot microservices job search companion"
# create an empty repo on github.com, then:
git remote add origin https://github.com/<your-username>/careerpilot.git
git branch -M main
git push -u origin main
```

The root `.gitignore` already excludes `target/`, `node_modules/`, `dist/` and `data/` (local H2 files).

Portfolio tips:
- Add **screenshots** (Dashboard, Board, Practice) to `README.md`.
- Pin the repo on your GitHub profile. On your resume, write *"Built a microservices-based job tracker
  (Spring Boot 4, Spring Cloud Gateway, Eureka, JWT, JPA, PostgreSQL, React + TypeScript, Docker)"*.
- Be ready to draw the architecture diagram from step 0 on a whiteboard.

---

## 13. Troubleshooting (real problems hit while building this)

| Problem | Cause → Fix |
|---|---|
| `mvn` not recognized | Maven isn't installed. Use `.\mvnw` (the wrapper) instead |
| discovery-server test fails: *No qualifying bean of type ApplicationInfoManager* | Don't set `eureka.client.enabled=false` in the **Eureka server** test. Keep a plain `@SpringBootTest` |
| Error JSON has no `message` field | Spring Boot hides messages by default and ignored `server.error.include-message` here → added `@RestControllerAdvice` (step 8.1) |
| Tailwind: *Cannot apply unknown utility class `btn`* | Tailwind v4 → declare reusable classes with `@utility` |
| Gateway returns **503** right after startup | The gateway hasn't fetched the Eureka registry yet. Wait ~30 s |
| Gateway returns **401** | Missing or expired token, or a different `JWT_SECRET` in gateway vs auth-service |
| Docker: *failed to connect to the docker API* | Docker Desktop is not running. Start it and wait for "Engine running" |
| Port already in use | `Get-NetTCPConnection -LocalPort 8080` → `Stop-Process -Id <OwningProcess>` |

---

## 14. Ideas to extend it (great for interviews: "what would you add next?")

- **Notification service**: daily email of due follow-ups (Spring `@Scheduled` + JavaMailSender), triggered by events over **Kafka/RabbitMQ**
- **Resume versions**: upload PDFs (S3/MinIO) and link which resume you sent to which company
- **Config Server** (Spring Cloud Config) for centralized configuration
- **Resilience4j** circuit breaker in the gateway, **Zipkin** distributed tracing
- **Flyway** migrations instead of `ddl-auto: update`
- CI with **GitHub Actions** (run `mvnw test` + `npm run build` on every push)
- Deploy: Render / Railway / AWS ECS
