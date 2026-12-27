import Dexie from "dexie";
import { describe, expect, it } from "vitest";
import { CATEGORIAS_MENU, preciosUSDSemilla } from "@/data/semilla";
import { RedcasvDB } from "@/lib/datos/local/db";
import { crearRepositoriosLocales } from "@/lib/datos/local/repositorios";
import { leerRespuestaMercado, leerRespuestaTRM } from "@/lib/dominio/fuentes-tasa";
import { aplicarTasa, leerUSD, redondearCOP, tasaValida, usdACOP } from "@/lib/dominio/moneda";
import type { TasaDolar, Variante } from "@/types/dominio";

const trm = (valorCOP: number): TasaDolar => ({ valorCOP, fecha: "2026-12-27", fuente: "trm" });
let n = 0;

describe("Conversión de dólares a pesos", () => {
  it("redondea hacia arriba: a miles bajo 1 millón y a decenas de mil desde 1 millón", () => {
    expect(redondearCOP(98_750)).toBe(99_000);
    expect(redondearCOP(4_335_005)).toBe(4_340_000);
    expect(redondearCOP(4_340_000)).toBe(4_340_000);
    expect(usdACOP(1099, trm(3950))).toBe(4_350_000); // 4.341.050 → 4.350.000
    expect(usdACOP(25, trm(3950))).toBe(99_000); // 98.750 → 99.000
  });

  it("solo convierte las variantes que tienen precio en dólares", () => {
    const base = { productoId: "p", sku: "s", color: "Negro", capacidadGB: null, stock: 0, activa: true };
    const vs: Variante[] = [
      { ...base, id: "a", precioUSD: 100, precioCOP: 1 },
      { ...base, id: "b", precioCOP: 250_000 },
    ];
    const [a, b] = aplicarTasa(vs, trm(4000));
    expect(a.precioCOP).toBe(400_000);
    expect(b.precioCOP).toBe(250_000);
  });

  it("lee precios en dólares escritos de varias formas", () => {
    expect(leerUSD("1099")).toBe(1099);
    expect(leerUSD("1.099")).toBe(1099);
    expect(leerUSD("1,099")).toBe(1099);
    expect(leerUSD("US$ 1.299,50")).toBe(1299.5);
    expect(leerUSD("29.99")).toBe(29.99);
    expect(leerUSD("")).toBeNaN();
  });

  it("descarta tasas inválidas o fuera de rango", () => {
    expect(tasaValida({ valorCOP: 3950, fecha: "", fuente: "trm" })).not.toBeNull();
    expect(tasaValida({ valorCOP: 39.5, fecha: "", fuente: "trm" })).toBeNull();
    expect(tasaValida({ valorCOP: 3950, fecha: "", fuente: "otra" })).toBeNull();
    expect(tasaValida(null)).toBeNull();
  });
});

describe("Fuentes de la tasa", () => {
  it("lee la TRM de datos.gov.co", () => {
    const t = leerRespuestaTRM([{ valor: "3950.12", unidad: "COP", vigenciadesde: "2026-12-27T00:00:00.000", vigenciahasta: "2026-12-29T00:00:00.000" }]);
    expect(t).toEqual({ valorCOP: 3950.12, fecha: "2026-12-27", fuente: "trm" });
    expect(leerRespuestaTRM([])).toBeNull();
    expect(leerRespuestaTRM({ error: true })).toBeNull();
  });

  it("lee la tasa de mercado de respaldo", () => {
    const t = leerRespuestaMercado({ result: "success", rates: { COP: 3961.5, USD: 1 }, time_last_update_unix: 1766793600 });
    expect(t?.valorCOP).toBe(3961.5);
    expect(t?.fuente).toBe("mercado");
    expect(leerRespuestaMercado({ result: "error" })).toBeNull();
  });
});

