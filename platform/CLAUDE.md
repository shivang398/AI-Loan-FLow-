# CLAUDE.md

This file provides guidance to Claude Code when working with code in this repository.

---

## What this is

A hierarchical multi-bank credit distribution platform (MERN stack). Loan connectors (DSAs) originate leads, relationship managers (RMs) manage connectors, and the platform routes applications through eligibility, policy matching, and SM assignment before disbursement.

**Stack:** Node.js + Express + TypeScript + Prisma + MySQL + React + Vite

---

## Environment setup

There is one env file per deployment context — no split brain, no override patchwork.

| Context | File | Loaded by |
|---|---|---|
| Local dev (native backend) | `platform/backend/.env` | Node.js / dotenv directly |
| Local dev (Docker infra) | `platform/.env.local` | `docker compose --env-file .env.local` |
| Production (EC2) | `platform/.env.production` | `docker compose --env-file .env.production` |

Templates (committed): `.env.local.example`, `.env.production.example`, `backend/.env.example`

**First-time setup:**
```bash
# Local dev
cp platform/.env.local.example platform/.env.local        # fill in or leave defaults
cp platform/backend/.env.example platform/backend/.env    # already has LocalStack defaults

# Production (EC2 only)
cp platform/.env.production.example platform/.env.production   # fill in ALL values
```

## Commands

### Infrastructure (required before backend starts)

```bash
cd platform
docker compose --env-file .env.local up -d   # starts MySQL 8, RabbitMQ 3, Redis 7, LocalStack S3
docker compose ps                             # verify all healthy (~30s)
```

### Backend

```bash
cd platform/backend
# backend/.env already has correct LocalStack/local defaults — edit if needed
npm install
npm run prisma:generate       # generate all 6 Prisma clients (run once after checkout)
npm run dev                   # dev server on :8080 (tsx watch, hot-reload)
npm run build && npm start    # production
```

#### Prisma migrations (Option B — Prisma Migrate)

```bash
# Apply migrations to a specific database
npm run prisma:migrate:auth
npm run prisma:migrate:loan
npm run prisma:migrate:customer
npm run prisma:migrate:salesops
npm run prisma:migrate:comms
npm run prisma:migrate:analytics

# Or push schema directly (dev shortcut — skips migration history)
npx prisma db push --schema=prisma/auth/schema.prisma
```

### Frontend

```bash
cd platform/frontend
npm install --legacy-peer-deps
npm run dev        # dev server on :3000, proxies /api/* to backend :8080
npm run build      # production build (tsc + vite)
npm run lint
```

### Docker (production — EC2)

```bash
cd /opt/AI-Loan-FLow-/platform

# First deploy or after schema changes:
sudo docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
sudo docker exec realmoney-prod-backend-1 npx prisma db push --schema=prisma/customer/schema.prisma

# Rebuild only changed services (faster):
sudo docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build --no-deps frontend backend
```

---

## Architecture

### Service layout

| Layer | Technology | Port |
|---|---|---|
| Frontend | React 19 + Vite + Ant Design + Redux Toolkit | 3000 (dev) |
| Backend | Node.js + Express + TypeScript | 8080 |
| Database | MySQL 8 — 6 separate schemas | 3307 |
| Cache | Redis 7 (JWT revocation) | 6381 |
| Message broker | RabbitMQ 3 (topic exchange: `platform.exchange`) | 5673 |
| File storage | S3 / LocalStack | 4566 |

### Backend folder structure

```
platform/backend/
  prisma/
    auth/schema.prisma          → platform_auth DB
    loan/schema.prisma          → platform_loan_core DB
    customer/schema.prisma      → platform_customer_docs DB
    salesops/schema.prisma      → platform_sales_ops DB
    communications/schema.prisma → platform_communications DB
    analytics/schema.prisma     → platform_analytics_reporting DB
  src/
    config/          ← prisma.ts (6 clients), redis.ts, rabbitmq.ts, s3.ts
    middleware/      ← auth.middleware.ts (JWT+revocation), role.middleware.ts, error.middleware.ts
    routes/          ← one file per service domain
    services/        ← business logic, one file per service domain
    types/           ← express.d.ts (req.user augmentation)
    utils/           ← response.ts (ApiResponse helper)
    app.ts           ← Express app, route mounting
    server.ts        ← HTTP server + Socket.IO + bootstrap
```

