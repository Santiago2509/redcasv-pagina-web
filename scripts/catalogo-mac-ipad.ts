/**
 * Mac e iPad que vende Apple USA (apple.com/shop/buy-mac y buy-ipad), revisados el 31-dic-2026.
 * Los usa scripts/catalogo-apple.ts. Precios en dólares de la tienda de Apple (configuración estándar);
 * en los Mac la capacidad es el disco SSD y las demás configuraciones se cotizan por WhatsApp.
 * Fotos: nombre de imagen de la tienda de Apple, o "archivo:<nombre>" = scripts/fotos-apple/<nombre>.webp
 * (fotos que Apple publica sobre un recuadro gris, recortadas con scripts/recorte-foto.py).
 */
import type { Modelo } from "./catalogo-apple";

const plata = { nombre: "Plata", hex: "#e3e4e5" };
const negroEspacial = { nombre: "Negro espacial", hex: "#2e2c2e" };
const estelar = { nombre: "Blanco estelar", hex: "#f0e4d3" };
const medianoche = { nombre: "Medianoche", hex: "#2e3642" };

const MACBOOK_AIR = (pulgadas: 13 | 15): Modelo => {
  const f = (clave: string) => [`mba${pulgadas}-${clave}-select-202503`];
  return {
    slug: `macbook-air-${pulgadas}`, nombre: `MacBook Air ${pulgadas}″`, categoria: "cat-macbook-air", tipo: "mac",
    destacado: pulgadas === 13, nuevo: false,
    descripcion: pulgadas === 13
      ? "Delgado, liviano y con chip M5: el portátil de todos los días, con hasta 18 horas de batería."
      : "La pantalla grande de 15,3″ en un MacBook Air delgado y silencioso, con chip M5.",
    especificaciones: {
      Pantalla: pulgadas === 13 ? "13,6″ Liquid Retina (2560 × 1664), 500 nits" : "15,3″ Liquid Retina (2880 × 1864), 500 nits",
      Chip: pulgadas === 13 ? "M5: CPU de 10 núcleos; GPU de 8 núcleos (512 GB) o 10 núcleos (1 TB)" : "M5: CPU de 10 núcleos y GPU de 10 núcleos",
      Memoria: "16 GB unificada (configurable a 24 o 32 GB, por cotización)",
      Cámara: "12 MP Center Stage con Desk View",
      Batería: "Hasta 18 horas de video",
      Conexiones: "2 Thunderbolt 4, MagSafe 3, audífonos; Wi‑Fi 7 y Bluetooth 6",
      Peso: pulgadas === 13 ? "1,23 kg" : "1,51 kg",
    },
    colores: [
      { nombre: "Azul cielo", hex: "#b8cfe0", fotos: f("skyblue") },
      { ...plata, fotos: f("silver") },
      { ...estelar, fotos: f("starlight") },
      { ...medianoche, fotos: f("midnight") },
    ],
    precios: pulgadas === 13 ? { 512: 1299, 1024: 1399 } : { 512: 1499 },
  };
};

const MACBOOK_PRO = (pulgadas: 14 | 16): Modelo => ({
  slug: `macbook-pro-${pulgadas}`, nombre: `MacBook Pro ${pulgadas}″`, categoria: "cat-macbook-pro", tipo: "mac",
  destacado: false, nuevo: false,
  descripcion: pulgadas === 14
    ? "El MacBook Pro de 14″ con el nuevo chip M6, pantalla Liquid Retina XDR y hasta 24 horas de batería."
    : "El MacBook Pro de 16″ con M5 Pro, para proyectos exigentes de video, 3D y desarrollo.",
  especificaciones: {
    Pantalla: pulgadas === 14 ? "14,2″ Liquid Retina XDR (Mini-LED), 1600 nits pico HDR, ProMotion" : "16,2″ Liquid Retina XDR (Mini-LED), 1600 nits pico HDR, ProMotion",
    Chip: pulgadas === 14 ? "M6: CPU de 12 núcleos y GPU de 12 núcleos" : "M5 Pro: CPU de 18 núcleos y GPU de 20 núcleos",
    Memoria: pulgadas === 14 ? "16 GB unificada" : "24 GB unificada",
    Cámara: "12 MP Center Stage con Desk View",
    Batería: pulgadas === 14 ? "Hasta 24 horas de video" : "Hasta 22 horas de video",
    Conexiones: "Thunderbolt, HDMI, ranura SDXC, MagSafe 3, audífonos; Wi‑Fi 7",
    Peso: pulgadas === 14 ? "1,55 kg" : "2,14 kg",
    "Otras configuraciones": pulgadas === 14 ? "M5 Pro y M5 Max, por cotización" : "M5 Max, por cotización",
  },
  colores: [
    { ...negroEspacial, fotos: [`archivo:macbook-pro-${pulgadas}-negro-espacial`] },
    { ...plata, fotos: [`archivo:macbook-pro-${pulgadas}-plata`] },
  ],
  precios: pulgadas === 14 ? { 1024: 1999 } : { 1024: 2999 },
});

