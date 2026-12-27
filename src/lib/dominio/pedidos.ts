/**
 * Reglas de negocio de carrito y pedidos (funciones puras).
 */
import { TIENDA } from "@/config/tienda";
import type {
  Modalidad,
  DatosCliente,
  EstadoPedido,
  ItemCarrito,
  ItemPedido,
  Pedido,
  ProductoConVariantes,
  Variante,
} from "@/types/dominio";
import { formatoCapacidad, formatoCOP } from "./catalogo";

/* ───────────── Máquina de estados del pedido ───────────── */

export const TRANSICIONES: Record<EstadoPedido, EstadoPedido[]> = {
  pendiente: ["confirmado", "cancelado"],
  confirmado: ["preparando", "cancelado"],
  preparando: ["enviado", "cancelado"],
  enviado: ["entregado"],
  entregado: [],
  cancelado: [],
};

export function puedeTransicionar(desde: EstadoPedido, hacia: EstadoPedido): boolean {
  return TRANSICIONES[desde].includes(hacia);
}

/** Al cancelar se devuelve el stock si ya se había descontado (todo estado previo a "enviado"). */
export function devuelveStockAlCancelar(estadoActual: EstadoPedido): boolean {
  return ["pendiente", "confirmado", "preparando"].includes(estadoActual);
}

