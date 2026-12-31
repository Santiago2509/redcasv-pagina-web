# Redcasv — Especificación de requerimientos (v0.3)

> **Estado:** v0.3, ajustada al documento "Qué es Redcasv Import" (modelo bajo pedido 50/50) y a la identidad visual de la marca. Falta definir la pasarela de pago.
> **Prioridad:** **M** = obligatorio en el MVP · **S** = debería · **C** = podría (fase 2).
> Documentos relacionados: [arquitectura.md](arquitectura.md) · [flujos.md](flujos.md) · [catalogo.md](catalogo.md)

---

## 0. Decisiones de negocio confirmadas

| # | Decisión | Impacto en el sistema |
|---|---|---|
| D-1 | **Todos los equipos son nuevos.** | No existe el atributo "condición" ni el filtro de estado o batería. Una variante es solo **color + capacidad**. |
| D-2 | **Catálogo base: iPhone 15 → iPhone 18**, todos los modelos, tomando como referencia Apple EE. UU. | 17 modelos y 211 variantes ya cargados de entrada ([catalogo.md](catalogo.md)). |
| D-3 | **Envíos a todo Colombia, con el costo incluido en el precio.** | `envioCOP = 0` siempre. No hay calculadora de envío ni costo por ciudad. La interfaz muestra "Envío gratis a todo Colombia". |
| D-4 | **Redcasv fija el precio en COP de cada variante.** | Los precios de entrada son provisionales (precio USD × TRM de referencia) y llevan la marca `precioProvisional` hasta que el admin los edite. |
| D-5 | **Por ahora, base de datos local persistente; después, Supabase.** | Hay una capa Repository con dos adaptadores (IndexedDB y Supabase) y se cambia de uno a otro con una variable de entorno. |
| D-6 | Equipos importados de EE. UU. | Desde el iPhone 14, los modelos de EE. UU. **solo usan eSIM**. Se muestra en la ficha (`SIM: Solo eSIM`) para evitar devoluciones. |
| D-7 | **Venta bajo pedido con pago 50/50** (documento de la empresa). El cliente paga el 50% al pedir y el 50% al recibir. | Un producto sin unidades en bodega **igual se puede comprar**. `stock` = unidades listas para entrega inmediata. Cada ítem del pedido queda como `inmediata` (descuenta bodega) o `bajo-pedido` (se importa). El pedido guarda `anticipoCOP` y `saldoCOP`. |
| D-8 | Flujo de la empresa: pedido + 50% → importación (EE. UU., China o Corea) → nacionalización → entrega + saldo. | Los estados del pedido se muestran como: Esperando anticipo → Anticipo recibido → En importación → En camino → Entregado. |
| D-9 | Tiempo de entrega bajo pedido: "8 a 12 días hábiles, según tu ubicación, después de confirmar el pedido" (texto pedido por Redcasv, dic-2026). | Configurable en `src/config/tienda.ts` (`entregaBajoPedido`). **Confirmar con la empresa.** |
| D-10 | Identidad visual: tema oscuro, franja degradada teal (#2E8A8C) → lima (#7CC242) y ondas de líneas, como en sus catálogos. Logo animado como pantalla de carga. | Ver `src/app/globals.css` y `src/components/marca/`. |

### Pendientes por confirmar con Redcasv
- **P-1** Pasarela de pago: Wompi, ePayco o Mercado Pago. Mientras se define, el MVP cierra la venta por **WhatsApp** (RF-26).
- **P-2** Garantía que ofrecen (meses, quién la cubre) para el texto de la ficha y de la página de garantía.
- **P-3** ¿Factura electrónica DIAN integrada o manual?
- **P-4** Número de WhatsApp, redes sociales, dirección física y horario.
- **P-5** Logo original en vector (SVG/AI): el actual es una reconstrucción fiel hecha a partir de la imagen.
- **P-6** **Retoma de equipos** (aparece en sus facturas: "retoma de iPhone por $2.100.000"). ¿Se ofrece en la página? Sería un RF nuevo: el cliente describe su equipo y Redcasv le cotiza el descuento.
- **P-7** Otras marcas y productos: el documento menciona Samsung, Xiaomi, smartwatches y tablets, y sus catálogos incluyen cámaras **Insta360**. Ya existe la categoría Cámaras › Insta360 y se cargan desde el panel ("Nuevo producto").
- **P-8** Venta mayorista (20% de sus ingresos según el documento): ¿precios especiales para revendedores en la web? Fase 2.

---

## 1. Actores y permisos

| Actor | Puede | No puede |
|---|---|---|
| **Visitante** | Ver catálogo, buscar, filtrar, armar carrito, comprar como invitado, consultar un pedido con código + documento. | Entrar al panel. |
| **Administrador** | Todo lo anterior + gestionar categorías, productos, variantes, precios, stock, imágenes y pedidos. | Saltarse la máquina de estados del pedido. |

> El registro de clientes queda para la fase 2 (RF-40). El MVP permite comprar como invitado para no meter fricción en la compra.

---

## 2. Mapa del sitio

| Ruta | Página | Requerimientos |
|---|---|---|
| `/` | Inicio | RF-01 – RF-03 |
| `/categorias/[slug]` | Listado por categoría (ej. `/categorias/iphone-17`) | RF-04 – RF-09 |
| `/buscar?q=` | Resultados de búsqueda | RF-06 |
| `/productos/[slug]` | Detalle de producto | RF-10 – RF-16 |
| `/carrito` | Carrito | RF-17 – RF-21 |
| `/checkout` | Datos de envío y pago | RF-22 – RF-27 |
| `/pedido/[codigo]` | Confirmación y seguimiento | RF-28 – RF-29 |
| `/garantia`, `/envios`, `/terminos`, `/privacidad`, `/nosotros` | Páginas informativas | RF-50 |
| `/admin` | Inicio de sesión y resumen del panel | RF-30, RF-48 |
| `/admin/productos`, `/admin/productos/[id]` | Gestión de productos | RF-31 – RF-38 |
| `/admin/categorias` | Gestión de categorías | RF-39 – RF-41 |
| `/admin/pedidos`, `/admin/pedidos/[id]` | Gestión de pedidos | RF-42 – RF-46 |

---

## 3. Catálogo público

### RF-01 · Inicio con secciones · M
La página de inicio muestra, en este orden: hero con el producto estrella (el destacado de mayor generación), la franja de beneficios (envío incluido a todo Colombia, equipos nuevos, garantía), la grilla de **destacados**, accesos a categorías y los modelos de la **última generación**.
- **CA-1** Si no hay productos destacados, la sección no aparece; nunca queda un bloque vacío.
- **CA-2** Cada tarjeta muestra el precio "desde" (RN-03) y lleva al detalle.

### RF-02 · Navegación por categorías · M
Menú con árbol de categorías de dos niveles: **iPhone** (iPhone 18, 17, 16, 15) y **Accesorios** (Fundas, Cargadores y cables, MagSafe, Audio, Protectores).
- **CA-1** Las categorías inactivas no aparecen.
- **CA-2** Al abrir una categoría padre se ven también los productos de sus subcategorías (RN-06).
- **CA-3** El orden de las categorías lo define el admin con el campo `orden`.

### RF-03 · Tarjeta de producto · M
Imagen de portada, nombre, puntos de color, precio "desde", insignia **Nuevo** (generación 18) y estado **Agotado** si no queda stock en ninguna variante.
- **CA-1** Si el producto aún no tiene fotos, se muestra un placeholder de marca, nunca una imagen rota.

### RF-04 · Listado paginado · M
Grilla responsive con 12 productos por página o scroll infinito (se decide en el diseño).

### RF-05 · Filtros · M
Por **generación** (15–18), **capacidad** (128 GB – 2 TB), **color**, **rango de precio** y **solo disponibles**.
- **CA-1** Las opciones de cada filtro se calculan a partir de los productos visibles (facetas), así nunca aparece un filtro que deje cero resultados al abrirlo.
- **CA-2** Los filtros por variante se cumplen **en la misma variante** (RN-07). Ejemplo: "Negro + 1 TB" solo muestra modelos que tienen la combinación Negro 1 TB.
- **CA-3** Los filtros quedan en la URL (`?cap=1024&color=Negro`) para poder compartir y volver atrás.

### RF-06 · Búsqueda · M
Campo de búsqueda global que encuentra coincidencias por nombre, descripción, color o SKU.
- **CA-1** No distingue tildes ni mayúsculas: "cosmico" encuentra "Naranja cósmico".
- **CA-2** Con varias palabras, todas deben aparecer (búsqueda AND): "17 pro max".
- **CA-3** Sugerencias en vivo mientras se escribe, con debounce de 250 ms · S.

### RF-07 · Ordenamiento · M
Relevancia (por defecto), precio menor a mayor, precio mayor a menor y más nuevos (RN-08).

### RF-08 · Estados vacíos y de carga · M
Skeletons mientras carga y un mensaje con un botón para limpiar filtros cuando no hay resultados.

### RF-09 · Migas de pan · S
Inicio › iPhone › iPhone 17 › iPhone 17 Pro.

### RF-10 · Detalle de producto · M
Galería, nombre, descripción, selector de **color** y de **capacidad**, precio de la variante elegida, stock, especificaciones, garantía y la nota "Envío incluido a todo Colombia".

### RF-11 · Selección de variante · M
- **CA-1** Al abrir la ficha queda seleccionada la primera variante **con stock**: primer color disponible, menor capacidad.
- **CA-2** Al cambiar de color, las capacidades que no existen en ese color se deshabilitan y las agotadas se marcan como "Agotado".
- **CA-3** Precio, stock y SKU se actualizan sin recargar la página.
- **CA-4** La selección se refleja en la URL (`?color=Plata&cap=512`).

### RF-12 · Galería por color · S
Si una imagen tiene asignado un `color`, la galería muestra primero las fotos del color elegido.

### RF-13 · Indicador de stock · M
"Disponible", "¡Últimas N unidades!" cuando el stock es menor o igual a `stockBajo` (2), o "Agotado".

### RF-14 · Agregar al carrito · M
- **CA-1** El botón se deshabilita si la variante está agotada o inactiva.
- **CA-2** Al agregar aparece una confirmación (toast o mini-carrito) con la opción de ir al carrito.
- **CA-3** Se respeta RN-10, el tope de unidades.

### RF-15 · Comprar por WhatsApp desde la ficha · M
Botón secundario que abre WhatsApp con el mensaje "Hola, me interesa el iPhone 17 Pro 512 GB Plata…".

### RF-16 · Productos relacionados · S
Otros modelos de la misma generación y accesorios compatibles.

---

## 4. Carrito y checkout

### RF-17 · Carrito persistente · M
El carrito se guarda en el dispositivo y sobrevive a cerrar el navegador.

### RF-18 · Editar carrito · M
Cambiar la cantidad (1 a 5) o quitar una línea.

### RF-19 · Revalidación del carrito · M
Cada vez que se abre el carrito se cruza con el catálogo actual (RN-11).
- **CA-1** Si el precio cambió, se muestra el precio nuevo.
- **CA-2** Si la variante se agotó o se desactivó, la línea queda marcada y **no se puede pagar** hasta quitarla o ajustarla.

### RF-20 · Resumen · M
Subtotal, envío "Incluido", total y cantidad de unidades.

### RF-21 · Ícono del carrito con contador · M

### RF-22 · Checkout como invitado · M
Formulario con nombre, tipo y número de documento, celular, correo, departamento, ciudad, dirección y notas.

### RF-23 · Validaciones del formulario · M
Celular colombiano de 10 dígitos que empiece por 3, correo válido, documento alfanumérico de 5 a 15 caracteres y dirección de al menos 6 caracteres. Los errores aparecen debajo de cada campo.

### RF-24 · Departamentos y ciudades · M
Lista desplegable de los 32 departamentos más Bogotá D.C.; la ciudad es texto libre con autocompletado · S.

### RF-25 · Aceptación de términos y tratamiento de datos · M
Casilla obligatoria que enlaza a los términos y a la política de privacidad (Ley 1581 de 2012).

### RF-26 · Cierre por WhatsApp (MVP) · M
1. Se crea el pedido en estado `pendiente` y se descuenta el stock (RN-12).
2. Se muestra la confirmación con el código **RC-AAMM-XXXX**.
3. El botón "Enviar pedido por WhatsApp" abre el chat con el resumen ya escrito.
4. El admin confirma el pago a mano y cambia el estado a `confirmado`.

### RF-27 · Pago con pasarela · M (cuando se resuelva P-1)
Redirección o widget de la pasarela; el webhook cambia el pedido a `confirmado` y guarda `referenciaPago`. La interfaz `metodoPago: "pasarela"` ya está prevista.

### RF-28 · Página de confirmación · M
Código, resumen, total, estado y siguientes pasos.

### RF-29 · Seguimiento del pedido · S
Con el código y el número de documento se consulta el estado y su línea de tiempo (historial).

---

## 5. Panel de administración

### RF-30 · Acceso al panel · M
- **Modo local:** clave de administrador (`NEXT_PUBLIC_ADMIN_PIN`), válida solo durante la sesión del navegador. Es solo para desarrollo y demostración.
- **Modo Supabase:** correo y contraseña con Supabase Auth, más `perfiles.rol = 'admin'`, verificado también en la base de datos con RLS.
- **CA-1** Todas las rutas `/admin/*` redirigen al inicio de sesión si no hay sesión de administrador.

### RF-31 · Listado de productos · M
Tabla con foto, nombre, categoría, número de variantes, stock total, rango de precios, activo/inactivo y la insignia "Precio provisional" si alguna variante lo tiene. Permite buscar y filtrar.

### RF-32 · Crear o editar producto · M
Campos: nombre, slug (se genera solo y se puede editar), categoría, tipo, generación, descripción, especificaciones (pares clave–valor dinámicos), colores (nombre + hex), destacado, nuevo y activo.
- **CA-1** El slug es único; si se repite, aparece el error "Ya existe un producto con esa URL".
- **CA-2** No se puede guardar sin al menos una variante.

### RF-33 · Generador de variantes · M
Se eligen colores y capacidades y el sistema crea la **matriz** color × capacidad. Después se edita el precio y el stock de cada celda, o se aplica un precio por capacidad a todos los colores con un solo clic.

### RF-34 · Edición rápida de precio y stock · M
Edición en línea desde el listado. Al editar un precio se quita la marca de provisional (RN-04).

### RF-35 · Imágenes · M
Subida múltiple con arrastrar y soltar, reordenamiento, elección de portada, asignación de color y texto alternativo.
- **CA-1** Las imágenes se redimensionan en el navegador a un máximo de 1600 px y se convierten a WebP antes de subirlas.
- **CA-2** Modo local: se guardan dentro de IndexedDB. Modo Supabase: se suben a Cloudinary (`redcasv/productos`).

### RF-36 · Activar o desactivar · M
Un producto o variante inactivo desaparece de la tienda pero conserva su historial y sus pedidos.

### RF-37 · Eliminar producto · M
Pide confirmación. Elimina también sus variantes; los pedidos ya hechos conservan su copia congelada (RN-13).

### RF-38 · Alerta de stock bajo · S
Insignia en el panel con las variantes que tienen stock menor o igual a 2.

### RF-39 · Gestión de categorías · M
Crear, editar, reordenar y activar o desactivar categorías en dos niveles.

### RF-40 · Restricción al eliminar categorías · M
Una categoría que tiene productos o subcategorías **no se puede eliminar** (RN-09).

### RF-41 · Imagen de categoría · S

### RF-42 · Listado de pedidos · M
Tabla con código, fecha, cliente, ciudad, total, estado y método de pago, con filtro por estado.

### RF-43 · Detalle del pedido · M
Datos del cliente, ítems, totales y línea de tiempo, más botones para contactar por WhatsApp y llamar.

### RF-44 · Cambio de estado · M
Solo se ofrecen las transiciones válidas (RN-14) y se puede agregar una nota opcional.
- **CA-1** Al cancelar se devuelve el stock automáticamente (RN-15).

### RF-45 · Imprimir o descargar la orden · S

### RF-46 · Notificación de pedido nuevo · S
Correo al admin en modo Supabase (Edge Function).

### RF-47 · Carga masiva por CSV · C

### RF-48 · Tablero de resumen · S
Pedidos del día y de la semana, ventas del mes, número de pendientes y stock bajo.

---

## 6. Contenido

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-49 | Botón flotante de WhatsApp en todas las páginas de la tienda. | M |
| RF-50 | Páginas informativas: garantía, envíos (incluidos, tiempos estimados), términos, privacidad y nosotros. | M |
| RF-51 | Footer con contacto, redes, dirección y enlaces legales. | M |
| RF-52 | Banners del inicio editables desde el panel. | C |

---

## 7. Reglas de negocio

| ID | Regla |
|---|---|
| RN-01 | Una **variante** es la unidad vendible: producto + color + capacidad. Tiene SKU, precio, stock y estado propios. |
| RN-02 | Todos los precios están en **COP, con IVA y envío incluidos**. No hay costos que se sumen en el checkout. |
| RN-03 | El precio "desde" de un producto es el menor precio entre sus variantes activas. |
| RN-04 | Los precios de la semilla son provisionales: `ceil(USD × TRM_referencia / 10.000) × 10.000`. Dejan de serlo cuando el admin edita el precio. |
| RN-05 | Un producto se considera **disponible** si está activo y la suma del stock de sus variantes activas es mayor que 0. |
| RN-06 | Filtrar por una categoría padre incluye los productos de todas sus descendientes. |
| RN-07 | Los filtros de capacidad, color, precio y disponibilidad se evalúan sobre **la misma variante**. |
| RN-08 | Relevancia = generación más reciente → destacados → disponibles → precio menor. "Más nuevos" = generación descendente. |
| RN-09 | No se elimina una categoría que tenga productos o subcategorías. |
| RN-10 | Máximo **5 unidades por variante** en el carrito. Como se vende bajo pedido (D-7), el stock no limita la compra. |
| RN-11 | El precio que se cobra es el del catálogo **en el momento de crear el pedido**, nunca el guardado en el carrito ni el que envía el navegador. |
| RN-12 | Al crear el pedido, si hay bodega suficiente la línea es `inmediata` y descuenta stock dentro de la transacción; si no, es `bajo-pedido` y no toca el stock. |
| RN-13 | Cada pedido guarda una **copia congelada** de nombre, color, capacidad y precio de cada ítem. |
| RN-14 | Estados del pedido: `pendiente → confirmado → preparando → enviado → entregado`; se puede cancelar desde `pendiente`, `confirmado` o `preparando`. |
| RN-15 | Al cancelar un pedido se devuelve el stock de sus ítems `inmediata`. Un pedido `enviado` ya no se puede cancelar: pasa a devolución, fase 2. |
| RN-18 | Anticipo = 50% del total redondeado hacia arriba a la centena; saldo = total − anticipo. |
| RN-16 | El código de pedido es `RC-AAMM-XXXX`, sin caracteres ambiguos (0/O, 1/I), y es único. |
| RN-17 | Un pedido `pendiente` por WhatsApp que no se confirma en 48 h se cancela y libera el stock · S (job en modo Supabase). |

---

## 8. Requerimientos no funcionales

| ID | Requerimiento |
|---|---|
| RNF-01 | **Persistencia local:** en modo local los datos viven en IndexedDB y sobreviven a cerrar la pestaña, el navegador o reiniciar el equipo. Son datos **por navegador**: lo que se carga en un equipo no se ve en otro. Para que todos vean lo mismo hay que pasar a Supabase. |
| RNF-02 | **Intercambiabilidad:** la UI no importa Dexie ni Supabase, solo `repos()`. Cambiar de fuente de datos = cambiar `NEXT_PUBLIC_DATA_SOURCE`. |
| RNF-03 | **Responsive mobile-first** (360 px → 1440 px) con estética premium acorde a Apple. |
| RNF-04 | **Rendimiento:** LCP < 2,5 s en 4G y Lighthouse ≥ 90 en rendimiento y accesibilidad. |
| RNF-05 | **SEO:** URLs con slug, metadatos por página, Open Graph y datos estructurados `Product` en schema.org. |
| RNF-06 | **Accesibilidad:** contraste AA, navegación con teclado, `alt` en las imágenes y foco visible. |
| RNF-07 | **Seguridad (Supabase):** RLS en todas las tablas; pedidos creados solo mediante la función `crear_pedido`; service role solo en el servidor; datos de tarjeta solo en la pasarela. |
| RNF-08 | **Privacidad:** cumplimiento de la Ley 1581 de 2012, con política visible y aceptación explícita. |
| RNF-09 | **Calidad:** las reglas de negocio están en funciones puras con pruebas automáticas (`npm test`). |
