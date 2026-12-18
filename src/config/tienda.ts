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
  /** Stock inicial de demostración en modo local. */
  stockDemo: 5,
  stockBajo: 2,
  maxUnidadesPorItem: 5,
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "",
} as const;

export type FuenteDatos = "local" | "supabase";

export const FUENTE_DATOS: FuenteDatos =
  process.env.NEXT_PUBLIC_DATA_SOURCE === "supabase" ? "supabase" : "local";
