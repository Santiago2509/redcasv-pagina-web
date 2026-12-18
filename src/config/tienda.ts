/** Parámetros de negocio de Redcasv. Cambiar aquí, no en los componentes. */
export const TIENDA = {
  nombre: "Redcasv",
  moneda: "COP",
  /** El envío nacional ya está incluido en el precio de cada producto. */
  envioIncluido: true,
  costoEnvioCOP: 0,
  coberturaEnvio: "Todo Colombia",
  /**
   * TRM de referencia SOLO para generar precios provisionales del catálogo semilla.
   * Redcasv fija el precio real de cada variante desde el panel.
   */
  trmReferencia: 4000,
  /** Redondeo de precios provisionales (a la decena de mil). */
  redondeoCOP: 10_000,
  /**
   * Redcasv importa BAJO PEDIDO: si no hay unidades en bodega, igual se puede comprar
   * y el equipo se importa. `stock` = unidades listas para entrega inmediata.
   */
  ventaBajoPedido: true,
  /** El cliente paga este porcentaje al pedir y el resto al recibir. */
  porcentajeAnticipo: 0.5,
  entregaInmediata: "1 a 3 días hábiles",
  /** Tomado de las facturas de Redcasv; confirmar con la empresa. */
  entregaBajoPedido: "5 a 6 días hábiles después del anticipo",
  /** Unidades en bodega al sembrar (0 = todo bajo pedido). */
  stockDemo: 0,
  stockBajo: 2,
  maxUnidadesPorItem: 5,
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "573023123599",
  contacto: {
    telefono: "+57 302 312 3599",
    correo: "Red.cassv@gmail.com",
    direccion: "Carrera 22 # 17-20, Local 304",
  },
} as const;

export type FuenteDatos = "local" | "supabase";

export const FUENTE_DATOS: FuenteDatos =
  process.env.NEXT_PUBLIC_DATA_SOURCE === "supabase" ? "supabase" : "local";
