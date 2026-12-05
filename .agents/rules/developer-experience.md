# Reglas de Developer Experience (DX)

## R-DX-01: Proveer `frontend/.env.example` con todas las variables de entorno documentadas

**Alcance:** `frontend/`

**Justificación:** El README ([`README.md`](../README.md), línea 46) instruye copiar `frontend/.env.example` a `.env`, pero el archivo no existe en el repositorio (verificado en `verification.md` sección 1.4). La variable `VITE_API_BASE_URL` se usa en `App.tsx` (línea 13), pero no hay una plantilla que indique su valor por defecto ni cómo personalizarla para producción.

**Guía:**
- ✅ Mantener `frontend/.env.example` con todas las variables de entorno que el frontend puede usar.
- ✅ Cada variable debe incluir un comentario que explique su propósito y valor por defecto.
- ✅ El README debe referenciar el archivo `.env.example` existente (actualizarlo si es necesario).
- ❌ No eliminar `.env.example` ni dejarlo desactualizado respecto al código.

---

## R-DX-02: Configurar linter y formatter para el backend

**Alcance:** `backend/`

**Justificación:** El frontend tiene ESLint configurado ([`frontend/eslint.config.js`](../frontend/eslint.config.js)), pero el backend no tiene ningún linter ni formatter en sus dependencias. No hay `pyproject.toml` ni configuración de pre-commit hooks. Sin linting automático, el código backend puede acumular inconsistencias de estilo con múltiples contribuidores.

**Guía:**
- ✅ Añadir `ruff` a las dependencias (en `backend/requirements.txt` o un nuevo `backend/requirements-dev.txt`).
- ✅ Crear `backend/pyproject.toml` con configuración de Ruff (línea máxima, convención de imports, etc.).
- ✅ Añadir scripts de verificación: `ruff check . && ruff format . --check`.
- ✅ Considerar pre-commit hooks con `pre-commit` para ejecutar Ruff antes de cada commit.
- ❌ No mezclar estilos de código (espacios vs tabs, comillas simples vs dobles) sin una herramienta automática que los unifique.

---

## R-DX-03: Fijar versiones de dependencias en `requirements.txt`

**Alcance:** `backend/requirements.txt`

**Justificación:** Ninguna dependencia en [`backend/requirements.txt`](../backend/requirements.txt) tiene versión fijada:
```
fastapi
uvicorn[standard]
debugpy
pytest
pytest-cov
httpx
```

`pip install -r requirements.txt` instalará las últimas versiones disponibles al momento del build. La imagen Docker no es reproducible: un build hoy puede instalar fastapi 0.115.0 y otro en 3 meses fastapi 0.120.0 con cambios breaking.

**Guía:**
- ✅ Fijar versiones con `==` en `requirements.txt`: `fastapi==0.115.0`, `uvicorn[standard]==0.34.0`, etc.
- ✅ Alternativa: generar un `requirements.lock` con `pip freeze`.
- ✅ O usar `pip-tools` con un `requirements.in` y `requirements.txt` compilado.
- ✅ Documentar cómo actualizar dependencias (ej. `pip install --upgrade <paquete>` y luego congelar).
- ❌ No dejar dependencias sin versiones fijas en el archivo que usa Docker.

---

## R-DX-04: Eliminar código muerto o moverlo a una carpeta explícita

**Alcance:** `frontend/src/lib/mock-data.ts`

**Justificación:** El archivo [`frontend/src/lib/mock-data.ts`](../frontend/src/lib/mock-data.ts) exporta `mockMovements` con 50 registros hardcodeados, pero no es importado por `App.tsx` ni por ningún otro archivo en `src/`. Es código muerto que aumenta la carga cognitiva y puede confundir a desarrolladores que piensen que estos datos son los que se muestran en el dashboard.

**Guía:**
- ✅ Si no hay planes de usarlo, eliminar `frontend/src/lib/mock-data.ts`.
- ✅ Si se quiere conservar como fixtures para tests, moverlo a `frontend/src/fixtures/mock-data.ts` con un comentario que aclare su propósito: `// Reference data for manual testing or test fixtures`.
- ❌ No mantener archivos no importados en la carpeta `lib/` o `components/`.

---

## R-DX-05: Activar `strict: true` en todas las configuraciones de TypeScript

**Alcance:** `frontend/tsconfig.app.json`, `frontend/tsconfig.node.json`

**Justificación:** El `tsconfig.app.json` ([`frontend/tsconfig.app.json`](../frontend/tsconfig.app.json)) tiene varias reglas de linting activadas (`noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`) pero **no incluye `"strict": true`**. Esto significa que `strictNullChecks`, `noImplicitAny` y `strictFunctionTypes` están desactivadas. Sin `strict: true`, el tipo `any` se infiere en más lugares y se pierden las ventajas de TypeScript. Lo mismo aplica a `tsconfig.node.json`.

**Guía:**
- ✅ Activar `"strict": true` en `compilerOptions` de **todos** los archivos `tsconfig.*.json` dentro de `frontend/` (app y node).
- ✅ Después de activarlo, ejecutar `npx tsc --noEmit` desde la raíz del frontend para identificar errores.
- ✅ Los errores típicos al activar `strict: true` son:
  - Rutas de import rotas después de mover archivos (ej. `./financial-types` → `@/lib/financial-types`).
  - Variables que pueden ser `null`/`undefined` y requieren guards.
  - Parámetros de función sin tipo explícito (`noImplicitAny`).
- ✅ No desactivar reglas estrictas individualmente a menos que sea estrictamente necesario y esté documentado.
- ❌ No añadir nuevo código TypeScript sin `strict: true`, ya que esto permitiría errores silenciosos de tipos.
- ❌ No asumir que solo `tsconfig.app.json` necesita strict — todos los `tsconfig.*.json` deben tenerlo.