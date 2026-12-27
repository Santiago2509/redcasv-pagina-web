/**
 * Contratos (puertos) de la capa de datos — patrón Repository.
 *
 * La interfaz de usuario SOLO conoce estas interfaces. Debajo puede haber:
 *   - adaptador local  → IndexedDB (Dexie), persiste en el navegador.
 *   - adaptador Supabase → Postgres + Auth + RLS.
 * Cambiar de uno a otro es una variable de entorno: NEXT_PUBLIC_DATA_SOURCE.
 */
import type {
  Categoria,
  CambioEstado,
  DatosCliente,
  EstadoPedido,
  FiltroProductos,
  Id,
  ItemCarrito,
  MetodoPago,
  Pedido,
  Producto,
  ProductoConVariantes,
  TasaDolar,
  Variante,
} from "@/types/dominio";

export type NuevaCategoria = Omit<Categoria, "id"> & { id?: Id };
export type NuevoProducto = Omit<Producto, "id" | "creadoEn" | "actualizadoEn"> & { id?: Id };
export type NuevaVariante = Omit<Variante, "id" | "productoId"> & { id?: Id };

export interface CatalogoRepositorio {
  listarCategorias(): Promise<Categoria[]>;
  guardarCategoria(c: NuevaCategoria): Promise<Categoria>;
  /** Falla si la categoría tiene productos o subcategorías. */
  eliminarCategoria(id: Id): Promise<void>;

  listarProductos(filtro?: FiltroProductos): Promise<ProductoConVariantes[]>;
  obtenerProducto(slugOId: string): Promise<ProductoConVariantes | null>;
  /** Crea o actualiza el producto y reemplaza su conjunto de variantes. */
  guardarProducto(p: NuevoProducto, variantes: NuevaVariante[]): Promise<ProductoConVariantes>;
  eliminarProducto(id: Id): Promise<void>;
  actualizarVariante(id: Id, cambios: Partial<Pick<Variante, "precioCOP" | "precioUSD" | "precioAnteriorCOP" | "stock" | "activa">>): Promise<Variante>;
}

export interface CrearPedidoEntrada {
  cliente: DatosCliente;
  items: ItemCarrito[];
  metodoPago: MetodoPago;
}

export interface PedidoRepositorio {
  /**
   * Revalida precios y stock contra el catálogo, descuenta stock y guarda el pedido,
   * todo en una sola transacción. Lanza ErrorDominio si algo no cuadra.
   */
  crear(entrada: CrearPedidoEntrada): Promise<Pedido>;
  obtener(idOCodigo: string): Promise<Pedido | null>;
  listar(filtro?: { estado?: EstadoPedido }): Promise<Pedido[]>;
  cambiarEstado(id: Id, estado: EstadoPedido, nota?: string): Promise<Pedido>;
}

/** El carrito siempre vive en el dispositivo (también en modo Supabase). */
export interface CarritoRepositorio {
  obtener(): Promise<ItemCarrito[]>;
  agregar(item: Omit<ItemCarrito, "agregadoEn">): Promise<void>;
  cambiarCantidad(varianteId: Id, cantidad: number): Promise<void>;
  quitar(varianteId: Id): Promise<void>;
  vaciar(): Promise<void>;
}

export interface AlmacenImagenes {
  /** Devuelve la URL pública a guardar en ImagenProducto.url */
  subir(archivo: File | Blob, nombre: string): Promise<string>;
  eliminar(url: string): Promise<void>;
}

export interface SesionAdmin {
  activa: boolean;
  correo?: string;
}

export interface AuthAdmin {
  sesion(): Promise<SesionAdmin>;
  iniciar(credencial: { correo?: string; clave: string }): Promise<SesionAdmin>;
  cerrar(): Promise<void>;
}

/** Tasa del dólar con la que se pasan a pesos los precios en USD. */
export interface DolarRepositorio {
  obtener(): Promise<TasaDolar>;
  guardar(tasa: TasaDolar): Promise<void>;
}

export interface Repositorios {
  catalogo: CatalogoRepositorio;
  pedidos: PedidoRepositorio;
  carrito: CarritoRepositorio;
  imagenes: AlmacenImagenes;
  auth: AuthAdmin;
  dolar: DolarRepositorio;
}

export class ErrorDominio extends Error {
  constructor(
    public codigo:
      | "STOCK_INSUFICIENTE"
      | "VARIANTE_NO_DISPONIBLE"
      | "TRANSICION_INVALIDA"
      | "NO_ENCONTRADO"
      | "CATEGORIA_EN_USO"
      | "SLUG_DUPLICADO"
      | "DATOS_INVALIDOS"
      | "NO_AUTORIZADO",
    mensaje: string,
    public detalle?: unknown,
  ) {
    super(mensaje);
    this.name = "ErrorDominio";
  }
}

export type { CambioEstado };
