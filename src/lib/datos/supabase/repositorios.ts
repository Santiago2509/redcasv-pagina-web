/**
 * Adaptador SUPABASE de la capa de datos. Mismos contratos que el local.
 * Se activa con NEXT_PUBLIC_DATA_SOURCE=supabase y requiere haber corrido
 * supabase/migrations/0001_esquema_inicial.sql y el script de semilla.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { filtrarProductos, slugify } from "@/lib/dominio/catalogo";
import type { Categoria, Pedido, Producto, ProductoConVariantes, Variante } from "@/types/dominio";
import {
  ErrorDominio,
  type AlmacenImagenes,
  type AuthAdmin,
  type CatalogoRepositorio,
  type CarritoRepositorio,
  type DolarRepositorio,
  type PedidoRepositorio,
  type Repositorios,
} from "../contratos";

/* ───────── Mapeo snake_case (BD) ⇄ camelCase (dominio) ───────── */
/* eslint-disable @typescript-eslint/no-explicit-any */
const aCategoria = (r: any): Categoria => ({
  id: r.id, slug: r.slug, nombre: r.nombre, descripcion: r.descripcion ?? undefined,
  padreId: r.padre_id, orden: r.orden, imagenUrl: r.imagen_url ?? undefined, activa: r.activa,
});
const deCategoria = (c: Categoria) => ({
  id: c.id, slug: c.slug, nombre: c.nombre, descripcion: c.descripcion ?? null,
  padre_id: c.padreId, orden: c.orden, imagen_url: c.imagenUrl ?? null, activa: c.activa,
});
const aVariante = (r: any): Variante => ({
  id: r.id, productoId: r.producto_id, sku: r.sku, color: r.color, capacidadGB: r.capacidad_gb,
  precioCOP: Number(r.precio_cop), precioAnteriorCOP: r.precio_anterior_cop ? Number(r.precio_anterior_cop) : undefined,
  stock: r.stock, activa: r.activa, precioProvisional: r.precio_provisional,
});
const deVariante = (v: Variante) => ({
  id: v.id, producto_id: v.productoId, sku: v.sku, color: v.color, capacidad_gb: v.capacidadGB,
  precio_cop: v.precioCOP, precio_anterior_cop: v.precioAnteriorCOP ?? null, stock: v.stock,
  activa: v.activa, precio_provisional: v.precioProvisional ?? false,
});
const aProducto = (r: any): ProductoConVariantes => ({
  id: r.id, slug: r.slug, nombre: r.nombre, categoriaId: r.categoria_id, tipo: r.tipo,
  generacion: r.generacion ?? undefined, descripcion: r.descripcion, especificaciones: r.especificaciones,
  colores: r.colores, imagenes: r.imagenes, destacado: r.destacado, nuevo: r.nuevo, activo: r.activo,
  precioReferenciaUSD: r.precio_referencia_usd ? Number(r.precio_referencia_usd) : undefined,
  creadoEn: r.creado_en, actualizadoEn: r.actualizado_en,
  variantes: (r.variantes ?? []).map(aVariante),
});
const deProducto = (p: Producto) => ({
  id: p.id, slug: p.slug, nombre: p.nombre, categoria_id: p.categoriaId, tipo: p.tipo,
  generacion: p.generacion ?? null, descripcion: p.descripcion, especificaciones: p.especificaciones,
  colores: p.colores, imagenes: p.imagenes, destacado: p.destacado, nuevo: p.nuevo, activo: p.activo,
  precio_referencia_usd: p.precioReferenciaUSD ?? null, actualizado_en: new Date().toISOString(),
});
const aPedido = (r: any): Pedido => ({
  id: r.id, codigo: r.codigo, cliente: r.cliente, items: r.items,
  subtotalCOP: Number(r.subtotal_cop), envioCOP: Number(r.envio_cop), totalCOP: Number(r.total_cop),
  anticipoCOP: Number(r.anticipo_cop), saldoCOP: Number(r.saldo_cop),
  metodoPago: r.metodo_pago, estado: r.estado, historial: r.historial,
  referenciaPago: r.referencia_pago ?? undefined, creadoEn: r.creado_en, actualizadoEn: r.actualizado_en,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Convierte "STOCK_INSUFICIENTE: ..." lanzado por Postgres en ErrorDominio. */
function traducirError(e: { message?: string } | null): never {
  const msg = e?.message ?? "Error desconocido";
  const [codigo, ...resto] = msg.split(":");
  const conocidos = ["STOCK_INSUFICIENTE", "VARIANTE_NO_DISPONIBLE", "TRANSICION_INVALIDA", "NO_ENCONTRADO", "NO_AUTORIZADO", "DATOS_INVALIDOS"] as const;
  const c = conocidos.find((k) => k === codigo.trim());
  throw new ErrorDominio(c ?? "DATOS_INVALIDOS", resto.join(":").trim() || msg);
}

export function crearRepositoriosSupabase(
  sb: SupabaseClient,
  extras: { carrito: CarritoRepositorio; imagenes: AlmacenImagenes; dolar: DolarRepositorio },
): Repositorios {
  const SELECT_PRODUCTO = "*, variantes(*)";

  const catalogo: CatalogoRepositorio = {
    async listarCategorias() {
      const { data, error } = await sb.from("categorias").select("*").order("orden");
      if (error) traducirError(error);
      return (data ?? []).map(aCategoria);
    },
    async guardarCategoria(c) {
      const cat: Categoria = { ...c, id: c.id ?? `cat-${crypto.randomUUID()}`, slug: c.slug || slugify(c.nombre) };
      const { error } = await sb.from("categorias").upsert(deCategoria(cat));
      if (error) throw new ErrorDominio(error.code === "23505" ? "SLUG_DUPLICADO" : "DATOS_INVALIDOS", error.message);
      return cat;
    },
    async eliminarCategoria(id) {
      const { error } = await sb.from("categorias").delete().eq("id", id);
      if (error) throw new ErrorDominio(error.code === "23503" ? "CATEGORIA_EN_USO" : "DATOS_INVALIDOS", error.message);
    },
    async listarProductos(filtro = {}) {
      let q = sb.from("productos").select(SELECT_PRODUCTO);
      if (!filtro.incluirInactivos) q = q.eq("activo", true);
      if (filtro.soloDestacados) q = q.eq("destacado", true);
      const [{ data, error }, categorias] = await Promise.all([q, catalogo.listarCategorias()]);
      if (error) traducirError(error);
      // El resto de filtros/orden se aplica con la misma lógica de dominio que el modo local.
      return filtrarProductos((data ?? []).map(aProducto), filtro, categorias);
    },
    async obtenerProducto(slugOId) {
      const { data, error } = await sb
        .from("productos").select(SELECT_PRODUCTO)
        .or(`slug.eq.${slugOId},id.eq.${slugOId}`).maybeSingle();
      if (error) traducirError(error);
      return data ? aProducto(data) : null;
    },
    async guardarProducto(entrada, variantesEntrada) {
      const id = entrada.id ?? `prd-${crypto.randomUUID()}`;
      const slug = entrada.slug || slugify(entrada.nombre);
      const producto: Producto = { ...entrada, id, slug, creadoEn: "", actualizadoEn: "" };
      const { error: e1 } = await sb.from("productos").upsert(deProducto(producto));
      if (e1) throw new ErrorDominio(e1.code === "23505" ? "SLUG_DUPLICADO" : "DATOS_INVALIDOS", e1.message);

      const variantes: Variante[] = variantesEntrada.map((v) => ({
        ...v, id: v.id ?? `var-${crypto.randomUUID()}`, productoId: id,
        sku: v.sku || `${slug}-${v.capacidadGB ?? "u"}-${slugify(v.color)}`.toUpperCase(),
      }));
      const ids = variantes.map((v) => v.id);
      await sb.from("variantes").delete().eq("producto_id", id).not("id", "in", `(${ids.map((i) => `"${i}"`).join(",")})`);
      const { error: e2 } = await sb.from("variantes").upsert(variantes.map(deVariante));
      if (e2) traducirError(e2);
      return (await catalogo.obtenerProducto(id))!;
    },
    async eliminarProducto(id) {
      const { error } = await sb.from("productos").delete().eq("id", id);
      if (error) traducirError(error);
    },
    async actualizarVariante(id, cambios) {
      const fila: Record<string, unknown> = {};
      if (cambios.precioCOP != null) { fila.precio_cop = cambios.precioCOP; fila.precio_provisional = false; }
      if (cambios.precioAnteriorCOP !== undefined) fila.precio_anterior_cop = cambios.precioAnteriorCOP;
      if (cambios.stock != null) fila.stock = cambios.stock;
      if (cambios.activa != null) fila.activa = cambios.activa;
      const { data, error } = await sb.from("variantes").update(fila).eq("id", id).select().single();
      if (error) traducirError(error);
      return aVariante(data);
    },
  };

  const pedidos: PedidoRepositorio = {
    async crear({ cliente, items, metodoPago }) {
      const { data, error } = await sb.rpc("crear_pedido", {
        p_cliente: cliente,
        p_items: items.map((i) => ({ varianteId: i.varianteId, cantidad: i.cantidad })),
        p_metodo: metodoPago,
      });
      if (error) traducirError(error);
      return aPedido(data);
    },
    async obtener(idOCodigo) {
      const { data, error } = await sb.from("pedidos").select("*")
        .or(`id.eq.${idOCodigo},codigo.eq.${idOCodigo.toUpperCase()}`).maybeSingle();
      if (error) traducirError(error);
      return data ? aPedido(data) : null;
    },
    async listar(filtro = {}) {
      let q = sb.from("pedidos").select("*").order("creado_en", { ascending: false });
      if (filtro.estado) q = q.eq("estado", filtro.estado);
      const { data, error } = await q;
      if (error) traducirError(error);
      return (data ?? []).map(aPedido);
    },
    async cambiarEstado(id, estado, nota) {
      const { data, error } = await sb.rpc("cambiar_estado_pedido", { p_id: id, p_estado: estado, p_nota: nota ?? null });
      if (error) traducirError(error);
      return aPedido(data);
    },
  };

  const auth: AuthAdmin = {
    async sesion() {
      const { data } = await sb.auth.getUser();
      if (!data.user) return { activa: false };
      const { data: esAdmin } = await sb.rpc("es_admin");
      return { activa: !!esAdmin, correo: data.user.email ?? undefined };
    },
    async iniciar({ correo, clave }) {
      const { error } = await sb.auth.signInWithPassword({ email: correo ?? "", password: clave });
      if (error) throw new ErrorDominio("NO_AUTORIZADO", "Correo o clave incorrectos");
      const s = await auth.sesion();
      if (!s.activa) {
        await sb.auth.signOut();
        throw new ErrorDominio("NO_AUTORIZADO", "Tu cuenta no tiene permisos de administrador");
      }
      return s;
    },
    async cerrar() {
      await sb.auth.signOut();
    },
  };

  // TODO Supabase: guardar precio_usd por variante y aplicar la tasa al leer (hoy usa precio_cop).
  return { catalogo, pedidos, carrito: extras.carrito, imagenes: extras.imagenes, auth, dolar: extras.dolar };
}
