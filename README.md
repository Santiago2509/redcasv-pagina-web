# Redcasv — Página web / E-commerce

Tienda en línea de **Redcasv Grupo Empresarial**: iPhones, productos Apple y accesorios, con catálogo por categorías y panel de administración para subir productos.

Desarrollado por **Santiago Urbina** — [santiagodev-nine.vercel.app](https://santiagodev-nine.vercel.app/)

## Estado

🟡 **Fase 0 — Levantamiento de requerimientos.** Ver [`docs/requerimientos.md`](docs/requerimientos.md).

## Stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS v4
- Framer Motion
- Supabase (base de datos, auth y almacenamiento)
- Cloudinary (imágenes de productos)
- Vercel (despliegue)

## Estructura

```
src/
  app/
    (tienda)/productos     # Listado y detalle de productos
    (tienda)/categorias    # Navegación por categorías
    admin/                 # Panel de administración
  components/
    ui/                    # Componentes base
    layout/                # Header, footer, navegación
    catalogo/              # Tarjetas, filtros, galería
  lib/supabase/            # Clientes de Supabase
  types/                   # Tipos compartidos
docs/                      # Requerimientos y documentación
```

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # completa las variables
npm run dev
```

Abre http://localhost:3000
