# Redcasv — Arquitectura de software

> Los diagramas están en Mermaid, así que GitHub los dibuja directamente.

## 1. Visión general

La aplicación es un **Next.js (App Router)** con arquitectura **por capas y puertos/adaptadores** (hexagonal ligera):

- **Presentación:** páginas y componentes React. No sabe de dónde vienen los datos.
- **Dominio:** tipos y reglas de negocio en funciones puras (precios, filtros, carrito, máquina de estados).
- **Datos (puertos):** interfaces `CatalogoRepositorio`, `PedidoRepositorio`, `CarritoRepositorio`, `AlmacenImagenes` y `AuthAdmin`.
- **Adaptadores:** **Local** (IndexedDB con Dexie) y **Supabase** (Postgres + Auth + RLS) más Cloudinary para imágenes.

```mermaid
flowchart TB
  subgraph Presentacion["Presentación · React / Next.js"]
    T["Tienda<br/>inicio · categorías · ficha · carrito · checkout"]
    A["Panel admin<br/>productos · categorías · pedidos"]
  end

  subgraph Dominio["Dominio · funciones puras"]
    DC["catalogo.ts<br/>filtros · facetas · precio desde · variantes"]
    DP["pedidos.ts<br/>carrito · validación · estados · WhatsApp"]
    TY["types/dominio.ts"]
  end

  subgraph Puertos["Capa de datos · contratos"]
    R["repos()<br/>CatalogoRepositorio · PedidoRepositorio<br/>CarritoRepositorio · AlmacenImagenes · AuthAdmin"]
  end

  subgraph Adaptadores
    L["Adaptador LOCAL<br/>Dexie → IndexedDB"]
    S["Adaptador SUPABASE<br/>supabase-js → Postgres + RLS"]
    C["Cloudinary<br/>imágenes"]
  end

  T --> R
  A --> R
  T -. usa .-> DC & DP
  A -. usa .-> DC & DP
  R -->|"DATA_SOURCE=local"| L
  R -->|"DATA_SOURCE=supabase"| S
  S --> C
  L -. usa .-> DC & DP
  S -. usa .-> DC
```

**¿Por qué así?** La decisión D-5 pide arrancar con datos locales y conectar Supabase después. Como la UI solo depende de los contratos, el cambio no toca ni una página: se cambia una variable de entorno y se corre una migración.

## 2. Contexto del sistema

```mermaid
flowchart LR
  Cliente(["Cliente"]) -->|"navega y compra"| Web["Redcasv Web<br/>Next.js en Vercel"]
  Admin(["Admin Redcasv"]) -->|"gestiona catálogo y pedidos"| Web
  Web -->|"datos · auth"| SB[("Supabase<br/>Postgres")]
  Web -->|"fotos"| CL["Cloudinary"]
  Web -->|"cierre de venta"| WA["WhatsApp"]
  Web -.->|"fase pasarela"| PG["Pasarela de pago<br/>Wompi / ePayco"]
  PG -.->|"webhook pago aprobado"| Web
```

## 3. Estructura de carpetas

```
src/
├── app/                          # Rutas (App Router)
│   ├── (tienda)/                 # Grupo de rutas públicas, comparte header/footer
│   │   ├── page.tsx              # /            Inicio
│   │   ├── categorias/[slug]/    # /categorias/iphone-17
│   │   ├── productos/[slug]/     # /productos/iphone-17-pro
│   │   ├── buscar/               # /buscar?q=
│   │   ├── carrito/
│   │   ├── checkout/
│   │   └── pedido/[codigo]/
│   └── admin/                    # Panel (protegido)
│       ├── productos/  categorias/  pedidos/
├── components/
│   ├── ui/                       # Botón, Input, Badge, Modal… (sistema de diseño)
│   ├── layout/                   # Header, Footer, MenuCategorias, BotonWhatsApp
│   ├── catalogo/                 # TarjetaProducto, Filtros, Galeria, SelectorVariante
│   └── admin/                    # TablaProductos, MatrizVariantes, SubidorImagenes
├── config/tienda.ts              # Parámetros de negocio (envío, TRM, topes)
├── data/
│   ├── catalogo-iphone.ts        # iPhone 15–18 declarativo
│   └── semilla.ts                # → categorías, productos y variantes
├── hooks/                        # useCatalogo, useCarrito, useProducto (React)
├── lib/
│   ├── dominio/                  # Reglas de negocio puras (probadas)
│   └── datos/
│       ├── contratos.ts          # Interfaces (puertos)
│       ├── index.ts              # repos(): elige el adaptador
│       ├── local/                # Dexie: db.ts + repositorios.ts
│       ├── supabase/             # repositorios.ts
│       └── cloudinary.ts
└── types/dominio.ts              # Modelo de dominio
supabase/migrations/              # SQL: tablas, RLS, funciones transaccionales
scripts/sembrar-supabase.ts       # Carga el catálogo semilla en Supabase
tests/                            # Vitest + fake-indexeddb
```

## 4. Modelo de datos

