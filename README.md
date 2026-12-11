# SupplySphere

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
