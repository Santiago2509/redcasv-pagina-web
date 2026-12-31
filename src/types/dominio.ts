/**
 * Modelo de dominio de Redcasv.
 * Estos tipos son la fuente única de verdad: tanto el adaptador local (IndexedDB)
 * como el de Supabase leen y devuelven exactamente estas formas.
 */

export type Id = string;
export type FechaISO = string;

/* ───────────── Catálogo ───────────── */

export interface Categoria {
  id: Id;
  slug: string;
  nombre: string;
  descripcion?: string;
  /** null = categoría raíz. Permite subcategorías (iPhone → iPhone 17). */
  padreId: Id | null;
  orden: number;
  imagenUrl?: string;
  activa: boolean;
}

export type TipoProducto = "iphone" | "mac" | "ipad" | "accesorio";

export interface ColorOpcion {
  nombre: string;
  /** Color aproximado para el selector (swatch). */
  hex: string;
}

export interface ImagenProducto {
  id: Id;
  /** URL de Cloudinary, o data URL en modo local. */
  url: string;
  alt: string;
  orden: number;
  /** Si la foto corresponde a un color específico. */
  color?: string;
}

export interface Producto {
  id: Id;
  slug: string;
  nombre: string;
  categoriaId: Id;
  tipo: TipoProducto;
  /** 15, 16, 17, 18… solo para iPhone. */
  generacion?: number;
  descripcion: string;
  /** Pares etiqueta → valor (Pantalla, Chip, Cámara…). */
  especificaciones: Record<string, string>;
  colores: ColorOpcion[];
  imagenes: ImagenProducto[];
  destacado: boolean;
  nuevo: boolean;
  activo: boolean;
  /** Precio de lanzamiento / actual en Apple US. Solo referencia interna. */
  precioReferenciaUSD?: number;
  creadoEn: FechaISO;
  actualizadoEn: FechaISO;
}

/** Unidad vendible: combinación concreta de color + capacidad. */
export interface Variante {
  id: Id;
  productoId: Id;
  sku: string;
  color: string;
  /** null para accesorios sin capacidad. */
  capacidadGB: number | null;
  /**
   * Precio en dólares que fija Redcasv (ya con envío y ganancia). Si existe, manda:
   * precioCOP se calcula con la tasa del día al leer el catálogo.
   */
  precioUSD?: number;
  /** Precio final en COP, con envío nacional incluido (calculado desde precioUSD si existe). */
  precioCOP: number;
  precioAnteriorCOP?: number;
  stock: number;
  activa: boolean;
  /** true mientras Redcasv no haya fijado el precio real. */
  precioProvisional?: boolean;
}

export interface ProductoConVariantes extends Producto {
  variantes: Variante[];
}

/* ───────────── Dólar ───────────── */

export interface TasaDolar {
  /** Pesos por dólar. */
  valorCOP: number;
  /** Día de vigencia de la tasa (YYYY-MM-DD). */
  fecha: string;
  /** trm = TRM oficial (Superfinanciera); mercado = tasa de respaldo; referencia = valor fijo de la tienda. */
  fuente: "trm" | "mercado" | "referencia";
}

/* ───────────── Carrito ───────────── */

export interface ItemCarrito {
  varianteId: Id;
  productoId: Id;
  cantidad: number;
  agregadoEn: FechaISO;
}

/* ───────────── Pedidos ───────────── */

export type EstadoPedido =
  | "pendiente" // creado, esperando el anticipo del 50%
  | "confirmado" // anticipo recibido
  | "preparando" // en importación y nacionalización (o alistando si es inmediata)
  | "enviado" // en camino al cliente
  | "entregado" // recibido y saldo pagado
  | "cancelado";

export type MetodoPago = "whatsapp" | "pasarela";

export interface DatosCliente {
  nombre: string;
  tipoDocumento: "CC" | "CE" | "NIT" | "PP";
  documento: string;
  telefono: string;
  correo: string;
  departamento: string;
  ciudad: string;
  direccion: string;
  notas?: string;
}

export type Modalidad = "inmediata" | "bajo-pedido";

/** Copia congelada del producto al momento de la compra. */
export interface ItemPedido {
  varianteId: Id;
  productoId: Id;
  nombreProducto: string;
  color: string;
  capacidadGB: number | null;
  precioUnitarioCOP: number;
  /** Precio en dólares al momento de la compra, si el producto se maneja en USD. */
  precioUnitarioUSD?: number;
  cantidad: number;
  /** inmediata = salió de bodega (se descontó stock); bajo-pedido = se importa. */
  modalidad: Modalidad;
}

export interface CambioEstado {
  estado: EstadoPedido;
  fecha: FechaISO;
  nota?: string;
}

export interface Pedido {
  id: Id;
  /** Código legible: RC-2612-4F7K */
  codigo: string;
  cliente: DatosCliente;
  items: ItemPedido[];
  subtotalCOP: number;
  /** Siempre 0: el envío nacional va incluido en el precio. */
  envioCOP: number;
  totalCOP: number;
  /** 50% que se paga al hacer el pedido. */
  anticipoCOP: number;
  /** Saldo que se paga al recibir el equipo. */
  saldoCOP: number;
  metodoPago: MetodoPago;
  estado: EstadoPedido;
  historial: CambioEstado[];
  /** Tasa del dólar con la que se calcularon los precios del pedido. */
  tasaUSD?: TasaDolar;
  /** Referencia de la pasarela cuando exista. */
  referenciaPago?: string;
  creadoEn: FechaISO;
  actualizadoEn: FechaISO;
}

/* ───────────── Filtros ───────────── */

export type OrdenProductos = "relevancia" | "precio-asc" | "precio-desc" | "nuevos";

export interface FiltroProductos {
  categoriaId?: Id;
  /** Incluye productos de subcategorías de categoriaId. */
  incluirSubcategorias?: boolean;
  texto?: string;
  generaciones?: number[];
  capacidadesGB?: number[];
  colores?: string[];
  precioMin?: number;
  precioMax?: number;
  soloDisponibles?: boolean;
  soloDestacados?: boolean;
  incluirInactivos?: boolean; // solo admin
  orden?: OrdenProductos;
}
