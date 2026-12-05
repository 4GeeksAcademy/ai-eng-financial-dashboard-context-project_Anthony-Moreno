# Technology Stack

> **Source of truth:** All versions, dependencies, and infrastructure details below are extracted directly from configuration files in this repository. Version specifiers (e.g. `^19.2.4`, `~6.0.2`) are copied verbatim from their source files. Claims without a file reference are explicitly marked as **UNSUPPORTED**.

---

## 1. Frontend Stack

### 1.1 Languages & Runtimes

| Technology | Version / Specifier | Source File |
|-----------|-------------------|-------------|
| Node.js (runtime) | `24-alpine` (Docker base image) | [`frontend/Dockerfile`](../frontend/Dockerfile) line 1: `FROM node:24-alpine` |
| TypeScript | `~6.0.2` | [`frontend/package.json`](../frontend/package.json) line under `devDependencies` |
| React | `^19.2.4` | [`frontend/package.json`](../frontend/package.json) line under `dependencies` |
| React DOM | `^19.2.4` | [`frontend/package.json`](../frontend/package.json) line under `dependencies` |

### 1.2 Build & Dev Tooling

| Tool | Version / Specifier | Purpose | Source File |
|------|-------------------|---------|-------------|
| Vite | `^8.0.4` | Web bundler & dev server with hot-reload | [`frontend/package.json`](../frontend/package.json) |
| `@vitejs/plugin-react` | `^6.0.1` | React plugin for Vite | [`frontend/package.json`](../frontend/package.json) |
| `@tailwindcss/vite` | `^4.2.2` | Tailwind CSS Vite plugin | [`frontend/package.json`](../frontend/package.json) |
| TypeScript Compiler | `~6.0.2` | Type checking via `tsc -b` | [`frontend/package.json`](../frontend/package.json) script: `"build": "tsc -b && vite build"` |
| ESLint | `^9.39.4` | Code linting | [`frontend/package.json`](../frontend/package.json), configured in [`frontend/eslint.config.js`](../frontend/eslint.config.js) |
| `typescript-eslint` | `^8.58.0` | TypeScript rules for ESLint | [`frontend/package.json`](../frontend/package.json) |
| PostCSS | `^8.5.9` | CSS post-processor (required by Tailwind) | [`frontend/package.json`](../frontend/package.json) |
| Autoprefixer | `^10.4.27` | Vendor prefix injection for CSS | [`frontend/package.json`](../frontend/package.json) |
| Node types | `^24.12.2` | TypeScript type definitions for Node | [`frontend/package.json`](../frontend/package.json) |

### 1.3 Runtime Dependencies (Production)

| Package | Version / Specifier | Purpose | Source |
|---------|-------------------|---------|--------|
| `react` | `^19.2.4` | UI framework | [`frontend/package.json`](../frontend/package.json) |
| `react-dom` | `^19.2.4` | DOM rendering | [`frontend/package.json`](../frontend/package.json) |
| `recharts` | `^3.8.1` | Charting library (line charts, tooltips, grid) | [`frontend/package.json`](../frontend/package.json); imported in [`income-outcome-chart.tsx`](../frontend/src/components/dashboard/income-outcome-chart.tsx) and [`profit-percent-chart.tsx`](../frontend/src/components/dashboard/profit-percent-chart.tsx) |
| `lucide-react` | `^1.8.0` | Icon library (TrendingUp, DollarSign, etc.) | [`frontend/package.json`](../frontend/package.json); imported in [`kpi-row.tsx`](../frontend/src/components/dashboard/kpi-row.tsx) line 5 |
| `class-variance-authority` | `^0.7.1` | CSS class variance utility (shadcn/ui dependency) | [`frontend/package.json`](../frontend/package.json) |
| `clsx` | `^2.1.1` | Class name concatenation | [`frontend/package.json`](../frontend/package.json) |
| `tailwind-merge` | `^3.5.0` | Tailwind class merge (used in `cn()` utility) | [`frontend/package.json`](../frontend/package.json); [`frontend/src/lib/utils.ts`](../frontend/src/lib/utils.ts) lines 4–5 |

### 1.4 Dev Dependencies (Testing & Linting)

| Package | Version / Specifier | Purpose | Source |
|---------|-------------------|---------|--------|
| `vitest` | `^4.1.4` | Unit test runner | [`frontend/package.json`](../frontend/package.json); used in [`financial-utils.test.ts`](../frontend/src/lib/financial-utils.test.ts) |
| `@vitest/coverage-v8` | `^4.1.4` | Code coverage reporter | [`frontend/package.json`](../frontend/package.json) |
| `globals` | `^17.4.0` | Global variable definitions for ESLint | [`frontend/package.json`](../frontend/package.json) |
| `eslint-plugin-react-hooks` | `^7.0.1` | React Hooks rules for ESLint | [`frontend/package.json`](../frontend/package.json) |
| `eslint-plugin-react-refresh` | `^0.5.2` | React Refresh rules for ESLint | [`frontend/package.json`](../frontend/package.json) |
| `@types/react` | `^19.2.14` | TypeScript types for React | [`frontend/package.json`](../frontend/package.json) |
| `@types/react-dom` | `^19.2.3` | TypeScript types for React DOM | [`frontend/package.json`](../frontend/package.json) |

