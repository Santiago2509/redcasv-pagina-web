import type { SupabaseClient } from "@supabase/supabase-js";
import type { AlmacenImagenes } from "../contratos";

const BUCKET = "productos";

/** Fotos de productos en Supabase Storage (bucket público; solo el admin sube y borra). */
export function crearAlmacenSupabase(sb: SupabaseClient): AlmacenImagenes {
  return {
    async subir(archivo, nombre) {
      const ruta = `${crypto.randomUUID().slice(0, 8)}-${nombre}`;
      const { error } = await sb.storage.from(BUCKET).upload(ruta, archivo, {
        contentType: archivo.type || "image/webp",
        cacheControl: "31536000",
      });
      if (error) throw new Error(`No se pudo subir la foto: ${error.message}`);
      return sb.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
    },
    async eliminar(url) {
      const marca = `/object/public/${BUCKET}/`;
      const i = url.indexOf(marca);
      if (i < 0) return; // foto que no está en este bucket (p. ej. de referencia)
      await sb.storage.from(BUCKET).remove([decodeURIComponent(url.slice(i + marca.length))]);
    },
  };
}
