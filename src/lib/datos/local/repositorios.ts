/**
 * Adaptador LOCAL de la capa de datos: implementa los contratos sobre IndexedDB.
 */
import { filtrarProductos, slugify } from "@/lib/dominio/catalogo";
import { aplicarTasa, TASA_REFERENCIA, tasaValida } from "@/lib/dominio/moneda";
import {
  devuelveStockAlCancelar,
  generarCodigoPedido,
  itemsPedidoDesdeCarrito,
  limitarCantidad,
  puedeTransicionar,
  resumirCarrito,
  validarCliente,
} from "@/lib/dominio/pedidos";
import type { Pedido, Producto, ProductoConVariantes, TasaDolar, Variante } from "@/types/dominio";
import {
  ErrorDominio,
  type AlmacenImagenes,
  type AuthAdmin,
  type CarritoRepositorio,
  type CatalogoRepositorio,
  type PedidoRepositorio,
  type Repositorios,
} from "../contratos";
import type { RedcasvDB } from "./db";

const ahora = () => new Date().toISOString();
const nuevoId = (prefijo: string) =>
  `${prefijo}-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

/** Busca la variante que se agrega al carrito. Con Supabase, el catálogo no está en IndexedDB. */
export type BuscarVariante = (varianteId: string, productoId: string) => Promise<Pick<Variante, "activa" | "stock"> | undefined>;

export function crearRepositoriosLocales(db: RedcasvDB, buscarVariante?: BuscarVariante): Repositorios {
  // Abrir la base dispara la siembra la primera vez (evento "populate" en db.ts).
  // No escribe nada aquí: estas lecturas también corren dentro de liveQuery (solo lectura).
  const preparar = () => (db.isOpen() ? Promise.resolve() : db.open());

  /** Tasa guardada por SincronizarTasa. Leerla aquí hace que las vistas en vivo se recalculen cuando cambia. */
  async function tasaGuardada(): Promise<TasaDolar> {
    return tasaValida((await db.meta.get("tasaUSD"))?.valor) ?? TASA_REFERENCIA;
  }

  async function unirVariantes(productos: Producto[]): Promise<ProductoConVariantes[]> {
    const ids = productos.map((p) => p.id);
    const [crudas, tasa] = await Promise.all([db.variantes.where("productoId").anyOf(ids).toArray(), tasaGuardada()]);
    const vs = aplicarTasa(crudas, tasa);
    const porProducto = new Map<string, Variante[]>();
    for (const v of vs) porProducto.set(v.productoId, [...(porProducto.get(v.productoId) ?? []), v]);
    return productos.map((p) => ({
      ...p,
      variantes: (porProducto.get(p.id) ?? []).sort(
        (a, b) => a.color.localeCompare(b.color) || (a.capacidadGB ?? 0) - (b.capacidadGB ?? 0),
      ),
    }));
  }

  /* ───────────── Catálogo ───────────── */
  const catalogo: CatalogoRepositorio = {
    async listarCategorias() {
      await preparar();
      return db.categorias.orderBy("orden").toArray();
    },

    async guardarCategoria(c) {
      await preparar();
      const cat = { ...c, id: c.id ?? nuevoId("cat"), slug: c.slug || slugify(c.nombre) };
      const choque = await db.categorias.where("slug").equals(cat.slug).first();
      if (choque && choque.id !== cat.id) throw new ErrorDominio("SLUG_DUPLICADO", "Ya existe una categoría con ese nombre");
      await db.categorias.put(cat);
      return cat;
    },

    async eliminarCategoria(id) {
      await preparar();
      const [hijas, productos] = await Promise.all([
        db.categorias.where("padreId").equals(id).count(),
        db.productos.where("categoriaId").equals(id).count(),
      ]);
      if (hijas || productos)
        throw new ErrorDominio("CATEGORIA_EN_USO", "Mueve o elimina primero sus productos y subcategorías");
      await db.categorias.delete(id);
    },

    async listarProductos(filtro = {}) {
      await preparar();
      const [productos, categorias] = await Promise.all([db.productos.toArray(), db.categorias.toArray()]);
      return filtrarProductos(await unirVariantes(productos), filtro, categorias);
    },

    async obtenerProducto(slugOId) {
      await preparar();
      const p = (await db.productos.get(slugOId)) ?? (await db.productos.where("slug").equals(slugOId).first());
      if (!p) return null;
      return (await unirVariantes([p]))[0];
    },

    async guardarProducto(entrada, variantesEntrada) {
      await preparar();
      const id = entrada.id ?? nuevoId("prd");
      const slug = entrada.slug || slugify(entrada.nombre);
      const choque = await db.productos.where("slug").equals(slug).first();
      if (choque && choque.id !== id) throw new ErrorDominio("SLUG_DUPLICADO", "Ya existe un producto con ese nombre/URL");
      if (!variantesEntrada.length) throw new ErrorDominio("DATOS_INVALIDOS", "El producto necesita al menos una variante");

      const previo = await db.productos.get(id);
      const producto: Producto = {
        ...entrada,
        id,
        slug,
        creadoEn: previo?.creadoEn ?? ahora(),
        actualizadoEn: ahora(),
      };
      const variantes: Variante[] = variantesEntrada.map((v) => ({
        ...v,
        id: v.id ?? nuevoId("var"),
        productoId: id,
        sku: v.sku || `${slug}-${v.capacidadGB ?? "u"}-${slugify(v.color)}`.toUpperCase(),
      }));

      await db.transaction("rw", db.productos, db.variantes, async () => {
        await db.productos.put(producto);
        // Reemplazo total del conjunto de variantes del producto
        const actuales = await db.variantes.where("productoId").equals(id).primaryKeys();
        const nuevas = new Set(variantes.map((v) => v.id));
        await db.variantes.bulkDelete(actuales.filter((k) => !nuevas.has(k)));
        await db.variantes.bulkPut(variantes);
      });
      return { ...producto, variantes };
    },

    async eliminarProducto(id) {
      await preparar();
      await db.transaction("rw", db.productos, db.variantes, async () => {
        await db.variantes.where("productoId").equals(id).delete();
        await db.productos.delete(id);
      });
    },

    async actualizarVariante(id, cambios) {
      await preparar();
      const v = await db.variantes.get(id);
      if (!v) throw new ErrorDominio("NO_ENCONTRADO", "Variante no encontrada");
      // Si Redcasv toca el precio (en dólares o en pesos), deja de ser provisional.
      // Poner un precio fijo en pesos quita el precio en dólares, y viceversa.
      const tocaPrecio = cambios.precioCOP != null || cambios.precioUSD != null;
      const actualizada: Variante = {
        ...v,
        ...cambios,
        precioProvisional: tocaPrecio ? false : v.precioProvisional,
      };
      if (cambios.precioCOP != null && cambios.precioUSD == null) delete actualizada.precioUSD;
      await db.variantes.put(actualizada);
      return actualizada;
    },
  };

  /* ───────────── Pedidos ───────────── */
  const pedidos: PedidoRepositorio = {
    async crear({ cliente, items, metodoPago }) {
      await preparar();
      const errores = validarCliente(cliente);
      if (Object.keys(errores).length) throw new ErrorDominio("DATOS_INVALIDOS", "Revisa tus datos", errores);

      return db.transaction("rw", [db.productos, db.variantes, db.pedidos, db.meta], async () => {
        // 1. Revalidar contra el catálogo actual (precios y stock reales)
        const productos = await unirVariantes(await db.productos.toArray());
        const resumen = resumirCarrito(items, productos);
        if (!resumen.lineas.length) throw new ErrorDominio("DATOS_INVALIDOS", "El carrito está vacío");
        const conProblema = resumen.lineas.find((l) => l.problema);
        if (conProblema)
          throw new ErrorDominio(
            conProblema.variante.stock > 0 ? "STOCK_INSUFICIENTE" : "VARIANTE_NO_DISPONIBLE",
            `${conProblema.producto.nombre} ${conProblema.variante.color}: ${conProblema.problema}`,
          );

        // 2. Descontar stock solo de lo que sale de bodega (lo bajo pedido se importa)
        for (const l of resumen.lineas) {
          if (l.modalidad === "inmediata")
            await db.variantes.update(l.variante.id, { stock: l.variante.stock - l.item.cantidad });
        }

        // 3. Guardar pedido con copia congelada de precios
        const fecha = ahora();
        let codigo = generarCodigoPedido();
        while (await db.pedidos.where("codigo").equals(codigo).count()) codigo = generarCodigoPedido();
        const pedido: Pedido = {
          id: nuevoId("ped"),
          codigo,
          cliente,
          items: itemsPedidoDesdeCarrito(resumen),
          subtotalCOP: resumen.subtotalCOP,
          envioCOP: resumen.envioCOP,
          totalCOP: resumen.totalCOP,
          anticipoCOP: resumen.anticipoCOP,
          saldoCOP: resumen.saldoCOP,
          metodoPago,
          tasaUSD: await tasaGuardada(),
          estado: "pendiente",
          historial: [{ estado: "pendiente", fecha }],
          creadoEn: fecha,
          actualizadoEn: fecha,
        };
        await db.pedidos.add(pedido);
        return pedido;
      });
    },

    async obtener(idOCodigo) {
      return (
        (await db.pedidos.get(idOCodigo)) ??
        (await db.pedidos.where("codigo").equals(idOCodigo.toUpperCase()).first()) ??
        null
      );
    },

    async listar(filtro = {}) {
      const todos = filtro.estado
        ? await db.pedidos.where("estado").equals(filtro.estado).toArray()
        : await db.pedidos.toArray();
      return todos.sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
    },

    async cambiarEstado(id, estado, nota) {
      return db.transaction("rw", db.pedidos, db.variantes, async () => {
        const p = await db.pedidos.get(id);
        if (!p) throw new ErrorDominio("NO_ENCONTRADO", "Pedido no encontrado");
        if (!puedeTransicionar(p.estado, estado))
          throw new ErrorDominio("TRANSICION_INVALIDA", `No se puede pasar de "${p.estado}" a "${estado}"`);

        if (estado === "cancelado" && devuelveStockAlCancelar(p.estado)) {
          for (const i of p.items.filter((x) => x.modalidad === "inmediata")) {
            const v = await db.variantes.get(i.varianteId);
            if (v) await db.variantes.update(v.id, { stock: v.stock + i.cantidad });
          }
        }
        const fecha = ahora();
        const actualizado: Pedido = {
          ...p,
          estado,
          historial: [...p.historial, { estado, fecha, nota }],
          actualizadoEn: fecha,
        };
        await db.pedidos.put(actualizado);
        return actualizado;
      });
    },
  };

  /* ───────────── Carrito ───────────── */
  const carrito: CarritoRepositorio = {
    obtener: () => db.carrito.orderBy("agregadoEn").toArray(),

    async agregar({ varianteId, productoId, cantidad }) {
      await preparar();
      const v = buscarVariante ? await buscarVariante(varianteId, productoId) : await db.variantes.get(varianteId);
      if (!v || !v.activa) throw new ErrorDominio("VARIANTE_NO_DISPONIBLE", "Esta opción no está disponible");
      const previo = await db.carrito.get(varianteId);
      const total = limitarCantidad((previo?.cantidad ?? 0) + cantidad, v.stock);
      if (total <= 0) throw new ErrorDominio("STOCK_INSUFICIENTE", "No hay unidades disponibles");
      await db.carrito.put({ varianteId, productoId, cantidad: total, agregadoEn: previo?.agregadoEn ?? ahora() });
    },

    async cambiarCantidad(varianteId, cantidad) {
      const previo = await db.carrito.get(varianteId);
      if (!previo) return;
      const v = buscarVariante ? await buscarVariante(varianteId, previo.productoId) : await db.variantes.get(varianteId);
      const c = limitarCantidad(cantidad, v?.stock ?? 0);
      if (c <= 0) await db.carrito.delete(varianteId);
      else await db.carrito.update(varianteId, { cantidad: c });
    },

    quitar: (varianteId) => db.carrito.delete(varianteId),
    vaciar: () => db.carrito.clear(),
  };

  /* ───────────── Imágenes (data URL en IndexedDB) ───────────── */
  const imagenes: AlmacenImagenes = {
    subir: (archivo) =>
      new Promise((resolve, reject) => {
        const lector = new FileReader();
        lector.onload = () => resolve(lector.result as string);
        lector.onerror = () => reject(lector.error);
        lector.readAsDataURL(archivo);
      }),
    async eliminar() {
      /* la imagen vive dentro del producto: se borra al quitarla del arreglo */
    },
  };

  /* ───────────── Auth admin (PIN local, solo para desarrollo) ───────────── */
  const CLAVE_SESION = "redcasv-admin";
  const auth: AuthAdmin = {
    async sesion() {
      return { activa: typeof sessionStorage !== "undefined" && sessionStorage.getItem(CLAVE_SESION) === "1" };
    },
    async iniciar({ clave }) {
      const pin = process.env.NEXT_PUBLIC_ADMIN_PIN || "redcasv";
      if (clave !== pin) throw new ErrorDominio("NO_AUTORIZADO", "Clave incorrecta");
      sessionStorage.setItem(CLAVE_SESION, "1");
      return { activa: true };
    },
    async cerrar() {
      sessionStorage.removeItem(CLAVE_SESION);
    },
  };

  /* ───────────── Dólar ───────────── */
  const dolar = {
    obtener: async () => {
      await preparar();
      return tasaGuardada();
    },
    async guardar(t: TasaDolar) {
      await preparar();
      const previa = tasaValida((await db.meta.get("tasaUSD"))?.valor);
      // Solo escribe si cambió, para no recalcular las vistas en vano
      if (previa && previa.valorCOP === t.valorCOP && previa.fecha === t.fecha && previa.fuente === t.fuente) return;
      await db.meta.put({ clave: "tasaUSD", valor: t });
    },
  };

  return { catalogo, pedidos, carrito, imagenes, auth, dolar };
}
