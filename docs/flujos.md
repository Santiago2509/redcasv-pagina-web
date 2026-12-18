# Redcasv — Flujos y lógica de programación

> Cada diagrama dice qué requerimientos ([requerimientos.md](requerimientos.md)) y qué función del código implementa.

## 1. Flujo general de compra

```mermaid
flowchart TD
  A([Cliente entra]) --> B[Inicio]
  B --> C{¿Cómo busca?}
  C -->|Menú| D[Categoría]
  C -->|Buscador| E[Resultados]
  C -->|Destacado| F[Ficha de producto]
  D --> F
  E --> F
  F --> G[Elige color y capacidad]
  G --> H{¿Hay unidades en bodega?}
  H -->|Sí| H1[Entrega inmediata] --> I{¿Qué hace?}
  H -->|No| H2[Bajo pedido: se importa] --> I
  I -->|Agregar al carrito| J[Carrito]
  I -->|Preguntar por WhatsApp| W1([Abre WhatsApp con el modelo])
  J --> K[Revalidar carrito contra catálogo]
  K --> L{¿Alguna línea con problema?}
  L -->|Sí| M[Marcar línea: precio nuevo / agotado] --> J
  L -->|No| N[Checkout]
  N --> O[Formulario de envío]
  O --> P{¿Datos válidos?}
  P -->|No| O
  P -->|Sí| Q[crear pedido: transacción]
  Q --> R{¿Variantes activas?}
  R -->|No| J
  R -->|Sí| S[Pedido RC-AAMM-XXXX<br/>anticipo 50% · saldo al recibir]
  S --> T{Método de pago}
  T -->|WhatsApp · MVP| U([Abre WhatsApp con resumen])
  T -->|Pasarela · fase 2| V[Pago en pasarela] --> X{¿Aprobado?}
  X -->|Sí| Y[Webhook: confirmado]
  X -->|No| Z[Queda pendiente: reintentar]
```

## 2. Selección de variante en la ficha (RF-10 a RF-14)

Lógica en `resolverVariante()` y `capacidadesPorColor()` de `src/lib/dominio/catalogo.ts`.

```mermaid
flowchart TD
  A([Abre /productos/slug]) --> B{¿Hay color y cap en la URL?}
  B -->|Sí| C[Usar color y cap de la URL]
  B -->|No| D[Primera variante con stock<br/>primer color · menor capacidad]
  C --> E[resolverVariante color, cap]
  D --> E
  E --> F{¿Existe?}
  F -->|No| D
  F -->|Sí| G[Pintar precio, stock, SKU, galería del color]
  G --> H[/Usuario cambia color/]
  H --> I[capacidadesPorColor nuevo color]
  I --> J{¿La capacidad actual existe en el nuevo color?}
  J -->|Sí| E
  J -->|No| K[Tomar la menor capacidad disponible] --> E
  G --> L[/Usuario cambia capacidad/] --> E
  E --> M[Actualizar URL ?color=&cap= sin recargar]
```

**Pseudocódigo**
```ts
const color = params.color ?? primeraConStock(producto).color;
let cap = params.cap ?? menorCapacidadConStock(producto, color);
if (!capacidadesPorColor(producto, color).includes(cap)) cap = capacidadesPorColor(producto, color)[0];
const variante = resolverVariante(producto, color, cap);
const estado = !variante ? "no-existe" : variante.stock === 0 ? "agotado"
            : variante.stock <= TIENDA.stockBajo ? "ultimas" : "disponible";
```

## 3. Catálogo: filtrar y ordenar (RF-05 a RF-07)

Implementado en `filtrarProductos()`. El orden de los pasos importa: primero lo barato (activo, categoría), al final lo caro (búsqueda de texto, variantes).

