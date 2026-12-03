# Auditoría Exhaustiva del Repositorio

> **Proyecto:** `ai-eng-financial-dashboard-context-project`
> **Fecha de auditoría:** 2026-12-03
> **Propósito:** Verificación literal de cada afirmación contra el código fuente real, sin asumir ni inventar nada.

---

## 1. Instrucciones de Ejecución

### 1.1 Levantar el proyecto completo (frontend + backend)

```bash
docker compose up --build
```

**Respaldado por:** [`docker-compose.yml`](./docker-compose.yml) (líneas 1-19)

### 1.2 Puertos reales y URLs

| Servicio  | Puerto | URL                                    | Respaldado por                                                                 |
|-----------|--------|----------------------------------------|---------------------------------------------------------------------------------|
| Frontend  | `5173` | `http://localhost:5173`                | [`docker-compose.yml`](./docker-compose.yml) línea 8: `"5173:5173"`            |
| Backend   | `8000` | `http://localhost:8000`                | [`docker-compose.yml`](./docker-compose.yml) línea 16: `"8000:8000"`           |
| Backend (debug) | `5678` | — (debugpy interno)                | [`docker-compose.yml`](./docker-compose.yml) línea 17: `"5678:5678"`           |
| API Docs  | `8000` | `http://localhost:8000/docs`           | Generado automáticamente por FastAPI (no requiere ruta explícita en rutas.py)  |

**Verificación del puerto frontend en código:**
- [`frontend/Dockerfile`](./frontend/Dockerfile) línea 12: `EXPOSE 5173`
- [`frontend/Dockerfile`](./frontend/Dockerfile) línea 14: `CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]`

**Verificación del puerto backend en código:**
- [`backend/Dockerfile`](./backend/Dockerfile) línea 9: `EXPOSE 8000 5678`
- [`backend/Dockerfile`](./backend/Dockerfile) línea 11: `CMD ["python", "-m", "debugpy", "--listen", "0.0.0.0:5678", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]`

### 1.3 Proxy de Vite (comunicación frontend ↔ backend)

El frontend en desarrollo usa el proxy integrado de Vite. Definido en:
- [`frontend/vite.config.ts`](./frontend/vite.config.ts) líneas 11-15:
  ```ts
  proxy: {
    "/api": {
      target: "http://backend:8000",
      changeOrigin: true,
    },
  },
  ```

Esto significa que cualquier petición a `/api/*` desde el frontend (en el navegador, puerto 5173) se redirige automáticamente a `http://backend:8000/api/*` **dentro de la red de Docker**.

### 1.4 Variable de entorno `VITE_API_BASE_URL`

- El código [`frontend/src/App.tsx`](./frontend/src/App.tsx) línea 13 usa:
  ```ts
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
  ```
- **No existe** el archivo `frontend/.env.example` en el repositorio (verificado con `file_search`).
- **No existe** el archivo `frontend/.env` en el repositorio.
- El README menciona `frontend/.env.example` pero el archivo no está presente en el código fuente.

### 1.5 Cómo ejecutar pruebas (tests)

#### Backend (Python / pytest)
```bash
cd backend
pip install -r requirements.txt
pytest
```
O via Docker:
```bash
docker compose run --rm backend pytest
```

**Respaldado por:**
- [`backend/requirements.txt`](./backend/requirements.txt): incluye `pytest`, `pytest-cov`, `httpx`
- [`backend/tests/conftest.py`](./backend/tests/conftest.py): configuración de import paths
- [`backend/tests/test_routes.py`](./backend/tests/test_routes.py): 9 tests funcionales

#### Frontend (Vitest)
```bash
cd frontend
npm install
npm run test
```

**Respaldado por:**
- [`frontend/package.json`](./frontend/package.json) líneas 10-13: scripts `test`, `test:watch`, `test:coverage`
- [`frontend/src/lib/financial-utils.test.ts`](./frontend/src/lib/financial-utils.test.ts): tests unitarios con Vitest

---

## 2. Resumen del Proyecto

### 2.1 ¿Qué hace la aplicación?

