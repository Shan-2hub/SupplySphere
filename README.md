# SupplySphere

SupplySphere is a supply chain and manufacturing operations platform designed to centralize procurement, inventory, production, quality control, and dispatch workflows.

## Implemented Scope

- Next.js App Router, TypeScript, and Tailwind CSS frontend with sign-up and sign-in.
- Express REST API with Prisma ORM, PostgreSQL, JWT authentication, bcrypt password hashing, and role-based authorization.
- Supplier and purchase order management.
- Goods receipts, warehouses, items, and inventory ledger.
- Bills of materials (BOMs), work orders, material reservations, and issues.
- Production batches, quality inspections, and dispatch.
- FastAPI planning service for material requirements planning (MRP), shortage planning, and operational analytics.
- Redis-backed BullMQ worker foundation.
- Docker Compose orchestration, health checks, GitHub Actions, OpenAPI, and Postman collection.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, React, TypeScript, Tailwind CSS |
| Backend API | Node.js, Express, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma 6.5.0 |
| Planning | Python, FastAPI |
| Cache and queues | Redis, BullMQ |
| Authentication | JWT, bcrypt |
| Containerization | Docker, Docker Compose |
| Testing | Vitest, Pytest |

## Run Locally with Docker

1. Install Docker Desktop.
2. Copy `.env.example` to `.env`.
3. Configure your local environment variables and secrets.
4. Start the application:

```bash
docker compose up --build
```

5. Access the application:

| Component | Local URL |
|---|---|
| Web application | http://localhost:3019 |
| Express API | http://localhost:4019 |
| Planning API docs | http://localhost:8019/docs |
| PostgreSQL | localhost:55439 |
| Redis | localhost:56379 |

Create the first account through Sign up. The first account is assigned the ADMIN role.

## Run Without Docker

**API**

```bash
cd apps/api
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

**Frontend**

```bash
cd apps/web
npm install
npm run dev
```

**Planning Service**

```bash
cd services/planning
python -m venv .venv
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8019
```

## Environment Variables

Configure the following in `.env`:

- `DATABASE_URL`
- `REDIS_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `NEXT_PUBLIC_API_URL`
- `PLANNING_SERVICE_URL`

Use `.env.example` as the template. Never commit real credentials, database URLs, API keys, or secret tokens.

## Tests

**API**

```bash
cd apps/api
npm test
npm run build
```

**Planning**

```bash
cd services/planning
pytest -q
```

## Architecture and Data Integrity

The Express API owns authoritative operational data. The FastAPI planning service consumes validated planning inputs and returns recommendations; it does not directly write operational records.

Stock-changing operations use database transactions and append inventory ledger entries. Receipt and reservation operations support idempotency keys.

## Assessments

Refer to `docs/ASSESSMENT-MATRIX.md` for the assessment mapping, implementation evidence, and documented limitations.

External supplier and shipping integrations are represented through adapters or sandbox interfaces where live third-party integrations are not configured.

## Deployment

The intended deployment architecture is:

- **Vercel:** Next.js frontend, with root directory `apps/web`.
- **Render:** Express API and FastAPI planning service.
- **Render managed resources:** Dedicated PostgreSQL and Redis/Key Value instances for SupplySphere.

Production deployment requires correctly configured environment variables, CORS, database connectivity, migrations, health checks, and successful build and test validation.

Local container startup alone does not establish production readiness. All critical workflows should be validated before production use.