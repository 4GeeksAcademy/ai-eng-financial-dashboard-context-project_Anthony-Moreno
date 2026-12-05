# Reglas de Testing

## R-TST-01: Añadir tests unitarios para cada función pura del backend

**Alcance:** `backend/tests/`

**Justificación:** Todos los tests del backend en [`backend/tests/test_routes.py`](../backend/tests/test_routes.py) son de integración (usan `TestClient` de FastAPI). Solo `filter_movements_by_date` y `generate_mock_movements` tienen tests específicos. Funciones como `summarize_movements`, `build_top_categories`, `calculate_net_value`, `detect_outcome_alerts` y `build_metrics_facets` no tienen cobertura directa. Un bug en estas funciones solo se detectaría si un endpoint específico las usa en un escenario concreto.

**Guía:**
- ✅ Cada función pura en `services.py` debe tener al menos tres tests:
  1. **Caso nominal:** entrada típica → salida esperada.
  2. **Caso borde:** lista vacía, valores cero, fechas límite, datos nulos.
  3. **Caso de error:** parámetros inválidos, rangos sin datos.
- ✅ Los tests unitarios NO deben usar `TestClient`; deben importar directamente la función y probarla.
- ✅ Nombrar los tests con el patrón `test_<función>_<escenario>` (ej. `test_summarize_movements_empty_list`).
- ❌ No depender exclusivamente de tests de integración para cubrir funciones de negocio.

---

## R-TST-02: Añadir tests de componentes e integración en el frontend

**Alcance:** `frontend/src/`

**Justificación:** Los tests actuales del frontend en [`frontend/src/lib/financial-utils.test.ts`](../frontend/src/lib/financial-utils.test.ts) solo cubren utilidades (`computeKPIs`, `computeMonthlyData`, `formatCurrency`, `formatPercent`). No hay tests para:
- Componentes visuales (`KPICard`, `KPIRow`, `IncomeOutcomeChart`, `ProfitPercentChart`, `DashboardHeader`)
- Comportamiento asíncrono de `App.tsx` (fetch, loading, error)
- Integración entre utilidades y componentes

**Guía:**
- ✅ Añadir tests con React Testing Library + Vitest para:
  - `KPIRow`: renderizado con datos mock y en estado loading.
  - `App.tsx`: mockear `fetch` y verificar estados de carga, datos correctos y error.
  - `IncomeOutcomeChart` y `ProfitPercentChart`: snapshot con datos predecibles.
- ✅ Probar el estado vacío: componentes renderizados sin datos deben mostrar mensajes apropiados (ej. el `"No data available to display"` ya existente).
- ❌ No agregar nuevos componentes visuales sin al menos un test básico de renderizado.

---

## R-TST-03: Usar `random.Random(seed)` en lugar de `random.seed()` global

**Alcance:** `backend/app/services.py`, `backend/tests/`

**Justificación:** `random.seed(seed)` en [`backend/app/routes.py`](../backend/app/routes.py) (línea 88) modifica el estado global del módulo `random`. Si dos tests o peticiones se ejecutan concurrentemente, el estado del RNG global sería compartido produciendo datos no deterministas. Actualmente pytest corre secuencialmente, pero si se activa `pytest-xdist` para paralelización, los tests fallarían intermitentemente.

**Guía:**
- ✅ Reemplazar `random.seed(seed)` por `Random(seed)` (crear una instancia de `random.Random`).
- ✅ Pasar la instancia de `Random` como parámetro a `generate_mock_movements`.
- ✅ Los tests deben crear su propia instancia de `Random` con semilla fija.
- ❌ No usar el módulo global `random` para operaciones que requieren determinismo.

---

## R-TST-04: Eliminar la manipulación manual de `sys.path` en `conftest.py`

**Alcance:** `backend/tests/conftest.py`

**Justificación:** `conftest.py` ([`backend/tests/conftest.py`](../backend/tests/conftest.py)) añade manualmente la raíz del backend al `sys.path` para que los tests puedan importar `app.main` y `app.routes`. Modificar `sys.path` globalmente puede causar conflictos de importación y es frágil: si se mueve `conftest.py` de directorio, la ruta calculada por `parents[1]` cambia.

**Guía:**
- ✅ Crear `backend/pyproject.toml` mínimo para que el backend sea instalable como paquete editable.
- ✅ Ejecutar `pip install -e .` en el entorno de desarrollo para que los imports funcionen sin manipular `sys.path`.
- ✅ Una vez hecho, eliminar el bloque de manipulación de `sys.path` de `conftest.py`.
- ❌ No modificar `sys.path` manualmente en archivos de configuración de tests.