# Redcasv — Requerimientos funcionales (borrador v0.1)

> Estado: **en levantamiento**. Este documento se completa con las respuestas de Redcasv antes de empezar a construir.
> Prioridad: **M** = obligatorio (MVP) · **S** = debería · **C** = podría (fase 2).

## 1. Actores

| Actor | Descripción |
|---|---|
| Visitante | Navega el catálogo sin registrarse. |
| Cliente | Usuario registrado que compra y consulta sus pedidos. |
| Administrador | Personal de Redcasv que gestiona productos, categorías, inventario y pedidos. |

## 2. Catálogo (público)

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-01 | Ver página de inicio con productos destacados, novedades y banners promocionales. | M |
| RF-02 | Navegar por categorías (ej. iPhone, AirPods, Apple Watch, iPad, Mac, Accesorios) y subcategorías. | M |
| RF-03 | Ver listado de productos con imagen, nombre, precio, precio anterior (si hay descuento) y disponibilidad. | M |
| RF-04 | Filtrar por categoría, rango de precio, condición (nuevo / exhibición / reacondicionado), capacidad y color. | M |
| RF-05 | Ordenar por precio, novedad y más vendidos. | S |
| RF-06 | Buscar productos por texto (nombre, modelo, referencia). | M |
| RF-07 | Ver detalle de producto: galería de fotos, descripción, especificaciones, variantes (capacidad/color), precio, stock y garantía. | M |
| RF-08 | Seleccionar variante y ver precio/stock de esa variante. | M |
| RF-09 | Ver productos relacionados / accesorios compatibles. | S |
| RF-10 | Compartir producto por WhatsApp y redes. | S |

## 3. Carrito y compra

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-11 | Agregar, modificar cantidad y quitar productos del carrito (persistente entre visitas). | M |
| RF-12 | Ver resumen del carrito con subtotal, envío y total. | M |
| RF-13 | Checkout como invitado o con cuenta. | M |
| RF-14 | Capturar datos de envío (nombre, documento, teléfono, dirección, ciudad). | M |
| RF-15 | Elegir método de entrega: envío a domicilio o recogida en tienda. | M |
| RF-16 | Pagar en línea con pasarela colombiana (ePayco / Wompi / Mercado Pago — **por definir**). | M |
| RF-17 | Opción alternativa "Finalizar pedido por WhatsApp" con el resumen del carrito. | S |
| RF-18 | Aplicar cupones de descuento. | C |
| RF-19 | Enviar confirmación de pedido por correo (y/o WhatsApp). | M |

## 4. Cuenta del cliente

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-20 | Registrarse e iniciar sesión (correo/contraseña y Google). | S |
| RF-21 | Ver historial y estado de pedidos. | S |
| RF-22 | Guardar direcciones de envío. | C |
| RF-23 | Lista de deseos / favoritos. | C |

## 5. Panel de administración

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-24 | Acceso restringido al panel con autenticación y rol de administrador. | M |
| RF-25 | Crear, editar, ocultar y eliminar productos. | M |
| RF-26 | Subir múltiples imágenes por producto (Cloudinary), reordenarlas y elegir portada. | M |
| RF-27 | Gestionar variantes por producto (capacidad, color, condición) con precio y stock propios. | M |
| RF-28 | Crear, editar, ordenar y eliminar categorías y subcategorías. | M |
| RF-29 | Marcar productos como destacados, nuevos o en oferta. | M |
| RF-30 | Controlar inventario: stock por variante y alerta de stock bajo. | S |
| RF-31 | Ver y gestionar pedidos, cambiando su estado (pendiente, pagado, enviado, entregado, cancelado). | M |
| RF-32 | Gestionar banners de la página de inicio. | S |
| RF-33 | Ver reportes básicos: ventas por periodo y productos más vendidos. | C |
| RF-34 | Carga masiva de productos por CSV/Excel. | C |

## 6. Contenido e información

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF-35 | Páginas de información: quiénes somos, garantía, envíos, devoluciones, términos y privacidad. | M |
| RF-36 | Botón flotante de WhatsApp y datos de contacto/ubicación de la tienda. | M |
| RF-37 | Enlaces a redes sociales de Redcasv. | M |

## 7. Requerimientos no funcionales (resumen)

- Diseño responsive, mobile-first, con estética premium acorde a productos Apple.
- Carga rápida (Lighthouse ≥ 90 en rendimiento) e imágenes optimizadas.
- SEO: URLs amigables, metadatos y datos estructurados de producto.
- Seguridad: datos de pago nunca pasan por nuestro servidor (los maneja la pasarela); políticas RLS en Supabase.
- Cumplimiento de la Ley 1581 de 2012 (tratamiento de datos personales en Colombia).

## 8. Preguntas abiertas para Redcasv

1. ¿Qué categorías y cuántos productos aproximados tendrán al lanzar?
2. ¿Venden equipos nuevos, de exhibición, usados o reacondicionados? ¿Cada unidad tiene condición/batería distinta?
3. ¿Pasarela de pago preferida? ¿Aceptarán contraentrega o pago por WhatsApp?
4. ¿Envían a todo el país o solo localmente? ¿Cómo se calcula el envío?
5. ¿Manejan precios mayoristas o financiación (cuotas, Addi, Sistecrédito)?
6. ¿Quién administrará el panel y cuántos usuarios admin necesitan?
7. ¿Necesitan facturación electrónica (DIAN) integrada?
8. ¿Tienen logo, paleta de colores y fotos propias de los productos?
9. ¿Dominio propio? (ej. redcasv.com / redcasv.co)
