import { beforeEach, describe, expect, it } from "vitest";
import { RedcasvDB } from "@/lib/datos/local/db";
import { crearRepositoriosLocales } from "@/lib/datos/local/repositorios";
import { MODELOS_IPHONE } from "@/data/catalogo-iphone";
import type { DatosCliente } from "@/types/dominio";

const cliente: DatosCliente = {
  nombre: "Ana Pérez",
  tipoDocumento: "CC",
  documento: "1085123456",
  telefono: "3001234567",
  correo: "ana@correo.com",
  departamento: "Nariño",
  ciudad: "Pasto",
  direccion: "Calle 18 # 25-30",
};

let nombre = 0;
const nuevaDB = () => new RedcasvDB(`test-${++nombre}`);

describe("Base de datos local", () => {
  let db: RedcasvDB;
  beforeEach(() => {
    db = nuevaDB();
  });

  it("siembra iPhone 15 a 18 la primera vez", async () => {
    const r = crearRepositoriosLocales(db);
    const productos = await r.catalogo.listarProductos();
    expect(productos).toHaveLength(MODELOS_IPHONE.length);
    expect(new Set(productos.map((p) => p.generacion))).toEqual(new Set([15, 16, 17, 18]));
    expect(productos[0].variantes.length).toBeGreaterThan(0);
  });

  it("los datos persisten al cerrar y reabrir la base", async () => {
    const r1 = crearRepositoriosLocales(db);
    await r1.catalogo.guardarProducto(
      {
        slug: "",
        nombre: "Funda MagSafe Transparente",
        categoriaId: "cat-fundas",
        tipo: "accesorio",
        descripcion: "Funda transparente",
        especificaciones: {},
        colores: [{ nombre: "Transparente", hex: "#ffffff" }],
        imagenes: [],
        destacado: false,
        nuevo: true,
        activo: true,
      },
      [{ sku: "", color: "Transparente", capacidadGB: null, precioCOP: 180000, stock: 10, activa: true }],
    );
    const v = (await r1.catalogo.obtenerProducto("iphone-17"))!.variantes[0];
    await r1.carrito.agregar({ varianteId: v.id, productoId: v.productoId, cantidad: 2 });
    const nombreDB = db.name;
    db.close();

    // "Cierro la página y vuelvo a entrar"
    const reabierta = new RedcasvDB(nombreDB);
    const r2 = crearRepositoriosLocales(reabierta);
    expect(await r2.catalogo.obtenerProducto("funda-magsafe-transparente")).not.toBeNull();
    expect(await r2.carrito.obtener()).toHaveLength(1);
    expect(await r2.catalogo.listarProductos()).toHaveLength(MODELOS_IPHONE.length + 1);
  });

  it("no vuelve a sembrar ni pisa cambios del admin", async () => {
    const r1 = crearRepositoriosLocales(db);
    const p = (await r1.catalogo.obtenerProducto("iphone-18-pro"))!;
    await r1.catalogo.actualizarVariante(p.variantes[0].id, { precioCOP: 6_500_000 });
    const nombreDB = db.name;
    db.close();
    const r2 = crearRepositoriosLocales(new RedcasvDB(nombreDB));
    const v = (await r2.catalogo.obtenerProducto("iphone-18-pro"))!.variantes[0];
    expect(v.precioCOP).toBe(6_500_000);
    expect(v.precioProvisional).toBe(false);
  });

  it("filtra por categoría padre incluyendo subcategorías", async () => {
    const r = crearRepositoriosLocales(db);
    const iphone18 = await r.catalogo.listarProductos({ categoriaId: "cat-iphone-18" });
    expect(iphone18.map((p) => p.slug).sort()).toEqual(["iphone-18-pro", "iphone-18-pro-max", "iphone-duo"]);
    const todos = await r.catalogo.listarProductos({ categoriaId: "cat-iphone" });
    expect(todos).toHaveLength(MODELOS_IPHONE.length);
  });

  it("filtra por capacidad, color y texto sin tildes", async () => {
    const r = crearRepositoriosLocales(db);
    const dosTB = await r.catalogo.listarProductos({ capacidadesGB: [2048] });
    expect(dosTB.map((p) => p.slug).sort()).toEqual(
      ["iphone-17-pro-max", "iphone-18-pro", "iphone-18-pro-max", "iphone-duo"].sort(),
    );
    const naranja = await r.catalogo.listarProductos({ texto: "naranja cosmico" });
    expect(naranja.map((p) => p.slug).sort()).toEqual(["iphone-17-pro", "iphone-17-pro-max"]);
  });

  it("bajo pedido: sin bodega igual se vende, no toca stock y cobra 50/50", async () => {
    const r = crearRepositoriosLocales(db);
    const v = (await r.catalogo.obtenerProducto("iphone-18-pro"))!.variantes[0];
    expect(v.stock).toBe(0);
    const pedido = await r.pedidos.crear({
      cliente,
      metodoPago: "whatsapp",
      items: [{ varianteId: v.id, productoId: v.productoId, cantidad: 1, agregadoEn: "" }],
    });
    expect(pedido.codigo).toMatch(/^RC-\d{4}-[A-Z2-9]{4}$/);
    expect(pedido.items[0].modalidad).toBe("bajo-pedido");
    expect(pedido.envioCOP).toBe(0);
    expect(pedido.anticipoCOP + pedido.saldoCOP).toBe(pedido.totalCOP);
    expect(pedido.anticipoCOP).toBe(Math.ceil(v.precioCOP / 2 / 100) * 100);
    expect((await db.variantes.get(v.id))!.stock).toBe(0);
  });

  it("entrega inmediata: descuenta bodega y la devuelve al cancelar", async () => {
    const r = crearRepositoriosLocales(db);
    const v = (await r.catalogo.obtenerProducto("iphone-17e"))!.variantes[0];
    await r.catalogo.actualizarVariante(v.id, { stock: 3 });
    const pedido = await r.pedidos.crear({
      cliente,
      metodoPago: "whatsapp",
      items: [{ varianteId: v.id, productoId: v.productoId, cantidad: 2, agregadoEn: "" }],
    });
    expect(pedido.items[0].modalidad).toBe("inmediata");
    expect((await db.variantes.get(v.id))!.stock).toBe(1);

    await r.pedidos.cambiarEstado(pedido.id, "confirmado");
    const cancelado = await r.pedidos.cambiarEstado(pedido.id, "cancelado", "Cliente desistió");
    expect(cancelado.historial.map((h) => h.estado)).toEqual(["pendiente", "confirmado", "cancelado"]);
    expect((await db.variantes.get(v.id))!.stock).toBe(3);
  });

  it("rechaza variantes inactivas y transiciones inválidas", async () => {
    const r = crearRepositoriosLocales(db);
    const v = (await r.catalogo.obtenerProducto("iphone-duo"))!.variantes[0];
    await r.catalogo.actualizarVariante(v.id, { activa: false });
    await expect(
      r.pedidos.crear({
        cliente,
        metodoPago: "whatsapp",
        items: [{ varianteId: v.id, productoId: v.productoId, cantidad: 1, agregadoEn: "" }],
      }),
    ).rejects.toMatchObject({ codigo: "VARIANTE_NO_DISPONIBLE" });

    const otra = (await r.catalogo.obtenerProducto("iphone-duo"))!.variantes[1];
    const ok = await r.pedidos.crear({
      cliente,
      metodoPago: "whatsapp",
      items: [{ varianteId: otra.id, productoId: otra.productoId, cantidad: 1, agregadoEn: "" }],
    });
    await expect(r.pedidos.cambiarEstado(ok.id, "entregado")).rejects.toMatchObject({ codigo: "TRANSICION_INVALIDA" });
  });

  it("no deja borrar una categoría con productos", async () => {
    const r = crearRepositoriosLocales(db);
    await expect(r.catalogo.eliminarCategoria("cat-iphone-17")).rejects.toMatchObject({ codigo: "CATEGORIA_EN_USO" });
    await r.catalogo.eliminarCategoria("cat-protectores");
    expect((await r.catalogo.listarCategorias()).some((c) => c.id === "cat-protectores")).toBe(false);
  });

  it("el carrito respeta el tope de 5 por ítem", async () => {
    const r = crearRepositoriosLocales(db);
    const v = (await r.catalogo.obtenerProducto("iphone-16"))!.variantes[0];
    await r.carrito.agregar({ varianteId: v.id, productoId: v.productoId, cantidad: 50 });
    expect((await r.carrito.obtener())[0].cantidad).toBe(5);
    await r.carrito.cambiarCantidad(v.id, 0);
    expect(await r.carrito.obtener()).toHaveLength(0);
  });
});
