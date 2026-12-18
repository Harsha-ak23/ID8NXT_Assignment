# Service Usage Monitoring Dashboard

A lightweight operations dashboard for reviewing service traffic, error rates, latency, and cost across a 30-day usage dataset. The React client reads all dashboard data from a small Express API; no database or external service is required.

## Features

- Request, error-rate, cost, and available average daily p95 latency metrics.
- Daily request and weighted error-rate trends, plus request volume by service.
- Combined service, inclusive date-range, and name-search filters.
- Sortable service performance table.
- Explainable operational insights comparing fixed, consecutive seven-calendar-day windows.
- Responsive layouts and loading, error, and empty states.

## Stack and architecture

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS 4, Recharts, React Hooks.
- **Backend:** Node.js, Express 5, TypeScript.
- **Tests:** Jest, ts-jest, Supertest.
- `frontend/src/services/api.ts` owns API calls and types; UI components render filtered data held in `App.tsx`.
- `backend/src/data.ts` loads, normalizes, filters, and summarizes the JSON dataset; `backend/src/app.ts` defines the REST API.
- The Vite development server proxies `/api` to Express on port 3001.

## Prerequisites and installation

Use Node.js 20 or newer and npm. Install dependencies in each workspace:

```sh
npm install
npm install --prefix backend
npm install --prefix frontend
```

The root package coordinates scripts and does not add runtime dependencies. The frontend and backend retain their own package manifests and lockfiles.

## Run the application

From the repository root:

```sh
npm run dev
```

Vite serves the dashboard at `http://localhost:5173`; Express listens at `http://localhost:3001`. Stop both processes with Ctrl+C.

## API

All responses are JSON. The API reads `backend/data/service-usage.json` at request time.

| Endpoint | Response |
| --- | --- |
| `GET /api/health` | `{ "status": "ok" }` |
| `GET /api/services` | Sorted array of normalized service names |
| `GET /api/usage` | Array of normalized usage records; optional `service`, `startDate`, and `endDate` query parameters filter inclusively |
| `GET /api/summary` | `{ totalRequests, totalErrors, errorRate, totalCost, averageP95Ms, records }`, optionally filtered by the same query parameters |

A usage record contains `date`, `service`, `region`, `requests`, `errors`, `p95_ms`, and `cost_usd`. Normalized `p95_ms` and `cost_usd` may be `null`.

## Dataset and cleaning decisions

The source dataset has 241 rows covering 2026-10-01 through 2026-10-30, with fields `date`, `service`, `region`, `requests`, `errors`, `p95_ms`, and `cost_usd`. The project copy is `backend/data/service-usage.json`; it is intentionally included in Git because the API reads it at runtime and the project has no database or separate data download step. The supplied source file is not modified. Keep this file in the repository when submitting the project. Do not commit credentials, environment files, or private datasets.

- Service names are trimmed and lowercased, merging the one `Payments-API` spelling variant into `payments-api`.
- One record is an exact duplicate across all fields and is deduplicated. Conflicting duplicates are retained; the implementation does not choose between differing measurements.
- Two null `p95_ms` readings stay null and are omitted from latency averages.
- One negative cost (`search`, 2026-10-09) becomes null for cost calculations only; its other measurements remain available.
- Invalid dates, missing identity fields, and invalid/negative required request or error measurements are excluded. Invalid optional latency/cost values are set to null without discarding valid measurements from the record.
- The supplied data has no invalid dates or invalid required measurements. Normalization handles such records defensively.

## Metric and insight methods

- **Total requests:** sum of requests in the filtered records.
- **Error rate:** total errors divided by total requests, multiplied by 100. Zero total requests yields 0%.
- **Total cost:** sum of valid (non-null) costs only.
- **Average daily p95 latency:** arithmetic mean of available `p95_ms` record values. It is not a recomputed percentile.
- **Daily chart error rate:** daily errors divided by daily requests, multiplied by 100.
- **Insights:** latest seven calendar days ending on the latest date in the selected data versus the immediately preceding seven calendar days. A service is compared only if it has records on every date in both windows. Missing days never count as zero. Otherwise the UI reports the comparison unavailable (if no service has full coverage). Request declines of at least 15% and error-rate increases of at least 0.5 percentage points are surfaced with both period values and the percentage/point change.

## Build and test

```sh
npm run build
npm test
npm run build --prefix frontend
npm run build --prefix backend
npm test --prefix backend
```

Backend tests cover calculations, normalization and missing values, filtering, API response shapes, and insight window gaps/coverage.

## Known limitations and future improvements

- The dashboard uses a static local JSON file; it does not ingest live telemetry or persist user preferences.
- Insights require complete daily records per service and omit services with gaps to avoid misrepresenting missing data.
- The production frontend bundle currently exceeds Vite's 500 kB advisory threshold; chart code splitting would reduce initial download size.
- A future iteration could add runtime API schema validation and browser-level interaction tests.
