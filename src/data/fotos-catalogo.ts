/**
 * Fotos de referencia del catálogo semilla, servidas desde public/productos/.
 * Se muestran solo mientras el producto no tenga fotos propias subidas desde el panel:
 * en cuanto Redcasv sube una, esa reemplaza a estas.
 *
 * La clave es el slug (no cambia aunque se edite el nombre). `colores` indica a qué
 * colores corresponde la foto; la primera de la lista es la portada en tarjetas y listados.
 */
import { conBase } from "@/lib/rutas";

export interface FotoReferencia {
  url: string;
  colores: string[];
}

const PRO_18: FotoReferencia[] = [
  { url: conBase("/productos/iphone-18-pro-glaciar.webp"), colores: ["Glaciar"] },
  { url: conBase("/productos/iphone-18-pro-burdeos.webp"), colores: ["Burdeos"] },
];
const PRO_17: FotoReferencia[] = [
  { url: conBase("/productos/iphone-17-pro-naranja.webp"), colores: ["Naranja cósmico"] },
  { url: conBase("/productos/iphone-17-pro-trio.webp"), colores: ["Plata", "Azul profundo"] },
];
const BASE_16: FotoReferencia[] = [{ url: conBase("/productos/iphone-16-ultramar.webp"), colores: ["Ultramar"] }];

export const FOTOS_CATALOGO: Record<string, FotoReferencia[]> = {
  "iphone-18-pro": PRO_18,
  "iphone-18-pro-max": PRO_18,
  "iphone-17-pro": PRO_17,
  "iphone-17-pro-max": PRO_17,
  "iphone-16": BASE_16,
  "iphone-16-plus": BASE_16,
  "iphone-16e": [{ url: conBase("/productos/iphone-16e-negro.webp"), colores: ["Negro"] }],
};
