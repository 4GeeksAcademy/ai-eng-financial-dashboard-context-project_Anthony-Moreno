# Reglas de Arquitectura

## R-ARC-01: Separar el backend en capas con responsabilidad única

**Alcance:** `backend/app/`

**Justificación:** El archivo [`backend/app/routes.py`](../backend/app/routes.py) contiene ~395 líneas que mezclan modelos Pydantic (líneas 22–52), generación de datos mock (76–97), funciones de filtrado (99–196), detección de alertas (197–220) y definiciones de rutas (222–395). Esto viola el principio de responsabilidad única: cualquier cambio obliga a modificar el mismo archivo, aumentando conflictos de merge y dificultando el testing unitario sin levantar el servidor.

**Guía:**
- ✅ Crear `backend/app/models.py` con todos los modelos Pydantic (`FinancialMovement`, `MetricsFacets`, `MetricsSummaryItem`, `TopCategoryItem`, `MetricsComparison`, `MetricsAlert`).
- ✅ Crear `backend/app/services.py` con la lógica de negocio: `generate_mock_movements`, `filter_movements`, `filter_movements_by_date`, `summarize_movements`, `build_top_categories`, `calculate_net_value`, `detect_outcome_alerts`, `build_metrics_facets`, `ensure_chronological_order`.
- ✅ Mantener en `backend/app/routes.py` solo la definición de rutas/endpoints, importando modelos y servicios.
- ❌ No agregar nuevas funciones de negocio directamente en `routes.py`.

---

## R-ARC-02: Cachear datos mock en lugar de regenerarlos en cada request

**Alcance:** `backend/app/services.py` (o `routes.py`)

**Justificación:** Cada endpoint en [`backend/app/routes.py`](../backend/app/routes.py) (líneas 257, 264, 271, 289, 307, 344, 365, 381) llama `generate_mock_movements(seed=42)` de forma independiente. Esto significa que 8 endpoints regeneran los mismos 360 movimientos en cada request. No hay caché ni estado compartido. Además, `random.seed()` (línea 88) es _thread-unsafe_ en escenarios concurrentes.

**Guía:**
- ✅ Implementar un mecanismo de _lazy caching_: `functools.lru_cache` o un singleton en memoria que genere los movimientos una vez por proceso.
- ✅ Usar `random.Random(seed)` (instancia propia) en vez del módulo global `random` para ser thread-safe.
- ✅ Los endpoints deben obtener los movimientos desde una única fuente (ej. una función `get_movements()` con caché).
- ❌ No usar `random.seed()` global en ninguna función del proyecto.
- ❌ No llamar a generadores de datos mock dentro de cada endpoint.

---

## R-ARC-03: Centralizar las llamadas HTTP del frontend en una capa API

**Alcance:** `frontend/src/`

**Justificación:** La función `fetchFinancialData()` está definida directamente en [`frontend/src/App.tsx`](../frontend/src/App.tsx) (líneas 13–19) y llama a `fetch()` sin abstracción. No existe un módulo `api/client.ts` o similar. Esto mezcla lógica de red con lógica de UI, dificulta el testing y hace que cualquier cambio en la URL base o headers requiera modificar `App.tsx`.

**Guía:**
- ✅ Crear `frontend/src/api/client.ts` con un wrapper de `fetch` que incluya timeout, headers por defecto (Content-Type, Accept) y manejo centralizado de errores.
- ✅ Crear `frontend/src/api/financial.ts` con funciones específicas: `getMetrics()`, `getSummary()`, `getFacets()`, `getAlerts()`, etc.
- ✅ `App.tsx` debe importar estas funciones, no usar `fetch()` directamente.
- ✅ El wrapper debe lanzar errores tipados (`AppError`) para que los componentes puedan reaccionar según el tipo de error.
- ❌ No definir llamadas `fetch()` dentro de componentes React.

---

## R-ARC-04: Sincronizar los tipos de datos entre backend y frontend

**Alcance:** `backend/app/models.py` ↔ `frontend/src/lib/financial-types.ts`

**Justificación:** La interfaz `FinancialMovement` en TypeScript ([`frontend/src/lib/financial-types.ts`](../frontend/src/lib/financial-types.ts), líneas 1–21) y el modelo Pydantic `FinancialMovement` en Python ([`backend/app/routes.py`](../backend/app/routes.py), líneas 22–30) definen los mismos campos manualmente. No hay un generador de tipos compartido ni un contrato OpenAPI que los sincronice. Si se añade un campo en el backend y no se actualiza el frontend, el tipo TypeScript queda desactualizado sin que el compilador lo detecte.

**Guía:**
- ✅ Generar los tipos TypeScript a partir del esquema OpenAPI de FastAPI usando `openapi-typescript` o `zod`.
- ✅ Alternativa: añadir un test de integración en el frontend que valide que la respuesta de `/api/metrics` cumple con `FinancialMovement` usando Zod.
- ✅ Si se mantienen a mano, documentar ambos tipos en un solo lugar y verificar consistencia en CI.
- ❌ No añadir campos en un lado sin actualizar el otro simultáneamente.

---

## R-ARC-05: Hacer el proxy de Vite configurable mediante variable de entorno

**Alcance:** `frontend/vite.config.ts`, `frontend/.env.example`

**Justificación:** El proxy de desarrollo en [`frontend/vite.config.ts`](../frontend/vite.config.ts) (líneas 12–13) apunta a `http://backend:8000`, que solo funciona dentro de la red de Docker Compose. No funciona en desarrollo local sin Docker. Aunque `VITE_API_BASE_URL` existe en `App.tsx`, no hay un `.env.example` que documente su uso (verificado en `verification.md` sección 1.4).

**Guía:**
- ✅ Usar `VITE_API_BASE_URL` con valor por defecto condicional: si está en Docker usar `backend:8000`, si no usar `localhost:8000`.
- ✅ Crear `frontend/.env.example` con la variable documentada y su valor por defecto.
- ✅ Documentar ambos modos de ejecución (con y sin Docker) en el README.
- ❌ No hardcodear la URL del backend en `vite.config.ts` sin alternativa configurable.