```mermaid
erDiagram
  CATEGORIA ||--o{ CATEGORIA : "padre de"
  CATEGORIA ||--o{ PRODUCTO : contiene
  PRODUCTO ||--|{ VARIANTE : "se vende como"
  VARIANTE ||--o{ ITEM_CARRITO : "está en"
  PEDIDO ||--|{ ITEM_PEDIDO : "incluye (copia)"
  PERFIL ||--o| AUTH_USER : extiende

  CATEGORIA {
    text id PK
    text slug UK
    text nombre
    text padre_id FK
    int orden
    bool activa
  }
  PRODUCTO {
    text id PK
    text slug UK
    text nombre
    text categoria_id FK
    text tipo "iphone | accesorio"
    int generacion
    jsonb especificaciones
    jsonb colores
    jsonb imagenes
    bool destacado
    bool nuevo
    bool activo
  }
  VARIANTE {
    text id PK
    text producto_id FK
    text sku UK
    text color
    int capacidad_gb
    bigint precio_cop
    int stock
    bool activa
    bool precio_provisional
  }
  ITEM_CARRITO {
    text variante_id PK
    int cantidad
    text agregado_en
  }
  PEDIDO {
    text id PK
    text codigo UK
    jsonb cliente
    bigint subtotal_cop
    bigint envio_cop "siempre 0"
    bigint total_cop
    bigint anticipo_cop "50%"
    bigint saldo_cop "contra entrega"
    text metodo_pago
    text estado
    jsonb historial
  }
  ITEM_PEDIDO {
    text variante_id
    text nombre_producto
    text color
    int capacidad_gb
    bigint precio_unitario_cop
    int cantidad
  }
  PERFIL {
    uuid id PK
    text rol "cliente | admin"
  }
```

**Decisiones del modelo**
- `imagenes`, `colores` y `especificaciones` van como **JSONB** dentro del producto: siempre se leen junto con él y no se consultan por separado.
- `ITEM_PEDIDO` vive dentro de `pedidos.items` (JSONB) como **copia congelada** (RN-13). Si mañana se borra o cambia de precio un iPhone, el pedido histórico no cambia.
- `ITEM_CARRITO` existe **solo en el dispositivo** (IndexedDB) en ambos modos: el carrito es del navegador.
- En local se usan exactamente los mismos registros, con las llaves en camelCase.

## 5. Capa de datos: contratos

```mermaid
classDiagram
  class Repositorios {
    +catalogo: CatalogoRepositorio
    +pedidos: PedidoRepositorio
    +carrito: CarritoRepositorio
    +imagenes: AlmacenImagenes
    +auth: AuthAdmin
  }
  class CatalogoRepositorio {
    <<interface>>
    +listarCategorias()
    +guardarCategoria(c)
    +eliminarCategoria(id)
    +listarProductos(filtro)
    +obtenerProducto(slugOId)
    +guardarProducto(p, variantes)
    +eliminarProducto(id)
    +actualizarVariante(id, cambios)
  }
  class PedidoRepositorio {
    <<interface>>
    +crear(entrada) Pedido
    +obtener(idOCodigo)
    +listar(filtro)
    +cambiarEstado(id, estado, nota)
  }
  class CarritoRepositorio {
    <<interface>>
    +obtener()
    +agregar(item)
    +cambiarCantidad(varianteId, n)
    +quitar(varianteId)
    +vaciar()
  }
  class AdaptadorLocal {
    Dexie / IndexedDB
  }
  class AdaptadorSupabase {
    supabase-js + RPC
  }
  Repositorios --> CatalogoRepositorio
  Repositorios --> PedidoRepositorio
  Repositorios --> CarritoRepositorio
  AdaptadorLocal ..|> CatalogoRepositorio
  AdaptadorLocal ..|> PedidoRepositorio
  AdaptadorLocal ..|> CarritoRepositorio
  AdaptadorSupabase ..|> CatalogoRepositorio
  AdaptadorSupabase ..|> PedidoRepositorio
```

### Equivalencias entre adaptadores

| Responsabilidad | Local (hoy) | Supabase (después) |
|---|---|---|
| Persistencia | IndexedDB del navegador (Dexie) | Postgres |
| Semilla del catálogo | Automática al abrir por primera vez | `npm run sembrar:supabase` |
| Filtros y orden | `filtrarProductos()` en memoria | Filtros básicos en SQL + `filtrarProductos()` |
| Crear pedido atómico | `db.transaction("rw", …)` | Función SQL `crear_pedido()` con `FOR UPDATE` |
| Cambio de estado | `cambiarEstado()` + `puedeTransicionar()` | Función SQL `cambiar_estado_pedido()` |
| Imágenes | Data URL guardada en el producto | Cloudinary (`secure_url`) |
| Auth admin | PIN en `sessionStorage` (solo desarrollo) | Supabase Auth + `perfiles.rol` + RLS |
| Carrito | IndexedDB | IndexedDB (igual) |

## 6. Secuencias clave

### 6.1 Primera visita: siembra del catálogo local

