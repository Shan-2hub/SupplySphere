# SupplySphere

<<<<<<< HEAD
Supply chain and manufacturing operations platform for the SupplySphere assessment.

## Implemented scope
- Next.js App Router + TypeScript + Tailwind UI with sign-up/sign-in.
- Express REST API, Prisma ORM (CLI/client pinned to 6.5.0), PostgreSQL, JWT access tokens, bcrypt password hashing and role-based authorization.
- Suppliers, purchase orders, goods receipts, warehouses, items, inventory ledger, BOMs, work orders, material reservations/issues, production batches, quality inspections and dispatch.
- FastAPI planning service for MRP/shortage planning and operational analytics.
- Redis-backed BullMQ worker foundation, Docker Compose, health checks, GitHub Actions, OpenAPI and Postman collection.
- Tests for core API and planning calculations.

## Run locally (Docker)
1. Install Docker Desktop.
2. Copy `.env.example` to `.env` and replace the secrets with your own values.
3. Run `docker compose up --build`.
4. Open http://localhost:3019. Planning API docs: http://localhost:8019/docs. Express routes and examples are in the Postman collection.
5. Create the first account from Sign up. The first account is assigned `ADMIN`; subsequent accounts are assigned the selected allowed role, with supplier registration restricted to invitation by an admin (create supplier users through the admin API).

Ports are deliberately distinct: web 3019, API 4019, planning 8019, PostgreSQL 55439, Redis 56379.

## Run without Docker
- API: `cd apps/api && npm install && npx prisma generate && npx prisma migrate dev && npm run dev`
- Web: `cd apps/web && npm install && npm run dev`
- Planning: `cd services/planning && python -m venv .venv && pip install -r requirements.txt && uvicorn app.main:app --reload --port 8019`

## Environment
See `.env.example`. No credentials are committed. Set `DATABASE_URL`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `NEXT_PUBLIC_API_URL`.

## Tests
- API: `cd apps/api && npm test`
- Planning: `cd services/planning && pytest -q`

## API and domain notes
The Express API owns authoritative operational data. FastAPI consumes validated planning inputs and returns recommendations; it does not write operational records. Stock-changing operations use database transactions and append ledger entries. Receipt and reservation operations accept idempotency keys. Role and plant/warehouse scoping is enforced in middleware and route handlers.

## Assessments
See `docs/ASSESSMENT-MATRIX.md` for a traceable mapping of all 15 assessments, implemented evidence, and any honest limitations. External supplier/shipping services are adapters/sandbox interfaces, not falsely represented as live third-party integrations.
=======
SupplySphere is a supply-chain and manufacturing operations platform intended to centralize supplier management, procurement, goods receiving, inventory, bills of materials, work orders, quality inspections, dispatch, and planning.

## Intended architecture

- Web: Next.js 15 / React / TypeScript
- API: Node.js / Express / TypeScript
- ORM and database: Prisma / PostgreSQL
- Planning service: Python / FastAPI
- Cache and background processing: Redis
- Local orchestration: Docker Compose

## Local development

The project has been developed and launched locally with Docker Compose. The local ports reported during development are:

| Component | Local URL |
|---|---|
| Web | http://localhost:3019 |
| API | http://localhost:4019 |
| Planning health | http://localhost:8019/health |
| PostgreSQL | localhost:55439 |
| Redis | localhost:56379 |

These are local development endpoints, not public production URLs.

## Current repository status

This repository initially contained no source files. This README establishes the project overview only; it does not represent a complete source-code publication or a deployed application.

The local project source must be committed to this repository before Render or Vercel can build it. Configure deployment environment variables using the hosting dashboards. Do not commit .env files, credentials, database URLs, refresh-token secrets, or API keys.

## Deployment target design

- Vercel: Next.js web application, with the web root directory set to `apps/web`.
- Render: Express API, FastAPI planning service, PostgreSQL, and Redis/Key Value resources.
- Configure production CORS, public API URL, database connection, Redis URL, JWT secrets, health checks, and migrations before enabling production traffic.

## Important

The local Docker startup confirms the containers started; it is not proof of full assessment completion, production security, load testing, or end-to-end validation. Verify each module's CRUD and workflow behavior before describing it as production-ready.
>>>>>>> b5cd6ebdc42b284e69c876ee7af4dd8638ebe6df