describe("Precios en dólares en la tienda local", () => {
  it("el catálogo muestra pesos con la tasa guardada y se recalcula al cambiarla", async () => {
    const r = crearRepositoriosLocales(new RedcasvDB(`dolar-${++n}`));
    await r.dolar.guardar(trm(4000));
    const p1 = (await r.catalogo.obtenerProducto("iphone-17-pro"))!;
    const v1 = p1.variantes[0];
    expect(v1.precioUSD).toBeGreaterThan(0);
    expect(v1.precioCOP).toBe(usdACOP(v1.precioUSD!, trm(4000)));

    await r.dolar.guardar(trm(3500));
    const v2 = (await r.catalogo.obtenerProducto("iphone-17-pro"))!.variantes[0];
    expect(v2.precioCOP).toBe(usdACOP(v1.precioUSD!, trm(3500)));
    expect(v2.precioCOP).toBeLessThan(v1.precioCOP);
  });

  it("cambiar el precio en dólares deja de ser provisional y el pedido guarda la tasa", async () => {
    const r = crearRepositoriosLocales(new RedcasvDB(`dolar-${++n}`));
    await r.dolar.guardar(trm(4000));
    const p = (await r.catalogo.obtenerProducto("iphone-16"))!;
    const v = p.variantes[0];
    await r.catalogo.actualizarVariante(v.id, { precioUSD: 900 });
    const v2 = (await r.catalogo.obtenerProducto("iphone-16"))!.variantes.find((x) => x.id === v.id)!;
    expect(v2.precioProvisional).toBe(false);
    expect(v2.precioCOP).toBe(3_600_000);

    await r.carrito.agregar({ varianteId: v.id, productoId: p.id, cantidad: 1 });
    const pedido = await r.pedidos.crear({
      cliente: { nombre: "Ana Pérez", tipoDocumento: "CC", documento: "1085123456", telefono: "3001234567", correo: "ana@correo.com", departamento: "Nariño", ciudad: "Pasto", direccion: "Calle 18 # 25-30" },
      items: await r.carrito.obtener(),
      metodoPago: "whatsapp",
    });
    expect(pedido.totalCOP).toBe(3_600_000);
    expect(pedido.anticipoCOP).toBe(1_800_000);
    expect(pedido.items[0].precioUnitarioUSD).toBe(900);
    expect(pedido.tasaUSD?.valorCOP).toBe(4000);
  });

  it("actualiza una base creada con la versión 1: agrega dólares y categorías sin tocar precios fijados", async () => {
    const nombre = `dolar-v1-${++n}`;
    // Simula un navegador que abrió la tienda antes de esta versión
    const v1 = new Dexie(nombre);
    v1.version(1).stores({
      categorias: "id, &slug, padreId, orden",
      productos: "id, &slug, categoriaId, generacion, destacado, activo",
      variantes: "id, productoId, &sku, color, capacidadGB",
      pedidos: "id, &codigo, estado, creadoEn",
      carrito: "varianteId, agregadoEn",
      meta: "clave",
    });
    const ids = [...preciosUSDSemilla().keys()];
    const base = { productoId: "prd-x", color: "Negro", capacidadGB: 256, stock: 0, activa: true };
    await v1.table("variantes").bulkAdd([
      { ...base, id: ids[0], sku: "A", precioCOP: 4_800_000, precioProvisional: true },
      { ...base, id: ids[1], sku: "B", precioCOP: 5_000_000, precioProvisional: false }, // ya fijado a mano
    ]);
    await v1.table("meta").add({ clave: "versionSemilla", valor: 1 });
    v1.close();

    const db = new RedcasvDB(nombre);
    await db.open();
    const [a, b] = await Promise.all([db.variantes.get(ids[0]), db.variantes.get(ids[1])]);
    expect(a?.precioUSD).toBe(preciosUSDSemilla().get(ids[0]));
    expect(b?.precioUSD).toBeUndefined();
    expect(await db.categorias.where("slug").equals("macbook-pro").count()).toBe(1);
    expect(await db.categorias.count()).toBe(CATEGORIAS_MENU.length);
  });
});