```mermaid
flowchart TD
  A[Todos los productos + variantes] --> B{¿Es admin?}
  B -->|No| C[Quitar inactivos]
  B -->|Sí| D
  C --> D{¿Filtra categoría?}
  D -->|Sí| E[idsConDescendientes categoría] --> F[Conservar productos de esas categorías]
  D -->|No| G
  F --> G{¿Texto?}
  G -->|Sí| H[Normalizar sin tildes · dividir en palabras<br/>TODAS deben aparecer en nombre, descripción, colores o SKU]
  G -->|No| I
  H --> I{¿Generación?}
  I -->|Sí| J[generacion ∈ seleccionadas]
  I -->|No| K
  J --> K{¿Filtros de variante?<br/>capacidad · color · precio · disponible}
  K -->|Sí| L[Conservar si ALGUNA variante<br/>cumple TODOS a la vez]
  K -->|No| M
  L --> M[Ordenar]
  M --> N{orden}
  N -->|relevancia| O[generación ↓ → destacado → disponible → precio ↑]
  N -->|precio-asc / desc| P[por precio desde]
  N -->|nuevos| Q[generación ↓ → fecha ↓]
  O --> R[facetas resultado → opciones de filtros]
  P --> R
  Q --> R
```

## 4. Carrito y revalidación (RF-17 a RF-21)

```mermaid
flowchart TD
  A[/Agregar variante, cantidad/] --> B{¿Variante activa?}
  B -->|No| X[Error: no disponible]
  B -->|Sí| C[total = cantidad previa + nueva]
  C --> D[limitarCantidad total, stock → min de total, stock y 5]
  D --> E{¿Resultado > 0?}
  E -->|No| Y[Error: agotado]
  E -->|Sí| F[(Guardar en IndexedDB)]

  G([Abrir carrito]) --> H[(Leer ítems)]
  H --> I[resumirCarrito ítems, catálogo actual]
  I --> J{Por cada línea}
  J --> K{¿Producto o variante inactivo?} -->|Sí| K1[problema: Ya no está disponible]
  K -->|No| L{¿stock = 0?} -->|Sí| L1[problema: Agotado]
  L -->|No| M{¿cantidad > stock?} -->|Sí| M1[problema: Solo quedan N]
  M -->|No| N[Línea OK · subtotal = precio actual × cantidad]
  K1 & L1 & M1 & N --> O[Totales · envío = 0]
  O --> P{¿Alguna línea con problema?}
  P -->|Sí| Q[Botón pagar deshabilitado]
  P -->|No| R[Ir al checkout]
```

## 5. Creación del pedido (RN-11, RN-12, RN-13)

```mermaid
flowchart TD
  A[/crear cliente, items, metodo/] --> B[validarCliente]
  B --> C{¿Errores?}
  C -->|Sí| C1[ErrorDominio DATOS_INVALIDOS con campos]
  C -->|No| D[[BEGIN TRANSACCIÓN]]
  D --> E[Leer variantes actuales con bloqueo]
  E --> F[resumirCarrito con precios de la BD]
  F --> G{¿Vacío o con problema?}
  G -->|Sí| H[[ROLLBACK]] --> H1[ErrorDominio STOCK_INSUFICIENTE / NO_DISPONIBLE]
  G -->|No| I[Por cada línea: si stock ≥ cantidad → inmediata, stock -= cantidad<br/>si no → bajo-pedido, no toca stock]
  I --> J[Generar código RC-AAMM-XXXX único]
  J --> K[Congelar ítems: nombre, color, cap, precio]
  K --> K2[anticipo = ceil 50% · saldo = total − anticipo]
  K2 --> L[INSERT pedido · estado pendiente · envío 0]
  L --> M[[COMMIT]]
  M --> N([Devolver pedido])
```

## 6. Máquina de estados del pedido (RN-14, RN-15)

Tabla `TRANSICIONES` en `src/lib/dominio/pedidos.ts`, replicada en la función SQL `cambiar_estado_pedido`.

