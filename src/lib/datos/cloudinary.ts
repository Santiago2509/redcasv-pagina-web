import type { AlmacenImagenes } from "./contratos";

/**
 * Subida directa del navegador a Cloudinary con un "upload preset" sin firma
 * (restringido a la carpeta redcasv/productos desde el panel de Cloudinary).
 */
export function crearAlmacenCloudinary(): AlmacenImagenes {
  const nube = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  return {
    async subir(archivo, nombre) {
      if (!nube || !preset) throw new Error("Faltan NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME / NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET");
      const form = new FormData();
      form.append("file", archivo);
      form.append("upload_preset", preset);
      form.append("folder", "redcasv/productos");
      form.append("public_id", nombre.replace(/\.[^.]+$/, ""));
      const r = await fetch(`https://api.cloudinary.com/v1_1/${nube}/image/upload`, { method: "POST", body: form });
      if (!r.ok) throw new Error(`Cloudinary respondió ${r.status}`);
      const json = (await r.json()) as { secure_url: string };
      return json.secure_url;
    },
    async eliminar() {
      // Borrar en Cloudinary requiere firma: se hará con una Route Handler del servidor (fase Supabase).
    },
  };
}
