# Redcasv — Página web / E-commerce

Tienda en línea de **Redcasv Grupo Empresarial**: iPhone 15 a iPhone 18 nuevos y accesorios Apple, con envío incluido a todo Colombia, catálogo por categorías y panel de administración.

Desarrollado por **Santiago Urbina** — [santiagodev-nine.vercel.app](https://santiagodev-nine.vercel.app/)

## Estado

🟢 **Fase 2: tienda funcional en modo local.** Inicio, categorías con filtros, búsqueda, ficha, carrito, checkout, seguimiento del pedido y panel de administración. Modelo de venta bajo pedido con pago 50/50.
🟡 Falta: pasarela de pago, fotos reales de producto (se suben desde el panel) y conexión a Supabase.

**Panel:** `/admin`. En modo local, la clave es `NEXT_PUBLIC_ADMIN_PIN` (por defecto `redcasv`).

**Marca:** `public/marca/logo-redcasv.svg` y `logo-redcasv-animado.svg`. La pantalla de carga está en `src/components/marca/PantallaCarga.tsx`.

| Documento | Contenido |
|---|---|
| [docs/requerimientos.md](docs/requerimientos.md) | 52 requerimientos funcionales con criterios de aceptación, 17 reglas de negocio y requerimientos no funcionales |
| [docs/arquitectura.md](docs/arquitectura.md) | Capas, contratos, modelo de datos (ER), secuencias, seguridad y migración a Supabase |
| [docs/flujos.md](docs/flujos.md) | Diagramas de flujo de compra, variantes, filtros, carrito, pedido, estados y panel |
| [docs/catalogo.md](docs/catalogo.md) | Los 17 modelos de iPhone cargados, con colores, capacidades y precios de referencia |

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS v4 · Framer Motion · Dexie (IndexedDB) · Supabase · Cloudinary · Vercel · Vitest

## Datos: local hoy, Supabase mañana

```bash
NEXT_PUBLIC_DATA_SOURCE=local      # IndexedDB: los datos persisten en el navegador
NEXT_PUBLIC_DATA_SOURCE=supabase   # Postgres + Auth + RLS
```

La interfaz solo usa `repos()` (`src/lib/datos`). El cambio de fuente no toca las páginas. Ver [arquitectura §10](docs/arquitectura.md#10-cómo-pasar-de-local-a-supabase).

## Desarrollo

```bash
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3000
npm test             # pruebas de reglas de negocio y persistencia
npm run typecheck
npm run sembrar:supabase   # cuando exista el proyecto de Supabase
```

## Estructura

```
src/
  app/              rutas: (tienda) pública y admin/
  components/       ui · layout · catalogo · admin
  config/tienda.ts  parámetros de negocio (envío incluido, TRM, topes)
  data/             catálogo iPhone 15–18 y semilla
  hooks/            useProductos, useProducto, useCarrito, useCategorias, usePedidos
  lib/dominio/      reglas de negocio puras
  lib/datos/        contratos + adaptadores local (Dexie) y Supabase
  types/            modelo de dominio
supabase/migrations/  esquema SQL, RLS y funciones transaccionales
scripts/              semilla de Supabase y generador de docs/catalogo.md
tests/                Vitest + fake-indexeddb
```
