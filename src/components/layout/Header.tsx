"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/marca/Logo";
import { useCarrito } from "@/hooks/datos";

const NAV = [
  { href: "/categorias/iphone-18", texto: "iPhone 18" },
  { href: "/categorias/iphone-17", texto: "iPhone 17" },
  { href: "/categorias/iphone-16", texto: "iPhone 16" },
  { href: "/categorias/iphone-15", texto: "iPhone 15" },
  { href: "/categorias/accesorios", texto: "Accesorios" },
  { href: "/#como-comprar", texto: "Cómo comprar" },
];

export function Header() {
  const [menu, setMenu] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [q, setQ] = useState("");
  const pathname = usePathname();
  const router = useRouter();
  const { resumen } = useCarrito();
  const unidades = resumen?.unidades ?? 0;

  // Cierra menú y buscador al cambiar de página (ajuste de estado durante el render).
  const [ruta, setRuta] = useState(pathname);
  if (ruta !== pathname) {
    setRuta(pathname);
    setMenu(false);
    setBuscando(false);
  }

  const buscar = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) router.push(`/buscar?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header className="sticky top-0 z-40 bg-negro/85 backdrop-blur-md">
      <div className="contenedor flex h-16 items-center gap-6">
        <Link href="/" className="shrink-0" aria-label="Redcasv, ir al inicio">
          <Logo variante="compacto" className="h-8 w-auto md:h-9" />
        </Link>

        <nav className="hidden flex-1 items-center justify-center gap-7 lg:flex" aria-label="Principal">
          {NAV.map((n) => {
            const activo = pathname === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={activo ? "page" : undefined}
                className={`text-sm transition-colors hover:text-hueso ${activo ? "text-lima" : "text-niebla"}`}
              >
                {n.texto}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <button
            type="button"
            onClick={() => setBuscando((b) => !b)}
            className="grid size-10 place-items-center rounded-full text-niebla transition-colors hover:text-hueso"
            aria-label="Buscar"
            aria-expanded={buscando}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4.5 4.5" strokeLinecap="round" />
            </svg>
          </button>
          <Link
            href="/carrito"
            className="relative grid size-10 place-items-center rounded-full text-niebla transition-colors hover:text-hueso"
            aria-label={`Carrito, ${unidades} ${unidades === 1 ? "producto" : "productos"}`}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M5 7h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 7Z" strokeLinejoin="round" />
              <path d="M9 7V6a3 3 0 0 1 6 0v1" />
            </svg>
            {unidades > 0 && (
              <span className="absolute top-1 right-0.5 grid min-w-4.5 place-items-center rounded-full bg-lima px-1 text-[0.6875rem] leading-4.5 font-semibold text-negro">
                {unidades}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            className="grid size-10 place-items-center rounded-full text-niebla hover:text-hueso lg:hidden"
            aria-label="Menú"
            aria-expanded={menu}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              {menu ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </div>

      {buscando && (
        <form onSubmit={buscar} className="contenedor pb-4" role="search">
          <label htmlFor="busqueda" className="sr-only">
            Buscar productos
          </label>
          <input
            id="busqueda"
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Busca un modelo, color o capacidad"
            className="w-full rounded-full border border-linea bg-superficie px-5 py-3 text-base placeholder:text-niebla focus:border-turquesa focus:outline-none"
          />
        </form>
      )}

      {menu && (
        <nav className="contenedor flex flex-col pb-6 lg:hidden" aria-label="Principal móvil">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="border-b border-linea py-3.5 text-lg font-light">
              {n.texto}
            </Link>
          ))}
        </nav>
      )}

      <div className="bg-franja h-px opacity-70" />
    </header>
  );
}
