"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { Catalogo } from "@/components/catalogo/Catalogo";
import { GrillaProductos } from "@/components/catalogo/TarjetaProducto";
import { Franja } from "@/components/layout/Franja";
import { useCategorias } from "@/hooks/datos";

export function PaginaCategoria({ slug: slugProp }: { slug?: string }) {
  const params = useParams<{ slug: string }>();
  const slug = slugProp ?? params.slug;
  const { categorias } = useCategorias();
  const categoria = categorias?.find((c) => c.slug === slug);
  const padre = categorias?.find((c) => c.id === categoria?.padreId);
  const hijas = categorias?.filter((c) => c.padreId === categoria?.id && c.activa) ?? [];

  if (categorias && !categoria) {
    return (
      <div className="contenedor py-24 text-center">
        <h1 className="text-3xl font-light">Esta categoría no existe.</h1>
        <Link href="/" className="mt-6 inline-block text-lima underline underline-offset-4">
          Volver al inicio
        </Link>
      </div>
    );
  }

  return (
    <div className="contenedor pt-8 pb-10 md:pt-12">
      <nav aria-label="Ruta" className="mb-6 text-sm text-niebla">
        <Link href="/" className="hover:text-hueso">Inicio</Link>
        {padre && (
          <>
            <span className="mx-2" aria-hidden="true">/</span>
            <Link href={`/categorias/${padre.slug}`} className="hover:text-hueso">{padre.nombre}</Link>
          </>
        )}
      </nav>

      {categoria && (
        <>
          <Franja titulo={<span className="block md:text-[2.25rem]">{categoria.nombre}</span>} detalle={categoria.descripcion} />
          {hijas.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {hijas.map((h) => (
                <Link
                  key={h.id}
                  href={`/categorias/${h.slug}`}
                  className="rounded-full border border-linea px-4 py-1.5 text-sm text-niebla transition-colors hover:border-lima hover:text-hueso"
                >
                  {h.nombre}
                </Link>
              ))}
            </div>
          )}
          <div className="mt-10">
            <Suspense fallback={<GrillaProductos />}>
              <Catalogo base={{ categoriaId: categoria.id }} />
            </Suspense>
          </div>
        </>
      )}
    </div>
  );
}
