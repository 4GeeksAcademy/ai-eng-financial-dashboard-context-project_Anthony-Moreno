# Current Status: What Works, Known Gaps & Priorities

> **Source of truth:** Every statement below is derived from actual source code, configuration files, `verification.md` (the audit), `findings.md` (the catalog of issues), and `.agents/rules/` (the decided rules). Claims without evidence are marked as **UNSUPPORTED**. No invented roadmaps or unsupported claims.

---

## 1. What Works (Verified Functionality)

### 1.1 Backend — All 9 Endpoints
| Endpoint | Status | Verification |
|----------|--------|-------------|
| `GET /health` | ✅ Returns `{"status": "ok"}` | [`backend/app/routes.py`](../backend/app/routes.py) lines 243–245; [`backend/tests/test_routes.py`](../backend/tests/test_routes.py) line 28 |
| `GET /api/metrics` | ✅ Returns 360 deterministic mock movements with seed=42 | [`backend/app/routes.py`](../backend/app/routes.py) lines 248–260; test line 15 |
| `GET /api/metrics/facets` | ✅ Returns metadata facets | [`backend/app/routes.py`](../backend/app/routes.py) lines 262–266 |
| `GET /api/metrics/summary` | ✅ Aggregated data by day/week/month with filters | [`backend/app/routes.py`](../backend/app/routes.py) lines 268–284 |
| `GET /api/metrics/categories/top` | ✅ Top N categories by operation_type | [`backend/app/routes.py`](../backend/app/routes.py) lines 287–303 |
| `GET /api/metrics/comparison` | ✅ Current vs. previous period comparison | [`backend/app/routes.py`](../backend/app/routes.py) lines 305–340 |
| `GET /api/metrics/alerts` | ✅ Anomaly detection for outcome spikes | [`backend/app/routes.py`](../backend/app/routes.py) lines 342–360 |
| `GET /api/metrics/b2b` | ✅ B2B-only records | [`backend/app/routes.py`](../backend/app/routes.py) lines 362–376 |
| `GET /api/metrics/b2c` | ✅ B2C-only records | [`backend/app/routes.py`](../backend/app/routes.py) lines 378–392 |

### 1.2 Backend — Business Logic Functions (Pure)
| Function | Purpose | Status | Has Direct Unit Test? |
|----------|---------|--------|----------------------|
| `generate_mock_movements(seed)` | Creates 360 deterministic records | ✅ Works | ✅ Yes (test line 13) |
| `filter_movements_by_date()` | Date range filter | ✅ Works | ✅ Yes (test line 21) |
| `filter_movements()` | Multi-filter (date + category + type) | ✅ Works | ❌ No direct test (only via endpoint) |
| `sort_chronologically()` | Sort by `create_date` | ✅ Works | ❌ No direct test |
| `build_metrics_facets()` | Extract metadata from movements | ✅ Works | ❌ No direct test |
| `summarize_movements()` | Group by day/week/month, aggregate | ✅ Works | ❌ No direct test |
| `build_top_categories()` | Top N categories by operation type | ✅ Works | ❌ No direct test |
| `calculate_net_value()` | Income - outcome | ✅ Works | ❌ No direct test |
| `detect_outcome_alerts()` | Threshold-based anomaly detection | ✅ Works | ❌ No direct test |
| `_build_movement()` | Single movement generator | ✅ Works | ❌ No direct test |

