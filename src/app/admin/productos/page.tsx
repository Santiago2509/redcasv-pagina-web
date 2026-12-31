"use client";
/* eslint-disable @next/next/no-img-element -- en modo local las fotos son data URLs */
import Link from "next/link";
import { useState } from "react";
import { AvisoTasa } from "@/components/admin/AvisoTasa";
import { VisualProducto } from "@/components/catalogo/VisualProducto";
import { BotonEnlace } from "@/components/ui/Boton";
import { useProductos, useTasa } from "@/hooks/datos";
import { ErrorDominio, repos } from "@/lib/datos";
import { formatoCapacidad, formatoCOP, precioDesde, slugify } from "@/lib/dominio/catalogo";
import { formatoUSD, leerUSD, usdACOP } from "@/lib/dominio/moneda";
import { optimizarImagen } from "@/lib/navegador/imagenes";
import type { ImagenProducto, ProductoConVariantes, Variante } from "@/types/dominio";

export default function AdminProductos() {
  const [q, setQ] = useState("");
  const { productos } = useProductos({ incluirInactivos: true, texto: q || undefined, orden: "nuevos" });
  const [abierto, setAbierto] = useState<string | null>(null);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extralight tracking-tight">Productos y precios</h1>
          <p className="mt-1 text-sm text-niebla">Pon los precios en dólares: el cliente los ve en pesos con el dólar del día. El precio en dólares ya debe incluir el envío y tu ganancia.</p>
          <AvisoTasa className="mt-2" />
        </div>
        <BotonEnlace href="/admin/productos/nuevo">Nuevo producto</BotonEnlace>
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar producto"
        aria-label="Buscar producto"
        className="mt-6 w-full max-w-sm rounded-full border border-linea bg-superficie px-5 py-2.5 focus:border-turquesa focus:outline-none"
      />

      <ul className="mt-6 divide-y divide-linea border-y border-linea">
        {productos?.map((p) => {
          const provisionales = p.variantes.filter((v) => v.precioProvisional).length;
          const bodega = p.variantes.reduce((s, v) => s + v.stock, 0);
          const desde = precioDesde(p);
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setAbierto(abierto === p.id ? null : p.id)}
                aria-expanded={abierto === p.id}
                className="flex w-full items-center gap-4 py-4 text-left"
              >
                <VisualProducto producto={p} tamano="mini" className="size-14 shrink-0 rounded-lg" />
                <span className="min-w-0 flex-1">
                  <span className={`block ${p.activo ? "" : "text-niebla line-through"}`}>{p.nombre}</span>
                  <span className="text-sm text-niebla">
                    {p.variantes.length} variantes · {bodega} en bodega {desde != null && `· desde ${formatoCOP(desde)}`}
                  </span>
                </span>
                {provisionales > 0 && (
                  <span className="hidden rounded-full border border-alerta/50 px-2.5 py-0.5 text-xs text-alerta sm:inline">
                    {provisionales} precios provisionales
                  </span>
                )}
                <span className="text-niebla" aria-hidden="true">{abierto === p.id ? "−" : "+"}</span>
              </button>
              {abierto === p.id && <EditorVariantes producto={p} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function EditorVariantes({ producto }: { producto: ProductoConVariantes }) {
  const r = repos().catalogo;
  const caps = [...new Set(producto.variantes.map((v) => v.capacidadGB))];
  const [precioCap, setPrecioCap] = useState<Record<string, string>>({});
  const [guardado, setGuardado] = useState("");

  const guardarProducto = async (cambios: Partial<ProductoConVariantes>) => {
    const { variantes, id, ...resto } = producto;
    await r.guardarProducto({ ...resto, ...cambios, id }, variantes);
  };
  const aplicarPrecioCapacidad = async (gb: number | null) => {
    const usd = leerUSD(precioCap[String(gb)] ?? "");
    if (!(usd > 0)) return;
    for (const v of producto.variantes.filter((x) => x.capacidadGB === gb)) await r.actualizarVariante(v.id, { precioUSD: usd });
    setPrecioCap((p) => ({ ...p, [String(gb)]: "" }));
    setGuardado(`${formatoCapacidad(gb) || "Precio"}: ${formatoUSD(usd)} en todos los colores.`);
  };

  return (
    <div className="mb-6 rounded-2xl border border-linea bg-superficie p-4 md:p-6">
      <div className="flex flex-wrap gap-4 text-sm">
        <Interruptor etiqueta="Visible en la tienda" valor={producto.activo} cambiar={(v) => guardarProducto({ activo: v })} />
        <Interruptor etiqueta="Destacado" valor={producto.destacado} cambiar={(v) => guardarProducto({ destacado: v })} />
        <Link href={`/productos/${producto.slug}`} className="ml-auto text-niebla underline underline-offset-4 hover:text-lima">Ver en la tienda</Link>
      </div>

      <EditorDatos producto={producto} guardarProducto={guardarProducto} />
      <EditorFotos producto={producto} guardarProducto={guardarProducto} />

      <h3 className="mt-6 text-sm text-niebla">Mismo precio en dólares para todos los colores</h3>
      <div className="mt-2 flex flex-wrap gap-3">
        {caps.map((gb) => (
          <form key={String(gb)} className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); aplicarPrecioCapacidad(gb); }}>
            <label className="w-14 text-sm">{formatoCapacidad(gb) || "Precio"}</label>
            <input
              inputMode="decimal"
              placeholder="US$"
              aria-label={`Precio en dólares ${formatoCapacidad(gb) || ""} para todos los colores`}
              value={precioCap[String(gb)] ?? ""}
              onChange={(e) => setPrecioCap((s) => ({ ...s, [String(gb)]: e.target.value }))}
              className="w-32 rounded-lg border border-linea bg-negro px-3 py-1.5 text-sm"
            />
            <button className="text-sm text-lima hover:underline">Aplicar</button>
          </form>
        ))}
      </div>
      {guardado && <p className="mt-2 text-sm text-lima" aria-live="polite">{guardado}</p>}

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[34rem] text-sm">
          <thead className="text-left text-niebla">
            <tr>
              <th className="py-2 font-normal">Color</th>
              <th className="py-2 font-normal">Capacidad</th>
              <th className="py-2 font-normal">Precio US$</th>
              <th className="py-2 font-normal">El cliente ve</th>
              <th className="py-2 font-normal">En bodega</th>
              <th className="py-2 font-normal">Activa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linea">
            {producto.variantes.map((v) => <FilaVariante key={`${v.id}-${v.precioUSD}-${v.precioCOP}-${v.stock}`} v={v} hex={producto.colores.find((c) => c.nombre === v.color)?.hex} />)}
          </tbody>
        </table>
      </div>

      <BotonEliminar producto={producto} />
    </div>
  );
}

type Guardar = (cambios: Partial<ProductoConVariantes>) => Promise<void>;

function EditorDatos({ producto, guardarProducto }: { producto: ProductoConVariantes; guardarProducto: Guardar }) {
  const [nombre, setNombre] = useState(producto.nombre);
  const [descripcion, setDescripcion] = useState(producto.descripcion ?? "");
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const cambio = nombre.trim() !== producto.nombre || descripcion !== (producto.descripcion ?? "");

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return setAviso({ ok: false, texto: "El nombre no puede quedar vacío." });
    try {
      // El enlace del producto se mantiene aunque cambie el nombre, para no romper links ya compartidos.
      await guardarProducto({ nombre: nombre.trim(), descripcion });
      setAviso({ ok: true, texto: "Datos guardados." });
    } catch (err) {
      setAviso({ ok: false, texto: err instanceof ErrorDominio ? err.message : "No se pudo guardar." });
    }
  };

  const campo = "mt-1.5 w-full rounded-lg border border-linea bg-negro px-3 py-2 text-sm focus:border-turquesa focus:outline-none";
  return (
    <form onSubmit={guardar} className="mt-6 grid gap-3">
      <label className="text-sm text-niebla">Nombre
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} className={campo} />
      </label>
      <label className="text-sm text-niebla">Descripción
        <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} rows={3} className={campo} />
      </label>
      <div className="flex items-center gap-4">
        <button disabled={!cambio} className="text-sm text-lima hover:underline disabled:text-niebla disabled:no-underline">Guardar datos</button>
        {aviso && <p className={`text-sm ${aviso.ok ? "text-lima" : "text-error"}`} aria-live="polite">{aviso.texto}</p>}
      </div>
    </form>
  );
}

