/** Regenera docs/catalogo.md a partir del catálogo semilla.  npx tsx scripts/generar-doc-catalogo.ts */
import fs from "node:fs";
import { MODELOS_IPHONE } from "../src/data/catalogo-iphone";
import { construirSemilla, precioProvisionalCOP } from "../src/data/semilla";
import { TIENDA } from "../src/config/tienda";

const cap = (gb: number) => (gb >= 1024 ? `${gb / 1024} TB` : `${gb} GB`);
const cop = (n: number) => "$" + n.toLocaleString("es-CO");
const { variantes } = construirSemilla();

let md = `# Catálogo base — iPhone 15 a iPhone 18\n\n`;
md += `> Generado con \`npx tsx scripts/generar-doc-catalogo.ts\` desde \`src/data/catalogo-iphone.ts\`. **${MODELOS_IPHONE.length} modelos · ${variantes.length} variantes** (color × capacidad).\n>\n`;
md += `> **Precio provisional COP** = precio Apple EE. UU. × TRM de referencia (${TIENDA.trmReferencia.toLocaleString("es-CO")}), redondeado hacia arriba a la decena de mil. **No es el precio de venta**: Redcasv lo ajusta por variante desde el panel (incluyendo el envío nacional).\n>\n`;
md += `> El iPhone 18 base y el 18e todavía no han salido (se esperan en 2027); hoy la generación 18 la forman 18 Pro, 18 Pro Max y el plegable iPhone Duo.\n\n`;

for (const g of [18, 17, 16, 15]) {
  md += `## iPhone ${g}\n\n| Modelo | Colores | Capacidad → USD → COP provisional |\n|---|---|---|\n`;
  for (const m of MODELOS_IPHONE.filter((x) => x.generacion === g)) {
    const precios = Object.entries(m.usd).map(([gb, usd]) => `${cap(+gb)}: US$${usd} → ${cop(precioProvisionalCOP(usd))}`).join("<br>");
    md += `| **${m.nombre}** | ${m.colores.map((c) => c.nombre).join(", ")} | ${precios} |\n`;
  }
  md += `\n`;
}
md += `## Categorías vacías, listas para cargar desde el panel\n\nAccesorios (Fundas, Cargadores y cables, MagSafe, Audio, Protectores de pantalla) y Cámaras (Insta360).\n`;
fs.writeFileSync("docs/catalogo.md", md);
console.log("docs/catalogo.md ✓");