export const ETIQUETA_ESTADO: Record<EstadoPedido, string> = {
  pendiente: "Esperando anticipo",
  confirmado: "Anticipo recibido",
  preparando: "En importación",
  enviado: "En camino",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

/* ───────────── Carrito ───────────── */

export interface LineaCarrito {
  item: ItemCarrito;
  producto: ProductoConVariantes;
  variante: Variante;
  subtotalCOP: number;
  modalidad: Modalidad;
  /** Problema detectado al revalidar (agotado, sin precio, inactivo…). */
  problema?: string;
}

export interface ResumenCarrito {
  lineas: LineaCarrito[];
  unidades: number;
  subtotalCOP: number;
  envioCOP: number;
  totalCOP: number;
  anticipoCOP: number;
  saldoCOP: number;
  /** true si alguna línea impide pagar. */
  bloqueado: boolean;
}

/**
 * Cruza el carrito guardado con el catálogo ACTUAL. Así, si Redcasv cambia un precio
 * o se agota una variante, el carrito lo refleja antes de pagar.
 */
export function resumirCarrito(
  items: ItemCarrito[],
  productos: ProductoConVariantes[],
): ResumenCarrito {
  const porVariante = new Map<string, { p: ProductoConVariantes; v: Variante }>();
  for (const p of productos) for (const v of p.variantes) porVariante.set(v.id, { p, v });

  const lineas: LineaCarrito[] = [];
  for (const item of items) {
    const hit = porVariante.get(item.varianteId);
    if (!hit) continue; // la variante fue eliminada: se descarta en silencio
    const { p, v } = hit;
    const modalidad = modalidadPara(item.cantidad, v.stock);
    let problema: string | undefined;
    if (!p.activo || !v.activa) problema = "Ya no está disponible";
    else if (!TIENDA.ventaBajoPedido && v.stock <= 0) problema = "Agotado";
    else if (!TIENDA.ventaBajoPedido && item.cantidad > v.stock) problema = `Solo quedan ${v.stock}`;
    lineas.push({ item, producto: p, variante: v, subtotalCOP: v.precioCOP * item.cantidad, modalidad, problema });
  }

  const subtotalCOP = lineas.reduce((s, l) => s + l.subtotalCOP, 0);
  const envioCOP = TIENDA.envioIncluido ? 0 : TIENDA.costoEnvioCOP;
  const totalCOP = subtotalCOP + envioCOP;
  const { anticipoCOP, saldoCOP } = dividirPago(totalCOP);
  return {
    lineas,
    unidades: lineas.reduce((s, l) => s + l.item.cantidad, 0),
    subtotalCOP,
    envioCOP,
    totalCOP,
    anticipoCOP,
    saldoCOP,
    bloqueado: lineas.length === 0 || lineas.some((l) => l.problema),
  };
}

/** Si hay unidades suficientes en bodega se entrega ya; si no, se importa. */
export function modalidadPara(cantidad: number, stock: number): Modalidad {
  return stock >= cantidad ? "inmediata" : "bajo-pedido";
}

/** Anticipo (50%, redondeado hacia arriba a la centena) y saldo contra entrega. */
export function dividirPago(totalCOP: number): { anticipoCOP: number; saldoCOP: number } {
  const anticipoCOP = Math.ceil((totalCOP * TIENDA.porcentajeAnticipo) / 100) * 100;
  return { anticipoCOP, saldoCOP: totalCOP - anticipoCOP };
}

/** Cantidad permitida: tope por ítem y, si no se vende bajo pedido, el stock. */
export function limitarCantidad(cantidad: number, stock: number): number {
  const techo = TIENDA.ventaBajoPedido ? TIENDA.maxUnidadesPorItem : Math.min(stock, TIENDA.maxUnidadesPorItem);
  return Math.max(0, Math.min(cantidad, techo));
}

/* ───────────── Pedido ───────────── */

/** Código legible y corto: RC-AAMM-XXXX (sin caracteres ambiguos). */
export function generarCodigoPedido(fecha = new Date(), aleatorio = Math.random): string {
  const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const sufijo = Array.from({ length: 4 }, () => alfabeto[Math.floor(aleatorio() * alfabeto.length)]).join("");
  const aa = String(fecha.getFullYear()).slice(2);
  const mm = String(fecha.getMonth() + 1).padStart(2, "0");
  return `RC-${aa}${mm}-${sufijo}`;
}

export function itemsPedidoDesdeCarrito(resumen: ResumenCarrito): ItemPedido[] {
  return resumen.lineas.map((l) => ({
    varianteId: l.variante.id,
    productoId: l.producto.id,
    nombreProducto: l.producto.nombre,
    color: l.variante.color,
    capacidadGB: l.variante.capacidadGB,
    precioUnitarioCOP: l.variante.precioCOP,
    ...(l.variante.precioUSD ? { precioUnitarioUSD: l.variante.precioUSD } : {}),
    cantidad: l.item.cantidad,
    modalidad: l.modalidad,
  }));
}

export function validarCliente(c: Partial<DatosCliente>): Record<string, string> {
  const e: Record<string, string> = {};
  if (!c.nombre || c.nombre.trim().length < 3) e.nombre = "Escribe tu nombre completo";
  if (!c.documento || !/^[0-9A-Za-z]{5,15}$/.test(c.documento)) e.documento = "Documento no válido";
  if (!c.telefono || !/^3\d{9}$/.test(c.telefono.replace(/\D/g, ""))) e.telefono = "Celular colombiano de 10 dígitos";
  if (!c.correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.correo)) e.correo = "Correo no válido";
  if (!c.departamento) e.departamento = "Selecciona el departamento";
  if (!c.ciudad) e.ciudad = "Escribe la ciudad";
  if (!c.direccion || c.direccion.trim().length < 6) e.direccion = "Escribe la dirección completa";
  return e;
}

/** Texto prellenado para cerrar la compra por WhatsApp. */
export function mensajeWhatsApp(pedido: Pedido): string {
  const lineas = pedido.items.map(
    (i) =>
      `• ${i.cantidad} × ${i.nombreProducto} ${formatoCapacidad(i.capacidadGB)} ${i.color} — ${formatoCOP(i.precioUnitarioCOP * i.cantidad)}`,
  );
  return [
    `Hola Redcasv 👋, quiero confirmar mi pedido *${pedido.codigo}*:`,
    "",
    ...lineas,
    "",
    `*Total: ${formatoCOP(pedido.totalCOP)}* (envío incluido)`,
    `Anticipo 50%: ${formatoCOP(pedido.anticipoCOP)} · Saldo al recibir: ${formatoCOP(pedido.saldoCOP)}`,
    "",
    `Nombre: ${pedido.cliente.nombre}`,
    `Ciudad: ${pedido.cliente.ciudad}, ${pedido.cliente.departamento}`,
    `Dirección: ${pedido.cliente.direccion}`,
  ].join("\n");
}

export function enlaceWhatsApp(numero: string, texto: string): string {
  const limpio = numero.replace(/\D/g, "");
  return `https://wa.me/${limpio}?text=${encodeURIComponent(texto)}`;
}
