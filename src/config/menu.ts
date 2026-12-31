/**
 * Menú superior de la tienda (estilo "mega menú"): cada sección abre un panel con
 * una columna de enlaces grandes y columnas de enlaces rápidos.
 * Los enlaces de categoría apuntan a /categorias/<slug> (ver CATEGORIAS_SEMILLA y CATEGORIAS_MENU).
 */
import { TIENDA } from "./tienda";

export interface EnlaceMenu {
  texto: string;
  href: string;
  externo?: boolean;
}
export interface GrupoMenu {
  titulo: string;
  enlaces: EnlaceMenu[];
  /** Columna principal, con letra grande. */
  grande?: boolean;
}
export interface SeccionMenu {
  id: string;
  texto: string;
  href: string;
  grupos: GrupoMenu[];
}

const cat = (slug: string) => `/categorias/${slug}`;
const WHATSAPP: EnlaceMenu = { texto: "Cotizar por WhatsApp", href: `https://wa.me/${TIENDA.whatsapp}`, externo: true };
const COMO_COMPRAR: EnlaceMenu = { texto: "Cómo comprar (50% y 50%)", href: "/#como-comprar" };
const SEGUIR_PEDIDO: EnlaceMenu = { texto: "Seguir mi pedido", href: "/pedido" };
const GARANTIA: EnlaceMenu = { texto: "Garantía", href: "/informacion/garantia" };

const MAS: GrupoMenu = { titulo: "Más de Redcasv", enlaces: [SEGUIR_PEDIDO, GARANTIA, { texto: "Términos y condiciones", href: "/informacion/terminos" }] };