const PROLED = (pulgadas: 14 | 16): Modelo => ({
  slug: `macbook-pro-proled-xdr-${pulgadas}`, nombre: `MacBook Pro ${pulgadas}″ ProLED XDR`, categoria: "cat-macbook-pro", tipo: "mac",
  destacado: true, nuevo: true,
  descripcion: "Lo más nuevo de Apple: pantalla ProLED XDR táctil de OLED en tándem, Dynamic Island y chips M5 Pro o M5 Max, en un diseño más liviano.",
  especificaciones: {
    Pantalla: `${pulgadas === 14 ? "14,2″" : "16,3″"} ProLED XDR táctil (OLED en tándem), 2000 nits pico HDR y SDR, contraste 10.000.000:1, P3 + Adobe RGB`,
    Chip: pulgadas === 14 ? "M5 Pro: CPU de 15 núcleos y GPU de 16 núcleos" : "M5 Pro: CPU de 18 núcleos y GPU de 20 núcleos",
    Memoria: "24 GB unificada",
    "Dynamic Island": "Spotlight y Actividades en vivo en la parte de arriba de la pantalla",
    Cámara: "12 MP Center Stage con Desk View",
    Sonido: "Seis parlantes con 50 % más de bajos, tres micrófonos de estudio",
    Batería: "Hasta 24 horas",
    Conexiones: "3 Thunderbolt 5, HDMI, ranura SDXC, MagSafe 3, audífonos; Wi‑Fi 7 y Bluetooth 6",
    Peso: pulgadas === 14 ? "1,36 kg" : "1,81 kg",
    "Otras configuraciones": "M5 Pro de 18 núcleos y M5 Max, por cotización",
  },
  colores: [
    { ...negroEspacial, fotos: ["archivo:macbook-pro-proled-xdr"] },
    { ...plata, fotos: ["archivo:macbook-pro-proled-xdr"] },
  ],
  precios: pulgadas === 14 ? { 1024: 2899 } : { 1024: 3399 },
});

const IPAD_PRO = (pulgadas: 11 | 13): Modelo => {
  const f = (clave: string) => [`ipad-pro-${pulgadas}-select-wifi-${clave}-202405`];
  return {
    slug: `ipad-pro-${pulgadas}`, nombre: `iPad Pro ${pulgadas}″`, categoria: "cat-ipad-pro", tipo: "ipad",
    destacado: pulgadas === 11, nuevo: false,
    descripcion: "El iPad más avanzado: chip M5, pantalla Ultra Retina XDR con OLED en tándem y un diseño increíblemente delgado.",
    especificaciones: {
      Pantalla: `${pulgadas}″ Ultra Retina XDR (OLED en tándem), ProMotion de 10 a 120 Hz${pulgadas === 11 ? ", 2420 × 1668" : ", 2752 × 2064"}`,
      Chip: "M5: CPU de 9 núcleos (256 y 512 GB) o 10 núcleos (1 y 2 TB), GPU de 10 núcleos",
      Memoria: "12 GB (256 y 512 GB) o 16 GB (1 y 2 TB)",
      Cámaras: "Gran angular de 12 MP atrás; 12 MP Center Stage horizontal adelante",
      Batería: "Hasta 10 horas de navegación o video",
      Conexión: "Wi‑Fi (la versión celular se cotiza)",
      Peso: pulgadas === 11 ? "444 g" : "579 g",
    },
    colores: [{ ...negroEspacial, fotos: f("spaceblack") }, { ...plata, fotos: f("silver") }],
    precios: pulgadas === 11 ? { 256: 1199, 512: 1399, 1024: 1799, 2048: 2299 } : { 256: 1499, 512: 1699, 1024: 2099, 2048: 2599 },
  };
};

