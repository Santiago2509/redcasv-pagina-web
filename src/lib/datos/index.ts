"use client";
/**
 * Punto único de acceso a datos. La UI hace:
 *   const { catalogo, carrito } = repos();
 * y no sabe si debajo hay IndexedDB o Supabase.
 */
import { createBrowserClient } from "@supabase/ssr";
import { FUENTE_DATOS, SUPABASE } from "@/config/tienda";
import type { Repositorios } from "./contratos";
import { dbNavegador } from "./local/db";
import { crearRepositoriosLocales } from "./local/repositorios";
import { crearAlmacenSupabase } from "./supabase/almacen";
import { crearRepositoriosSupabase } from "./supabase/repositorios";

let cache: Repositorios | null = null;

export function repos(): Repositorios {
  if (cache) return cache;
  const db = dbNavegador();
  const local = crearRepositoriosLocales(db);

  if (FUENTE_DATOS === "supabase") {
    const sb = createBrowserClient(SUPABASE.url, SUPABASE.clavePublica);
    cache = crearRepositoriosSupabase(sb, {
      // El carrito sigue en el dispositivo; las fotos van a Supabase Storage.
      carrito: local.carrito,
      imagenes: crearAlmacenSupabase(sb),
      // Las pantallas usan useLiveQuery (Dexie). Leer esta marca local las suscribe;
      // cambiarla después de guardar en Supabase las hace volver a consultar.
      senal: {
        leer: () => db.meta.get("cambiosRemotos"),
        avisar: async () => {
          await db.meta.put({ clave: "cambiosRemotos", valor: Date.now() });
        },
      },
      // Copia del pedido en el dispositivo de quien compra (la base no se lo deja leer completo).
      copiaPedidos: {
        guardar: async (p) => {
          await db.pedidos.put(p);
        },
        leer: async (codigo) => (await db.pedidos.where("codigo").equals(codigo).first()) ?? null,
      },
    });
  } else {
    cache = local;
  }
  return cache;
}

export * from "./contratos";