export const MENU: SeccionMenu[] = [
  {
    id: "tienda",
    texto: "Tienda",
    href: "/",
    grupos: [
      {
        titulo: "Comprar",
        grande: true,
        enlaces: [
          { texto: "Lo más nuevo", href: cat("iphone-18") },
          { texto: "Mac", href: cat("mac") },
          { texto: "iPad", href: cat("ipad") },
          { texto: "iPhone", href: cat("iphone") },
          { texto: "Apple Watch", href: cat("apple-watch") },
          { texto: "AirPods", href: cat("airpods") },
          { texto: "Hogar", href: cat("hogar") },
          { texto: "Accesorios", href: cat("accesorios") },
        ],
      },
      { titulo: "Enlaces rápidos", enlaces: [SEGUIR_PEDIDO, { texto: "Mi carrito", href: "/carrito" }, COMO_COMPRAR, WHATSAPP] },
      { titulo: "Tiendas especiales", enlaces: [{ texto: "Cámaras Insta360", href: cat("insta360") }, GARANTIA] },
    ],
  },
  {
    id: "mac",
    texto: "Mac",
    href: cat("mac"),
    grupos: [
      {
        titulo: "Explora Mac",
        grande: true,
        enlaces: [
          { texto: "Ver todos los Mac", href: cat("mac") },
          { texto: "MacBook Air", href: cat("macbook-air") },
          { texto: "MacBook Pro", href: cat("macbook-pro") },
          { texto: "iMac", href: cat("imac") },
          { texto: "Mac mini", href: cat("mac-mini") },
          { texto: "Mac Studio", href: cat("mac-studio") },
          { texto: "Pantallas", href: cat("pantallas") },
        ],
      },
      { titulo: "Conoce lo nuevo", enlaces: [{ texto: "MacBook Pro ProLED XDR", href: "/presentacion/macbook-pro-proled-xdr" }] },
      { titulo: "Comprar Mac", enlaces: [{ texto: "Cargadores y cables", href: cat("cargadores-y-cables") }, { texto: "Accesorios", href: cat("accesorios") }, COMO_COMPRAR, WHATSAPP] },
      MAS,
    ],
  },
  {
    id: "ipad",
    texto: "iPad",
    href: cat("ipad"),
    grupos: [
      {
        titulo: "Explora iPad",
        grande: true,
        enlaces: [
          { texto: "Ver todos los iPad", href: cat("ipad") },
          { texto: "iPad Pro", href: cat("ipad-pro") },
          { texto: "iPad Air", href: cat("ipad-air") },
          { texto: "iPad", href: cat("ipad-estandar") },
          { texto: "iPad mini", href: cat("ipad-mini") },
          { texto: "Apple Pencil", href: cat("apple-pencil") },
          { texto: "Teclados", href: cat("teclados-ipad") },
        ],
      },
      { titulo: "Conoce lo nuevo", enlaces: [{ texto: "iPad mini", href: "/presentacion/ipad-mini" }] },
      { titulo: "Comprar iPad", enlaces: [{ texto: "Fundas", href: cat("fundas") }, { texto: "Cargadores y cables", href: cat("cargadores-y-cables") }, COMO_COMPRAR, WHATSAPP] },
      MAS,
    ],
  },
  {
    id: "iphone",
    texto: "iPhone",
    href: cat("iphone"),
    grupos: [
      {
        titulo: "Explora iPhone",
        grande: true,
        enlaces: [
          { texto: "Ver todos los iPhone", href: cat("iphone") },
          { texto: "iPhone 18", href: cat("iphone-18") },
          { texto: "iPhone 17", href: cat("iphone-17") },
          { texto: "iPhone 16", href: cat("iphone-16") },
        ],
      },
      {
        titulo: "Conoce lo nuevo",
        enlaces: [
          { texto: "iPhone 18 Pro Max", href: "/presentacion/iphone-18-pro-max" },
          { texto: "iPhone Duo", href: "/presentacion/iphone-duo" },
        ],
      },
      {
        titulo: "Comprar iPhone",
        enlaces: [
          { texto: "Fundas", href: cat("fundas") },
          { texto: "MagSafe", href: cat("magsafe") },
          { texto: "Cargadores y cables", href: cat("cargadores-y-cables") },
          { texto: "Protectores de pantalla", href: cat("protectores") },
        ],
      },
      { titulo: "Más de Redcasv", enlaces: [COMO_COMPRAR, SEGUIR_PEDIDO, GARANTIA, WHATSAPP] },
    ],
  },
  {
    id: "watch",
    texto: "Watch",
    href: cat("apple-watch"),
    grupos: [
      {
        titulo: "Explora Apple Watch",
        grande: true,
        enlaces: [
          { texto: "Ver todos los Apple Watch", href: cat("apple-watch") },
          { texto: "Apple Watch Series", href: cat("apple-watch-series") },
          { texto: "Apple Watch Ultra", href: cat("apple-watch-ultra") },
          { texto: "Apple Watch SE", href: cat("apple-watch-se") },
          { texto: "Correas", href: cat("correas") },
        ],
      },
      { titulo: "Comprar Apple Watch", enlaces: [{ texto: "Cargadores y cables", href: cat("cargadores-y-cables") }, COMO_COMPRAR, WHATSAPP] },
      MAS,
    ],
  },
  {
    id: "airpods",
    texto: "AirPods",
    href: cat("airpods"),
    grupos: [
      {
        titulo: "Explora AirPods",
        grande: true,
        enlaces: [
          { texto: "Ver todos los AirPods", href: cat("airpods") },
          { texto: "AirPods", href: cat("airpods-estandar") },
          { texto: "AirPods Pro", href: cat("airpods-pro") },
          { texto: "AirPods Max", href: cat("airpods-max") },
        ],
      },
      { titulo: "Comprar AirPods", enlaces: [{ texto: "Audio", href: cat("audio") }, { texto: "Cargadores y cables", href: cat("cargadores-y-cables") }, COMO_COMPRAR, WHATSAPP] },
      MAS,
    ],
  },
  {
    id: "hogar",
    texto: "Hogar",
    href: cat("hogar"),
    grupos: [
      {
        titulo: "Explora Hogar",
        grande: true,
        enlaces: [
          { texto: "Ver todo Hogar", href: cat("hogar") },
          { texto: "Apple TV", href: cat("apple-tv") },
          { texto: "HomePod", href: cat("homepod") },
          { texto: "HomePod mini", href: cat("homepod-mini") },
        ],
      },
      { titulo: "Comprar Hogar", enlaces: [{ texto: "Cargadores y cables", href: cat("cargadores-y-cables") }, COMO_COMPRAR, WHATSAPP] },
      MAS,
    ],
  },
  {
    id: "accesorios",
    texto: "Accesorios",
    href: cat("accesorios"),
    grupos: [
      {
        titulo: "Explora accesorios",
        grande: true,
        enlaces: [
          { texto: "Ver todos los accesorios", href: cat("accesorios") },
          { texto: "Fundas", href: cat("fundas") },
          { texto: "Cargadores y cables", href: cat("cargadores-y-cables") },
          { texto: "MagSafe", href: cat("magsafe") },
          { texto: "Audio", href: cat("audio") },
          { texto: "Protectores de pantalla", href: cat("protectores") },
          { texto: "Cámaras Insta360", href: cat("insta360") },
        ],
      },
      {
        titulo: "Por dispositivo",
        enlaces: [
          { texto: "Apple Pencil", href: cat("apple-pencil") },
          { texto: "Teclados para iPad", href: cat("teclados-ipad") },
          { texto: "Correas para Apple Watch", href: cat("correas") },
        ],
      },
      { titulo: "Más de Redcasv", enlaces: [COMO_COMPRAR, SEGUIR_PEDIDO, WHATSAPP] },
    ],
  },
];