const IPAD_AIR = (pulgadas: 11 | 13): Modelo => {
  const f = (clave: string) => [`archivo:ipad-air-${pulgadas}-${clave}`];
  return {
    slug: `ipad-air-${pulgadas}`, nombre: `iPad Air ${pulgadas}″`, categoria: "cat-ipad-air", tipo: "ipad",
    destacado: false, nuevo: false,
    descripcion: "Potencia de sobra con el chip M4, compatible con Apple Pencil Pro y Magic Keyboard, en cuatro colores.",
    especificaciones: {
      Pantalla: pulgadas === 11 ? "11″ Liquid Retina (2360 × 1640), True Tone, P3" : "13″ Liquid Retina (2732 × 2048), True Tone, P3",
      Chip: "M4: CPU de 8 núcleos, GPU de 9 núcleos, 12 GB de memoria",
      Cámaras: "Gran angular de 12 MP atrás; 12 MP Center Stage horizontal adelante",
      Batería: "Hasta 10 horas de navegación o video",
      Conexión: "Wi‑Fi (la versión celular se cotiza)",
      Peso: pulgadas === 11 ? "464 g" : "616 g",
    },
    colores: [
      { nombre: "Morado", hex: "#cdbfe0", fotos: f("morado") },
      { nombre: "Azul", hex: "#a9c6dd", fotos: f("azul") },
      { ...estelar, fotos: f("blanco-estelar") },
      { nombre: "Gris espacial", hex: "#6e6e73", fotos: f("gris-espacial") },
    ],
    precios: pulgadas === 11 ? { 128: 749, 256: 849, 512: 1049, 1024: 1349 } : { 128: 949, 256: 1049, 512: 1249, 1024: 1549 },
  };
};

export const MODELOS_MAC: Modelo[] = [
  {
    slug: "macbook-neo", nombre: "MacBook Neo", categoria: "cat-macbook-air", tipo: "mac", destacado: true, nuevo: true,
    descripcion: "El Mac portátil más accesible: chip A18 Pro, pantalla de 13″ y colores alegres, por menos de lo que imaginas.",
    especificaciones: {
      Pantalla: "13″ Liquid Retina (2408 × 1506), 500 nits",
      Chip: "A18 Pro: CPU de 6 núcleos y GPU de 5 núcleos",
      Memoria: "8 GB unificada",
      Teclado: "Magic Keyboard (256 GB) o Magic Keyboard con Touch ID (512 GB)",
      Batería: "Hasta 16 horas de video",
      Peso: "1,23 kg",
    },
    colores: [
      { ...plata, fotos: ["macbook-neo-silver-cto-hero-202603"] },
      { nombre: "Rubor", hex: "#eecfc8", fotos: ["macbook-neo-blush-cto-hero-202603"] },
      { nombre: "Cítrico", hex: "#e4e48f", fotos: ["macbook-neo-citrus-cto-hero-202603"] },
      { nombre: "Índigo", hex: "#3d4a6e", fotos: ["macbook-neo-indigo-cto-hero-202603"] },
    ],
    precios: { 256: 699, 512: 799 },
  },
  MACBOOK_AIR(13),
  MACBOOK_AIR(15),
  PROLED(14),
  PROLED(16),
  MACBOOK_PRO(14),
  MACBOOK_PRO(16),
  {
    slug: "imac", nombre: "iMac 24″", categoria: "cat-imac", tipo: "mac", destacado: true, nuevo: true,
    descripcion: "Todo en uno con chip M6 y pantalla Retina 4.5K de 24″, en siete colores. Incluye teclado y mouse a juego.",
    especificaciones: {
      Pantalla: "24″ Retina 4.5K (4480 × 2520), 500 nits",
      Chip: "M6: CPU de 10 núcleos y GPU de 10 núcleos (12 núcleos por cotización)",
      Memoria: "16 GB unificada",
      Cámara: "12 MP Center Stage con Desk View",
      Conexiones: "2 Thunderbolt; Wi‑Fi 7 y Bluetooth 6",
      Incluye: "Magic Keyboard con Touch ID y Magic Mouse",
      Peso: "4,42 kg",
    },
    colores: [
      ["Azul", "#9fc0de", "blue"], ["Morado", "#c3b4e3", "purple"], ["Rosa", "#f2b8c6", "pink"], ["Naranja", "#f5b78c", "orange"],
      ["Amarillo", "#f4dc80", "yellow"], ["Verde", "#a8d5b5", "green"], ["Plata", "#e3e4e5", "silver"],
    ].map(([nombre, hex, clave]) => ({ nombre, hex, fotos: [`imac-touch-id-${clave}-selection-hero-202410`] })),
    precios: { 256: 1499 },
  },
  {
    slug: "mac-mini", nombre: "Mac mini", categoria: "cat-mac-mini", tipo: "mac", destacado: false, nuevo: true,
    descripcion: "Pequeño por fuera, enorme por dentro: el escritorio más compacto de Apple, con chip M6.",
    especificaciones: {
      Chip: "M6: CPU de 12 núcleos y GPU de 12 núcleos",
      Memoria: "16 GB unificada (configurable, por cotización)",
      Conexiones: "Adelante: 2 USB‑C y audífonos. Atrás: Thunderbolt, HDMI y Ethernet 2,5 Gb",
      Peso: "0,67 kg",
      "Otras configuraciones": "M5 Pro, por cotización",
    },
    colores: [{ ...plata, fotos: ["archivo:mac-mini"] }],
    precios: { 256: 899 },
  },
  {
    slug: "mac-studio", nombre: "Mac Studio", categoria: "cat-mac-studio", tipo: "mac", destacado: false, nuevo: true,
    descripcion: "Potencia de estación de trabajo en tu escritorio, con chip M5 Max o M5 Ultra.",
    especificaciones: {
      Chip: "M5 Max: CPU de 18 núcleos y GPU de 32 núcleos",
      Memoria: "36 GB unificada",
      Conexiones: "4 Thunderbolt 5, USB‑A, HDMI 2.1, Ethernet 10 Gb, audífonos",
      Peso: "2,7 kg",
      "Otras configuraciones": "M5 Max de 40 núcleos y M5 Ultra, por cotización",
    },
    colores: [{ ...plata, fotos: ["archivo:mac-studio"] }],
    precios: { 512: 2499 },
  },
];