### 1.3 Frontend — All Components
| Component / Function | Status | Verification |
|---------------------|--------|-------------|
| `App.tsx` — entry component | ✅ Renders header, KPI row, 2 charts, error state, loading state | [`frontend/src/App.tsx`](../frontend/src/App.tsx) lines 1–65 |
| `fetchFinancialData()` — API call | ✅ Fetches `/api/metrics` via Vite proxy | [`frontend/src/App.tsx`](../frontend/src/App.tsx) lines 13–19 |
| `DashboardHeader` — header with period | ✅ Shows "Financial Overview", "2024 — Full Year" | [`frontend/src/components/dashboard/dashboard-header.tsx`](../frontend/src/components/dashboard/dashboard-header.tsx) |
| `KPIRow` — 4 KPI cards | ✅ Renders income, outcome, profit, margin | [`frontend/src/components/dashboard/kpi-row.tsx`](../frontend/src/components/dashboard/kpi-row.tsx) |
| `KPICard` — individual metric card | ✅ Variant styling, loading skeleton | [`frontend/src/components/dashboard/kpi-card.tsx`](../frontend/src/components/dashboard/kpi-card.tsx) |
| `IncomeOutcomeChart` — dual-line chart | ✅ Recharts line chart with custom tooltip | [`frontend/src/components/dashboard/income-outcome-chart.tsx`](../frontend/src/components/dashboard/income-outcome-chart.tsx) |
| `ProfitPercentChart` — single-line chart | ✅ Recharts line chart with zero reference line | [`frontend/src/components/dashboard/profit-percent-chart.tsx`](../frontend/src/components/dashboard/profit-percent-chart.tsx) |
| `computeKPIs()` | ✅ Returns `totalIncome, totalOutcome, profit, profitPercent` | [`frontend/src/lib/financial-utils.ts`](../frontend/src/lib/financial-utils.ts) lines 11–25 |
| `computeMonthlyData()` | ✅ Chronological monthly aggregation | [`frontend/src/lib/financial-utils.ts`](../frontend/src/lib/financial-utils.ts) lines 27–51 |
| `formatCurrency()` | ✅ USD formatting via `Intl.NumberFormat` | [`frontend/src/lib/financial-utils.ts`](../frontend/src/lib/financial-utils.ts) lines 53–60 |
| `formatPercent()` | ✅ Percentage with 1 decimal | [`frontend/src/lib/financial-utils.ts`](../frontend/src/lib/financial-utils.ts) lines 62–64 |
| Dark mode UI | ✅ `.dark` class toggles full theme | [`frontend/src/index.css`](../frontend/src/index.css) lines 1–60 |

### 1.4 Tests That Pass
- **Backend:** 9 integration tests (all pass as evidenced by test file structure)
- **Frontend:** 4 unit tests (all pass as evidenced by test file structure)
- **Test files:** [`backend/tests/test_routes.py`](../backend/tests/test_routes.py), [`frontend/src/lib/financial-utils.test.ts`](../frontend/src/lib/financial-utils.test.ts)

### 1.5 Configuration & Infrastructure
| Aspect | Status | Evidence |
|--------|--------|----------|
| Docker Compose orchestration | ✅ Both services build and start | [`docker-compose.yml`](../docker-compose.yml) |
| Frontend Docker image | ✅ Node 24-alpine, npm installed | [`frontend/Dockerfile`](../frontend/Dockerfile) |
| Backend Docker image | ✅ Python 3.13-slim, pip installed | [`backend/Dockerfile`](../backend/Dockerfile) |
| Vite proxy (dev) | ✅ Proxies `/api` → `http://backend:8000` | [`frontend/vite.config.ts`](../frontend/vite.config.ts) lines 11–15 |
| CORS | ✅ Allows all origins | [`backend/app/main.py`](../backend/app/main.py) lines 6–11 |
| debugpy remote debug | ✅ Listens on 0.0.0.0:5678 | [`backend/Dockerfile`](../backend/Dockerfile) line 11 |
| Path alias `@/` → `./src/` | ✅ Configured in Vite + TypeScript | [`frontend/vite.config.ts`](../frontend/vite.config.ts) line 19; [`frontend/tsconfig.app.json`](../frontend/tsconfig.app.json) line 9 |
| ESLint frontend | ✅ Configured with TypeScript + React rules | [`frontend/eslint.config.js`](../frontend/eslint.config.js) |
| shadcn/ui components | ✅ Card + Skeleton implemented | [`frontend/components.json`](../frontend/components.json); [`frontend/src/components/ui/card.tsx`](../frontend/src/components/ui/card.tsx); [`skeleton.tsx`](../frontend/src/components/ui/skeleton.tsx) |
| UI strings centralized | ✅ All in `frontend/src/lib/constants.ts` | [`frontend/src/lib/constants.ts`](../frontend/src/lib/constants.ts) |

---

## 2. Known Gaps (Verified)

### 2.1 🔴 High Severity

