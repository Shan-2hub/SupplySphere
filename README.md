# SupplySphere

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