```mermaid
sequenceDiagram
  actor U as Usuario
  participant P as Página
  participant R as repos()
  participant L as Adaptador local
  participant DB as IndexedDB

  U->>P: Abre redcasv.com
  P->>R: catalogo.listarProductos()
  R->>L: listarProductos()
  L->>DB: meta.get("versionSemilla")
  alt No existe (primera vez)
    L->>DB: transacción: bulkPut categorías, 17 productos, 211 variantes
    L->>DB: meta.put(versionSemilla = 1)
  else Ya sembrado
    Note over L,DB: No toca nada (respeta los cambios del admin)
  end
  L->>DB: productos + variantes
  L-->>P: ProductoConVariantes[] filtrados
  P-->>U: Grilla del catálogo
```

### 6.2 Crear pedido (checkout)

```mermaid
sequenceDiagram
  actor C as Cliente
  participant UI as Checkout
  participant D as Dominio
  participant R as PedidoRepositorio
  participant DB as Base de datos

  C->>UI: Envía el formulario
  UI->>D: validarCliente(datos)
  alt Hay errores
    D-->>UI: errores por campo
    UI-->>C: Muestra los errores
  else Datos OK
    UI->>R: crear({cliente, items, metodoPago})
    R->>DB: BEGIN transacción
    R->>DB: Lee variantes actuales (bloqueo de filas en Supabase)
    R->>D: resumirCarrito(items, catálogo actual)
    alt Agotado o stock insuficiente
      R->>DB: ROLLBACK
      R-->>UI: ErrorDominio STOCK_INSUFICIENTE
      UI-->>C: "Solo quedan N" y vuelve al carrito
    else OK
      R->>DB: stock -= cantidad (cada variante)
      R->>DB: INSERT pedido (estado pendiente, envío 0, items congelados)
      R->>DB: COMMIT
      R-->>UI: Pedido RC-2612-XXXX
      UI->>UI: carrito.vaciar()
      UI-->>C: Confirmación + botón WhatsApp
    end
  end
```

### 6.3 Admin cambia el estado de un pedido

```mermaid
sequenceDiagram
  actor A as Admin
  participant UI as Panel pedidos
  participant R as PedidoRepositorio
  participant DB as Base de datos

  A->>UI: Selecciona "Cancelar" + nota
  UI->>R: cambiarEstado(id, "cancelado", nota)
  R->>DB: Lee pedido (FOR UPDATE)
  R->>R: puedeTransicionar(actual, "cancelado")?
  alt Transición inválida
    R-->>UI: TRANSICION_INVALIDA
  else Válida
    opt Estado previo en pendiente / confirmado / preparando
      R->>DB: stock += cantidad de cada ítem
    end
    R->>DB: estado = cancelado, historial += cambio
    R-->>UI: Pedido actualizado
  end
```

## 7. Gestión de estado en el cliente

| Estado | Dónde vive | Cómo se lee |
|---|---|---|
| Catálogo y pedidos | IndexedDB / Supabase | Hooks `useCatalogo`, `useProducto` (en local con `useLiveQuery` de Dexie: la UI se actualiza sola si el admin cambia algo en otra pestaña) |
| Carrito | IndexedDB | `useCarrito()` + contador en el header |
| Filtros y variante seleccionada | **URL** (`searchParams`) | Se pueden compartir y recargar |
| Formularios | Estado local del componente | Validación con `validarCliente` |
| Sesión admin | `sessionStorage` / cookie de Supabase | `auth.sesion()` en el layout de `/admin` |

## 8. Renderizado

- En **modo local**, las páginas que leen datos son **componentes cliente**, porque IndexedDB solo existe en el navegador. El layout, el header y el footer siguen siendo de servidor.
- En **modo Supabase** las páginas públicas pasan a **Server Components** con revalidación (ISR): mejor SEO y menos JavaScript. La interfaz de los repositorios no cambia; solo se agrega un cliente de servidor (`@supabase/ssr`).

## 9. Seguridad (modo Supabase)

- **RLS** en todas las tablas: el público solo lee catálogo activo; solo `es_admin()` escribe.
- Los pedidos **no se insertan directo**: solo mediante `crear_pedido()` (`security definer`), que recalcula los precios en el servidor. El navegador nunca decide cuánto cobrar (RN-11).
- La consulta pública de un pedido exige **código + documento** (`consultar_pedido`).
- La `SUPABASE_SERVICE_ROLE_KEY` solo se usa en scripts o en el servidor, nunca con prefijo `NEXT_PUBLIC_`.
- El PIN local **no es seguridad real**: sirve para demostrar el panel. En producción siempre se usa Supabase Auth.

## 10. Cómo pasar de local a Supabase

1. Crear el proyecto en Supabase y ejecutar `supabase/migrations/0001_esquema_inicial.sql`.
2. Llenar `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`.
3. `npm run sembrar:supabase` para cargar los iPhone 15–18.
4. Crear el usuario admin en Supabase Auth y ejecutar `update perfiles set rol='admin' where correo='…'`.
5. Configurar Cloudinary (`NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` y un upload preset sin firma).
6. Cambiar `NEXT_PUBLIC_DATA_SOURCE=supabase` y desplegar.
