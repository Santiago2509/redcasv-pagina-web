/**
 * Prefijo de la página cuando se publica en una subcarpeta (GitHub Pages:
 * /redcasv-pagina-web). Vacío en Netlify/Vercel. next/link y el router lo agregan
 * solos; hace falta solo para archivos de public/ y fetch.
 */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const conBase = (ruta: string) => `${BASE}${ruta}`;
