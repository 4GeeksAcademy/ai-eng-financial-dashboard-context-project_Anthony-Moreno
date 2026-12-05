# Reglas de Manejo de Errores

## R-ERR-01: Implementar un manejador global de excepciones en el backend

**Alcance:** `backend/app/main.py`, `backend/app/routes.py`

**Justificación:** Ninguno de los 9 endpoints en [`backend/app/routes.py`](../backend/app/routes.py) (líneas 244–395) contiene bloques `try/except`. Actualmente esto es seguro porque las funciones son puras (sin I/O), pero cualquier futura operación con bases de datos, archivos o APIs externas retornará un error 500 genérico de FastAPI sin información útil ni logging estructurado.

**Guía:**
- ✅ Implementar un manejador global con `@app.exception_handler(Exception)` en [`backend/app/main.py`](../backend/app/main.py) que:
  - Registre el error completo con `logging.exception()`.
  - Retorne una respuesta JSON con `{"detail": "Internal server error", "error_id": "<uuid>"}`.
- ✅ Envolver operaciones de I/O futuras en `try/except` con logging específico.
- ✅ Usar `HTTPException` de FastAPI con códigos y mensajes descriptivos para errores predecibles.
- ❌ No dejar endpoints sin protección si se agrega I/O (bases de datos, archivos, redes).

---

## R-ERR-02: Centralizar todos los strings de UI en inglés con naming SCREAMING_SNAKE

**Alcance:** `frontend/src/`

**Justificación:** Toda la UI del dashboard está en inglés: títulos (`"Financial Overview"`, `"Total Income"`, `"Profit Margin"`), etiquetas de ejes, tooltips, textos de ayuda. Sin embargo, el único mensaje de error visible para el usuario en [`frontend/src/App.tsx`](../frontend/src/App.tsx) (línea 33) está en español y con falta ortográfica:

```tsx
"No se pudo cargar la informacion financiera. Revisa la API de backend."
```

**Guía:**
- ✅ **Crear o extender** `frontend/src/lib/constants.ts` con todas las strings visibles al usuario. Si el archivo ya existe, agregar las nuevas constantes siguiendo la estructura de secciones existente.
- ✅ Nombrar las constantes en **SCREAMING_SNAKE_CASE** con prefijo descriptivo del contexto (ej. `ERROR_FETCH_FAILED`, `KPI_INCOME_LABEL`, `CHART_PROFIT_TITLE`).
- ✅ **Definición de "string de UI":** Toda cadena de texto que aparezca renderizada en pantalla y sea visible para el usuario final (títulos, descripciones, tooltips, textos de error, placeholders, etiquetas, textos de ayuda). NO se consideran strings de UI:
  - Los `dataKey` de Recharts u otras librerías de gráficos (son keys de datos, no texto visible).
  - Los `aria-label` que repiten exactamente el contenido visible (no añaden texto nuevo).
  - Los valores numéricos o booleanos que se pasan como props de datos.
- ✅ **Orden de secciones en `constants.ts`** (mantener este orden):
  1. `// --- Error Messages ---`
  2. `// --- Dashboard Header ---`
  3. `// --- KPI Cards ---`
  4. `// --- Fetch / Network ---`
  5. `// --- Charts ---`
  6. `// --- Other ---`
- ✅ Mantener un solo idioma: **inglés**, que es el idioma de toda la interfaz actual.
- ✅ **Migración completa e inmediata**: al crear o agregar una constante, actualizar TODOS los componentes que usen esa string hardcodeada para que importen la constante.
  - Ejemplo: en `App.tsx`, cambiar `setError("...")` por `setError(ERROR_FETCH_FAILED)`.
  - Ejemplo: en `dashboard-header.tsx`, cambiar `"Financial Overview"` por `{DASHBOARD_TITLE}`.
- ✅ El mensaje de error debe ser: `"Failed to load financial data. Check the backend API."`.
- ❌ No mezclar idiomas en los strings de UI.
- ❌ No hardcodear strings visibles en componentes; siempre importar desde `constants.ts`.

---

## R-ERR-03: Tipar los errores del frontend con un tipo `AppError` estructurado

**Alcance:** `frontend/src/`

**Justificación:** El estado `error` en [`frontend/src/App.tsx`](../frontend/src/App.tsx) (línea 24) es `string | null`, lo que solo permite guardar un mensaje genérico. No hay diferenciación entre: error de red, error HTTP (400, 500), error de parseo (JSON inválido) o timeout de conexión. El usuario recibe un mensaje genérico sin saber si debe recargar o si el error es permanente.

**Guía:**
- ✅ Crear `frontend/src/lib/errors.ts` con el tipo `AppError`:
  ```typescript
  export type AppErrorType = 'network' | 'server' | 'parse' | 'timeout';
  export interface AppError {
    type: AppErrorType;
    message: string;
    status?: number;
  }
  ```
- ✅ El wrapper de API (`frontend/src/api/client.ts` — ver R-ARC-03) debe crear y lanzar errores de este tipo según el caso de falla.
- ✅ El `catch` en los componentes debe usar `error.type` para mostrar mensajes contextuales (ej. `network` → "Check your internet connection", `server` → "Backend is unavailable, try again later").
- ✅ Agregar `console.error` estructurado con el tipo y código de estado para logging en desarrollo.
- ❌ No usar `string | null` para errores; siempre usar un tipo estructurado.
- 🔗 **Dependencia:** Esta regla está vinculada a R-ARC-03 (capa API). Primero crear `api/client.ts`, luego integrar `AppError` allí.