Es un **dashboard financiero** que muestra métricas de ingresos (`income`) y gastos (`outcome`) de una empresa simulada, con datos mock generados aleatoriamente. Incluye:

- **Indicadores clave (KPI)**: ingreso total, gasto total, ganancia neta, margen de ganancia.
- **Gráficos**: evolución mensual de ingresos vs. gastos (líneas) y margen de ganancia porcentual.
- **Segmentación**: los datos se pueden filtrar por tipo de negocio (`B2B`/`B2C`), categoría, tipo de operación y rango de fechas.

### 2.2 Componentes y conectividad

```
Frontend (React + TypeScript + Vite)
  Puerto: 5173
  ├── src/App.tsx → Llama a GET /api/metrics
  ├── src/lib/financial-utils.ts → computeKPIs(), computeMonthlyData()
  ├── src/components/dashboard/kpi-row.tsx → 4 KPICard
  ├── src/components/dashboard/income-outcome-chart.tsx → Gráfico Recharts
  ├── src/components/dashboard/profit-percent-chart.tsx → Gráfico Recharts
  └── Proxy Vite: /api → http://backend:8000

Backend (FastAPI + Python 3.13)
  Puerto: 8000
  ├── app/main.py → Crea la app FastAPI, añade CORS, incluye router
  ├── app/routes.py → Define 9 endpoints REST
  │   ├── GET /health → {"status": "ok"}
  │   ├── GET /api/metrics → lista de movimientos financieros
  │   ├── GET /api/metrics/facets → metadatos (tipos, categorías, fechas)
  │   ├── GET /api/metrics/summary → agrupado por día/semana/mes
  │   ├── GET /api/metrics/categories/top → top categorías por operación
  │   ├── GET /api/metrics/comparison → comparativa período actual vs anterior
  │   ├── GET /api/metrics/alerts → alertas de gastos anómalos
  │   ├── GET /api/metrics/b2b → solo registros B2B
  │   └── GET /api/metrics/b2c → solo registros B2C
  └── app/__init__.py → Marca el directorio como paquete Python
```

### 2.3 Stack tecnológico exacto

| Capa       | Tecnología                        | Versión                           | Archivo de referencia                         |
|------------|-----------------------------------|-----------------------------------|------------------------------------------------|
| Frontend   | React                             | ^19.2.4                          | [`frontend/package.json`](./frontend/package.json) |
| Frontend   | TypeScript                        | ~6.0.2                           | [`frontend/package.json`](./frontend/package.json) |
| Frontend   | Vite                              | ^8.0.4                           | [`frontend/package.json`](./frontend/package.json) |
| Frontend   | Tailwind CSS                      | ^4.2.2                           | [`frontend/package.json`](./frontend/package.json) |
| Frontend   | Recharts                          | ^3.8.1                           | [`frontend/package.json`](./frontend/package.json) |
| Frontend   | Vitest                            | ^4.1.4                           | [`frontend/package.json`](./frontend/package.json) |
| Frontend   | Node.js (imagen Docker)           | 24-alpine                        | [`frontend/Dockerfile`](./frontend/Dockerfile)   |
| Backend    | Python                            | 3.13-slim                        | [`backend/Dockerfile`](./backend/Dockerfile)     |
| Backend    | FastAPI                           | (versión implícita en requirements.txt, sin fijar) | [`backend/requirements.txt`](./backend/requirements.txt) |
| Backend    | uvicorn                           | (sin fijar)                      | [`backend/requirements.txt`](./backend/requirements.txt) |
| Backend    | debugpy                           | (sin fijar)                      | [`backend/requirements.txt`](./backend/requirements.txt) |
| Backend    | pytest / httpx                    | (sin fijar)                      | [`backend/requirements.txt`](./backend/requirements.txt) |
| Orquest.   | Docker Compose                    | (versión implícita)              | [`docker-compose.yml`](./docker-compose.yml)     |

---

## 3. Tabla / Rastro de Verificación (✅ / ❌ / ❓)

Cada afirmación sobre el proyecto se clasifica según su respaldo en el código fuente.

### 3.1 Configuración y despliegue

