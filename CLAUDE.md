# CLAUDE.md — Redcasv página web

Contexto para Claude Code. Léelo antes de tocar el código.

## Qué es
E-commerce de **Redcasv Import S.A.S.** (Redcasv Grupo Empresarial): iPhone, Mac e iPad nuevos (**solo los modelos que vende Apple USA**), importados **bajo pedido**, más accesorios y cámaras Insta360. Cliente de Santiago Urbina (desarrollador). Todo el texto de la interfaz va en **español de Colombia**.

## Reglas de negocio que no se pueden romper
- **Pago 50/50:** el cliente paga el 50% al pedir (anticipo) y el 50% al recibir (saldo). `dividirPago()` en `src/lib/dominio/pedidos.ts`.
- **Bajo pedido:** sin unidades en bodega igual se puede comprar. `stock` = unidades para entrega inmediata. Cada ítem del pedido es `inmediata` (descuenta stock) o `bajo-pedido`.
- **Envío incluido** en el precio: `envioCOP` siempre es 0.
- El precio que se cobra se recalcula del catálogo al crear el pedido, nunca se toma del navegador.
- Estados del pedido: pendiente → confirmado → preparando → enviado → entregado (cancelado desde los tres primeros). Etiquetas visibles: Esperando anticipo, Anticipo recibido, En importación, En camino, Entregado.
- Modelos de EE. UU. son **solo eSIM** (se muestra en la ficha).
- **Precios en dólares:** Redcasv fija el precio de cada variante en USD (`precioUSD`, ya con envío y ganancia) y el cliente lo ve en pesos: `precioCOP = redondearCOP(precioUSD × tasa)`, hacia arriba a miles (<1 M) o decenas de mil. Funciones en `src/lib/dominio/moneda.ts`. La conversión se aplica al leer el catálogo (`unirVariantes` en el adaptador local); el pedido congela el precio en pesos y guarda la tasa (`pedido.tasaUSD`).
- **Tasa del dólar:** `GET /api/tasa` (servidor) trae la TRM oficial de datos.gov.co y, si falla, open.er-api.com; si ninguna responde, `TIENDA.trmReferencia` (4.000). `SincronizarTasa` la guarda en `meta.tasaUSD` al abrir la tienda o el panel y cada 30 min. Nunca reemplaza una tasa real por la de referencia.
- **Catálogo = lo que vende Apple USA** (decisión de Santiago: Redcasv le compra a Apple). Hoy (31-dic-2026):
  - iPhone 18 Pro, 18 Pro Max, Duo, Air, 17, 17e y 16 (128 GB).
  - Mac: MacBook Neo, MacBook Air 13″/15″, MacBook Pro 14″/16″ ProLED XDR, MacBook Pro 14″/16″, iMac, Mac mini, Mac Studio. Un producto por tamaño, en su configuración estándar; la "capacidad" es el SSD y las demás configuraciones se cotizan por WhatsApp.
  - iPad: Pro 11″/13″, Air 11″/13″, iPad (A16), iPad mini. Solo Wi‑Fi (celular por cotización).
  - Se publica con `scripts/catalogo-apple.ts` (iPhone) + `scripts/catalogo-mac-ipad.ts` (Mac e iPad): fotos de apple.com → Supabase Storage, precios USD de la tienda de Apple, borra los modelos de esos tipos que Apple ya no vende. `SOLO=mac,ipad` publica solo esos tipos (así no se pisan precios ya ajustados de los demás). Fotos que Apple publica sobre un recuadro gris se recortan con `scripts/recorte-foto.py` y se guardan en `scripts/fotos-apple/`. Los precios quedan **provisionales** (sin envío ni ganancia); Redcasv los ajusta en `/admin/productos`.
- `src/data/semilla.ts` / `catalogo-iphone.ts` son el catálogo viejo (iPhone 15–18) y solo los usa el modo local y los tests.

Detalle completo: `docs/requerimientos.md` (RF, RN, decisiones D-1…D-10, pendientes P-1…P-8), `docs/arquitectura.md`, `docs/flujos.md`, `docs/catalogo.md`.

