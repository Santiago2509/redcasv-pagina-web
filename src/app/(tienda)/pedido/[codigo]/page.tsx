import { PaginaPedido } from "./PaginaPedido";

/**
 * Los códigos de pedido solo existen en el navegador, así que no se pueden generar
 * de antemano. Se genera una página de muestra ("_") porque la exportación estática
 * lo exige; los pedidos reales se muestran desde src/app/not-found.tsx en GitHub Pages.
 */
export function generateStaticParams() {
  return [{ codigo: "_" }];
}

export default function Pagina() {
  return <PaginaPedido />;
}
