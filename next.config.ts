import type { NextConfig } from "next";

/**
 * GITHUB_PAGES=true → sitio estático en /redcasv-pagina-web (GitHub Pages, ver
 * .github/workflows/pages.yml). Sin esa variable → Netlify/Vercel con servidor.
 */
const githubPages = process.env.GITHUB_PAGES === "true";
const basePath = githubPages ? "/redcasv-pagina-web" : "";

const nextConfig: NextConfig = {
  // cacheComponents queda apagado mientras la tienda lee de IndexedDB (todo ocurre en el navegador).
  // Al pasar a Supabase con Server Components se puede reactivar.
  ...(githubPages && { output: "export", trailingSlash: true, images: { unoptimized: true } }),
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // route.dinamica.ts = rutas que necesitan servidor (/api/tasa). En GitHub Pages se omiten.
  pageExtensions: githubPages ? ["tsx", "ts"] : ["tsx", "ts", "dinamica.ts"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
