/**
 * Reglas de negocio de carrito y pedidos (funciones puras).
 */
import { TIENDA } from "@/config/tienda";
import type {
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
  pendiente: "Pendiente de pago",
  confirmado: "Pago confirmado",
  preparando: "Preparando envío",
  enviado: "Enviado",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

/* ───────────── Carrito ───────────── */

export interface LineaCarrito {
  item: ItemCarrito;
  producto: ProductoConVariantes;
  variante: Variante;
  subtotalCOP: number;
  /** Problema detectado al revalidar (agotado, sin precio, inactivo…). */
  problema?: string;
}

export interface ResumenCarrito {
  lineas: LineaCarrito[];
  unidades: number;
  subtotalCOP: number;
  envioCOP: number;
  totalCOP: number;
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
    let problema: string | undefined;
    if (!p.activo || !v.activa) problema = "Ya no está disponible";
    else if (v.stock <= 0) problema = "Agotado";
    else if (item.cantidad > v.stock) problema = `Solo quedan ${v.stock}`;
    lineas.push({ item, producto: p, variante: v, subtotalCOP: v.precioCOP * item.cantidad, problema });
  }

  const subtotalCOP = lineas.reduce((s, l) => s + l.subtotalCOP, 0);
  const envioCOP = TIENDA.envioIncluido ? 0 : TIENDA.costoEnvioCOP;
  return {
    lineas,
    unidades: lineas.reduce((s, l) => s + l.item.cantidad, 0),
    subtotalCOP,
    envioCOP,
    totalCOP: subtotalCOP + envioCOP,
    bloqueado: lineas.length === 0 || lineas.some((l) => l.problema),
  };
}

/** Cantidad permitida para agregar, respetando stock y tope por ítem. */
export function limitarCantidad(cantidad: number, stock: number): number {
  return Math.max(0, Math.min(cantidad, stock, TIENDA.maxUnidadesPorItem));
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
    cantidad: l.item.cantidad,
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