| # | Afirmación | Estado | Evidencia |
|---|-----------|--------|-----------|
| 1 | El frontend se ejecuta en el puerto 5173 | ✅ Verificado | [`docker-compose.yml`](./docker-compose.yml) línea 8: `"5173:5173"`; [`frontend/Dockerfile`](./frontend/Dockerfile) línea 12: `EXPOSE 5173` y línea 14: `--port 5173` |
| 2 | El backend se ejecuta en el puerto 8000 | ✅ Verificado | [`docker-compose.yml`](./docker-compose.yml) línea 16: `"8000:8000"`; [`backend/Dockerfile`](./backend/Dockerfile) línea 11: `--port 8000` |
| 3 | debugpy escucha en el puerto 5678 | ✅ Verificado | [`docker-compose.yml`](./docker-compose.yml) línea 17: `"5678:5678"`; [`backend/Dockerfile`](./backend/Dockerfile) línea 11: `--listen 0.0.0.0:5678` |
| 4 | El frontend usa Node.js 24-alpine | ✅ Verificado | [`frontend/Dockerfile`](./frontend/Dockerfile) línea 1: `FROM node:24-alpine` |
| 5 | El backend usa Python 3.13-slim | ✅ Verificado | [`backend/Dockerfile`](./backend/Dockerfile) línea 1: `FROM python:3.13-slim` |
| 6 | Existe un archivo `.env.example` en frontend/ | ❌ Incorrecto | No se encuentra en el sistema de archivos. Ni `frontend/.env.example` ni `frontend/.env` existen. El README lo menciona pero el archivo no fue creado. |
| 7 | El comando `docker compose up --build` levanta ambos servicios | ✅ Verificado | [`docker-compose.yml`](./docker-compose.yml) define los servicios `frontend` y `backend` con `build` context |
| 8 | El frontend depende del backend | ✅ Verificado | [`docker-compose.yml`](./docker-compose.yml) línea 10: `depends_on: - backend` |
| 9 | El backend usa `--reload` para recarga automática | ✅ Verificado | [`backend/Dockerfile`](./backend/Dockerfile) línea 11: flag `--reload` en el comando de uvicorn |
| 10 | El frontend se monta con volumen excluyendo `node_modules` | ✅ Verificado | [`docker-compose.yml`](./docker-compose.yml) líneas 9: `volumes: - ./frontend:/app - /app/node_modules` |

### 3.2 Backend (FastAPI)

