import { MODELOS_IPHONE } from "@/data/catalogo-iphone";
import { PaginaProducto } from "./PaginaProducto";

/**
 * Se generan de antemano las fichas del catálogo semilla (necesario en GitHub Pages).
 * Los productos creados desde el panel se abren igual: en Netlify/Vercel se generan
 * al vuelo y en GitHub Pages los muestra src/app/not-found.tsx.
 */
export function generateStaticParams() {
  return MODELOS_IPHONE.map((m) => ({ slug: m.slug }));
}

export default function Pagina() {
  return <PaginaProducto />;
}