### Route → database mapping

| Route prefix | Prisma client | MySQL database |
|---|---|---|
| `/auth/*` | `authDb` | `platform_auth` |
| `/loans/*` | `loanDb` | `platform_loan_core` |
| `/customers/*` | `customerDb` | `platform_customer_docs` |
| `/connector/*`, `/commission/*`, `/routing/*`, `/foir/*` | `salesOpsDb` | `platform_sales_ops` |
| `/messaging/*` | `commsDb` | `platform_communications` |
| `/reporting/*`, `/analytics/*` | `analyticsDb` | `platform_analytics_reporting` |

### Authentication & roles

Stateless JWT. Secret from `JWT_SECRET` env var (min 32 chars). Roles encoded as comma-separated claim `roles`.

| Role | Access |
|---|---|
| `ADMIN` | Everything, including /partners and setting every reporting line |
| `RM` | Regional dashboard, connector tracking, workflow (their partners), My Team (`/rm/team`: their Operations staff), routing, commissions |
| `PARTNER_MANAGER` | `/pm/*`: Partner Hub, My Partners, tracker, workflow — only the partners mapped to them; can onboard (auto-mapped to them), approve, suspend; payout rates read-only |
| `OPERATIONS` | Ops queue, document review, call queue, WhatsApp inbox & broadcasts |
| `CONNECTOR` | Own dashboard, loan tools, own earnings — no access to the lead/customer CRM |

Roles were consolidated 8 → 4 in Nov 2026 (`backend/scripts/merge-roles.sql`); `PARTNER_MANAGER` was re-added in Dec 2026 as a scoped role. Full application reference,
API table and deploy runbook: `../reference/CLAUDE.md`.