## Arquitectura
- Next.js 16 (App Router) + TypeScript + Tailwind v4. `cacheComponents` está apagado a propósito (los datos viven en el navegador).
- **Patrón Repository:** la UI solo usa `repos()` de `src/lib/datos`. Adaptadores:
  - `supabase/` → **el que usa la tienda** (por defecto). Proyecto "Redcav" (`fomjbmhvwzqqhldwtypv`); URL y clave publicable en `SUPABASE` de `src/config/tienda.ts` (públicas; la seguridad es RLS). Esquema en `supabase/migrations/` (ver `supabase/README.md`).
    - Precios: `precio_usd` por variante × `tasa_vigente()` (tabla `ajustes`, la actualiza `actualizar_tasa()` cada hora con pg_cron). `crear_pedido()` recalcula los pesos en el servidor con la misma regla (`redondear_cop`).
    - Reactividad: lecturas llaman `senal.leer()` (marca `cambiosRemotos` en Dexie) y escrituras `senal.avisar()`, así `useLiveQuery` vuelve a consultar.
    - Pedidos: RLS solo deja leerlos al admin. Quien compra guarda una copia en su IndexedDB; los demás usan `seguir_pedido(codigo)` (sin dirección, teléfono ni documento).
    - Fotos: bucket público `productos` de Supabase Storage (`supabase/almacen.ts`); solo el admin sube/borra.
    - Admin: **solo una clave** (decisión de Santiago: sin correo ni registro). El panel entra por dentro con la cuenta fija `CUENTA_PANEL` (`panel@redcasv.test`) de Supabase Auth, cuya contraseña es la clave; `perfiles.rol = 'admin'`. La clave se define o cambia en el SQL Editor con `select public.definir_clave_panel('...')` (migración 0003; nadie la puede llamar desde el navegador).
    - El carrito sigue local en el dispositivo, pero al agregar o cambiar cantidades valida la variante contra el catálogo de Supabase (`buscarVariante` en `src/lib/datos/index.ts`); en IndexedDB solo está la semilla vieja.
  - `local/` → Dexie / IndexedDB, solo en el navegador (`NEXT_PUBLIC_DATA_SOURCE=local`; lo usan los tests). La semilla corre en el evento `populate` de Dexie; no escribir dentro de `useLiveQuery`.
- Reglas de negocio = funciones puras en `src/lib/dominio/` (probadas en `tests/`).
- Hooks de lectura en `src/hooks/datos.ts` (`useProductos`, `useProducto`, `useCarrito`, `useCategorias`, `usePedidos`).

## Publicación
- **Netlify** (principal): `redcasv-pagina-web.netlify.app`, con servidor (`/api/tasa`). Se publica solo en cada push a `main`.
- **GitHub Pages** (respaldo estático): `santiago2509.github.io/redcasv-pagina-web/`, flujo `.github/workflows/pages.yml` (en cada push y cada 6 h). Compila con `GITHUB_PAGES=true` → `output: "export"`, `basePath` `/redcasv-pagina-web`.
  - Sin servidor: `route.dinamica.ts` se omite y la tasa sale de `public/tasa.json`, que escribe `scripts/generar-tasa.ts` al compilar.
  - Rutas dinámicas: se generan las del catálogo semilla (`generateStaticParams`); productos creados en el panel y pedidos los muestra `src/app/not-found.tsx` (GitHub sirve 404.html con la URL original).
  - Archivos de `public/` y `fetch` llevan `conBase()` (`src/lib/rutas.ts`); `next/link` y el router ya agregan el prefijo. Cambios de filtros/color usan `window.history.replaceState`, no `router.replace`.
  - Probar local: `GITHUB_PAGES=true npm run build` y servir `out/` bajo `/redcasv-pagina-web`.

## Presentaciones estilo Apple
- `/presentacion/iphone-18-pro-max`, `/presentacion/iphone-duo`, `/presentacion/macbook-pro-proled-xdr` y `/presentacion/ipad-mini`: videos de apple.com que se reproducen al llegar a ellos, cifras, galería y especificaciones (del producto en Supabase) con botón Comprar.
- Contenido en `src/data/vitrinas.ts`; componente `src/components/vitrina/PaginaVitrina.tsx`; videos comprimidos (mp4 sin audio + último cuadro webp) en `public/vitrina/<slug>/`. Siguen el tema del sitio: el Duo trae videos sobre blanco y para el tema oscuro hay versión `-oscuro` (fondo cambiado a negro con `scripts/fondo-video.py`, que detecta el fondo desde los bordes); los del Pro Max y el MacBook Pro son tomas sobre negro con brillos que no se pueden pasar a blanco, así que en tema claro van en tarjetas negras redondeadas. Los videos sobre blanco sin versión oscura (sombras o fondos que el script no limpia bien) van en tarjetas blancas en tema oscuro.
- Una presentación puede servir a varios productos: `producto` (de dónde salen precio y especificaciones) y `modelos` (tamaños que se venden aparte, p. ej. MacBook Pro 14″ y 16″; "Comprar" lleva a elegir el tamaño). `vitrinaDe(slug)` encuentra la presentación de un producto.
- Son la entrada pública de esos modelos: `enlaceProducto(slug)` (en `vitrinas.ts`) hace que las tarjetas del catálogo e inicio lleven a la presentación; desde ahí "Comprar" / "Elegir color y capacidad" van a la ficha `/productos/[slug]`. El carrito sigue enlazando a la ficha. También hay enlaces en los menús iPhone, Mac e iPad ("Conoce lo nuevo") y en el inicio (secciones iPhone 18 y Mac e iPad).

