/**
 * Publica en Supabase el catálogo de iPhone, Mac e iPad que vende Apple USA (apple.com/shop).
 * Los Mac e iPad están en scripts/catalogo-mac-ipad.ts.
 * Revisado el 31-dic-2026. Para actualizarlo: revisar la tienda de Apple, cambiar MODELOS y correr
 *   CLAVE_PANEL='…' NODE_USE_ENV_PROXY=1 npx tsx scripts/catalogo-apple.ts
 *   (SOLO=mac,ipad delante para publicar solo esos tipos y no tocar los precios ya ajustados de los demás)
 * - Descarga la foto de cada color (1200×1200, fondo transparente) del servidor de imágenes de Apple,
 *   la pasa a WebP y la sube al bucket "productos".
 * - Guarda productos y variantes (precio en dólares = precio de Apple USA, marcado provisional para
 *   que Redcasv le sume envío y ganancia en el panel).
 * - Borra los modelos que Apple ya no vende (sin pedidos asociados).
 * Entra como el panel (cuenta fija + clave), así que respeta las políticas RLS.
 */
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";
import { CUENTA_PANEL, SUPABASE } from "../src/config/tienda";
import { redondearCOP } from "../src/lib/dominio/moneda";
import { MODELOS_IPAD, MODELOS_MAC } from "./catalogo-mac-ipad";

const IMG = "https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is";

export interface Color { nombre: string; hex: string; fotos: string[] }
export interface Modelo {
  slug: string; nombre: string; categoria: string; tipo?: "iphone" | "mac" | "ipad"; generacion?: number;
  destacado: boolean; nuevo: boolean;
  descripcion: string; especificaciones: Record<string, string>;
  colores: Color[]; precios: Record<number, number>; // capacidad GB → USD
}

const fotos = (base: string, ...sufijos: string[]) => sufijos.map((s) => `${base}${s}`);
const comun = { Resistencia: "IP68 (hasta 6 m durante 30 min)", Conector: "USB‑C", SIM: "Solo eSIM (modelo de EE. UU.)" };

const pro18 = (max: boolean): Modelo => {
  const s = max ? "iphone-18-pro-max" : "iphone-18-pro";
  const c = (nombre: string, hex: string, clave: string): Color =>
    ({ nombre, hex, fotos: fotos(`${s}-finish-select-${clave}-202609`, "", "_AV2", "_AV3") });
  return {
    slug: s, nombre: max ? "iPhone 18 Pro Max" : "iPhone 18 Pro", categoria: "cat-iphone-18", generacion: 18,
    destacado: true, nuevo: true,
    descripcion: max
      ? "La pantalla más grande, de 6,9″, la mayor batería de un iPhone Pro y la cámara Pro Fusion con apertura variable y teleobjetivo 4x."
      : "Diseño unibody de aluminio, chip A20 Pro y cámara Pro Fusion de 48 MP con apertura variable y teleobjetivo 4x, en 6,3″.",
    especificaciones: {
      Pantalla: `${max ? "6,9″" : "6,3″"} Super Retina XDR OLED, ProMotion hasta 120 Hz, siempre activa`,
      Chip: "A20 Pro (CPU de 6 núcleos, GPU de 7 núcleos)",
      "Cámara trasera": "Pro Fusion: principal 48 MP con apertura variable, ultra gran angular 48 MP y teleobjetivo 48 MP 4x",
      "Cámara frontal": "18 MP Center Stage",
      Batería: `Hasta ${max ? 45 : 36} horas de reproducción de video`,
      Diseño: "Aluminio unibody, Ceramic Shield 2 adelante y atrás",
      Peso: max ? "249 g" : "211 g",
      ...comun,
    },
    colores: [c("Negro", "#2b2b2d", "black"), c("Plata", "#e3e4e5", "silver"), c("Glaciar", "#c9dbe6", "glacier"), c("Burdeos", "#6b2232", "burgundy")],
    precios: max ? { 256: 1299, 512: 1499, 1024: 1899, 2048: 2499 } : { 256: 1199, 512: 1399, 1024: 1799, 2048: 2399 },
  };
};

