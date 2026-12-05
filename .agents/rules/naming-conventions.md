# Reglas de Naming y Convenciones

## R-NAM-01: Mantener `outcome` como término oficial para gastos, con documentación explícita

**Alcance:** `backend/app/`, `frontend/src/lib/financial-types.ts`, `frontend/src/lib/financial-utils.ts`

**Justificación:** El término `outcome` se usa consistentemente en todo el proyecto para referirse a "dinero que sale":
- [`backend/app/routes.py`](../backend/app/routes.py), línea 13: `OperationType = Literal["income", "outcome"]`
- [`frontend/src/lib/financial-types.ts`](../frontend/src/lib/financial-types.ts), línea 1: `export type OperationType = 'income' | 'outcome'`
- [`frontend/src/lib/financial-utils.ts`](../frontend/src/lib/financial-utils.ts): función `computeKPIs` usa `operation_type === "outcome"`

Aunque en terminología financiera estándar `expense` sería más preciso, el uso es 100% consistente en backend y frontend. El término `net` (usado en `MetricsSummaryItem.net`) sí es correcto financieramente.

**Guía:**
- ✅ Usar `outcome` para gastos en todo el código, manteniendo la consistencia actual.
- ✅ Documentar en el README o en un archivo `GLOSSARY.md` que `outcome` = gastos/egresos (decisión arquitectónica).
- ✅ Si en el futuro se migra a `expense`, hacerlo en un solo commit que abarque backend y frontend simultáneamente.
- ❌ No mezclar `outcome` y `expense` en el mismo código.

---

## R-NAM-02: Usar parámetros de query en vez de endpoints dedicados por tipo de negocio

**Alcance:** `backend/app/routes.py`

**Justificación:** El endpoint `/api/metrics` ya soporta filtros vía query params (`business_type`, `category`, `operation_type`, `start_date`, `end_date`). Sin embargo, existen endpoints duplicados `/api/metrics/b2b` y `/api/metrics/b2c` ([`backend/app/routes.py`](../backend/app/routes.py), líneas 362 y 378) que son equivalentes a `/api/metrics?business_type=B2B` y `/api/metrics?business_type=B2C`. El código interno en `/api/metrics/summary` ya usa `business_type` como query param (línea 276), lo que demuestra que los endpoints dedicados son redundantes.

**Guía:**
- ✅ Para filtrar por tipo de negocio, usar `/api/metrics?business_type=B2B` en lugar de `/api/metrics/b2b`.
- ✅ Si se añade un nuevo tipo de negocio en el futuro, NO crear un nuevo endpoint; solo ampliar el filtro existente.
- ❌ No crear endpoints nuevos cuyo único propósito sea prefijar un filtro.
- ⚠️ Excepción: mantener los endpoints `/b2b` y `/b2c` solo si forman parte de un contrato público publicado que no puede romperse. En ese caso, que internamente deleguen en la lógica común.

---

## R-NAM-03: Mantener el prefijo `/api/` en todos los endpoints de la API REST

**Alcance:** `backend/app/routes.py`

**Justificación:** Todos los endpoints de datos siguen el patrón `/api/metrics/...`, pero el endpoint `/health` ([`backend/app/routes.py`](../backend/app/routes.py), línea 243) no tiene el prefijo `/api/`. Esto rompe el patrón de nomenclatura y puede causar problemas con proxies o gateways que filtren por el prefijo `/api/`.

**Guía:**
- ✅ Si se desea un health check fuera del API de negocio, documentarlo con un comentario explícito en el código.
- ✅ Alternativa recomendada: renombrar a `/api/health` para mantener consistencia.
- ✅ Todos los nuevos endpoints deben comenzar con `/api/`.
- ❌ No agregar endpoints fuera del prefijo `/api/` a menos que sea un health check intencional y documentado.

---

## R-NAM-04: Nombrar las funciones según la acción que realmente ejecutan

**Alcance:** `backend/app/`

**Justificación:** La función `ensure_chronological_order` en [`backend/app/routes.py`](../backend/app/routes.py) (líneas 144–145) sugiere una "verificación" pero en realidad ejecuta un `sorted()` completo O(n log n). El nombre `ensure_*` implica una operación de validación, no de ordenamiento activo. Además, `generate_mock_movements` ya retorna datos ordenados (línea 96: `movements.sort(key=...)`), y `filter_movements` preserva el orden relativo, por lo que el ordenamiento en `build_metrics_facets` y en los endpoints es redundante.

**Guía:**
- ✅ Si la función SOLO recibe datos ya ordenados (como ocurre actualmente), reemplazar el `sorted()` por un `assert` en modo debug:
  ```python
  def assert_chronological(movements: list[FinancialMovement]) -> None:
      assert all(
          movements[i].create_date <= movements[i + 1].create_date
          for i in range(len(movements) - 1)
      ), "Movements are not in chronological order"
  ```
- ✅ Si la función debe ordenar activamente (ej. datos externos cuyo orden no está garantizado), llamarla `sort_chronologically()`.
- ✅ Toda función debe tener un nombre que describa qué hace, no qué intenta asegurar.
- ❌ No usar el prefijo `ensure_` para funciones que modifican datos en lugar de validarlos.
- 💡 **Decisión actual del proyecto:** Se renombró a `sort_chronologically()` (commit en `routes.py`). En una futura refactorización, evaluar convertirla a `assert_chronological()` para eliminar la redundancia.

---

## R-NAM-05: Definir tipos específicos para categorías de outcome separadas de income

**Alcance:** `backend/app/models.py`, `backend/app/services.py`

**Justificación:** La constante `OUTCOME_CATEGORIES = ["suppliers", "operational", "administrative", "others"]` en [`backend/app/routes.py`](../backend/app/routes.py) (línea 18) es una lista `list[str]` sin tipo Literal que restrinja sus valores. La categoría `"sales"` (usada solo para income según línea 73: `if operation_type == "income": category = "sales"`) está incluida en el tipo genérico `Category` (línea 14), pero no hay una comprobación de tipos que impida asignar `"sales"` a un outcome.

**Guía:**
- ✅ Definir un tipo `OutcomeCategory` separado de `Category` (income puede usar `IncomeCategory` si aplica).
- ✅ La función de generación de datos debe usar tipos específicos para evitar mezclas imposibles de negocio.
- ✅ Usar `TypedDict` o `TypeGuard` para comprobaciones de tipo en tiempo de desarrollo.
- ❌ No permitir que `OUTCOME_CATEGORIES` sea solo `list[str]` sin restricción de tipo.