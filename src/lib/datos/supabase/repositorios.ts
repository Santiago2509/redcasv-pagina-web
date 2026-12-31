/**
 * Adaptador SUPABASE de la capa de datos (el que usa la tienda publicada).
 * Mismos contratos que el local. Esquema en supabase/migrations/ (0001 y 0002).
 *  - Precios: cada variante guarda precio_usd; los pesos se calculan con la tasa
 *    de la base (tasa_vigente(), que pg_cron actualiza cada hora), igual que crear_pedido().
 *  - Reactividad: las lecturas pasan por senal.leer() (Dexie) y las escrituras llaman
 *    senal.avisar(), para que useLiveQuery vuelva a consultar.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { CUENTA_PANEL } from "@/config/tienda";
import { filtrarProductos, slugify } from "@/lib/dominio/catalogo";
import { validarCliente } from "@/lib/dominio/pedidos";
import { aplicarTasa, TASA_REFERENCIA, tasaValida, usdACOP } from "@/lib/dominio/moneda";
import type { Categoria, Pedido, Producto, ProductoConVariantes, TasaDolar, Variante } from "@/types/dominio";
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
  precioCOP: Number(r.precio_cop), precioUSD: r.precio_usd != null ? Number(r.precio_usd) : undefined,
  precioAnteriorCOP: r.precio_anterior_cop ? Number(r.precio_anterior_cop) : undefined,
  stock: r.stock, activa: r.activa, precioProvisional: r.precio_provisional,
});
const deVariante = (v: Variante) => ({
  id: v.id, producto_id: v.productoId, sku: v.sku, color: v.color, capacidad_gb: v.capacidadGB,
  precio_cop: v.precioCOP, precio_usd: v.precioUSD ?? null, precio_anterior_cop: v.precioAnteriorCOP ?? null, stock: v.stock,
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
  referenciaPago: r.referencia_pago ?? undefined, tasaUSD: r.tasa_usd ?? undefined, creadoEn: r.creado_en, actualizadoEn: r.actualizado_en,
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
  extras: {
    carrito: CarritoRepositorio;
    imagenes: AlmacenImagenes;
    senal: { leer(): Promise<unknown>; avisar(): Promise<void> };
    copiaPedidos: { guardar(p: Pedido): Promise<void>; leer(codigo: string): Promise<Pedido | null> };
  },
): Repositorios {
  const SELECT_PRODUCTO = "*, variantes(*)";
  const { senal } = extras;

  const dolar: DolarRepositorio = {
    async obtener() {
      await senal.leer();
      const { data } = await sb.rpc("tasa_vigente");
      return tasaValida(data) ?? TASA_REFERENCIA;
    },
    // La base actualiza la tasa sola (pg_cron); el navegador no la escribe.
    async guardar() {},
  };
  const conTasa = (p: ProductoConVariantes, tasa: TasaDolar): ProductoConVariantes => ({
    ...p, variantes: aplicarTasa(p.variantes, tasa),
  });

  const catalogo: CatalogoRepositorio = {
    async listarCategorias() {
      await senal.leer();
      const { data, error } = await sb.from("categorias").select("*").order("orden");
      if (error) traducirError(error);
      return (data ?? []).map(aCategoria);
    },
    async guardarCategoria(c) {
      const cat: Categoria = { ...c, id: c.id ?? `cat-${crypto.randomUUID()}`, slug: c.slug || slugify(c.nombre) };
      const { error } = await sb.from("categorias").upsert(deCategoria(cat));
      if (error) throw new ErrorDominio(error.code === "23505" ? "SLUG_DUPLICADO" : "DATOS_INVALIDOS", error.message);
      await senal.avisar();
      return cat;
    },
    async eliminarCategoria(id) {
      const { error } = await sb.from("categorias").delete().eq("id", id);
      if (error) throw new ErrorDominio(error.code === "23503" ? "CATEGORIA_EN_USO" : "DATOS_INVALIDOS", error.message);
      await senal.avisar();
    },
    async listarProductos(filtro = {}) {
      let q = sb.from("productos").select(SELECT_PRODUCTO);
      if (!filtro.incluirInactivos) q = q.eq("activo", true);
      if (filtro.soloDestacados) q = q.eq("destacado", true);
      const [{ data, error }, categorias, tasa] = await Promise.all([q, catalogo.listarCategorias(), dolar.obtener()]);
      if (error) traducirError(error);
      // El resto de filtros/orden se aplica con la misma lógica de dominio que el modo local.
      return filtrarProductos((data ?? []).map((r) => conTasa(aProducto(r), tasa)), filtro, categorias);
    },
    async obtenerProducto(slugOId) {
      const limpio = slugOId.replace(/[^\w-]/g, "");
      if (!limpio) return null;
      const [{ data, error }, tasa] = await Promise.all([
        sb.from("productos").select(SELECT_PRODUCTO).or(`slug.eq.${limpio},id.eq.${limpio}`).maybeSingle(),
        dolar.obtener(),
      ]);
      if (error) traducirError(error);
      return data ? conTasa(aProducto(data), tasa) : null;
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
      await senal.avisar();
      return (await catalogo.obtenerProducto(id))!;
    },
    async eliminarProducto(id) {
      const { error } = await sb.from("productos").delete().eq("id", id);
      if (error) traducirError(error);
      await senal.avisar();
    },
    async actualizarVariante(id, cambios) {
      const fila: Record<string, unknown> = {};
      if (cambios.precioUSD != null) {
        // Se guardan también los pesos de hoy como respaldo; la tienda los recalcula con la tasa.
        fila.precio_usd = cambios.precioUSD;
        fila.precio_cop = usdACOP(cambios.precioUSD, await dolar.obtener());
        fila.precio_provisional = false;
      } else if (cambios.precioCOP != null) {
        // Precio fijo en pesos: deja de seguir al dólar.
        fila.precio_cop = cambios.precioCOP;
        fila.precio_usd = null;
        fila.precio_provisional = false;
      }
      if (cambios.precioAnteriorCOP !== undefined) fila.precio_anterior_cop = cambios.precioAnteriorCOP;
      if (cambios.stock != null) fila.stock = cambios.stock;
      if (cambios.activa != null) fila.activa = cambios.activa;
      const { data, error } = await sb.from("variantes").update(fila).eq("id", id).select().single();
      if (error) traducirError(error);
      await senal.avisar();
      return aplicarTasa([aVariante(data)], await dolar.obtener())[0];
    },
  };

  const pedidos: PedidoRepositorio = {
    async crear({ cliente, items, metodoPago }) {
      const errores = validarCliente(cliente);
      if (Object.keys(errores).length) throw new ErrorDominio("DATOS_INVALIDOS", "Revisa tus datos", errores);
      const { data, error } = await sb.rpc("crear_pedido", {
        p_cliente: cliente,
        p_items: items.map((i) => ({ varianteId: i.varianteId, cantidad: i.cantidad })),
        p_metodo: metodoPago,
      });
      if (error) traducirError(error);
      const pedido = aPedido(data);
      await extras.copiaPedidos.guardar(pedido);
      await senal.avisar();
      return pedido;
    },
    async obtener(idOCodigo) {
      await senal.leer();
      const limpio = idOCodigo.replace(/[^\w-]/g, "");
      if (!limpio) return null;
      // 1. Admin: la fila completa (las políticas RLS no se la muestran a nadie más).
      const { data } = await sb.from("pedidos").select("*")
        .or(`id.eq.${limpio},codigo.eq.${limpio.toUpperCase()}`).maybeSingle();
      if (data) return aPedido(data);
      // 2. Quien compró, en su dispositivo: la copia completa.
      const copia = await extras.copiaPedidos.leer(limpio.toUpperCase());
      if (copia) return copia;
      // 3. Cualquiera con el código: estado y productos, sin datos personales.
      const { data: publico } = await sb.rpc("seguir_pedido", { p_codigo: limpio });
      return publico ? aPedido(publico) : null;
    },
    async listar(filtro = {}) {
      await senal.leer();
      let q = sb.from("pedidos").select("*").order("creado_en", { ascending: false });
      if (filtro.estado) q = q.eq("estado", filtro.estado);
      const { data, error } = await q;
      if (error) traducirError(error);
      return (data ?? []).map(aPedido);
    },
    async cambiarEstado(id, estado, nota) {
      const { data, error } = await sb.rpc("cambiar_estado_pedido", { p_id: id, p_estado: estado, p_nota: nota ?? null });
      if (error) traducirError(error);
      await senal.avisar();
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
      const { error } = await sb.auth.signInWithPassword({ email: correo || CUENTA_PANEL, password: clave });
      if (error) throw new ErrorDominio("NO_AUTORIZADO", "Clave incorrecta");
      const s = await auth.sesion();
      if (!s.activa) {
        await sb.auth.signOut();
        throw new ErrorDominio("NO_AUTORIZADO", "Clave incorrecta");
      }
      return s;
    },
    async cerrar() {
      await sb.auth.signOut();
    },
  };

  return { catalogo, pedidos, carrito: extras.carrito, imagenes: extras.imagenes, auth, dolar };
}
