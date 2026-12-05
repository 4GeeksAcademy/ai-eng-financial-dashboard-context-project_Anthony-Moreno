# Project Overview: Financial Metrics Dashboard

> **Source of truth:** This document is derived exclusively from actual source code, configuration files, and verification artifacts in this repository. Every claim is backed by a file path and, where relevant, specific line numbers. Claims without evidence are explicitly marked as **UNSUPPORTED**.

---

## 1. What the Product Does

The application is a **financial metrics dashboard** that displays simulated income and expense data for a fictional company. It shows key performance indicators (KPIs), monthly trend charts, and profit-margin visualizations — all generated from deterministic mock data (no real financial data is involved).

### 1.1 Core User-visible Features

| Feature | Implementation | Source Evidence |
|---------|---------------|-----------------|
| **KPI Cards** — Total Income, Total Outcome, Profit, Profit Margin | 4 `KPICard` components rendered by `KPIRow` | [`frontend/src/components/dashboard/kpi-row.tsx`](../frontend/src/components/dashboard/kpi-row.tsx) lines 13–39 |
| **Income vs. Outcome Chart** — Multi-line chart showing monthly revenue and expenditure | `IncomeOutcomeChart` using Recharts `LineChart` | [`frontend/src/components/dashboard/income-outcome-chart.tsx`](../frontend/src/components/dashboard/income-outcome-chart.tsx) lines 1–60+ |
| **Profit Margin % Chart** — Single-line chart with a zero reference line | `ProfitPercentChart` using Recharts `LineChart` + `ReferenceLine` | [`frontend/src/components/dashboard/profit-percent-chart.tsx`](../frontend/src/components/dashboard/profit-percent-chart.tsx) lines 1–60+ |
| **Dashboard Header** — Title, subtitle, period badge ("2024 — Full Year") | `DashboardHeader` component importing constants | [`frontend/src/components/dashboard/dashboard-header.tsx`](../frontend/src/components/dashboard/dashboard-header.tsx) lines 1–30 |
| **Dark mode UI** — Full dark theme via `.dark` CSS class | CSS custom properties with `@custom-variant dark` | [`frontend/src/index.css`](../frontend/src/index.css) lines 1–50+ |
| **Error display** — Shows a styled error banner when the API is unreachable | Conditional `<div>` in `App.tsx` reading `error` state | [`frontend/src/App.tsx`](../frontend/src/App.tsx) lines 37–39 |
| **Loading skeleton** — Skeleton placeholders while data loads | `Skeleton` component used in chart and KPI components | [`frontend/src/components/ui/skeleton.tsx`](../frontend/src/components/ui/skeleton.tsx) lines 1–10 |

### 1.2 Backend API Endpoints

The backend exposes **9 REST endpoints** (listed in order of definition):

| Endpoint | Purpose | Source File |
|----------|---------|-------------|
| `GET /health` | Simple health check → `{"status": "ok"}` | [`backend/app/routes.py`](../backend/app/routes.py) lines 243–245 |
| `GET /api/metrics` | All movements, filterable by date, category, operation_type | [`backend/app/routes.py`](../backend/app/routes.py) lines 248–260 |
| `GET /api/metrics/facets` | Metadata: operation types, business types, categories, date range | [`backend/app/routes.py`](../backend/app/routes.py) lines 262–266 |
| `GET /api/metrics/summary` | Aggregated data grouped by day/week/month | [`backend/app/routes.py`](../backend/app/routes.py) lines 268–284 |
| `GET /api/metrics/categories/top` | Top categories by operation type, with limit | [`backend/app/routes.py`](../backend/app/routes.py) lines 287–303 |
| `GET /api/metrics/comparison` | Current vs. previous period net comparison with delta | [`backend/app/routes.py`](../backend/app/routes.py) lines 305–340 |
| `GET /api/metrics/alerts` | Anomalous expense alerts based on threshold (default 30% increase) | [`backend/app/routes.py`](../backend/app/routes.py) lines 342–360 |
| `GET /api/metrics/b2b` | B2B-only movements (functionally duplicate of `/api/metrics?business_type=B2B`) | [`backend/app/routes.py`](../backend/app/routes.py) lines 362–376 |
| `GET /api/metrics/b2c` | B2C-only movements (functionally duplicate of `/api/metrics?business_type=B2C`) | [`backend/app/routes.py`](../backend/app/routes.py) lines 378–392 |