| # | Afirmación | Estado | Evidencia |
|---|-----------|--------|-----------|
| 11 | FastAPI se inicializa con título "Financial Metrics API" | ✅ Verificado | [`backend/app/main.py`](./backend/app/main.py) línea 5: `FastAPI(title="Financial Metrics API")` |
| 12 | CORS está configurado con `allow_origins=["*"]` | ✅ Verificado | [`backend/app/main.py`](./backend/app/main.py) líneas 6-11 |
| 13 | Hay 9 endpoints REST | ✅ Verificado | [`backend/app/routes.py`](./backend/app/routes.py): 9 decoradores `@router.get()` en líneas 243, 248, 262, 268, 287, 305, 342, 362, 378 |
| 14 | El endpoint `/api/metrics` devuelve 360 movimientos mock con seed=42 | ✅ Verificado | [`backend/app/routes.py`](./backend/app/routes.py) línea 257: `generate_mock_movements(seed=42)`; test en [`backend/tests/test_routes.py`](./backend/tests/test_routes.py) línea 15: `assert len(movements) == 360` |
| 15 | El endpoint `/api/metrics` acepta filtros por fecha, categoría y tipo | ✅ Verificado | [`backend/app/routes.py`](./backend/app/routes.py) líneas 249-253: parámetros `start_date`, `end_date`, `category`, `operation_type` con `Query(default=None)` |
| 16 | Los datos mock se generan con `random.seed()` determinista | ✅ Verificado | [`backend/app/routes.py`](./backend/app/routes.py) líneas 87-88 y 257: `generate_mock_movements(seed=42)` → `random.seed(seed)` |
| 17 | El endpoint `/health` retorna `{"status": "ok"}` | ✅ Verificado | [`backend/app/routes.py`](./backend/app/routes.py) línea 244-245; test en [`test_routes.py`](./backend/tests/test_routes.py) línea 28 |
| 18 | Los endpoints generan datos mock cada vez que se llaman (no hay BD) | ✅ Verificado | Cada endpoint llama `generate_mock_movements(seed=42)` — genera datos en memoria, sin persistencia |
| 19 | Hay un endpoint `/api/metrics/facets` | ✅ Verificado | [`backend/app/routes.py`](./backend/app/routes.py) línea 262: `@router.get("/api/metrics/facets")` |
| 20 | Hay un endpoint `/api/metrics/summary` | ✅ Verificado | [`backend/app/routes.py`](./backend/app/routes.py) línea 268 |
| 21 | Hay un endpoint `/api/metrics/categories/top` | ✅ Verificado | [`backend/app/routes.py`](./backend/app/routes.py) línea 287 |
| 22 | Hay un endpoint `/api/metrics/comparison` | ✅ Verificado | [`backend/app/routes.py`](./backend/app/routes.py) línea 305 |
| 23 | Hay un endpoint `/api/metrics/alerts` | ✅ Verificado | [`backend/app/routes.py`](./backend/app/routes.py) línea 342 |
| 24 | Hay un endpoint `/api/metrics/b2b` | ✅ Verificado | [`backend/app/routes.py`](./backend/app/routes.py) línea 362 |
| 25 | Hay un endpoint `/api/metrics/b2c` | ✅ Verificado | [`backend/app/routes.py`](./backend/app/routes.py) línea 378 |

### 3.3 Frontend (React + TypeScript + Vite)

| # | Afirmación | Estado | Evidencia |
|---|-----------|--------|-----------|
| 26 | El frontend está construido con React 19 y TypeScript 6 | ✅ Verificado | [`frontend/package.json`](./frontend/package.json): `"react": "^19.2.4"`, `"typescript": "~6.0.2"` |
| 27 | Usa Vite 8 como bundler | ✅ Verificado | [`frontend/package.json`](./frontend/package.json): `"vite": "^8.0.4"` |
| 28 | Usa Tailwind CSS v4 | ✅ Verificado | [`frontend/package.json`](./frontend/package.json): `"tailwindcss": "^4.2.2"`; plugin en [`vite.config.ts`](./frontend/vite.config.ts) línea 9 |
| 29 | Usa Recharts para gráficos | ✅ Verificado | [`frontend/package.json`](./frontend/package.json): `"recharts": "^3.8.1"`; importado en `income-outcome-chart.tsx` y `profit-percent-chart.tsx` |
| 30 | El proxy de Vite redirige `/api` a `http://backend:8000` | ✅ Verificado | [`frontend/vite.config.ts`](./frontend/vite.config.ts) líneas 11-15 |
| 31 | El frontend llama a `GET /api/metrics` al cargar | ✅ Verificado | [`frontend/src/App.tsx`](./frontend/src/App.tsx) línea 15: `fetch(\`${API_BASE_URL}/api/metrics\`)` |
| 32 | `App.tsx` usa 4 componentes visuales: DashboardHeader, KPIRow, IncomeOutcomeChart, ProfitPercentChart | ✅ Verificado | [`frontend/src/App.tsx`](./frontend/src/App.tsx) líneas 1-7: imports |
| 33 | `KPIRow` renderiza 4 `KPICard` (Total Income, Total Outcome, Profit, Profit Margin) | ✅ Verificado | [`frontend/src/components/dashboard/kpi-row.tsx`](./frontend/src/components/dashboard/kpi-row.tsx) líneas 13-39 |
| 34 | El frontend importa datos mock de `mock-data.ts` | ❓ Sin verificar | El archivo [`mock-data.ts`](./frontend/src/lib/mock-data.ts) existe con datos mock hardcodeados, pero **no es importado por `App.tsx`** ni por ningún otro componente actual. Es código huérfano (posiblemente para pruebas o referencia). |
| 35 | El frontend tiene modo oscuro (clase `.dark`) | ✅ Verificado | [`frontend/src/App.tsx`](./frontend/src/App.tsx) línea 40: `className="dark min-h-screen bg-background text-foreground"`; CSS en [`index.css`](./frontend/src/index.css): reglas `.dark` |
| 36 | El frontend muestra el período "2024 - Full Year" | ✅ Verificado | [`frontend/src/App.tsx`](./frontend/src/App.tsx) línea 50: `period="2024 - Full Year"`; el header lo usa como valor por defecto |
| 37 | Se usa el path alias `@/` → `./src/` | ✅ Verificado | [`frontend/vite.config.ts`](./frontend/vite.config.ts) línea 19: `alias: { "@": path.resolve(__dirname, "./src") }`; [`frontend/tsconfig.app.json`](./frontend/tsconfig.app.json) línea 9: `paths: { "@/*": ["./src/*"] }` |
| 38 | La UI usa componentes tipo shadcn/ui (Card, Skeleton) | ✅ Verificado | [`frontend/components.json`](./frontend/components.json): configuración shadcn/ui; [`frontend/src/components/ui/card.tsx`](./frontend/src/components/ui/card.tsx) y [`skeleton.tsx`](./frontend/src/components/ui/skeleton.tsx) |