export const MODELOS_IPAD: Modelo[] = [
  IPAD_PRO(11),
  IPAD_PRO(13),
  IPAD_AIR(11),
  IPAD_AIR(13),
  {
    slug: "ipad", nombre: "iPad", categoria: "cat-ipad-estandar", tipo: "ipad", destacado: false, nuevo: false,
    descripcion: "El iPad de siempre, ahora con chip A16 y el doble de almacenamiento desde el inicio.",
    especificaciones: {
      Pantalla: "11″ Liquid Retina (2360 × 1640), True Tone, 500 nits",
      Chip: "A16: CPU de 5 núcleos y GPU de 4 núcleos",
      Cámaras: "Gran angular de 12 MP atrás; 12 MP Center Stage horizontal adelante",
      Batería: "Hasta 10 horas de navegación o video",
      Conexión: "Wi‑Fi (la versión celular se cotiza)",
      Peso: "477 g",
    },
    colores: [
      { nombre: "Plata", hex: "#e3e4e5", fotos: ["archivo:ipad-plata"] },
      { nombre: "Rosa", hex: "#f0a8b8", fotos: ["archivo:ipad-rosa"] },
      { nombre: "Azul", hex: "#8fb4d9", fotos: ["archivo:ipad-azul"] },
      { nombre: "Amarillo", hex: "#f3d65e", fotos: ["archivo:ipad-amarillo"] },
    ],
    precios: { 128: 449, 256: 549, 512: 749 },
  },
  {
    slug: "ipad-mini", nombre: "iPad mini", categoria: "cat-ipad-mini", tipo: "ipad", destacado: true, nuevo: true,
    descripcion: "Nuevo: pantalla OLED de 8,5″, chip A20 Pro y resistencia al agua, en el iPad más liviano de la historia.",
    especificaciones: {
      Pantalla: "8,5″ Super Retina XDR OLED (2316 × 1512), vidrio nano-texture opcional (por cotización)",
      Chip: "A20 Pro: CPU de 5 núcleos y GPU de 7 núcleos, aceleradores neuronales",
      Cámaras: "Gran angular de 12 MP con 4K atrás; 12 MP Center Stage horizontal adelante",
      Resistencia: "Al agua, el polvo y las salpicaduras",
      Sonido: "Acoustic Display con parlantes bajo la pantalla, dos micrófonos",
      "Apple Pencil": "Compatible con Apple Pencil Pro y Apple Pencil (USB‑C)",
      Conexión: "Wi‑Fi 7 (la versión 5G se cotiza)",
      Peso: "255 g",
    },
    colores: [
      { ...medianoche, fotos: ["ipad-mini-finish-select-wifi-midnight-202610"] },
      { ...estelar, fotos: ["ipad-mini-finish-select-wifi-starlight-202610"] },
    ],
    precios: { 128: 699, 256: 799, 512: 999 },
  },
];
