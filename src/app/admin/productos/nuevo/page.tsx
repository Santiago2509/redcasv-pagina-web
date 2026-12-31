"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * Crear producto: datos generales → colores → capacidades → precio por capacidad → fotos.
 * Genera la matriz color × capacidad (docs/flujos.md §7).
 */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Boton } from "@/components/ui/Boton";
import { AvisoTasa } from "@/components/admin/AvisoTasa";
import { useCategorias, useTasa } from "@/hooks/datos";
import { ErrorDominio, repos } from "@/lib/datos";
import { formatoCapacidad, slugify } from "@/lib/dominio/catalogo";
import { leerUSD, usdACOP } from "@/lib/dominio/moneda";
import { optimizarImagen } from "@/lib/navegador/imagenes";
import { formatoCOP } from "@/lib/dominio/catalogo";
import type { ColorOpcion, ImagenProducto, TipoProducto } from "@/types/dominio";

const CAPACIDADES = [64, 128, 256, 512, 1024, 2048];

export default function NuevoProducto() {
  const router = useRouter();
  const { categorias } = useCategorias();
  const { tasa } = useTasa();
  const [nombre, setNombre] = useState("");
  const [categoriaId, setCategoriaId] = useState("");
  const [tipo, setTipo] = useState<TipoProducto>("accesorio");
  const [generacion, setGeneracion] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [colores, setColores] = useState<ColorOpcion[]>([{ nombre: "", hex: "#2b2b2d" }]);
  const [caps, setCaps] = useState<number[]>([]);
  const [precios, setPrecios] = useState<Record<string, string>>({});
  const [imagenes, setImagenes] = useState<ImagenProducto[]>([]);
  const [specs, setSpecs] = useState<{ k: string; v: string }[]>([{ k: "", v: "" }]);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const claves = caps.length ? caps.map(String) : ["unico"];

  const subirFotos = async (files: FileList | null) => {
    if (!files) return;
    for (const f of Array.from(files)) {
      const blob = await optimizarImagen(f);
      const url = await repos().imagenes.subir(blob, `${slugify(nombre || "producto")}-${Date.now()}.webp`);
      setImagenes((imgs) => [...imgs, { id: crypto.randomUUID(), url, alt: nombre, orden: imgs.length }]);
    }
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const coloresOk = colores.filter((c) => c.nombre.trim());
    if (!nombre.trim() || !categoriaId) return setError("Escribe el nombre y elige la categoría.");
    if (!coloresOk.length) return setError("Agrega al menos un color.");
    const faltan = claves.filter((k) => !(leerUSD(precios[k] ?? "") > 0));
    if (faltan.length) return setError("Pon el precio en dólares de cada capacidad.");
    if (!tasa) return setError("Espera un momento: estamos cargando el dólar del día.");

    setGuardando(true);
    try {
      const variantes = coloresOk.flatMap((c) =>
        claves.map((k) => ({
          sku: "",
          color: c.nombre.trim(),
          capacidadGB: k === "unico" ? null : Number(k),
          precioUSD: leerUSD(precios[k]),
          precioCOP: usdACOP(leerUSD(precios[k]), tasa),
          stock: 0,
          activa: true,
        })),
      );
      const p = await repos().catalogo.guardarProducto(
        {
          slug: slugify(nombre),
          nombre: nombre.trim(),
          categoriaId,
          tipo,
          generacion: generacion ? Number(generacion) : undefined,
          descripcion,
          especificaciones: Object.fromEntries(specs.filter((s) => s.k && s.v).map((s) => [s.k, s.v])),
          colores: coloresOk,
          imagenes,
          destacado: false,
          nuevo: true,
          activo: true,
        },
        variantes,
      );
      router.push(`/productos/${p.slug}`);
    } catch (err) {
      setError(err instanceof ErrorDominio ? err.message : "No se pudo guardar.");
      setGuardando(false);
    }
  };

  const input = "mt-1.5 w-full rounded-xl border border-linea bg-superficie px-4 py-2.5 focus:border-turquesa focus:outline-none";

  return (
    <form onSubmit={guardar} className="max-w-3xl">
      <h1 className="text-3xl font-extralight tracking-tight">Nuevo producto</h1>

      <section className="mt-8 grid gap-5 sm:grid-cols-2">
        <label className="text-sm text-niebla sm:col-span-2">Nombre
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} className={input} placeholder="Ej. Insta360 X5" />
        </label>
        <label className="text-sm text-niebla">Categoría
          <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} className={input}>
            <option value="">Selecciona</option>
            {categorias?.map((c) => (
              <option key={c.id} value={c.id}>{c.padreId ? `— ${c.nombre}` : c.nombre}</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-niebla">Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoProducto)} className={input}>
            <option value="accesorio">Accesorio u otro equipo</option>
            <option value="iphone">iPhone</option>
            <option value="mac">Mac</option>
            <option value="ipad">iPad</option>
          </select>
        </label>
        {tipo === "iphone" && (
          <label className="text-sm text-niebla">Generación
            <input value={generacion} onChange={(e) => setGeneracion(e.target.value)} inputMode="numeric" className={input} placeholder="18" />
          </label>
        )}
        <label className="text-sm text-niebla sm:col-span-2">Descripción
          <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} rows={3} className={input} />
        </label>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-normal">Colores</h2>
        <div className="mt-3 space-y-2">
          {colores.map((c, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="color" value={c.hex} aria-label="Tono" onChange={(e) => setColores((cs) => cs.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))} className="size-10 rounded-lg border border-linea bg-transparent" />
              <input value={c.nombre} placeholder="Nombre del color" aria-label="Nombre del color" onChange={(e) => setColores((cs) => cs.map((x, j) => (j === i ? { ...x, nombre: e.target.value } : x)))} className="flex-1 rounded-xl border border-linea bg-superficie px-4 py-2.5" />
              {colores.length > 1 && <button type="button" onClick={() => setColores((cs) => cs.filter((_, j) => j !== i))} className="px-2 text-niebla hover:text-error">Quitar</button>}
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setColores((cs) => [...cs, { nombre: "", hex: "#ffffff" }])} className="mt-3 text-sm text-lima hover:underline">Agregar color</button>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-normal">Capacidad y precio</h2>
        <p className="text-sm text-niebla">Déjalo sin capacidad si es un accesorio. Pon el precio en dólares: ya debe incluir el envío y tu ganancia. El cliente lo ve en pesos con el dólar del día.</p>
        <AvisoTasa className="mt-1" />
        <div className="mt-3 flex flex-wrap gap-2">
          {CAPACIDADES.map((gb) => (
            <button key={gb} type="button" aria-pressed={caps.includes(gb)} onClick={() => setCaps((c) => (c.includes(gb) ? c.filter((x) => x !== gb) : [...c, gb].sort((a, b) => a - b)))}
              className={`rounded-full border px-4 py-1.5 text-sm ${caps.includes(gb) ? "border-lima text-lima" : "border-linea text-niebla"}`}>
              {formatoCapacidad(gb)}
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {claves.map((k) => (
            <label key={k} className="text-sm text-niebla">{k === "unico" ? "Precio US$" : `${formatoCapacidad(Number(k))} · precio US$`}
              <input inputMode="decimal" placeholder="US$" value={precios[k] ?? ""} onChange={(e) => setPrecios((p) => ({ ...p, [k]: e.target.value }))} className={input} />
              {tasa && leerUSD(precios[k] ?? "") > 0 && (
                <span className="mt-1 block text-xs">El cliente ve {formatoCOP(usdACOP(leerUSD(precios[k]), tasa))}</span>
              )}
            </label>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-normal">Especificaciones</h2>
        {specs.map((s, i) => (
          <div key={i} className="mt-2 flex gap-2">
            <input placeholder="Ej. Pantalla" aria-label="Característica" value={s.k} onChange={(e) => setSpecs((ss) => ss.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))} className="w-40 rounded-xl border border-linea bg-superficie px-3 py-2" />
            <input placeholder="Valor" aria-label="Valor" value={s.v} onChange={(e) => setSpecs((ss) => ss.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))} className="flex-1 rounded-xl border border-linea bg-superficie px-3 py-2" />
          </div>
        ))}
        <button type="button" onClick={() => setSpecs((s) => [...s, { k: "", v: "" }])} className="mt-3 text-sm text-lima hover:underline">Agregar característica</button>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-normal">Fotos</h2>
        <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-linea px-6 py-10 text-center text-sm text-niebla hover:border-turquesa">
          Elige o arrastra las fotos aquí
          <span className="mt-1 text-xs">Se reducen a 1600 px y se guardan en WebP</span>
          <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => subirFotos(e.target.files)} />
        </label>
        {imagenes.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-3">
            {imagenes.map((img, i) => (
              <li key={img.id} className="relative">
                <img src={img.url} alt="" className="size-24 rounded-xl border border-linea object-cover" />
                {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-negro/80 px-1.5 text-[0.65rem]">Portada</span>}
                <button type="button" aria-label="Quitar foto" onClick={() => setImagenes((im) => im.filter((x) => x.id !== img.id).map((x, j) => ({ ...x, orden: j })))} className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-superficie-2 text-xs">×</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {error && <p className="mt-8 text-sm text-error" role="alert">{error}</p>}
      <Boton type="submit" disabled={guardando} className="mt-8">{guardando ? "Guardando…" : "Guardar producto"}</Boton>
    </form>
  );
}