### 3.4 Pruebas (Tests)

| # | Afirmación | Estado | Evidencia |
|---|-----------|--------|-----------|
| 39 | Hay 9 tests en el backend con pytest | ✅ Verificado | [`backend/tests/test_routes.py`](./backend/tests/test_routes.py): 9 funciones `test_*` |
| 40 | El backend usa `TestClient` de FastAPI | ✅ Verificado | [`backend/tests/test_routes.py`](./backend/tests/test_routes.py) línea 9: `from fastapi.testclient import TestClient` |
| 41 | El backend usa `conftest.py` para configuración de imports | ✅ Verificado | [`backend/tests/conftest.py`](./backend/tests/conftest.py) línea 5: `sys.path.insert(0, str(ROOT_DIR))` |
| 42 | El frontend usa Vitest para pruebas unitarias | ✅ Verificado | [`frontend/package.json`](./frontend/package.json): script `"test": "vitest run"` |
| 43 | Hay tests para `computeKPIs`, `computeMonthlyData`, `formatCurrency`, `formatPercent` | ✅ Verificado | [`frontend/src/lib/financial-utils.test.ts`](./frontend/src/lib/financial-utils.test.ts): 3 bloques `describe` con 4 tests |
| 44 | Los tests del backend verifican filtros combinados (categoría + tipo) | ✅ Verificado | [`backend/tests/test_routes.py`](./backend/tests/test_routes.py) líneas 77-87: `test_b2b_endpoint_combines_new_filters` |
| 45 | Los tests del backend verifican endpoints B2B y B2C | ✅ Verificado | [`backend/tests/test_routes.py`](./backend/tests/test_routes.py): `test_b2b_endpoint_only_returns_b2b_records` (línea 45) y `test_b2c_endpoint_only_returns_b2c_records` (línea 56) |

### 3.5 Documentación

| # | Afirmación | Estado | Evidencia |
|---|-----------|--------|-----------|
| 46 | Hay README en inglés | ✅ Verificado | [`README.md`](./README.md) existe |
| 47 | Hay README en español | ✅ Verificado | [`README.es.md`](./README.es.md) existe |
| 48 | Hay un archivo AGENTS.md con guías para agentes de IA | ✅ Verificado | [`AGENTS.md`](./AGENTS.md) existe |
| 49 | AGENTS.md indica buscar reglas en `./.agents/rules` | ✅ Verificado | [`AGENTS.md`](./AGENTS.md) línea 6 |
| 50 | El directorio `.agents` existe en el proyecto | ❓ Sin verificar | No se encontró en la estructura del workspace listada. Puede que no exista aún. |
| 51 | El README dice que la URL de documentación API es `http://localhost:8000/docs` | ✅ Verificado | README.md línea 50: `http://localhost:8000/docs`. Esto es correcto porque FastAPI genera `/docs` automáticamente. |
| 52 | El README dice que el frontend está en `http://localhost:5173` | ✅ Verificado | README.md línea 49. Coincide con `docker-compose.yml`. |