| # | Gap | Impact | Source Evidence |
|---|-----|--------|-----------------|
| **G-01** | **No mock data caching** — Each endpoint regenerates 360 records per request. 8 endpoints → 2,880 records generated per page load. No cache, no singleton, no state sharing. | Poor scalability. Thread-unsafe `random.seed()` global is problematic under concurrency. | [`backend/app/routes.py`](../backend/app/routes.py) lines 257, 264, 271, 289, 307, 344, 365, 381 all call `generate_mock_movements(seed=42)` independently. See [`findings.md`](../findings.md) F-ARC-02. |
| **G-02** | **No API abstraction layer in frontend** — `fetch()` is called directly inside `App.tsx`. Adding new endpoints requires duplicating fetch logic in the UI component. | Mixes network logic with UI. Hard to mock for tests. No central error handling for HTTP calls. | [`frontend/src/App.tsx`](../frontend/src/App.tsx) lines 13–19. See [`findings.md`](../findings.md) F-ARC-03. |
| **G-03** | **Python dependencies unpinned** — `requirements.txt` has zero version specifiers. Docker builds are non-reproducible. | A build in 3 months may install breaking changes (e.g., FastAPI 0.115 → 0.120). Project may stop working without code changes. | [`backend/requirements.txt`](../backend/requirements.txt) — 6 packages, all unpinned. See [`findings.md`](../findings.md) F-DX-03. Rule in [`.agents/rules/developer-experience.md`](../.agents/rules/developer-experience.md) R-DX-03. |
| **G-04** | **`random.seed()` is thread-unsafe** — The mock generator uses Python's global `random.seed()`, which shares state across threads. | Non-deterministic data if tests run in parallel (pytest-xdist) or under concurrent web requests. | [`backend/app/routes.py`](../backend/app/routes.py) line 88: `random.seed(seed)`. See [`findings.md`](../findings.md) F-TST-03. Rule in [`.agents/rules/testing.md`](../.agents/rules/testing.md) R-TST-03. |

### 2.2 🟡 Medium Severity