## Menú superior
- Mega menú estilo tienda Apple, en español: Tienda, Mac, iPad, iPhone, Watch, AirPods, Hogar, Accesorios (sin Vision, Entretenimiento ni Soporte). Contenido en `src/config/menu.ts`; componente `src/components/layout/Header.tsx` (panel al pasar el mouse en escritorio, lista con submenús en celular).
- Las categorías de Mac, iPad, Watch, AirPods y Hogar están en `CATEGORIAS_MENU` (`src/data/semilla.ts`). La versión 2 de Dexie (`db.ts`) las agrega y pone `precioUSD` en navegadores que ya tenían la tienda abierta. Categoría vacía = invita a cotizar por WhatsApp.

## Marca y diseño
- **Dos temas**, oscuro y claro. Siempre arranca en **oscuro** (decisión de Santiago: no seguir el tema del dispositivo); el claro solo si la persona lo elige, con el botón sol/luna del encabezado (`useTema` en `src/hooks/tema.ts`; se guarda en localStorage y un script en `<head>` de `layout.tsx` pone `<html data-tema>` antes de pintar).
  - Tokens en `src/app/globals.css`: teal `#2E8A8C`, turquesa `#22A99A`, lima `#7CC242`, hueso `#ECF1EC`, niebla `#8D9C99`. El tema claro **reasigna los mismos tokens** en `:root[data-tema="claro"]` (`negro` = fondo blanco, `hueso` = texto oscuro, lima/turquesa más oscuros). Usar siempre tokens (`bg-negro`, `text-hueso`, `border-linea`…), no `bg-black`/`text-white`.
  - `text-tinta` = texto negro fijo sobre la franja o el lima (botones).
- Franja degradada teal→lima con corte diagonal (`bg-franja corte-franja`, componente `Franja`) y ondas de líneas (`Ondas`): vienen de los catálogos de Redcasv.
- Tipografía: Sora Variable (@fontsource, sin Google Fonts). El logo usa Ubuntu convertido a trazos.
- Logo: `src/components/marca/logo-geometria.ts` (reconstrucción vectorial; pendiente recibir el original). Pantalla de carga animada: `PantallaCarga.tsx`, solo en la página de inicio y en cada entrada; al terminar sube como telón (respeta reducir movimiento). SVG sueltos en `public/marca/`.
- Fotos: las que sube el admin mandan. Si no hay, `VisualProducto` usa fotos de referencia de `src/data/fotos-catalogo.ts` (`public/productos/`, solo del color elegido) y, si tampoco hay, dibuja el número de generación.
- Evitar: etiquetas en MAYÚSCULAS, tarjetas genéricas con sombra, acentuar una sola palabra del titular.

## Comandos
```bash
npm run dev        # http://localhost:3000 · panel en /admin (clave: definir_clave_panel en Supabase; modo local: NEXT_PUBLIC_ADMIN_PIN o "redcasv")
npm test           # Vitest + fake-indexeddb
npm run typecheck
npm run lint
npm run build
npx tsx scripts/generar-doc-catalogo.ts   # regenera docs/catalogo.md
npx tsx scripts/semilla-sql.ts --json     # regenera supabase/semilla.json (ver supabase/README.md)
```
Antes de cada commit: `npm test && npm run typecheck && npm run lint`.

## Contacto de Redcasv (en `src/config/tienda.ts`)
WhatsApp +57 302 312 3599 · Red.cassv@gmail.com · Carrera 22 # 17-20, Local 304.

## Pendientes (siguiente trabajo)
1. Pasarela de pago para el anticipo (Wompi / ePayco / Mercado Pago: por definir).
2. Revisar de vez en cuando la tienda de Apple USA y actualizar `MODELOS` en `scripts/catalogo-apple.ts`.
3. Confirmar con Redcasv: tiempo de entrega bajo pedido, garantía, retoma de equipos, precios reales.
4. Cargar productos Insta360 y accesorios desde el panel.
5. Reemplazar el logo reconstruido por el vector original si lo envían.
6. Textos legales definitivos en `src/app/(tienda)/informacion/[pagina]`.