Reporting lines live in `hierarchy_mapping` (`role` column): `RM` = partner → RM, `PARTNER_MANAGER` = partner → Partner Manager, `TEAM` = Operations staff → RM. Admin sets them on Partners (RM / Partner Manager columns) and User Management ("RM's Team" column); `POST /connectors/:id/assign-manager`, `DELETE /connectors/:id/manager/:role`. `GET /connectors/:id/reportees?role=` filters by line. A Partner Manager's partner scope is enforced server-side (`partnerScopeFor`, `isPartnerManagerOnly`) on `/connectors`, `/commissions/transactions*`, `/eligibility/submissions`. `GET /team/ops` gives an RM's team workload (leads by status, today's calls, callbacks). `PUT /auth/users/:id/role` changes a staff login's role (sessions revoked). Partners are created with `POST /connectors/onboard` (login + profile + mappings in one call).

Public endpoints (no JWT): `POST /auth/login`, `POST /auth/refresh`, `POST /auth/register/partner`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET/POST /messaging/whatsapp/webhook`, `GET /health`, `GET /public/credit-report/consent`, `POST /public/credit-report` (landing-page credit report — no OTP; bounded by `PUBLIC_CREDIT_REPORT_PER_IP` / `PUBLIC_CREDIT_REPORT_DAILY_CAP`, off with `PUBLIC_CREDIT_REPORT_ENABLED=false`), `GET /public/credit-report/:id/pdf?token=` (30-minute signed link). Blog: `GET /public/blog`, `GET /public/blog/:slug`, `GET /public/blog/sitemap.xml` (served as `/sitemap-blog.xml` by nginx); ADMIN writes posts at `/blog` (portal page `/admin/blog`, table `blog_posts` in the communications DB). Scheduling: a PUBLISHED post with a future `publishedAt` stays hidden until then (`LIVE()` in blog.routes.ts; admin list shows "Scheduled"); `backend/scripts/blog/schedule-blog-posts.js` loads a batch at 2 posts a day (city guides from `city-posts-data.js`). Landing pages `/apply-now`, `/credit-score`, `/personal-loan-jaipur`: long-form text and FAQs in `backend/src/content/landingPages.ts`, served by `GET /public/pages/:slug` (the React page shows it under the form) and by the SEO renderer (with FAQPage JSON-LD); `/blog/personal-loan-in-jaipur` 301s to `/personal-loan-jaipur`. SEO: `GET /public/seo/head|body/<path>` renders per-page <head> tags (title, canonical, Open Graph, BlogPosting/FAQPage/Breadcrumb JSON-LD) and a crawler-readable body for `/blog`, `/blog/:slug`, `/careers` and the landing pages; post titles over 65 characters use the part before the colon, descriptions are whole sentences under 155 characters, and a line that is only a bold question is shown as an h3 FAQ heading (frontend BlogContent does the same). The homepage's crawler copy and its FAQPage JSON-LD are static in `frontend/index.html` (keep in sync with `FAQ_ITEMS`); nginx includes them into index.html via SSI (`$seo_path` map, internal `/__seo/`). Legal pages (`/privacy-policy`, `/terms-and-conditions`, `/rbi-disclosure`, `/grievance-redressal`, `/fair-practice-code`, `/cookie-policy`): text and company facts (CIN, GSTIN, grievance/nodal officers, lenders — null = left out) in `backend/src/legal/legalPages.ts`, served by `GET /public/legal/:slug` and the SEO renderer; slugs also listed in `frontend/src/features/landing/legalLinks.ts`, the nginx maps, `index.html` (GTM) and `sitemap.xml`. nginx also sends `X-Robots-Tag: noindex` for every non-public URL and 301s `www.` to the apex domain.

Credit reports (`/credit-reports`): ADMIN sees every pull from all portals and the landing page and can export CSV (`/credit-reports/export`); RM, OPERATIONS and CONNECTOR see only their own. Reports auto-delete 180 days after the pull. Bureau: TransUnion CIBIL via Tenacio `cibil-soft-pull` (name, mobile and PAN — PAN required) by default; `CREDIT_BUREAU=CRIF` switches back to CRIF High Mark. When CIBIL has no record on the person, the pull can fall back to CRIF High Mark — off by default, `CREDIT_BUREAU_FALLBACK=true` turns it on (a second pull, so only once no-record CIBIL results are confirmed free); the public page answers a repeat request from an earlier pull (report 30 days, no-history 7 days); `credit_reports.bureau` records which bureau each report came from.

Lead round-robin: website Apply-form leads (`POST /customers/leads`, source `WEBSITE`) and every new landing-page credit check (source `CREDIT_CHECK`, linked through `credit_reports.lead_id`; an open lead with the same mobile is reused) are assigned in turn to the active OPERATIONS users (`services/leadAssignment.service.ts`: the user after whoever got the latest auto-assigned lead; unassigned if there are none). The public form can no longer set `assignedTo`. Portal page `/credit-leads` (`GET /credit-reports/leads`, score-band tabs): OPERATIONS see their own, ADMIN sees all with "Assigned to"; the assignee may download that report's PDF. ADMIN also opens `/ops/dashboard` ("Website Leads"). Checks made before this were assigned with `backend/scripts/assign-credit-check-leads.js` (preview by default, `--apply` to write).

### JWT revocation

Revoked tokens (on logout) are stored in Redis with TTL matching the token's remaining lifetime. The `authenticate` middleware checks Redis on every request.

### WebSocket (Socket.IO)

Served on the same port as HTTP (`/socket.io`). Clients join rooms:
- `conv:<conversationId>` — for messaging conversations
- `room:<roomKey>` — for team meeting chat

### RabbitMQ

Exchange: `platform.exchange` (topic, durable). Asserted on startup in `connectRabbitMQ()`.

Key routing keys published:
- `loan.created` — on new loan application
- `loan.status.updated` — on status change
- `messaging.new_message` — on new conversation message
- `messaging.whatsapp_webhook` — on incoming WhatsApp webhook

---

## Key constraints

- **No cross-database joins.** Each Prisma client connects to exactly one database. References between domains (e.g. connector's `user_id` → `platform_auth.users.id`) are plain columns with no FK enforcement.
- **`JWT_SECRET` must be set** — server refuses to start without it.
- **`AUTH_DATABASE_URL` through `ANALYTICS_DATABASE_URL`** — all 6 must be set.
- **Prisma generate must run** before `npm run dev` or `npm run build` on a clean checkout.
- **`express-async-errors`** is imported at the top of `app.ts` — do not remove it; it patches Express to forward unhandled async errors to the error handler.
- **Socket.IO cors** is set from `CORS_ORIGIN` env var (default `*` in dev). Lock it down in production.
