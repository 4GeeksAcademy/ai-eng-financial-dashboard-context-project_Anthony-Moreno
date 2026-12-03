# Hallazgos de Arquitectura, Diseño y Riesgos del Código

> **Proyecto:** `ai-eng-financial-dashboard-context-project`
> **Fecha:** 2026-12-03
> **Alcance:** Frontend (React + TypeScript + Vite) y Backend (FastAPI + Python)
> **Propósito:** Catalogar hallazgos objetivos respaldados por el código fuente, clasificados por categoría, y proponer una regla accionable por cada uno.

---

## Índice de Categorías

| Categoría               | # Hallazgos |
|-------------------------|-------------|
| [Arquitectura](#1-arquitectura) | 5           |
| [Naming y Convenciones](#2-naming-y-convenciones) | 5           |
| [Error Handling](#3-error-handling) | 3           |
| [Testing](#4-testing) | 4           |
| [Developer Experience (DX)](#5-developer-experience-dx) | 5           |

---

## 1. Arquitectura

### F-ARC-01: Toda la lógica de negocio del backend vive en un único archivo (`routes.py`)

- **Archivo:** [`backend/app/routes.py`](./backend/app/routes.py)
- **Descripción:** El archivo `routes.py` contiene ~395 líneas que mezclan:
  - Definiciones de modelos Pydantic (líneas 22–52)
  - Funciones de generación de datos mock (líneas 76–97)
  - Funciones de filtrado y transformación (líneas 99–196)
  - Lógica de detección de alertas (líneas 197–220)
  - Definiciones de rutas/endpoints (líneas 222–395)
- **Riesgo:** Sin separación en capas (controladores, servicios, repositorios), el archivo se vuelve ilegible al crecer. Cualquier cambio en un modelo o en lógica de negocio obliga a modificar el mismo archivo, aumentando conflictos de merge y dificultando el testing unitario de funciones individuales sin levantar el servidor.
- **Regla propuesta:** Dividir `routes.py` en al menos tres módulos: `models.py` (Pydantic), `services.py` (lógica de negocio: generación, filtrado, resumen, alertas) y `routes.py` (solo definición de endpoints). Cada módulo con responsabilidad única.

---

### F-ARC-02: El backend regenera datos mock en cada petición HTTP (sin caché ni estado)

- **Archivo:** [`backend/app/routes.py`](./backend/app/routes.py), líneas 257, 264, 271, 289, 307, 344, 365, 381
- **Descripción:** Cada endpoint llama `generate_mock_movements(seed=42)` de forma independiente. Esto significa que 8 endpoints diferentes regeneran los mismos 360 movimientos financieros en cada request. No hay caché, singleton, ni variable compartida entre requests.
- **Riesgo:** Escalabilidad pésima. Si un usuario carga el dashboard, el frontend dispara al menos 1 petición (`/api/metrics`), pero si en el futuro se cargan más endpoints simultáneamente, el backend recalcula los mismos datos 8 veces. Además, el uso de `random.seed()` global es _thread-unsafe_ en escenarios concurrentes (gunicorn con workers múltiples).
- **Regla propuesta:** Implementar un mecanismo de _lazy caching_ (p.ej., `lru_cache` de functools o un singleton en memoria) que genere los movimientos una sola vez por proceso y los reutilice en todas las rutas. Para concurrencia real, usar `random.Random()` con instancia propia en vez del módulo global `random`.

---

### F-ARC-03: No hay capa de abstracción de API en el frontend

- **Archivo:** [`frontend/src/App.tsx`](./frontend/src/App.tsx), líneas 13-19
- **Descripción:** La función `fetchFinancialData()` está definida en el mismo componente `App` y llama directamente a `fetch()`. No existe un módulo separado tipo `api/client.ts` o `api/financial.ts` que centralice las llamadas HTTP.
- **Riesgo:** Si en el futuro se agregan más endpoints (summary, facets, alerts), cada uno requerirá una función `fetch` duplicada o añadida al mismo componente. Esto mezcla lógica de red con lógica de UI, dificulta el testing (no se puede mockear un cliente API sin mockear `fetch` global) y hace que cualquier cambio en la URL base o headers requiera modificar `App.tsx`.
- **Regla propuesta:** Crear `frontend/src/api/client.ts` con un wrapper de `fetch` (tiempo muerto, headers por defecto, manejo de errores centralizado) y `frontend/src/api/financial.ts` con funciones específicas (`getMetrics()`, `getSummary()`, etc.). `App.tsx` solo debe importar estas funciones.

---

### F-ARC-04: El modelo de datos backend y frontend están duplicados manualmente

- **Archivo:** [`backend/app/routes.py`](./backend/app/routes.py) líneas 22-30 (Pydantic) vs [`frontend/src/lib/financial-types.ts`](./frontend/src/lib/financial-types.ts) líneas 1-21 (TypeScript)
- **Descripción:** La interfaz `FinancialMovement` en TypeScript y la clase `FinancialMovement` en Python/Pydantic definen exactamente los mismos campos (`create_date`, `amount`, `operation_type`, `category`, `business_type`), pero no hay un generador de tipos compartido ni un contrato OpenAPI que los sincronice.
- **Riesgo:** Si se añade un campo en el backend (ej. `currency`) y no se actualiza manualmente el frontend, el tipo TypeScript queda desactualizado sin que el compilador lo detecte (porque los datos llegan como `any`/`unknown` en el `fetch`). Esto introduce bugs silenciosos en tiempo de ejecución.
- **Regla propuesta:** Generar los tipos TypeScript a partir del esquema OpenAPI de FastAPI usando `openapi-typescript` o `zod`. Alternativamente, si se mantienen a mano, añadir un test de integración que valide que la respuesta del endpoint `/api/metrics` cumple con la interfaz `FinancialMovement` del frontend (snapshot test con zod).

---

### F-ARC-05: El proxy de Vite depende del nombre de servicio `backend` (acoplamiento a Docker)

- **Archivo:** [`frontend/vite.config.ts`](./frontend/vite.config.ts), líneas 12-13
  ```ts
  proxy: {
    "/api": {
      target: "http://backend:8000",
    },
  }
  ```
- **Descripción:** El proxy de desarrollo apunta a `http://backend:8000`, que es el nombre del servicio en Docker. Esto funciona dentro de la red de Docker Compose pero no en desarrollo local sin Docker (donde el backend correría en `localhost:8000`).
- **Riesgo:** Un desarrollador que quiera ejecutar el frontend fuera de Docker (ej. `npm run dev` directamente en su máquina) necesitará recordar cambiar esta URL. La variable `VITE_API_BASE_URL` existe como escape, pero no hay un `.env.example` que la documente (verificado en `verification.md`).
- **Regla propuesta:** Usar `VITE_API_BASE_URL` con valor por defecto condicional: si está en Docker usar `backend:8000`, si no usar `localhost:8000`. O crear el archivo `frontend/.env.example` faltante y documentar ambos modos de ejecución (con y sin Docker).

---

## 2. Naming y Convenciones

### F-NAM-01: Término financiero `outcome` es atípico para referirse a gastos

- **Archivos:** 
  - [`backend/app/routes.py`](./backend/app/routes.py), línea 13: `OperationType = Literal["income", "outcome"]`
  - [`frontend/src/lib/financial-types.ts`](./frontend/src/lib/financial-types.ts), línea 1: `export type OperationType = 'income' | 'outcome'`
- **Descripción:** El término `outcome` se usa en todo el código para referirse a "dinero que sale". Sin embargo, en terminología financiera estándar en inglés, `outcome` significa "resultado" o "consecuencia". Los términos correctos para gastos son `expense`, `expenditure` u `outflow`. El uso es consistente en todo el proyecto (backend y frontend), por lo que no hay contradicción interna, pero cualquier persona con background financiero encontrará confusa la nomenclatura.
- **Riesgo:** Bajo a medio. Dificulta la comunicación con stakeholders financieros y puede llevar a malentendidos en reportes. El término "net" (usado en `MetricsSummaryItem.net`) sí es correcto financieramente.
- **Regla propuesta:** Documentar en el proyecto que `outcome` es el término elegido para gastos (decisión arquitectónica). Si el proyecto crece, considerar migrar a `expense` para alinearse con estándares de la industria.

---

### F-NAM-02: El endpoint `/api/metrics` mezcla recursos y filtros en la misma URL

- **Archivo:** [`backend/app/routes.py`](./backend/app/routes.py), líneas 248, 362, 378
- **Descripción:** Los endpoints `/api/metrics/b2b` y `/api/metrics/b2c` son duplicados lógicos de `/api/metrics?business_type=B2B`. El código interno ya soporta el filtro `business_type` (usado en `/api/metrics/summary`, línea 276), pero los endpoints dedicados B2B/B2C reciben filtros adicionales sin unificarse.
- **Riesgo:** Inflación innecesaria de la API. Cada nuevo tipo de negocio requeriría un nuevo endpoint (`/api/metrics/b2b`, `/api/metrics/b2c`, `/api/metrics/b2g`, etc.) en vez de un solo parámetro `business_type`. Esto duplica código de rutas y tests.
- **Regla propuesta:** Eliminar los endpoints `/api/metrics/b2b` y `/api/metrics/b2c` y añadir el parámetro `business_type` al endpoint `/api/metrics`. Mantener los endpoints solo si son parte de un contrato público que no puede romperse.

---

### F-NAM-03: Inconsistencia de mayúsculas en nombres de endpoint (`/health` vs `/api/metrics`)

- **Archivo:** [`backend/app/routes.py`](./backend/app/routes.py), líneas 243 y 248
- **Descripción:** El endpoint `/health` no sigue el prefijo `/api/` que usan todos los demás endpoints. Es intencional (health check simple), pero rompe el patrón de nomenclatura del resto de la API.
- **Riesgo:** Bajo. Un proxy o gateway que filtre por prefijo `/api/` perdería el health check. También confunde a herramientas de documentación automática.
- **Regla propuesta:** Si se desea un health check fuera del API público, es aceptable. Documentar esta decisión en el código con un comentario. Alternativamente, renombrar a `/api/health` por consistencia.

---

### F-NAM-04: La función `ensure_chronological_order` oculta una operación costosa

- **Archivo:** [`backend/app/routes.py`](./backend/app/routes.py), líneas 144-145
  ```python
  def ensure_chronological_order(movements: list[FinancialMovement]) -> list[FinancialMovement]:
      return sorted(movements, key=lambda item: item.create_date)
  ```
- **Descripción:** La función se llama `ensure_chronological_order` pero ejecuta un `sorted()` completo O(n log n) en cada llamada. El nombre sugiere una operación de "verificación" pero en realidad recrea la lista ordenada. Además, `generate_mock_movements` ya retorna los datos ordenados (línea 96: `movements.sort(key=...)`), por lo que este ordenamiento es redundante en el caso de uso principal.
- **Riesgo:** Rendimiento degradado innecesariamente. Si esta función se usara en conjuntos de datos grandes (miles de registros), el ordenamiento repetitivo sería un cuello de botella.
- **Regla propuesta:** Renombrar a `sort_chronologically()` para reflejar su acción real, o convertirla en un `assert` que verifique que la lista ya está ordenada (disparando solo en modo debug).

---

### F-NAM-05: La variable `OUTCOME_CATEGORIES` debería ser constante con nombre completo

- **Archivo:** [`backend/app/routes.py`](./backend/app/routes.py), línea 18: `OUTCOME_CATEGORIES = ["suppliers", "operational", "administrative", "others"]`
- **Descripción:** La constante usa mayúsculas (convención correcta para constantes en Python), pero no hay un tipo Literal que restrinja sus valores. La lista incluye `"suppliers", "operational", "administrative", "others"` que no se definen como tipo `Category` explícito para el caso de "outcome", mientras que `Category` (línea 14) incluye también `"sales"`. La categoría `"sales"` no puede aparecer en `OUTCOME_CATEGORIES` según el código (línea 73: `if operation_type == "income": category = "sales"`), pero no hay una comprobación de tipos que lo garantice.
- **Riesgo:** Si alguien modifica `OUTCOME_CATEGORIES` para incluir `"sales"`, los datos generados contendrían un outcome con categoría "sales", lo cual no debería ocurrir según la lógica de negocio.
- **Regla propuesta:** Definir un tipo `OutcomeCategory` separado de `Category`, o usar `TypedDict`/`TypeGuard` para asegurar que las categorías de outcome e income no se mezclen.

---

## 3. Error Handling

### F-ERR-01: El backend no tiene manejo de errores en ningún endpoint

- **Archivo:** [`backend/app/routes.py`](./backend/app/routes.py), líneas 244-395
- **Descripción:** Ninguno de los 9 endpoints contiene bloques `try/except` ni maneja posibles excepciones. Actualmente esto es seguro porque `generate_mock_movements` es puro (no hace I/O, no tiene efectos secundarios), pero cualquier futura operación que involucre bases de datos, archivos o APIs externas fallará silenciosamente o retornará un error 500 genérico de FastAPI.
- **Riesgo:** Si el proyecto evoluciona para incluir persistencia, los errores de conexión o consulta se manifestarán como errores 500 sin información util para el cliente ni logging estructurado.
- **Regla propuesta:** Implementar un manejador global de excepciones con `@app.exception_handler` en `main.py` que registre el error y retorne una respuesta JSON con código de error apropiado. Además, envolver operaciones de I/O en try/except con logging.

---

### F-ERR-02: El mensaje de error del frontend está en español en una app en inglés

- **Archivo:** [`frontend/src/App.tsx`](./frontend/src/App.tsx), línea 33
  ```tsx
  setError("No se pudo cargar la informacion financiera. Revisa la API de backend.");
  ```
- **Descripción:** Toda la UI del dashboard está en inglés (títulos, etiquetas de ejes, tooltips, textos de ayuda del KPI). Sin embargo, el único mensaje de error visible para el usuario está en español. Además, hay una falta de ortografía: "informacion" (sin tilde).
- **Riesgo:** Bajo en funcionalidad, pero da una impresión de falta de pulido y puede confundir a usuarios internacionales. La mezcla de idiomas es inconsistente con el resto de la interfaz.
- **Regla propuesta:** Centralizar todos los strings visibles (incluyendo errores) en un archivo de constantes/localización (`frontend/src/lib/constants.ts` o similar) y mantener un solo idioma en toda la UI. Corregir la tilde en "información".

---

### F-ERR-03: No hay estados de error granular en el frontend

- **Archivo:** [`frontend/src/App.tsx`](./frontend/src/App.tsx), líneas 22-38
- **Descripción:** El estado `error` es un `string | null`, lo que solo permite guardar un mensaje de error genérico. No hay diferenciación entre:
  - Error de red (servidor caído)
  - Error HTTP (400, 500)
  - Error de parseo de datos (JSON inválido)
  - _Timeout_ de conexión
- **Riesgo:** El usuario solo recibe un mensaje genérico sin saber si el problema es temporal, si debe recargar o si es un error permanente. El desarrollador no tiene visibilidad de qué tipo de error ocurrió (no hay logging en el frontend).
- **Regla propuesta:** Crear un tipo `AppError` con `{ type: 'network' | 'server' | 'parse' | 'timeout', message: string, status?: number }` y un sistema básico de logging (console.error con estructura). Mostrar mensajes contextuales según el tipo de error.

---

## 4. Testing

### F-TST-01: No hay tests unitarios en el backend para funciones puras

- **Archivo:** [`backend/tests/test_routes.py`](./backend/tests/test_routes.py)
- **Descripción:** Todos los tests del backend son de integración (usan `TestClient` de FastAPI). No hay tests unitarios para funciones como `filter_movements()`, `summarize_movements()`, `build_top_categories()`, `calculate_net_value()`, `detect_outcome_alerts()` ni `build_metrics_facets()`. Solo `filter_movements_by_date` y `generate_mock_movements` tienen tests específicos.
- **Riesgo:** Si se refactoriza la lógica de negocio (separando `routes.py` en módulos), los tests actuales validan el comportamiento a través de los endpoints, no las funciones individuales. Esto hace que la refactorización sea más riesgosa (tests de caja negra que no cubren todos los caminos de las funciones internas). Un bug en `summarize_movements` solo se detectaría si un endpoint específico lo usa en un escenario concreto.
- **Regla propuesta:** Añadir tests unitarios (sin `TestClient`) para cada función pura en `routes.py`. Cada función debe tener tests de: caso nominal, bordes (listas vacías, valores cero, fechas límite), y casos de error.

---

### F-TST-02: Los tests del frontend solo cubren utilidades, no componentes ni integración

- **Archivo:** [`frontend/src/lib/financial-utils.test.ts`](./frontend/src/lib/financial-utils.test.ts)
- **Descripción:** Existen 4 tests que cubren `computeKPIs`, `computeMonthlyData`, `formatCurrency` y `formatPercent`. No hay tests para:
  - Componentes visuales (`KPICard`, `KPIRow`, `IncomeOutcomeChart`, `ProfitPercentChart`, `DashboardHeader`)
  - Comportamiento asíncrono de `App.tsx` (fetch, loading, error)
  - Integración entre utilidades y componentes
- **Riesgo:** Los componentes visuales pueden romperse sin que los tests lo detecten. No hay cobertura para el flujo principal de la app (carga de datos → renderizado de KPIs → renderizado de gráficos). Cualquier cambio en la estructura del JSX, en la lógica de estados (loading/error) o en el manejo de datos vacíos no está validado.
- **Regla propuesta:** Añadir tests de componentes con React Testing Library + Vitest: un test que renderice `KPIRow` con datos mock, un test que renderice `App` mockeando `fetch` (estado de carga, datos correctos, error), y un test de snapshot para los gráficos con datos predecibles.

---

### F-TST-03: Las pruebas del backend dependen de `random.seed` global, que es thread-unsafe

- **Archivo:** 
  - [`backend/app/routes.py`](./backend/app/routes.py), línea 88: `random.seed(seed)`
  - [`backend/tests/test_routes.py`](./backend/tests/test_routes.py), líneas 13, 21: `generate_mock_movements(seed=42)`
- **Descripción:** `random.seed(seed)` modifica el estado global del módulo `random`. Si dos tests (o dos peticiones) se ejecutan concurrentemente, el estado del RNG global sería compartido, produciendo datos no deterministas en pruebas paralelas. Actualmente pytest corre secuencialmente, pero si se activa `pytest-xdist` para paralelización, los tests fallarían intermitentemente.
- **Riesgo:** Los tests con semilla fija dejarían de ser deterministas si se paralelizan. Además, si en el futuro se agrega un endpoint que use `random` sin semilla (para otra funcionalidad), contaminaría el estado del RNG para las llamadas siguientes a `generate_mock_movements`.
- **Regla propuesta:** Reemplazar `random.seed(seed)` por `Random(seed)` (crear una instancia de `random.Random`) y pasarla como dependencia a `generate_mock_movements`. Así se aísla el estado del RNG.

---

### F-TST-04: `conftest.py` modifica `sys.path` globalmente

- **Archivo:** [`backend/tests/conftest.py`](./backend/tests/conftest.py)
  ```python
  ROOT_DIR = Path(__file__).resolve().parents[1]
  if str(ROOT_DIR) not in sys.path:
      sys.path.insert(0, str(ROOT_DIR))
  ```
- **Descripción:** El archivo `conftest.py` añade manualmente la raíz del backend al `sys.path` para que los tests puedan importar `app.main` y `app.routes`. Esto es necesario porque no hay `setup.py` ni `pyproject.toml` que instale el proyecto como paquete editable.
- **Riesgo:** Modificar `sys.path` globalmente puede causar conflictos de importación si hay otros proyectos con nombres de módulo idénticos en el PYTHONPATH. Además, es frágil: si se mueve `conftest.py` de directorio, la ruta calculada por `parents[1]` cambia.
- **Regla propuesta:** Crear un `pyproject.toml` mínimo con `[project]` y `[tool.setuptools.packages.find]` para que el backend sea instalable como paquete (`pip install -e .`). Eliminar la manipulación manual de `sys.path`.

---

## 5. Developer Experience (DX)

### F-DX-01: Falta `frontend/.env.example` aunque el README lo referencia

- **Archivos:**
  - [`README.md`](./README.md), línea 46: "copy `frontend/.env.example` to `.env`"
  - [`README.es.md`](./README.es.md), línea 46: mismo texto en español
  - Búsqueda: No existe `frontend/.env.example` ni `frontend/.env`
- **Descripción:** La documentación instruye copiar `frontend/.env.example` a `.env`, pero el archivo nunca fue creado en el repositorio. La variable `VITE_API_BASE_URL` se usa en el código (App.tsx línea 13) pero no hay una plantilla que indique su valor por defecto.
- **Riesgo:** Un desarrollador nuevo que quiera personalizar la URL del backend (ej. para producción) no sabrá qué variable de entorno definir ni qué valor poner.
- **Regla propuesta:** Crear `frontend/.env.example` con el contenido:
  ```env
  # Base URL for the backend API. Leave empty to use the Vite dev proxy.
  # In production, set this to the actual backend URL.
  VITE_API_BASE_URL=
  ```

---

### F-DX-02: No hay linter ni formatter configurado para el backend

- **Archivo:** [`backend/requirements.txt`](./backend/requirements.txt)
- **Descripción:** Mientras que el frontend tiene ESLint configurado ([`eslint.config.js`](./frontend/eslint.config.js)), el backend no tiene `flake8`, `ruff`, `pylint` ni ningún formatter (`black`, `autopep8`) en sus dependencias. Tampoco hay configuración de pre-commit hooks ni de `pyproject.toml`.
- **Riesgo:** Sin linting automático, es fácil que el código backend acumule inconsistencias de estilo (espaciado, nombres, imports no usados). Esto empeora con múltiples contribuidores.
- **Regla propuesta:** Añadir `ruff` a `requirements.txt` (o a un nuevo `dev-requirements.txt`), crear `pyproject.toml` con configuración de ruff y ejecución automática (`ruff check . && ruff format .`). Considerar pre-commit hooks.

---

### F-DX-03: No hay versiones fijas en `requirements.txt`

- **Archivo:** [`backend/requirements.txt`](./backend/requirements.txt)
  ```
  fastapi
  uvicorn[standard]
  debugpy
  pytest
  pytest-cov
  httpx
  ```
- **Descripción:** Ninguna dependencia tiene versión fija. `pip install -r requirements.txt` instalará las últimas versiones disponibles en el momento de construir la imagen Docker.
- **Riesgo:** La imagen Docker no es reproducible. Un build hoy puede instalar fastapi 0.115.0 y otro build en 3 meses puede instalar fastapi 0.120.0 con cambios breaking. El proyecto puede funcionar hoy y fallar después sin que haya cambios en el código fuente.
- **Regla propuesta:** Fijar versiones en `requirements.txt` con `==` (ej. `fastapi==0.115.0`) o generar un `requirements.lock` con `pip freeze`. Alternativamente, usar `pip-tools` con `requirements.in` y `requirements.txt` compilado.

---

### F-DX-04: Código huérfano: `mock-data.ts` no se importa en ningún lado

- **Archivo:** [`frontend/src/lib/mock-data.ts`](./frontend/src/lib/mock-data.ts)
- **Descripción:** El archivo `mock-data.ts` exporta `mockMovements` con datos hardcodeados de 12 meses (50 registros en total). Sin embargo, no es importado por `App.tsx` ni por ningún otro archivo en `src/`. Es código muerto.
- **Riesgo:** Un desarrollador podría pensar que estos datos son los que se muestran en el dashboard, cuando en realidad el frontend consume los datos generados por la API del backend. Mantener código muerto aumenta la carga cognitiva y puede propagar confusiones.
- **Regla propuesta:** Eliminar `frontend/src/lib/mock-data.ts` si no hay planes de usarlo, o moverlo a una carpeta `_legacy/` o `fixtures/` con un comentario que aclare su propósito (ej. datos de referencia para tests manuales).

---

### F-DX-05: La configuración de TypeScript no incluye `strict: true`

- **Archivo:** [`frontend/tsconfig.app.json`](./frontend/tsconfig.app.json), líneas 1-28
- **Descripción:** El `tsconfig.app.json` tiene varias reglas de linting activadas (`noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`) pero **no incluye `"strict": true`**. Esto significa que `strictNullChecks`, `noImplicitAny`, `strictFunctionTypes` y otras verificaciones estrictas de TypeScript están desactivadas.
- **Riesgo:** Código como `const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ""` pasa sin que TypeScript verifique que la respuesta de `fetch` se ajusta a la interfaz `FinancialMovement[]`. Sin `strict: true`, el tipo `any` se infiere en más lugares y se pierden las ventajas de TypeScript.
- **Regla propuesta:** Activar `"strict": true` en `tsconfig.app.json` y corregir los errores que aparezcan. Esto fuerza al desarrollador a manejar los casos `null`/`undefined` explícitamente en tiempo de compilación.

---

## Resumen de Riesgos por Severidad

| Severidad | Hallazgos | Impacto |
|-----------|-----------|---------|
| 🔴 Alta | F-ARC-02 (sin caché), F-ARC-03 (sin capa API), F-TST-03 (random global), F-DX-03 (versiones sin fijar) | Escalabilidad, mantenibilidad, builds no reproducibles |
| 🟡 Media | F-ARC-01 (monolito), F-ARC-05 (proxy acoplado a Docker), F-TST-01 (sin unit tests backend), F-TST-02 (sin tests componentes), F-ERR-03 (errores genéricos), F-NAM-02 (endpoints redundantes), F-DX-01 (.env.example faltante), F-DX-05 (strict mode off) | Deuda técnica, frágil ante cambios, DX deficiente |
| 🟢 Baja | F-NAM-01 (outcome no estándar), F-NAM-03 (/health sin prefijo), F-NAM-04 (nomenclatura sorted), F-NAM-05 (Category sin tipo), F-ERR-02 (error en español), F-TST-04 (sys.path), F-DX-02 (sin linter backend), F-DX-04 (mock-data.ts huérfano) | Cosméticos, convenciones, código muerto |

---

*Cada hallazgo se basa en código real del repositorio y propone una regla accionable y verificable. Para implementar las reglas, se recomienda crear archivos en `.agents/rules/` como indica [`AGENTS.md`](./AGENTS.md).*