> **Note:** The `/api/metrics/summary` endpoint already supports `business_type` as a query parameter (line 276), making the dedicated `/b2b` and `/b2c` endpoints architecturally redundant. See `findings.md` F-NAM-02 for details.

---

## 2. System Architecture & Connectivity

### 2.1 High-level Architecture

```
┌─────────────────────────────────────────────────┐
│                   Browser                        │
│          http://localhost:5173                    │
│                                                   │
│  ┌───────────────────────────────────────────┐   │
│  │         Frontend (React + TypeScript)      │   │
│  │                                           │   │
│  │  App.tsx (entry point)                    │   │
│  │   ├── fetch("/api/metrics")               │   │
│  │   ├── computeKPIs() → KPIRow (4 KPICards) │   │
│  │   └── computeMonthlyData()                │   │
│  │        ├── IncomeOutcomeChart             │   │
│  │        └── ProfitPercentChart             │   │
│  └──────────────┬────────────────────────────┘   │
│                 │ Proxy (Vite dev server)         │
│                 │ /api → http://backend:8000      │
└─────────────────┼─────────────────────────────────┘
                  │
    Docker Network │
                  │
┌─────────────────┼─────────────────────────────────┐
│                 ▼                                 │
│  Backend (FastAPI + Python)                       │
│  http://backend:8000                               │
│                                                   │
│  main.py                                          │
│   ├── CORS (allow all origins)                    │
│   └── router (routes.py)                          │
│        ├── 9 endpoints                            │
│        ├── generate_mock_movements(seed=42)       │
│        └── Pydantic models (inlined)              │
└───────────────────────────────────────────────────┘
```

### 2.2 Data Flow (End-to-End)

1. **User loads `http://localhost:5173`** → Vite serves `index.html` → loads `main.tsx` → renders `App`.
2. **`App.tsx` calls `fetchFinancialData()`** which executes `fetch("/api/metrics")` → hits Vite proxy at `/api`.
3. **Vite proxy** forwards the request to `http://backend:8000/api/metrics` (inside Docker network).
4. **Backend route `get_metrics()`** calls `generate_mock_movements(seed=42)` which generates 360 deterministic financial records using `random.seed(42)` and returns them as JSON.
5. **Frontend receives JSON** → passes to `computeKPIs()` and `computeMonthlyData()` → updates React state → 4 `KPICard` + 2 charts render.

**Source evidence for each step:**
- Step 1: [`frontend/index.html`](../frontend/index.html) lines 11–15, [`frontend/src/main.tsx`](../frontend/src/main.tsx) lines 1–10
- Step 2: [`frontend/src/App.tsx`](../frontend/src/App.tsx) lines 13–19
- Step 3: [`frontend/vite.config.ts`](../frontend/vite.config.ts) lines 11–15
- Step 4: [`backend/app/routes.py`](../backend/app/routes.py) lines 248–260, 76–97 (generation function), 87–88 (seed)
- Step 5: [`frontend/src/App.tsx`](../frontend/src/App.tsx) lines 22–29, [`frontend/src/lib/financial-utils.ts`](../frontend/src/lib/financial-utils.ts) lines 10–51

### 2.3 Data Model (Shared Contract)

Both frontend and backend define the same `FinancialMovement` shape manually:

| Field | Type | Description |
|-------|------|-------------|
| `create_date` | `date` (backend) / `string` (frontend, ISO) | Date of the financial movement |
| `amount` | `float` (backend) / `number` (frontend) | Monetary value |
| `operation_type` | `"income"` \| `"outcome"` | Whether money enters or leaves |
| `category` | `"suppliers"` \| `"sales"` \| `"operational"` \| `"administrative"` \| `"others"` | Business category |
| `business_type` | `"B2B"` \| `"B2C"` | Customer segment |

**Source:**
- Backend: [`backend/app/routes.py`](../backend/app/routes.py) lines 22–30 (Pydantic model)
- Frontend: [`frontend/src/lib/financial-types.ts`](../frontend/src/lib/financial-types.ts) lines 1–21 (TypeScript interface)

---

## 3. Key Architectural Characteristics

### 3.1 Stateless Mock Backend
The backend has no database, no persistence, and no external state. Every endpoint independently regenerates the same 360 records via `generate_mock_movements(seed=42)`. This means 8 data endpoints each rebuild the full dataset per request. See [`backend/app/routes.py`](../backend/app/routes.py) lines 257, 264, 271, 289, 307, 344, 365, 381.