### 1.5 Frontend Configuration Files

| File | Role | Key Settings |
|------|------|-------------|
| [`tsconfig.json`](../frontend/tsconfig.json) | Root TS config | References `tsconfig.app.json` + `tsconfig.node.json` |
| [`tsconfig.app.json`](../frontend/tsconfig.app.json) | App TS config | `target: es2023`, `strict: true`, `paths: { "@/*": ["./src/*"] }`, JSX: `react-jsx` |
| [`tsconfig.node.json`](../frontend/tsconfig.node.json) | Node TS config | `target: es2023`, `strict: true`, `types: ["node"]` |
| [`vite.config.ts`](../frontend/vite.config.ts) | Vite config | Plugins: react, tailwindcss. Proxy: `/api` → `http://backend:8000`. Alias: `@/` → `./src/` |
| [`eslint.config.js`](../frontend/eslint.config.js) | ESLint config | TypeScript + React hooks + React refresh rules |
| [`components.json`](../frontend/components.json) | shadcn/ui config | Style: `new-york`, base color: `zinc`, aliases for components/utils/ui/lib/hooks |
| [`index.html`](../frontend/index.html) | Entry HTML | `lang="en"`, loads `/src/main.tsx` |

---

## 2. Backend Stack

### 2.1 Language & Runtime

| Technology | Version | Source File |
|-----------|---------|-------------|
| Python | `3.13-slim` (Docker base image) | [`backend/Dockerfile`](../backend/Dockerfile) line 1: `FROM python:3.13-slim` |
| ASGI Server | uvicorn (via `uvicorn[standard]`) | [`backend/requirements.txt`](../backend/requirements.txt); [`backend/Dockerfile`](../backend/Dockerfile) line 11: `-m uvicorn` |

### 2.2 Python Dependencies

All dependencies are **unpinned** (no version specifiers). This is a known risk — see `current-status.md` for details.

| Package | Required By | Purpose | Source |
|---------|-------------|---------|--------|
| `fastapi` | `requirements.txt` | Web framework (creates the API app, router, request handling) | [`backend/requirements.txt`](../backend/requirements.txt); [`backend/app/main.py`](../backend/app/main.py) line 5 |
| `uvicorn[standard]` | `requirements.txt` | ASGI server to serve FastAPI | [`backend/requirements.txt`](../backend/requirements.txt) |
| `debugpy` | `requirements.txt` | Debug adapter (listens on port 5678 for remote debugging) | [`backend/requirements.txt`](../backend/requirements.txt); [`backend/Dockerfile`](../backend/Dockerfile) line 11 |
| `pytest` | `requirements.txt` | Test framework | [`backend/requirements.txt`](../backend/requirements.txt); used in [`test_routes.py`](../backend/tests/test_routes.py) |
| `pytest-cov` | `requirements.txt` | Coverage reporting for pytest | [`backend/requirements.txt`](../backend/requirements.txt) |
| `httpx` | `requirements.txt` | HTTP client (used by FastAPI `TestClient`) | [`backend/requirements.txt`](../backend/requirements.txt); imported in [`test_routes.py`](../backend/tests/test_routes.py) line 10 |

### 2.3 Backend Application Files

| File | Lines | Role |
|------|-------|------|
| [`app/__init__.py`](../backend/app/__init__.py) | 1 | Package marker |
| [`app/main.py`](../backend/app/main.py) | 12 | App creation, CORS setup, router inclusion |
| [`app/routes.py`](../backend/app/routes.py) | ~395 | **Everything**: models, mock generation, business logic, endpoints |
| [`tests/conftest.py`](../backend/tests/conftest.py) | 10 | Test import path setup (`sys.path` manipulation) |
| [`tests/test_routes.py`](../backend/tests/test_routes.py) | ~95 | 9 integration tests |

### 2.4 Backend Configuration Files

| File | Role | Key Settings |
|------|------|-------------|
| [`requirements.txt`](../backend/requirements.txt) | Dependencies | 6 unpinned packages |
| [`Dockerfile`](../backend/Dockerfile) | Container image | Python 3.13-slim, exposes 8000 + 5678, runs debugpy + uvicorn with `--reload` |

---

## 3. Infrastructure & Orchestration

### 3.1 Docker Services

Defined in [`docker-compose.yml`](../docker-compose.yml) (19 lines):