function EditorFotos({ producto, guardarProducto }: { producto: ProductoConVariantes; guardarProducto: Guardar }) {
  const fotos = [...producto.imagenes].sort((a, b) => a.orden - b.orden);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");

  const guardarFotos = (lista: ImagenProducto[]) => guardarProducto({ imagenes: lista.map((f, i) => ({ ...f, orden: i })) });

  const subir = async (archivos: FileList | null) => {
    if (!archivos?.length) return;
    setError("");
    setSubiendo(true);
    try {
      const nuevas: ImagenProducto[] = [];
      for (const archivo of Array.from(archivos)) {
        const blob = await optimizarImagen(archivo);
        const id = crypto.randomUUID();
        const url = await repos().imagenes.subir(blob, `${slugify(producto.nombre)}-${id.slice(0, 8)}.webp`);
        nuevas.push({ id, url, alt: producto.nombre, orden: 0 });
      }
      await guardarFotos([...fotos, ...nuevas]);
    } catch {
      setError("No se pudo subir la foto. Prueba con un archivo JPG, PNG o WebP.");
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <div className="mt-6">
      <h3 className="text-sm text-niebla">Fotos</h3>
      <ul className="mt-2 flex flex-wrap gap-3">
        {fotos.map((f, i) => (
          <li key={f.id} className="relative">
            <img src={f.url} alt={f.alt || producto.nombre} className="size-24 rounded-xl border border-linea object-cover" />
            {i === 0 ? (
              <span className="absolute bottom-1 left-1 rounded bg-negro/80 px-1.5 text-[0.65rem]">Portada</span>
            ) : (
              <button type="button" onClick={() => guardarFotos([f, ...fotos.filter((x) => x.id !== f.id)])} className="absolute bottom-1 left-1 rounded bg-negro/80 px-1.5 text-[0.65rem] hover:text-lima">
                Hacer portada
              </button>
            )}
            <button type="button" aria-label="Quitar foto" onClick={() => guardarFotos(fotos.filter((x) => x.id !== f.id))} className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-superficie-2 text-xs hover:text-error">×</button>
          </li>
        ))}
        <li>
          <label className="grid size-24 cursor-pointer place-items-center rounded-xl border border-dashed border-linea px-2 text-center text-xs text-niebla hover:border-turquesa">
            {subiendo ? "Subiendo…" : "Agregar fotos"}
            <input type="file" accept="image/*" multiple disabled={subiendo} className="sr-only" onChange={(e) => { subir(e.target.files); e.target.value = ""; }} />
          </label>
        </li>
      </ul>
      {error && <p className="mt-2 text-sm text-error" role="alert">{error}</p>}
    </div>
  );
}

function BotonEliminar({ producto }: { producto: ProductoConVariantes }) {
  const eliminar = async () => {
    if (!window.confirm(`¿Eliminar "${producto.nombre}"? Esta acción no se puede deshacer. Si solo quieres ocultarlo, desmarca "Visible en la tienda".`)) return;
    await repos().catalogo.eliminarProducto(producto.id);
  };
  return (
    <div className="mt-8 border-t border-linea pt-4">
      <button type="button" onClick={eliminar} className="text-sm text-niebla hover:text-error">Eliminar producto</button>
    </div>
  );
}

function FilaVariante({ v, hex }: { v: Variante; hex?: string }) {
  const r = repos().catalogo;
  const { tasa } = useTasa();
  const [precio, setPrecio] = useState(v.precioUSD != null ? String(v.precioUSD) : "");
  const usdEscrito = leerUSD(precio);
  // Vista previa mientras escribe; si no, el precio en pesos ya calculado
  const vistaCOP = usdEscrito > 0 && tasa ? usdACOP(usdEscrito, tasa) : v.precioCOP;
  const guardarPrecio = () => {
    if (usdEscrito > 0 && usdEscrito !== v.precioUSD) r.actualizarVariante(v.id, { precioUSD: usdEscrito });
  };
  return (
    <tr>
      <td className="py-2">
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full ring-1 ring-hueso/20" style={{ background: hex }} />
          {v.color}
        </span>
      </td>
      <td className="py-2">{formatoCapacidad(v.capacidadGB) || "—"}</td>
      <td className="py-2">
        <input
          aria-label={`Precio en dólares ${v.color} ${formatoCapacidad(v.capacidadGB)}`}
          inputMode="decimal"
          placeholder={v.precioUSD == null ? "Fijo en pesos" : "US$"}
          value={precio}
          onChange={(e) => setPrecio(e.target.value)}
          onBlur={guardarPrecio}
          onKeyDown={(e) => e.key === "Enter" && guardarPrecio()}
          className={`w-28 rounded-lg border bg-negro px-2 py-1 ${v.precioProvisional ? "border-alerta/60" : "border-linea"}`}
        />
        {v.precioProvisional && <span className="ml-2 text-xs text-alerta">provisional</span>}
      </td>
      <td className="py-2 whitespace-nowrap text-niebla" aria-label={`Precio en pesos ${v.color} ${formatoCapacidad(v.capacidadGB)}`}>{formatoCOP(vistaCOP)}</td>
      <td className="py-2">
        <input
          aria-label={`Unidades en bodega ${v.color} ${formatoCapacidad(v.capacidadGB)}`}
          type="number"
          min={0}
          defaultValue={v.stock}
          onBlur={(e) => r.actualizarVariante(v.id, { stock: Math.max(0, Number(e.target.value) || 0) })}
          className="w-20 rounded-lg border border-linea bg-negro px-2 py-1"
        />
      </td>
      <td className="py-2">
        <input
          type="checkbox"
          aria-label="Variante activa"
          checked={v.activa}
          onChange={(e) => r.actualizarVariante(v.id, { activa: e.target.checked })}
          className="size-4 accent-[#7cc242]"
        />
      </td>
    </tr>
  );
}

function Interruptor({ etiqueta, valor, cambiar }: { etiqueta: string; valor: boolean; cambiar: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input type="checkbox" checked={valor} onChange={(e) => cambiar(e.target.checked)} className="size-4 accent-[#7cc242]" />
      {etiqueta}
    </label>
  );
}