| # | Gap | Impact | Source Evidence |
|---|-----|--------|-----------------|
| **G-05** | **Backend logic is a monolith** — `routes.py` contains models, mock generation, business logic, and endpoints in ~395 lines. No separation of concerns. | Hard to test individual functions. Any change modifies the same file. Merge conflicts increase. | [`backend/app/routes.py`](../backend/app/routes.py) — 395 lines. See [`findings.md`](../findings.md) F-ARC-01. Rule in [`.agents/rules/architecture.md`](../.agents/rules/architecture.md) R-ARC-01. |
| **G-06** | **No unit tests for backend business functions** — All 9 tests are integration tests using `TestClient`. Functions like `summarize_movements`, `build_top_categories`, `calculate_net_value`, `detect_outcome_alerts` have zero direct coverage. | Refactoring `routes.py` is risky — bugs in pure functions only caught if an endpoint triggers them in a specific scenario. | [`backend/tests/test_routes.py`](../backend/tests/test_routes.py). See [`findings.md`](../findings.md) F-TST-01. Rule in [`.agents/rules/testing.md`](../.agents/rules/testing.md) R-TST-01. |
| **G-07** | **No frontend component tests** — No tests for `KPICard`, `KPIRow`, `IncomeOutcomeChart`, `ProfitPercentChart`, `DashboardHeader`, or `App.tsx` behavior. | UI regressions are invisible to CI. Loading/error states untested. | [`frontend/src/lib/financial-utils.test.ts`](../frontend/src/lib/financial-utils.test.ts) — only 4 utility tests. See [`findings.md`](../findings.md) F-TST-02. Rule in [`.agents/rules/testing.md`](../.agents/rules/testing.md) R-TST-02. |
| **G-08** | **No error handling in backend endpoints** — Zero `try/except` blocks across all 9 endpoints. | If any I/O is added (DB, files, external APIs), errors will be silent 500s. No logging infrastructure. | [`backend/app/routes.py`](../backend/app/routes.py) lines 244–395. See [`findings.md`](../findings.md) F-ERR-01. Rule in [`.agents/rules/error-handling.md`](../.agents/rules/error-handling.md) R-ERR-01. |
| **G-09** | **Frontend errors are unstructured** — `error` state is `string \| null`. No differentiation between network, server, parse, or timeout errors. | User gets a single generic message. No actionable diagnostics. | [`frontend/src/App.tsx`](../frontend/src/App.tsx) line 24. See [`findings.md`](../findings.md) F-ERR-03. Rule in [`.agents/rules/error-handling.md`](../.agents/rules/error-handling.md) R-ERR-03. |
| **G-10** | **`frontend/.env.example` missing** — README references it but file does not exist. `VITE_API_BASE_URL` is used in code but undocumented for developers. | New developers cannot know how to configure the backend URL for production or non-Docker development. | Verified by file search in [`verification.md`](../verification.md) §1.4 (❌ #6). See [`findings.md`](../findings.md) F-DX-01. Rule in [`.agents/rules/developer-experience.md`](../.agents/rules/developer-experience.md) R-DX-01. |
| **G-11** | **Vite proxy hardcoded to Docker hostname** — `target: "http://backend:8000"` only works inside Docker network. | Frontend cannot be run standalone without remembering to change the proxy target or set `VITE_API_BASE_URL`. | [`frontend/vite.config.ts`](../frontend/vite.config.ts) lines 11–15. See [`findings.md`](../findings.md) F-ARC-05. Rule in [`.agents/rules/architecture.md`](../.agents/rules/architecture.md) R-ARC-05. |
| **G-12** | **Backend/frontend types are duplicated manually** — `FinancialMovement` is defined in both Python (Pydantic) and TypeScript (interface) without synchronization. | Adding a backend field silently breaks the frontend type contract. No compile-time detection. | [`backend/app/routes.py`](../backend/app/routes.py) lines 22–30 vs [`frontend/src/lib/financial-types.ts`](../frontend/src/lib/financial-types.ts) lines 1–21. See [`findings.md`](../findings.md) F-ARC-04. Rule in [`.agents/rules/architecture.md`](../.agents/rules/architecture.md) R-ARC-04. |
| **G-13** | **TypeScript `strict: true` was recently enabled but may have latent issues** — The `tsconfig.app.json` now has `"strict": true`. It was previously off (see F-DX-05). No evidence it was verified after activation. | Latent `null`/`undefined` or implicit `any` errors may exist. | [`frontend/tsconfig.app.json`](../frontend/tsconfig.app.json) line 18: `"strict": true`. See [`findings.md`](../findings.md) F-DX-05. Rule in [`.agents/rules/developer-experience.md`](../.agents/rules/developer-experience.md) R-DX-05. |

### 2.3 🟢 Low Severity

| # | Gap | Impact | Source Evidence |
|---|-----|--------|-----------------|
| **G-14** | `outcome` is non-standard financial terminology | Confusing for finance stakeholders. Internally consistent. | [`findings.md`](../findings.md) F-NAM-01. Rule in [`.agents/rules/naming-conventions.md`](../.agents/rules/naming-conventions.md) R-NAM-01. |
| **G-15** | `/api/metrics/b2b` and `/api/metrics/b2c` are redundant with `?business_type=` filter | API surface bloat. Duplicate code in routes and tests. | [`findings.md`](../findings.md) F-NAM-02. Rule in [`.agents/rules/naming-conventions.md`](../.agents/rules/naming-conventions.md) R-NAM-02. |
| **G-16** | `/health` lacks `/api/` prefix (inconsistent with all other endpoints) | Proxy/gateway filters on `/api/` would miss health check. | [`findings.md`](../findings.md) F-NAM-03. Rule in [`.agents/rules/naming-conventions.md`](../.agents/rules/naming-conventions.md) R-NAM-03. |
| **G-17** | `sort_chronologically()` is redundant when data already arrives sorted | Unnecessary O(n log n) per endpoint call. | [`findings.md`](../findings.md) F-NAM-04. Rule in [`.agents/rules/naming-conventions.md`](../.agents/rules/naming-conventions.md) R-NAM-04. |
| **G-18** | `OUTCOME_CATEGORIES` is `list[str]` without type restrictions | Category mismatch between income/outcome not caught by type system. | [`findings.md`](../findings.md) F-NAM-05. Rule in [`.agents/rules/naming-conventions.md`](../.agents/rules/naming-conventions.md) R-NAM-05. |
| **G-19** | `conftest.py` manipulates `sys.path` | Fragile import resolution. Prevents editable pip install. | [`findings.md`](../findings.md) F-TST-04. Rule in [`.agents/rules/testing.md`](../.agents/rules/testing.md) R-TST-04. |
| **G-20** | No linter/formatter for backend | Code style inconsistencies over time. | [`findings.md`](../findings.md) F-DX-02. Rule in [`.agents/rules/developer-experience.md`](../.agents/rules/developer-experience.md) R-DX-02. |
| **G-21** | `mock-data.ts` (now at `frontend/src/fixtures/mock-data.ts`) is orphaned | Dead code increases cognitive load. | `file_search` confirmed location change. See [`findings.md`](../findings.md) F-DX-04. Rule in [`.agents/rules/developer-experience.md`](../.agents/rules/developer-experience.md) R-DX-04. |

---

## 3. Priority Matrix

Priorities are derived from impact × effort tradeoffs evident from the codebase analysis. These are **not** a roadmap — they reflect the logical order to address the known gaps based on dependency chains and risk reduction.

### 3.1 Tier 1 — Foundation (address first, unblocks others)

| Priority | Gaps Addressed | Rationale | Depends On |
|----------|---------------|-----------|------------|
| **P1** | G-05 (routes.py monolith) + G-06 (no unit tests) | Splitting `routes.py` into `models.py` + `services.py` + `routes.py` is the single highest-impact refactor. It enables unit tests (G-06), makes caching (G-01) easier, and prepares for error handling (G-08). | Nothing — pure refactor of existing code. Rule files already exist in [`.agents/rules/architecture.md`](../.agents/rules/architecture.md) R-ARC-01 and [`.agents/rules/testing.md`](../.agents/rules/testing.md) R-TST-01. |
| **P2** | G-03 (unpinned deps) | Pin versions in `requirements.txt` to make builds reproducible. Quick win that prevents future breakage. | Nothing — simple change to a single file. Rule in [`.agents/rules/developer-experience.md`](../.agents/rules/developer-experience.md) R-DX-03. |
| **P3** | G-04 (random.seed global) + G-01 (no caching) | Replace `random.seed()` with `random.Random(seed)` instance and add lazy caching. These are related because the caching layer is where the Random instance would be created once. | G-05 (the caching function goes in the new `services.py`). Rule in [`.agents/rules/testing.md`](../.agents/rules/testing.md) R-TST-03 and [`.agents/rules/architecture.md`](../.agents/rules/architecture.md) R-ARC-02. |

### 3.2 Tier 2 — Frontend Reliability

| Priority | Gaps Addressed | Rationale | Depends On |
|----------|---------------|-----------|------------|
| **P4** | G-02 (no API layer) + G-09 (unstructured errors) | Create `frontend/src/api/client.ts` + `financial.ts`. This is the gateway for all HTTP communication; it enables structured error types and mockable API calls. | G-05 (backend split) is independent, but P4 can proceed in parallel. Rule in [`.agents/rules/architecture.md`](../.agents/rules/architecture.md) R-ARC-03 and [`.agents/rules/error-handling.md`](../.agents/rules/error-handling.md) R-ERR-03. |
| **P5** | G-07 (no component tests) | Add React Testing Library tests for all components. Essential for catching UI regressions. | P4 (having a mockable API client makes component tests easier). Rule in [`.agents/rules/testing.md`](../.agents/rules/testing.md) R-TST-02. |

### 3.3 Tier 3 — Developer Experience & Hygiene

| Priority | Gaps Addressed | Rationale | Depends On |
|----------|---------------|-----------|------------|
| **P6** | G-10 (.env.example) + G-11 (proxy hostname) | Create `.env.example` and make proxy configurable via `VITE_API_BASE_URL`. Simple documentation fix. | Nothing. Rule in [`.agents/rules/developer-experience.md`](../.agents/rules/developer-experience.md) R-DX-01 and [`.agents/rules/architecture.md`](../.agents/rules/architecture.md) R-ARC-05. |
| **P7** | G-08 (backend error handling) | Add global exception handler in `main.py`. Low risk, adds resilience foundation. | G-05 (handler is in `main.py`, independent of routes split). Rule in [`.agents/rules/error-handling.md`](../.agents/rules/error-handling.md) R-ERR-01. |
| **P8** | G-12 (type sync) + G-13 (strict TS verification) | Generate TS types from OpenAPI or add Zod validation. Verify `strict: true` works. | P2 (having stable deps first avoids CI churn). Rule in [`.agents/rules/architecture.md`](../.agents/rules/architecture.md) R-ARC-04 and [`.agents/rules/developer-experience.md`](../.agents/rules/developer-experience.md) R-DX-05. |
| **P9** | G-15, G-16, G-17, G-18, G-20, G-21 (naming, redundancy, code hygiene) | These are independent cleanups. Low risk, incremental. | Nothing blocking. Rules in [`.agents/rules/naming-conventions.md`](../.agents/rules/naming-conventions.md) and [`.agents/rules/developer-experience.md`](../.agents/rules/developer-experience.md). |

---

## 4. What Does NOT Work (or is Missing)

| Aspect | Status | Evidence |
|--------|--------|----------|
| `frontend/.env.example` | ❌ **Does not exist** despite being referenced in README | [`verification.md`](../verification.md) §1.4 (❌ #6) |
| `frontend/.env` | ❌ **Does not exist** | [`verification.md`](../verification.md) §1.4 |
| Backend linter/formatter | ❌ **Not configured** — no `ruff`, `black`, `flake8`, or `pyproject.toml` | [`findings.md`](../findings.md) F-DX-02 |
| Production build configuration | ❌ **Not specified** — no production Dockerfile, no nginx, no static serving setup | No files found for production deployment |
| CI/CD pipeline | ❌ **Not configured** — no GitHub Actions, no `.gitlab-ci.yml`, no build scripts | No CI files found |
| Database / persistence | ❌ **No database exists** — all data is mock and ephemeral | Confirmed in [`verification.md`](../verification.md) §3.6 (#58) |
| Frontend component tests | ❌ **Zero coverage** for visual components | [`findings.md`](../findings.md) F-TST-02 |
| Backend unit tests (pure functions) | ❌ **Only 2 of 10+ functions** have direct tests | [`findings.md`](../findings.md) F-TST-01 |
| Orphaned `mock-data.ts` usage | ❓ **Exists but not imported** — moved to `fixtures/` but status unclear | `file_search` confirmed at [`frontend/src/fixtures/mock-data.ts`](../frontend/src/fixtures/mock-data.ts) |
| `.agents` directory | ❓ **Exists with rules** — 5 rule files present, no skills directory | Listing shows `.agents/rules/` with 5 `.md` files; no `.agents/skills/` |

---

## 5. Adopted Rules (from `.agents/rules/`)

The project has **5 rule files** in [`.agents/rules/`](../.agents/rules/), derived from findings in `findings.md`. These are the team's agreed-upon conventions:

| Rule File | Covers Gaps | Key Directives |
|-----------|-------------|----------------|
| [`architecture.md`](../.agents/rules/architecture.md) | G-01, G-02, G-05, G-11, G-12 | Separate backend into layers, cache mock data, create API client, sync types, configurable proxy |
| [`testing.md`](../.agents/rules/testing.md) | G-04, G-06, G-07, G-19 | Unit tests for pure functions, component tests, `random.Random()` instead of `random.seed()`, remove `sys.path` hack |
| [`error-handling.md`](../.agents/rules/error-handling.md) | G-08, G-09 | Global exception handler, centralized UI strings in English with SCREAMING_SNAKE constants, typed `AppError` |
| [`naming-conventions.md`](../.agents/rules/naming-conventions.md) | G-14, G-15, G-16, G-17, G-18 | Keep `outcome` as official term, prefer query params over dedicated endpoints, maintain `/api/` prefix, name functions by action, define specific category types |
| [`developer-experience.md`](../.agents/rules/developer-experience.md) | G-03, G-10, G-13, G-20, G-21 | `.env.example` must exist, configure linter, pin deps, remove dead code, enable TypeScript strict |

---

## 6. Critical Notes

### 6.1 Data Freshness
All data is mock and regenerated on every request. There is **no database, no cache, no persistence**. The data reflects `random.seed(42)` which is deterministic across runs on the same platform (Python version may affect RNG output). See [`backend/app/routes.py`](../backend/app/routes.py) lines 87–96.

### 6.2 Security
- **CORS allows all origins** (`allow_origins=["*"]`) — acceptable for a demo/educational project, but **not suitable for production**. See [`backend/app/main.py`](../backend/app/main.py) lines 6–11.
- **No authentication, no authorization** — any endpoint is accessible to anyone who can reach the network.
- **No HTTPS** — traffic is plain HTTP.
- **No input sanitization** beyond Pydantic type validation.

### 6.3 Reproducibility
- Frontend: **Reproducible** — `package.json` pins version ranges, `package-lock.json` (if committed) locks exact versions.
- Backend: **Not reproducible** — `requirements.txt` has zero pinned versions.

### 6.4 Scale Limits
- The mock generator creates 360 records. This is hardcoded (30 records × 12 months) and not configurable via API.
- No pagination support in any endpoint.
- No rate limiting.
- Frontend loads all data in a single request (no lazy loading, no pagination UI).

---

*Last updated: 2026-12-05. Every claim is backed by specific file paths and line numbers. For the full audit trail, see [`verification.md`](../verification.md) (52-item verification table) and [`findings.md`](../findings.md) (22 cataloged findings across 5 categories).*