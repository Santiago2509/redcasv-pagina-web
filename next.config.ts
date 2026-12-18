import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents queda apagado mientras la tienda lee de IndexedDB (todo ocurre en el navegador).
  // Al pasar a Supabase con Server Components se puede reactivar.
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