### 3.6 Estructura y dependencias

| # | Afirmación | Estado | Evidencia |
|---|-----------|--------|-----------|
| 53 | El backend usa `debugpy` para debugging | ✅ Verificado | [`backend/requirements.txt`](./backend/requirements.txt): `debugpy`; [`backend/Dockerfile`](./backend/Dockerfile) línea 11: `python -m debugpy --listen 0.0.0.0:5678` |
| 54 | Las dependencias del backend no tienen versiones fijas | ✅ Verificado | [`backend/requirements.txt`](./backend/requirements.txt): solo nombres de paquetes, sin versiones (`fastapi`, `uvicorn[standard]`, etc.) |
| 55 | El backend tiene un archivo `__init__.py` vacío con comentario | ✅ Verificado | [`backend/app/__init__.py`](./backend/app/__init__.py): `# Marks app as a package for imports in tests and runtime.` |
| 56 | Los datos mock del frontend (`mock-data.ts`) contienen 12 meses de 2024 | ✅ Verificado | [`frontend/src/lib/mock-data.ts`](./frontend/src/lib/mock-data.ts): registros de enero a diciembre 2024 |
| 57 | `mock-data.ts` no se usa en `App.tsx` | ✅ Verificado | [`App.tsx`](./frontend/src/App.tsx) no importa `mock-data.ts`; solo importa `financial-types.ts` y `financial-utils.ts` |
| 58 | El proyecto no tiene base de datos ni almacenamiento persistente | ✅ Verificado | No hay archivos de BD, ni ORMs, ni conexiones a DB en ningún archivo del backend |
| 59 | Los tipos financieros están definidos tanto en frontend como backend | ✅ Verificado | Backend: modelos Pydantic en [`routes.py`](./backend/app/routes.py) líneas 22-52; Frontend: interfaces en [`financial-types.ts`](./frontend/src/lib/financial-types.ts) |

---

## 4. Hallazgos y Correcciones

### Afirmaciones **incorrectas** detectadas (corregidas)

| Ítem | Afirmación inicial | Realidad | Corrección |
|------|-------------------|----------|------------|
| ❌ #6 | `frontend/.env.example` existe | No existe en el repositorio | El README lo referencia pero el archivo nunca fue creado. Se debe crear manualmente si se necesita usar `VITE_API_BASE_URL`. |
| ❓ #34 | `mock-data.ts` se usa en el frontend | El archivo existe pero **no es importado** por ningún componente activo | Es código muerto / huérfano. No afecta la funcionalidad actual. Puede haber sido para desarrollo inicial o referencia. |
| ❓ #50 | Existe el directorio `.agents` | No se encontró en el workspace listado | AGENTS.md lo referencia pero puede no haber sido creado aún en este fork. |

### Puntos ambiguos o sin verificar

| Ítem | Aspecto | Detalle |
|------|--------|---------|
| ❓ | Variable de entorno `VITE_API_BASE_URL` en producción | El frontend la usa con fallback a `""`, lo que en producción (sin proxy de Vite) requeriría definirla explícitamente. El comportamiento fuera del entorno Docker no está especificado. |
| ❓ | Versiones exactas de paquetes Python | `requirements.txt` no fija versiones, por lo que el comportamiento puede variar según cuándo se construya la imagen. |
| ❓ | Propósito del archivo `AGENTS.md` | Es una guía para agentes de IA, pero el directorio `.agents` que referencia no existe visiblemente. |
| ❓ | Los datos `mock-data.ts` del frontend (valores hardcodeados) vs los generados por backend (con seed) | Son dos fuentes de datos mock inconsistentes entre sí. El frontend actualmente consume los del backend, no los de `mock-data.ts`. |

---

*Auditoría generada el 2026-12-03. Cada afirmación está respaldada por rutas de archivo y números de línea exactos del repositorio en su estado actual.*