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
  entregaBajoPedido: "8 a 12 días hábiles, según tu ubicación, después de confirmar el pedido",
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

/**
 * Proyecto Supabase "Redcav". La URL y la clave publicable son públicas por diseño
 * (van en el navegador; la seguridad la dan las políticas RLS de la base). Se pueden
 * cambiar con NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY.
 */
export const SUPABASE = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL || "https://fomjbmhvwzqqhldwtypv.supabase.co",
  clavePublica: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_yL3lXNIocE1hmDxonso_MQ_iyrKivwl",
};

/**
 * Cuenta fija del panel: el panel solo pide la clave y entra con esta cuenta.
 * La clave se define en Supabase con definir_clave_panel() (supabase/migrations/0003).
 */
export const CUENTA_PANEL = "panel@redcasv.test";

/** Supabase por defecto; NEXT_PUBLIC_DATA_SOURCE=local usa solo el navegador (IndexedDB). */
export const FUENTE_DATOS: FuenteDatos = process.env.NEXT_PUBLIC_DATA_SOURCE === "local" ? "local" : "supabase";