const IPHONE: Modelo[] = [
  pro18(false),
  pro18(true),
  {
    slug: "iphone-duo", nombre: "iPhone Duo", categoria: "cat-iphone-18", generacion: 18, destacado: true, nuevo: true,
    descripcion: "El primer iPhone plegable: pantalla interior de 7,6″ y exterior de 5,4″, diseño de titanio y chip A20 Pro.",
    especificaciones: {
      Pantalla: "Interior 7,6″ plegable y exterior 5,4″, Super Retina XDR OLED, ProMotion hasta 120 Hz",
      Chip: "A20 Pro (CPU de 6 núcleos, GPU de 7 núcleos)",
      "Cámara trasera": "Dual Fusion: principal 48 MP y ultra gran angular 48 MP",
      "Cámara frontal": "12 MP Center Stage (pantalla exterior)",
      Batería: "Hasta 44 horas de video con la pantalla exterior (31 h con la interior)",
      Diseño: "Titanio plegable, Ceramic Shield 2 adelante y atrás",
      Peso: "254 g",
      ...comun,
    },
    colores: [
      { nombre: "Cielo nocturno", hex: "#1d2433", fotos: fotos("iphone-duo-finish-select-night-sky-202609", "", "_AV2", "_AV3") },
      { nombre: "Blanco estelar", hex: "#f1efe9", fotos: fotos("iphone-duo-finish-select-star-white-202609", "", "_AV2", "_AV3") },
    ],
    precios: { 256: 1999, 512: 2199, 1024: 2599, 2048: 3199 },
  },
  {
    slug: "iphone-air", nombre: "iPhone Air", categoria: "cat-iphone-17", generacion: 17, destacado: true, nuevo: false,
    descripcion: "Diseño ultradelgado de titanio, pantalla de 6,5″ con ProMotion y chip A19 Pro.",
    especificaciones: {
      Pantalla: "6,5″ Super Retina XDR OLED, ProMotion hasta 120 Hz, siempre activa",
      Chip: "A19 Pro (CPU de 6 núcleos, GPU de 5 núcleos)",
      "Cámara trasera": "Fusion 48 MP (incluye teleobjetivo 2x de calidad óptica)",
      "Cámara frontal": "18 MP Center Stage",
      Batería: "Hasta 27 horas de video (40 h con la batería MagSafe del iPhone Air)",
      Diseño: "Titanio, Ceramic Shield 2 adelante y atrás",
      Peso: "165 g",
      ...comun,
    },
    colores: [
      { nombre: "Negro espacial", hex: "#1f1f21", fotos: fotos("iphone-air-finish-select-spaceblack-202509", "", "_AV2", "_AV3") },
      { nombre: "Blanco nube", hex: "#f4f4f2", fotos: fotos("iphone-air-finish-select-cloudwhite-202509", "", "_AV2", "_AV3") },
      { nombre: "Dorado claro", hex: "#e8d9b8", fotos: fotos("iphone-air-finish-select-lightgold-202509", "", "_AV2", "_AV3") },
      { nombre: "Azul cielo", hex: "#c7dbea", fotos: fotos("iphone-air-finish-select-skyblue-202509", "", "_AV2", "_AV3") },
    ],
    precios: { 256: 1099, 512: 1299, 1024: 1699 },
  },
  {
    slug: "iphone-17", nombre: "iPhone 17", categoria: "cat-iphone-17", generacion: 17, destacado: true, nuevo: false,
    descripcion: "Pantalla de 6,3″ con ProMotion hasta 120 Hz, chip A19 y doble cámara Fusion de 48 MP.",
    especificaciones: {
      Pantalla: "6,3″ Super Retina XDR OLED, ProMotion hasta 120 Hz, siempre activa",
      Chip: "A19 (CPU de 6 núcleos, GPU de 5 núcleos)",
      "Cámara trasera": "Dual Fusion: principal 48 MP y ultra gran angular 48 MP",
      "Cámara frontal": "18 MP Center Stage",
      Batería: "Hasta 30 horas de reproducción de video",
      Diseño: "Aluminio, Ceramic Shield 2 adelante",
      Peso: "177 g",
      ...comun,
    },
    colores: [
      ["Negro", "#2b2b2d", "black"], ["Blanco", "#f5f5f3", "white"], ["Azul neblina", "#a9bdd1", "mistblue"],
      ["Salvia", "#b7c2a3", "sage"], ["Lavanda", "#d6c8e2", "lavender"],
    ].map(([nombre, hex, k]) => ({ nombre, hex, fotos: fotos(`iphone-17-finish-select-${k}-202509`, "_GEO_US", "_AV2", "_AV3") })),
    precios: { 256: 929, 512: 1129 },
  },
  {
    slug: "iphone-17e", nombre: "iPhone 17e", categoria: "cat-iphone-17", generacion: 17, destacado: false, nuevo: false,
    descripcion: "Chip A19, cámara Fusion de 48 MP y pantalla de 6,1″: el iPhone de entrada.",
    especificaciones: {
      Pantalla: "6,1″ Super Retina XDR OLED",
      Chip: "A19 (CPU de 6 núcleos, GPU de 4 núcleos)",
      "Cámara trasera": "Fusion 48 MP (incluye teleobjetivo 2x)",
      "Cámara frontal": "12 MP TrueDepth",
      Batería: "Hasta 26 horas de reproducción de video",
      Diseño: "Aluminio, Ceramic Shield 2 adelante",
      Peso: "169 g",
      ...comun,
    },
    colores: [["Negro", "#2b2b2d", "black"], ["Blanco", "#f5f5f3", "white"], ["Rosa suave", "#f1d5d6", "softpink"]]
      .map(([nombre, hex, k]) => ({ nombre, hex, fotos: fotos(`iphone-17e-finish-select-${k}-202603`, "", "_AV2") })),
    precios: { 256: 699, 512: 899 },
  },
  {
    slug: "iphone-16", nombre: "iPhone 16", categoria: "cat-iphone-16", generacion: 16, destacado: false, nuevo: false,
    descripcion: "Chip A18, Control de Cámara y cámara Fusion de 48 MP con ultra gran angular.",
    especificaciones: {
      Pantalla: "6,1″ Super Retina XDR OLED, Dynamic Island",
      Chip: "A18 (CPU de 6 núcleos, GPU de 5 núcleos)",
      "Cámara trasera": "Principal Fusion 48 MP y ultra gran angular 12 MP",
      "Cámara frontal": "12 MP TrueDepth",
      Batería: "Hasta 22 horas de reproducción de video",
      Diseño: "Aluminio, vidrio trasero con color infundido",
      Peso: "170 g",
      ...comun,
    },
    colores: [
      ["Negro", "#2e2e30", "black"], ["Blanco", "#f5f5f3", "white"], ["Rosa", "#f2c6d4", "pink"],
      ["Verde azulado", "#a8d0c6", "teal"], ["Ultramar", "#7e8fe6", "ultramarine"],
    ].map(([nombre, hex, k]) => ({ nombre, hex, fotos: [`iphone-16-${k}-select-202409`] })),
    precios: { 128: 829 },
  },
];