### 3.2 Mock Data is Deterministic
`random.seed(42)` ensures every call produces identical data across runs (same machine, same Python version). See [`backend/app/routes.py`](../backend/app/routes.py) lines 87–88.

### 3.3 Redundant API Surface
The `/api/metrics/b2b` and `/api/metrics/b2c` endpoints are pure subsets of `/api/metrics?business_type=B2B|B2C`. The `/api/metrics/summary` endpoint already supports `business_type` as a filter, confirming the pattern works without dedicated routes. See [`backend/app/routes.py`](../backend/app/routes.py) lines 276, 362–392.

### 3.4 Frontend Renders Entirely Client-Side
The frontend is a single-page React app. `App.tsx` fetches all data in one `useEffect` call and derives KPIs + monthly data entirely in the browser via pure functions (`computeKPIs`, `computeMonthlyData`). See [`frontend/src/App.tsx`](../frontend/src/App.tsx) lines 21–31, [`frontend/src/lib/financial-utils.ts`](../frontend/src/lib/financial-utils.ts) lines 10–51.

### 3.5 No API Abstraction Layer in Frontend
The `fetch` call lives directly inside `App.tsx`. There is no `api/client.ts` or `api/financial.ts` module. This means any future endpoint consumption would require duplicating fetch logic in the same component. See [`frontend/src/App.tsx`](../frontend/src/App.tsx) lines 13–19.

### 3.6 All UI Strings Centralized (After Recent Refactor)
User-facing text lives in `frontend/src/lib/constants.ts` — error messages, dashboard labels, chart titles, KPI labels, and chart descriptions. This was established as a project convention. See [`frontend/src/lib/constants.ts`](../frontend/src/lib/constants.ts) lines 1–60.

---

## 4. Running the Project

### 4.1 With Docker (recommended)
```bash
docker compose up --build
```
This starts both frontend (port 5173) and backend (port 8000). The Vite proxy inside the Docker network forwards `/api` requests to `http://backend:8000`. Source: [`docker-compose.yml`](../docker-compose.yml) lines 1–19, [`frontend/Dockerfile`](../frontend/Dockerfile) lines 1–15, [`backend/Dockerfile`](../backend/Dockerfile) lines 1–11.

### 4.2 Without Docker
- **Backend:** `cd backend && pip install -r requirements.txt && python -m uvicorn app.main:app --reload --port 8000`
- **Frontend:** `cd frontend && npm install && npm run dev`
- **Note:** The Vite proxy in `vite.config.ts` targets `http://backend:8000`, which only resolves inside Docker. To run the frontend standalone, set `VITE_API_BASE_URL=http://localhost:8000`. A `.env` file or the `VITE_API_BASE_URL` env var is required. However, `frontend/.env.example` **does not exist** in the repo (verified in `verification.md` §1.4).

### 4.3 Running Tests
- **Backend:** `cd backend && pip install -r requirements.txt && pytest` — 9 integration tests. See [`backend/tests/test_routes.py`](../backend/tests/test_routes.py).
- **Frontend:** `cd frontend && npm install && npm run test` — 4 unit tests via Vitest. See [`frontend/src/lib/financial-utils.test.ts`](../frontend/src/lib/financial-utils.test.ts).

---

## 5. Verification Against the Codebase

Full audit available in [`verification.md`](../verification.md). Every claim in this overview is cross-referenced there with ✅ (verified), ❌ (incorrect), or ❓ (unverified) status. Key findings relevant to this overview:

| # | Claim | Status | Evidence |
|---|-------|--------|----------|
| 6 | `.env.example` exists in `frontend/` | ❌ **Does not exist** | File search confirms absence |
| 34 | `mock-data.ts` is used in the frontend | ❓ **Exists but not imported** | `App.tsx` does not import it (now at `frontend/src/fixtures/mock-data.ts`) |
| 58 | No database or persistent storage | ✅ Verified | No DB files, ORMs, or connections found |
| 14 | `/api/metrics` returns 360 movements with seed=42 | ✅ Verified | `routes.py` line 257 + test line 15 |
| 31 | Frontend calls `GET /api/metrics` on load | ✅ Verified | `App.tsx` line 15: `fetch(\`${API_BASE_URL}/api/metrics\`)` |

---

*Last updated: 2026-12-05. Generated from the repository at `ai-eng-financial-dashboard-context-project`.*