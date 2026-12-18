/**
 * Catálogo base: iPhone 15 → iPhone 18 (todos los modelos lanzados a diciembre 2026).
 * Fuente: Apple US (newsroom, store y fichas técnicas). Colores en español con su
 * nombre comercial; los hex son aproximados para el selector visual.
 *
 * `usd` = precio de lista en Apple US por capacidad (actual si Apple aún lo vende,
 * de lanzamiento si ya fue descontinuado). Solo sirve para calcular un precio
 * provisional en COP que Redcasv debe ajustar desde el panel.
 *
 * Nota: el iPhone 18 base y el 18e aún no existen (se esperan en 2027). Cuando
 * salgan se agregan aquí o desde el panel de administración.
 */

export interface ModeloIphone {
  slug: string;
  nombre: string;
  generacion: 15 | 16 | 17 | 18;
  descripcion: string;
  colores: { nombre: string; hex: string }[];
  /** capacidadGB → precio USD */
  usd: Record<number, number>;
  especificaciones: Record<string, string>;
  destacado?: boolean;
}

const SIM_US = "Solo eSIM (modelo de EE. UU.)";

export const MODELOS_IPHONE: ModeloIphone[] = [
  /* ───────── iPhone 18 (sept. 2026) ───────── */
  {
    slug: "iphone-18-pro",
    nombre: "iPhone 18 Pro",
    generacion: 18,
    descripcion:
      "Cámara principal con apertura variable, chip A20 Pro y la mayor autonomía de un iPhone Pro de 6,3 pulgadas.",
    colores: [
      { nombre: "Negro", hex: "#2b2b2d" },
      { nombre: "Plata", hex: "#e3e4e5" },
      { nombre: "Glaciar", hex: "#c9dbe6" },
      { nombre: "Burdeos", hex: "#6b2232" },
    ],
    usd: { 256: 1199, 512: 1399, 1024: 1799, 2048: 2399 },
    especificaciones: {
      Pantalla: "6,3″ Super Retina XDR, ProMotion 120 Hz, Always-On",
      Chip: "A20 Pro",
      "Cámara trasera": "48 MP Fusion con apertura variable + Ultra gran angular + Teleobjetivo",
      Conectividad: "5G (módem C2), Wi‑Fi 7 (N1), Bluetooth 6",
      SIM: SIM_US,
      Conector: "USB‑C",
    },
    destacado: true,
  },
  {
    slug: "iphone-18-pro-max",
    nombre: "iPhone 18 Pro Max",
    generacion: 18,
    descripcion:
      "La pantalla más grande de la línea Pro, A20 Pro y hasta 43 horas de reproducción de video.",
    colores: [
      { nombre: "Negro", hex: "#2b2b2d" },
      { nombre: "Plata", hex: "#e3e4e5" },
      { nombre: "Glaciar", hex: "#c9dbe6" },
      { nombre: "Burdeos", hex: "#6b2232" },
    ],
    usd: { 256: 1299, 512: 1499, 1024: 1899, 2048: 2499 },
    especificaciones: {
      Pantalla: "6,9″ Super Retina XDR, ProMotion 120 Hz, Always-On",
      Chip: "A20 Pro",
      "Cámara trasera": "48 MP Fusion con apertura variable + Ultra gran angular + Teleobjetivo",
      Batería: "Hasta 43 h de reproducción de video",
      SIM: SIM_US,
      Conector: "USB‑C",
    },
    destacado: true,
  },
  {
    slug: "iphone-duo",
    nombre: "iPhone Duo",
    generacion: 18,
    descripcion:
      "El primer iPhone plegable: pantalla interior de 7,6″ y exterior de 5,4″, diseño de titanio y Touch ID.",
    colores: [
      { nombre: "Cielo nocturno", hex: "#1d2433" },
      { nombre: "Blanco estelar", hex: "#f1efe9" },
    ],
    usd: { 256: 1999, 512: 2199, 1024: 2599, 2048: 3199 },
    especificaciones: {
      Pantalla: "Interior 7,6″ plegable + exterior 5,4″, ProMotion 120 Hz",
      Chip: "A20 Pro",
      "Cámara trasera": "48 MP Fusion + 48 MP Ultra gran angular",
      Seguridad: "Touch ID",
      Grosor: "5,2 mm abierto",
      SIM: "Solo eSIM",
      Conector: "USB‑C",
    },
    destacado: true,
  },

  /* ───────── iPhone 17 (sept. 2025 – mar. 2026) ───────── */
  {
    slug: "iphone-17-pro",
    nombre: "iPhone 17 Pro",
    generacion: 17,
    descripcion: "Diseño unibody de aluminio, A19 Pro y tres cámaras de 48 MP con teleobjetivo 4x.",
    colores: [
      { nombre: "Plata", hex: "#e3e4e5" },
      { nombre: "Naranja cósmico", hex: "#e2661f" },
      { nombre: "Azul profundo", hex: "#2e3a55" },
    ],
    usd: { 256: 1099, 512: 1299, 1024: 1499 },
    especificaciones: {
      Pantalla: "6,3″ Super Retina XDR, ProMotion 120 Hz",
      Chip: "A19 Pro",
      "Cámara trasera": "48 MP Fusion + 48 MP Ultra gran angular + 48 MP Teleobjetivo 4x",
      SIM: SIM_US,
      Conector: "USB‑C",
    },
  },
  {
    slug: "iphone-17-pro-max",
    nombre: "iPhone 17 Pro Max",
    generacion: 17,
    descripcion: "Pantalla de 6,9″, A19 Pro, la mayor batería de la serie 17 y hasta 2 TB.",
    colores: [
      { nombre: "Plata", hex: "#e3e4e5" },
      { nombre: "Naranja cósmico", hex: "#e2661f" },
      { nombre: "Azul profundo", hex: "#2e3a55" },
    ],
    usd: { 256: 1199, 512: 1399, 1024: 1599, 2048: 1999 },
    especificaciones: {
      Pantalla: "6,9″ Super Retina XDR, ProMotion 120 Hz",
      Chip: "A19 Pro",
      "Cámara trasera": "48 MP Fusion + 48 MP Ultra gran angular + 48 MP Teleobjetivo 4x",
      SIM: SIM_US,
      Conector: "USB‑C",
    },
  },
  {
    slug: "iphone-air",
    nombre: "iPhone Air",
    generacion: 17,
    descripcion: "El iPhone más delgado: 5,6 mm, titanio, pantalla de 6,5″ y chip A19 Pro.",
    colores: [
      { nombre: "Negro espacial", hex: "#26272b" },
      { nombre: "Blanco nube", hex: "#f4f3ef" },
      { nombre: "Dorado claro", hex: "#ecdcc0" },
      { nombre: "Azul cielo", hex: "#cfe0ef" },
    ],
    usd: { 256: 1099, 512: 1299, 1024: 1699 },
    especificaciones: {
      Pantalla: "6,5″ Super Retina XDR, ProMotion 120 Hz",
      Chip: "A19 Pro",
      "Cámara trasera": "48 MP Fusion",
      Grosor: "5,6 mm",
      SIM: "Solo eSIM",
      Conector: "USB‑C",
    },
  },
  {
    slug: "iphone-17",
    nombre: "iPhone 17",
    generacion: 17,
    descripcion: "ProMotion 120 Hz por primera vez en el modelo base, A19 y cámara frontal Center Stage.",
    colores: [
      { nombre: "Negro", hex: "#2b2b2d" },
      { nombre: "Blanco", hex: "#f5f5f3" },
      { nombre: "Azul neblina", hex: "#a9bdd1" },
      { nombre: "Salvia", hex: "#b7c2a3" },
      { nombre: "Lavanda", hex: "#d6c8e2" },
    ],
    usd: { 256: 899, 512: 1099 },
    especificaciones: {
      Pantalla: "6,3″ Super Retina XDR, ProMotion 120 Hz",
      Chip: "A19",
      "Cámara trasera": "48 MP Fusion + 48 MP Ultra gran angular",
      "Cámara frontal": "18 MP Center Stage",
      SIM: SIM_US,
      Conector: "USB‑C",
    },
    destacado: true,
  },
  {
    slug: "iphone-17e",
    nombre: "iPhone 17e",
    generacion: 17,
    descripcion: "El iPhone 17 más accesible: A19, MagSafe, 48 MP y desde 256 GB.",
    colores: [
      { nombre: "Negro", hex: "#2b2b2d" },
      { nombre: "Blanco", hex: "#f5f5f3" },
      { nombre: "Rosa suave", hex: "#f1d3d6" },
    ],
    usd: { 256: 699, 512: 899 },
    especificaciones: {
      Pantalla: "6,1″ Super Retina XDR",
      Chip: "A19",
      "Cámara trasera": "48 MP Fusion",
      Carga: "MagSafe hasta 15 W",
      SIM: SIM_US,
      Conector: "USB‑C",
    },
  },

  /* ───────── iPhone 16 (sept. 2024 – feb. 2025) ───────── */
  {
    slug: "iphone-16-pro",
    nombre: "iPhone 16 Pro",
    generacion: 16,
    descripcion: "Titanio, A18 Pro, Control de Cámara y teleobjetivo 5x.",
    colores: [
      { nombre: "Titanio negro", hex: "#3c3c3d" },
      { nombre: "Titanio blanco", hex: "#f2f1ed" },
      { nombre: "Titanio natural", hex: "#c2bcb2" },
      { nombre: "Titanio desierto", hex: "#bfa48f" },
    ],
    usd: { 128: 999, 256: 1099, 512: 1299, 1024: 1499 },
    especificaciones: {
      Pantalla: "6,3″ Super Retina XDR, ProMotion 120 Hz",
      Chip: "A18 Pro",
      "Cámara trasera": "48 MP Fusion + 48 MP Ultra gran angular + 12 MP Teleobjetivo 5x",
      SIM: SIM_US,
      Conector: "USB‑C",
    },
  },
  {
    slug: "iphone-16-pro-max",
    nombre: "iPhone 16 Pro Max",
    generacion: 16,
    descripcion: "Pantalla de 6,9″, A18 Pro y teleobjetivo 5x.",
    colores: [
      { nombre: "Titanio negro", hex: "#3c3c3d" },
      { nombre: "Titanio blanco", hex: "#f2f1ed" },
      { nombre: "Titanio natural", hex: "#c2bcb2" },
      { nombre: "Titanio desierto", hex: "#bfa48f" },
    ],
    usd: { 256: 1199, 512: 1399, 1024: 1599 },
    especificaciones: {
      Pantalla: "6,9″ Super Retina XDR, ProMotion 120 Hz",
      Chip: "A18 Pro",
      "Cámara trasera": "48 MP Fusion + 48 MP Ultra gran angular + 12 MP Teleobjetivo 5x",
      SIM: SIM_US,
      Conector: "USB‑C",
    },
  },
  {
    slug: "iphone-16-plus",
    nombre: "iPhone 16 Plus",
    generacion: 16,
    descripcion: "Pantalla de 6,7″, A18, Control de Cámara y botón de Acción.",
    colores: [
      { nombre: "Negro", hex: "#2b2b2d" },
      { nombre: "Blanco", hex: "#f5f5f3" },
      { nombre: "Rosa", hex: "#f2c4d6" },
      { nombre: "Verde azulado", hex: "#a8d3cf" },
      { nombre: "Ultramar", hex: "#7d8de0" },
    ],
    usd: { 128: 899, 256: 999, 512: 1199 },
    especificaciones: {
      Pantalla: "6,7″ Super Retina XDR",
      Chip: "A18",
      "Cámara trasera": "48 MP Fusion + 12 MP Ultra gran angular",
      SIM: SIM_US,
      Conector: "USB‑C",
    },
  },
  {
    slug: "iphone-16",
    nombre: "iPhone 16",
    generacion: 16,
    descripcion: "A18, Control de Cámara, botón de Acción y Apple Intelligence.",
    colores: [
      { nombre: "Negro", hex: "#2b2b2d" },
      { nombre: "Blanco", hex: "#f5f5f3" },
      { nombre: "Rosa", hex: "#f2c4d6" },
      { nombre: "Verde azulado", hex: "#a8d3cf" },
      { nombre: "Ultramar", hex: "#7d8de0" },
    ],
    usd: { 128: 799, 256: 899, 512: 1099 },
    especificaciones: {
      Pantalla: "6,1″ Super Retina XDR",
      Chip: "A18",
      "Cámara trasera": "48 MP Fusion + 12 MP Ultra gran angular",
      SIM: SIM_US,
      Conector: "USB‑C",
    },
  },
  {
    slug: "iphone-16e",
    nombre: "iPhone 16e",
    generacion: 16,
    descripcion: "A18, módem C1 de Apple y cámara Fusion de 48 MP a un precio de entrada.",
    colores: [
      { nombre: "Negro", hex: "#2b2b2d" },
      { nombre: "Blanco", hex: "#f5f5f3" },
    ],
    usd: { 128: 599, 256: 699, 512: 899 },
    especificaciones: {
      Pantalla: "6,1″ Super Retina XDR",
      Chip: "A18",
      "Cámara trasera": "48 MP Fusion",
      SIM: SIM_US,
      Conector: "USB‑C",
    },
  },

  /* ───────── iPhone 15 (sept. 2023) ───────── */
  {
    slug: "iphone-15-pro",
    nombre: "iPhone 15 Pro",
    generacion: 15,
    descripcion: "El primer iPhone de titanio, chip A17 Pro y botón de Acción.",
    colores: [
      { nombre: "Titanio negro", hex: "#3c3c3d" },
      { nombre: "Titanio blanco", hex: "#f2f1ed" },
      { nombre: "Titanio azul", hex: "#3f4a5b" },
      { nombre: "Titanio natural", hex: "#bab4a9" },
    ],
    usd: { 128: 999, 256: 1099, 512: 1299, 1024: 1499 },
    especificaciones: {
      Pantalla: "6,1″ Super Retina XDR, ProMotion 120 Hz",
      Chip: "A17 Pro",
      "Cámara trasera": "48 MP Principal + 12 MP Ultra gran angular + 12 MP Teleobjetivo 3x",
      SIM: SIM_US,
      Conector: "USB‑C (USB 3)",
    },
  },
  {
    slug: "iphone-15-pro-max",
    nombre: "iPhone 15 Pro Max",
    generacion: 15,
    descripcion: "Titanio, A17 Pro y teleobjetivo 5x en pantalla de 6,7″.",
    colores: [
      { nombre: "Titanio negro", hex: "#3c3c3d" },
      { nombre: "Titanio blanco", hex: "#f2f1ed" },
      { nombre: "Titanio azul", hex: "#3f4a5b" },
      { nombre: "Titanio natural", hex: "#bab4a9" },
    ],
    usd: { 256: 1199, 512: 1399, 1024: 1599 },
    especificaciones: {
      Pantalla: "6,7″ Super Retina XDR, ProMotion 120 Hz",
      Chip: "A17 Pro",
      "Cámara trasera": "48 MP Principal + 12 MP Ultra gran angular + 12 MP Teleobjetivo 5x",
      SIM: SIM_US,
      Conector: "USB‑C (USB 3)",
    },
  },
  {
    slug: "iphone-15-plus",
    nombre: "iPhone 15 Plus",
    generacion: 15,
    descripcion: "Dynamic Island, cámara de 48 MP y USB‑C en pantalla de 6,7″.",
    colores: [
      { nombre: "Negro", hex: "#3b3c3e" },
      { nombre: "Azul", hex: "#d4e1e9" },
      { nombre: "Verde", hex: "#e1e8dc" },
      { nombre: "Amarillo", hex: "#f4eac6" },
      { nombre: "Rosa", hex: "#f2dbe0" },
    ],
    usd: { 128: 899, 256: 999, 512: 1199 },
    especificaciones: {
      Pantalla: "6,7″ Super Retina XDR",
      Chip: "A16 Bionic",
      "Cámara trasera": "48 MP Principal + 12 MP Ultra gran angular",
      SIM: SIM_US,
      Conector: "USB‑C",
    },
  },
  {
    slug: "iphone-15",
    nombre: "iPhone 15",
    generacion: 15,
    descripcion: "Dynamic Island, cámara de 48 MP y USB‑C.",
    colores: [
      { nombre: "Negro", hex: "#3b3c3e" },
      { nombre: "Azul", hex: "#d4e1e9" },
      { nombre: "Verde", hex: "#e1e8dc" },
      { nombre: "Amarillo", hex: "#f4eac6" },
      { nombre: "Rosa", hex: "#f2dbe0" },
    ],
    usd: { 128: 799, 256: 899, 512: 1099 },
    especificaciones: {
      Pantalla: "6,1″ Super Retina XDR",
      Chip: "A16 Bionic",
      "Cámara trasera": "48 MP Principal + 12 MP Ultra gran angular",
      SIM: SIM_US,
      Conector: "USB‑C",
    },
  },
];