```mermaid
stateDiagram-v2
  [*] --> pendiente: crear pedido<br/>(Esperando anticipo)
  pendiente --> confirmado: anticipo 50% recibido
  pendiente --> cancelado: no pagó / cliente desiste
  confirmado --> preparando: en importación y aduana
  confirmado --> cancelado
  preparando --> enviado: en camino · guía
  preparando --> cancelado
  enviado --> entregado: recibe y paga el saldo
  entregado --> [*]
  cancelado --> [*]

  note right of cancelado
    Al cancelar desde pendiente,
    confirmado o preparando se
    devuelve el stock de los
    ítems que salieron de bodega.
  end note
```

## 7. Panel: crear o editar un producto (RF-32 a RF-35)

```mermaid
flowchart TD
  A([Admin → Nuevo producto]) --> B[Datos generales<br/>nombre · categoría · tipo · generación · descripción]
  B --> C[slug = slugify nombre · editable]
  C --> D[Especificaciones clave → valor]
  D --> E[Colores: nombre + hex]
  E --> F[Elegir capacidades<br/>o ninguna para accesorios]
  F --> G[Generar matriz color × capacidad]
  G --> H[Asignar precio y stock por celda<br/>atajo: precio por capacidad a todos los colores]
  H --> I[Subir fotos]
  I --> I1[Redimensionar ≤1600 px · WebP en el navegador]
  I1 --> I2{Fuente de datos}
  I2 -->|local| I3[Data URL en IndexedDB]
  I2 -->|supabase| I4[Cloudinary → secure_url]
  I3 & I4 --> J[Ordenar · elegir portada · asignar color]
  J --> K[/Guardar/]
  K --> L{¿Validación OK?<br/>nombre · categoría · ≥1 variante · precios > 0}
  L -->|No| B
  L -->|Sí| M[guardarProducto p, variantes]
  M --> N{¿Slug duplicado?}
  N -->|Sí| C
  N -->|No| O[Transacción: upsert producto<br/>borrar variantes que ya no están · upsert variantes]
  O --> P([Visible en la tienda si está activo])
```

## 8. Acceso al panel (RF-30)

```mermaid
flowchart TD
  A([Visita /admin/*]) --> B[auth.sesion]
  B --> C{¿Sesión admin activa?}
  C -->|Sí| D[Mostrar panel]
  C -->|No| E[Formulario de acceso]
  E --> F{Fuente de datos}
  F -->|local| G[Comparar con NEXT_PUBLIC_ADMIN_PIN]
  F -->|supabase| H[signInWithPassword]
  H --> I{¿Credenciales OK?}
  I -->|No| E
  I -->|Sí| J[RPC es_admin]
  J --> K{¿rol = admin?}
  K -->|No| L[signOut · Sin permisos] --> E
  K -->|Sí| D
  G -->|Correcto| M[sessionStorage marca sesión] --> D
  G -->|Incorrecto| E
```

## 9. Gestión de categorías (RF-39, RF-40, RN-09)

```mermaid
flowchart TD
  A[/Eliminar categoría/] --> B[Contar subcategorías y productos]
  B --> C{¿Alguno > 0?}
  C -->|Sí| D[ErrorDominio CATEGORIA_EN_USO<br/>Mueve o elimina primero su contenido]
  C -->|No| E[Eliminar]
```

## 10. Persistencia local: ¿qué pasa al cerrar la página?

```mermaid
flowchart LR
  A[Admin sube un producto] --> B[(IndexedDB<br/>base redcasv)]
  C[Cliente agrega al carrito] --> B
  B --> D[Cierra pestaña / navegador / apaga PC]
  D --> E[Vuelve a entrar]
  E --> F{¿Borró los datos del sitio?}
  F -->|No| G[Todo sigue ahí ✓]
  F -->|Sí| H[Se vuelve a sembrar el catálogo base<br/>se pierden los cambios locales]
```

> **Ojo:** IndexedDB es **por navegador y por dispositivo**. Lo que el admin cargue en su PC no lo ve un cliente desde su celular. Por eso el modo local sirve para **desarrollo y demostración**; para publicar la tienda hay que pasar a Supabase ([arquitectura.md §10](arquitectura.md#10-cómo-pasar-de-local-a-supabase)).
