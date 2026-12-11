# Architecture

```mermaid
flowchart LR
 Browser[Next.js App Router] -->|JWT REST| API[Express business API]
 API --> DB[(PostgreSQL system of record)]
 API --> Redis[(Redis cache/jobs)]
 API -->|validated planning request| FastAPI[FastAPI planning and analytics]
```

Express owns users, suppliers, purchasing, receipts, inventory ledger, warehouses, BOM, work orders, reservations, batches, inspections and dispatch. FastAPI is stateless and owns calculation/analytics only. PostgreSQL is authoritative. Redis is available for background jobs. The browser never connects directly to the database.