const SOLO = process.env.SOLO?.split(",").map((t) => t.trim());
const tipoDe = (m: { tipo?: string }) => m.tipo ?? "iphone";
const TIPOS = SOLO ?? ["iphone", "mac", "ipad"];
const MODELOS: Modelo[] = [...IPHONE, ...MODELOS_MAC, ...MODELOS_IPAD].filter((m) => TIPOS.includes(tipoDe(m)));

/** Foto de la tienda de Apple (PNG transparente) o recortada a mano en scripts/fotos-apple/. */
async function bajarFoto(nombre: string): Promise<Buffer> {
  if (nombre.startsWith("archivo:")) return readFile(new URL(`./fotos-apple/${nombre.slice(8)}.webp`, import.meta.url));
  const r = await fetch(`${IMG}/${nombre}?wid=1200&hei=1200&fmt=png-alpha`);
  if (!r.ok) throw new Error(`Foto ${nombre}: ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

const slugColor = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");

async function main() {
  const clave = process.env.CLAVE_PANEL;
  if (!clave) throw new Error("Falta CLAVE_PANEL");
  const sb = createClient(SUPABASE.url, SUPABASE.clavePublica, { auth: { persistSession: false } });
  const { error: eLogin } = await sb.auth.signInWithPassword({ email: CUENTA_PANEL, password: clave });
  if (eLogin) throw eLogin;
  const { data: tasa } = await sb.rpc("tasa_vigente");
  const valorTasa = Number(tasa?.valorCOP ?? 4000);
  console.log(`Tasa: ${valorTasa}`);

  const { data: existentes } = await sb.from("productos").select("id, slug, tipo, imagenes");
  const idPorSlug = new Map((existentes ?? []).map((p) => [p.slug as string, p.id as string]));

  for (const m of MODELOS) {
    const id = idPorSlug.get(m.slug) ?? `prd-${m.slug}`;
    // 1. Fotos
    const imagenes: { id: string; url: string; alt: string; orden: number; color: string }[] = [];
    let orden = 0;
    for (const c of m.colores) {
      for (const [i, nombreFoto] of c.fotos.entries()) {
        const webp = await sharp(await bajarFoto(nombreFoto)).trim().webp({ quality: 90 }).toBuffer();
        const ruta = `apple/${m.slug}/${slugColor(c.nombre)}-${i + 1}.webp`;
        const { error } = await sb.storage.from("productos").upload(ruta, webp, { contentType: "image/webp", upsert: true, cacheControl: "86400" });
        if (error) throw new Error(`Subir ${ruta}: ${error.message}`);
        imagenes.push({
          id: `img-${m.slug}-${slugColor(c.nombre)}-${i + 1}`,
          url: sb.storage.from("productos").getPublicUrl(ruta).data.publicUrl,
          alt: `${m.nombre} ${c.nombre}${i ? ` (vista ${i + 1})` : ""}`,
          orden: orden++,
          color: c.nombre,
        });
      }
    }
    // 2. Producto
    const { error: eP } = await sb.from("productos").upsert({
      id, slug: m.slug, nombre: m.nombre, categoria_id: m.categoria, tipo: m.tipo ?? "iphone", generacion: m.generacion ?? null,
      descripcion: m.descripcion, especificaciones: m.especificaciones,
      colores: m.colores.map(({ nombre, hex }) => ({ nombre, hex })), imagenes,
      destacado: m.destacado, nuevo: m.nuevo, activo: true,
      precio_referencia_usd: Math.min(...Object.values(m.precios)), actualizado_en: new Date().toISOString(),
    });
    if (eP) throw eP;
    // 3. Variantes (se reemplazan todas)
    await sb.from("variantes").delete().eq("producto_id", id);
    const variantes = m.colores.flatMap((c) => Object.entries(m.precios).map(([gb, usd]) => ({
      id: `var-${m.slug}-${slugColor(c.nombre)}-${gb}`, producto_id: id,
      sku: `${m.slug}-${gb}-${slugColor(c.nombre)}`.toUpperCase(), color: c.nombre, capacidad_gb: Number(gb),
      precio_usd: usd, precio_cop: redondearCOP(usd * valorTasa), stock: 0, activa: true, precio_provisional: true,
    })));
    const { error: eV } = await sb.from("variantes").insert(variantes);
    if (eV) throw eV;
    console.log(`✓ ${m.nombre}: ${m.colores.length} colores, ${variantes.length} variantes, ${imagenes.length} fotos`);
  }

  // 4. Modelos que Apple ya no vende (solo iPhone, Mac e iPad; los accesorios se manejan en el panel)
  const vigentes = new Set(MODELOS.map((m) => m.slug));
  const viejos = (existentes ?? []).filter((p) => TIPOS.includes(p.tipo as string) && !vigentes.has(p.slug as string));
  for (const p of viejos) {
    const { error } = await sb.from("productos").delete().eq("id", p.id);
    console.log(error ? `✗ no se pudo borrar ${p.slug}: ${error.message}` : `– borrado ${p.slug}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
