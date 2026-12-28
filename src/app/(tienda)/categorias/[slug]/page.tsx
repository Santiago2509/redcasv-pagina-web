import { CATEGORIAS_SEMILLA } from "@/data/semilla";
import { PaginaCategoria } from "./PaginaCategoria";

export function generateStaticParams() {
  return CATEGORIAS_SEMILLA.map((c) => ({ slug: c.slug }));
}

export default function Pagina() {
  return <PaginaCategoria />;
}
