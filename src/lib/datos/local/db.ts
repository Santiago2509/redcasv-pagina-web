/**
 * Base de datos local en IndexedDB (vía Dexie).
 * Persiste en el navegador: cerrar la pestaña o reiniciar el equipo NO borra los datos.
 * Solo se pierden si el usuario borra los datos del sitio en su navegador.
 */
import Dexie, { type Table } from "dexie";
import type { Categoria, ItemCarrito, Pedido, Producto, Variante } from "@/types/dominio";
import { CATEGORIAS_MENU, construirSemilla, preciosUSDSemilla, VERSION_SEMILLA } from "@/data/semilla";

interface Meta {
  clave: string;
  valor: unknown;
}

export class RedcasvDB extends Dexie {
  categorias!: Table<Categoria, string>;
  productos!: Table<Producto, string>;
  variantes!: Table<Variante, string>;
  pedidos!: Table<Pedido, string>;
  carrito!: Table<ItemCarrito, string>;
  meta!: Table<Meta, string>;

  constructor(nombre = "redcasv") {
    super(nombre);
    // Esquema v1. Solo se declaran los campos indexados.
    this.version(1).stores({
      categorias: "id, &slug, padreId, orden",
      productos: "id, &slug, categoriaId, generacion, destacado, activo",
      variantes: "id, productoId, &sku, color, capacidadGB",
      pedidos: "id, &codigo, estado, creadoEn",
      carrito: "varianteId, agregadoEn",
      meta: "clave",
    });

    // v2: precios en dólares + categorías del menú (Mac, iPad, Watch, AirPods, Hogar).
    // Corre una sola vez en navegadores que ya tenían la tienda abierta (en bases nuevas
    // la semilla ya trae todo). No toca precios que Redcasv ya haya fijado a mano.
    this.version(2)
      .stores({})
      .upgrade(async (tx) => {
        const usd = preciosUSDSemilla();
        await tx
          .table("variantes")
          .toCollection()
          .modify((v: Variante) => {
            if (v.precioProvisional && v.precioUSD == null && usd.has(v.id)) v.precioUSD = usd.get(v.id);
          });
        const categorias = tx.table("categorias");
        for (const c of CATEGORIAS_MENU) {
          const existe = (await categorias.get(c.id)) ?? (await categorias.where("slug").equals(c.slug).first());
          if (!existe) await categorias.add(c);
        }
      });

    // Siembra el catálogo SOLO cuando la base se crea por primera vez en este navegador.
    // Corre dentro de la transacción de creación, así nunca choca con lecturas en vivo.
    this.on("populate", (tx) => {
      const { categorias, productos, variantes } = construirSemilla();
      tx.table("categorias").bulkAdd(categorias);
      tx.table("productos").bulkAdd(productos);
      tx.table("variantes").bulkAdd(variantes);
      tx.table("meta").add({ clave: "versionSemilla", valor: VERSION_SEMILLA });
    });
  }
}

/** Siembra el catálogo la primera vez (o si la versión de semilla subió y el catálogo está vacío). */
export async function asegurarSemilla(db: RedcasvDB): Promise<boolean> {
  const meta = await db.meta.get("versionSemilla");
  if (meta && (meta.valor as number) >= VERSION_SEMILLA) return false;

  const yaHayCatalogo = (await db.productos.count()) > 0;
  await db.transaction("rw", [db.categorias, db.productos, db.variantes, db.meta], async () => {
    if (!yaHayCatalogo) {
      const { categorias, productos, variantes } = construirSemilla();
      await db.categorias.bulkPut(categorias);
      await db.productos.bulkPut(productos);
      await db.variantes.bulkPut(variantes);
    }
    await db.meta.put({ clave: "versionSemilla", valor: VERSION_SEMILLA });
  });
  return !yaHayCatalogo;
}

let instancia: RedcasvDB | null = null;
export function dbNavegador(): RedcasvDB {
  if (typeof indexedDB === "undefined") {
    throw new Error("IndexedDB solo está disponible en el navegador (usa la capa de datos en componentes cliente).");
  }
  instancia ??= new RedcasvDB();
  return instancia;
}