| Service | Build Context | Ports | Volumes | Dependencies |
|---------|--------------|-------|---------|-------------|
| **frontend** | `./frontend` | `5173:5173` | `./frontend:/app` (bind mount), `/app/node_modules` (anonymous) | `depends_on: backend` |
| **backend** | `./backend` | `8000:8000`, `5678:5678` | `./backend:/app` (bind mount) | — |

### 3.2 Dockerfiles

- **Frontend Dockerfile:** [`frontend/Dockerfile`](../frontend/Dockerfile) — `node:24-alpine`, `npm install`, `npm run dev -- --host 0.0.0.0 --port 5173`
- **Backend Dockerfile:** [`backend/Dockerfile`](../backend/Dockerfile) — `python:3.13-slim`, `pip install`, runs via `debugpy` + `uvicorn` with `--reload`

### 3.3 Network Architecture

```
Host machine
  │
  ├─ http://localhost:5173 ──→ Docker frontend:5173
  │                              │
  │                              └─ /api/* → Vite proxy → http://backend:8000
  │                                                             │
  └─ http://localhost:8000 ──→ Docker backend:8000
                                                              
  └─ (debug) localhost:5678 ──→ Docker backend:5678 (debugpy)
```

Source: [`docker-compose.yml`](../docker-compose.yml) lines 6–19, [`frontend/vite.config.ts`](../frontend/vite.config.ts) lines 11–15.

---

## 4. Testing Stack

### 4.1 Backend Tests
- **Framework:** pytest (with pytest-cov for coverage)
- **HTTP client:** FastAPI `TestClient` (wraps httpx)
- **Test file:** [`backend/tests/test_routes.py`](../backend/tests/test_routes.py) — 9 test functions
- **Coverage:** Tests are integration-level only (no unit tests for pure business functions)
- **Import setup:** `conftest.py` manually manipulates `sys.path` (see F-DX-02 focus)

### 4.2 Frontend Tests
- **Framework:** Vitest v4 (`^4.1.4`)
- **Test file:** [`frontend/src/lib/financial-utils.test.ts`](../frontend/src/lib/financial-utils.test.ts) — 4 tests in 3 `describe` blocks
- **Coverage:** Utility functions only (`computeKPIs`, `computeMonthlyData`, `formatCurrency`, `formatPercent`). No component, integration, or snapshot tests.
- **Coverage tool:** `@vitest/coverage-v8` installed but no coverage threshold configured

### 4.3 Known Testing Gaps
| Gap | Impact | Source |
|-----|--------|--------|
| No unit tests for backend business functions (`summarize_movements`, `build_top_categories`, `calculate_net_value`, `detect_outcome_alerts`, `build_metrics_facets`) | Business logic changes only tested via endpoint integration | [`findings.md`](../findings.md) F-TST-01 |
| No frontend component tests (visual components untested) | UI regressions not caught | [`findings.md`](../findings.md) F-TST-02 |
| `random.seed()` global is thread-unsafe | Non-deterministic if tests are parallelized | [`findings.md`](../findings.md) F-TST-03 |
| `conftest.py` modifies `sys.path` | Fragile import resolution | [`findings.md`](../findings.md) F-TST-04 |

---

## 5. shadcn/ui Integration

The project uses [shadcn/ui](https://ui.shadcn.com/) components, configured in [`frontend/components.json`](../frontend/components.json):

| Component | Source File | Notes |
|-----------|-------------|-------|
| `Card` | [`frontend/src/components/ui/card.tsx`](../frontend/src/components/ui/card.tsx) | Exports `Card`, `CardContent`, `CardHeader`, `CardTitle`, `CardDescription`, `CardAction` |
| `Skeleton` | [`frontend/src/components/ui/skeleton.tsx`](../frontend/src/components/ui/skeleton.tsx) | Loading placeholder with `animate-pulse` |

The utility function `cn()` in [`frontend/src/lib/utils.ts`](../frontend/src/lib/utils.ts) combines `clsx` and `tailwind-merge` for Tailwind-aware class merging, following shadcn/ui conventions.

---

## 6. Styling & Design

- **CSS Framework:** Tailwind CSS v4 (`^4.2.2`) via `@tailwindcss/vite` plugin
- **Design Tokens:** CSS custom properties in OKLCH color space defined in [`frontend/src/index.css`](../frontend/src/index.css) — ~60+ variables covering background, foreground, card, destructive, chart colors, badges, and spacing
- **Dark Mode:** Toggled via `.dark` class on `<main>` element, with `@custom-variant dark` Tailwind directive
- **Typography:** System font stack (browser default), `tracking-tight` on heading
- **Charts:** Custom-tooltipped Recharts `LineChart` with `CartesianGrid`, `XAxis`/`YAxis`, `Tooltip`, `Legend`, and `ReferenceLine` (for profit margin zero line)

---

*Last updated: 2026-12-05. All versions and dependencies extracted from actual configuration files.*