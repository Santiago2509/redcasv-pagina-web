"use client";
/**
 * Punto único de acceso a datos. La UI hace:
 *   const { catalogo, carrito } = repos();
 * y no sabe si debajo hay IndexedDB o Supabase.
 */
import { createBrowserClient } from "@supabase/ssr";
import { FUENTE_DATOS } from "@/config/tienda";
import type { Repositorios } from "./contratos";
import { crearAlmacenCloudinary } from "./cloudinary";
import { dbNavegador } from "./local/db";
import { crearRepositoriosLocales } from "./local/repositorios";
import { crearRepositoriosSupabase } from "./supabase/repositorios";

let cache: Repositorios | null = null;

export function repos(): Repositorios {
  if (cache) return cache;
  const local = crearRepositoriosLocales(dbNavegador());

  if (FUENTE_DATOS === "supabase") {
    const sb = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
    // El carrito sigue siendo local en el dispositivo; las imágenes van a Cloudinary.
    cache = crearRepositoriosSupabase(sb, { carrito: local.carrito, imagenes: crearAlmacenCloudinary(), dolar: local.dolar });
  } else {
    cache = local;
  }
  return cache;
}

export * from "./contratos";
